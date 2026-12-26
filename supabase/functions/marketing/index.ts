import { createClient } from "npm:@supabase/supabase-js@2";
import { advance, NeedsUser, nextSlot, type Post } from "./core.ts";
import { cardSvg } from "./cards.ts";
import { instagram, refreshToken, whoAmI } from "./instagram.ts";
import { toJpeg } from "./render.ts";
import { writeDraft } from "./writer.ts";

const BUCKET = "mk-images";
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

async function saveImage(bytes: Uint8Array) {
  const path = `${crypto.randomUUID()}.jpg`;
  must(await files.upload(path, bytes, { contentType: "image/jpeg" }));
  return path;
}

// ---------- 자동 작업 ----------
async function tick() {
  const s = await getSettings();
  await keepToken(s).catch((e) => console.error("token", e.message));
  await autoTopic(s).catch((e) => console.error("topic", e.message));

  const [post] = must(await db.rpc("mk_claim")) as Post[];
  if (!post) return;
  const save = async (patch: Any) => {
    const { keep_lease, ...fields } = patch;
    if (!keep_lease) fields.lease_until = "-infinity";
    // 잠금을 잃었으면(시간 초과) 저장하지 않는다
    const rows = must(await db.from("mk_posts").update(fields).eq("id", post.id).eq("lease_until", post.lease_until).select("id"));
    if (!rows!.length) throw new Error("다른 작업이 먼저 처리했어요.");
  };
  const connected = () => {
    if (!s.ig_token || !s.ig_user_id) throw new NeedsUser("설정에서 인스타그램을 먼저 연결해 주세요.");
    return instagram(s.ig_token, s.ig_user_id);
  };
  await advance(post, s, {
    now: Date.now,
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    publicUrl,
    save,
    write: async (p, st) => {
      const recent = must(await db.from("mk_posts").select("topic").neq("id", p.id).neq("topic", "")
        .order("scheduled_at", { ascending: false }).limit(20)) as Any[];
      return writeDraft(p, st, recent.map((r) => r.topic), p.photos.map(publicUrl));
    },
    renderCard: async (p, i, st) => saveImage(await toJpeg(cardSvg(p.cards, i, st.brand_name))),
    ig: {
      createItem: async (u, c) => await connected().createItem(u, c),
      createCarousel: async (ids, c) => await connected().createCarousel(ids, c),
      status: async (id) => await connected().status(id),
      publish: async (id) => await connected().publish(id),
      permalink: async (id) => await connected().permalink(id),
    },
  });
}

/** 60일짜리 토큰을 일주일마다 새로 받아 로그인이 풀리지 않게 한다 */
async function keepToken(s: Any) {
  if (!s.ig_token || Date.now() - Date.parse(s.ig_refreshed_at) < 7 * DAY) return;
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

/** 하루 안에 비어 있는 예약 자리가 있으면 카드뉴스를 하나 채운다 */
async function autoTopic(s: Any) {
  if (!s.auto_topic || s.paused || !s.anthropic_key || !s.ig_token) return;
  const slot = nextSlot(Date.now(), s.post_days, s.post_time, []);
  if (!slot || slot - Date.now() > DAY) return;
  if ((await scheduledTimes()).some((t) => Math.abs(t - slot) < 60_000)) return;
  // 같은 자리에는 항상 같은 id를 써서 동시에 실행돼도 하나만 만들어진다
  const h = await sha256(`slot:${slot}`);
  const id = `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
  must(await db.from("mk_posts").upsert({ id, kind: "card", scheduled_at: new Date(slot).toISOString() },
    { onConflict: "id", ignoreDuplicates: true }).select("id"));
}

// ---------- 화면에서 부르는 기능 ----------
const text = (v: unknown, max: number) => String(v ?? "").slice(0, max);
function when(v: unknown) {
  const t = Date.parse(String(v));
  if (!Number.isFinite(t)) throw new NeedsUser("예약 시간을 확인해 주세요.");
  return new Date(Math.max(t, Date.now())).toISOString();
}

async function editPost(id: unknown, patch: Any, from = EDITABLE) {
  const rows = must(await db.from("mk_posts").update(patch).eq("id", String(id)).in("status", from)
    .lt("lease_until", new Date().toISOString()).select("id")) as Any[];
  if (!rows.length) throw new NeedsUser("지금 작업 중이거나 이미 올라간 글이에요. 잠시 뒤 다시 해 주세요.");
}

const actions: Record<string, (b: Any) => Promise<unknown>> = {
  async state() {
    const { anthropic_key, ig_token, ig_user_id: _u, owner_key_hash: _o, cron_secret: _c, ...s } = await getSettings();
    const posts = must(await db.from("mk_posts")
      .select("id,kind,topic,note,scheduled_at,status,caption,cards,images,photos,blog,blog_done,permalink,published_at,error,lease_until")
      .order("scheduled_at", { ascending: false }).limit(100)) as Any[];
    return {
      settings: { ...s, has_ai: !!anthropic_key, has_ig: !!ig_token },
      posts: posts.map((p) => ({ ...p, images: (p.images.length ? p.images : p.photos).map(publicUrl), photos: undefined,
        busy: Date.parse(p.lease_until) > Date.now(), lease_until: undefined })),
    };
  },
  async saveSettings(b) {
    const patch: Any = {};
    for (const k of ["brand_name", "tone"]) if (k in b) patch[k] = text(b[k], 100);
    if ("brand_info" in b) patch.brand_info = text(b.brand_info, 4000);
    if ("keywords" in b) patch.keywords = text(b.keywords, 500);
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
    if (b.anthropic_key) patch.anthropic_key = text(b.anthropic_key, 300).trim();
    if (Object.keys(patch).length) await setSettings(patch);
  },
  async connectInstagram(b) {
    const token = text(b.token, 1000).trim();
    const me = await whoAmI(token);
    await setSettings({ ig_token: token, ig_user_id: me.user_id, ig_username: me.username, ig_error: null,
      ig_refreshed_at: new Date().toISOString(), ig_expires_at: new Date(Date.now() + 60 * DAY).toISOString() });
  },
  async disconnectInstagram() {
    await setSettings({ ig_token: null, ig_user_id: null, ig_username: null, ig_expires_at: null, ig_refreshed_at: null, ig_error: null });
  },
  async uploadPhoto(b) {
    const bytes = Uint8Array.from(atob(String(b.data)), (c) => c.charCodeAt(0));
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new NeedsUser("JPEG 사진만 올릴 수 있어요.");
    return { path: await saveImage(bytes) };
  },
  async createPost(b) {
    const s = await getSettings();
    const photos = (Array.isArray(b.photos) ? b.photos : []).map(String).filter((p: string) => /^[0-9a-f-]{36}\.jpg$/.test(p)).slice(0, 10);
    if (b.kind === "photo" && !photos.length) throw new NeedsUser("사진을 골라 주세요.");
    const slot = b.scheduled_at ? null : nextSlot(Date.now(), s.post_days, s.post_time, await scheduledTimes());
    if (!b.scheduled_at && !slot) throw new NeedsUser("빈 예약 자리가 없어요.");
    must(await db.from("mk_posts").insert({
      kind: b.kind === "photo" ? "photo" : "card", topic: text(b.topic, 200), note: text(b.note, 2000), photos: b.kind === "photo" ? photos : [],
      scheduled_at: slot ? new Date(slot).toISOString() : when(b.scheduled_at),
    }).select("id"));
  },
  async updatePost(b) {
    const patch: Any = {};
    if ("scheduled_at" in b) patch.scheduled_at = when(b.scheduled_at);
    if ("caption" in b) {
      if ([...String(b.caption)].length > 2200) throw new NeedsUser("인스타 글은 2,200자까지 쓸 수 있어요.");
      patch.caption = String(b.caption);
    }
    if (Array.isArray(b.cards) && b.cards.length) {
      patch.cards = b.cards.slice(0, 8).map((c: Any) => ({ title: text(c.title, 100), body: text(c.body, 400) }));
      patch.images = [];
      patch.status = "rendering";
    }
    if (!Object.keys(patch).length) return;
    await editPost(b.id, patch, patch.status || "caption" in patch ? ["ready"] : EDITABLE);
  },
  async retryPost(b) {
    const p = must(await db.from("mk_posts").select("*").eq("id", String(b.id)).single()) as Any;
    // 시간이 지난 글은 지금 올린다. 화면에서 먼저 확인을 받는다.
    await editPost(b.id, { status: p.resume_status ?? "new", attempts: 0, error: null, next_try_at: new Date().toISOString(),
      scheduled_at: when(p.scheduled_at) }, ["failed"]);
  },
  async rewritePost(b) {
    await editPost(b.id, { status: "new", caption: "", cards: [], images: [], blog: null, attempts: 0, error: null,
      next_try_at: new Date().toISOString() }, ["ready"]);
  },
  async deletePost(b) {
    const rows = must(await db.from("mk_posts").delete().eq("id", String(b.id)).in("status", EDITABLE)
      .lt("lease_until", new Date().toISOString()).select("photos,images")) as Any[];
    if (!rows.length) throw new NeedsUser("지금 작업 중이거나 이미 올라간 글이에요. 잠시 뒤 다시 해 주세요.");
    const paths = [...new Set([...rows[0].photos, ...rows[0].images])] as string[];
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
    if (cron && (await sha256(cron)) === (await sha256(s.cron_secret))) {
      background(tick());
      return reply({ ok: true });
    }
    const key = req.headers.get("x-owner-key") ?? "";
    if (!s.owner_key_hash || (await sha256(key)) !== s.owner_key_hash) return reply({ error: "접속 열쇠가 맞지 않아요." }, 401);

    const body = await req.json();
    if (!Object.hasOwn(actions, body.action)) return reply({ error: "알 수 없는 요청이에요." }, 400);
    const result = await actions[body.action](body);
    // 화면을 보고 있을 때는 1분을 기다리지 않고 바로 다음 단계를 진행한다
    if (body.action !== "uploadPhoto") background(tick());
    return reply(result ?? { ok: true });
  } catch (e) {
    if (e instanceof NeedsUser) return reply({ error: e.message }, 400);
    console.error(e);
    return reply({ error: "서버에서 문제가 생겼어요. 잠시 뒤 다시 해 주세요." }, 500);
  }
});
