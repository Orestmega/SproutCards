/**
 * The flowers of the week (only the weekly chest gives them): a soft blue light and a few sparkles mark
 * them. A head is drawn round its own centre (0, 0) and set on its stem; `u` keeps the ids of the
 * gradients unique on the page. The tools are in kit.tsx.
 */
import {
  Along,
  BLUE_GREEN,
  dots,
  GREY_GREEN,
  Leaf,
  petal,
  polar,
  rays,
  Ring,
  Round,
  Sparkle,
  spiral,
  Stem,
} from './kit';
import type { Greens } from './kit';
import type { FlowerArt, Part } from './types';

// ---------- edelweiss ----------

const EdelweissHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9.4]}
      colors={[
        [0, '#ccd8c6'],
        [0.35, '#f6f9f5'],
        [1, '#ffffff'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9.4]}
      colors={[
        [0, '#b8c8b3'],
        [0.5, '#e4ebe2'],
        [1, '#f8faf7'],
      ]}
    />
    <Round
      id={`${u}c`}
      r={1.5}
      light={0.35}
      colors={[
        [0, '#fffbd6'],
        [0.5, '#efe08a'],
        [1, '#b9a33c'],
      ]}
    />
    {/* woolly white stars of uneven length, one over the other */}
    <Ring
      count={8}
      d={petal(9.6, 2.1, { belly: 0.4, tip: 0.1, base: 0.9 })}
      fills={[`url(#${u}b)`, `url(#${u}b)`, '#d3ddcd']}
      stroke="#8fa38b"
      width={0.28}
      turn={22}
      uneven={2.2}
    />
    <Ring
      count={7}
      d={petal(8, 2, { belly: 0.4, tip: 0.1, base: 0.9 })}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#97aa93"
      width={0.28}
      uneven={2.2}
    />
    <path
      d={rays(21, 3, 5, 4, 0.16)}
      stroke="#b4c4ae"
      strokeWidth="0.22"
      strokeLinecap="round"
      opacity="0.8"
    />
    {/* the small round heads in the middle */}
    <circle r="3" cy="0.3" fill="#6f7f5f" opacity="0.3" />
    {[0, 60, 120, 180, 240, 300, -1].map((a) => {
      const [x, y] = a < 0 ? [0, 0] : polar(a + 12, 1.95);
      return (
        <circle
          key={a}
          r="1.18"
          fill={`url(#${u}c)`}
          stroke="#8f7f2c"
          strokeWidth="0.24"
          transform={`translate(${x} ${y})`}
        />
      );
    })}
    <path d={dots(spiral(24, 2.7).map(([x, y]) => [x, y, 0.15]))} fill="#8a7420" opacity="0.75" />
    <Sparkle x={-8} y={-7} size={1.6} />
    <Sparkle x={8.6} y={-5} size={1.3} />
  </>
);

const edelweiss: FlowerArt = {
  halo: { color: 'blue', at: [16, 10.2], r: 13.5 },
  ground: 'rocks',
  lower: () => <Stem d="M16 28C15.8 25.4 15.8 22.8 16 20" width={1.3} greens={GREY_GREEN} />,
  left: () => (
    <>
      <Leaf from={[15.7, 27.6]} to={[5, 23.4]} width={1.5} bend={1} veins={0} greens={GREY_GREEN} />
      <Leaf
        from={[15.8, 24.6]}
        to={[7.4, 18.8]}
        width={1.4}
        bend={0.8}
        veins={0}
        greens={GREY_GREEN}
      />
    </>
  ),
  right: () => (
    <>
      <Leaf
        from={[16.3, 27]}
        to={[27, 22.6]}
        width={1.5}
        bend={-1}
        veins={0}
        greens={GREY_GREEN}
        shade
      />
      <Leaf
        from={[16.2, 23.6]}
        to={[24.6, 18]}
        width={1.4}
        bend={-0.8}
        veins={0}
        greens={GREY_GREEN}
        shade
      />
    </>
  ),
  upper: () => <Stem d="M16 20.4C16.2 18 16.1 16 16 13" width={1.3} greens={GREY_GREEN} />,
  heads: [{ at: [16, 10.2], neck: [16, 15], turn: 4, draw: EdelweissHead }],
  petal: '#f7faf5',
};

// ---------- gerbera ----------

const GerberaHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9.2]}
      colors={[
        [0, '#b3200f'],
        [0.4, '#f5482c'],
        [1, '#ff9a72'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9.2]}
      colors={[
        [0, '#96180b'],
        [0.5, '#d9351c'],
        [1, '#f7744f'],
      ]}
    />
    <Along
      id={`${u}c`}
      to={[0, -4.6]}
      colors={[
        [0, '#e0641a'],
        [1, '#ffd08a'],
      ]}
    />
    <Ring
      count={20}
      d={petal(9.4, 1.45, { belly: 0.72, tip: 0.75, base: 0.6 })}
      fills={[`url(#${u}b)`, `url(#${u}b)`, '#c92e18']}
      stroke="#8f1a0c"
      width={0.26}
      turn={9}
      uneven={0.9}
    />
    <Ring
      count={18}
      d={petal(8.3, 1.45, { belly: 0.72, tip: 0.75, base: 0.6 })}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#a3220f"
      width={0.26}
      uneven={0.9}
    />
    {/* the fringe round the dark eye */}
    <Ring
      count={22}
      d={petal(4.5, 0.66, { belly: 0.7, tip: 0.6, base: 0.7 })}
      fills={[`url(#${u}c)`, `url(#${u}c)`, '#ee8a3a']}
      stroke="#b3420f"
      width={0.18}
      uneven={1.4}
    />
    <circle r="2.2" fill="#3c1c14" stroke="#24100a" strokeWidth="0.28" />
    <path
      d={dots(Array.from({ length: 16 }, (_, i) => [...polar(i * 22.5, 1.85), 0.2] as const))}
      fill="#ffd45c"
    />
    <path d={dots(spiral(16, 1.4).map(([x, y]) => [x, y, 0.15]))} fill="#a8623a" />
    <Sparkle x={-8.4} y={-7} size={1.6} />
    <Sparkle x={8.8} y={-6} size={1.3} />
  </>
);

const gerbera: FlowerArt = {
  halo: { color: 'blue', at: [16, 10], r: 13.5 },
  lower: () => <Stem d="M16 28C16.4 25.4 16.4 22.8 16 20" width={1.5} />,
  left: () => (
    <>
      <Leaf from={[15.6, 28]} to={[3.6, 23.4]} width={2.3} bend={1.2} veins={4} />
      <Leaf from={[15.7, 28]} to={[7.4, 19]} width={2} bend={0.8} veins={4} />
    </>
  ),
  right: () => (
    <>
      <Leaf from={[16.6, 28]} to={[28.4, 22.8]} width={2.3} bend={-1.2} veins={4} shade />
      <Leaf from={[16.5, 28]} to={[24.8, 18.6]} width={2} bend={-0.8} veins={4} shade />
    </>
  ),
  leafBase: [16, 28],
  upper: () => <Stem d="M16 20.4C15.6 17.6 15.7 15 16 12" width={1.5} />,
  heads: [{ at: [16, 10], neck: [16, 15], turn: -3, draw: GerberaHead }],
  petal: '#ff6a4a',
};

// ---------- magnolia ----------

const TWIG: Greens = { dark: '#4a3a30', middle: '#7a6250', light: '#b9a48f', line: '#3a2c22' };

const MagnoliaHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -12]}
      colors={[
        [0, '#c8387c'],
        [0.35, '#f59cc2'],
        [0.75, '#ffe6f0'],
        [1, '#ffffff'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -12]}
      colors={[
        [0, '#ab2a68'],
        [0.4, '#e27dab'],
        [1, '#fbd3e3'],
      ]}
    />
    <g stroke="#a8457a" strokeWidth="0.32" strokeLinejoin="round">
      {/* behind, opening at the sides, low at the sides, in front */}
      <path
        d="M0 0C-3.8 -3 -4.6 -8.6 -2.8 -12.4C-0.4 -10.2 0.8 -6 0 0ZM0 0C3.8 -3 4.6 -8.6 2.8 -12.4C0.4 -10.2 -0.8 -6 0 0Z"
        fill={`url(#${u}b)`}
      />
      <path d="M0 0C-6 -0.6 -9.8 -4.4 -9.4 -10.2C-5.6 -9.8 -1.4 -6.2 0 0Z" fill={`url(#${u}a)`} />
      <path d="M0 0C6 -0.6 9.8 -4.4 9.4 -10.2C5.6 -9.8 1.4 -6.2 0 0Z" fill={`url(#${u}b)`} />
      <path d="M0 0.2C-3.8 1.8 -8.4 0.6 -10 -3.2C-6.2 -4.4 -2 -2.8 0 0.2Z" fill={`url(#${u}b)`} />
      <path d="M0 0.2C3.8 1.8 8.4 0.6 10 -3.2C6.2 -4.4 2 -2.8 0 0.2Z" fill={`url(#${u}b)`} />
      <path d="M0 0.4C-4 -1.6 -4.6 -7.8 -0.4 -11.6C4 -8.2 4 -1.8 0 0.4Z" fill={`url(#${u}a)`} />
    </g>
    <path
      d="M-0.1 -0.6V-9M-1 -1.2C-1.8 -3.6 -1.8 -6 -1.1 -8.2M1 -1.2C1.7 -3.6 1.6 -6 1 -8.2M-1.6 -1C-4.4 -2.6 -6.8 -5 -8 -8M1.6 -1C4.4 -2.6 6.8 -5 8 -8"
      fill="none"
      stroke="#d1578f"
      strokeWidth="0.26"
      strokeLinecap="round"
      opacity="0.6"
    />
    <path
      d="M-2.3 -4C-2.7 -6 -2.2 -7.8 -1.2 -9.4M-6.4 -5.2C-7.4 -6.4 -8 -7.6 -8.3 -8.8"
      fill="none"
      stroke="#ffffff"
      strokeWidth="0.55"
      strokeLinecap="round"
      opacity="0.85"
    />
    {/* the brown scale it came out of */}
    <path
      d="M-1.7 0.6C-1.5 -0.8 -0.5 -1.2 0 -1C0.5 -1.2 1.5 -0.8 1.7 0.6C1 1.7 -1 1.7 -1.7 0.6Z"
      fill="#8a6d58"
      stroke="#3a2c22"
      strokeWidth="0.3"
    />
    <Sparkle x={-8.6} y={-13} size={1.5} />
    <Sparkle x={7.6} y={-14} size={1.8} />
  </>
);

const magnolia: FlowerArt = {
  halo: { color: 'blue', at: [16, 10.6], r: 14 },
  lower: () => <Stem d="M15.4 28.2C16.8 25.6 15.4 22.8 16 20" width={1.7} greens={TWIG} />,
  left: () => (
    <>
      <Stem d="M15.7 24.6C13 24.2 10.6 22.8 9.2 20.6" width={0.75} greens={TWIG} />
      <Leaf from={[9.2, 20.8]} to={[4.4, 15.6]} width={1.5} bend={0.6} veins={2} />
      <Leaf from={[10.6, 22.4]} to={[5.2, 22.6]} width={1.2} bend={0.4} veins={2} />
    </>
  ),
  right: () => null,
  leafBase: [15.6, 24.6],
  upper: () => (
    <>
      {/* a side twig with a furry bud */}
      <Stem d="M16 20.4C19.6 19.8 23.2 18.6 25 15.4" width={0.8} greens={TWIG} />
      <path
        d="M25.2 15.8C23.2 14 23.8 10 26.2 7.6C28.2 10.2 27.8 14.2 25.2 15.8Z"
        fill="#c7bda9"
        stroke="#6d5f4c"
        strokeWidth="0.32"
        strokeLinejoin="round"
      />
      <path
        d="M26.2 7.8C27.4 9.6 27.6 11.6 27 13.2C26.2 11.6 25.9 9.8 26.2 7.8Z"
        fill="#f08cb6"
        stroke="#a8457a"
        strokeWidth="0.26"
      />
      <path
        d="M24.6 13.6L24.9 12.4M25.2 14.6L25.6 13.2M24.7 11.6L25.2 10.4"
        stroke="#efe8da"
        strokeWidth="0.32"
        strokeLinecap="round"
      />
      <Stem d="M16 20.4C15.6 18.6 15.4 17.4 15.4 15.4" width={1.4} greens={TWIG} />
    </>
  ),
  heads: [
    { at: [15.4, 15.4], neck: [15.4, 16.4], bow: 40, scale: 1.04, turn: -5, draw: MagnoliaHead },
  ],
  petal: '#ffcfe0',
};

// ---------- snowdrop ----------

/** One white drop hanging from (0, 0). */
const DropHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, 10.6]}
      colors={[
        [0, '#dbe8f5'],
        [0.4, '#ffffff'],
        [1, '#eaf2fa'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, 10.6]}
      colors={[
        [0, '#c3d5e8'],
        [0.5, '#e4eef8'],
        [1, '#cfdfef'],
      ]}
    />
    {/* the inner cup with its green marks, between the long outer petals */}
    <path
      d="M-2.4 4.4C-2.8 6.6 -2.4 8.4 -1.6 9.4Q0 10.2 1.6 9.4C2.4 8.4 2.8 6.6 2.4 4.4Z"
      fill="#f4f9f0"
      stroke="#8fa6bd"
      strokeWidth="0.28"
    />
    <path
      d="M-1.7 8.9C-1.2 7.6 -0.6 7.6 0 8.6C0.6 7.6 1.2 7.6 1.7 8.9"
      fill="none"
      stroke="#4fa03a"
      strokeWidth="0.75"
      strokeLinecap="round"
    />
    <g stroke="#8aa2bc" strokeWidth="0.32" strokeLinejoin="round">
      <path d="M0 1.6C-3.2 2.2 -5.6 6 -4.6 10.6C-2 9.6 0 6 0 1.6Z" fill={`url(#${u}a)`} />
      <path d="M0 1.6C3.2 2.2 5.6 6 4.6 10.6C2 9.6 0 6 0 1.6Z" fill={`url(#${u}b)`} />
      <path d="M0 1.6C-2 3.6 -2.2 6.6 -0.2 8.4C2 6.8 2.1 3.6 0 1.6Z" fill={`url(#${u}a)`} />
    </g>
    <path
      d="M-1.6 3.2C-3.2 4.8 -4.2 7 -4.2 9.2M0 2.8V7"
      fill="none"
      stroke="#b3c6da"
      strokeWidth="0.26"
      strokeLinecap="round"
    />
    {/* the green knob above */}
    <ellipse cy="0.7" rx="1.25" ry="1.5" fill="#5fae3f" stroke="#2c6b20" strokeWidth="0.3" />
    <ellipse cx="-0.4" cy="0.3" rx="0.35" ry="0.6" fill="#c5ec9f" />
  </>
);

const snowdrop: FlowerArt = {
  halo: { color: 'blue', at: [16, 11.4], r: 15 },
  ground: 'snow',
  lower: () => (
    <Stem
      d="M14.8 28C14.6 25 14.2 22.6 13.4 20M16.6 28C17 25.4 16.6 22.8 16 20"
      width={0.95}
      greens={BLUE_GREEN}
    />
  ),
  left: () => (
    <>
      <Leaf from={[14.8, 28]} to={[3.8, 19]} width={1.2} bend={2.4} veins={0} greens={BLUE_GREEN} />
      <Leaf from={[15.2, 28]} to={[7.4, 23.4]} width={1} bend={1} veins={0} greens={BLUE_GREEN} />
    </>
  ),
  right: () => (
    <Leaf
      from={[17, 28]}
      to={[27.6, 19.2]}
      width={1.2}
      bend={-2.4}
      veins={0}
      greens={BLUE_GREEN}
      shade
    />
  ),
  leafBase: [16, 28],
  upper: () => (
    <>
      <Stem
        d="M13.4 20.4C12.4 16.4 11 12.4 8.6 11.6C7.2 11.2 6.4 12 6.2 13.2"
        width={0.8}
        greens={BLUE_GREEN}
      />
      <Stem
        d="M16 20.4C15.4 13 15.8 5.6 19 3.4C20.8 2.2 22.6 3 22.8 5"
        width={1}
        greens={BLUE_GREEN}
      />
      {/* the narrow leaf over each bend */}
      <path
        d="M18.6 3.6C20 1.4 22.8 0.8 25.2 2C23.4 3 21 3.8 18.6 3.6ZM9 11.7C7.8 9.8 5.6 9.2 3.8 10C5 11.2 7 12 9 11.7Z"
        fill="#8cc79a"
        stroke="#22603f"
        strokeWidth="0.28"
        strokeLinejoin="round"
      />
      <Sparkle x={12} y={5.4} size={1.4} />
      <Sparkle x={28.2} y={9.6} size={1.2} />
    </>
  ),
  heads: [
    { at: [6.2, 13.2], scale: 0.84, turn: 5, neck: [6.2, 13.4], side: -1, draw: DropHead },
    { at: [22.8, 5], scale: 1.12, turn: -5, neck: [22.8, 5.2], side: 1, draw: DropHead },
  ],
  petal: '#ffffff',
};

export const WEEKLY_FLOWERS = { edelweiss, gerbera, magnolia, snowdrop };
