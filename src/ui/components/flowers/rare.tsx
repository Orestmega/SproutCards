/**
 * The rare flowers (for days in a row and weekly tasks) and the golden one. A head is drawn round its own centre (0, 0) and set on its
 * stem; `u` keeps the ids of the gradients unique on the page. The tools are in kit.tsx.
 */
import {
  Along,
  blossom,
  BLUE_GREEN,
  DEEP_GREEN,
  dots,
  Leaf,
  ovals,
  petal,
  polar,
  rays,
  Ring,
  Round,
  Sparkle,
  spiral,
  Stem,
} from './kit';
import type { FlowerArt, Part } from './types';
import type { Greens, Point } from './kit';

// ---------- sunflower ----------

const SunflowerHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9.2]}
      colors={[
        [0, '#ee8f00'],
        [0.55, '#ffc31a'],
        [1, '#ffe564'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9.2]}
      colors={[
        [0, '#d67a00'],
        [0.6, '#f7ab0c'],
        [1, '#ffcf3d'],
      ]}
    />
    <Round
      id={`${u}c`}
      r={4.7}
      light={0.25}
      colors={[
        [0, '#6d431a'],
        [0.5, '#54300f'],
        [0.8, '#7d4c1c'],
        [1, '#5a3510'],
      ]}
    />
    <Ring
      count={17}
      d={petal(9.3, 1.75, { belly: 0.6, tip: 0.12, base: 0.7 })}
      fills={[`url(#${u}b)`, `url(#${u}b)`, '#e59a08']}
      stroke="#b96a00"
      width={0.28}
      turn={10}
      uneven={0.7}
    />
    <Ring
      count={17}
      d={petal(8.4, 1.8, { belly: 0.6, tip: 0.12, base: 0.7 })}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#c97a00"
      width={0.28}
      uneven={0.7}
    />
    <circle r="4.9" cy="0.4" fill="#5a3300" opacity="0.28" />
    <circle r="4.55" fill={`url(#${u}c)`} stroke="#40240a" strokeWidth="0.35" />
    <path d={dots(spiral(64, 4.2).map(([x, y]) => [x, y, 0.24]))} fill="#2c1705" opacity="0.8" />
    <path
      d={dots(
        spiral(64, 4.2)
          .slice(26)
          .map(([x, y]) => [x - 0.12, y - 0.14, 0.13]),
      )}
      fill="#f0b354"
      opacity="0.9"
    />
    <ellipse
      cx="-1.4"
      cy="-1.7"
      rx="1.9"
      ry="1.2"
      fill="#fff"
      opacity="0.1"
      transform="rotate(-35)"
    />
  </>
);

const sunflower: FlowerArt = {
  lower: () => <Stem d="M16 28.2C15.7 25.4 15.8 22.8 16 20" width={2} />,
  left: () => <Leaf from={[15.4, 25.6]} to={[4.6, 19.8]} width={3.3} bend={0.8} veins={4} />,
  right: () => (
    <Leaf from={[16.6, 24.4]} to={[27.4, 18.8]} width={3.2} bend={-0.8} veins={4} shade />
  ),
  upper: () => <Stem d="M16 20.4C16.2 17 16.1 14 16 11" width={2} />,
  heads: [{ at: [16, 9.6], neck: [16, 14.4], turn: 4, draw: SunflowerHead }],
  petal: '#ffcb2a',
};

// ---------- rose ----------

const RoseHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -8.2]}
      colors={[
        [0, '#8f0d26'],
        [0.45, '#cf1f3f'],
        [1, '#ff6d80'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -8.2]}
      colors={[
        [0, '#7a0a1f'],
        [0.55, '#b01532'],
        [1, '#e23a56'],
      ]}
    />
    <Round
      id={`${u}c`}
      r={4.2}
      light={0.3}
      colors={[
        [0, '#ff7f90'],
        [0.5, '#d92746'],
        [1, '#97102b'],
      ]}
    />
    {/* sepals under the flower */}
    <path
      d="M-2 6.6Q-5.6 8.4 -6.6 6.4Q-3.6 6.8 -2 4.8ZM2 6.6Q5.6 8.4 6.6 6.4Q3.6 6.8 2 4.8Z"
      fill="#3f8f3d"
      stroke="#184b20"
      strokeWidth="0.3"
      strokeLinejoin="round"
    />
    <Ring
      count={5}
      d={petal(8.2, 5, { belly: 0.6, tip: 0.72, base: 0.7 })}
      fills={[`url(#${u}a)`, `url(#${u}b)`, `url(#${u}b)`]}
      stroke="#7d0c22"
      turn={36}
      uneven={0.5}
    />
    <Ring
      count={5}
      d={petal(6.6, 4.2, { belly: 0.6, tip: 0.72, base: 0.7 })}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#860e25"
      turn={0}
      uneven={0.5}
    />
    {/* the heart: petals wound into each other */}
    <circle r="4" fill={`url(#${u}c)`} stroke="#860e25" strokeWidth="0.32" />
    <path
      d="M-3.7 0.6C-3.2 3.4 2.4 4.2 3.7 0.6C2.6 2.4 -1.6 2.6 -3.7 0.6ZM-2.6 -2.6C-0.6 -4.2 3.2 -3 3.2 0C2.6 -1.8 -0.4 -3 -2.6 -2.6Z"
      fill="#ff8b9b"
      opacity="0.8"
    />
    <path
      d="M2.6 -0.4C2.5 -2.3 -0.4 -3 -1.9 -1.5C-3 -0.3 -2.4 1.7 -0.6 2C0.9 2.2 1.9 1.2 1.6 0.1C1.3 -0.9 -0.2 -1.2 -0.7 -0.3C-1 0.4 -0.2 1 0.3 0.6"
      fill="none"
      stroke="#780a20"
      strokeWidth="0.55"
      strokeLinecap="round"
    />
    <path
      d="M-6.6 -2.6C-5.8 -5 -4 -6.6 -2 -7.1M-4.9 -0.6C-4.7 -2.6 -3.4 -4.4 -1.8 -5.1"
      fill="none"
      stroke="#ffc2ca"
      strokeWidth="0.5"
      strokeLinecap="round"
      opacity="0.75"
    />
  </>
);

/** A leaf of a rose: three small leaflets on one stalk. */
function RoseLeaf({ x, y, side }: { x: number; y: number; side: 1 | -1 }) {
  const p = (dx: number, dy: number): Point => [x + dx * side, y + dy];
  return (
    <>
      <Stem d={`M${x} ${y}L${x + 5.4 * side} ${y - 2.6}`} width={0.55} greens={DEEP_GREEN} />
      <Leaf
        from={p(3, -1.3)}
        to={p(4, 2.6)}
        width={1.5}
        bend={-0.3 * side}
        veins={2}
        greens={DEEP_GREEN}
        shade
      />
      <Leaf
        from={p(3.2, -1.6)}
        to={p(3.6, -5.6)}
        width={1.5}
        bend={0.3 * side}
        veins={2}
        greens={DEEP_GREEN}
        shade={side > 0}
      />
      <Leaf
        from={p(5, -2.4)}
        to={p(10.6, -4.2)}
        width={1.9}
        bend={0.4 * side}
        veins={3}
        greens={DEEP_GREEN}
        shade={side > 0}
      />
    </>
  );
}

const rose: FlowerArt = {
  lower: () => (
    <>
      <path
        d="M16.4 25.8L18 25.1L16.6 24.7ZM15.6 23L14 22.2L15.5 21.8Z"
        fill="#7fb35a"
        stroke="#184b20"
        strokeWidth="0.25"
      />
      <Stem d="M16 28C16.3 25.4 16.3 22.8 16 20" width={1.4} greens={DEEP_GREEN} />
    </>
  ),
  left: () => <RoseLeaf x={15.8} y={25.4} side={-1} />,
  right: () => <RoseLeaf x={16.2} y={23.8} side={1} />,
  upper: () => <Stem d="M16 20.4C15.8 18 15.9 16 16 13" width={1.4} greens={DEEP_GREEN} />,
  heads: [{ at: [16, 9.4], neck: [16, 15.4], turn: -4, draw: RoseHead }],
  petal: '#dd2a48',
};

// ---------- orchid ----------

const OrchidHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -8.2]}
      colors={[
        [0, '#d765ad'],
        [0.4, '#f7b3dc'],
        [1, '#fff0f9'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -8.2]}
      colors={[
        [0, '#c0489a'],
        [0.35, '#ef93cb'],
        [1, '#ffdcf0'],
      ]}
    />
    <g stroke="#a83a86" strokeWidth="0.3" strokeLinejoin="round">
      {/* three narrow petals behind */}
      <path d={petal(7.8, 2.6, { belly: 0.55, tip: 0.6 })} fill={`url(#${u}a)`} />
      <path
        d={petal(7.4, 2.5, { belly: 0.55, tip: 0.6 })}
        fill={`url(#${u}b)`}
        transform="rotate(140)"
      />
      <path
        d={petal(7.4, 2.5, { belly: 0.55, tip: 0.6 })}
        fill={`url(#${u}b)`}
        transform="rotate(-140)"
      />
      {/* two broad wings in front */}
      <path
        d={petal(8.2, 4.8, { belly: 0.6, tip: 0.95, base: 0.25 })}
        fill={`url(#${u}b)`}
        transform="rotate(80)"
      />
      <path
        d={petal(8.2, 4.8, { belly: 0.6, tip: 0.95, base: 0.25 })}
        fill={`url(#${u}a)`}
        transform="rotate(-80)"
      />
    </g>
    <path
      d="M-1.4 -0.4C-3.4 -1.4 -5.2 -2.2 -7 -2.2M-1.4 0C-3.4 -0.2 -5.4 -0.2 -7.4 0.2M-1.4 0.4C-3 1 -4.8 1.6 -6.4 2.2M1.4 -0.4C3.4 -1.4 5.2 -2.2 7 -2.2M1.4 0C3.4 -0.2 5.4 -0.2 7.4 0.2M1.4 0.4C3 1 4.8 1.6 6.4 2.2M0 -1.6V-6.6"
      fill="none"
      stroke="#d1539f"
      strokeWidth="0.24"
      strokeLinecap="round"
      opacity="0.7"
    />
    {/* the lip */}
    <path
      d="M0 -0.6C-1.8 -0.2 -3.4 1.4 -3.1 3.1C-2 2.7 -1.6 2.6 -1.3 3.2C-1.5 4.8 -0.9 6.2 0 6.9C0.9 6.2 1.5 4.8 1.3 3.2C1.6 2.6 2 2.7 3.1 3.1C3.4 1.4 1.8 -0.2 0 -0.6Z"
      fill="#c21d86"
      stroke="#7c0f55"
      strokeWidth="0.3"
      strokeLinejoin="round"
    />
    <path
      d="M-0.9 3.4C-0.9 4.6 -0.6 5.4 0 6"
      fill="none"
      stroke="#ff9ad4"
      strokeWidth="0.4"
      strokeLinecap="round"
    />
    <ellipse cy="1.3" rx="1.05" ry="0.8" fill="#ffd23f" stroke="#a8590c" strokeWidth="0.22" />
    <path
      d={dots([
        [-0.4, 1.3, 0.16],
        [0.4, 1.4, 0.16],
        [0, 1.7, 0.14],
      ])}
      fill="#b3261e"
    />
    <ellipse cy="-0.7" rx="1" ry="0.95" fill="#fff" stroke="#c0489a" strokeWidth="0.24" />
  </>
);

const orchid: FlowerArt = {
  lower: () => <Stem d="M16.6 28C17 25.4 16.8 22.6 16 20" width={1.05} greens={DEEP_GREEN} />,
  left: () => (
    <Leaf from={[16.4, 28]} to={[3.6, 24.2]} width={2.5} bend={2.8} veins={0} greens={DEEP_GREEN} />
  ),
  right: () => (
    <Leaf
      from={[16.8, 28]}
      to={[28.6, 23.6]}
      width={2.4}
      bend={-2.8}
      veins={0}
      greens={DEEP_GREEN}
      shade
    />
  ),
  leafBase: [16.6, 28],
  upper: () => (
    <>
      <Stem d="M16 20.4C15 16.6 16.4 12.6 19.6 9.6" width={0.6} greens={DEEP_GREEN} />
      <Stem
        d="M16 20.4C13.6 14.6 12.4 8.4 9 5C6.8 2.9 4.2 3.4 3 5.8"
        width={0.95}
        greens={DEEP_GREEN}
      />
      {/* buds at the end of the bow */}
      <path
        d={dots([
          [2.9, 7, 1.15],
          [5.4, 4.2, 0.95],
        ])}
        fill="#f39fd0"
        stroke="#a83a86"
        strokeWidth="0.3"
      />
      <path
        d={dots([
          [2.6, 6.7, 0.35],
          [5.1, 3.9, 0.3],
        ])}
        fill="#fff"
        opacity="0.8"
      />
    </>
  ),
  heads: [
    { at: [8.6, 11.4], scale: 0.74, turn: -8, neck: [11, 8], side: -1, draw: OrchidHead },
    { at: [20, 9.2], scale: 1.02, turn: 6, neck: [18.6, 11], side: 1, draw: OrchidHead },
  ],
  petal: '#f4a6d6',
};

// ---------- lily ----------

const LilyHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9.6]}
      colors={[
        [0, '#dff0b4'],
        [0.2, '#ff8fb6'],
        [0.65, '#ffc6d9'],
        [1, '#fff6fa'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9.6]}
      colors={[
        [0, '#c3dc92'],
        [0.25, '#ea6f9d'],
        [0.7, '#f9a9c5'],
        [1, '#ffdfea'],
      ]}
    />
    <Ring
      count={3}
      d={petal(9.5, 2.5, { belly: 0.5, tip: 0.1, base: 0.6 })}
      fills={[`url(#${u}b)`, `url(#${u}b)`, `url(#${u}b)`]}
      stroke="#b8436f"
      turn={60}
      uneven={0.6}
    />
    <Ring
      count={3}
      d={petal(9.5, 3.4, { belly: 0.5, tip: 0.12, base: 0.6 })}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}a)`]}
      stroke="#c04c78"
      uneven={0.6}
    />
    <path
      d={rays(6, 1.4, 8)}
      stroke="#d93f74"
      strokeWidth="0.5"
      strokeLinecap="round"
      opacity="0.5"
    />
    {/* freckles */}
    <path
      d={dots(
        [0, 60, 120, 180, 240, 300].flatMap((a) =>
          [
            [-14, 3.2],
            [13, 3.6],
            [-9, 4.6],
            [9, 5],
          ].map(([turn = 0, r = 0]) => [...polar(a + turn, r), 0.2] as const),
        ),
      )}
      fill="#a5164b"
      opacity="0.75"
    />
    <circle r="1.1" fill="#cfe59a" />
    {/* the long stamens with rusty anthers, and the pistil */}
    <path
      d="M0 0Q-2.6 -1.4 -4 -4.4M0 0Q-1.2 -2.6 -1.4 -5.6M0 0Q1.4 -2.4 2 -5.4M0 0Q3 -1 4.6 -3.4M0 0Q-3 0.4 -5 -0.8"
      fill="none"
      stroke="#e6f3b8"
      strokeWidth="0.42"
      strokeLinecap="round"
    />
    <path
      d={ovals([
        [-4.1, -4.7, 1.05, 0.48, 22],
        [-1.4, -5.9, 1.05, 0.48, -6],
        [2.1, -5.7, 1.05, 0.48, 12],
        [4.9, -3.6, 1.05, 0.48, 46],
        [-5.3, -0.9, 1.05, 0.48, 66],
      ])}
      fill="#b4531a"
      stroke="#6e2d0a"
      strokeWidth="0.22"
    />
    <path
      d="M0 0Q1.6 1.8 3.2 2"
      fill="none"
      stroke="#a9cc6f"
      strokeWidth="0.55"
      strokeLinecap="round"
    />
    <circle cx="3.4" cy="2" r="0.55" fill="#7fae4a" />
  </>
);

const lily: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.2 22.8 16 20" width={1.4} />,
  left: () => (
    <>
      <Leaf from={[15.8, 27.4]} to={[4.8, 23.4]} width={1.45} bend={1} veins={0} />
      <Leaf from={[15.8, 24.4]} to={[5.6, 17.8]} width={1.4} bend={1.2} veins={0} />
    </>
  ),
  right: () => (
    <>
      <Leaf from={[16.2, 26.6]} to={[27.4, 22.6]} width={1.45} bend={-1} veins={0} shade />
      <Leaf from={[16.2, 23.4]} to={[26.4, 17.4]} width={1.4} bend={-1.2} veins={0} shade />
    </>
  ),
  upper: () => (
    <>
      {/* a long bud */}
      <Stem d="M16 20C19.6 19.6 23.4 17.6 25 13.6" width={0.75} />
      <path
        d="M25.4 14C23.2 11.8 23.8 7.4 26.6 4.6C28.6 8 28.2 12.2 25.4 14Z"
        fill="#ffc6d9"
        stroke="#b8436f"
        strokeWidth="0.3"
        strokeLinejoin="round"
      />
      <path
        d="M25.6 13C25.2 10.4 25.6 8 26.4 6"
        fill="none"
        stroke="#7cab4a"
        strokeWidth="0.6"
        strokeLinecap="round"
      />
      <Stem d="M16 20.4C15.7 17.6 15.6 15 15.6 12" width={1.4} />
    </>
  ),
  heads: [{ at: [14.6, 9.8], scale: 0.98, neck: [15.6, 14], turn: -8, draw: LilyHead }],
  petal: '#ffc0d6',
};

// ---------- lotus ----------

/** The petals of the lotus, row by row from the back: how many, how far they open, how long. */
const LOTUS_ROWS: readonly {
  angles: readonly number[];
  length: number;
  width: number;
  fill: string;
}[] = [
  { angles: [-88, 88], length: 10.4, width: 2.3, fill: 'b' },
  { angles: [-60, 60, -30, 30, 0], length: 12.8, width: 2.7, fill: 'b' },
  { angles: [-72, 72, -44, 44, -15, 15], length: 11.2, width: 2.7, fill: 'a' },
];

const LotusHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -11.6]}
      colors={[
        [0, '#fff4dc'],
        [0.35, '#ffe0ea'],
        [0.75, '#ff9dc0'],
        [1, '#ea4a86'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -12.8]}
      colors={[
        [0, '#ffe3d2'],
        [0.4, '#ffb3cd'],
        [0.8, '#ef6a9c'],
        [1, '#cf2f6e'],
      ]}
    />
    <g stroke="#b12a62" strokeWidth="0.3" strokeLinejoin="round">
      {LOTUS_ROWS.map((row, r) =>
        row.angles.map((angle) => (
          <path
            key={`${r}${angle}`}
            d={petal(row.length, row.width, { belly: 0.56, tip: 0.12, base: 0.5 })}
            fill={`url(#${u}${row.fill})`}
            transform={`rotate(${angle})`}
          />
        )),
      )}
    </g>
    {/* the golden heart between the rows */}
    <path
      d={rays(17, 1.6, 3.9, -80, 0.15)}
      stroke="#f0a81e"
      strokeWidth="0.4"
      strokeLinecap="round"
      transform="translate(0 -1.4) scale(1 0.7)"
    />
    <ellipse cy="-2" rx="2.3" ry="1.3" fill="#ffd84a" stroke="#b97a10" strokeWidth="0.28" />
    <path
      d={dots([
        [-1.1, -2, 0.24],
        [0, -2.3, 0.24],
        [1.1, -2, 0.24],
        [-0.5, -1.6, 0.22],
        [0.6, -1.6, 0.22],
      ])}
      fill="#a8650c"
    />
    <g stroke="#b12a62" strokeWidth="0.3" strokeLinejoin="round">
      {[-58, 58, -26, 26, 0].map((angle) => (
        <path
          key={angle}
          d={petal(angle === 0 ? 5.6 : 7.2, 2.7, { belly: 0.56, tip: 0.2, base: 0.6 })}
          fill={`url(#${u}a)`}
          transform={`translate(0 0.6) rotate(${angle})`}
        />
      ))}
    </g>
  </>
);

/** A round floating leaf with a notch, its middle at (0, 0). */
function LilyPad({
  x,
  y,
  size,
  shade = false,
}: {
  x: number;
  y: number;
  size: number;
  shade?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path
        d="M0 0L4.4 -1.1C3.4 -2.4 1.4 -2.4 -0.4 -2.3C-3.2 -2.1 -5 -1 -4.9 0.2C-4.8 1.6 -2.4 2.3 0.4 2.2C3.2 2.1 5 1.1 4.8 0Z"
        fill={shade ? '#3b8a4a' : '#57ab5c'}
        stroke="#1f5c33"
        strokeWidth="0.32"
        strokeLinejoin="round"
      />
      <path
        d="M0 0L-3.8 -0.8M0 0L-3 1.2M0 0L-0.6 1.7M0 0L2 1.6M0 0L3.6 0.7M0 0L-1.6 -1.7M0 0L1 -1.8"
        stroke="#9ddb95"
        strokeWidth="0.26"
        strokeLinecap="round"
        opacity="0.8"
      />
    </g>
  );
}

const lotus: FlowerArt = {
  ground: 'water',
  lower: () => <Stem d="M16 28.4C15.8 25.4 15.8 22.8 16 20" width={1.2} greens={BLUE_GREEN} />,
  left: () => (
    <>
      <Stem d="M15.4 28.4C12 27.4 9.4 26 8 23.4" width={0.6} greens={BLUE_GREEN} />
      <LilyPad x={7.6} y={22.6} size={1} />
    </>
  ),
  right: () => <LilyPad x={24.6} y={28.4} size={0.86} shade />,
  leafBase: [16, 28],
  upper: () => <Stem d="M16 20.4V17" width={1.2} greens={BLUE_GREEN} />,
  heads: [{ at: [16, 16.4], scale: 1.08, neck: [16, 18.4], draw: LotusHead }],
  petal: '#ff8fb8',
};

// ---------- cherry blossom ----------

const BARK: Greens = { dark: '#5c3b2a', middle: '#855a41', light: '#c29a7c', line: '#472b1d' };

/** The blossoms of the little tree: x, y, size. */
const BLOSSOMS: readonly [x: number, y: number, size: number][] = [
  [-9.4, 1.6, 2.7],
  [9.4, 1, 2.7],
  [-7.6, -3.6, 3],
  [7.8, -3.8, 3],
  [-3.2, -7, 2.9],
  [3.6, -7, 2.9],
  [-4.6, 2.4, 3],
  [5.2, 2.2, 3],
  [0.2, -3.4, 3.3],
  [-3.6, -1.8, 3],
  [4, -1.4, 3],
  [0.4, 1.6, 2.9],
];

const sakura: FlowerArt = {
  lower: () => <Stem d="M15.4 28.2C17 25.6 15.2 22.8 16 20" width={2.1} greens={BARK} />,
  left: () => (
    <>
      <Stem d="M15.6 23C12.6 22.6 10 21.2 8.4 19" width={0.75} greens={BARK} />
      <path
        d={blossom(5, 2.6, { width: 0.3, notch: 0.5 })}
        fill="#ffd0e0"
        stroke="#d0638c"
        strokeWidth="0.26"
        strokeLinejoin="round"
        transform="translate(7.6 18.6) rotate(20)"
      />
      <circle cx="7.6" cy="18.6" r="0.6" fill="#d9436f" />
    </>
  ),
  right: () => null,
  leafBase: [15.6, 23],
  upper: () => (
    <Stem
      d="M16 20.4C15.6 17.6 13 15.6 8.6 14M16.2 19C17.8 16 20.6 14.4 24 13.6M16 20.4C16.4 16 15.6 11 16.4 7"
      width={1.15}
      greens={BARK}
    />
  ),
  heads: [
    {
      at: [16, 10.6],
      neck: [16, 18],
      bow: 16,
      draw: (u) => (
        <>
          <Round
            id={`${u}a`}
            r={3.2}
            colors={[
              [0, '#f26a95'],
              [0.3, '#ffb6cd'],
              [1, '#fff1f6'],
            ]}
          />
          <Round
            id={`${u}b`}
            r={3.2}
            colors={[
              [0, '#dd4f7f'],
              [0.35, '#fb9cbb'],
              [1, '#ffd9e5'],
            ]}
          />
          {/* clouds of blossom behind the ones that are drawn one by one */}
          <path
            d={dots([
              [-7.4, 0.4, 4.4],
              [7.6, 0, 4.4],
              [-5, -4.6, 4.6],
              [5.2, -4.8, 4.6],
              [0, -5.8, 4.6],
              [0, 0.4, 4.8],
            ])}
            fill="#f9a9c4"
            stroke="#cf6a90"
            strokeWidth="0.3"
          />
          <path
            d={dots([
              [-8, -0.8, 2.8],
              [-5.4, -6, 2.8],
              [0.4, -7.4, 2.8],
              [6, -6, 2.6],
            ])}
            fill="#ffcbdb"
          />
          {BLOSSOMS.map(([x, y, size], i) => (
            <path
              key={`${x} ${y}`}
              d={blossom(5, size, { width: 0.35, notch: 0.55 })}
              fill={`url(#${u}${i < 8 && x > 0 ? 'b' : 'a'})`}
              stroke="#cf5f88"
              strokeWidth="0.26"
              strokeLinejoin="round"
              transform={`translate(${x} ${y}) rotate(${x * 13 + y * 21})`}
            />
          ))}
          <path
            d={BLOSSOMS.map(([x, y, size]) => {
              const at = [18, 90, 162, 234, 306].map((a) => {
                const [dx, dy] = polar(a + x * 13 + y * 21, size * 0.42);
                return `M${x} ${y}l${dx.toFixed(2)} ${dy.toFixed(2)}`;
              });
              return at.join('');
            }).join('')}
            stroke="#c23c67"
            strokeWidth="0.26"
            strokeLinecap="round"
          />
          <path
            d={dots(BLOSSOMS.map(([x, y]) => [x, y, 0.45]))}
            fill="#ffe27a"
            stroke="#c23c67"
            strokeWidth="0.2"
          />
        </>
      ),
    },
  ],
  petal: '#ffc9da',
};

// ---------- the golden flower ----------

const GOLDEN_GREENS: Greens = {
  dark: '#5b8f1f',
  middle: '#8fbb35',
  light: '#f0ea8c',
  line: '#7a6a0a',
};

const golden: FlowerArt = {
  halo: { color: 'gold', at: [16, 9.6], r: 13.5 },
  lower: () => <Stem d="M16 28C16.3 25.4 16.3 22.8 16 20" width={1.4} greens={GOLDEN_GREENS} />,
  left: () => (
    <Leaf
      from={[15.6, 26]}
      to={[4.8, 19.6]}
      width={2.4}
      bend={1}
      veins={4}
      greens={GOLDEN_GREENS}
    />
  ),
  right: () => (
    <Leaf
      from={[16.4, 25]}
      to={[27.2, 18.8]}
      width={2.4}
      bend={-1}
      veins={4}
      greens={GOLDEN_GREENS}
      shade
    />
  ),
  upper: () => <Stem d="M16 20.4C15.7 17.6 15.8 15 16 12" width={1.4} greens={GOLDEN_GREENS} />,
  heads: [
    {
      at: [16, 9.6],
      neck: [16, 14.6],
      draw: (u) => (
        <>
          <Along
            id={`${u}a`}
            to={[0, -9]}
            colors={[
              [0, '#a86400'],
              [0.45, '#ffc62b'],
              [0.75, '#fff3b0'],
              [1, '#ffd84a'],
            ]}
          />
          <Along
            id={`${u}b`}
            to={[0, -9]}
            colors={[
              [0, '#8f5200'],
              [0.55, '#e8a312'],
              [1, '#ffdf6b'],
            ]}
          />
          <Round
            id={`${u}c`}
            r={2.6}
            light={0.4}
            colors={[
              [0, '#ffffff'],
              [0.4, '#fff0a6'],
              [1, '#e8a312'],
            ]}
          />
          <Ring
            count={8}
            d={petal(9, 2.9, { belly: 0.55, tip: 0.15, base: 0.6 })}
            fills={[`url(#${u}a)`, `url(#${u}b)`, `url(#${u}b)`]}
            stroke="#8a5600"
            uneven={0}
          />
          <Ring
            count={8}
            d={petal(6.8, 2.4, { belly: 0.55, tip: 0.15, base: 0.6 })}
            fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
            stroke="#946000"
            turn={22.5}
            uneven={0}
          />
          <Ring
            count={8}
            d={petal(4.4, 1.7, { belly: 0.55, tip: 0.2, base: 0.6 })}
            fills={['#fff6cc', '#ffe88f', '#ffd257']}
            stroke="#a87208"
            width={0.26}
            uneven={0}
          />
          <circle r="1.9" fill={`url(#${u}c)`} stroke="#a06a06" strokeWidth="0.28" />
          <Sparkle x={-7.6} y={-6.4} size={1.5} />
          <Sparkle x={8} y={-7.4} size={2} />
          <Sparkle x={7} y={5.4} size={1.2} />
        </>
      ),
    },
  ],
  petal: '#ffd23f',
};

export const RARE_FLOWERS = { sunflower, rose, orchid, lily, lotus, sakura, golden };
