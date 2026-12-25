import type { Season } from '@/lib/season';

/** Background of the season; text is put on its left half. */
export const SKY: Record<Season, string> = {
  winter: 'bg-[linear-gradient(#0d2440,#1d4a73_70%,#3f79a6)] text-white',
  spring:
    'bg-[linear-gradient(#cfeaf6,#eaf7ee_75%)] text-[#12383a] dark:bg-[linear-gradient(#12333f,#1d5450_80%)] dark:text-white',
  summer:
    'bg-[linear-gradient(#bfe5fb,#fff3cf_85%)] text-[#17384a] dark:bg-[linear-gradient(#14284a,#3b5170_85%)] dark:text-white',
  autumn:
    'bg-[linear-gradient(#ffe3bd,#fff4e2_80%)] text-[#4a2611] dark:bg-[linear-gradient(#33202a,#6b3a2b_85%)] dark:text-white',
};

export const LAMPS = 31;
const LAMP_COLORS = ['#ffcf3f', '#ff5a4d', '#4fd1ff', '#8fe36b', '#ff8ad1'];
const STARS = [[40, 30], [150, 52], [250, 22], [330, 60], [400, 28], [470, 40], [560, 18], [610, 58], [90, 80], [300, 100]];
const SYMBOLS = [
  { symbol: '∫', x: 86, y: 118 },
  { symbol: 'π', x: 126, y: 140 },
  { symbol: 'Σ', x: 82, y: 170 },
  { symbol: '√', x: 134, y: 178 },
];

/** Lamps along three garlands of the tree, one for every day of December. */
const LAMP_POINTS = Array.from({ length: LAMPS }, (_, k) => {
  const row = k < 7 ? 0 : k < 17 ? 1 : 2;
  const [start, count] = [[0, 7], [7, 10], [17, 14]][row];
  const half = [27, 45, 64][row];
  const share = (k - start) / (count - 1);
  return {
    x: 106 - half + 2 * half * share,
    y: [92, 136, 188][row] + Math.sin(share * Math.PI) * 11 - share * 7,
  };
});

function Winter({ lamps }: { lamps: number }) {
  return (
    <>
      <g fill="#fff">
        {STARS.map(([x, y], i) => (
          <circle key={x} cx={x} cy={y} r={i % 3 === 0 ? 1.8 : 1.1} opacity={i % 2 ? 0.9 : 0.55} />
        ))}
      </g>
      <path d="M0 214C90 194 170 208 260 212S450 196 640 208V240H0Z" fill="#c9deee" opacity=".55" />
      <g transform="translate(405 22) scale(.94)">
        <path d="M99 190h14v26H99Z" fill="#7a4a2b" />
        <path d="M106 34 144 100H126L164 156H142L184 204H28L70 156H48L86 100H68Z" fill="#1f7a55" stroke="#1f7a55" strokeWidth="6" strokeLinejoin="round" />
        <path d="M106 34 144 100H126L164 156H142L184 204H106Z" fill="#145c40" opacity=".55" />
        {lamps > 0 ? (
          <>
            {LAMP_POINTS.map(({ x, y }, k) => (
              <circle
                key={k}
                cx={x}
                cy={y}
                r={k === lamps - 1 ? 5 : 3.6}
                fill={k < lamps ? LAMP_COLORS[k % LAMP_COLORS.length] : '#0f4732'}
                className={k < lamps ? `season-lamp season-lamp-${k % 3}` : undefined}
              />
            ))}
            {SYMBOLS.map(({ symbol, x, y }) => (
              <g key={symbol}>
                <circle cx={x} cy={y - 2} r="10.5" fill="#fff4cf" stroke="#e8920a" strokeWidth="1.4" />
                <text x={x} y={y + 3} textAnchor="middle" fontSize="14" fontWeight="700" fill="#a33208">
                  {symbol}
                </text>
              </g>
            ))}
            <path d="M106 8l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2Z" fill="#ffcf3f" stroke="#e8920a" strokeWidth="1.4" strokeLinejoin="round" />
          </>
        ) : (
          // After the holidays the tree stands under snow
          <path
            d="M106 31 122 60C114 56 110 62 106 57 101 62 97 56 90 60ZM86 100 78 112C86 107 91 114 98 109 105 115 112 108 119 113 126 107 131 112 134 100ZM70 156 60 169C70 164 78 172 87 166 97 172 107 165 116 171 126 165 136 171 152 169L142 156Z"
            fill="#fff"
            opacity=".95"
          />
        )}
      </g>
      <path d="M0 220C120 202 220 222 340 218S540 204 640 216V240H0Z" fill="#fff" />
    </>
  );
}

const Mountains = ({ back, front }: { back: string; front: string }) => (
  <>
    <path d="M250 190 330 112 372 146 442 78 512 150 556 118 640 176V240H250Z" fill={back} />
    <path d="M442 78 420 100 434 98 442 106 452 97 466 102ZM330 112 316 126 328 124 336 130 346 125Z" fill="#fff" opacity=".85" />
    <path d="M200 206 320 158 400 186 500 150 640 200V240H200Z" fill={front} />
  </>
);

/** Round crown of a tree made of circles. */
const Crown = ({ at, color }: { at: Array<[x: number, y: number, r: number]>; color: string }) => (
  <g fill={color}>
    {at.map(([cx, cy, r]) => (
      <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
    ))}
  </g>
);

const Tulip = ({ x, y, color }: { x: number; y: number; color: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M0 0V-13M0-2C-5-4-7-8-7-10M0-3C5-5 6-8 7-11" stroke="#3f8f4d" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M-5-19C-5-13-3-11 0-11S5-13 5-19L2.500-16 0-21-2.500-16Z" fill={color} />
  </g>
);

function Spring() {
  const blossom = [[494, 62], [520, 48], [546, 66], [478, 88], [508, 86], [536, 92], [562, 88], [520, 70], [492, 104], [552, 106]];
  return (
    <>
      <circle cx="400" cy="52" r="20" fill="#ffd45a" />
      <g fill="#fff" opacity=".8">
        <path d="M430 40c4-10 18-10 21-2 9-3 15 9 6 12h-29c-8-1-7-10 2-10ZM300 66c3-8 14-8 17-2 7-2 12 7 5 10h-23c-7-1-6-8 1-8Z" />
      </g>
      <Mountains back="#8fbcc4" front="#8ccb86" />
      <path d="M516 208C520 180 512 160 520 130M519 160C508 148 500 140 496 128M520 152C532 142 540 134 544 122" stroke="#7a5238" strokeWidth="7" fill="none" strokeLinecap="round" />
      <Crown color="#ffb9cd" at={[[498, 84, 28], [522, 66, 32], [548, 86, 28], [522, 98, 30], [482, 104, 17], [564, 106, 17]]} />
      <g fill="#fff0f4">
        {blossom.map(([x, y]) => (
          <g key={x + y * 1000} transform={`translate(${x} ${y})`}>
            <circle r="3.4" cx="-3" />
            <circle r="3.4" cx="3" />
            <circle r="3.4" cy="-4" />
            <circle r="1.7" cy="-1" fill="#f58fae" />
          </g>
        ))}
      </g>
      <path d="M0 214C110 196 220 214 340 206S560 196 640 206V240H0Z" fill="#6dbb67" />
      {/* Sumalak in a cauldron over the fire */}
      <g transform="translate(424 206)">
        <path d="M-30 4-20-14H20L30 4" fill="none" stroke="#6b4a36" strokeWidth="5" strokeLinecap="round" />
        <path d="M-9 5C-13-3-5-6-6-13 1-9 1-6 3-10 9-4 11 0 8 5Z" fill="#ff9a2e" />
        <path d="M-28-28H28C27-10 14-6 0-6S-27-10-28-28Z" fill="#3b4450" />
        <ellipse cy="-28" rx="29" ry="6.500" fill="#55606e" />
        <ellipse cy="-28" rx="23" ry="4.200" fill="#a65f2b" />
        <path d="M-9-38c-5-6 4-9 0-16M6-38c-5-6 4-9 0-16" stroke="#fff" strokeWidth="2.600" fill="none" strokeLinecap="round" opacity=".85" className="season-steam" />
      </g>
      <Tulip x={340} y={222} color="#e8363c" />
      <Tulip x={360} y={229} color="#ffb21a" />
      <Tulip x={378} y={222} color="#e8363c" />
      <Tulip x={478} y={230} color="#e8363c" />
      <Tulip x={496} y={224} color="#ff7fa8" />
    </>
  );
}

function Summer() {
  return (
    <>
      <g transform="translate(400 58)">
        <g className="season-sun" stroke="#ffc22e" strokeWidth="4.500" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, k) => (
            <path key={k} d="M0-32V-41" transform={`rotate(${k * 30})`} />
          ))}
        </g>
        <circle r="24" fill="#ffcf3f" />
      </g>
      <Mountains back="#8fb6d4" front="#d9c46a" />
      <g fill="#3f8f5a">
        <path d="M556 210C540 176 546 104 556 78 566 104 572 176 556 210ZM584 210C570 184 574 128 584 106 594 128 598 184 584 210ZM530 210C518 188 522 140 530 120 538 140 542 188 530 210Z" />
      </g>
      <path d="M0 212C120 198 240 214 350 206S560 198 640 206V240H0Z" fill="#e2b840" />
      <g stroke="#b88a1e" strokeWidth="1.600" strokeLinecap="round">
        {Array.from({ length: 24 }, (_, k) => (
          <path key={k} d={`M${330 + k * 13} ${232 - (k % 3) * 4}v-13m0 0l-3-4m3 4l3-4m-3 8l-3-4m3 4l3-4`} />
        ))}
      </g>
      {/* A melon and a slice of watermelon in the shade */}
      <ellipse cx="410" cy="212" rx="22" ry="14" fill="#f4c542" stroke="#c98a1b" strokeWidth="1.600" />
      <path d="M394 206c10-6 22-6 32 0M390 213c12-3 28-3 40 0M395 220c9 3 21 3 30 0" stroke="#fff1b8" strokeWidth="1.600" fill="none" strokeLinecap="round" />
      <path d="M436 224a30 30 0 0 1 56 0Z" fill="#2f8f4e" />
      <path d="M440 224a26 26 0 0 1 48 0Z" fill="#eafbe2" />
      <path d="M443 224a23 23 0 0 1 42 0Z" fill="#f0444f" />
      <path d="M456 217v3M464 213v3M472 217v3" stroke="#3a1414" strokeWidth="2.400" strokeLinecap="round" />
    </>
  );
}

function Autumn() {
  return (
    <>
      <circle cx="396" cy="62" r="22" fill="#ffb648" opacity=".9" />
      <Mountains back="#c79a86" front="#d8a04c" />
      <path d="M528 212C532 182 524 162 531 132M530 166C518 154 510 146 507 134M531 158C544 148 552 140 555 128" stroke="#6b4632" strokeWidth="7" fill="none" strokeLinecap="round" />
      <Crown color="#e0701c" at={[[506, 92, 27], [532, 72, 32], [560, 92, 27], [532, 104, 29]]} />
      <Crown color="#f2a52a" at={[[520, 82, 18], [548, 104, 17], [500, 108, 13], [544, 66, 13]]} />
      <path d="M0 214C120 200 230 216 340 208S560 200 640 208V240H0Z" fill="#c9822c" />
      <g fill="#f2b01e" stroke="#a8560c" strokeWidth=".8">
        {[[350, 224, 20], [376, 232, -30], [506, 222, 40], [560, 228, 10], [486, 232, -15], [330, 233, 60], [588, 220, -40]].map(([x, y, r]) => (
          <path key={x} d="M0 0C5-4 11-4 15 0 11 4 5 4 0 0Z" transform={`translate(${x} ${y}) rotate(${r})`} />
        ))}
      </g>
      {/* School books, an apple and the first bell */}
      <g transform="translate(400 214)">
        <path d="M-34-2h66v10h-66Z" fill="#2c6e91" />
        <path d="M-30 0h60v6h-60Z" fill="#fff8e6" />
        <path d="M-34-2h10v10h-10Z" fill="#2c6e91" />
        <path d="M-28-13h58v11h-58Z" fill="#e8480c" />
        <path d="M-14-10.500h40v6h-40Z" fill="#fff8e6" />
        <path d="M-1-14C-9-14-10-28-1-27 0-28 2-28 3-27 12-28 11-14 3-14 2-13 0-13-1-14Z" fill="#e03a3a" />
        <path d="M1-27C1-31 3-33 6-33 6-30 4-28 1-27Z" fill="#4d9440" />
      </g>
      <g transform="translate(456 196)">
        <path d="M0-20C10-20 11-6 15 2H-15C-11-6-10-20 0-20Z" fill="#ffcf3f" stroke="#c98a1b" strokeWidth="1.500" />
        <circle cy="5" r="3.600" fill="#c98a1b" />
        <path d="M0-20C-8-30-14-20-2-20 12-20 8-30 0-20Z" fill="#e8363c" />
      </g>
    </>
  );
}

/** Landscape of the season. `lamps` is the number of lit lamps on the New Year tree. */
export function SeasonScene({
  season,
  lamps = 0,
  className = '',
}: {
  season: Season;
  lamps?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 640 240" preserveAspectRatio="xMaxYMax slice" className={className} aria-hidden>
      {season === 'winter' && <Winter lamps={lamps} />}
      {season === 'spring' && <Spring />}
      {season === 'summer' && <Summer />}
      {season === 'autumn' && <Autumn />}
    </svg>
  );
}
