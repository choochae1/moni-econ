// 직접 그린 그림: 스텐실 영문 제목, 동전 캐릭터. (글꼴 파일 없이 SVG 로만 그려요)
type Glyph = { w: number; d: string; fill?: true };
const G: Record<string, Glyph> = {
  A: { w: 60, d: 'M10 80V20L20 10H26M34 10H40L50 20V80M20 52H50' },
  C: { w: 56, d: 'M26 10H20L10 20V60L20 70H26M34 10H56M34 70H56' },
  D: { w: 60, d: 'M10 0V80M27 10H40L50 20V60L40 70H27' },
  E: { w: 54, d: 'M10 0V80M27 10H54M27 40H50M27 70H54' },
  I: { w: 20, d: 'M10 0V80' },
  O: { w: 60, d: 'M26 10H20L10 20V60L20 70H26M34 10H40L50 20V60L40 70H34' },
  Q: { w: 62, d: 'M26 10H20L10 20V60L20 70H26M34 10H40L50 20V46M32 48L60 84' },
  R: { w: 60, d: 'M10 0V80M27 10H41L50 19V33L41 42H27M31 50L50 88' },
  S: { w: 58, d: 'M54 10H20L10 19V31L19 40H25M33 40H39L48 49V61L38 70H4' },
  T: { w: 60, d: 'M0 10H60M30 27V80' },
  U: { w: 60, d: 'M10 0V60L20 70H26M34 70H40L50 60V0' },
  V: { w: 62, d: 'M7 -8L28 76M55 -8L34 76' },
  W: { w: 84, d: 'M10 0V60L20 70H64L74 60V0M42 14V53' },
  X: { w: 62, d: 'M5 -8L57 88M57 -8L38 27M24 53L5 88' },
  Y: { w: 60, d: 'M10 0V28L20 38H40L50 28V0M30 55V80' },
  Z: { w: 58, d: 'M0 0H58V20H0ZM36 27H58L22 53H0ZM0 60H58V80H0Z', fill: true },
};
/** 장식용 영문 제목. 뜻은 옆의 한글 제목이 전해요. */
export function Stencil({ text, h = 40 }: { text: string; h?: number }) {
  let x = 0;
  const parts = [...text].map((c, i) => {
    const g = G[c];
    if (!g) { x += 30; return null; }
    const at = x;
    x += g.w + 8;
    return (
      <svg key={i} x={at} y="0" width={g.w} height="80" viewBox={`0 0 ${g.w} 80`}>
        <path d={g.d} fill={g.fill ? 'currentColor' : 'none'} stroke={g.fill ? 'none' : 'currentColor'} strokeWidth="20" />
      </svg>
    );
  });
  return <svg className="stencil" viewBox={`0 0 ${x - 8} 80`} height={h} width={((x - 8) / 80) * h} aria-hidden="true">{parts}</svg>;
}

/** 동전 캐릭터. mood 에 따라 표정이 바뀌어요. */
export function Coin({ size = 84, color = '#ffe14d', mood = 'smile' }: { size?: number; color?: string; mood?: 'smile' | 'wow' | 'flat' }) {
  return (
    <svg className="coin" width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="55" cy="55" r="41" fill="#111" opacity=".16" />
      <g stroke="#111" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="48" cy="48" r="41" fill={color} />
        <circle cx="48" cy="48" r="33" fill="none" />
        <path d="M37 26l4 11 5-11h4l5 11 4-11M34 31h28" fill="none" />
        <path d="M38 46v6M58 46v6" fill="none" strokeWidth="3.400" />
        {mood === 'smile' && <path d="M36 58h24c0 8-5 13-12 13s-12-5-12-13z" fill="#111" />}
        {mood === 'wow' && <circle cx="48" cy="64" r="5.500" fill="#111" />}
        {mood === 'flat' && <path d="M40 65h16" fill="none" strokeWidth="3.400" />}
      </g>
    </svg>
  );
}

/** (동전 캐릭터의 이름은 모니예요) */
/** 지폐 캐릭터. 동전의 친구예요. */
export function Bill({ size = 84, color = '#7be8b0', mood = 'smile' }: { size?: number; color?: string; mood?: 'smile' | 'wow' | 'flat' }) {
  return (
    <svg className="coin" width={size * 1.3} height={size} viewBox="0 0 130 100" aria-hidden="true">
      <g transform="rotate(-7 65 50)">
        <rect x="15" y="24" width="112" height="66" rx="5" fill="#111" opacity=".16" />
        <g stroke="#111" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round">
          <rect x="13" y="22" width="108" height="62" rx="5" fill="#fff" />
          <rect x="7" y="15" width="108" height="62" rx="5" fill={color} />
          <path d="M22 21h78a9 9 0 009 9v32a9 9 0 01-9 9H22a9 9 0 01-9-9V30a9 9 0 019-9z" fill="none" />
          <circle cx="61" cy="46" r="21" fill="#fff" />
          <path d="M20 42l2.500 8 3-8 3 8 2.500-8M18.500 45.500h14M91 42l2.500 8 3-8 3 8 2.500-8M89.500 45.500h14" fill="none" />
          <path d="M54 39v5M68 39v5" fill="none" strokeWidth="3" />
          {mood === 'smile' && <path d="M52 50h18c0 6-4 10-9 10s-9-4-9-10z" fill="#111" />}
          {mood === 'wow' && <circle cx="61" cy="55" r="4" fill="#111" />}
          {mood === 'flat' && <path d="M55 55h12" fill="none" strokeWidth="3" />}
        </g>
      </g>
    </svg>
  );
}

/** 퀴즈의 O, X 캐릭터. 색과 상관없이 모양만으로 구분돼요. */
export function OX({ x }: { x?: boolean }) {
  const cross = 'M-10-46h20q6 0 6 6v24h24q6 0 6 6v20q0 6-6 6h-24v24q0 6-6 6h-20q-6 0-6-6v-24h-24q-6 0-6-6v-20q0-6 6-6h24v-24q0-6 6-6z';
  return (
    <svg className="ox-mark" viewBox="0 0 100 100" aria-hidden="true">
      {x ? <path d={cross} transform="translate(54 54) rotate(45)" fill="#111" opacity=".16" /> : <circle cx="55" cy="55" r="41" fill="#111" opacity=".16" />}
      <g stroke="#111" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round">
        {x ? <path d={cross} transform="translate(48 48) rotate(45)" fill="#ff9d86" /> : <><circle cx="48" cy="48" r="41" fill="#7ddcff" /><circle cx="48" cy="48" r="23" fill="#fff" /></>}
        <path d="M41 40v5M55 40v5" fill="none" strokeWidth="4" />
        {x ? <path d="M40 58q8-7 16 0" fill="none" strokeWidth="3.600" /> : <path d="M38 51h20c0 7-4 11-10 11s-10-4-10-11z" fill="#111" />}
      </g>
    </svg>
  );
}
