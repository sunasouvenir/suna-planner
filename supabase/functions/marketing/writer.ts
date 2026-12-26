// Claude로 인스타 글, 카드뉴스, 네이버 블로그 원고를 한 번에 쓴다.
import Anthropic from "npm:@anthropic-ai/sdk@1.25.0";
import { type Draft, NeedsUser, type Post, type Settings } from "./core.ts";

const str = { type: "string" };
const obj = (properties: Record<string, unknown>) =>
  ({ type: "object", properties, required: Object.keys(properties), additionalProperties: false });
const SCHEMA = obj({
  topic: str,
  caption: str,
  hashtags: { type: "array", items: str },
  cards: { type: "array", items: obj({ title: str, body: str }) },
  blog: obj({ title: str, body: str, tags: { type: "array", items: str } }),
});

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

cards (카드뉴스일 때만, 사진 글이면 빈 배열)
- 5~7장. 첫 장은 표지로 title 22자 이내, body는 한 줄 부제. 가운데 장은 한 장에 한 가지 내용, title 20자 이내, body 90자 이내. 마지막 장은 간단한 안내.
- 이모지를 쓰지 않습니다.

blog (네이버 블로그)
- title은 검색할 만한 핵심어를 앞쪽에 자연스럽게 넣어 35자 이내.
- body는 1,200~1,800자. 마크다운 기호 없이 일반 텍스트로 쓰고, 소제목은 한 줄로 따로 두며 문단 사이는 빈 줄로 띄웁니다. 이미지를 넣을 자리에 [사진 1]처럼 적고, 제공된 이미지 수를 넘기지 않습니다. 카드뉴스 글이면 카드 이미지를 사진으로 셉니다.
- 핵심어를 억지로 반복하지 않습니다. tags는 # 없이 10개 이내.

"요즘 같은 시대에", "특별한 경험을 선사합니다" 같은 상투적인 문구와 과장된 최상급 표현은 피합니다.`;

export async function writeDraft(post: Post, s: Settings, recent: string[], photoUrls: string[]): Promise<Draft> {
  if (!s.anthropic_key) throw new NeedsUser("설정에서 Claude API 키를 먼저 넣어 주세요.");
  // 재시도는 게시 단계 처리에서 맡으므로 SDK 재시도는 끈다(서버 실행 시간 150초 제한).
  const client = new Anthropic({ apiKey: s.anthropic_key, timeout: 130_000, maxRetries: 0 });
  const today = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "full" }).format(new Date(post.scheduled_at));
  const brief = [
    `공방 이름: ${s.brand_name}`,
    `공방 정보: ${s.brand_info || "(없음)"}`,
    `말투: ${s.tone}`,
    `알리고 싶은 핵심어: ${s.keywords || "(없음)"}`,
    `게시일: ${today}`,
    `형식: ${post.kind === "card" ? "카드뉴스" : `사진 ${photoUrls.length}장`}`,
    `주제: ${post.topic || "(직접 정하기. 공방 정보에 맞고 최근 주제와 겹치지 않게)"}`,
    `메모: ${post.note || "(없음)"}`,
    `최근 주제: ${recent.join(" / ") || "(없음)"}`,
  ].join("\n");

  try {
    const res = await client.beta.messages.create({
      model: "claude-opus-5-6",
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM,
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      messages: [{
        role: "user",
        content: [
          ...photoUrls.map((url) => ({ type: "image" as const, source: { type: "url" as const, url } })),
          { type: "text" as const, text: brief },
        ],
      }],
    });
    if (res.stop_reason === "refusal") throw new NeedsUser("이 주제로는 글을 쓸 수 없었어요. 주제를 바꿔 주세요.");
    if (res.stop_reason !== "end_turn") throw new Error("글이 끝까지 작성되지 않았어요.");
    return JSON.parse(res.content.map((b) => (b.type === "text" ? b.text : "")).join("")) as Draft;
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new NeedsUser("Claude API 키가 맞지 않아요. 설정에서 확인해 주세요.");
    if (e instanceof Anthropic.BadRequestError) throw new NeedsUser(`Claude 요청이 거절됐어요. 잔액과 설정을 확인해 주세요. (${e.message})`);
    if (e instanceof Anthropic.RateLimitError) throw new Error("Claude 사용량 한도에 걸렸어요. 잠시 뒤 다시 시도해요.");
    if (e instanceof Anthropic.APIConnectionError) throw new Error("Claude에 연결하지 못했어요.");
    throw e;
  }
}
