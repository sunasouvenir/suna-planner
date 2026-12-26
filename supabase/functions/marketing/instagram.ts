// Instagram API with Instagram Login (공식 게시 API)
import { NeedsUser } from "./core.ts";

const BASE = "https://graph.instagram.com";
const V = `${BASE}/v27.0`;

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
  const access_token = token;
  return {
    async createItem(image_url: string, caption: string | null) {
      const extra: Record<string, string> = caption === null ? { is_carousel_item: "true" } : { caption };
      return (await call(`${V}/${userId}/media`, { image_url, ...extra, access_token }, "POST", f)).id as string;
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
  const me = await call(`${V}/me`, { fields: "user_id,username", access_token }, "GET", f);
  const row = Array.isArray(me.data) ? me.data[0] : me;
  if (!row?.user_id) throw new NeedsUser("이 토큰으로 계정을 찾지 못했어요.");
  return { user_id: String(row.user_id), username: String(row.username ?? "") };
}

export async function refreshToken(access_token: string, f = fetch) {
  const r = await call(`${BASE}/refresh_access_token`, { grant_type: "ig_refresh_token", access_token }, "GET", f);
  return { token: String(r.access_token), expiresIn: Number(r.expires_in) };
}
