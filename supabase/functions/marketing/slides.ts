// 카드 한 벌을 어떤 장으로 나눌지 정한다.

export type Slide = {
  type: "cover" | "week" | "split" | "text" | "end";
  word: string;      // 세로로 세우는 큰 글씨
  title: string;
  right: string;     // 표지 오른쪽 위 글씨
  body: string;
  items: string[];   // 번호 목록
  info: string[];    // 주간 안내 표지의 시간·가격 칸
  number: number;    // text 장의 번호, split 장의 시작 번호
  photos: string[];  // [긴 사진, 작은 사진] 또는 [표지 사진]
  paper: string | null;
  flip: boolean;     // 종이를 오른쪽 아래에 둔다
};
export type LibraryPhoto = { path: string; label: string; w: number; h: number; fx: number; fy: number };
export type Brief = { info: string[]; days: { date: string; classes: string[] }[] };
export type Tip = { title: string; body: string; photo: number };

const slide = (s: Partial<Slide> & Pick<Slide, "type">): Slide =>
  ({ word: "", title: "", right: "", body: "", items: [], info: [], number: 1, photos: [], paper: null, flip: false, ...s });

/** 1부터 센 번호로 사진을 고른다. 없는 번호나 이미 쓴 사진은 비워 둔다. */
function picker(library: LibraryPhoto[]) {
  const used = new Set<string>();
  const take = (n: number) => {
    const p = library[n - 1]?.path;
    if (!p || used.has(p)) return null;
    used.add(p);
    return p;
  };
  const any = () => take(library.findIndex((p) => !used.has(p.path)) + 1);
  return { take, any };
}
const some = (list: (string | null)[]) => list.filter((p): p is string => !!p);
const rotate = (papers: string[]) => { let i = 0; return () => papers.length ? papers[i++ % papers.length] : null; };

/** 정보 카드: 표지 → 두 가지씩 묶은 사진 장 ↔ 한 가지를 설명하는 글 장 */
export function infoSlides(d: { title: string; word: string; tips: Tip[]; cover_photo: number }, library: LibraryPhoto[], papers: string[]): Slide[] {
  const pick = picker(library), paper = rotate(papers);
  const cover = pick.take(d.cover_photo);
  const chosen = d.tips.map((t) => pick.take(t.photo));
  const first = cover ?? pick.any();
  const out = [slide({ type: "cover", title: d.title, right: `${d.tips.length}가지`, photos: some([first]), paper: first ? null : paper() })];
  for (let i = 0, flip = false; i < d.tips.length;) {
    const photos = some([chosen[i], chosen[i + 1] ?? null]);
    const pair = i + 1 < d.tips.length && photos.length > 0 && out[out.length - 1].type !== "split";
    if (pair) {
      out.push(slide({ type: "split", word: d.word, items: [d.tips[i].title, d.tips[i + 1].title], number: i + 1, photos, paper: paper(), flip }));
      flip = !flip;
      i += 2;
    } else {
      out.push(slide({ type: "text", word: d.word, title: d.tips[i].title, body: d.tips[i].body, number: i + 1, paper: paper() }));
      i += 1;
    }
  }
  return out;
}

const DAY = 24 * 3600_000;
const WEEKDAY = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const MONTH = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

/** 이어진 날짜는 "4 — 5"로 묶고 떨어진 날짜는 줄을 바꾼다 */
export function dateLines(dates: string[]): string {
  const groups: number[][] = [];
  for (const t of dates.map((d) => Date.parse(d)).sort((a, b) => a - b)) {
    const last = groups[groups.length - 1];
    if (last && t - last[last.length - 1] === DAY) last.push(t); else groups.push([t]);
  }
  const n = (t: number) => new Date(t).getUTCDate();
  return groups.map((g) => g.length > 1 ? `${n(g[0])} — ${n(g[g.length - 1])}` : `${n(g[0])}`).join("\n");
}

/** 주간 수업 안내: 표지 → 요일마다 한 장 → 신청 안내 */
export function weekSlides(brief: Brief, picks: { cover_photo: number; class_photos: number[] }, library: LibraryPhoto[], papers: string[], endText: string): Slide[] {
  const pick = picker(library), paper = rotate(papers);
  const days = [...brief.days].sort((a, b) => a.date.localeCompare(b.date));
  // 수업 사진은 그 수업의 작품으로 읽히므로, 맞는 사진이 없으면 아무 사진이나 채우지 않는다
  let k = 0;
  const chosen = days.map((d) => some(d.classes.map(() => pick.take(picks.class_photos[k++] ?? 0))).slice(0, 2));
  const cover = pick.take(picks.cover_photo) ?? pick.any();
  const start = new Date(Date.parse(days[0].date));
  return [
    slide({ type: "week", title: `${MONTH[start.getUTCMonth()]} ${start.getUTCFullYear()}`, right: dateLines(days.map((d) => d.date)),
      info: brief.info, photos: some([cover]), paper: cover ? null : paper() }),
    ...days.map((d, i) => slide({ type: "split", word: WEEKDAY[new Date(Date.parse(d.date)).getUTCDay()], items: d.classes,
      photos: chosen[i], paper: paper(), flip: i % 2 === 1 })),
    slide({ type: "end", word: "SEE YOU", title: endText, paper: paper() }),
  ];
}

/** 화면에서 고친 글과 사진만 받아들인다. 장의 종류와 순서는 바뀌지 않는다. */
export function mergeSlides(saved: Slide[], edits: unknown, allowed: Set<string>): Slide[] {
  if (!Array.isArray(edits)) return saved;
  const text = (v: unknown, old: string, max: number) => typeof v === "string" ? v.slice(0, max) : old;
  return saved.map((s, i) => {
    const e = (edits[i] ?? {}) as Partial<Slide>;
    return {
      ...s,
      word: text(e.word, s.word, 12), title: text(e.title, s.title, 80), right: text(e.right, s.right, 40), body: text(e.body, s.body, 300),
      items: s.items.map((v, k) => text(e.items?.[k], v, 60)),
      info: s.info.map((v, k) => text(e.info?.[k], v, 120)),
      photos: s.photos.map((p, k) => { const n = e.photos?.[k]; return typeof n === "string" && allowed.has(n) ? n : p; }),
    };
  });
}

/** 보관함 사진은 카드 전체 크기와 그 절반 크기 두 벌로 둔다. 절반 크기 파일의 이름 */
export const halfSize = (path: string) => path.replace(/\.jpg$/, "-s.jpg");

/** JPEG 머리글에서 가로·세로 크기를 읽는다 */
export function jpegSize(b: Uint8Array): { w: number; h: number } | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff;) {
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8] };
    i += 2 + (b[i + 2] << 8 | b[i + 3]);
  }
  return null;
}
