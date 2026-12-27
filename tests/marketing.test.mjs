// 실행: node --experimental-strip-types --test tests/marketing.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { advance, buildCaption, NeedsUser, nextSlot } from "../supabase/functions/marketing/core.ts";
import { instagram } from "../supabase/functions/marketing/instagram.ts";
import { slideImages, slideSvg, wrap } from "../supabase/functions/marketing/cards.ts";
import { dateLines, infoSlides, jpegSize, mergeSlides, weekSlides } from "../supabase/functions/marketing/slides.ts";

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
    caption: "글", slides: [{}, {}], brief: null, images: ["1.jpg", "2.jpg"], blog: null,
    ig_container: null, attempts: 0, lease_until: "", ...over };
  const calls = [];
  const deps = {
    now: () => T, sleep: async () => {}, publicUrl: (p) => "https://x/" + p,
    save: async (patch) => { Object.assign(post, patch); },
    write: async () => ({ topic: "주제", caption: "글", hashtags: ["t"], slides: [{}], blog: { title: "", body: "", tags: [] } }),
    renderSlide: async (_, i) => `${i}.jpg`,
    ig: Object.fromEntries(Object.entries({
      createItem: async () => "item", createCarousel: async () => "box", status: async () => "FINISHED",
      publish: async () => "media", permalink: async () => "https://insta/p", ...ig,
    }).map(([k, f]) => [k, async (...a) => { calls.push(k); return f(...a); }])),
  };
  return { post, calls, step: () => advance({ ...post }, {}, deps) };
}

test("글쓰기 → 카드 → 게시까지 이어진다", async () => {
  const x = setup({ status: "new", images: [], slides: [] });
  await x.step(); assert.equal(x.post.status, "rendering"); assert.equal(x.post.topic, "주제");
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
  const ig = instagram("tok", "42", f);
  await ig.createItem("https://x/1.jpg", null);
  await ig.createCarousel(["1", "2"], "글");
  assert.equal(seen[0][0], "https://graph.instagram.com/v27.0/42/media");
  assert.deepEqual(seen[0][1], { image_url: "https://x/1.jpg", is_carousel_item: "true", access_token: "tok" });
  assert.deepEqual(seen[1][1], { media_type: "CAROUSEL", children: "1,2", caption: "글", access_token: "tok" });
  const bad = instagram("tok", "42", async () => new Response('{"error":{"code":190}}', { status: 400 }));
  await assert.rejects(bad.publish("1"), NeedsUser);
});

const photos = ["a", "b", "c", "d", "e", "f"].map((p) => ({ path: p, label: p, w: 4, h: 3, fx: 0.5, fy: 0.5 }));
const tips = (n, photo = (i) => i + 2) => Array.from({ length: n }, (_, i) => ({ title: `t${i + 1}`, body: `b${i + 1}`, photo: photo(i) }));
const info = (n, photo, library = photos) => infoSlides({ title: "제목", word: "보관법", tips: tips(n, photo), cover_photo: 1 }, library, ["p1", "p2"]);

test("정보 카드는 사진 장과 글 장을 번갈아 놓고 모든 항목을 한 번씩 담는다", () => {
  const s = info(5);
  assert.deepEqual(s.map((x) => x.type), ["cover", "split", "text", "split"]);
  assert.equal(s[0].right, "5가지");
  assert.deepEqual([s[1].items, s[2].title, s[3].items, s[3].number, s[3].flip], [["t1", "t2"], "t3", ["t4", "t5"], 4, true]);
  assert.deepEqual(s.flatMap((x) => x.photos), ["a", "b", "c", "e", "f"]);
});

test("사진이 없거나 번호가 잘못되면 글 장으로 만들고 같은 사진을 두 번 쓰지 않는다", () => {
  assert.deepEqual(info(3, () => 0, []).map((x) => x.type), ["cover", "text", "text", "text"]);
  assert.equal(info(3, () => 0, [])[0].paper, "p1");
  assert.deepEqual(info(3, () => 1).flatMap((x) => x.photos), ["a"]);
  assert.deepEqual(info(3, () => 99).map((x) => x.type), ["cover", "text", "text", "text"]);
});

test("주간 안내는 요일마다 한 장이고 맞는 사진이 없는 수업은 비워 둔다", () => {
  const brief = { info: ["오전반", ""], days: [{ date: "2027-01-07", classes: ["다"] }, { date: "2027-01-04", classes: ["가", "나"] }, { date: "2027-01-05", classes: ["라"] }] };
  const s = weekSlides(brief, { cover_photo: 0, class_photos: [2, 3, 0, 4] }, photos, [], "문의는 DM");
  assert.deepEqual(s.map((x) => x.word), ["", "MONDAY", "TUESDAY", "THURSDAY", "SEE YOU"]);
  assert.deepEqual([s[0].title, s[0].right], ["JAN 2027", "4 — 5\n7"]);
  assert.deepEqual(s.map((x) => x.photos), [["a"], ["b", "c"], [], ["d"], []]);
  assert.equal(dateLines(["2027-01-31", "2027-02-01", "2027-02-03"]), "31 — 1\n3");
});

test("화면에서 고칠 때 장의 구조와 모르는 사진은 바뀌지 않는다", () => {
  const s = mergeSlides(info(3), [{ type: "end", title: "새 제목", photos: ["f"] }, { items: ["새 내용"], photos: ["x", "d"] }], new Set(["d", "f"]));
  assert.deepEqual([s[0].type, s[0].title, s[0].photos], ["cover", "새 제목", ["f"]]);
  assert.deepEqual([s[1].items, s[1].photos], [["새 내용", "t2"], ["b", "d"]]);
});

test("카드 칸에 맞는 크기의 사진을 원래 크기 그대로 잘라 쓴다", () => {
  const s = { ...info(3)[1], photos: ["a.jpg", "b.jpg"], paper: "p.jpg" };
  assert.deepEqual(slideImages(s), [{ path: "a.jpg", half: false }, { path: "b.jpg", half: true }, { path: "p.jpg", half: true }]);
  const pictures = new Map([["a.jpg", { href: "A", w: 1080, h: 1440, fx: 1, fy: 0.9 }], ["b-s.jpg", { href: "B", w: 900, h: 675, fx: 0.5, fy: 0.5 }], ["p-s.jpg", { href: "P", w: 540, h: 675 }]]);
  const svg = slideSvg(s, { brand: "", pictures, bearWhite: "", bearInk: "" });
  for (const box of ['viewBox="540 90 540 1350"', 'viewBox="180 0 540 675"', 'viewBox="0 0 540 675"']) assert.ok(svg.includes(box), box);
});

test("JPEG 크기를 읽고 다른 파일은 거른다", () => {
  assert.deepEqual(jpegSize(new Uint8Array([255, 216, 255, 224, 0, 4, 0, 0, 255, 192, 0, 17, 8, 5, 70, 4, 56, 3, 0, 0])), { w: 1080, h: 1350 });
  assert.equal(jpegSize(new Uint8Array([137, 80, 78, 71, 0, 0, 0, 0, 0, 0, 0, 0])), null);
});

test("카드 글자는 줄바꿈되고 특수문자가 안전하다", () => {
  assert.ok(wrap("가나다라마바사 ".repeat(10).trim(), 50, 880).length > 1);
  assert.deepEqual(wrap("석고 부케", 30, 60, false, 300), ["석고", "부케"]);
  assert.deepEqual(wrap("벽에 걸 때는 두 곳을 고정하기", 31, 235), ["벽에 걸 때는", "두 곳을 고정하기"]);
  const kit = { brand: "수나<공방>", pictures: new Map(), bearWhite: "", bearInk: "" };
  const all = info(3, undefined).map((x) => slideSvg({ ...x, title: "<b>&\"", body: "🌿끝 3개" }, kit)).join("");
  assert.ok(!all.includes("<b>") && !all.includes("🌿") && all.includes("끝 3개") && !all.includes("NaN"));
});
