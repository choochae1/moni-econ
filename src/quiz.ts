import { BASIC, TERMS, type Term } from './terms.ts';

export type Question = { term: Term; text: string; options: string[]; answer: number; explain: string; kind: 'ox' | 'pick' };

const pad = (n: number) => String(n).padStart(2, '0');
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayNo = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
// 오늘의 용어와 오늘의 퀴즈는 기본 용어에서만 나와요.
const N = BASIC.length;
// 17 과 용어 수가 서로소라서, 한 바퀴를 다 돌 때까지 같은 용어가 다시 나오지 않아요.
const at = (n: number) => BASIC[(((n * 17) % N) + N) % N];
export const termOf = (d: Date) => at(dayNo(d));

function shuffle<T>(xs: T[], rnd: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ox = (term: Term): Question => ({ term, kind: 'ox', text: term.ox[0], options: ['맞아요', '아니에요'], answer: term.ox[1] ? 0 : 1, explain: term.ox[2] });
function pick(term: Term, rnd: () => number): Question {
  const others = shuffle(TERMS.filter((t) => t.cat === term.cat && t.hard === term.hard && t !== term), rnd).slice(0, 3);
  const options = shuffle([term, ...others], rnd).map((t) => t.name);
  return { term, kind: 'pick', text: term.short, options, answer: options.indexOf(term.name), explain: term.ex };
}

/** 오늘의 퀴즈 문제 수. 출시한 뒤에 바꾸면 지난 기록과 도전장 점수의 기준이 달라져요. */
export const DAILY = 8;
/** 오늘의 용어, 어제와 사흘 전 용어 복습, 그리고 다른 용어 다섯 개. 날짜가 같으면 누구에게나 같은 문제예요. */
export function daily(d: Date): Question[] {
  const n = dayNo(d), rnd = seeded(n);
  return [ox(at(n)), pick(at(n - 1), rnd), ox(at(n - 3)), pick(at(n + 37), rnd), ox(at(n + 61)), pick(at(n + 23), rnd), ox(at(n + 79)), pick(at(n + 50), rnd)];
}
export function practice(from: Term[], count = 5): Question[] {
  return shuffle(from, Math.random).slice(0, count).map((t) => (Math.random() < 0.5 ? ox(t) : pick(t, Math.random)));
}

/** 오늘 또는 어제까지 이어진 연속 일수 */
export function streak(days: Record<string, number>, today: Date): number {
  const d = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!(dayKey(d) in days)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (dayKey(d) in days) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** 친구가 보낸 도전장: 그날의 퀴즈와 친구가 맞힌 개수. 주소에는 duel-20261228-2 처럼 담아요. */
export type Duel = { day: Date; score: number };
export const duelCode = (day: Date, score: number) => `duel-${dayKey(day).replaceAll('-', '')}-${score}`;
export function parseDuel(code: string | null, now = new Date()): Duel | null {
  const m = /^duel-(\d{4})(\d{2})(\d{2})-(\d)$/.exec(code ?? '');
  if (!m) return null;
  if (+m[4] > DAILY) return null;
  const day = new Date(+m[1], +m[2] - 1, +m[3]);
  // 없는 날짜이거나 아직 오지 않은 날의 문제는 열지 않아요
  if (dayKey(day) !== `${m[1]}-${m[2]}-${m[3]}` || dayKey(day) > dayKey(now)) return null;
  return { day, score: +m[4] };
}

/** 링크를 쓸 수 없는 곳에서 주고받는 짧은 코드: 모니-1228-2 (12월 28일, 2문제) */
export const shortCode = (duelcode: string) => duelcode.replace(/^duel-\d{4}(\d{4})-(\d)$/, '모니-$1-$2');
/** 받은 메시지를 통째로 붙여넣어도 코드를 찾아요. 해가 바뀌었으면 지난해 문제로 봐요. */
export function readCode(text: string, now = new Date()): Duel | null {
  const m = /모니[\s-]*(\d{4})[\s-]*(\d)(?!\d)/.exec(text.normalize('NFC')) ?? /^\s*(\d{4})[\s-]*(\d)\s*$/.exec(text);
  if (!m) return null;
  const y = now.getFullYear();
  return parseDuel(`duel-${y}${m[1]}-${m[2]}`, now) ?? parseDuel(`duel-${y - 1}${m[1]}-${m[2]}`, now);
}
