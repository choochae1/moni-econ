// 피클 미니앱용. 토스 SDK 없이 파일 하나로 돌아가요. vite.pickle.config.ts 가 platform.ts 대신 넣어요.
import type { Saved } from './platform.ts';
import { shortCode } from './quiz.ts';
export type { QuizKind, Saved } from './platform.ts';

export const DUEL_BY_CODE: boolean = true;
export const inToss = () => false;
export const haptic = (_: 'tickWeak' | 'success' | 'error') => {};
export const track = (..._: unknown[]) => {};
/** 토스로 가는 링크 대신 도전 코드를 담은 문구를 복사해요 */
export async function sendDuel(code: string, text: string): Promise<'sent' | 'copied' | 'fail'> {
  const msg = `${text}\n피클 미니앱 '모니의 경제상식' 홈에서 도전 코드를 넣어주세요.\n도전 코드: ${shortCode(code)}`;
  try { await navigator.clipboard.writeText(msg); return 'copied'; } catch { /* 틀 안에서는 막힐 수 있어요 */ }
  const box = document.createElement('textarea');
  box.value = msg;
  box.readOnly = true;
  box.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px';
  document.body.append(box);
  box.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* 복사가 막힌 환경 */ }
  box.remove();
  return ok ? 'copied' : 'fail';
}
export const applySafeArea = () => {};

/* ── 화면 이동: 주소를 바꿀 수 없는 틀 안에서는 메모리에 기록을 쌓아요 ── */
type Nav = Pick<History, 'state' | 'pushState' | 'replaceState' | 'back' | 'scrollRestoration'>;
const real = (() => {
  try { history.replaceState(history.state, '', location.hash || '#/home'); return true; } catch { return false; }
})();
const stack: { state: unknown; hash: string }[] = [{ state: null, hash: '' }];
const top = () => stack[stack.length - 1];
const hashOf = (url: string | URL | null | undefined) => (url == null ? top().hash : String(url));
const memory: Nav = {
  scrollRestoration: 'manual',
  get state() { return top().state; },
  pushState: (state, _, url) => { stack.push({ state, hash: hashOf(url) }); },
  replaceState: (state, _, url) => { stack[stack.length - 1] = { state, hash: hashOf(url) }; },
  back: () => { if (stack.length > 1) { stack.pop(); dispatchEvent(new PopStateEvent('popstate')); } },
};
export const nav: Nav = real ? history : memory;
export const loc = { search: '', get hash() { return real ? location.hash : top().hash; } };

/* ── 저장 ── */
const KEY = 'moni-econ-v1';
const isList = (v: unknown): v is string[] => Array.isArray(v);
let warned = false;
export async function load(): Promise<Saved> {
  const empty: Saved = { marks: [], days: {}, wrong: [], going: null };
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
    if (!v) return empty;
    return { marks: isList(v.marks) ? v.marks : [], days: v.days && typeof v.days === 'object' ? v.days : {}, wrong: isList(v.wrong) ? v.wrong : [], going: v.going && typeof v.going.day === 'string' && Array.isArray(v.going.picks) ? v.going : null };
  } catch {
    return empty;
  }
}
/** 저장이 막힌 곳이면 처음 한 번만 알려요. 켜둔 동안에는 기록이 유지돼요. */
export async function save(v: Saved): Promise<boolean> {
  try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { /* 저장이 막힌 환경 */ }
  const first = !warned;
  warned = true;
  return !first;
}
