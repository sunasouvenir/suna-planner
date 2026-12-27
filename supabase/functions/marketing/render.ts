// SVG → JPEG (인스타그램 API는 JPEG만 받는다)
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import jpeg from "npm:jpeg-js@0.4.4";
import { Buffer } from "node:buffer";

const CDN = "https://cdn.jsdelivr.net/npm";
const ASSETS = Deno.env.get("MARKETING_ASSETS") ?? "https://sunasouvenir.github.io/suna-planner/marketing/assets";
type Loaded = { fontBuffers: Uint8Array[]; bearWhite: string; bearInk: string };
let ready: Promise<Loaded> | null = null;

async function get(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`글꼴을 불러오지 못했어요 (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}
export const dataUri = (b: Uint8Array, type = "jpeg") => `data:image/${type};base64,${Buffer.from(b).toString("base64")}`;

async function load(): Promise<Loaded> {
  const [wasm, white, ink, ...fontBuffers] = await Promise.all([
    `${CDN}/@resvg/resvg-wasm@2.6.2/index_bg.wasm`,
    `${ASSETS}/bear-white.png`, `${ASSETS}/bear-ink.png`,
    `${CDN}/pretendard@1.3.9/dist/public/static/alternative/Pretendard-Light.ttf`,
    `${ASSETS}/SunaTitle-Bold.otf`, `${ASSETS}/ArchivoWide-Light.ttf`, `${ASSETS}/ArchivoWide-ExtraBold.ttf`,
  ].map(get));
  await initWasm(wasm);
  return { fontBuffers, bearWhite: dataUri(white, "png"), bearInk: dataUri(ink, "png") };
}
export const assets = () => ready ??= load().catch((e) => { ready = null; throw e; });

export async function toJpeg(svg: string): Promise<Uint8Array> {
  const { fontBuffers } = await assets();
  const img = new Resvg(svg, { font: { fontBuffers, defaultFontFamily: "Pretendard", loadSystemFonts: false } }).render();
  return new Uint8Array(jpeg.encode({ data: Buffer.from(img.pixels), width: img.width, height: img.height }, 90).data);
}
