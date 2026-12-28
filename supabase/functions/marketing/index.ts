import { createClient } from "npm:@supabase/supabase-js@2";
import { advance, buildCaption, NeedsUser, nextSlot, type Post } from "./core.ts";
import { hasLeaf, type Photo, type Picture, slideFiles, slideSvg } from "./cards.ts";
import { expires, instagram, refreshToken, whoAmI } from "./instagram.ts";
import { assets, dataUri, tired, toJpeg } from "./render.ts";
import { type Brief, halfSize, jpegSize, mergeSlides, relabel, STYLES } from "./slides.ts";
import { PHOTO_JOB, readDraft, type Shelf, writingJob } from "./writer.ts";

const BUCKET = "mk-images";
const LEAF = "9f7c9696-735f-40d7-8733-10bf9d1f542f.jpg"; // marketing/assets/leaf.jpg를 올려 둔 파일
const DAY = 24 * 3600_000;
const EDITABLE = ["new", "rendering", "ready", "failed"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-owner-key",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } });
const files = db.storage.from(BUCKET);

// deno-lint-ignore no-explicit-any
type Any = any;
function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data;
}
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const publicUrl = (path: string) => files.getPublicUrl(path).data.publicUrl;
const getSettings = async (): Promise<Any> => must(await db.from("mk_settings").select("*").eq("id", 1).single());
const setSettings = async (patch: Any) => { must(await db.from("mk_settings").update(patch).eq("id", 1).select("id")); };

async function sha256(s: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function readJpeg(data: unknown) {
  const bytes = Uint8Array.from(atob(String(data)), (c) => c.charCodeAt(0));
  const size = jpegSize(bytes);
  if (!size || !size.w || !size.h) throw new NeedsUser("JPEG 사진만 올릴 수 있어요.");
  return { bytes, ...size };
}

async function saveImage(bytes: Uint8Array, path = `${crypto.randomUUID()}.jpg`) {
  must(await files.upload(path, bytes, { contentType: "image/jpeg" }));
  return path;
}

// ---------- 자동 작업 ----------
async function tick() {
  const s = await getSettings();
  await keepToken(s).catch((e) => console.error("token", e.message));
  const [post] = must(await db.rpc("mk_claim")) as Post[];
  if (!post) return;
  const save = async (patch: Any) => {
    const { keep_lease, ...fields } = patch;
    if (!keep_lease) fields.lease_until = "-infinity";
    // 잠금을 잃었으면(시간 초과) 저장하지 않는다
    const rows = must(await db.from("mk_posts").update(fields).eq("id", post.id).eq("lease_until", post.lease_until).select("id"));
    if (!rows!.length) throw new Error("다른 작업이 먼저 처리했어요.");
  };
  if (post.status === "rendering" && tired()) return await save({});
  const connected = () => {
    if (!s.ig_token || !s.ig_user_id) throw new NeedsUser("설정에서 인스타그램을 먼저 연결해 주세요.");
    return instagram(s.ig_token, s.ig_user_id);
  };
  await advance(post, s, {
    now: Date.now,
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    publicUrl,
    save,
    renderSlide: async (p, i, st) => {
      const paths = [...new Set(p.slides.flatMap((x) => x.photos).filter(Boolean))];
      const rows = paths.length ? must(await db.from("mk_photos").select("path,w,h,fx,fy").in("path", paths)) as (Photo & { path: string })[] : [];
      const photos = new Map(rows.map((r) => [r.path, r])), loaded = new Map<string, Picture>();
      await Promise.all(slideFiles(p.slides, i, p.style, photos).map(async (name) => {
        const bytes = new Uint8Array(await must(await files.download(name))!.arrayBuffer());
        loaded.set(name, { ...jpegSize(bytes)!, href: dataUri(bytes) });
      }));
      const leaf = i === 0 && p.style === "wall" && hasLeaf(p.slides) && !photos.has(p.slides[0].photos[0]) ? dataUri(new Uint8Array(await must(await files.download(LEAF))!.arrayBuffer())) : "";
      const { bearWhite, bearInk } = await assets();
      return saveImage(await toJpeg(slideSvg(p.slides, i, p.style, { brand: st.brand_name, photos, bearWhite, bearInk, leaf,
        picture: (path, half) => loaded.get(half ? halfSize(path) : path)! })));
    },
    ig: {
      createItem: async (u, c) => await connected().createItem(u, c),
      createVideo: async (u) => await connected().createVideo(u),
      createReel: async (u, cover, c) => await connected().createReel(u, cover, c),
      createCarousel: async (ids, c) => await connected().createCarousel(ids, c),
      status: async (id) => await connected().status(id),
      publish: async (id) => await connected().publish(id),
      permalink: async (id) => await connected().permalink(id),
    },
  });
}

/** 자동으로 써도 되는 사진. 오래 안 쓴 사진이 앞에 온다. */
async function shelf(): Promise<Shelf> {
  const rows = must(await db.from("mk_photos").select("path,label,w,h,fx,fy,used_at").eq("status", "ready").eq("auto", true)
    .order("used_at", { ascending: true, nullsFirst: true }).order("created_at").limit(60)) as Any[];
  return rows.map((r) => ({ ...r, recent: !!r.used_at && Date.now() - Date.parse(r.used_at) < 21 * DAY }));
}

/** 60일짜리 토큰을 일주일마다 새로 받아 로그인이 풀리지 않게 한다 */
async function keepToken(s: Any) {
  if (!s.ig_token || !expires(s.ig_token) || Date.now() - Date.parse(s.ig_refreshed_at) < 7 * DAY) return;
  // 실패해도 매분 두드리지 않도록 하루 뒤에 다시 시도한다
  await setSettings({ ig_refreshed_at: new Date(Date.now() - 6 * DAY).toISOString() });
  try {
    const { token, expiresIn } = await refreshToken(s.ig_token);
    await setSettings({ ig_token: token, ig_expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
      ig_refreshed_at: new Date().toISOString(), ig_error: null });
    s.ig_token = token;
  } catch (e) {
    await setSettings({ ig_error: (e as Error).message });
  }
}

async function scheduledTimes() {
  const rows = must(await db.from("mk_posts").select("scheduled_at").gte("scheduled_at", new Date().toISOString())) as Any[];
  return rows.map((r) => Date.parse(r.scheduled_at));
}

/**
 * 한 주의 마지막 자리(기본 금요일)가 비어 있으면 교육 미술 지식 글로 채운다. 주제는 클로드가 정한다.
 * 앞의 두 자리는 수업 작품과 특별수업 자료가 있어야 하므로 비워 둔다.
 */
async function fillSlots(s: Any) {
  if (!s.auto_topic || s.paused || !s.ig_token) return;
  const now = Date.now(), taken = await scheduledTimes(), last = [...s.post_days].sort((a: number, b: number) => (a + 6) % 7 - (b + 6) % 7).slice(-1);
  for (let slot; (slot = nextSlot(now, last, s.post_time, taken)) && slot < now + 7 * DAY; taken.push(slot)) {
    // 같은 자리에는 항상 같은 id를 써서 동시에 실행돼도 하나만 만들어진다
    const h = await sha256(`slot:${slot}`);
    const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
    must(await db.from("mk_posts").upsert({ id, kind: "card", style: "note", scheduled_at: new Date(slot).toISOString() },
      { onConflict: "id", ignoreDuplicates: true }).select("id"));
  }
}

// ---------- 화면에서 부르는 기능 ----------
const text = (v: unknown, max: number) => String(v ?? "").slice(0, max);
function when(v: unknown) {
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) throw new NeedsUser("예약 시간을 확인해 주세요.");
  return new Date(Math.max(t, Date.now())).toISOString();
}

function readBrief(v: Any): Brief {
  const info = [0, 1].map((i) => text(v?.info?.[i], 120).trim());
  const days = (Array.isArray(v?.days) ? v.days : []).slice(0, 7).map((d: Any) => ({
    date: String(d.date),
    classes: (Array.isArray(d.classes) ? d.classes : []).map((c: unknown) => text(c, 60).trim()).filter(Boolean).slice(0, 3),
  })).filter((d: Any) => d.classes.length);
  if (!days.length) throw new NeedsUser("수업을 하나 이상 적어 주세요.");
  if (days.some((d: Any) => !/^\d{4}-\d{2}-\d{2}$/.test(d.date) || !Number.isFinite(Date.parse(d.date)))) throw new NeedsUser("수업 날짜를 확인해 주세요.");
  const classes = (Array.isArray(v?.next?.classes) ? v.next.classes : []).slice(0, 4)
    .map((c: Any) => ({ name: text(c?.name, 40).trim(), note: text(c?.note, 40).trim() })).filter((c: Any) => c.name);
  if (!v?.next?.month) return { info, days };
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v.next.month)) throw new NeedsUser("다음 달을 확인해 주세요.");
  return { info, days, next: { month: v.next.month, classes } };
}
const weekName = (b: Brief) => {
  const [, m, d] = b.days.map((x) => x.date).sort()[0].split("-").map(Number);
  return `${m}월 ${d}일 주간`;
};

async function editPost(id: unknown, patch: Any, from = EDITABLE) {
  const before = must(await db.from("mk_posts").select("images,photos").eq("id", String(id)).maybeSingle()) as Any;
  const rows = must(await db.from("mk_posts").update(patch).eq("id", String(id)).in("status", from)
    .lt("lease_until", new Date().toISOString()).select("id")) as Any[];
  if (!rows.length) throw new NeedsUser("지금 작업 중이거나 이미 올라간 글이에요. 잠시 뒤 다시 해 주세요.");
  // 카드를 새로 그리면 옛 카드 파일은 지운다. 직접 올린 사진은 다시 써야 하므로 남긴다.
  const old = patch.images ? before.images.filter((p: string) => !before.photos.includes(p)) : [];
  if (old.length) await files.remove(old);
}

const actions: Record<string, (b: Any) => Promise<unknown>> = {
  async state() {
    const { ig_token, ig_user_id: _u, owner_key_hash: _o, cron_secret: _c, ...s } = await getSettings();
    const posts = must(await db.from("mk_posts")
      .select("id,kind,style,topic,note,scheduled_at,status,caption,slides,images,photos,blog,blog_done,permalink,published_at,error,lease_until")
      .order("scheduled_at", { ascending: false }).limit(100)) as Any[];
    const library = must(await db.from("mk_photos").select("id,path,label,fx,fy,auto,status")
      .order("created_at", { ascending: false }).limit(300)) as Any[];
    return {
      settings: { ...s, has_ig: !!ig_token },
      library: library.map((p) => ({ ...p, url: publicUrl(p.path), thumb: publicUrl(halfSize(p.path)) })),
      posts: posts.map((p) => ({ ...p, images: (p.images.length ? p.images : p.photos).map(publicUrl), photos: undefined,
        busy: Date.parse(p.lease_until) > Date.now(), lease_until: undefined })),
    };
  },
  async saveSettings(b) {
    const patch: Any = {};
    for (const k of ["brand_name", "tone"]) if (k in b) patch[k] = text(b[k], 100);
    if ("brand_info" in b) patch.brand_info = text(b.brand_info, 4000);
    if ("keywords" in b) patch.keywords = text(b.keywords, 500);
    for (const k of ["end_text", "end_en"]) if (k in b) patch[k] = text(b[k], 60);
    for (const k of ["auto_topic", "paused"]) if (k in b) patch[k] = !!b[k];
    if ("post_time" in b) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(b.post_time)) throw new NeedsUser("시간을 확인해 주세요.");
      patch.post_time = b.post_time;
    }
    if ("post_days" in b) {
      const days = [...new Set((b.post_days as unknown[]).map(Number))].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
      if (!days.length) throw new NeedsUser("올릴 요일을 하나 이상 골라 주세요.");
      patch.post_days = days.sort();
    }
    if (Object.keys(patch).length) await setSettings(patch);
  },
  async connectInstagram(b) {
    const token = String(b.token ?? "").trim();
    const me = await whoAmI(token);
    await setSettings({ ig_token: token, ig_user_id: me.user_id, ig_username: me.username, ig_error: null,
      ig_refreshed_at: new Date().toISOString(), ig_expires_at: expires(token) ? new Date(Date.now() + 60 * DAY).toISOString() : null });
  },
  async disconnectInstagram() {
    await setSettings({ ig_token: null, ig_user_id: null, ig_username: null, ig_expires_at: null, ig_refreshed_at: null, ig_error: null });
  },
  async uploadPhoto(b) {
    return { path: await saveImage(readJpeg(b.data).bytes) };
  },
  async addLibrary(b) {
    const full = readJpeg(b.data), { bytes, w, h } = readJpeg(b.half);
    const path = await saveImage(full.bytes);
    await saveImage(bytes, halfSize(path));
    must(await db.from("mk_photos").insert({ path, w, h }).select("id"));
  },
  /** 클로드가 드라이브 사진을 보관함에 넣을 때 쓰는 한 번짜리 업로드 주소. source(드라이브 파일 id)가 이미 있으면 주지 않는다. */
  async photoTicket(b) {
    const source = text(b.source, 200);
    if (!source) throw new NeedsUser("source를 적어 주세요.");
    if (must(await db.from("mk_photos").select("id").eq("source", source)).length) return { exists: true };
    const path = `${crypto.randomUUID()}.jpg`;
    const [full, half] = await Promise.all([path, halfSize(path)].map(async (p) => must(await files.createSignedUploadUrl(p))!.signedUrl));
    return { path, full, half };
  },
  /** 완성된 파일을 그대로 올리는 한 번짜리 주소. 나온 path를 createPost의 photos(jpg)나 videos(mp4)에 적는다. */
  async fileTicket(b) {
    if (b.type !== "jpg" && b.type !== "mp4") throw new NeedsUser("type은 jpg나 mp4로 적어 주세요.");
    const path = `${crypto.randomUUID()}.${b.type}`;
    return { path, url: must(await files.createSignedUploadUrl(path))!.signedUrl };
  },
  /** photoTicket의 두 주소에 올린 사진을 보관함에 등록한다 */
  async photoDone(b) {
    const path = String(b.path), source = text(b.source, 200);
    if (!/^[0-9a-f-]{36}\.jpg$/.test(path) || !source) throw new NeedsUser("path와 source를 확인해 주세요.");
    const [full, half] = await Promise.all([path, halfSize(path)].map(async (p) => jpegSize(new Uint8Array(await must(await files.download(p))!.arrayBuffer()))));
    if (!full?.w || !half?.w) throw new NeedsUser("JPEG 사진만 올릴 수 있어요.");
    const at = (v: unknown) => Number.isFinite(v) ? Math.min(Math.max(v as number, 0), 1) : 0.5;
    must(await db.from("mk_photos").insert({ path, source, w: half.w, h: half.h, label: text(b.label, 80), fx: at(b.fx), fy: at(b.fy),
      auto: b.auto === true, status: "ready" }).select("id"));
  },
  async updateLibrary(b) {
    const patch: Any = { status: "ready" };
    if ("label" in b) patch.label = text(b.label, 80);
    if ("auto" in b) patch.auto = !!b.auto;
    for (const k of ["fx", "fy"]) if (Number.isFinite(b[k])) patch[k] = Math.min(Math.max(b[k], 0), 1);
    must(await db.from("mk_photos").update(patch).eq("id", String(b.id)).select("id"));
  },
  async deleteLibrary(b) {
    const { path } = must(await db.from("mk_photos").select("path").eq("id", String(b.id)).single()) as Any;
    const waiting = must(await db.from("mk_posts").select("slides").neq("status", "published")) as Any[];
    if (waiting.some((p) => p.slides.some((x: Any) => x.photos.includes(path)))) {
      throw new NeedsUser("예약된 글에서 쓰고 있는 사진이에요. 그 글이 올라간 뒤에 지워 주세요.");
    }
    must(await db.from("mk_photos").delete().eq("id", String(b.id)).select("id"));
    await files.remove([path, halfSize(path)]);
  },
  async createPost(b) {
    const s = await getSettings();
    const photos = (Array.isArray(b.photos) ? b.photos : []).map(String).filter((p: string) => /^[0-9a-f-]{36}\.jpg$/.test(p)).slice(0, 10);
    if (b.kind === "photo" && !photos.length) throw new NeedsUser("사진을 골라 주세요.");
    const kind = ["photo", "week", "story"].includes(b.kind) ? b.kind : "card";
    const videos: string[] = ["photo", "story"].includes(kind) && Array.isArray(b.videos) ? b.videos.map(String) : [];
    if (videos.some((v) => !/^[0-9a-f-]{36}\.mp4$/.test(v)) || (kind === "story" && videos.length !== 1)) throw new NeedsUser("영상을 먼저 올려 주세요.");
    const reel = kind === "photo" && b.reel === true;
    if (reel && (photos.length !== 1 || videos.length !== 1)) throw new NeedsUser("릴스에는 표지 한 장과 영상 하나를 넣어 주세요.");
    if (kind === "photo" && photos.length + videos.length > 10) throw new NeedsUser("한 글에는 열 장까지 넣을 수 있어요.");
    for (const p of [...(kind === "photo" ? photos : []), ...videos]) {
      if ((await files.info(p)).error) throw new NeedsUser("아직 올라오지 않은 파일이 있어요.");
    }
    // 완성된 글이 함께 오면 클로드가 쓸 차례를 건너뛴다
    const caption = kind === "photo" ? String(b.caption ?? "").trim() : "";
    if ([...caption].length > 2200) throw new NeedsUser("인스타 글은 2,200자까지 쓸 수 있어요.");
    const brief = kind === "week" || (kind === "story" && b.brief) ? readBrief(b.brief) : null;
    if (brief && kind === "week") await setSettings({ week_info: brief.info });
    const slot = b.scheduled_at ? null : nextSlot(Date.now(), s.post_days, s.post_time, await scheduledTimes());
    if (!b.scheduled_at && !slot) throw new NeedsUser("빈 예약 자리가 없어요.");
    const row = must(await db.from("mk_posts").insert({
      kind, brief, videos, reel, ...(caption && { caption, images: photos, status: "ready" }), style: kind === "story" ? "magazine" : STYLES.includes(b.style) ? b.style : "wall", topic: text(b.topic, 200) || (brief ? `${weekName(brief)} 수업 안내` : ""), note: text(b.note, 2000), photos: kind === "photo" ? photos : [],
      scheduled_at: slot ? new Date(slot).toISOString() : when(b.scheduled_at),
    }).select("id").single()) as Any;
    return { id: row.id };
  },
  /** 준비된 글 하나를 지금, 또는 scheduled_at에 올린다. 업로드를 멈춰 둔 상태는 그대로이고 다른 글은 올라가지 않는다. */
  async publishOne(b) {
    await editPost(b.id, { solo: true, scheduled_at: when(b.scheduled_at ?? new Date().toISOString()), next_try_at: new Date().toISOString() }, ["ready"]);
  },
  /** 클로드가 할 일을 하나씩 준다. 설명이 없는 사진이 먼저이고, 그다음 아직 쓰지 않은 글이다. */
  async toWrite() {
    const s = await getSettings();
    const fresh = must(await db.from("mk_photos").select("id,path").eq("status", "new").order("created_at").limit(20)) as Any[];
    if (fresh.length) return { photos: fresh.map((p) => ({ id: p.id, url: publicUrl(halfSize(p.path)) })), instructions: PHOTO_JOB };
    await fillSlots(s);
    const posts = must(await db.from("mk_posts").select("*").eq("status", "new").order("scheduled_at")) as Post[];
    if (!posts.length) return { done: true };
    const [post] = posts, rows = post.kind === "photo" ? [] : await shelf();
    const recent = must(await db.from("mk_posts").select("topic").neq("id", post.id).neq("topic", "")
      .order("scheduled_at", { ascending: false }).limit(20)) as Any[];
    return { post: { id: post.id, kind: post.kind, scheduled_at: post.scheduled_at, photos: post.photos.map(publicUrl) }, waiting: posts.length,
      ...writingJob(post, s, recent.map((x) => x.topic), rows),
      shelf: rows.map((x) => x.path), shelf_urls: rows.map((x) => publicUrl(halfSize(x.path))) };
  },
  /** 클로드가 쓴 글을 받는다. shelf는 toWrite가 준 목록 그대로여야 사진 번호가 맞는다. */
  async submitDraft(b) {
    const post = must(await db.from("mk_posts").select("*").eq("id", String(b.id)).eq("status", "new").maybeSingle()) as Post | null;
    if (!post) throw new NeedsUser("이미 쓴 글이거나 없는 글이에요.");
    const paths: string[] = (Array.isArray(b.shelf) ? b.shelf : []).map(String);
    const rows = paths.length ? must(await db.from("mk_photos").select("path,label,w,h,fx,fy").in("path", paths)) as Any[] : [];
    const library = paths.map((p) => rows.find((x) => x.path === p));
    if (library.some((x) => !x)) throw new NeedsUser("사진 보관함이 바뀌었어요. toWrite부터 다시 해 주세요.");
    const d = readDraft(post, await getSettings(), b.draft, library);
    await editPost(post.id, { topic: post.topic || text(d.topic, 200), caption: buildCaption(d.caption, d.hashtags), slides: d.slides, blog: d.blog,
      images: post.kind === "photo" ? post.photos : [], status: post.kind === "photo" ? "ready" : "rendering", attempts: 0, error: null }, ["new"]);
    const used = d.slides.flatMap((x) => x.photos).filter(Boolean);
    if (used.length) must(await db.from("mk_photos").update({ used_at: new Date().toISOString() }).in("path", used).select("id"));
  },
  async updatePost(b) {
    const patch: Any = {};
    if ("scheduled_at" in b) patch.scheduled_at = when(b.scheduled_at);
    if ("caption" in b) {
      if ([...String(b.caption)].length > 2200) throw new NeedsUser("인스타 글은 2,200자까지 쓸 수 있어요.");
      patch.caption = String(b.caption);
    }
    const saved = must(await db.from("mk_posts").select("status,slides,brief,ig_container").eq("id", String(b.id)).single()) as Any;
    if (Array.isArray(b.slides)) {
      const library = must(await db.from("mk_photos").select("path")) as Any[];
      patch.slides = mergeSlides(saved.slides, b.slides, new Set(library.map((p) => p.path)));
    }
    // 인스타에 이미 넘긴 글은 다시 그리지 않는다. 두 번 올라갈 수 있다.
    if (patch.scheduled_at && !saved.ig_container) patch.slides = relabel(patch.slides ?? saved.slides, saved.brief, patch.scheduled_at) ?? patch.slides;
    if (patch.slides) {
      patch.images = [];
      patch[saved.status === "failed" ? "resume_status" : "status"] = "rendering";
    } else delete patch.slides;
    if (!Object.keys(patch).length) return;
    await editPost(b.id, patch, Array.isArray(b.slides) || "caption" in patch ? ["ready"] : patch.slides ? [saved.status] : EDITABLE);
  },
  async retryPost(b) {
    const p = must(await db.from("mk_posts").select("*").eq("id", String(b.id)).single()) as Any;
    // 시간이 지난 글은 지금 올린다. 화면에서 먼저 확인을 받는다.
    const scheduled_at = when(p.scheduled_at), slides = p.ig_container ? null : relabel(p.slides, p.brief, scheduled_at);
    await editPost(b.id, { status: slides ? "rendering" : p.resume_status ?? "new", ...(slides && { slides, images: [] }), attempts: 0, error: null,
      next_try_at: new Date().toISOString(), scheduled_at }, ["failed"]);
  },
  async rewritePost(b) {
    await editPost(b.id, { status: "new", caption: "", slides: [], images: [], blog: null, attempts: 0, error: null,
      next_try_at: new Date().toISOString() }, ["ready"]);
  },
  async deletePost(b) {
    const rows = must(await db.from("mk_posts").delete().eq("id", String(b.id)).in("status", EDITABLE)
      .lt("lease_until", new Date().toISOString()).select("photos,images,videos")) as Any[];
    if (!rows.length) throw new NeedsUser("지금 작업 중이거나 이미 올라간 글이에요. 잠시 뒤 다시 해 주세요.");
    const paths = [...new Set([...rows[0].photos, ...rows[0].images, ...rows[0].videos])] as string[];
    if (paths.length) await files.remove(paths);
  },
  async blogDone(b) {
    must(await db.from("mk_posts").update({ blog_done: !!b.done }).eq("id", String(b.id)).select("id"));
  },
};

const background = (p: Promise<unknown>) => {
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime?.waitUntil(p.catch((e) => console.error("tick", e.message)));
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return reply({ error: "not found" }, 404);
  try {
    const s = await getSettings();
    const cron = req.headers.get("x-cron-secret");
    const inside = !!cron && (await sha256(cron)) === (await sha256(s.cron_secret));
    const key = req.headers.get("x-owner-key") ?? "";
    if (!inside && (!s.owner_key_hash || (await sha256(key)) !== s.owner_key_hash)) return reply({ error: "접속 열쇠가 맞지 않아요." }, 401);

    const body = await req.json();
    // 1분 작업은 action 없이 부른다. 클로드는 데이터베이스에서 같은 비밀 값으로 toWrite와 submitDraft를 부른다.
    if (inside && !body.action) {
      background(tick());
      return reply({ ok: true });
    }
    if (!Object.hasOwn(actions, body.action)) return reply({ error: "알 수 없는 요청이에요." }, 400);
    const result = await actions[body.action](body);
    // 화면을 보고 있을 때는 1분을 기다리지 않고 바로 다음 단계를 진행한다
    if (!["uploadPhoto", "addLibrary"].includes(body.action)) background(tick());
    return reply(result ?? { ok: true });
  } catch (e) {
    if (e instanceof NeedsUser) return reply({ error: e.message }, 400);
    console.error(e);
    return reply({ error: "서버에서 문제가 생겼어요. 잠시 뒤 다시 해 주세요." }, 500);
  }
});
