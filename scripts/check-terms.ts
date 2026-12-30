// 용어 데이터 검사: 빌드 전에 돌아요.
import { BASIC, BY_NAME, CATS, HARD, TERMS } from '../src/terms.ts';

const errs: string[] = [];
if (BY_NAME.size !== TERMS.length) errs.push('이름이 겹치는 용어가 있어요');
// 심사에서 문제가 될 수 있는 투자 권유 표현
const BANNED = /추천|매수하|매도하|사세요|파세요|유망|수익 보장|초보자에게 적합|비트코인|호재|악재/;
for (const t of TERMS) {
  if (![t.short, t.ex, t.why, t.ox[0], t.ox[2]].every(Boolean)) errs.push(`${t.name}: 빈 내용이 있어요`);
  if (t.short.includes(t.name)) errs.push(`${t.name}: 한 줄 뜻에 정답이 들어 있어요`);
  for (const r of t.rel) if (!BY_NAME.has(r) || r === t.name) errs.push(`${t.name}: 없는 관련 용어 ${r}`);
  const hit = JSON.stringify(t).match(BANNED);
  if (hit) errs.push(`${t.name}: 금지 표현 "${hit[0]}"`);
}
for (const c of CATS) for (const set of [BASIC, HARD]) if (set.filter((t) => t.cat === c).length < 4) errs.push(`${c}: 보기 4개를 만들 수 없어요`);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
if (gcd(17, BASIC.length) !== 1) errs.push('용어 수가 17의 배수라 오늘의 용어가 골고루 나오지 않아요');
const ox = TERMS.filter((t) => t.ox[1]).length;
console.log(`용어 ${TERMS.length}개 = 기본 ${BASIC.length} + 심화 ${HARD.length} (${CATS.map((c) => `${c} ${TERMS.filter((t) => t.cat === c).length}`).join(', ')}), OX 정답 O ${ox} / X ${TERMS.length - ox}`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
