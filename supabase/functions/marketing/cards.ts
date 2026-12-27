// 카드 디자인(SVG). 1080×1350, 인스타 4:5 비율.
// 제목은 굵게(영문 Archivo Wide, 한글 Suna Title), 나머지는 얇게(Pretendard Light).
import { halfSize, type Slide } from "./slides.ts";

export type Picture = { href: string; w: number; h: number; fx?: number; fy?: number };
export type Kit = { brand: string; pictures: Map<string, Picture>; bearWhite: string; bearInk: string };

const W = 1080, H = 1350, HALF = 540, INK = "#111", WHITE = "#fff";
const EN = "Archivo Wide", BOLD = "Suna Title", LIGHT = "Pretendard";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// 글꼴에 없는 그림문자와 XML에 쓸 수 없는 제어문자를 뺀다
const clean = (s: string) =>
  s.replace(/(?![\d#*])[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/[\u0000-\u0009\u000B-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/g, " ").replace(/ {2,}/g, " ").replace(/ *\n */g, "\n").trim();

function width(s: string, size: number, bold: boolean) {
  let w = 0;
  for (const c of s) {
    w += c === " " ? 0.27 : /[a-z]/.test(c) ? (bold ? 0.72 : 0.56) : /[A-Z@%&]/.test(c) ? (bold ? 0.98 : 0.74)
      : /[0-9]/.test(c) ? (bold ? 0.67 : 0.57) : /[!-~·–]/.test(c) ? (bold ? 0.42 : 0.4) : bold ? 0.96 : 0.86;
  }
  return w * size;
}

/** soft 너비에서 낱말 단위로 줄을 바꾸고, 한 낱말이 hard보다 길 때만 글자 중간에서 자른다 */
export function wrap(text: string, size: number, soft: number, bold = false, hard = soft): string[] {
  const lines: string[] = [];
  for (const para of clean(text).split("\n")) {
    let line = "";
    // "두 곳을", "한 다발"처럼 뒷말을 꾸미는 한 글자 낱말은 뒷말과 떨어뜨리지 않는다
    for (const word of para.split(/(?<!(?:^| )[한두세네이그저안못더잘꼭새첫몇각온매]) /)) {
      const joined = line ? `${line} ${word}` : word;
      if (width(joined, size, bold) <= soft) { line = joined; continue; }
      if (line) lines.push(line);
      line = "";
      for (const c of word) {
        if (line && width(line + c, size, bold) > hard) { lines.push(line); line = ""; }
        line += c;
      }
    }
    lines.push(line);
  }
  return lines;
}
/** 줄 수를 늘리지 않으면서 줄 길이를 고르게 맞춘다 */
function balance(text: string, size: number, soft: number, bold = false, hard = soft) {
  let best = wrap(text, size, soft, bold, hard);
  for (let m = soft - size / 2; m > size * 2; m -= size / 2) {
    const next = wrap(text, size, m, bold, hard);
    if (next.length > best.length) break;
    best = next;
  }
  return best;
}

type Style = { font?: string; anchor?: string; fill?: string; ls?: number };
const line = (s: string, x: number, y: number, size: number, { font = LIGHT, anchor = "start", fill = INK, ls = 0 }: Style = {}) =>
  `<text x="${x}" y="${Math.round(y)}" font-family="${font}" font-weight="${font === EN ? 800 : font === BOLD ? 700 : 300}" font-size="${size}" text-anchor="${anchor}" fill="${fill}" letter-spacing="${ls}">${esc(s)}</text>`;
const num = (n: number, x: number, y: number, size: number) =>
  `<text x="${x}" y="${Math.round(y)}" font-family="${EN}" font-weight="300" font-size="${size}" text-anchor="middle" fill="${INK}">${n}</text>`;

const isEnglish = (s: string) => /^[\x20-\x7E–—]*$/.test(s);
const face = (s: string) => isEnglish(s) ? EN : BOLD;
/** 90도 돌려 세운 제목. room보다 길면 글자를 줄인다 */
function vertical(raw: string, cx: number, cy: number, size: number, room: number) {
  const s = clean(raw), en = isEnglish(s);
  const fit = Math.min(en ? size : size * 0.98, room / ((en ? 0.92 : 1.02) * Math.max(1, s.length)));
  return `<g transform="translate(${cx} ${cy}) rotate(90)">${
    line(s, 0, fit * (en ? 0.345 : 0.36), Math.round(fit), { font: en ? EN : BOLD, anchor: "middle", ls: en ? 0 : 4 })}</g>`;
}

/** 이 장을 그릴 때 필요한 사진. 카드 1/4 칸에 들어가는 사진은 절반 크기를 쓴다 */
export function slideImages(s: Slide): { path: string; half: boolean }[] {
  const two = s.type === "split" && s.photos.length > 1;
  return [...s.photos.map((path, i) => ({ path, half: two && i === 1 })), ...(s.paper ? [{ path: s.paper, half: two }] : [])];
}

/** 사진의 중심(fx, fy)이 남도록 상자에 꽉 채운다 */
function fill(p: Picture | undefined, x: number, y: number, w: number, h: number) {
  if (!p) return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#F0EEEA"/>`;
  // 크기를 바꾸면 그리는 시간이 두 배로 든다. 조금 더 잘라서 되는 정도면 원래 크기 그대로 쓴다.
  const need = Math.max(w / p.w, h / p.h), s = need >= 0.8 && need <= 1 ? 1 : need, cw = w / s, ch = h / s;
  const at = (f: number, full: number, part: number) => {
    const v = Math.min(Math.max(f * full - part / 2, 0), full - part);
    return s === 1 ? Math.floor(v) : v;
  };
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${at(p.fx ?? 0.5, p.w, cw)} ${at(p.fy ?? 0.5, p.h, ch)} ${cw} ${ch}">` +
    `<image href="${p.href}" width="${p.w}" height="${p.h}"/></svg>`;
}

const SHADE = `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10131c" stop-opacity=".55"/><stop offset=".45" stop-color="#10131c" stop-opacity=".14"/><stop offset=".72" stop-color="#10131c" stop-opacity=".06"/><stop offset="1" stop-color="#10131c" stop-opacity=".55"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`;
const bear = (href: string, cx: number, y: number, w: number) => `<image href="${href}" x="${cx - w / 2}" y="${y}" width="${w}" height="${w * 381 / 510}"/>`;

function cover(s: Slide, kit: Kit, back: string, onPhoto: boolean) {
  const c = onPhoto ? WHITE : INK;
  let out = back + (onPhoto ? SHADE : "");
  if (s.type === "week") {
    out += line(clean(s.title), 62, 130, 80, { font: face(clean(s.title)), fill: c, ls: -2 });
    clean(s.right).split("\n").forEach((l, i) => out += line(l, 1016, 130 + i * 88, 80, { font: face(l), fill: c, anchor: "end" }));
    const cols = s.info.map((t) => wrap(t, 28, 300)).filter((l) => l.some(Boolean));
    let x = 68;
    cols.forEach((lines, i) => {
      if (i) { out += `<rect x="${x}" y="212" width="1.5" height="${Math.max(...cols.map((l) => l.length)) * 40 - 8}" fill="${c}"/>`; x += 34; }
      lines.forEach((l, k) => out += line(l, x, 236 + k * 40, 28, { fill: c }));
      x += Math.max(...lines.map((l) => width(l, 28, false))) + 34;
    });
  } else {
    const right = clean(s.right), room = 956 - (right ? width(right, 92, true) + 60 : 0);
    const size = [92, 80, 68].find((z) => wrap(s.title, z, room, true).length <= 3) ?? 60;
    balance(s.title, size, room, true).slice(0, 5).forEach((l, i) => out += line(l, 60, 50 + size + i * size * 1.2, size, { font: BOLD, fill: c, ls: -2 }));
    if (right) out += line(right, 1016, 50 + size, size, { font: BOLD, fill: c, anchor: "end", ls: -2 });
  }
  return out + bear(onPhoto ? kit.bearWhite : kit.bearInk, W / 2, 1140, 104) +
    line(clean(kit.brand), W / 2, 1266, 32, { font: BOLD, fill: c, anchor: "middle" });
}

/** 번호 목록. (cx, cy)를 가운데로 놓는다 */
function list(items: string[], from: number, cx: number, cy: number, room: number, k = 1) {
  const size = 31 * k, lh = 42 * k, rows = items.map((t) => balance(t, size, 300 * k, false, 375 * k));
  const heights = rows.map((r) => 50 * k + r.length * lh), total = heights.reduce((a, b) => a + b, 0);
  const gap = items.length > 1 ? Math.min(104 * k, (room - total) / (items.length - 1)) : 0;
  let y = cy - (total + gap * (items.length - 1)) / 2, out = "";
  rows.forEach((r, i) => {
    out += num(from + i, cx, y + 20 * k, 24 * k) + r.map((l, j) => line(l, cx, y + 80 * k + j * lh, size, { anchor: "middle" })).join("");
    y += heights[i] + gap;
  });
  return out;
}

function split(s: Slide, kit: Kit, paper?: Picture) {
  const tall = kit.pictures.get(s.photos[0]), small = s.photos[1] ? kit.pictures.get(halfSize(s.photos[1])) : undefined;
  if (!tall) return fill(paper, 0, 0, W, H) + vertical(s.word, 132, H / 2, 124, 1150) + list(s.items, s.number, 600, H / 2, 1100, 1.5);
  const x = s.flip ? HALF : 0, y = s.flip && small ? 675 : 0, h = small ? 675 : H;
  return fill(tall, HALF - x, 0, HALF, H) + (small ? fill(small, x, 675 - y, HALF, 675) : "") + fill(paper, x, y, HALF, h) +
    vertical(s.word, x + (s.flip ? 454 : 86), y + h / 2, 72, h - 100) + list(s.items, s.number, x + (s.flip ? 218 : 322), y + h / 2, 575);
}

function textSlide(s: Slide, paper?: Picture) {
  const size = [52, 46, 40].find((z) => wrap(s.title, z, 640, true).length <= 4) ?? 36;
  const title = balance(s.title, size, 640, true), body = clean(s.body) ? balance(s.body, 30, 640) : [];
  const h = 60 + title.length * size * 1.38 + (body.length ? 34 + body.length * 46 : 0);
  let y = H / 2 - 10 - h / 2, out = fill(paper, 0, 0, W, H) + vertical(s.word, 132, H / 2, 124, 1150) + num(s.number, 600, y + 26, 34);
  y += 60;
  title.forEach((l, i) => out += line(l, 600, y + size * (1.1 + i * 1.38), size, { font: BOLD, anchor: "middle", ls: -1 }));
  y += title.length * size * 1.38 + 34;
  body.forEach((l, i) => out += line(l, 600, y + 32 + i * 46, 30, { anchor: "middle" }));
  return out;
}

function end(s: Slide, kit: Kit, paper?: Picture) {
  const title = balance(s.title, 44, 660, true);
  const top = H / 2 - (170 + title.length * 62) / 2;
  return fill(paper, 0, 0, W, H) + vertical(s.word, 132, H / 2, 124, 1150) + bear(kit.bearInk, 600, top, 170) +
    title.map((l, i) => line(l, 600, top + 218 + i * 62, 44, { font: BOLD, anchor: "middle" })).join("") +
    line(clean(kit.brand), 600, 1264, 30, { anchor: "middle", ls: 3 });
}

export function slideSvg(s: Slide, kit: Kit): string {
  const paper = s.paper ? kit.pictures.get(s.paper) ?? kit.pictures.get(halfSize(s.paper)) : undefined;
  const photo = s.photos.length ? kit.pictures.get(s.photos[0]) : undefined;
  const body = s.type === "split" ? split(s, kit, paper) : s.type === "text" ? textSlide(s, paper) : s.type === "end" ? end(s, kit, paper)
    : cover(s, kit, fill(photo ?? paper, 0, 0, W, H), !!photo);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
}
