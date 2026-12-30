// 앱인토스 SDK 래퍼. 토스 앱 밖(개발용 브라우저)에서는 localStorage 로 대신해요.
import { Analytics, Device, SafeAreaInsets, Share, Storage } from '@apps-in-toss/web-framework';

export const inToss = () => 'ReactNativeWebView' in window;
/** 도전장을 링크 대신 코드로 주고받는 곳인지 (피클용 platform.pickle.ts 는 true) */
export const DUEL_BY_CODE: boolean = false;
export const nav: Pick<History, 'state' | 'pushState' | 'replaceState' | 'back' | 'scrollRestoration'> = window.history;
export const loc: Pick<Location, 'hash' | 'search'> = window.location;
const KEY = 'nudge-econ-v1';

export type Saved = {
  /** 저장한 용어 */
  marks: string[];
  /** 날짜(YYYY-MM-DD) → 오늘의 퀴즈 맞힌 개수 */
  days: Record<string, number>;
  /** 퀴즈에서 틀린 용어. 다시 맞히면 빠져요 */
  wrong: string[];
  /** 풀다 만 오늘의 퀴즈: 날짜와 지금까지 고른 답 */
  going: { day: string; picks: number[] } | null;
};

/** 읽기에 실패하면 null. 이때 저장하면 기존 기록을 덮어쓰므로 저장도 하지 않아요. */
export async function load(): Promise<Saved | null> {
  let raw: string | null;
  try {
    raw = inToss() ? await Storage.getItem(KEY) : localStorage.getItem(KEY);
  } catch {
    return null;
  }
  const empty: Saved = { marks: [], days: {}, wrong: [], going: null };
  if (!raw) return empty;
  try {
    const v = JSON.parse(raw) as Partial<Saved>;
    return { marks: Array.isArray(v.marks) ? v.marks : [], days: v.days && typeof v.days === 'object' ? v.days : {}, wrong: Array.isArray(v.wrong) ? v.wrong : [], going: v.going && typeof v.going.day === 'string' && Array.isArray(v.going.picks) ? v.going : null };
  } catch {
    return empty;
  }
}

export async function save(v: Saved): Promise<boolean> {
  try {
    if (inToss()) await Storage.setItem(KEY, JSON.stringify(v));
    else localStorage.setItem(KEY, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

export function haptic(type: 'tickWeak' | 'success' | 'error') {
  if (!inToss()) return;
  try { void Device.triggerHaptic({ type }).catch(() => {}); } catch { /* 지원하지 않는 버전 */ }
}

export type QuizKind = 'daily' | 'duel' | 'practice' | 'hard' | 'retry';
/** 앱인토스 콘솔에서 보는 이용 기록. 점수나 고른 답은 보내지 않아요. */
export function track(name: 'quiz_start' | 'quiz_done' | 'duel_send', kind?: QuizKind) {
  if (!inToss()) return;
  try { void Analytics.log({ log_name: name, log_type: 'event', params: { kind } }).catch(() => {}); } catch { /* 지원하지 않는 버전 */ }
}

/** 도전장 링크를 공유해요. 브라우저에서는 주소를 복사해요. */
export async function sendDuel(code: string, text: string): Promise<'sent' | 'copied' | 'fail'> {
  try {
    if (inToss()) {
      const link = await Share.createLink({ path: `intoss://moni-econ?go=${code}` });
      await Share.sendMessage({ message: `${text}\n${link}` });
      return 'sent';
    }
    await navigator.clipboard.writeText(`${text}\n${location.origin}${location.pathname}?go=${code}`);
    return 'copied';
  } catch {
    return 'fail';
  }
}

/** 홈 인디케이터 높이를 CSS 변수로 넘겨요. (안드로이드는 env() 가 0 일 수 있어요) */
export function applySafeArea() {
  if (!inToss()) return;
  const set = (bottom: number) => document.documentElement.style.setProperty('--sb', `${bottom}px`);
  try {
    set(SafeAreaInsets.get().bottom);
    SafeAreaInsets.subscribe({ onEvent: (i) => set(i.bottom) });
  } catch { /* env() 값으로 충분해요 */ }
}
