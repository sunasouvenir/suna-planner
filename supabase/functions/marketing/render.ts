// SVG → JPEG (인스타그램 API는 JPEG만 받는다)
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import jpeg from "npm:jpeg-js@0.4.4";
import { Buffer } from "node:buffer";

const CDN = "https://cdn.jsdelivr.net/npm";
let ready: Promise<Uint8Array[]> | null = null;

async function get(url: string) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`글꼴을 불러오지 못했어요 (${r.status})`);
  return new Uint8Array(await r.arrayBuffer());
}

async function load() {
  const [wasm, bold, regular] = await Promise.all([
    get(`${CDN}/@resvg/resvg-wasm@2.6.2/index_bg.wasm`),
    get(`${CDN}/pretendard@1.3.9/dist/public/static/alternative/Pretendard-Bold.ttf`),
    get(`${CDN}/pretendard@1.3.9/dist/public/static/alternative/Pretendard-Regular.ttf`),
  ]);
  await initWasm(wasm);
  return [bold, regular];
}

export async function toJpeg(svg: string): Promise<Uint8Array> {
  ready ??= load().catch((e) => { ready = null; throw e; });
  const fontBuffers = await ready;
  const img = new Resvg(svg, { font: { fontBuffers, defaultFontFamily: "Pretendard", loadSystemFonts: false } }).render();
  const out = jpeg.encode({ data: Buffer.from(img.pixels), width: img.width, height: img.height }, 90);
  return new Uint8Array(out.data);
}
