// 예약 계산과 게시 단계 처리. 외부 서비스는 deps로 받아 테스트할 수 있게 한다.

import type { Brief, Slide, Style } from "./slides.ts";

export type Blog = { title: string; body: string; tags: string[] };
export type Post = {
  id: string; kind: "photo" | "card" | "week" | "story"; topic: string; note: string; photos: string[]; brief: Brief | null; style: Style;
  scheduled_at: string; status: string; resume_status: string | null; caption: string;
  slides: Slide[]; images: string[]; blog: Blog | null;
  videos: string[]; // 이미지 뒤에 차례로 붙이는 영상
  reel: boolean; // 영상 하나를 릴스로 올린다. 이미지는 표지로 쓴다
  ig_children: string[]; ig_container: string | null; attempts: number; lease_until: string;
};
export type Settings = {
  brand_name: string; brand_info: string; tone: string; keywords: string; end_text: string; end_en: string;
  post_days: number[]; post_time: string; auto_topic: boolean; paused: boolean;
  ig_token: string | null; ig_user_id: string | null;
};
export type Draft = { topic: string; caption: string; hashtags: string[]; slides: Slide[]; blog: Blog };

export type Deps = {
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  renderSlide: (post: Post, index: number, settings: Settings) => Promise<string>;
  publicUrl: (path: string) => string;
  save: (patch: Record<string, unknown>) => Promise<void>;
  ig: {
    createItem: (url: string, caption: string | null) => Promise<string>;
    createVideo: (url: string) => Promise<string>;
    createReel: (url: string, cover: string, caption: string) => Promise<string>;
    createCarousel: (children: string[], caption: string) => Promise<string>;
    status: (container: string) => Promise<string>;
    publish: (container: string) => Promise<string>;
    permalink: (media: string) => Promise<string | null>;
  };
};

/** 다시 시도해도 소용없어 사용자가 고쳐야 하는 오류 */
export class NeedsUser extends Error {}

const KST = 9 * 3600_000;
const DAY = 24 * 3600_000;
export const MAX_ATTEMPTS = 4;
const TOO_LATE = 12 * 3600_000;

/** 정해 둔 요일·시간 중 비어 있는 가장 가까운 시각 */
export function nextSlot(now: number, days: number[], time: string, taken: number[]): number | null {
  const [h, m] = time.split(":").map(Number);
  const midnight = Math.floor((now + KST) / DAY) * DAY; // 한국 자정을 UTC처럼 표현한 값
  for (let i = 0; i < 366; i++) {
    const day = midnight + i * DAY;
    if (!days.includes(new Date(day).getUTCDay())) continue;
    const slot = day + (h * 60 + m) * 60_000 - KST;
    if (slot < now + 10 * 60_000) continue;
    if (taken.some((t) => Math.abs(t - slot) < 60_000)) continue;
    return slot;
  }
  return null;
}

/** 본문과 해시태그를 합치고 인스타그램 한도(2,200자, 해시태그 5개)에 맞춘다 */
export function buildCaption(text: string, hashtags: string[]): string {
  const tags = [...new Set(hashtags.map((t) => t.replace(/[#\s]/g, "")).filter(Boolean))]
    .slice(0, 5).map((t) => "#" + t).join(" ");
  const body = Array.from(text.trim()).slice(0, 2200 - Array.from(tags).length - 2).join("");
  return tags ? `${body}\n\n${tags}` : body;
}

/** 글 한 건을 한 단계 진행한다. 결과는 deps.save로만 저장한다. */
export async function advance(post: Post, settings: Settings, d: Deps): Promise<void> {
  try {
    if (post.status === "rendering") return await render(post, settings, d);
    if (post.status === "ready" || post.status === "publishing") return await publish(post, d);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    const attempts = post.attempts + 1;
    if (e instanceof NeedsUser || attempts >= MAX_ATTEMPTS) {
      await d.save({ status: "failed", resume_status: post.status, error: message, attempts });
    } else {
      const wait = 60_000 * 2 ** (attempts - 1);
      await d.save({ status: post.status, error: message, attempts,
        next_try_at: new Date(d.now() + wait).toISOString() });
    }
  }
}

async function render(post: Post, settings: Settings, d: Deps) {
  // 서버의 CPU 제한 때문에 한 번에 한 장만 그린다.
  const images = [...post.images, await d.renderSlide(post, post.images.length, settings)];
  await d.save({ images, status: images.length >= post.slides.length ? "ready" : "rendering", attempts: 0, error: null });
}

/** 영상은 모두 처리가 끝나야 묶을 수 있다. 한 번에 1분까지만 기다린다. */
async function waitForVideos(videos: string[], d: Deps) {
  for (let i = 0, left = videos; ; i++) {
    const states = await Promise.all(left.map((id) => d.ig.status(id)));
    if (states.some((s) => s === "ERROR" || s === "EXPIRED")) {
      await d.save({ ig_children: [], keep_lease: true });
      throw new Error("인스타그램이 영상을 처리하지 못했어요.");
    }
    left = left.filter((_, k) => states[k] !== "FINISHED");
    if (!left.length) return;
    if (i >= 12) throw new Error("인스타그램이 아직 영상을 처리하고 있어요.");
    await d.sleep(5000);
  }
}

async function publish(post: Post, d: Deps) {
  if (!post.ig_container && d.now() - Date.parse(post.scheduled_at) > TOO_LATE) {
    throw new NeedsUser("예약 시간이 12시간 넘게 지나서 올리지 않았어요. 시간을 다시 정해 주세요.");
  }
  if (!post.images.length) throw new NeedsUser("올릴 이미지가 없어요.");

  let container = post.ig_container;
  if (!container) {
    const urls = post.images.map(d.publicUrl);
    if (post.reel) {
      container = await d.ig.createReel(d.publicUrl(post.videos[0]), urls[0], post.caption);
    } else if (urls.length === 1 && !post.videos.length) {
      container = await d.ig.createItem(urls[0], post.caption);
    } else {
      let children = post.ig_children;
      if (!children.length) {
        children = [];
        for (const url of urls) children.push(await d.ig.createItem(url, null));
        for (const v of post.videos) children.push(await d.ig.createVideo(d.publicUrl(v)));
        // 영상 처리가 길어지면 다음 차례에 이어서 기다리도록 번호를 남긴다
        if (post.videos.length) await d.save({ ig_children: children, keep_lease: true });
      }
      if (post.videos.length) await waitForVideos(children.slice(urls.length), d);
      container = await d.ig.createCarousel(children, post.caption);
    }
    // 게시 전에 번호를 먼저 저장한다. 중간에 끊겨도 아래에서 이미 올라갔는지 확인할 수 있다.
    await d.save({ status: "publishing", ig_container: container, keep_lease: true });
    post.status = "publishing";
  }

  let state = await d.ig.status(container);
  for (let i = 0; i < 6 && state === "IN_PROGRESS"; i++) {
    await d.sleep(5000);
    state = await d.ig.status(container);
  }
  if (state === "PUBLISHED") {
    return await d.save({ status: "published", published_at: new Date(d.now()).toISOString(), error: null });
  }
  if (state === "ERROR" || state === "EXPIRED") {
    await d.save({ ig_container: null, ig_children: [], keep_lease: true });
    throw new Error("인스타그램이 파일을 처리하지 못했어요.");
  }
  if (state !== "FINISHED") throw new Error("인스타그램이 아직 파일을 처리하고 있어요.");

  const media = await d.ig.publish(container);
  const permalink = await d.ig.permalink(media).catch(() => null);
  await d.save({ status: "published", ig_media_id: media, permalink,
    published_at: new Date(d.now()).toISOString(), error: null, attempts: 0 });
}
