// 카드 한 벌을 어떤 장으로 나눌지 정한다. 그리는 일은 cards.ts가 한다.

export const STYLES = ["wall", "magazine", "note"] as const;
export type Style = typeof STYLES[number];
export type Slide = {
  type: "cover" | "day" | "tip" | "end";
  head: string;      // 굵은 영어 제목
  left: string;      // 제목 아래 작은 글씨 (왼쪽)
  right: string;     //                    (오른쪽)
  title: string;     // 한글 제목
  body: string;
  names: string[];   // 그날의 수업 이름. 전시 벽 첫 장에서는 모든 수업, 마지막 장에서는 다음 달 수업
  info: string[];    // 주간 안내 표지의 시간·가격 칸. 마지막 장에서는 다음 달 수업마다 한 줄 설명
  photos: string[];  // day는 names와 같은 순서. 빈 글자는 사진이 없는 자리
};
export type LibraryPhoto = { path: string; label: string; w: number; h: number; fx: number; fy: number };
/** next: 마지막 장에 넣을 다음 달 수업. month는 2027-01 형식이고, classes가 비면 사진을 넣을 자리만 둔다 */
export type Brief = { info: string[]; days: { date: string; classes: string[] }[]; next?: { month: string; classes: { name: string; note: string }[] } };
export type Tip = { title: string; title_en: string; body: string; photo: number };
export type Ending = { end_text: string; end_en: string };

const slide = (s: Partial<Slide> & Pick<Slide, "type">): Slide =>
  ({ head: "", left: "", right: "", title: "", body: "", names: [], info: [], photos: [], ...s });

/** 1부터 센 번호로 사진을 고른다. 없는 번호나 이미 쓴 사진은 빈 글자가 된다. */
function picker(library: LibraryPhoto[]) {
  const used = new Set<string>();
  const take = (n: number) => {
    const p = library[n - 1]?.path;
    if (!p || used.has(p)) return "";
    used.add(p);
    return p;
  };
  // 메인 사진은 작품이 아니므로 빈자리에 저절로 들어가지 않는다
  const any = () => take(library.findIndex((p) => !used.has(p.path) && !p.label.includes("메인 사진")) + 1);
  return { take, any };
}

function ending(e: Ending, style: Style, photo: string, source = ""): Slide {
  if (style === "note") return slide({ type: "end", head: "See You Next Time", left: source ? "References" : e.end_en, title: "다음 이야기에서\n또 만나요", body: source || e.end_text, photos: [""] });
  return slide({ type: "end", head: "See You in Class", left: e.end_en, title: "이 자리는\n비워 두었어요", body: e.end_text,
    photos: style === "magazine" ? [photo] : [] });
}

/** 정보 카드: 표지 → 한 가지씩 → 마지막 장 */
export function infoSlides(d: { title: string; title_en: string; tips: Tip[]; cover_photo: number; source?: string }, library: LibraryPhoto[], style: Style, end: Ending): Slide[] {
  const pick = picker(library), n = d.tips.length, word = style === "note" ? "Note" : "Tip";
  const picked = pick.take(d.cover_photo);
  const chosen = d.tips.map((t) => pick.take(t.photo));
  const cover = picked || (style === "note" ? "" : pick.any()); // 노트는 내용과 맞는 그림만 쓴다
  // 전시 벽에서는 표지 그림이 첫 항목까지 이어지므로 그 자리에 다른 사진을 두지 않는다
  const shared = style === "wall" && !!cover;
  return [
    slide({ type: "cover", head: d.title_en, left: `${n} ${word}s`, title: d.title, photos: [cover] }),
    ...d.tips.map((t, i) => slide({ type: "tip", head: t.title_en, left: `${word} ${i + 1} of ${n}`, title: t.title, body: t.body, photos: shared && i === 0 ? [] : [chosen[i]] })),
    ending(end, style, style === "note" ? "" : pick.any() || cover, d.source),
  ];
}
/** 특별수업: 잡지 표지 한 장. 뒤에 자막 영상이 붙는다 */
export function storySlides(d: { title: string; title_en: string; cover_photo: number }, library: LibraryPhoto[], date: string): Slide[] {
  return [slide({ type: "cover", head: d.title_en, left: date && longDate(new Date(Date.parse(date))), right: "Special Class", title: d.title, photos: [picker(library).take(d.cover_photo)] })];
}

const DAY = 24 * 3600_000, KST = 9 * 3600_000;
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const longDate = (d: Date) => `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;

/** "January 4 – 7, 2027"처럼 겹치는 달과 해는 한 번만 쓴다 */
export function dateRange(from: string, to: string): string {
  const a = new Date(Date.parse(from)), b = new Date(Date.parse(to));
  if (from === to) return longDate(a);
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${longDate(a)} – ${longDate(b)}`;
  const end = a.getUTCMonth() === b.getUTCMonth() ? `${b.getUTCDate()}` : `${MONTHS[b.getUTCMonth()]} ${b.getUTCDate()}`;
  return `${MONTHS[a.getUTCMonth()]} ${a.getUTCDate()} – ${end}, ${b.getUTCFullYear()}`;
}

const WEEK_LABELS = [
  { head: "This Week’s Classes", title: "이번 주 수업" },
  { head: "Next Week’s Classes", title: "다음 주 수업" },
  { head: "Upcoming Classes", title: "수업 안내" },
];
/** 올리는 날을 기준으로 이번 주 수업인지, 다음 주 수업인지, 모두 끝난 수업인지 정한다. 한 주는 월요일에 시작한다. */
export function weekLabel(postAt: string, first: string, last = first) {
  const week = (t: number) => Math.floor((t / DAY + 3) / 7); // 1970-01-01은 목요일
  const today = Math.floor((Date.parse(postAt) + KST) / DAY) * DAY;
  if (Date.parse(last) < today) return { head: `${MONTHS[Number(last.slice(5, 7)) - 1]} Stories`, title: `${Number(last.slice(5, 7))}월의 이야기` };
  const ahead = week(Date.parse(first)) - week(today);
  return WEEK_LABELS[ahead === 0 ? 0 : ahead === 1 ? 1 : 2];
}
/** 올리는 날이 바뀌어 표지의 "이번 주"가 틀리게 되면 고친 장들을, 그대로면 null을 돌려준다. 직접 고친 제목은 두고 나머지만 바꾼다. */
export function relabel(slides: Slide[], brief: Brief | null, postAt: string): Slide[] | null {
  if (!brief || !slides.length) return null;
  const dates = brief.days.map((d) => d.date).sort(), next = weekLabel(postAt, dates[0], dates[dates.length - 1]), [cover] = slides;
  const swap = (key: "head" | "title") => WEEK_LABELS.some((l) => l[key] === cover[key]) || / Stories$|월의 이야기$/.test(cover[key]) ? next[key] : cover[key];
  const head = swap("head"), title = swap("title");
  return head === cover.head && title === cover.title ? null : slides.map((s) => s.type === "cover" ? { ...s, head, title } : s);
}

/** 주간 수업 안내: 표지 → 요일마다 한 장 → 마지막 장 */
export function weekSlides(brief: Brief, picks: { main_photo?: number; cover_photo: number; class_photos: number[]; line?: string }, library: LibraryPhoto[], style: Style, end: Ending, postAt: string): Slide[] {
  const pick = picker(library), wall = style === "wall";
  const main = wall ? pick.take(picks.main_photo ?? 0) : "";
  const days = [...brief.days].sort((a, b) => a.date.localeCompare(b.date));
  // 이름표가 붙는 사진은 그 수업의 작품으로 읽히므로, 맞는 사진이 없으면 아무 사진이나 채우지 않는다
  let k = 0;
  const chosen = days.map((d) => d.classes.map(() => pick.take(picks.class_photos[k++] ?? 0)));
  // 전시 벽 표지의 그림은 다음 장으로 이어진다. 첫 수업의 작품이 있으면 그것을 건다.
  const first = chosen[0][0];
  const cover = (style !== "magazine" && first) || pick.take(picks.cover_photo) || pick.any() || first;
  const names = days.map((d) => DAYS[new Date(Date.parse(d.date)).getUTCDay()]);
  // 끝난 수업을 모아 보여 주는 글이면 수업 수 대신 몇 번째 수업인지 적는다
  const recap = Date.parse(days[days.length - 1].date) + DAY - KST <= Date.parse(postAt), weekly = new Set(names).size === 1 && days.length > 1;
  const opening = slide({ type: "cover", ...weekLabel(postAt, days[0].date, days[days.length - 1].date), left: dateRange(days[0].date, days[days.length - 1].date),
      right: recap ? "" : days.length > 4 || new Set(names).size < names.length ? `${days.length} Days` : days.length > 1 ? names.map((n) => n.slice(0, 3)).join(", ") : names[0], info: recap && weekly ? [`${days[0].date.slice(0, 4)}, ${days.length}-Week Course`, ...brief.info.filter(Boolean)] : brief.info.filter(Boolean), photos: [cover] });
  return [
    // 전시 벽은 표지가 두 장이다. 첫 장은 그달의 메인 사진을 가득 깔고 수업 이름을 나열한다. 사진이 비면 나뭇잎을 깐다.
    ...(wall ? [{ ...opening, info: [...opening.info], names: days.flatMap((d) => d.classes), photos: [main] }] : []), opening,
    ...days.map((d, i) => slide({ type: "day", head: names[i], left: longDate(new Date(Date.parse(d.date))),
      right: recap ? `Class ${i + 1}` : d.classes.length > 1 ? `${d.classes.length} Classes` : "1 Class", names: d.classes, photos: chosen[i], body: wall && i === 0 ? (picks.line ?? "").trim() : "" })),
    brief.next ? upcoming(brief.next, style, pick.any() || cover) : ending(end, style, pick.any() || cover),
  ];
}
function upcoming({ month, classes }: NonNullable<Brief["next"]>, style: Style, photo: string): Slide {
  const [y, m] = month.split("-").map(Number), name = MONTHS[m - 1];
  return slide({ type: "end", head: `See You in ${name}`, left: `${name} ${y}`, right: name, title: `${m}월 수업`,
    names: classes.map((c) => c.name), info: classes.map((c) => c.note), photos: [style === "magazine" ? photo : ""] });
}

/** 화면에서 고친 글과 사진만 받아들인다. 장의 종류와 순서는 바뀌지 않는다. */
export function mergeSlides(saved: Slide[], edits: unknown, allowed: Set<string>): Slide[] {
  if (!Array.isArray(edits)) return saved;
  const text = (v: unknown, old: string, max: number) => typeof v === "string" ? v.slice(0, max) : old;
  const out = saved.map((s, i) => {
    const e = (edits[i] ?? {}) as Partial<Slide>;
    return {
      ...s,
      head: text(e.head, s.head, 40), left: text(e.left, s.left, 60), right: text(e.right, s.right, 40),
      title: text(e.title, s.title, 80), body: text(e.body, s.body, 300),
      names: s.names.map((v, k) => text(e.names?.[k], v, 60)),
      info: s.info.map((v, k) => text(e.info?.[k], v, 120)),
      photos: s.photos.map((p, k) => { const n = e.photos?.[k]; return typeof n === "string" && allowed.has(n) ? n : p; }),
    };
  });
  // 표지에서 다음 장으로 이어지는 그림은 한쪽만 바꿔도 같이 바뀐다. 전시 벽의 첫 장은 메인 사진이라 따로 바뀐다.
  const k = saved[1]?.type === "cover" ? 1 : 0, lead = saved[k]?.photos[0], pair = [out[k], out[k + 1]];
  if (lead && lead === saved[k + 1]?.photos[0]) pair[0].photos[0] = pair[1].photos[0] = pair.map((s) => s.photos[0]).find((p) => p !== lead) ?? lead;
  return out;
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
