// 실행: node --experimental-strip-types --test tests/marketing.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { advance, buildCaption, NeedsUser, nextSlot } from "../supabase/functions/marketing/core.ts";
import { expires, instagram, whoAmI } from "../supabase/functions/marketing/instagram.ts";
import { hasLeaf, slideFiles, slideSvg, wrap } from "../supabase/functions/marketing/cards.ts";
import { readDraft, writingJob } from "../supabase/functions/marketing/writer.ts";
import { dateRange, infoSlides, jpegSize, mergeSlides, relabel, weekLabel, weekSlides } from "../supabase/functions/marketing/slides.ts";

const T = Date.parse("2026-12-28T10:00:00Z"); // 월요일 19:00 KST
const iso = (t) => t && new Date(t).toISOString();

test("다음 빈 자리는 한국 요일·시간으로 정하고 찬 자리는 건너뛴다", () => {
  assert.equal(iso(nextSlot(T, [1, 3], "19:00", [])), "2026-12-30T10:00:00.000Z");
  assert.equal(iso(nextSlot(T, [1, 3], "19:00", [Date.parse("2026-12-30T10:00:00Z")])), "2027-01-04T10:00:00.000Z");
  // UTC로는 아직 월요일이지만 한국은 화요일 새벽
  assert.equal(iso(nextSlot(Date.parse("2026-12-28T16:00:00Z"), [2], "08:00", [])), "2026-12-28T23:00:00.000Z");
  assert.equal(nextSlot(T, [], "19:00", []), null);
});

test("캡션은 2,200자와 해시태그 5개를 넘지 않는다", () => {
  const c = buildCaption("가".repeat(3000), ["#다사 공방", "다사공방", "b", "c", "d", "e", "f"]);
  assert.ok([...c].length <= 2200);
  assert.ok(c.endsWith("#다사공방 #b #c #d #e"));
});

function setup(over = {}, ig = {}) {
  const post = { id: "1", kind: "card", topic: "", note: "", photos: [], scheduled_at: iso(T), status: "ready", resume_status: null,
    caption: "글", slides: [{}, {}], brief: null, images: ["1.jpg", "2.jpg"], blog: null, videos: [], ig_children: [],
    ig_container: null, attempts: 0, lease_until: "", ...over };
  const calls = [];
  const deps = {
    now: () => T, sleep: async () => {}, publicUrl: (p) => "https://x/" + p,
    save: async (patch) => { Object.assign(post, patch); },
    renderSlide: async (_, i) => `${i}.jpg`,
    ig: Object.fromEntries(Object.entries({
      createItem: async () => "item", createVideo: async () => "clip", createReel: async () => "reel", createCarousel: async () => "box", status: async () => "FINISHED",
      publish: async () => "media", permalink: async () => "https://insta/p", ...ig,
    }).map(([k, f]) => [k, async (...a) => { calls.push(k); return f(...a); }])),
  };
  return { post, calls, step: () => advance({ ...post }, {}, deps) };
}

test("카드 → 게시까지 이어진다", async () => {
  const x = setup({ status: "rendering", images: [], slides: [{}] });
  await x.step(); assert.equal(x.post.status, "ready"); assert.deepEqual(x.post.images, ["0.jpg"]);
  await x.step(); assert.equal(x.post.status, "published"); assert.equal(x.post.permalink, "https://insta/p");
});

test("게시 응답이 끊겨도 다시 올리지 않는다", async () => {
  let state = "FINISHED";
  const x = setup({}, { status: async () => state, publish: async () => { state = "PUBLISHED"; throw new Error("timeout"); } });
  await x.step(); assert.equal(x.post.status, "publishing"); assert.equal(x.post.ig_container, "box");
  await x.step(); assert.equal(x.post.status, "published");
  assert.equal(x.calls.filter((c) => c === "publish").length, 1);
  assert.equal(x.calls.filter((c) => c === "createCarousel").length, 1);
});

test("일시 오류는 네 번까지, 사용자가 고칠 오류는 바로 멈춘다", async () => {
  const x = setup({}, { createItem: async () => { throw new Error("x"); } });
  for (let i = 0; i < 3; i++) { await x.step(); assert.equal(x.post.status, "ready"); }
  await x.step(); assert.equal(x.post.status, "failed"); assert.equal(x.post.resume_status, "ready");
  const y = setup({}, { createItem: async () => { throw new NeedsUser("토큰"); } });
  await y.step(); assert.equal(y.post.status, "failed");
});

test("12시간 넘게 밀린 글은 갑자기 올리지 않는다", async () => {
  const x = setup({ scheduled_at: iso(T - 13 * 3600_000) });
  await x.step(); assert.equal(x.post.status, "failed"); assert.deepEqual(x.calls, []);
});

test("인스타 요청 형식과 만료된 토큰 처리", async () => {
  const seen = [];
  const f = async (url, o) => { seen.push([url, Object.fromEntries(o.body)]); return new Response('{"id":"9"}'); };
  const ig = instagram("IGtok", "42", f);
  await ig.createItem("https://x/1.jpg", null);
  await ig.createCarousel(["1", "2"], "글");
  assert.equal(seen[0][0], "https://graph.instagram.com/v27.0/42/media");
  assert.deepEqual(seen[0][1], { image_url: "https://x/1.jpg", is_carousel_item: "true", access_token: "IGtok" });
  assert.deepEqual(seen[1][1], { media_type: "CAROUSEL", children: "1,2", caption: "글", access_token: "IGtok" });
  const bad = instagram("tok", "42", async () => new Response('{"error":{"code":190}}', { status: 400 }));
  await assert.rejects(bad.publish("1"), NeedsUser);
});

test("통합 로그인 토큰은 페이스북 주소를 쓰고, 고른 인스타 계정을 찾는다", async () => {
  const seen = [], reply = (body) => async (url) => { seen.push(url); return new Response(JSON.stringify(body)); };
  await instagram("EAAtok", "42", reply({ id: "9" })).publish("7");
  assert.equal(seen[0], "https://graph.facebook.com/v27.0/42/media_publish");
  assert.deepEqual(await whoAmI("EAAtok", reply({ data: [{ id: "42", username: "suna" }] })), { user_id: "42", username: "suna" });
  assert.ok(seen[1].startsWith("https://graph.facebook.com/v27.0/me/assigned_instagram_accounts?fields=id%2Cusername&"));
  await assert.rejects(whoAmI("EAAtok", reply({ data: [] })), NeedsUser);
  await assert.rejects(whoAmI("EAAtok", reply({ data: [{ id: "1" }, { id: "2" }] })), NeedsUser);
  assert.deepEqual(await whoAmI("IGtok", reply({ user_id: 42, username: "suna" })), { user_id: "42", username: "suna" });
  assert.ok(seen.at(-1).startsWith("https://graph.instagram.com/v27.0/me?"));
  assert.deepEqual([expires("IGtok"), expires("EAAtok")], [true, false]);
});

const photos = ["a", "b", "c", "d", "e", "f"].map((p) => ({ path: p, label: p, w: 4, h: 3, fx: 0.5, fy: 0.5 }));
const tips = (n, photo = (i) => i + 2) => Array.from({ length: n }, (_, i) => ({ title: `t${i + 1}`, title_en: `T${i + 1}`, body: `b${i + 1}`, photo: photo(i) }));
const END = { end_text: "신청은\nDM", end_en: "Book by DM" };
const info = (n, { photo, library = photos, style = "wall" } = {}) => infoSlides({ title: "제목", title_en: "Title", tips: tips(n, photo), cover_photo: 1 }, library, style, END);
const WEEK = { info: ["오전반", ""], days: [{ date: "2027-01-07", classes: ["다"] }, { date: "2027-01-04", classes: ["가", "나"] }, { date: "2027-01-05", classes: ["라"] }] };
const week = (picks, { style = "wall", library = photos, brief = WEEK, at = "2027-01-04T10:00:00Z" } = {}) => weekSlides(brief, picks, library, style, END, at);

test("정보 카드는 표지, 한 장에 한 가지씩, 마지막 장으로 나뉜다", () => {
  const s = info(3);
  assert.deepEqual(s.map((x) => [x.type, x.head, x.left]), [["cover", "Title", "3 Tips"], ["tip", "T1", "Tip 1 of 3"], ["tip", "T2", "Tip 2 of 3"], ["tip", "T3", "Tip 3 of 3"], ["end", "See You in Class", "Book by DM"]]);
  // 전시 벽은 표지 그림이 첫 항목까지 이어지므로 그 장에는 사진 자리가 없다
  assert.deepEqual(s.map((x) => x.photos), [["a"], [], ["c"], ["d"], []]);
  assert.deepEqual(info(3, { style: "magazine" }).map((x) => x.photos), [["a"], ["b"], ["c"], ["d"], ["e"]]);
});

test("사진이 없거나 번호가 잘못되면 자리를 비우고 같은 사진을 두 번 쓰지 않는다", () => {
  assert.deepEqual(info(2, { library: [] }).map((x) => x.photos), [[""], [""], [""], []]);
  assert.deepEqual(info(3, { photo: () => 1 }).flatMap((x) => x.photos).filter(Boolean), ["a"]);
  assert.deepEqual(info(3, { photo: () => 99 }).flatMap((x) => x.photos).filter(Boolean), ["a"]);
});

test("주간 안내는 날짜순이고, 첫날 첫 작품이 표지로 이어지며, 맞는 사진이 없는 수업은 비워 둔다", () => {
  const [leaf, ...s] = week({ cover_photo: 1, class_photos: [2, 3, 0, 4] });
  // 전시 벽은 메인 사진 자리와 수업 이름이 있는 표지가 한 장 더 붙는다
  assert.deepEqual(leaf, { ...s[0], names: ["가", "나", "라", "다"], photos: [""] });
  assert.deepEqual(week({ main_photo: 6, cover_photo: 0, class_photos: [2], line: " 한마디 " }).slice(0, 4).map((x) => [x.photos[0], x.body]), [["f", ""], ["b", ""], ["b", "한마디"], ["", ""]]);
  assert.deepEqual(s.map((x) => [x.head, x.left, x.right]), [["This Week’s Classes", "January 4 – 7, 2027", "Mon, Tue, Thu"], ["Monday", "January 4, 2027", "2 Classes"],
    ["Tuesday", "January 5, 2027", "1 Class"], ["Thursday", "January 7, 2027", "1 Class"], ["See You in Class", "Book by DM", ""]]);
  assert.deepEqual(s.map((x) => x.photos), [["b"], ["b", "c"], [""], ["d"], []]);
  assert.deepEqual(week({ cover_photo: 1, class_photos: [2, 3, 0, 4] }, { style: "magazine" }).map((x) => x.photos), [["a"], ["b", "c"], [""], ["d"], ["e"]]);
  assert.deepEqual(week({ cover_photo: 0, class_photos: [1] }, { library: photos.slice(0, 1), brief: { info: [], days: [{ date: "2027-01-04", classes: ["가"] }] } })[1].photos, ["a"]);
});

test("날짜 범위와 이번 주·다음 주를 올리는 날에 맞춘다", () => {
  assert.equal(dateRange("2027-01-31", "2027-02-03"), "January 31 – February 3, 2027");
  assert.equal(dateRange("2026-12-28", "2027-01-02"), "December 28, 2026 – January 2, 2027");
  assert.equal(dateRange("2027-01-04", "2027-01-04"), "January 4, 2027");
  assert.equal(weekLabel("2027-01-03T14:59:00Z", "2027-01-04").title, "다음 주 수업"); // 한국 시간 일요일 밤
  assert.equal(weekLabel("2027-01-03T15:00:00Z", "2027-01-04").title, "이번 주 수업"); // 월요일 0시
  assert.equal(weekLabel("2026-12-20T03:00:00Z", "2027-01-04").title, "수업 안내");
  assert.equal(weekLabel("2027-01-07T10:00:00Z", "2027-01-04", "2027-01-07").title, "이번 주 수업"); // 마지막 수업 날
  assert.equal(weekLabel("2027-01-07T15:00:00Z", "2027-01-04", "2027-01-07").title, "1월의 이야기"); // 다음 날 0시
  assert.deepEqual(weekLabel("2026-12-28T10:00:00Z", "2026-12-06", "2026-12-27"), { head: "December Stories", title: "12월의 이야기" });
  const s = week({ cover_photo: 1, class_photos: [] });
  assert.equal(relabel(s, WEEK, "2027-01-06T00:00:00Z"), null);
  assert.deepEqual(relabel(s, WEEK, "2027-01-01T00:00:00Z").map((x) => x.head).slice(0, 3), ["Next Week’s Classes", "Next Week’s Classes", "Monday"]);
  assert.equal(relabel([{ ...s[0], head: "My Title" }], WEEK, "2027-01-01T00:00:00Z")[0].head, "My Title");
});

test("화면에서 고칠 때 장의 구조와 모르는 사진은 바뀌지 않는다", () => {
  const s = mergeSlides(week({ cover_photo: 1, class_photos: [2, 0] }), [{ type: "end", title: "새 제목", photos: ["f"] }, {}, { names: ["새 수업"], photos: ["x", "d", "e"] }], new Set(["d", "e", "f"]));
  assert.deepEqual([s[0].type, s[0].title, s[0].photos], ["cover", "새 제목", ["f"]]);
  assert.deepEqual([s[1].type, s[1].photos, s[2].names, s[2].photos], ["cover", ["b"], ["새 수업", "나"], ["b", "d"]]);
  const other = mergeSlides(week({ cover_photo: 1, class_photos: [2, 0] }), [{}, {}, { photos: ["e"] }], new Set(["e"]));
  assert.deepEqual(other.slice(0, 3).map((x) => x.photos), [[""], ["e"], ["e", ""]]); // 이어지는 그림은 같이 바뀐다
});

// ArchivoWide-ExtraBold.ttf에서 잰 대문자 너비
const CAPS = [93, 91, 94, 93, 86, 80, 101, 99, 37, 73, 95, 75, 115, 99, 101, 86, 101, 93, 87, 85, 97, 90, 121, 94, 92, 86];
const box = (re, svg) => [...svg.matchAll(re)].map((m) => m.slice(1).map(Number));
test("수업 수, 사진 비율, 글 길이가 달라도 글씨와 작품이 화면 안에 있고 겹치지 않는다", () => {
  const longName = "봄꽃 가득한 정원을 그리는 아크릴 원데이 클래스";
  let cards = 0;
  for (const style of ["wall", "magazine"]) for (const r of [0.5, 0.75, 1, 1.33, 2.2]) for (const name of ["튤립 정물", longName]) {
    const library = photos.map((p, i) => ({ ...p, w: Math.round(600 * Math.sqrt(i % 2 ? r : 1 / r)), h: 600 }));
    const kit = { brand: "수나공방", photos: new Map(library.map((p) => [p.path, p])), bearWhite: "", bearInk: "", picture: (p, half) => { const q = library.find((x) => x.path === p); return { href: p, w: q.w * (half ? 1 : 2), h: q.h * (half ? 1 : 2) }; } };
    const sets = [1, 2, 3].flatMap((n) => [[1, 2, 3, 4, 5, 6], [0, 2, 0, 3, 0, 4], []].map((picks) => week({ cover_photo: 5, class_photos: picks }, { style, library,
      brief: { info: ["오전반\n10:00–12:00\n30,000원", "오후반\n14:00–16:00\n30,000원"], days: ["2026-12-28", "2027-01-02"].map((date) => ({ date, classes: Array(n).fill(name) })) } })));
    sets.push(...[(i) => i + 2, () => 0].map((photo) => infoSlides({ title: "석고 부케 오래 두는 방법", title_en: "Caring for Your Plaster Bouquet", cover_photo: 1,
      tips: tips(5, photo).map((t) => ({ ...t, title: "햇빛이 바로 드는 창가는 피하기", title_en: "Keep It Out of Sunlight", body: "오래 두면 색이 바랠 수 있어요. 선반 안쪽이나 그늘진 벽에 두는 편이 좋고 가끔 자리를 바꿔 주세요." })) }, library, style, END)));
    for (const slides of sets) slides.forEach((s, i) => {
      const svg = slideSvg(slides, i, style, kit), where = JSON.stringify([style, r, name.length, i, s.type, s.names.length, s.photos]);
      cards++;
      assert.ok(!/NaN|undefined|(?<!fill-|stop-)opacity=/.test(svg), where);
      const texts = [...svg.matchAll(/<text x="(-?\d+)" y="(-?\d+)"[^>]*font-weight="(\d+)" font-size="([\d.]+)" text-anchor="(\w+)"[^>]*>([^<]*)</g)].map(([, x, y, weight, size, anchor, t]) => {
        const text = t.replace(/&#\d+;/g, "x"), w = [...text].reduce((n, c) => n + (c === " " ? 0.27 : /[가-힣]/.test(c) ? (weight === "300" ? 0.86 : 0.96) : /[A-Z]/.test(c) ? (weight === "300" ? 0.68 : CAPS[c.charCodeAt(0) - 65] / 100) : /[a-z0-9]/.test(c) ? 0.55 : 0.35), 0) * size;
        const x0 = anchor === "end" ? x - w : +x;
        return { x0, x1: x0 + w, y0: y - size * 0.75, y1: +y + size * 0.1, text };
      }).filter((t) => t.text);
      for (const t of texts) assert.ok(t.x0 >= 50 && t.x1 <= 1036 && t.y0 >= 40 && t.y1 <= 1320, `${where} 화면 밖: ${JSON.stringify(t)}`);
      texts.forEach((t, k) => texts.slice(k + 1).forEach((u) => assert.ok(t.x1 <= u.x0 || u.x1 <= t.x0 || t.y1 <= u.y0 || u.y1 <= t.y0, `${where} 글씨 겹침: ${t.text} / ${u.text}`)));
      if (style === "magazine") return;
      const works = box(/<(?:svg|image)(?: href="[a-f]")? x="(-?[\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, svg.replace(/^<svg[^>]*>/, "")).filter(([, , w]) => w > 0 && w !== 220);
      works.forEach(([x, y, w, h], k) => {
        assert.ok(y >= 280 && (y + h === 1102 || s.type === "tip" && y + h < 1102) && (x + w <= 1010 || s.type === "cover") && (x >= 70 || i === (hasLeaf(slides) ? 2 : 1)), `${where} 작품 자리: ${[x, y, w, h]}`);
        works.slice(k + 1).forEach(([a, b, c, d]) => assert.ok(x + w <= a || a + c <= x || y + h <= b || b + d <= y, `${where} 작품 겹침`));
        for (const t of texts) assert.ok(t.x1 <= x || x + w <= t.x0 || t.y1 <= y || y + h <= t.y0 + (s.type === "day" ? 20 : 0), // 이름은 밑선에 살짝 겹친다
          `${where} 글씨가 작품을 가림: ${t.text}`);
      });
    });
  }
  assert.ok(cards > 700, String(cards));
});

test("전시 벽 수업 글은 메인 사진에 이름을 나열하고, 그 뒤로는 작품만 걸고, 셋째 장에 한마디를 적는다", () => {
  const slides = week({ cover_photo: 1, class_photos: [2, 3, 0, 4] });
  const kit = { brand: "수나공방", photos: new Map(photos.map((p) => [p.path, p])), picture: () => ({ href: "p", w: 4, h: 3 }), bearWhite: "", bearInk: "", leaf: "leaf-photo" };
  const svg = slides.map((_, i) => slideSvg(slides, i, "wall", kit));
  assert.deepEqual(svg.map((x) => x.includes("leaf-photo")), [true, false, false, false, false, false]);
  assert.deepEqual(svg.map((x) => x.includes("#2F4A3E")), [false, true, true, true, true, true]);
  for (const [k, name] of ["가", "나", "라", "다"].entries()) assert.ok(svg[0].includes(`>${k + 1}_ ${name}<`));
  const recap = weekSlides({ info: [], days: ["06", "13"].map((d) => ({ date: `2026-12-${d}`, classes: [`작품${d}`] })) }, { main_photo: 6, cover_photo: 0, class_photos: [1, 2], line: "첫 줄\n둘째 줄" }, photos, "wall", END, "2026-12-29T10:00:00Z");
  const cards = recap.map((_, i) => slideSvg(recap, i, "wall", kit)), shown = cards.map((x) => x.includes("작품06") || x.includes("작품13"));
  assert.deepEqual(shown, [true, false, false, false, false]);
  assert.ok(!cards[0].includes("leaf-photo")); // 고른 메인 사진이 나뭇잎을 대신한다
  assert.deepEqual([...cards[2].matchAll(/y="(\d+)"[^>]*>(첫 줄|둘째 줄)</g)].map((m) => +m[1]), [1039, 1097]); // 그림 밑선에 맞춘다
  assert.deepEqual(svg.slice(1), slides.slice(1).map((_, i) => slideSvg(slides.slice(1), i, "wall", kit)));
  assert.equal(hasLeaf(week({ cover_photo: 1, class_photos: [2] }, { style: "magazine" })), false);
});

test("작게 거는 작품은 절반 크기 파일을, 화면을 채우는 사진은 원래 크기를 쓴다", () => {
  const map = new Map(["a.jpg", "b.jpg", "c.jpg"].map((p) => [p, { w: 540, h: 720, fx: 0.5, fy: 0.5 }]));
  const cover = week({ cover_photo: 0, class_photos: [] })[0], day = { ...week({ cover_photo: 0, class_photos: [] })[2], names: ["가", "나"], photos: ["b.jpg", "c.jpg"] };
  const slides = [{ ...cover, photos: ["a.jpg"] }, { ...day, names: ["가"], photos: ["b.jpg"] }, day];
  assert.deepEqual([0, 1, 2].map((i) => slideFiles(slides, i, "wall", map)), [["a.jpg"], ["a.jpg", "b.jpg"], ["b-s.jpg", "c-s.jpg"]]);
  assert.deepEqual(slideFiles(slides, 2, "magazine", map).sort(), ["b.jpg", "c-s.jpg"]);
});

test("JPEG 크기를 읽고 다른 파일은 거른다", () => {
  assert.deepEqual(jpegSize(new Uint8Array([255, 216, 255, 224, 0, 4, 0, 0, 255, 192, 0, 17, 8, 5, 70, 4, 56, 3, 0, 0])), { w: 1080, h: 1350 });
  assert.equal(jpegSize(new Uint8Array([137, 80, 78, 71, 0, 0, 0, 0, 0, 0, 0, 0])), null);
});

test("카드 글자는 줄바꿈되고 특수문자가 안전하다", () => {
  assert.ok(wrap("가나다라마바사 ".repeat(10).trim(), 50, 880).length > 1);
  assert.deepEqual(wrap("벽에 걸 때는 두 곳을 고정하기", 31, 235), ["벽에 걸 때는", "두 곳을 고정하기"]);
  const kit = { brand: "수나<공방>", photos: new Map(), picture: () => null, bearWhite: "", bearInk: "" };
  for (const style of ["wall", "magazine"]) {
    const slides = info(3, { style }).map((x) => ({ ...x, title: "<b>&\"", body: "🌿끝 3개", head: "봄 Class" }));
    const all = slides.map((_, i) => slideSvg(slides, i, style, kit)).join("");
    assert.ok(!all.includes("<b>") && !all.includes("🌿") && all.includes("끝 3개") && all.includes('font-family="Suna Title"') && !all.includes("NaN"));
  }
});

test("클로드가 쓴 글은 형식을 확인하고, 틀린 곳을 알려 준다", () => {
  const settings = { brand_name: "수나공방", brand_info: "", tone: "", keywords: "", end_text: "끝", end_en: "End" };
  const post = { kind: "card", style: "wall", topic: "", note: "", photos: [], brief: null, scheduled_at: iso(T) };
  const shelf = ["a.jpg", "b.jpg"].map((path) => ({ path, label: path, w: 10, h: 10, fx: 0.5, fy: 0.5, recent: false }));
  const tip = (photo) => ({ title: "물기 피하기", title_en: "Keep It Dry", body: "그늘에 둬요.", photo });
  const draft = { topic: "보관법", caption: "글", hashtags: ["공방"], blog: { title: "제목", body: "본문", tags: [] },
    title: "오래 두는 법", title_en: "Care Tips", cover_photo: 2, source: "", tips: [tip(0), tip(1), tip(99)] };
  const d = readDraft(post, settings, draft, shelf);
  assert.equal(d.slides.length, 5);
  assert.deepEqual(d.slides[0].photos, ["b.jpg"]);
  assert.ok(writingJob(post, settings, [], shelf).input.includes("[2] b.jpg"));
  const wrong = (patch, where) => assert.throws(() => readDraft(post, settings, { ...draft, ...patch }, shelf), (e) => e instanceof NeedsUser && e.message.startsWith(where));
  wrong({ caption: undefined }, "draft.caption");
  wrong({ caption: " " }, "draft.caption");
  wrong({ blog: { title: "제목", body: "본문", tags: [1] } }, "draft.blog.tags[0]");
  wrong({ title: "가".repeat(19) }, "draft.title");
  wrong({ tips: [tip(0), { ...tip(0), body: "가".repeat(81) }] }, "draft.tips[1].body");
  wrong({ tips: [tip(0)] }, "draft.tips");
  wrong({ cover_photo: 1.5 }, "draft.cover_photo");
});

test("다음 달 수업을 적으면 마지막 장의 흰 캔버스에 들어가고 달 이름이 캔버스 높이에 맞는다", () => {
  const recap = week({ cover_photo: 0, class_photos: [] }, { at: "2027-01-28T10:00:00Z", brief: { info: [], days: ["07", "14", "21"].map((d) => ({ date: `2027-01-${d}`, classes: ["가"] })), next: { month: "2027-02", classes: [] } } });
  assert.deepEqual(recap.map((x) => x.right), ["", "", "Class 1", "Class 2", "Class 3", "February"]);
  assert.deepEqual([recap[0].info, recap[5].photos], [["2027, 3-Week Course"], [""]]);
  for (let m = 1; m <= 12; m++) {
    const next = { month: `2027-${String(m).padStart(2, "0")}`, classes: [1, 2, 3, 4].map((n) => ({ name: `수업 ${n} 아주 긴 이름의 만들기`, note: `설명 ${n}` })) };
    const s = week({ cover_photo: 0, class_photos: [] }, { brief: { ...WEEK, next } }), i = s.length - 1;
    assert.deepEqual([s[i].title, s[i].names.length], [`${m}월 수업`, 4]);
    const svg = slideSvg(s, i, "wall", { brand: "", photos: new Map(), picture: () => null, bearWhite: "", bearInk: "" });
    const [, x, size, name] = svg.match(/translate\((\d+) \d+\) rotate\(90\)"><text[^>]*font-size="(\d+)"[^>]*>([A-Z]+)</);
    const long = [...name].reduce((n, c) => n + CAPS[c.charCodeAt(0) - 65] / 100, 0) * size;
    assert.ok(long <= 840 && +x + size * 0.7 <= 1008, `${name} ${long}`);
    if (name.length > 5) assert.ok(long > 760, `${name} ${long}`);
  }
});

test("특별수업 글은 표지와 영상을 묶어 올리고, 영상 처리가 끝나야 묶는다", async () => {
  const states = ["IN_PROGRESS", "FINISHED", "FINISHED"];
  let children;
  const x = setup({ kind: "story", images: ["1.jpg"], videos: ["v.mp4"] }, { status: async () => states.shift(), createCarousel: async (ids) => { children = ids; return "box"; } });
  await x.step();
  assert.deepEqual([x.post.status, children], ["published", ["item", "clip"]]);
  assert.ok(x.calls.indexOf("createCarousel") > x.calls.lastIndexOf("createVideo") + 2);
  const y = setup({ kind: "story", images: ["1.jpg"], videos: ["v.mp4"] }, { status: async () => "ERROR" });
  await y.step();
  assert.deepEqual([y.post.status, y.calls.includes("createCarousel")], ["ready", false]);
});

test("특별수업 표지와 회색 노트", () => {
  const settings = { brand_name: "수나공방", brand_info: "", tone: "", keywords: "", end_text: "끝", end_en: "End" };
  const base = { topic: "", caption: "글", hashtags: [], blog: { title: "", body: "", tags: [] }, title: "비밀 정원", title_en: "Secret Garden" };
  const story = { kind: "story", style: "magazine", topic: "", note: "", photos: [], brief: { info: [], days: [{ date: "2026-12-05", classes: ["가"] }] }, scheduled_at: iso(T) };
  const [cover, ...rest] = readDraft(story, settings, { ...base, cover_photo: 2 }, photos).slides;
  assert.deepEqual([cover.left, cover.photos, rest.length], ["December 5, 2026", ["b"], 0]);
  assert.throws(() => readDraft(story, settings, { ...base, cover_photo: 0 }, photos), NeedsUser);
  const note = { ...story, kind: "card", style: "note", brief: null };
  assert.ok(writingJob(note, settings, [], []).instructions.includes("교육 미술"));
  const body = "가나다 라마바 ".repeat(16).trim();
  const kit = { brand: "수나공방", photos: new Map(photos.map((p) => [p.path, p])), picture: () => ({ href: "", w: 4, h: 3 }), bearWhite: "", bearInk: "" };
  for (const photo of [0, 1]) {
    const { slides } = readDraft(note, settings, { ...base, cover_photo: 0, source: "어느 대학교 자료", tips: [1, 2, 3].map((n) => ({ title: "사람이 집보다 훨씬 큰 이유는", title_en: "Why So Big", body, photo: photo && n })) }, photos);
    assert.equal(slides.at(-1).body, "어느 대학교 자료");
    slides.forEach((s, i) => {
      const svg = slideSvg(slides, i, "note", kit), ys = [...svg.matchAll(/<text x="\d+" y="(\d+)"/g)].map((m) => +m[1]);
      assert.ok(Math.max(...ys) <= (s.photos[0] ? 650 : 1300) && !svg.includes("NaN"), `${i} ${ys}`);
    });
  }
});

test("영상 여러 개: 처리가 길어지면 다시 올리지 않고 이어서 기다린다", async () => {
  let done = false, n = 0, children;
  const x = setup({ kind: "photo", images: ["1.jpg"], videos: ["a.mp4", "b.mp4", "c.mp4"] }, {
    createVideo: async () => `v${++n}`, status: async (id) => id === "v3" && !done ? "IN_PROGRESS" : "FINISHED",
    createCarousel: async (ids) => { children = ids; return "box"; } });
  await x.step();
  assert.deepEqual([x.post.status, x.post.ig_children, children], ["ready", ["item", "v1", "v2", "v3"], undefined]);
  done = true;
  await x.step();
  assert.deepEqual([x.post.status, children, n], ["published", ["item", "v1", "v2", "v3"], 3]);
  const y = setup({ images: ["1.jpg"], videos: ["a.mp4"], ig_children: ["item", "old"] }, { status: async () => "EXPIRED" });
  await y.step();
  assert.deepEqual(y.post.ig_children, []);
});

test("릴스는 표지와 함께 한 번에 만들고 처리를 기다린다", async () => {
  let args, n = 0;
  const x = setup({ kind: "photo", reel: true, images: ["1.jpg"], videos: ["a.mp4"] }, {
    createReel: async (...a) => { args = a; return "reel"; }, status: async () => ++n > 9 ? "FINISHED" : "IN_PROGRESS" });
  await x.step();
  assert.deepEqual([x.post.status, x.post.ig_container, args], ["publishing", "reel", ["https://x/a.mp4", "https://x/1.jpg", "글"]]);
  await x.step();
  assert.equal(x.post.status, "published");
  assert.equal(x.calls.filter((c) => c === "createReel").length, 1);
});
