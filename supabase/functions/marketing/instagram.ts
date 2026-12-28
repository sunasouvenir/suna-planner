// 인스타그램 공식 게시 API. Meta 앱을 만든 방식에 따라 토큰과 주소가 다르다.
// - 통합 로그인(Unified Login, 새 앱의 기본): graph.facebook.com, 기본 설정이면 토큰이 만료되지 않는다
// - 인스타 로그인(Instagram Login): graph.instagram.com, 토큰이 IG로 시작하고 60일마다 갱신해야 한다
import { NeedsUser } from "./core.ts";

export const expires = (token: string) => token.startsWith("IG");
const api = (token: string) => `https://graph.${expires(token) ? "instagram" : "facebook"}.com/v27.0`;

async function call(url: string, params: Record<string, string>, method = "GET", f = fetch) {
  const body = new URLSearchParams(params);
  const res = method === "GET"
    ? await f(`${url}?${body}`, { signal: AbortSignal.timeout(30_000) })
    : await f(url, { method, body, signal: AbortSignal.timeout(60_000) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) {
    const e = json.error ?? {};
    if (e.code === 190) throw new NeedsUser("인스타그램 연결이 끊어졌어요. 설정에서 토큰을 새로 넣어 주세요.");
    if (e.code === 10 || e.code === 200) throw new NeedsUser("인스타그램 게시 권한이 없어요. 토큰 권한을 확인해 주세요.");
    throw new Error(`인스타그램 오류: ${e.error_user_msg ?? e.message ?? res.status}`);
  }
  return json;
}

export function instagram(token: string, userId: string, f = fetch) {
  const access_token = token, V = api(token);
  return {
    async createItem(image_url: string, caption: string | null) {
      const extra: Record<string, string> = caption === null ? { is_carousel_item: "true" } : { caption };
      return (await call(`${V}/${userId}/media`, { image_url, ...extra, access_token }, "POST", f)).id as string;
    },
    /** 여러 장 글에 넣는 영상 */
    async createVideo(video_url: string) {
      return (await call(`${V}/${userId}/media`, { media_type: "VIDEO", video_url, is_carousel_item: "true", access_token }, "POST", f)).id as string;
    },
    /** 릴스는 프로필 첫 화면에도 보이게 올린다 */
    async createReel(video_url: string, cover_url: string, caption: string) {
      return (await call(`${V}/${userId}/media`,
        { media_type: "REELS", video_url, cover_url, share_to_feed: "true", caption, access_token }, "POST", f)).id as string;
    },
    async createCarousel(children: string[], caption: string) {
      return (await call(`${V}/${userId}/media`,
        { media_type: "CAROUSEL", children: children.join(","), caption, access_token }, "POST", f)).id as string;
    },
    async status(id: string) {
      return (await call(`${V}/${id}`, { fields: "status_code", access_token }, "GET", f)).status_code as string;
    },
    async publish(creation_id: string) {
      return (await call(`${V}/${userId}/media_publish`, { creation_id, access_token }, "POST", f)).id as string;
    },
    async permalink(id: string) {
      return ((await call(`${V}/${id}`, { fields: "permalink", access_token }, "GET", f)).permalink ?? null) as string | null;
    },
  };
}

export async function whoAmI(access_token: string, f = fetch) {
  if (!expires(access_token)) {
    const { data } = await call(`${api(access_token)}/me/assigned_instagram_accounts`, { fields: "id,username", access_token }, "GET", f);
    if (!data?.length) throw new NeedsUser("이 토큰에 연결된 인스타 계정이 없어요. 토큰을 만들 때 공방 계정을 골라 주세요.");
    if (data.length > 1) throw new NeedsUser("이 토큰에 인스타 계정이 여러 개 들어 있어요. 토큰을 만들 때 공방 계정 하나만 골라 주세요.");
    return { user_id: String(data[0].id), username: String(data[0].username ?? "") };
  }
  const me = await call(`${api(access_token)}/me`, { fields: "user_id,username", access_token }, "GET", f);
  const row = Array.isArray(me.data) ? me.data[0] : me;
  if (!row?.user_id) throw new NeedsUser("이 토큰으로 계정을 찾지 못했어요.");
  return { user_id: String(row.user_id), username: String(row.username ?? "") };
}

export async function refreshToken(access_token: string, f = fetch) {
  const r = await call("https://graph.instagram.com/refresh_access_token", { grant_type: "ig_refresh_token", access_token }, "GET", f);
  return { token: String(r.access_token), expiresIn: Number(r.expires_in) };
}
