// Claude로 인스타 글, 카드 문구, 네이버 블로그 원고를 쓰고, 보관함 사진을 살펴본다.
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";
import { type Blog, type Draft, NeedsUser, type Post, type Settings } from "./core.ts";
import { infoSlides, type LibraryPhoto, type Tip, weekSlides } from "./slides.ts";

const MODEL = "claude-opus-5-6";
const str = { type: "string" }, int = { type: "integer" };
const arr = (items: unknown) => ({ type: "array", items });
const obj = (properties: Record<string, unknown>) =>
  ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });

const COMMON = { topic: str, caption: str, hashtags: arr(str), blog: obj({ title: str, body: str, tags: arr(str) }) };
const SCHEMA = {
  photo: obj(COMMON),
  card: obj({ ...COMMON, title: str, title_en: str, tips: arr(obj({ title: str, title_en: str, body: str, photo: int })), cover_photo: int }),
  week: obj({ ...COMMON, cover_photo: int, class_photos: arr(int) }),
};
type Common = { topic: string; caption: string; hashtags: string[]; blog: Blog };
type CardDraft = Common & { title: string; title_en: string; tips: Tip[]; cover_photo: number };
type WeekDraft = Common & { cover_photo: number; class_photos: number[] };

const SYSTEM = `당신은 작은 공방의 인스타그램과 네이버 블로그 글을 쓰는 한국어 마케팅 작가입니다.
이 글은 사람의 검토 없이 그대로 게시됩니다. 그래서 정확함이 가장 중요합니다.

사실 관계
- 가격, 날짜, 시간, 위치, 연락처, 할인, 행사, 수강생 수, 후기, 수상 경력은 제공된 정보에 있을 때만 씁니다. 없으면 언급하지 않습니다.
- 손님이나 학생의 말, 있었던 일을 지어내지 않습니다. 정보가 부족하면 재료, 만드는 과정, 보관법처럼 일반적으로 맞는 이야기를 씁니다.
- 치료나 발달 효과를 단정하지 않습니다.
- 사진 속 사람의 신원, 나이, 학교를 추측하거나 적지 않습니다.

인스타그램 caption
- 첫 줄에서 무엇에 관한 글인지 바로 알 수 있게 씁니다. 전체 300~600자, 짧은 문단으로 나눕니다.
- 해시태그는 caption에 넣지 말고 hashtags에만 # 없이 5개까지 넣습니다. 지역과 주제를 구체적으로 담습니다.

blog (네이버 블로그)
- title은 검색할 만한 핵심어를 앞쪽에 자연스럽게 넣어 35자 이내.
- body는 1,200~1,800자. 마크다운 기호 없이 일반 텍스트로 쓰고, 소제목은 한 줄로 따로 두며 문단 사이는 빈 줄로 띄웁니다. 이미지를 넣을 자리에 [사진 1]처럼 적고, 안내된 이미지 수를 넘기지 않습니다.
- 핵심어를 억지로 반복하지 않습니다. tags는 # 없이 10개 이내.

"요즘 같은 시대에", "특별한 경험을 선사합니다" 같은 상투적인 문구와 과장된 최상급 표현은 피합니다.`;

const PHOTO_RULE = `사진 번호는 아래 사진 보관함의 번호입니다. 한 번호는 한 번만 쓰고, 맞는 사진이 없으면 0을 적습니다. 최근에 쓴 사진보다 다른 사진을 먼저 고릅니다.`;
const FORMAT = {
  photo: "",
  card: `카드뉴스 문구 (여백이 넓은 디자인이라 짧을수록 좋습니다. 이모지는 쓰지 않습니다)
- title: 표지 제목 14자 이내. 몇 가지인지는 따로 표시되므로 쓰지 않습니다.
- title_en: 표지 맨 위에 크게 들어가는 영어 제목. 22자 이내의 자연스럽고 쉬운 영어로, 각 낱말의 첫 글자를 대문자로 씁니다. 예: Caring for Your Bouquet
- tips: 3개 또는 5개. 한 장에 하나씩 들어갑니다. title은 16자 이내로 그것만 읽어도 뜻이 통하게, title_en은 같은 뜻의 짧은 영어 18자 이내(예: Keep It Dry), body는 두 문장 60자 이내.
- tips의 photo와 cover_photo: ${PHOTO_RULE} 내용과 어긋나지만 않으면 공방 분위기를 보여 주는 사진도 괜찮습니다. 표지는 위쪽이 단순한 사진이 좋습니다.`,
  week: `주간 수업 안내입니다. 카드의 수업 이름, 날짜, 시간과 가격은 입력한 그대로 들어가므로 따로 쓰지 않습니다.
- caption과 blog에는 제공된 수업과 날짜, 안내 내용을 정확히 옮깁니다. 올리는 날이 바뀔 수 있으니 "이번 주", "다음 주", "내일" 대신 날짜로 적습니다. 수업 이름만으로 알 수 없는 내용을 지어내지 않습니다.
- class_photos: 수업 순서대로 사진 번호를 하나씩, 수업 수와 똑같은 개수로 적습니다. ${PHOTO_RULE} 그 수업의 작품이라고 볼 수 있는 사진만 고릅니다.
- cover_photo: 표지에 쓸 사진 번호. 위쪽이 단순한 사진이 좋습니다.`,
};

function client(s: Settings, timeout: number) {
  if (!s.anthropic_key) throw new NeedsUser("설정에서 Claude API 키를 먼저 넣어 주세요.");
  // 재시도는 단계 처리에서 맡으므로 SDK 재시도는 끈다(서버 실행 시간 150초 제한).
  return new Anthropic({ apiKey: s.anthropic_key, timeout, maxRetries: 0 });
}

async function ask<T>(c: Anthropic, schema: Record<string, unknown>, system: string, images: string[], text: string, max_tokens: number): Promise<T> {
  try {
    const res = await c.beta.messages.create({
      model: MODEL,
      max_tokens,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system,
      output_config: { effort: "low", format: { type: "json_schema", schema } },
      messages: [{
        role: "user",
        content: [
          ...images.map((url) => ({ type: "image" as const, source: { type: "url" as const, url } })),
          { type: "text" as const, text },
        ],
      }],
    });
    if (res.stop_reason === "refusal") throw new NeedsUser("이 내용으로는 글을 쓸 수 없었어요. 주제를 바꿔 주세요.");
    if (res.stop_reason !== "end_turn") throw new Error("글이 끝까지 작성되지 않았어요.");
    return JSON.parse(res.content.map((b) => (b.type === "text" ? b.text : "")).join("")) as T;
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new NeedsUser("Claude API 키가 맞지 않아요. 설정에서 확인해 주세요.");
    if (e instanceof Anthropic.BadRequestError) throw new NeedsUser(`Claude 요청이 거절됐어요. 잔액과 설정을 확인해 주세요. (${e.message})`);
    if (e instanceof Anthropic.RateLimitError) throw new Error("Claude 사용량 한도에 걸렸어요. 잠시 뒤 다시 시도해요.");
    if (e instanceof Anthropic.APIConnectionError) throw new Error("Claude에 연결하지 못했어요.");
    throw e;
  }
}

const day = (t: string | number, dateStyle: "full" | "long" = "full") =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle }).format(new Date(t));

export type Shelf = (LibraryPhoto & { recent: boolean })[];

export async function writeDraft(post: Post, s: Settings, recent: string[], photoUrls: string[], shelf: Shelf): Promise<Draft> {
  const c = client(s, 130_000);
  const classes = (post.brief?.days ?? []).flatMap((d) => d.classes.map((name) => `${day(d.date)} - ${name}`));
  const text = [
    `공방 이름: ${s.brand_name}`,
    `공방 정보: ${s.brand_info || "(없음)"}`,
    `말투: ${s.tone}`,
    `알리고 싶은 핵심어: ${s.keywords || "(없음)"}`,
    `게시일: ${day(post.scheduled_at)}`,
    post.kind === "photo" ? `형식: 사진 ${photoUrls.length}장` : post.kind === "card" ? "형식: 카드뉴스 (블로그 이미지는 표지와 항목마다 한 장씩)" : `형식: 주간 수업 안내 (블로그 이미지는 ${(post.brief?.days.length ?? 0) + 1}장)`,
    `주제: ${post.topic || (post.kind === "week" ? "이번 주 수업 안내" : "(직접 정하기. 공방 정보에 맞고 최근 주제와 겹치지 않게)")}`,
    `메모: ${post.note || "(없음)"}`,
    ...(post.kind === "week" ? [`수업:\n${classes.map((l, i) => `${i + 1}. ${l}`).join("\n")}`, `안내 내용:\n${post.brief!.info.filter(Boolean).join("\n\n") || "(없음)"}`] : []),
    ...(post.kind === "photo" ? [] : [`사진 보관함:\n${shelf.map((p, i) => `[${i + 1}] ${p.label || "설명 없음"}${p.recent ? " (최근에 씀)" : ""}`).join("\n") || "(비어 있음)"}`]),
    `최근 주제: ${recent.join(" / ") || "(없음)"}`,
  ].join("\n");

  const system = [SYSTEM, FORMAT[post.kind]].filter(Boolean).join("\n\n");
  const d = await ask<Common>(c, SCHEMA[post.kind], system, photoUrls, text, 16000);
  const common = { topic: d.topic, caption: d.caption, hashtags: d.hashtags, blog: d.blog };
  if (post.kind === "photo") return { ...common, slides: [] };
  if (post.kind === "week") return { ...common, slides: weekSlides(post.brief!, d as WeekDraft, shelf, post.style, s, post.scheduled_at) };
  const card = d as CardDraft;
  if (card.tips.length < 2) throw new Error("카드 내용이 너무 짧아요.");
  return { ...common, slides: infoSlides({ ...card, tips: card.tips.slice(0, 7) }, shelf, post.style, s) };
}

/** (w, h는 url 사진의 크기) 보관함에 넣은 사진이 무엇인지, 잘라도 남아야 할 곳이 어디인지 알아낸다 */
export async function describePhoto(url: string, w: number, h: number, s: Settings) {
  const r = await ask<{ label: string; x: number; y: number; people: boolean }>(client(s, 60_000),
    obj({ label: str, x: int, y: int, people: { type: "boolean" } }),
    "공방 홍보에 쓸 사진을 정리합니다. 보이는 것만 적고 사람의 신원이나 나이는 추측하지 않습니다.",
    [url],
    `이 사진의 크기는 ${w}×${h} 픽셀입니다.
- label: 무엇을 찍은 사진인지 30자 이내의 한국어로. 작품이면 재료와 모양을 적습니다.
- x, y: 세로로 길게 잘라도 꼭 남아야 하는 부분의 중심 좌표를 이 사진의 픽셀로.
- people: 얼굴을 알아볼 수 있는 사람이 있으면 true. 손이나 뒷모습만 있으면 false.`, 4000);
  const at = (v: number, full: number) => Math.min(Math.max(v / full, 0), 1);
  return { label: r.label.slice(0, 80), fx: at(r.x, w), fy: at(r.y, h), auto: !r.people };
}
