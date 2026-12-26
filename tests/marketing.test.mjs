// 실행: node --experimental-strip-types --test tests/marketing.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { advance, buildCaption, NeedsUser, nextSlot } from "../supabase/functions/marketing/core.ts";
import { instagram } from "../supabase/functions/marketing/instagram.ts";
import { cardSvg, wrap } from "../supabase/functions/marketing/cards.ts";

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
    caption: "글", cards: [{ title: "a", body: "" }, { title: "b", body: "" }], images: ["1.jpg", "2.jpg"], blog: null,
    ig_container: null, attempts: 0, lease_until: "", ...over };
  const calls = [];
  const deps = {
    now: () => T, sleep: async () => {}, publicUrl: (p) => "https://x/" + p,
    save: async (patch) => { Object.assign(post, patch); },
    write: async () => ({ topic: "주제", caption: "글", hashtags: ["t"], cards: [{ title: "a", body: "" }], blog: { title: "", body: "", tags: [] } }),
    renderCard: async (_, i) => `${i}.jpg`,
    ig: Object.fromEntries(Object.entries({
      createItem: async () => "item", createCarousel: async () => "box", status: async () => "FINISHED",
      publish: async () => "media", permalink: async () => "https://insta/p", ...ig,
    }).map(([k, f]) => [k, async (...a) => { calls.push(k); return f(...a); }])),
  };
  return { post, calls, step: () => advance({ ...post }, {}, deps) };
}

test("글쓰기 → 카드 → 게시까지 이어진다", async () => {
  const x = setup({ status: "new", images: [], cards: [] });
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

test("카드 글자는 줄바꿈되고 특수문자가 안전하다", () => {
  assert.ok(wrap("가나다라마바사 ".repeat(10).trim(), 50, 880).length > 1);
  const svg = cardSvg([{ title: "<b>&\"", body: "🌿끝" }], 0, "수나");
  assert.ok(!svg.includes("<b>") && !svg.includes("🌿"));
});
