// SVG → JPEG (인스타그램 API는 JPEG만 받는다)
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import jpeg from "npm:jpeg-js@0.4.4";
import { Buffer } from "node:buffer";

const CDN = "https://cdn.jsdelivr.net/npm";
const ASSETS = Deno.env.get("MARKETING_ASSETS") ?? "https://sunasouvenir.github.io/suna-planner/marketing/assets";
type Loaded = { fontBuffers: Uint8Array[]; bearWhite: string; bearInk: string };
let ready: Promise<Loaded> | null = null;

// Edge Function의 CPU 제한(2초)은 요청마다가 아니라 켜져 있는 동안의 합계다.
// 많이 쓴 서버가 카드를 더 그리면 도중에 꺼지므로, 다음에 켜지는 서버로 넘긴다.
let spent = 0;
export const tired = () => spent > Number(Deno.env.get("MARKETING_CPU_MS") ?? 700);

async function get(url: string, tries = 3): Promise<Uint8Array> {
  const r = await fetch(url);
  // 글꼴 서버가 가끔 이유 없이 거절한다. 바로 다시 받으면 된다.
  if (!r.ok && tries > 1) { await r.body?.cancel(); return get(url, tries - 1); }
  if (!r.ok) throw new Error(`글꼴을 불러오지 못했어요 (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}
export const dataUri = (b: Uint8Array, type = "jpeg") => `data:image/${type};base64,${Buffer.from(b).toString("base64")}`;

async function load(): Promise<Loaded> {
  const [wasm, white, ink, ...fontBuffers] = await Promise.all([
    `${CDN}/@resvg/resvg-wasm@2.6.2/index_bg.wasm`,
    `${ASSETS}/bear-white.png`, `${ASSETS}/bear-ink.png`,
    `${CDN}/pretendard@1.3.9/dist/public/static/alternative/Pretendard-Light.ttf`,
    `${CDN}/pretendard@1.3.9/dist/public/static/alternative/Pretendard-SemiBold.ttf`,
    `${ASSETS}/SunaTitle-Bold.otf`, `${ASSETS}/ArchivoWide-ExtraBold.ttf`,
  ].map((url) => get(url)));
  const start = performance.now();
  await initWasm(wasm);
  spent += performance.now() - start;
  return { fontBuffers, bearWhite: dataUri(white, "png"), bearInk: dataUri(ink, "png") };
}
export const assets = () => ready ??= load().catch((e) => { ready = null; throw e; });

export async function toJpeg(svg: string): Promise<Uint8Array> {
  const { fontBuffers } = await assets();
  const start = performance.now();
  const img = new Resvg(svg, { font: { fontBuffers, defaultFontFamily: "Pretendard", loadSystemFonts: false } }).render();
  const out = new Uint8Array(jpeg.encode({ data: Buffer.from(img.pixels), width: img.width, height: img.height }, 90).data);
  spent += performance.now() - start;
  return out;
}
