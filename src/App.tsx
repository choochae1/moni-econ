import { Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Bill, Coin, OX, Stencil } from './art.tsx';
import { DUEL_BY_CODE, haptic, inToss, load, loc, nav, save, sendDuel, track, type QuizKind, type Saved } from './platform.ts';
import { DAILY, daily, dayKey, duelCode, parseDuel, practice, readCode, shortCode, streak, termOf, type Duel, type Question } from './quiz.ts';
import { BASIC, BY_NAME, CATS, HARD, TERMS, type Cat, type Term } from './terms.ts';

/* ── 화면 이동: 토스 상단 바의 뒤로가기가 브라우저 기록을 따라가요 ── */
type Tab = 'home' | 'dict' | 'saved' | 'record';
type Route = { page: Tab | 'quiz' | 'practice' | 'hard' | 'retry' | 'duel' | 'duelquiz' } | { page: 'term'; name: string };
const toHash = (r: Route) => (r.page === 'term' ? `#/term/${encodeURIComponent(r.name)}` : `#/${r.page}`);
// 친구가 보낸 링크로 들어왔다면 도전장 내용
let duel = parseDuel(new URLSearchParams(loc.search).get('go'));
function parse(): Route {
  const [, page, name] = loc.hash.split('/');
  if (page === 'term') {
    let n = '';
    try { n = decodeURIComponent(name || ''); } catch { /* 잘못된 주소 */ }
    if (BY_NAME.has(n)) return { page, name: n };
  }
  if (page === 'dict' || page === 'saved' || page === 'record' || page === 'quiz' || page === 'practice' || page === 'hard' || page === 'retry') return { page };
  if (duel && (!page || page === 'duel' || page === 'duelquiz')) return { page: page === 'duelquiz' ? page : 'duel' };
  // 앱 내 기능 스킴: intoss://moni-econ?go=dict
  const go = page ? null : new URLSearchParams(loc.search).get('go');
  if (go === 'dict' || go === 'saved' || go === 'record' || go === 'quiz' || go === 'hard') return { page: go };
  return { page: 'home' };
}
nav.scrollRestoration = 'manual';
type Hist = { y: number; pushed?: boolean };
const hist = () => nav.state as Hist | null;

function useRoute() {
  const [at, setAt] = useState(() => ({ route: parse(), y: 0, pop: false }));
  useEffect(() => {
    const onPop = () => setAt({ route: parse(), y: hist()?.y ?? 0, pop: true });
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);
  useLayoutEffect(() => { scrollTo(0, at.y); }, [at]);
  const push = useCallback((r: Route) => {
    nav.replaceState({ ...hist(), y: scrollY }, '');
    nav.pushState({ y: 0, pushed: true }, '', toHash(r));
    setAt({ route: r, y: 0, pop: false });
  }, []);
  // 탭 전환은 기록을 쌓지 않아요. 첫 화면에서 뒤로가기를 누르면 바로 미니앱이 닫혀요.
  const swap = useCallback((r: Route) => {
    nav.replaceState({ ...hist(), y: 0 }, '', toHash(r));
    setAt({ route: r, y: 0, pop: false });
  }, []);
  return { route: at.route, pop: at.pop, push, swap };
}

/* ── 아이콘 ── */
const Icon = ({ d, fill }: { d: string; fill?: boolean }) => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const I = {
  home: 'M4 11l8-7 8 7v8.5a.5.5 0 01-.5.5H15v-6H9v6H4.500a.5.5 0 01-.5-.5z',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16.200 16.200L20 20',
  mark: 'M7 4h10a1 1 0 011 1v15l-6-4-6 4V5a1 1 0 011-1z',
  record: 'M5 6.500h14V20H5zM5 11h14M9 4v4M15 4v4',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
};
/** 퀴즈의 O, X 도형 */
const CAT_CLASS: Record<Cat, string> = { 경제: 'c-econ', '생활·세금': 'c-life', '금리·저축': 'c-rate', 주식: 'c-stock', '환율·무역': 'c-fx' };
const Tags = ({ t }: { t: Term }) => <span className="tags"><span className={`cat t-${CAT_CLASS[t.cat]}`}>{t.cat}</span>{t.hard && <span className="lv">심화</span>}</span>;
/** 사전에서 고른 묶음: 분야, 심화, 전체(null) */
type Pick = Cat | '심화' | null;

/* ── 본문 속 용어를 누르면 그 용어로 이동 ── */
const TERM_RE = new RegExp(`(?<![가-힣A-Za-z])(${TERMS.map((t) => t.name).sort((a, b) => b.length - a.length).join('|')})`, 'g');
function Linked({ text, self, open }: { text: string; self: string; open: (n: string) => void }) {
  const seen = new Set([self]);
  return text.split(TERM_RE).map((part, i): ReactNode => {
    if (i % 2 === 0 || seen.has(part)) return <Fragment key={i}>{part}</Fragment>;
    seen.add(part);
    return <a key={i} className="link" href={toHash({ page: 'term', name: part })} onClick={(e) => { e.preventDefault(); open(part); }}>{part}</a>;
  });
}

const termsOf = (names: string[]) => names.map((m) => BY_NAME.get(m)).filter((t): t is Term => !!t);

function Row({ t, open }: { t: Term; open: (n: string) => void }) {
  return (
    <li>
      <button type="button" className="row" onClick={() => open(t.name)}>
        <Tags t={t} />
        <strong>{t.name}</strong>
        <span className="sub">{t.short}</span>
      </button>
    </li>
  );
}

type OnPick = (i: number, k: number, q: Question) => void;
const WEEK = ['월', '화', '수', '목', '금', '토', '일'];
/** 친구에게 받은 도전 코드 넣기 (링크가 안 되는 피클용) */
function CodeEntry({ onDuel }: { onDuel: (d: Duel) => void }) {
  const [text, setText] = useState('');
  const [bad, setBad] = useState(false);
  // form 제출을 막는 틀에서도 되도록 직접 처리해요
  const go = () => { if (!text.trim()) return; const d = readCode(text); if (d) onDuel(d); else setBad(true); };
  return (
    <div className="code">
      <div className="search">
        <input value={text} onChange={(e) => { setText(e.target.value); setBad(false); }} placeholder="친구의 도전 코드" aria-label="친구에게 받은 도전 코드" aria-invalid={bad} autoComplete="off" enterKeyHint="go" onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) go(); }} />
        <button type="button" disabled={!text.trim()} onClick={go}>대결하기</button>
      </div>
      {bad && <p role="alert">코드를 다시 확인해주세요. 예: 모니-1228-5</p>}
    </div>
  );
}

function Home({ now, data, push, openCat, share, onPick, onDuel }: { onDuel: (d: Duel) => void; onPick: OnPick; share: (day: Date, score: number) => void; now: Date; data: Saved; push: (r: Route) => void; openCat: (c: Pick) => void }) {
  const t = termOf(now);
  const today = dayKey(now);
  const score = data.days[today];
  const n = streak(data.days, now);
  const m = now.getMonth();
  const qs = useMemo(() => daily(now), [now]);
  const first = qs[0];
  const done = data.going?.day === today ? data.going.picks.length : 0;
  // 홈에서 고른 답을 들고 퀴즈 화면으로 넘어가 바로 해설을 보여줘요.
  const answer = (k: number) => {
    const ok = k === first.answer;
    haptic(ok ? 'success' : 'error');
    session = { title: '오늘의 퀴즈', qs, i: 0, picked: k, score: ok ? 1 : 0, miss: ok ? [] : [first.term.name], fresh: true };
    onPick(0, k, first);
    push({ page: 'quiz' });
  };
  return (
    <>
      <header className="hero">
        <div>
          <Stencil text="TODAY" h={22} />
          <h1>하루 3분, 모니와 배우는 경제</h1>
        </div>
        <Coin size={52} />
      </header>
      <button type="button" className="sheet today" onClick={() => push({ page: 'term', name: t.name })}>
        <span className="strip"><b>오늘의 용어</b><span>{m + 1}. {now.getDate()} ({WEEK[(now.getDay() + 6) % 7]})</span></span>
        <span className="cell">
          <strong>{t.name}</strong>
          <span className="body">{t.short}</span>
        </span>
        <span className="cell go">쉬운 예시 보기 <Icon d={I.next} /></span>
      </button>
      <section className="sheet quizbox" aria-label="오늘의 퀴즈">
        <div className="strip"><h2>오늘의 퀴즈</h2><span>{score !== undefined && n > 1 ? `${n}일 연속` : done && score === undefined ? `${done} / ${DAILY}` : `${DAILY}문제`}</span></div>
        {score === undefined && done > 0 ? (
          <>
            <div className="cell going">
              <p>{done}문제까지 풀었어요</p>
              <div className="bar" aria-hidden="true"><i style={{ width: `${(done / DAILY) * 100}%` }} /></div>
            </div>
            <div className="pair one"><button type="button" className="go send" onClick={() => push({ page: 'quiz' })}>이어 풀기</button></div>
          </>
        ) : score === undefined ? (
          <>
            <p className="cell q">{first.text}</p>
            <div className="oxs">
              {first.options.map((o, k) => <button key={o} type="button" onClick={() => answer(k)}><OX x={k === 1} />{o}</button>)}
            </div>
          </>
        ) : (
          <>
            <div className="cell score">
              <OX x={score === 0} />
              <p>{DAILY}문제 중 {score}문제를 맞혔어요</p>
            </div>
            <div className="pair">
              <button type="button" className="go" onClick={() => push({ page: 'practice' })}>더 풀기</button>
              <button type="button" className="go send" onClick={() => share(now, score)}>도전장 보내기</button>
            </div>
          </>
        )}
      </section>
      {DUEL_BY_CODE && <CodeEntry onDuel={onDuel} />}
      <section>
        <h2 className="sec">분야별로 보기</h2>
        <div className="grid">
          {CATS.map((c) => (
            <button key={c} type="button" className={`tile t-${CAT_CLASS[c]}`} onClick={() => openCat(c)}>
              <strong><i className="sw" />{c}</strong>
              <span>{TERMS.filter((x) => x.cat === c).length}<small>개</small></span>
            </button>
          ))}
          <button type="button" className="tile" onClick={() => openCat(null)}>
            <strong>전체 보기</strong>
            <span>{TERMS.length}<small>개</small></span>
          </button>
        </div>
      </section>
      <button type="button" className="sheet hard" onClick={() => push({ page: 'hard' })}>
        <span className="cell">
          <span className="lv">심화</span>
          <strong>어려운 용어 퀴즈</strong>
          <span className="sub">양적완화, 듀레이션 같은 용어 {HARD.length}개 중 5문제</span>
        </span>
        <Bill size={76} color="#7ddcff" mood="wow" />
      </button>
      <p className="note">경제 용어를 쉽게 풀어 쓴 학습용 콘텐츠예요. 투자를 권하거나 특정 상품을 소개하지 않아요.</p>
    </>
  );
}

function Record({ now, data }: { now: Date; data: Saved }) {
  const [back, setBack] = useState(0); // 몇 달 전을 보고 있는지
  const today = dayKey(now);
  const first = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const y = first.getFullYear(), m = first.getMonth();
  const month = Array.from({ length: new Date(y, m + 1, 0).getDate() }, (_, i) => ({ d: i + 1, k: dayKey(new Date(y, m, i + 1)) }));
  const lead = (first.getDay() + 6) % 7;
  const solved = month.filter(({ k }) => k in data.days);
  const hits = solved.reduce((a, { k }) => a + data.days[k], 0);
  const hasOlder = Object.keys(data.days).some((k) => k < dayKey(first));
  return (
    <>
      <header className="title"><Stencil text="RECORD" h={22} /><h1 className="sr">퀴즈 기록</h1></header>
      <div className="month">
        <button type="button" aria-label="이전 달" disabled={!hasOlder} onClick={() => setBack(back + 1)}><Icon d={I.back} /></button>
        <h2 aria-live="polite">{y}년 {m + 1}월</h2>
        <button type="button" aria-label="다음 달" disabled={back === 0} onClick={() => setBack(back - 1)}><Icon d={I.next} /></button>
      </div>
      <dl className="stats">
        <div><dt><i className="sw" />푼 날</dt><dd>{solved.length}</dd></div>
        <div><dt>맞힌 문제</dt><dd>{hits}</dd></div>
        <div><dt>지금 연속</dt><dd>{streak(data.days, now)}</dd></div>
      </dl>
      <div className="cal">
        {WEEK.map((w) => <b key={w} aria-hidden="true">{w}</b>)}
        {month.map(({ d, k }) => {
          const s = data.days[k];
          return (
            <span key={k} className={`${s === undefined ? '' : 'did'}${k === today ? ' now' : ''}`} style={d === 1 ? { gridColumnStart: lead + 1 } : undefined}>
              {s !== undefined && <i style={{ height: `${(Math.min(s, DAILY) / DAILY) * 100}%` }} />}
              <em>{d}</em>
              {s !== undefined && <small>일, {DAILY}문제 중 {s}문제 정답</small>}
            </span>
          );
        })}
      </div>
      <p className="note">오늘의 퀴즈를 풀면 그날 칸이 맞힌 만큼 채워져요.</p>
    </>
  );
}

const norm = (s: string) => s.toLowerCase().replace(/\s/g, '');
function Dict({ q, setQ, cat, setCat, open, toHard }: { q: string; setQ: (s: string) => void; cat: Pick; setCat: (c: Pick) => void; open: (n: string) => void; toHard: () => void }) {
  const list = useMemo(() => {
    const k = norm(q);
    const hit = TERMS.filter((t) => (!cat || (cat === '심화' ? t.hard : t.cat === cat)) && (!k || norm(t.name + t.short + t.ex).includes(k)));
    // 이름이 맞는 용어를 먼저
    return k ? [...hit.filter((t) => norm(t.name).includes(k)), ...hit.filter((t) => !norm(t.name).includes(k))] : hit;
  }, [q, cat]);
  return (
    <>
      <header className="title"><Stencil text="WORDS" h={22} /><h1 className="sr">용어 사전</h1></header>
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); }}>
        <Icon d={I.search} />
        <input type="search" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="궁금한 용어를 찾아보세요" aria-label="용어 검색" />
      </form>
      <div className="chips" role="group" aria-label="분야">
        {([null, ...CATS, '심화'] as Pick[]).map((c) => <button key={c ?? 'all'} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{c ?? '전체'}</button>)}
      </div>
      <p className="count" role="status">{list.length}개</p>
      {cat === '심화' && !q && <button type="button" className="cta soft gap" onClick={toHard}>심화 퀴즈 5문제 풀기</button>}
      {list.length ? <ul className="list">{list.map((t) => <Row key={t.name} t={t} open={open} />)}</ul>
        : <div className="empty"><Coin mood="flat" /><strong>찾는 용어가 아직 없어요</strong><p>다른 말로 검색하거나 분야를 '전체'로 바꿔보세요.</p></div>}
    </>
  );
}

function SavedList({ marks, wrong, only, setOnly, open, toDict, retry, toPractice }: { marks: string[]; wrong: string[]; only: boolean; setOnly: (v: boolean) => void; open: (n: string) => void; toDict: () => void; retry: () => void; toPractice: () => void }) {
  const list = termsOf(only ? wrong : marks);
  return (
    <>
      <header className="title"><Stencil text="SAVED" h={22} /><h1 className="sr">저장한 용어</h1></header>
      <div className="chips saved" role="group" aria-label="모아둔 용어">
        <button type="button" aria-pressed={!only} onClick={() => setOnly(false)}>저장한 용어 {termsOf(marks).length}</button>
        <button type="button" aria-pressed={only} onClick={() => setOnly(true)}>틀린 용어 {termsOf(wrong).length}</button>
      </div>
      {list.length ? <ul className="list">{only && <li><button type="button" className="go slim" onClick={retry}>{list.length > 5 ? '이 중 5개' : `${list.length}개`} 다시 풀기 <Icon d={I.next} /></button></li>}{list.map((t) => <Row key={t.name} t={t} open={open} />)}</ul>
        : only ? <div className="empty"><Coin /><strong>틀린 용어가 없어요</strong><p>퀴즈에서 틀리면 여기에 모이고, 다시 맞히면 빠져요.</p><button type="button" className="cta" onClick={toPractice}>연습 문제 풀기</button></div>
          : <div className="empty"><Coin mood="flat" /><strong>아직 저장한 용어가 없어요</strong><p>용어 화면에서 저장을 누르면 여기에 모여요.</p><button type="button" className="cta" onClick={toDict}>용어 사전 보기</button></div>}
    </>
  );
}

function Detail({ t, saved, toggle, open }: { t: Term; saved: boolean; toggle: () => void; open: (n: string) => void }) {
  return (
    <article className="detail">
      <div className="sheet">
        <header className={`head t-${CAT_CLASS[t.cat]}`}>
          <p>{t.cat}{t.hard && <span className="lv">심화</span>}</p>
          <h1>{t.name}</h1>
        </header>
        <p className="ink lead">{t.short}</p>
        <section className="cell"><h2>예를 들면</h2><p><Linked text={t.ex} self={t.name} open={open} /></p></section>
        <section className="cell"><h2>알아두면 좋은 점</h2><p><Linked text={t.why} self={t.name} open={open} /></p></section>
        <section className="cell"><h2>함께 보면 좋은 용어</h2><div className="rels">{t.rel.map((r) => <button key={r} type="button" onClick={() => open(r)}>{r}</button>)}</div></section>
      </div>
      <p className="note">학습용 설명이에요. 제도의 자세한 기준은 바뀔 수 있어요.</p>
      <div className="dock"><button type="button" className={`cta ${saved ? 'soft' : ''}`} aria-pressed={saved} onClick={toggle}><Icon d={I.mark} fill={saved} />{saved ? '저장했어요' : '저장하기'}</button></div>
    </article>
  );
}

// 용어를 보러 갔다가 뒤로 와도 풀던 자리가 그대로 남아 있게 해요
let session: { title: string; qs: Question[]; i: number; picked: number | null; score: number; miss: string[]; fresh?: true } | null = null;

/** 나와 친구의 점수 비교 */
function Versus({ me, rival }: { me: number; rival: number }) {
  return (
    <div className="sheet versus">
      {([['나', me, me >= rival, Coin, '#ffe14d'], ['친구', rival, rival >= me, Bill, '#7be8b0']] as const).map(([who, n, up, Face, color]) => (
        <div key={who} className={up ? 'up' : ''}><span>{who}</span><Face size={72} color={up ? color : '#eceff1'} mood={up ? 'smile' : 'flat'} /><b>{n}<small> / {DAILY}</small></b></div>
      ))}
    </div>
  );
}
const verdict = (me: number, rival: number) => (me > rival ? '친구를 이겼어요' : me < rival ? '친구가 이겼어요' : '친구와 비겼어요');

function DuelIntro({ d, mine, start, share, close }: { d: { day: Date; score: number }; mine: number | undefined; start: () => void; share: (score: number) => void; close: () => void }) {
  return (
    <div className="quiz result">
      <Stencil text="VS" h={44} />
      {mine === undefined ? (
        <>
          <h1>친구가 도전장을 보냈어요</h1>
          <p>친구는 {d.day.getMonth() + 1}월 {d.day.getDate()}일 퀴즈에서<br />{DAILY}문제 중 {d.score}문제를 맞혔어요. 같은 문제를 풀어보세요.</p>
          <Bill size={120} mood="wow" />
          <div className="dock"><button type="button" className="cta" onClick={start}>도전하기</button></div>
        </>
      ) : (
        <>
          <h1>{verdict(mine, d.score)}</h1>
          <p>이미 푼 퀴즈라서 그때 점수로 비교했어요.</p>
          <Versus me={mine} rival={d.score} />
          <div className="dock two">
            <button type="button" className="cta soft" onClick={close}>홈으로</button>
            <button type="button" className="cta" onClick={() => share(mine)}>도전장 보내기</button>
          </div>
        </>
      )}
    </div>
  );
}

function Quiz({ make, title, more, resume, done, onPick, onDone, open, again, close, rival, share }: { /** 전에 풀다 만 답 */ done?: number[]; onPick: OnPick; rival?: number; share?: (score: number) => void; make: () => Question[]; title: string; more: string; resume: boolean; close: () => void; onDone?: (score: number) => void; open: (n: string) => void; again?: () => void }) {
  const [old] = useState(() => ((resume || session?.fresh) && session?.title === title ? session : null));
  const [qs] = useState(() => old?.qs ?? make());
  const [i, setI] = useState(old?.i ?? done?.length ?? 0);
  const [picked, setPicked] = useState<number | null>(old?.picked ?? null);
  const [score, setScore] = useState(() => old?.score ?? qs.filter((x, n) => done?.[n] === x.answer).length);
  const [miss, setMiss] = useState<string[]>(() => old?.miss ?? qs.filter((x, n) => done && n < done.length && done[n] !== x.answer).map((x) => x.term.name));
  useEffect(() => { session = { title, qs, i, picked, score, miss }; }, [title, qs, i, picked, score, miss]);
  const head = useRef<HTMLHeadingElement>(null);
  const q = qs[i] as Question | undefined;
  useEffect(() => { if (i) { scrollTo(0, 0); head.current?.focus({ preventScroll: true }); } }, [i]);

  if (!q) {
    return (
      <div className="quiz result">
        {rival === undefined && <Coin size={104} mood={score > 0 ? 'smile' : 'flat'} />}
        {rival === undefined
          ? <h1 ref={head} tabIndex={-1}>{qs.length}문제 중 {score}문제를<br />맞혔어요</h1>
          : <><h1 ref={head} tabIndex={-1}>{verdict(score, rival)}</h1><Versus me={score} rival={rival} /></>}
        {miss.length ? <><p>틀린 용어는 저장 탭에 모아뒀어요.</p><div className="rels">{miss.map((m) => <button key={m} type="button" onClick={() => open(m)}>{m}</button>)}</div></> : <p>모두 맞혔어요. 정말 잘했어요!</p>}
        <div className={`dock ${share || again ? 'two' : ''}`}>
          {share ? (
            <>
              <button type="button" className="cta soft" onClick={close}>마치기</button>
              <button type="button" className="cta" onClick={() => share(score)}>도전장 보내기</button>
            </>
          ) : (
            <>
              {again && <button type="button" className="cta soft" onClick={again}>{more}</button>}
              <button type="button" className="cta" onClick={close}>마치기</button>
            </>
          )}
        </div>
      </div>
    );
  }
  const choose = (k: number) => {
    if (picked !== null) return;
    const ok = k === q.answer;
    haptic(ok ? 'success' : 'error');
    setPicked(k);
    const s = score + (ok ? 1 : 0);
    setScore(s);
    if (!ok) setMiss([...miss, q.term.name]);
    onPick(i, k, q);
    if (i === qs.length - 1) onDone?.(s);
  };
  return (
    <div className="quiz">
      <div className="bar" role="progressbar" aria-label={title} aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={i + 1}><i style={{ width: `${((i + 1) / qs.length) * 100}%` }} /></div>
      <p className="eyebrow"><span>{title}</span><span>{i + 1} / {qs.length}</span></p>
      {q.kind === 'pick' && <p className="ask">무엇을 설명한 말일까요?</p>}
      <h1 ref={head} tabIndex={-1}>{q.text}</h1>
      <div className={`opts ${q.kind}`}>
        {q.options.map((o, k) => {
          const mark = picked === null ? '' : k === q.answer ? 'right' : k === picked ? 'wrong' : 'dim';
          return <button key={o} type="button" className={mark} disabled={picked !== null} onClick={() => choose(k)}>{q.kind === 'ox' && <OX x={k === 1} />}{o}{mark === 'right' && <em>정답</em>}{mark === 'wrong' && <em>내 답</em>}</button>;
        })}
      </div>
      <div aria-live="polite">
        {picked !== null && <section className={`sheet why ${picked === q.answer ? 'good' : 'bad'}`}><h2>{picked === q.answer ? '맞았어요' : '아쉬워요'}</h2><p className="cell">{q.explain}</p></section>}
      </div>
      {picked !== null && <div className="dock"><button type="button" className="cta" onClick={() => { setPicked(null); setI(i + 1); }}>{i === qs.length - 1 ? '결과 보기' : '다음 문제'}</button></div>}
    </div>
  );
}

const EMPTY: Saved = { marks: [], days: {}, wrong: [], going: null };
export default function App() {
  const { route, pop, push, swap } = useRoute();
  const [data, setData] = useState<Saved>(EMPTY);
  const ready = useRef<'wait' | 'ok' | 'fail'>('wait');
  const [now, setNow] = useState(() => new Date());
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Pick>(null);
  const [round, setRound] = useState(0);
  const [only, setOnly] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    let live = true;
    void load().then((v) => {
      if (!live) return;
      ready.current = v ? 'ok' : 'fail';
      setLoaded(true);
      // 다시 풀 용어가 없는데 주소로 들어온 경우
      if (parse().page === 'retry' && !v?.wrong.length) swap({ page: 'saved' });
      // 불러오는 사이에 누른 것이 있으면 합쳐요
      if (v) setData((cur) => ({ marks: [...new Set([...cur.marks, ...v.marks])], days: { ...v.days, ...cur.days }, wrong: [...new Set([...cur.wrong, ...v.wrong])], going: cur.going ?? v.going }));
    });
    return () => { live = false; };
  }, [swap]);
  // 켜둔 채 날짜가 바뀌면 오늘의 용어를 바꿔요. 퀴즈를 푸는 중이면 다 풀고 나온 뒤에 바꿔요.
  const busy = route.page === 'quiz' || route.page === 'duelquiz' || route.page === 'term';
  useEffect(() => {
    const tick = () => { if (!document.hidden && !busy) setNow((p) => (dayKey(p) === dayKey(new Date()) ? p : new Date())); };
    tick();
    document.addEventListener('visibilitychange', tick);
    return () => document.removeEventListener('visibilitychange', tick);
  }, [busy]);
  useEffect(() => {
    if (data === EMPTY || ready.current === 'wait') return;
    if (ready.current === 'fail') { setToast('기록을 저장하지 못했어요. 앱을 다시 열어주세요.'); return; }
    void save(data).then((ok) => { if (!ok) setToast('기록을 저장하지 못했어요. 잠시 후 다시 시도해주세요.'); });
  }, [data]);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(''), toast.includes('모니-') ? 7000 : 2500);
    return () => clearTimeout(id);
  }, [toast]);

  const close = () => { if (hist()?.pushed) nav.back(); else swap({ page: 'home' }); };
  const open = (name: string) => push({ page: 'term', name });
  const toggle = (name: string) => {
    haptic('tickWeak');
    setData((d) => ({ ...d, marks: d.marks.includes(name) ? d.marks.filter((m) => m !== name) : [name, ...d.marks] }));
  };
  const share = (day: Date, score: number) => {
    haptic('tickWeak');
    void sendDuel(duelCode(day, score), `경제 퀴즈 ${DAILY}문제 중 ${score}문제를 맞혔어요. 같은 문제로 겨뤄볼래요?`).then((r) => {
      if (r === 'sent') track('duel_send');
      if (r === 'copied') setToast(DUEL_BY_CODE ? '도전장을 복사했어요. 친구에게 붙여넣어 주세요.' : '도전장 링크를 복사했어요.');
      if (r === 'fail') setToast(DUEL_BY_CODE ? `복사하지 못했어요. 친구에게 ${shortCode(duelCode(day, score))} 코드를 알려주세요.` : '도전장을 보내지 못했어요. 잠시 후 다시 시도해주세요.');
    });
  };
  // 오늘 문제일 때만 기록에 남겨요 (지난 날의 도전장은 연속 일수에 넣지 않아요)
  const record = (day: Date, s: number) => { const k = dayKey(day); if (k === dayKey(now)) setData((d) => (k in d.days ? d : { ...d, going: null, days: { ...d.days, [k]: s } })); };
  // 틀린 용어는 모으고, 다시 맞히면 빼요
  const learn: OnPick = (_, k, { term, answer }) => setData((d) => {
    const rest = d.wrong.filter((m) => m !== term.name);
    return { ...d, wrong: k === answer ? rest : [term.name, ...rest] };
  });
  const learnOf = (kind: QuizKind): OnPick => (i, k, x) => { if (i === 0) track('quiz_start', kind); learn(i, k, x); };
  // 오늘 문제는 고를 때마다 남겨서, 나갔다 와도 이어서 풀 수 있어요
  const pickOf = (day: Date, kind: QuizKind = 'daily'): OnPick => (i, k, x) => {
    if (i === 0) track('quiz_start', kind);
    learn(i, k, x);
    const key = dayKey(day);
    if (key !== dayKey(now)) return;
    setData((d) => {
      const picks = d.going?.day === key ? d.going.picks : [];
      return key in d.days || picks.length !== i ? d : { ...d, going: { day: key, picks: [...picks, k] } };
    });
  };
  const doneOf = (day: Date) => (data.going?.day === dayKey(day) ? data.going.picks : undefined);
  const tab = route.page === 'home' || route.page === 'dict' || route.page === 'saved' || route.page === 'record' ? route.page : null;

  const foe = duel;
  let view: ReactNode;
  // 풀던 자리를 불러온 뒤에 퀴즈를 열어요
  if (!loaded && !tab && route.page !== 'term') view = null;
  else if (route.page === 'term') view = <Detail key={route.name} t={BY_NAME.get(route.name)!} saved={data.marks.includes(route.name)} toggle={() => toggle(route.name)} open={open} />;
  else if (route.page === 'quiz') view = <Quiz make={() => daily(now)} done={doneOf(now)} onPick={pickOf(now)} title="오늘의 퀴즈" more="연습 문제 풀기" resume={pop} close={close} open={open} again={() => swap({ page: 'practice' })} onDone={(s) => { track('quiz_done', 'daily'); record(now, s); }} share={(s) => share(now, s)} />;
  else if (route.page === 'duel' && foe) view = <DuelIntro d={foe} mine={data.days[dayKey(foe.day)]} start={() => swap({ page: 'duelquiz' })} share={(s) => share(foe.day, s)} close={close} />;
  else if (route.page === 'duelquiz' && foe) view = <Quiz make={() => daily(foe.day)} done={doneOf(foe.day)} onPick={pickOf(foe.day, 'duel')} title="친구의 도전장" more="" resume={pop} close={() => swap({ page: 'home' })} open={open} again={close} rival={foe.score} onDone={(s) => { track('quiz_done', 'duel'); record(foe.day, s); }} share={(s) => share(foe.day, s)} />;
  else if (route.page === 'practice') view = <Quiz key={round} make={() => practice(BASIC)} onPick={learnOf('practice')} onDone={() => track('quiz_done', 'practice')} title="연습 문제" more="연습 문제 풀기" resume={pop} close={close} open={open} again={() => { setRound(round + 1); swap({ page: 'practice' }); }} />;
  else if (route.page === 'hard') view = <Quiz key={round} make={() => practice(HARD)} onPick={learnOf('hard')} onDone={() => track('quiz_done', 'hard')} title="심화 퀴즈" more="더 풀기" resume={pop} close={close} open={open} again={() => { setRound(round + 1); swap({ page: 'hard' }); }} />;
  else if (route.page === 'retry') view = <Quiz key={round} make={() => practice(termsOf(data.wrong))} onPick={learnOf('retry')} onDone={() => track('quiz_done', 'retry')} title="틀린 용어 다시 풀기" more="더 풀기" resume={pop} close={close} open={open} again={data.wrong.length ? () => { setRound(round + 1); swap({ page: 'retry' }); } : undefined} />;
  else if (route.page === 'dict') view = <Dict q={q} setQ={setQ} cat={cat} setCat={setCat} open={open} toHard={() => push({ page: 'hard' })} />;
  else if (route.page === 'saved') view = <SavedList marks={data.marks} wrong={data.wrong} only={only} setOnly={setOnly} retry={() => push({ page: 'retry' })} toPractice={() => push({ page: 'practice' })} open={open} toDict={() => swap({ page: 'dict' })} />;
  else if (route.page === 'record') view = <Record now={now} data={data} />;
  else view = <Home onDuel={(d) => { duel = d; push({ page: 'duel' }); }} now={now} onPick={pickOf(now)} data={data} push={push} share={share} openCat={(c) => { setQ(''); setCat(c); swap({ page: 'dict' }); }} />;

  return (
    <div className={`app p-${route.page}`}>
      {/* 토스 안에서는 토스 상단 바가 뒤로가기를 보여줘요. 둘이 같이 보이면 심사에서 반려돼서 브라우저에서만 그려요. */}
      {!tab && !inToss() && <header className="topbar"><button type="button" aria-label="이전 화면으로" onClick={close}><Icon d={I.back} /></button></header>}
      <main>{view}</main>
      {tab && (
        <nav className="tabbar" aria-label="메뉴">
          {([['home', '홈', I.home], ['dict', '사전', I.search], ['saved', '저장', I.mark], ['record', '기록', I.record]] as const).map(([p, label, d]) => (
            <button key={p} type="button" aria-current={tab === p ? 'page' : undefined} onClick={() => { if (tab !== p) { haptic('tickWeak'); swap({ page: p }); } else scrollTo({ top: 0, behavior: 'smooth' }); }}><Icon d={d} /><span>{label}</span></button>
          ))}
        </nav>
      )}
      <div className="toast" role="status" aria-live="polite" data-on={!!toast}>{toast}</div>
    </div>
  );
}
