// 카드 디자인(SVG). 1080×1350, 인스타 4:5 비율.
// 전시 벽(wall): 다섯 장이 이어지는 벽에 작품을 걸고, 표지 그림이 둘째 장으로 넘어간다.
// 잡지(magazine): 사진 한 장을 꽉 채우고 제목을 아래에 놓는다.
// 제목은 굵게(영문 Archivo Wide, 한글 Suna Title), 나머지는 얇게(Pretendard Light).
import { halfSize, type Slide, type Style } from "./slides.ts";

export type Photo = { w: number; h: number; fx: number; fy: number };
export type Picture = { href: string; w: number; h: number };
export type Kit = { brand: string; photos: Map<string, Photo>; picture: (path: string, half: boolean) => Picture; bearWhite: string; bearInk: string };

const W = 1080, H = 1350, WHITE = "#fff";
const EN = "Archivo Wide", BOLD = "Suna Title", LIGHT = "Pretendard";
const WALLS = {
  wall: { wall: "#2F4A3E", floor: "#263C33", ink: "#F3F1EA", shadow: 0.05, dark: true },
  "wall-light": { wall: "#DDE0DC", floor: "#C9CCC7", ink: "#15181A", shadow: 0.028, dark: false },
};
const L = 72, R = 1008;                            // 좌우 여백
const TOP = 286, BOTTOM = 1102, FLOOR = 1206;      // 작품을 거는 높이와 바닥선
const EYE = (TOP + BOTTOM) / 2;                    // 작품 중심이 놓이는 눈높이

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
// 글꼴에 없는 그림문자와 XML에 쓸 수 없는 제어문자를 뺀다
const clean = (s: string) =>
  s.replace(/(?![\d#*])[\p{Emoji_Presentation}\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{1F3FB}-\u{1F3FF}]/gu, "")
    .replace(/[\u0000-\u0009\u000B-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/g, " ").replace(/ {2,}/g, " ").replace(/ *\n */g, "\n").trim();

// Archivo Wide ExtraBold 대문자 A–Z의 너비(글자 크기의 1/100)
const CAPS = [93, 91, 94, 93, 86, 80, 101, 99, 37, 73, 95, 75, 115, 99, 101, 86, 101, 93, 87, 85, 97, 90, 121, 94, 92, 86];
function width(s: string, size: number, font: string) {
  let w = 0;
  for (const c of s) {
    if (font === EN) w += /[A-Z]/.test(c) ? CAPS[c.charCodeAt(0) - 65] / 100 : /[ ,.’'!:;]/.test(c) ? 0.36 : c === "&" ? 1 : 0.8;
    else {
      const b = font === BOLD;
      w += c === " " ? 0.27 : /[a-z]/.test(c) ? (b ? 0.72 : 0.56) : /[A-Z@%&]/.test(c) ? (b ? 0.98 : 0.74)
        : /[0-9]/.test(c) ? (b ? 0.67 : 0.57) : /[!-~·–’]/.test(c) ? (b ? 0.42 : 0.4) : b ? 0.96 : 0.86;
    }
  }
  return w * size;
}

/** 낱말 단위로 줄을 바꾸고, 한 낱말이 room보다 길 때만 글자 중간에서 자른다 */
export function wrap(text: string, size: number, room: number, font = LIGHT): string[] {
  const lines: string[] = [];
  for (const para of clean(text).split("\n")) {
    let line = "";
    // "두 곳을", "한 다발"처럼 뒷말을 꾸미는 한 글자 낱말은 뒷말과 떨어뜨리지 않는다
    for (const word of para.split(/(?<!(?:^| )[한두세네이그저안못더잘꼭새첫몇각온매]) /)) {
      const joined = line ? `${line} ${word}` : word;
      if (width(joined, size, font) <= room) { line = joined; continue; }
      if (line) lines.push(line);
      line = "";
      for (const c of word) {
        if (line && width(line + c, size, font) > room) { lines.push(line); line = ""; }
        line += c;
      }
    }
    lines.push(line);
  }
  return lines.filter((l, i) => l || i);
}
const longestWord = (text: string, size: number, font: string) => Math.max(0, ...clean(text).split(/\s/).map((w) => width(w, size, font)));
/** 줄 수를 늘리지 않으면서 줄 길이를 고르게 맞춘다 */
function balance(text: string, size: number, room: number, font = LIGHT) {
  let best = wrap(text, size, room, font);
  for (let m = room - size / 2; m > Math.max(size * 2, longestWord(text, size, font)); m -= size / 2) {
    const next = wrap(text, size, m, font);
    if (next.length > best.length) break;
    best = next;
  }
  return best;
}

type TextStyle = { font?: string; anchor?: string; fill?: string; ls?: number; soft?: boolean };
// 투명도는 fill-opacity로만 준다. opacity를 준 요소가 화면 밖에 있으면 그리는 도구가 멈춘다.
const line = (s: string, x: number, y: number, size: number, { font = LIGHT, anchor = "start", fill = WHITE, ls = 0, soft = false }: TextStyle = {}) =>
  `<text x="${Math.round(x)}" y="${Math.round(y)}" font-family="${font}" font-weight="${font === EN ? 800 : font === BOLD ? 700 : 300}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${soft ? ' fill-opacity=".75"' : ""} letter-spacing="${ls}">${esc(s)}</text>`;
const rect = (x: number, y: number, w: number, h: number, fill: string, op = 1) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" fill-opacity="${op}"/>`;
const bear = (href: string, cx: number, bottom: number, w: number) =>
  `<image href="${href}" x="${cx - w / 2}" y="${bottom - w * 381 / 510}" width="${w}" height="${w * 381 / 510}"/>`;

/** 굵은 영어 제목은 대문자로 쓰고, 한글이 섞이면 한글 제목 글꼴로 바꾼다 */
function heading(s: string) {
  const t = clean(s).replace(/'/g, "’").replace(/\n/g, " ").toUpperCase();
  return { t, font: /^[\x20-\x7E–—’]*$/.test(t) ? EN : BOLD };
}

/** 사진의 중심(fx, fy)이 남도록 상자에 채운다. 상자의 비율이 사진과 같으면 자르지 않는다. */
function photo(path: string, kit: Kit, x: number, y: number, w: number, h: number) {
  const p = kit.photos.get(path)!, need = Math.max(w / p.w, h / p.h);
  const { href, w: pw, h: ph } = kit.picture(path, need <= 1.1);
  const s = Math.max(w / pw, h / ph), cw = w / s, ch = h / s;
  if (pw - cw < 2 && ph - ch < 2) return `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none"/>`;
  const at = (f: number, full: number, part: number) => {
    const v = Math.min(Math.max(f * full - part / 2, 0), full - part);
    return s === 1 ? Math.floor(v) : v; // 크기를 바꾸지 않을 때 픽셀을 맞추면 훨씬 빨리 그린다
  };
  return `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${at(p.fx, pw, cw)} ${at(p.fy, ph, ch)} ${cw} ${ch}"><image href="${href}" width="${pw}" height="${ph}"/></svg>`;
}

// ---------- 전시 벽 ----------
type Wall = typeof WALLS[keyof typeof WALLS];
type Frame = { x: number; y: number; w: number; h: number };
const ratio = (path: string, kit: Kit) => { const p = kit.photos.get(path)!; return Math.min(Math.max(p.w / p.h, 0.6), 1.7); };

function hang(path: string, kit: Kit, c: Wall, { x, y, w, h }: Frame) {
  let out = "";
  for (let i = 0; i < 9; i++) out += `<rect x="${x + 10 - i * 2.4}" y="${y + 24 - i * 1.6}" width="${w - 20 + i * 4.8}" height="${h - 14 + i * 4.6}" rx="${2 + i * 2.4}" fill="#000" fill-opacity="${c.shadow}"/>`;
  return out + (path ? photo(path, kit, x, y, w, h) : rect(x, y, w, h, "#FBFBF9"));
}
/** 첫 장 오른쪽에서 둘째 장 왼쪽으로 넘어가는 표지 그림의 자리. 첫 장 기준 좌표 */
function crossing(path: string, kit: Kit): Frame & { rest: number } {
  const r = ratio(path, kit), w = Math.round(Math.min(850, (BOTTOM - TOP) * r)), h = Math.round(w / r), rest = Math.round(w * 0.318);
  return { x: W + rest - w, y: Math.round(EYE - h / 2), w, h, rest };
}
const LABEL = 33, LABEL_LH = 44;
const lines = (list: string[], x: number, y: number, size: number, lh: number, style: TextStyle) => list.map((l, i) => line(l, x, y + i * lh, size, style)).join("");

/** 작품을 눈높이에 맞춰 한 줄로 걸고 바로 아래에 이름표를 붙인다 */
function gallery(works: { path: string; name: string }[], others: string[], x0: number, kit: Kit, c: Wall) {
  const room = R - x0, gap = 72, ink = { fill: c.ink };
  const more = others.length ? 62 + LABEL_LH * others.length : 0;
  const base = works.map((w) => Math.sqrt(ratio(w.path, kit)));
  const k = (room - gap * (works.length - 1)) / base.reduce((a, b) => a + b, 0);
  let frames: Frame[] = [], labels: string[][] = [], bottom = BOTTOM - more;
  for (let extra = 0, pass = 0; pass < 3; pass++) { // 이름표 줄이 늘면 그만큼 작품을 줄여 다시 건다
    bottom = BOTTOM - more - extra * LABEL_LH;
    const sizes = works.map((w, i) => { const r = ratio(w.path, kit); return { w: base[i] * k, h: base[i] * k / r }; });
    const shrink = Math.min(1, (bottom - TOP) / Math.max(...sizes.map((s) => s.h)));
    let x = x0;
    frames = sizes.map((s) => { const f = { x: Math.round(x), w: Math.round(s.w * shrink), h: Math.round(s.h * shrink), y: 0 }; f.y = Math.round((TOP + bottom - f.h) / 2); x += f.w + gap; return f; });
    labels = works.map((w, i) => balance(w.name, LABEL, Math.max(frames[i].w, works.length === 1 ? room : 0)));
    const next = Math.max(...labels.map((l) => l.length)) - 1;
    if (next <= extra) break;
    extra = next;
  }
  // 한 점만 걸고 오른쪽이 넉넉하면 이름표를 옆에 붙인다
  const f = frames[0], side = f.x + f.w + 44;
  if (works.length === 1 && !others.length && R - side >= 260) {
    const name = balance(works[0].name, LABEL, R - side);
    return hang(works[0].path, kit, c, f) + lines(name, side, f.y + f.h - 2 - (name.length - 1) * LABEL_LH, LABEL, LABEL_LH, ink);
  }
  const end = Math.max(...frames.map((q, i) => q.y + q.h + 66 + (labels[i].length - 1) * LABEL_LH));
  return works.map((w, i) => hang(w.path, kit, c, frames[i]) + lines(labels[i], frames[i].x, frames[i].y + frames[i].h + 66, LABEL, LABEL_LH, ink)).join("") +
    (others.length ? alsoToday(others, x0, end + 62, room, c) : "");
}
const alsoToday = (names: string[], x: number, y: number, room: number, c: Wall) =>
  line("Also today", x, y, 26, { fill: c.ink, soft: true }) + lines(names.map((n) => wrap(n, LABEL, room)[0]), x, y + LABEL_LH, LABEL, LABEL_LH, { fill: c.ink });

/** 사진 없이 글만 있는 장. 전시장 벽에 쓴 글처럼 크게 놓는다 */
function wallText(paras: string[], body: string, x: number, c: Wall, max = 76) {
  const room = R - x;
  const size = [max, 64, 54, 46].filter((z) => z <= max).find((z) => paras.reduce((n, p) => n + wrap(p, z, room, BOLD).length, 0) <= (body ? 4 : 6)) ?? 40;
  const heads = paras.map((p) => balance(p, size, room, BOLD)), text = clean(body) ? balance(body, 34, room) : [];
  const lh = size * 1.32, gap = size * 0.7;
  const total = heads.reduce((n, l) => n + l.length * lh, 0) + gap * (paras.length - 1) + (text.length ? 30 + text.length * 54 : 0);
  let y = EYE - total / 2, out = "";
  heads.forEach((l) => { out += lines(l, x, y + size, size, lh, { font: BOLD, fill: c.ink, ls: -1 }); y += l.length * lh + gap; });
  return out + lines(text, x, y - gap + 30 + 34, 34, 54, { fill: c.ink });
}

function wallCard(slides: Slide[], i: number, kit: Kit, c: Wall) {
  const s = slides[i], ink = { fill: c.ink }, has = (p?: string) => !!p && kit.photos.has(p);
  const lead = has(slides[0].photos[0]) ? slides[0].photos[0] : "";
  let out = rect(0, 0, W, H, c.wall) + rect(0, FLOOR, W, H - FLOOR, c.floor) + rect(0, FLOOR, W, 2, "#000", 0.1);
  // 다섯 장 모두 같은 자리: 굵은 제목, 이어지는 가는 선, 작은 글씨 한 줄
  const { t, font } = heading(s.head), size = Math.min(58, Math.floor((R - L) / width(t, 1, font)));
  out += line(t, L - 3, 126, size, { font, ...ink, ls: -1 }) + rect(0, 156, W, 2, c.ink, 0.55) +
    line(clean(s.left), L, 206, 28, ink) + line(clean(s.right), R, 206, 28, { ...ink, anchor: "end" });

  if (s.type === "cover") {
    const at = lead ? crossing(lead, kit) : null, room = at ? at.x - L - 44 : R - L, z = at ? 56 : 88;
    if (at) out += hang(lead, kit, c, at);
    const title = balance(s.title, z, room, BOLD).slice(0, 5), lh = z * 1.32;
    out += lines(title, L, TOP + z - 4, z, lh, { font: BOLD, ...ink, ls: -1 });
    let y = TOP + z - 4 + (title.length - 1) * lh + 82;
    for (const block of s.info) {
      const rows = clean(block).split("\n").flatMap((l, k) => wrap(l, k ? 27 : LABEL, room)).slice(0, 5);
      if (y + rows.length * LABEL_LH > FLOOR - 110) break;
      rows.forEach((l, k) => out += line(l, L, y + k * LABEL_LH, k ? 27 : LABEL, { ...ink, soft: k > 0 }));
      y += rows.length * LABEL_LH + 38;
    }
    return out + bear(c.dark ? kit.bearWhite : kit.bearInk, 182, FLOOR + 62, 220) + line(clean(kit.brand), R, FLOOR + 86, 32, { font: BOLD, ...ink, anchor: "end" });
  }

  let x0 = L, names = s.names, photos = s.photos, at: ReturnType<typeof crossing> | null = null, shared = false;
  if (i === 1 && lead) {
    at = crossing(lead, kit);
    out += hang(lead, kit, c, { ...at, x: at.x - W });
    x0 = at.rest + (s.type === "tip" ? 84 : 162);
    shared = s.type === "day" && photos[0] === lead;
    // 그날 수업이 하나면 옆 벽이 비므로 이름을 크게 적는다
    if (shared && names.length === 1) return out + wallText(names, "", at.rest + 84, c, 60);
    if (shared) {
      out += lines(balance(names[0], LABEL, x0 - L - 36), L, at.y + at.h + 66, LABEL, LABEL_LH, ink);
      names = names.slice(1); photos = photos.slice(1);
    }
  }

  if (s.type === "day") {
    const works = names.map((name, k) => ({ name, path: photos[k] ?? "" })).filter((w) => has(w.path));
    const others = names.filter((_, k) => !has(photos[k]));
    if (works.length) return out + gallery(works, others, x0, kit, c);
    if (shared) return others.length ? out + alsoToday(others, x0, at!.y + at!.h - 2 - others.length * LABEL_LH, R - x0, c) : out;
    return out + wallText(others, "", x0, c, at ? 54 : 76);
  }

  if (s.type === "tip") {
    const path = has(photos[0]) ? photos[0] : "";
    if (!path) return out + wallText([s.title], s.body, x0, c, at ? 60 : 76);
    const r = ratio(path, kit), wide = r > 1.1 && !at;
    const w = Math.round(wide ? Math.min(R - L, 560 * r) : Math.min(at ? 380 : 576, (BOTTOM - TOP) * r)), h = Math.round(w / r);
    const f = { x: x0, y: wide ? TOP : Math.round(EYE - h / 2), w, h }, tx = wide ? L : x0 + w + 44, room = R - tx;
    const title = balance(s.title, 44, room, BOLD), body = clean(s.body) ? wrap(s.body, 30, room) : [];
    const total = title.length * 58 + (body.length ? 22 + body.length * 46 : 0);
    const y = wide ? f.y + h + 40 : Math.max(TOP, f.y + h - total);
    return out + hang(path, kit, c, f) + lines(title, tx, y + 44, 44, 58, { font: BOLD, ...ink, ls: -1 }) + lines(body, tx, y + title.length * 58 + 22 + 30, 30, 46, ink);
  }

  // 마지막 장: 비어 있는 캔버스
  const f = { x: L, y: EYE - 345, w: 552, h: 690 }, tx = f.x + f.w + 44;
  const title = wrap(s.title, 44, R - tx + 20, BOLD), body = clean(s.body) ? wrap(s.body, 30, R - tx) : [];
  const y = f.y + f.h - title.length * 58 - (body.length ? 14 + body.length * 44 : 0);
  return out + hang("", kit, c, f) + lines(title, tx, y + 44, 44, 58, { font: BOLD, ...ink }) + lines(body, tx, y + title.length * 58 + 14 + 30, 30, 44, ink) +
    bear(c.dark ? kit.bearWhite : kit.bearInk, 830, FLOOR + 62, 220);
}

// ---------- 잡지 ----------
/** 글씨가 시작하는 높이(top)부터 아래를 어둡게 해서 어떤 사진에서도 읽히게 한다 */
function shade(top: number) {
  const stops = [[0, 0.5], [0.2, 0.04], [Math.max(0.21, (top - 280) / H), 0.06], [(top - 10) / H, 0.56], [1, 0.8]];
  return `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">${stops.map(([at, op]) => `<stop offset="${at.toFixed(3)}" stop-color="#0c0f12" stop-opacity="${op}"/>`).join("")}</linearGradient></defs><rect width="${W}" height="${H}" fill="url(#g)"/>`;
}

function magazineCard(slides: Slide[], i: number, kit: Kit) {
  const s = slides[i], [main, ...insets] = s.photos.filter((p) => kit.photos.has(p)), room = 960;
  let out = line(clean(kit.brand), 60, 98, 32, { font: BOLD });
  if (s.type === "day") out += line(clean(slides[0].head), 1020, 98, 28, { anchor: "end" });
  insets.slice(0, 2).forEach((p, k) => out += rect(752, 150 + k * 359, 268, 335, WHITE) + photo(p, kit, 758, 156 + k * 359, 256, 323));

  const { t, font } = heading(s.head);
  const size = [104, 88, 74].find((z) => wrap(t, z, room, font).length <= 2 && longestWord(t, z, font) <= room) ?? 60;
  const head = balance(t, size, room, font).slice(0, 3), base = 1216;
  out += lines(head, 55, base - (head.length - 1) * size, size, size, { font, ls: -3 }) + rect(60, 1246, 960, 2, WHITE, 0.75) +
    line(clean(s.left), 60, 1294, 30) + line(clean(s.right), 1020, 1294, 30, { anchor: "end" });

  // 제목 위에 아래에서부터 쌓는다
  let y = base - (head.length - 1) * size - size * 0.69 - 44;
  const stack = (list: string[], z: number, lh: number, style: TextStyle = {}) => { out += lines(list, 60, y - (list.length - 1) * lh, z, lh, style); y -= list.length * lh + 14; };
  if (s.type === "day") stack(s.names.map((n) => wrap(n, 34, room)[0]), 34, 50);
  else if (s.info.length) stack(s.info.map((b) => wrap(clean(b).replace(/\n/g, "  "), 34, room)[0]), 34, 50);
  else {
    const body = s.type === "end" ? s.body.replace(/\n/g, " ") : s.body;
    if (clean(body)) stack(wrap(body, 32, room), 32, 48);
    if (s.type !== "end") stack(balance(s.title, 52, room, BOLD), 52, 66, { font: BOLD, ls: -1 });
  }
  return (main ? photo(main, kit, 0, 0, W, H) + shade(y) : rect(0, 0, W, H, WALLS.wall.wall)) + out;
}

export function slideSvg(slides: Slide[], i: number, style: Style, kit: Kit): string {
  const body = style === "magazine" ? magazineCard(slides, i, kit) : wallCard(slides, i, kit, WALLS[style]);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
}

/** 이 장을 그릴 때 필요한 사진 파일. 한 번 그려 보면서 모은다. */
export function slideFiles(slides: Slide[], i: number, style: Style, photos: Map<string, Photo>): string[] {
  const files = new Set<string>();
  slideSvg(slides, i, style, {
    brand: "", bearWhite: "", bearInk: "", photos,
    picture: (path, half) => { files.add(half ? halfSize(path) : path); const p = photos.get(path)!; return { href: "", w: half ? p.w : p.w * 2, h: half ? p.h : p.h * 2 }; },
  });
  return [...files];
}
