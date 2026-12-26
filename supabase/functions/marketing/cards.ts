// 카드뉴스 디자인(SVG). 1080×1350, 인스타 4:5 비율.
import type { Card } from "./core.ts";

const W = 1080, H = 1350, PAD = 100;
const FONT = "Pretendard";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// 글꼴에 없는 그림문자와 XML에 쓸 수 없는 제어문자를 뺀다
const clean = (s: string) =>
  s.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/[\u0000-\u0009\u000B-\u001F\uFFFE\uFFFF]/g, " ").replace(/ {2,}/g, " ").trim();

function width(s: string, size: number) {
  let w = 0;
  for (const c of s) w += c === " " ? 0.27 : /[\u0020-\u007E]/.test(c) ? (/[A-Z0-9MW@%&]/.test(c) ? 0.72 : 0.58) : 0.9;
  return w * size;
}

export function wrap(text: string, size: number, max: number): string[] {
  const lines: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const joined = line ? `${line} ${word}` : word;
      if (width(joined, size) <= max) { line = joined; continue; }
      if (line) lines.push(line);
      line = "";
      for (const c of word) {
        if (width(line + c, size) > max) { lines.push(line); line = ""; }
        line += c;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** 정해진 높이에 들어갈 때까지 글자 크기를 줄인다 */
function fit(text: string, sizes: number[], lh: number, maxH: number) {
  for (const size of sizes) {
    const lines = wrap(text, size, W - PAD * 2);
    if (lines.length * size * lh <= maxH) return { size, lines, height: lines.length * size * lh };
  }
  const size = sizes[sizes.length - 1];
  const lines = wrap(text, size, W - PAD * 2).slice(0, Math.floor(maxH / (size * lh)));
  return { size, lines, height: lines.length * size * lh };
}

function block(b: { size: number; lines: string[] }, y: number, lh: number, fill: string, weight: number) {
  return b.lines.map((l, i) =>
    `<text x="${PAD}" y="${Math.round(y + b.size * (0.95 + i * lh))}" font-family="${FONT}" font-weight="${weight}" font-size="${b.size}" fill="${fill}">${esc(l)}</text>`
  ).join("");
}

export function cardSvg(cards: Card[], index: number, brand: string): string {
  const cover = index === 0;
  const last = index === cards.length - 1 && !cover;
  const dark = cover || last;
  const bg = cover ? "#92675C" : last ? "#3D2B26" : "#F8EFEC";
  const ink = dark ? "#FFFAF9" : "#3D2B26";
  const soft = dark ? "#F1DDD5" : "#6B4F47";
  const title = fit(clean(cards[index].title), cover ? [112, 100, 88, 76, 64] : [76, 68, 60, 52], 1.28, cover ? 600 : 330);
  const body = clean(cards[index].body) ? fit(clean(cards[index].body), cover ? [46, 42, 38] : [48, 44, 40, 36, 32], 1.6, cover ? 260 : 620) : null;
  const total = title.height + (body ? 48 + body.height : 0);
  const top = cover ? H - 210 - total : Math.max(200, (H - total) / 2 - 20);
  const dots = cards.map((_, i) =>
    `<circle cx="${W - PAD - (cards.length - 1 - i) * 26}" cy="${H - 98}" r="${i === index ? 8 : 5}" fill="${ink}" fill-opacity="${i === index ? 1 : 0.35}"/>`).join("");
  // 표지의 겹친 원은 석고 부케를 단순화한 장식
  const art = cover
    ? [[860, 210, 190], [690, 130, 130], [930, 430, 120]].map(([x, y, r]) =>
      `<circle cx="${x}" cy="${y}" r="${r}" fill="#F8EFEC" fill-opacity="0.13"/>`).join("")
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
    `<rect width="${W}" height="${H}" fill="${bg}"/>${art}` +
    block(title, top, 1.28, ink, 700) +
    (body ? block(body, top + title.height + 48, 1.6, soft, 400) : "") +
    `<text x="${PAD}" y="${H - 86}" font-family="${FONT}" font-weight="700" font-size="34" fill="${ink}">${esc(clean(brand))}</text>${dots}</svg>`;
}
