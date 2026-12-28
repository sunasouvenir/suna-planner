// 글은 클로드가 이 서버 밖에서 쓴다(서버는 돈이 드는 AI를 부르지 않는다).
// 여기서는 클로드에게 줄 안내를 만들고, 써 온 글을 확인해 카드로 바꾼다.
import { type Blog, type Draft, NeedsUser, type Post, type Settings } from "./core.ts";
import { infoSlides, type LibraryPhoto, storySlides, type Tip, weekSlides } from "./slides.ts";

const str = { type: "string" }, int = { type: "integer" };
const arr = (items: unknown) => ({ type: "array", items });
const obj = (properties: Record<string, unknown>) =>
  ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });

const COMMON = { topic: str, caption: str, hashtags: arr(str), blog: obj({ title: str, body: str, tags: arr(str) }) };
const SCHEMA = {
  photo: obj(COMMON),
  card: obj({ ...COMMON, title: str, title_en: str, tips: arr(obj({ title: str, title_en: str, body: str, photo: int })), cover_photo: int, source: str }),
  story: obj({ ...COMMON, title: str, title_en: str, cover_photo: int }),
  week: obj({ ...COMMON, main_photo: int, cover_photo: int, class_photos: arr(int), line: str }),
};
type Common = { topic: string; caption: string; hashtags: string[]; blog: Blog };
type CardDraft = Common & { title: string; title_en: string; tips: Tip[]; cover_photo: number; source: string };
type StoryDraft = Common & { title: string; title_en: string; cover_photo: number };
type WeekDraft = Common & { main_photo: number; cover_photo: number; class_photos: number[]; line: string };

const SYSTEM = `당신은 작은 공방의 인스타그램과 네이버 블로그 글을 쓰는 한국어 마케팅 작가입니다.
이 글은 사람의 검토 없이 그대로 게시됩니다. 그래서 정확함이 가장 중요합니다.

사실 관계
- 가격, 날짜, 시간, 위치, 연락처, 할인, 행사, 수강생 수, 후기, 수상 경력은 제공된 정보에 있을 때만 씁니다. 없으면 언급하지 않습니다.
- 손님이나 학생의 말, 있었던 일을 지어내지 않습니다. 정보가 부족하면 재료, 만드는 과정, 보관법처럼 일반적으로 맞는 이야기를 씁니다.
- 치료나 발달 효과를 단정하지 않습니다.
- 사진 속 사람의 신원, 나이, 학교를 추측하거나 적지 않습니다.

인스타그램 caption
- 공방 주인이 직접 쓴 아래 글의 순서, 말투, 이모지, 줄바꿈을 따릅니다. 귀엽고 편한 말투(~입니당, ~아욤)를 씁니다. 내용은 이번 글의 정보로 바꾸고, 모르는 수업 이야기는 지어내지 않습니다.
"""
안녕하세요 수나공방입니다.😊🤍

12월 일요일마다 수업 진행된 작품 모아봣어요!
롯데백화점 대구점 문화센터 창의융합 미술 수업에서 완성한 작품들입니당🍀

12월 1주, 가우디의 구엘공원을 배우고, 수호신 도마뱀을 만들며 나만의 수호신을 만들어요!
수호신의 이름과 무엇을 지킬지도 적어주었답니다😏

12월 2주, 달 표면에 난 상처 이야기에서 출발한 달토끼 스노우 볼🌙.
스노우 볼 안에 저마다 다른 토끼가 앉아 있어요🐰
(주마다 한 문단씩)

우리 친구들 다양한 지식들을 통해, 미술을 배우는 시간😌🤍
즐겁게 배우는 만큼! 기억도 배가 되는 것 같아욤!

1월에는 2027년 양의 해를 담은 아기 양 열쇠고리로 시작해
외계인 모빌, 복 거울, 눈사람을 차례로 만들어 볼꺼에요!

우린 또 다음 달에 보자고 인사하구 왓어용😆
See you in January🤍
"""
- 해시태그는 caption에 넣지 말고 hashtags에만 # 없이 5개까지 넣습니다. 지역과 주제를 구체적으로 담습니다.

blog (네이버 블로그)
- title은 검색할 만한 핵심어를 앞쪽에 자연스럽게 넣어 35자 이내.
- body는 1,200~1,800자. 마크다운 기호 없이 일반 텍스트로 쓰고, 소제목은 한 줄로 따로 두며 문단 사이는 빈 줄로 띄웁니다. 이미지를 넣을 자리에 [사진 1]처럼 적고, 안내된 이미지 수를 넘기지 않습니다.
- 핵심어를 억지로 반복하지 않습니다. tags는 # 없이 10개 이내.

"요즘 같은 시대에", "특별한 경험을 선사합니다" 같은 상투적인 문구와 과장된 최상급 표현은 피합니다.`;

const PHOTO_RULE = `사진 번호는 아래 사진 보관함의 번호입니다. 한 번호는 한 번만 쓰고, 맞는 사진이 없으면 0을 적습니다. 최근에 쓴 사진보다 다른 사진을 먼저 고릅니다.`;
const FORMAT = {
  photo: "사진 글입니다. post.photos의 사진을 모두 열어 직접 본 뒤, 보이는 것에 맞게 씁니다.",
  card: `카드뉴스 문구 (여백이 넓은 디자인이라 짧을수록 좋습니다. 이모지는 쓰지 않습니다)
- title: 표지 제목 14자 이내. 몇 가지인지는 따로 표시되므로 쓰지 않습니다.
- title_en: 표지 맨 위에 크게 들어가는 영어 제목. 22자 이내의 자연스럽고 쉬운 영어로, 각 낱말의 첫 글자를 대문자로 씁니다. 예: Caring for Your Bouquet
- tips: 3개 또는 5개. 한 장에 하나씩 들어갑니다. title은 16자 이내로 그것만 읽어도 뜻이 통하게, title_en은 같은 뜻의 짧은 영어 18자 이내(예: Keep It Dry), body는 두 문장 60자 이내.
- tips의 photo와 cover_photo: ${PHOTO_RULE} 내용과 어긋나지만 않으면 공방 분위기를 보여 주는 사진도 괜찮습니다. 표지는 위쪽이 단순한 사진이 좋습니다.
- source: 참고한 책이나 논문, 기관 자료의 이름. 카드 마지막 장에 들어갑니다. 없으면 빈 글자.`,
  story: `특별수업 글입니다. 잡지 표지 한 장 뒤에 그날 수업을 자막으로 적은 영상이 붙습니다.
- caption: 메모에 적힌 그날의 수업과 아이들 이야기로 씁니다. 메모에 없는 아이들의 말이나 행동은 지어내지 않고, 아이 이름은 쓰지 않습니다.
- title: 표지 제목 14자 이내. title_en: 영어 제목 22자 이내.
- cover_photo: 이 수업의 사진 번호. 꼭 고릅니다.`,
  week: `주간 수업 안내입니다. 카드의 수업 이름, 날짜, 시간과 가격은 입력한 그대로 들어가므로 따로 쓰지 않습니다.
- caption과 blog에는 제공된 수업과 날짜, 안내 내용을 정확히 옮깁니다. 올리는 날이 바뀔 수 있으니 "이번 주", "다음 주", "내일" 대신 날짜로 적습니다. 수업 이름만으로 알 수 없는 내용을 지어내지 않습니다.
- 수업 날짜가 모두 게시일보다 앞서면 그 수업에서 만든 작품을 보여 주는 글로 씁니다. 신청할 수 있는 수업처럼 쓰지 않습니다.
- class_photos: 수업 순서대로 사진 번호를 하나씩, 수업 수와 똑같은 개수로 적습니다. ${PHOTO_RULE} 그 수업의 작품이라고 볼 수 있는 사진만 고릅니다.
- main_photo: 첫 장에 가득 깔 그달의 메인 사진 번호. 설명에 "메인 사진"이라고 적힌, 그달 분위기의 사진만 고릅니다(12월은 트리 사진이었습니다). 없으면 0을 적고, 그러면 나뭇잎 사진이 들어갑니다.
- cover_photo: 잡지 표지나, 첫 수업의 작품 사진이 없을 때 둘째 장에 쓸 사진 번호. 전시 벽은 첫 수업의 작품이 둘째 장에서 셋째 장으로 이어지므로 0을 적습니다.
- line: 셋째 장 빈 벽에 적는 이달의 한마디. 그달 수업을 묶어 주는 말을 세 줄, 한 줄 16자 이내로 적고 줄은 \\n으로 나눕니다. 이모지는 쓰지 않습니다. 예: 건축가, 과학, 그림책, 명화.\\n출발점은 매번 달랐고,\\n작품은 이쁘게 남았어요.`,
};

// deno-lint-ignore no-explicit-any
type Any = any;

/** 써 온 글이 정해 둔 형식과 맞는지 확인한다. 틀린 곳을 알려 주면 클로드가 고쳐서 다시 낸다. */
function check(schema: Any, v: Any, at = "draft") {
  const bad = (want: string) => { throw new NeedsUser(`${at}: ${want} 형식이어야 해요.`); };
  if (schema.type === "object") {
    if (!v || typeof v !== "object" || Array.isArray(v)) bad("object");
    for (const k of schema.required) check(schema.properties[k], v[k], `${at}.${k}`);
  } else if (schema.type === "array") {
    if (!Array.isArray(v)) bad("array");
    v.forEach((x: Any, i: number) => check(schema.items, x, `${at}[${i}]`));
  } else if (schema.type === "integer" ? !Number.isInteger(v) : typeof v !== "string") bad(schema.type);
}
function short(text: string, max: number, name: string) {
  const n = [...text.trim()].length;
  if (!n || n > max) throw new NeedsUser(`${name}: ${max}자 이내로 적어야 해요. (지금 ${n}자)`);
}

/** 교육 미술 지식을 전하는 베이지 노트에만 더하는 안내 */
const NOTE = `교육 미술 지식을 알리는 글입니다. 부모가 읽고 아이의 그림이나 만들기를 더 잘 이해하게 돕습니다.
- 주제를 정한 뒤 웹에서 대학, 논문, 미술관, 공공기관 자료를 찾아 직접 읽고, 두 곳 이상에서 확인한 내용만 씁니다. 찾은 자료 이름을 source에 적습니다.
- 나이는 대략의 기준이라고 밝히고, 아이의 수준이나 심리를 진단하지 않습니다.
- tips는 3개, body는 두세 문장 110자까지 쓸 수 있습니다.
- 사진은 내용과 정확히 맞는 것만 고릅니다. 없으면 0을 적습니다.`;

const day = (t: string | number, dateStyle: "full" | "long" = "full") =>
  new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle }).format(new Date(t));

export type Shelf = (LibraryPhoto & { recent: boolean })[];

/** 글 한 건을 쓰는 데 필요한 안내, 내용, 답의 형식 */
export function writingJob(post: Post, s: Settings, recent: string[], shelf: Shelf) {
  const classes = (post.brief?.days ?? []).flatMap((d) => d.classes.map((name) => `${day(d.date)} - ${name}`));
  const text = [
    `공방 이름: ${s.brand_name}`,
    `공방 정보: ${s.brand_info || "(없음)"}`,
    `말투: ${s.tone}`,
    `알리고 싶은 핵심어: ${s.keywords || "(없음)"}`,
    `게시일: ${day(post.scheduled_at)}`,
    post.kind === "photo" ? `형식: 사진 ${post.photos.length}장` : post.kind === "card" ? "형식: 카드뉴스 (블로그 이미지는 표지와 항목마다 한 장씩)" : post.kind === "story" ? "형식: 특별수업 (블로그 이미지는 표지 한 장)" : `형식: 주간 수업 안내 (블로그 이미지는 ${(post.brief?.days.length ?? 0) + 1}장)`,
    `주제: ${post.topic || (post.kind === "week" ? "이번 주 수업 안내" : "(직접 정하기. 공방 정보에 맞고 최근 주제와 겹치지 않게)")}`,
    `메모: ${post.note || "(없음)"}`,
    ...(post.kind === "week" ? [`수업:\n${classes.map((l, i) => `${i + 1}. ${l}`).join("\n")}`, `안내 내용:\n${post.brief!.info.filter(Boolean).join("\n\n") || "(없음)"}`, `다음 달 수업:\n${post.brief!.next?.classes.map((c) => `- ${c.name} (${c.note})`).join("\n") || "(없음)"}`] : []),
    ...(post.kind === "photo" ? [] : [`사진 보관함:\n${shelf.map((p, i) => `[${i + 1}] ${p.label || "설명 없음"}${p.recent ? " (최근에 씀)" : ""}`).join("\n") || "(비어 있음)"}`]),
    `최근 주제: ${recent.join(" / ") || "(없음)"}`,
  ].join("\n");

  return { instructions: [SYSTEM, FORMAT[post.kind], post.style === "note" && NOTE].filter(Boolean).join("\n\n"), input: text, schema: SCHEMA[post.kind] };
}

export function readDraft(post: Post, s: Settings, draft: unknown, shelf: LibraryPhoto[]): Draft {
  check(SCHEMA[post.kind], draft);
  const d = draft as Common;
  if (!d.caption.trim()) throw new NeedsUser("draft.caption: 비어 있어요.");
  const common = { topic: d.topic, caption: d.caption, hashtags: d.hashtags, blog: d.blog };
  if (post.kind === "photo") return { ...common, slides: [] };
  if (post.kind === "week" && (d as WeekDraft).line.split("\n").some((l) => [...l.trim()].length > 20)) throw new NeedsUser("draft.line: 한 줄은 16자 이내로 적어야 해요.");
  if (post.kind === "week") return { ...common, slides: weekSlides(post.brief!, d as WeekDraft, shelf, post.style, s, post.scheduled_at) };
  if (post.kind === "story") {
    const story = d as StoryDraft;
    short(story.title, 18, "draft.title"); short(story.title_en, 26, "draft.title_en");
    if (!shelf[story.cover_photo - 1]) throw new NeedsUser("draft.cover_photo: 표지에 쓸 사진을 골라야 해요.");
    return { ...common, slides: storySlides(story, shelf, post.brief?.days[0]?.date ?? "") };
  }
  const card = d as CardDraft;
  if (card.tips.length < 2 || card.tips.length > 7) throw new NeedsUser("draft.tips: 3개 또는 5개를 적어야 해요.");
  short(card.title, 18, "draft.title"); short(card.title_en, 26, "draft.title_en");
  card.tips.forEach((t, i) => { short(t.title, 20, `draft.tips[${i}].title`); short(t.title_en, 24, `draft.tips[${i}].title_en`); short(t.body, post.style === "note" ? 130 : 80, `draft.tips[${i}].body`); });
  return { ...common, slides: infoSlides(card, shelf, post.style, s) };
}

export const PHOTO_JOB = `공방 홍보에 쓸 사진을 정리합니다. 사진마다 url을 열어 직접 보고 updateLibrary로 저장합니다. 보이는 것만 적고 사람의 신원이나 나이는 추측하지 않습니다.
- label: 무엇을 찍은 사진인지 30자 이내의 한국어로. 작품이면 재료와 모양을 적습니다.
- fx, fy: 세로로 길게 잘라도 꼭 남아야 하는 부분의 중심. 왼쪽 위가 0, 오른쪽 아래가 1입니다.
- auto: 얼굴을 알아볼 수 있는 사람이 있으면 false. 손이나 뒷모습만 있거나 사람이 없으면 true.`;
