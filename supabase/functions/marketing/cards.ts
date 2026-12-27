// 카드 디자인(SVG). 1080×1350, 인스타 4:5 비율.
// 전시 벽(wall): 이어지는 벽에 작품을 걸고, 표지 그림이 둘째 장으로 넘어간다.
// 표지가 두 장이면 첫 장은 초록 벽 대신 나뭇잎 사진을 깔고, 둘째 장부터 벽이 시작된다.
// 넘길 때 그림이 위아래로 움직이지 않도록 모든 작품의 밑선을 BOTTOM에 맞춘다.
// 잡지(magazine): 사진 한 장을 꽉 채우고 제목을 아래에 놓는다.
// 노트(note): Class Film 표지와 같은 베이지 종이에 글을 크게 쓰고, 그림은 액자 없이 아래쪽에 바닥까지 채운다.
// 제목은 굵게(영문 Archivo Wide, 한글 Suna Title), 나머지는 얇게(Pretendard Light), 작품 이름은 그 중간(Pretendard SemiBold).
import { halfSize, type Slide, type Style } from "./slides.ts";

export type Photo = { w: number; h: number; fx: number; fy: number };
export type Picture = { href: string; w: number; h: number };
export type Kit = { brand: string; photos: Map<string, Photo>; picture: (path: string, half: boolean) => Picture; bearWhite: string; bearInk: string; leaf?: string };

const W = 1080, H = 1350, WHITE = "#fff";
const EN = "Archivo Wide", BOLD = "Suna Title", LIGHT = "Pretendard";
const GREEN = { wall: "#2F4A3E", floor: "#263C33", ink: "#F3F1EA", shadow: 0.05 };
const L = 72, R = 1008;                            // 좌우 여백
const TOP = 286, BOTTOM = 1102, FLOOR = 1206;      // 작품을 거는 높이와 바닥선
const EYE = (TOP + BOTTOM) / 2;                    // 글만 있는 장의 가운데 높이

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

type TextStyle = { font?: string; weight?: number; anchor?: string; fill?: string; ls?: number; soft?: boolean };
// 투명도는 fill-opacity로만 준다. opacity를 준 요소가 화면 밖에 있으면 그리는 도구가 멈춘다.
const line = (s: string, x: number, y: number, size: number, { font = LIGHT, weight = font === EN ? 800 : font === BOLD ? 700 : 300, anchor = "start", fill = WHITE, ls = 0, soft = false }: TextStyle = {}) =>
  `<text x="${Math.round(x)}" y="${Math.round(y)}" font-family="${font}" font-weight="${weight}" font-size="${size}" text-anchor="${anchor}" fill="${fill}"${soft ? ' fill-opacity=".75"' : ""} letter-spacing="${ls}">${esc(s)}</text>`;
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
type Wall = typeof GREEN;
type Frame = { x: number; y: number; w: number; h: number };
const ratio = (path: string, kit: Kit) => { const p = kit.photos.get(path)!; return Math.min(Math.max(p.w / p.h, 0.6), 1.7); };

function hang(path: string, kit: Kit, c: Wall, { x, y, w, h }: Frame) {
  let out = "";
  for (let i = 0; i < 9; i++) out += `<rect x="${x + 10 - i * 2.4}" y="${y + 24 - i * 1.6}" width="${w - 20 + i * 4.8}" height="${h - 14 + i * 4.6}" rx="${2 + i * 2.4}" fill="#000" fill-opacity="${c.shadow}"/>`;
  return out + (path ? photo(path, kit, x, y, w, h) : rect(x, y, w, h, "#FBFBF9"));
}
/** 이름이 겹치는 아래쪽만 어둡게 해서 밝은 사진에서도 읽히게 한다 */
const dim = ({ x, y, w, h }: Frame) =>
  `<defs><linearGradient id="d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></linearGradient></defs><rect x="${x}" y="${y + h - 150}" width="${w}" height="150" fill="url(#d)"/>`;
/** 첫 장 오른쪽에서 둘째 장 왼쪽으로 넘어가는 표지 그림의 자리. 첫 장 기준 좌표 */
function crossing(path: string, kit: Kit): Frame & { rest: number } {
  const r = ratio(path, kit), w = Math.round(Math.min(850, (BOTTOM - TOP) * r)), h = Math.round(w / r), rest = Math.round(w * 0.318);
  return { x: W + rest - w, y: BOTTOM - h, w, h, rest };
}
const LABEL = 33, LABEL_LH = 44;
const lines = (list: string[], x: number, y: number, size: number, lh: number, style: TextStyle) => list.map((l, i) => line(l, x, y + i * lh, size, style)).join("");

/** 이름표의 글씨 크기와 줄. 수업이 하나인 날은 크게 적고, 이름이 모두 한 줄에 들어가는 가장 큰 크기를 고른다. */
function nameplates(names: string[], rooms: number[], big: boolean) {
  const sizes = big ? [58, 50, 44, 38] : [38, LABEL];
  const z = sizes.find((v) => names.every((n, i) => width(clean(n), v, BOLD) <= rooms[i])) ?? sizes[sizes.length - 1];
  return { z, rows: names.map((n, i) => balance(n, z, rooms[i], BOLD)) };
}
/** 이름은 모든 장에서 같은 높이에, 작품 밑선에 살짝 겹치게 적는다. 제목보다 얇은 Pretendard SemiBold라서 자리는 넉넉하게 잡힌다. */
const plate = (rows: string[], x: number, z: number, c: Wall) => lines(rows, x, BOTTOM + z * 0.5, z, z * 1.3, { weight: 600, fill: c.ink, ls: -1 });

/** 작품의 밑선을 맞춰 한 줄로 걸고 이름표를 붙인다 */
function gallery(works: { path: string; name: string }[], others: string[], x0: number, kit: Kit, c: Wall, big: boolean) {
  const room = R - x0, gap = 72;
  const base = works.map((w) => Math.sqrt(ratio(w.path, kit)));
  const k = (room - gap * (works.length - 1)) / base.reduce((a, b) => a + b, 0);
  const sizes = works.map((w, i) => ({ w: base[i] * k, h: base[i] * k / ratio(w.path, kit) }));
  const shrink = Math.min(1, (BOTTOM - TOP) / Math.max(...sizes.map((s) => s.h)));
  let x = x0;
  const frames = sizes.map((s) => { const h = Math.round(s.h * shrink), f = { x: Math.round(x), y: BOTTOM - h, w: Math.round(s.w * shrink), h }; x += f.w + gap; return f; });
  const { z, rows } = nameplates(works.map((w) => w.name), frames.map((f) => works.length === 1 ? room : f.w), big);
  const end = BOTTOM + z * 0.5 + (Math.max(...rows.map((l) => l.length)) - 1) * z * 1.3;
  return works.map((w, i) => hang(w.path, kit, c, frames[i]) + dim(frames[i])).join("") + rows.map((l, i) => plate(l, frames[i].x, z, c)).join("") +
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

/** 앞에 나뭇잎 표지를 더 넣은 글인지. 표지가 두 장 이어지면 그렇다. */
export const hasLeaf = (slides: Slide[]) => slides[0]?.type === "cover" && slides[1]?.type === "cover";

function wallCard(slides: Slide[], i: number, kit: Kit, c: Wall, leaf = false): string {
  if (hasLeaf(slides)) return wallCard(slides.slice(1), Math.max(i - 1, 0), kit, c, i === 0);
  const s = slides[i], ink = { fill: c.ink }, has = (p?: string) => !!p && kit.photos.has(p);
  const lead = has(slides[0].photos[0]) ? slides[0].photos[0] : "";
  let out = leaf ? `<image href="${kit.leaf ?? ""}" width="${W}" height="${H}"/>` + rect(0, 0, W, H, "#0B1A10", 0.3) : rect(0, 0, W, H, c.wall) + rect(0, FLOOR, W, H - FLOOR, c.floor) + rect(0, FLOOR, W, 2, "#000", 0.1);
  // 다섯 장 모두 같은 자리: 굵은 제목, 이어지는 가는 선, 작은 글씨 한 줄
  const { t, font } = heading(s.head), size = Math.min(58, Math.floor((R - L) / width(t, 1, font)));
  out += line(t, L - 3, 126, size, { font, ...ink, ls: -1 }) + rect(0, 156, W, 2, c.ink, 0.55) +
    line(clean(s.left), L, 206, 28, ink) + line(s.type === "end" ? "" : clean(s.right), R, 206, 28, { ...ink, anchor: "end" });

  if (s.type === "cover") {
    const at = lead ? crossing(lead, kit) : null, room = at ? at.x - L - 44 : R - L, z = at ? 56 : 88;
    if (at) out += hang(lead, kit, c, at) + (slides[1]?.type === "day" && slides[1].photos[0] === lead ? dim(at) : "");
    const title = balance(s.title, z, room, BOLD).slice(0, 5), lh = z * 1.32;
    out += lines(title, L, TOP + z - 4, z, lh, { font: BOLD, ...ink, ls: -1 });
    let y = TOP + z - 4 + (title.length - 1) * lh + 82;
    for (const block of s.info) {
      const rows = clean(block).split("\n").flatMap((l, k) => wrap(l, k ? 27 : LABEL, room)).slice(0, 5);
      if (y + rows.length * LABEL_LH > FLOOR - 110) break;
      rows.forEach((l, k) => out += line(l, L, y + k * LABEL_LH, k ? 27 : LABEL, { ...ink, soft: k > 0 }));
      y += rows.length * LABEL_LH + 38;
    }
    return out + bear(kit.bearWhite, 182, FLOOR + 62, 220) + line(clean(kit.brand), R, FLOOR + 86, 32, { font: BOLD, ...ink, anchor: "end" });
  }

  let x0 = L, names = s.names, photos = s.photos, at: ReturnType<typeof crossing> | null = null, shared = false;
  if (i === 1 && lead) {
    at = crossing(lead, kit);
    out += hang(lead, kit, c, { ...at, x: at.x - W });
    x0 = at.rest + (s.type === "tip" ? 84 : 162);
    shared = s.type === "day" && photos[0] === lead;
    if (shared) {
      const { z, rows } = nameplates([names[0]], [names.length > 1 ? x0 - L - 36 : R - L], names.length === 1);
      out += dim({ ...at, x: at.x - W }) + plate(rows[0], L, z, c);
      names = names.slice(1); photos = photos.slice(1);
    }
  }

  if (s.type === "day") {
    const works = names.map((name, k) => ({ name, path: photos[k] ?? "" })).filter((w) => has(w.path));
    const others = names.filter((_, k) => !has(photos[k]));
    if (works.length) return out + gallery(works, others, x0, kit, c, s.names.length === 1);
    if (shared) return others.length ? out + alsoToday(others, x0, at!.y + at!.h - 2 - others.length * LABEL_LH, R - x0, c) : out;
    return out + wallText(others, "", x0, c, at ? 54 : 76);
  }

  if (s.type === "tip") {
    const path = has(photos[0]) ? photos[0] : "";
    if (!path) return out + wallText([s.title], s.body, x0, c, at ? 60 : 76);
    const r = ratio(path, kit), wide = r > 1.1 && !at;
    const w = Math.round(wide ? Math.min(R - L, 560 * r) : Math.min(at ? 380 : 576, (BOTTOM - TOP) * r)), h = Math.round(w / r);
    const f = { x: x0, y: wide ? TOP : BOTTOM - h, w, h }, tx = wide ? L : x0 + w + 44, room = R - tx;
    const title = balance(s.title, 44, room, BOLD), body = clean(s.body) ? wrap(s.body, 30, room) : [];
    const total = title.length * 58 + (body.length ? 22 + body.length * 46 : 0);
    const y = wide ? f.y + h + 40 : Math.max(TOP, f.y + h - total);
    return out + hang(path, kit, c, f) + lines(title, tx, y + 44, 44, 58, { font: BOLD, ...ink, ls: -1 }) + lines(body, tx, y + title.length * 58 + 22 + 30, 30, 46, ink);
  }

  // 마지막 장: 다음 달 수업의 사진이나 이름을 넣는 캔버스와 세로로 세운 영어 달 이름. 둘 다 없으면 비워 둔다.
  if (s.right) {
    const h = BOTTOM - TOP, f = { x: L, y: TOP, w: 652, h }, dark = { fill: "#1E2B25" }, inner = f.w - 104, step = 150;
    const path = has(photos[0]) ? photos[0] : "", list = path ? [] : s.names;
    out += hang(path, kit, c, f) + (list.length ? lines(balance(s.title, 50, inner, BOLD).slice(0, 1), f.x + 52, TOP + 100, 50, 66, { font: BOLD, ...dark, ls: -1 }) : "");
    list.slice(0, 4).forEach((n, k) => {
      const y = TOP + 212 + k * step, z = [38, 34, 30, 26].find((v) => width(clean(n), v, LIGHT) <= inner) ?? 26;
      out += rect(f.x + 52, y - 56, inner, 1, dark.fill, 0.25) + line(wrap(n, z, inner)[0] ?? "", f.x + 52, y, z, dark) +
        line(wrap(s.info[k] ?? "", 26, inner)[0] ?? "", f.x + 52, y + 44, 26, { ...dark, soft: true });
    });
    const m = heading(s.right), size = Math.min(150, Math.floor(h / (width(m.t, 1, m.font) - 0.04)));
    return out + `<g transform="translate(${f.x + f.w + 72} ${TOP}) rotate(90)"><text x="0" y="0" font-family="${m.font}" font-weight="800" font-size="${size}" fill="${c.ink}" fill-opacity=".3">${esc(m.t)}</text></g>` +
      bear(kit.bearWhite, 838, FLOOR + 62, 180);
  }
  // 다음 달 수업이 없으면 비어 있는 캔버스
  const f = { x: L, y: BOTTOM - 690, w: 552, h: 690 }, tx = f.x + f.w + 44;
  const title = wrap(s.title, 44, R - tx + 20, BOLD), body = clean(s.body) ? wrap(s.body, 30, R - tx) : [];
  const y = f.y + f.h - title.length * 58 - (body.length ? 14 + body.length * 44 : 0);
  return out + hang("", kit, c, f) + lines(title, tx, y + 44, 44, 58, { font: BOLD, ...ink }) + lines(body, tx, y + title.length * 58 + 14 + 30, 30, 44, ink) +
    bear(kit.bearWhite, 830, FLOOR + 62, 220);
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
    line(clean(s.left), 60, 1294, 30) + line(s.type === "end" ? "" : clean(s.right), 1020, 1294, 30, { anchor: "end" });

  // 제목 위에 아래에서부터 쌓는다
  let y = base - (head.length - 1) * size - size * 0.69 - 44;
  const stack = (list: string[], z: number, lh: number, style: TextStyle = {}) => { out += lines(list, 60, y - (list.length - 1) * lh, z, lh, style); y -= list.length * lh + 14; };
  if (s.names.length) {
    const z = [48, 42, 36].find((v) => s.names.every((n) => width(clean(n), v, BOLD) <= room)) ?? 32;
    stack(s.names.map((n) => wrap(n, z, room, BOLD)[0]), z, z * 1.36, { font: BOLD, ls: -1 });
  }
  else if (s.info.length) {
    stack(s.info.map((b) => wrap(clean(b).replace(/\n/g, "  "), 34, room)[0]), 34, 50);
    // "이번 주 수업"은 영어 제목과 같은 말이라 적지 않고, "12월의 이야기"는 함께 적는다
    if (/ Stories$/.test(s.head)) stack(balance(s.title, 52, room, BOLD), 52, 66, { font: BOLD, ls: -1 });
  }
  else {
    const body = s.type === "end" ? s.body.replace(/\n/g, " ") : s.body;
    if (clean(body)) stack(wrap(body, 32, room), 32, 48);
    if (s.type !== "end") stack(balance(s.title, 52, room, BOLD), 52, 66, { font: BOLD, ls: -1 });
  }
  return (main ? photo(main, kit, 0, 0, W, H) + shade(y) : rect(0, 0, W, H, GREEN.wall)) + out;
}

// ---------- 노트 ----------
const PAPER = "#F4F0E7", INK = "#15181A", BLEED = 660; // 그림이 시작하는 높이

function noteCard(slides: Slide[], i: number, kit: Kit) {
  const s = slides[i], path = kit.photos.has(s.photos[0]) ? s.photos[0] : "", ink = { fill: INK }, room = R - L;
  const { t, font } = heading(s.head), size = Math.min(58, Math.floor(room / width(t, 1, font)));
  let out = rect(0, 0, W, H, PAPER) + line(t, L - 3, 126, size, { font, ...ink, ls: -1 }) + rect(0, 156, W, 2, INK, 0.55) +
    line(clean(s.left), L, 206, 28, ink) + line(clean(kit.brand), R, 206, 28, { font: BOLD, ...ink, anchor: "end" });
  const body = s.type === "cover" ? "" : s.body, zb = 36, lh = 56;
  const max = s.type === "cover" ? 104 : path ? 66 : 84, limit = (path ? BLEED : 1180) - 290;
  let title: string[] = [], text: string[] = [], z = max;
  for (; z >= 44; z -= 4) { // 그림 위에 다 들어가는 가장 큰 크기
    title = balance(s.title, z, room, BOLD); text = clean(body) ? balance(body, zb, room) : [];
    if (title.length <= 3 && longestWord(s.title, z, BOLD) <= room && title.length * z * 1.3 + (text.length ? 24 + text.length * lh : 0) <= limit) break;
  }
  const y = 300 + z * 0.86, below = y + (title.length - 1) * z * 1.3 + 28 + 56;
  if (path) out += photo(path, kit, 0, BLEED, W, H - BLEED);
  return out + lines(title, L, y, z, z * 1.3, { font: BOLD, ...ink, ls: -1 }) + lines(text, L, below, zb, lh, ink) + (s.type === "end" ? bear(kit.bearInk, 838, H - 60, 340) : "");
}

export function slideSvg(slides: Slide[], i: number, style: Style, kit: Kit): string {
  const body = style === "magazine" ? magazineCard(slides, i, kit) : style === "note" ? noteCard(slides, i, kit) : wallCard(slides, i, kit, GREEN);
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
