/**
 * The tools the flowers are drawn with (common.tsx, rare.tsx, weekly.tsx): shapes of petals and leaves as SVG paths, rings
 * of petals lit from the upper left, stems, leaves with veins and the ground they stand on. Everything is
 * plain geometry, the same on every visit. Units: the 32 × 32 box of a plant, which stands on y ≈ 28.
 */
import type { ReactNode } from 'react';

export type Point = readonly [x: number, y: number];
/** A colour of a gradient: where (0…1), the colour, how opaque. */
export type Stop = readonly [offset: number, color: string, opacity?: number];

/** Two decimals are enough at this size and keep the paths short. */
const f = (value: number) => String(Math.round(value * 100) / 100);
const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** A small variation in −1…1 for the i-th part of a drawing: nothing in nature is quite regular. */
export function vary(i: number, salt = 0): number {
  const s = Math.sin((i + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
}

/** A point turned round the origin (0° is up, clockwise). */
export function polar(degrees: number, radius: number): Point {
  return [Math.sin(rad(degrees)) * radius, -Math.cos(rad(degrees)) * radius];
}

// ---------- gradients ----------

function stops(list: readonly Stop[]): ReactNode {
  return list.map(([offset, color, opacity]) => (
    <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
  ));
}

/** A gradient from one point to another; for a petal: from its base at (0, 0) to its tip. */
export function Along({
  id,
  from = [0, 0],
  to,
  colors,
}: {
  id: string;
  from?: Point;
  to: Point;
  colors: readonly Stop[];
}) {
  return (
    <linearGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      x1={from[0]}
      y1={from[1]}
      x2={to[0]}
      y2={to[1]}
    >
      {stops(colors)}
    </linearGradient>
  );
}

/** A gradient from a centre outwards; `light` moves its bright middle (towards the upper left). */
export function Round({
  id,
  at = [0, 0],
  r,
  light = 0,
  colors,
}: {
  id: string;
  at?: Point;
  r: number;
  light?: number;
  colors: readonly Stop[];
}) {
  return (
    <radialGradient
      id={id}
      gradientUnits="userSpaceOnUse"
      cx={at[0]}
      cy={at[1]}
      r={r}
      fx={at[0] - r * light}
      fy={at[1] - r * light}
    >
      {stops(colors)}
    </radialGradient>
  );
}

// ---------- shapes ----------

/**
 * A petal from (0, 0) up to (0, −length). `width` is half of its widest part, which is at `belly` of the
 * length. `tip`: 1 round … 0 pointed. `base`: how wide it starts (0 a thin claw … 1 full).
 */
export function petal(
  length: number,
  width: number,
  { belly = 0.62, tip = 0.6, base = 0.35 }: { belly?: number; tip?: number; base?: number } = {},
): string {
  const y = -length * belly;
  const upper = -length * (belly + (1 - belly) * 0.55);
  const end = -length * (1 - (1 - tip) * 0.14);
  const side = (s: 1 | -1) => ({
    low: `${f(s * width * base)} ${f(y * 0.2)}`,
    mid: `${f(s * width)} ${f(y * 0.55)}`,
    wide: `${f(s * width)} ${f(y)}`,
    up: `${f(s * width)} ${f(upper)}`,
    top: `${f(s * width * tip)} ${f(end)}`,
  });
  const l = side(-1);
  const r = side(1);
  return (
    `M0 0C${l.low} ${l.mid} ${l.wide}C${l.up} ${l.top} 0 ${f(-length)}` +
    `C${r.top} ${r.up} ${r.wide}C${r.mid} ${r.low} 0 0Z`
  );
}

/**
 * A petal that opens like a fan of ±`spread` degrees, with a waved (or, `sharp`, a toothed) edge:
 * poppies, carnations, marigolds, cornflowers.
 */
export function fan(
  length: number,
  spread: number,
  teeth: number,
  depth: number,
  sharp = false,
): string {
  const edge: Point[] = [];
  for (let i = 0; i <= teeth * 2; i++) {
    const t = i / teeth - 1; // −1 … 1 along the edge
    edge.push(polar(t * spread, length * (1 - 0.1 * t * t) - (i % 2 ? depth : 0)));
  }
  const [x0, y0] = edge[0] as Point;
  const [x1, y1] = edge[edge.length - 1] as Point;
  let d = `M0 0C${f(x0 * 0.25)} ${f(y0 * 0.45)} ${f(x0 * 0.95)} ${f(y0 * 0.55)} ${f(x0)} ${f(y0)}`;
  if (sharp) {
    for (const [x, y] of edge.slice(1)) d += `L${f(x)} ${f(y)}`;
  } else {
    for (let i = 1; i < edge.length; i++) {
      const [px, py] = edge[i] as Point;
      const [nx, ny] = (edge[i + 1] ?? edge[i]) as Point;
      d += `Q${f(px)} ${f(py)} ${f((px + nx) / 2)} ${f((py + ny) / 2)}`;
    }
  }
  return `${d}C${f(x1 * 0.95)} ${f(y1 * 0.55)} ${f(x1 * 0.25)} ${f(y1 * 0.45)} 0 0Z`;
}

/**
 * A whole small flower as one path: `count` round petals of the given length. `notch` cuts their tips
 * (cherry blossom), `sharp` points them (hyacinth).
 */
export function blossom(
  count: number,
  length: number,
  {
    width = 0.62,
    notch = 0,
    sharp = false,
  }: { width?: number; notch?: number; sharp?: boolean } = {},
): string {
  const half = (180 / count) * (1 + width * 0.35);
  return Array.from({ length: count }, (_, i) => {
    const a = (360 / count) * i;
    const p = (turn: number, r: number) =>
      polar(a + turn, r)
        .map(f)
        .join(' ');
    const top = sharp ? 0.25 : 0.7;
    const tip = notch
      ? `${p(-half * 0.3, length)}L${p(0, length - notch)}L${p(half * 0.3, length)}`
      : p(0, length);
    return (
      `M0 0C${p(-half * 0.9, length * 0.35)} ${p(-half * 1.05, length * 0.8)} ${p(-half * top, length * 0.95)}` +
      `Q${p(-half * top * 0.6, length * 1.04)} ${tip}` +
      `Q${p(half * top * 0.6, length * 1.04)} ${p(half * top, length * 0.95)}` +
      `C${p(half * 1.05, length * 0.8)} ${p(half * 0.9, length * 0.35)} 0 0Z`
    );
  }).join('');
}

/** A circle with a waved edge: the trumpet of a daffodil. */
export function frill(radius: number, waves: number, depth: number, at: Point = [0, 0]): string {
  const steps = waves * 2;
  const point = (i: number) => {
    const [x, y] = polar((360 / steps) * i, radius + (i % 2 ? -depth : depth));
    return [x + at[0], y + at[1]] as const;
  };
  const middle = (i: number) => {
    const [a, b] = [point(i), point(i + 1)];
    return `${f((a[0] + b[0]) / 2)} ${f((a[1] + b[1]) / 2)}`;
  };
  let d = `M${middle(steps - 1)}`;
  for (let i = 0; i < steps; i++) d += `Q${point(i).map(f).join(' ')} ${middle(i)}`;
  return `${d}Z`;
}

/** Many dots as one path (seeds, pollen, freckles). */
export function dots(list: readonly (readonly [x: number, y: number, r: number])[]): string {
  return list
    .map(
      ([x, y, r]) =>
        `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0Z`,
    )
    .join('');
}

/** Many small ovals as one path: x, y, half width, half height, turn (degrees). */
export function ovals(
  list: readonly (readonly [x: number, y: number, rx: number, ry: number, turn: number])[],
): string {
  return list
    .map(([x, y, rx, ry, turn]) => {
      const [dx, dy] = [Math.cos(rad(turn)) * rx, Math.sin(rad(turn)) * rx];
      const arc = `a${f(rx)} ${f(ry)} ${f(turn)} 1 0`;
      return `M${f(x - dx)} ${f(y - dy)}${arc} ${f(2 * dx)} ${f(2 * dy)}${arc} ${f(-2 * dx)} ${f(-2 * dy)}Z`;
    })
    .join('');
}

/** Points spread evenly over a disc like the seeds of a sunflower. */
export function spiral(count: number, radius: number, from = 0): Point[] {
  return Array.from({ length: count }, (_, i) =>
    polar(i * 137.508, radius * Math.sqrt((i + from + 0.5) / (count + from))),
  );
}

/** Lines from the centre outwards as one path: veins of petals, stamens. */
export function rays(count: number, from: number, to: number, turn = 0, uneven = 0): string {
  return Array.from({ length: count }, (_, i) => {
    const a = turn + (360 / count) * i;
    const [x0, y0] = polar(a, from);
    const [x1, y1] = polar(a + vary(i, 3) * uneven * 40, to * (1 + vary(i, 5) * uneven));
    return `M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}`;
  }).join('');
}

// ---------- parts ----------

/**
 * A ring of petals round the origin. The light comes from the upper left: `fills` are the petals in the
 * light, between, and in the shade. Every second petal lies on top, so the ring has no seam.
 */
export function Ring({
  count,
  d,
  fills,
  stroke,
  width = 0.32,
  turn = 0,
  uneven = 0.4,
  flat = 1,
}: {
  count: number;
  /** One petal, pointing up. */
  d: string;
  fills: readonly [light: string, middle: string, shade: string];
  stroke: string;
  width?: number;
  turn?: number;
  /** How irregular the petals are: 0 a perfect ring. */
  uneven?: number;
  /** Below 1 the flower is seen a little from the side. */
  flat?: number;
}) {
  const step = 360 / count;
  const petals = Array.from({ length: count }, (_, i) => {
    const angle = turn + i * step;
    const light = Math.cos(rad(angle + 45));
    return {
      i,
      fill: fills[light > 0.4 ? 0 : light > -0.45 ? 1 : 2],
      transform: `rotate(${f(angle + vary(i, count) * step * 0.12 * uneven)})scale(${f(1 + vary(i, 7) * 0.05 * uneven)} ${f(1 + vary(i, 2) * 0.09 * uneven)})`,
    };
  });
  const ordered = [...petals.filter((p) => p.i % 2), ...petals.filter((p) => p.i % 2 === 0)];
  return (
    <g
      stroke={stroke}
      strokeWidth={width}
      strokeLinejoin="round"
      transform={flat === 1 ? undefined : `scale(1 ${flat})`}
    >
      {ordered.map((p) => (
        <path key={p.i} d={d} fill={p.fill} transform={p.transform} />
      ))}
    </g>
  );
}

export interface Greens {
  dark: string;
  middle: string;
  light: string;
  line: string;
}

/** Fresh meadow green; the bluish green of bulbs; the grey green of dry hills; the deep green of roses. */
export const GREEN: Greens = {
  dark: '#3b8a2b',
  middle: '#5cab3f',
  light: '#a0db74',
  line: '#2c6b20',
};
export const BLUE_GREEN: Greens = {
  dark: '#2f7f55',
  middle: '#54a578',
  light: '#a5dcb4',
  line: '#22603f',
};
export const GREY_GREEN: Greens = {
  dark: '#64855a',
  middle: '#8aa97a',
  light: '#c5d8b0',
  line: '#4c6a45',
};
export const DEEP_GREEN: Greens = {
  dark: '#256b2c',
  middle: '#3f8f3d',
  light: '#7fc268',
  line: '#184b20',
};

/**
 * A round stem: a dark line, and a lighter one along its lit side. The outline has no caps, so a stem
 * that starts on another one grows out of it without a seam.
 */
export function Stem({
  d,
  width = 1.5,
  greens = GREEN,
}: {
  d: string;
  width?: number;
  greens?: Greens;
}) {
  return (
    <g fill="none" strokeLinejoin="round">
      <path d={d} stroke={greens.line} strokeWidth={width + 0.5} />
      <path d={d} stroke={greens.middle} strokeWidth={width} strokeLinecap="round" />
      <path
        d={d}
        stroke={greens.light}
        strokeWidth={width * 0.32}
        strokeLinecap="round"
        opacity="0.85"
        transform={`translate(${f(-width * 0.2)} 0)`}
      />
    </g>
  );
}

/**
 * A leaf from its base to its tip: `width` is half of its widest part, `bend` how far it curves to its
 * left (negative: to its right). A midrib and `veins` pairs of side veins; a long narrow one is a blade.
 */
export function Leaf({
  from,
  to,
  width,
  bend = 0,
  veins = 3,
  greens = GREEN,
  shade = false,
}: {
  from: Point;
  to: Point;
  width: number;
  bend?: number;
  veins?: number;
  greens?: Greens;
  /** The leaf on the far side from the light. */
  shade?: boolean;
}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [dy / length, -dx / length]; // to the left of the way from base to tip
  const at = (along: number, side: number): string =>
    `${f(from[0] + dx * along + nx * side)} ${f(from[1] + dy * along + ny * side)}`;
  // the midrib is a curve: its middle is pushed sideways by the bend
  const rib = (t: number) => 2 * t * (1 - t) * bend;
  // the two edges, as control points [along, sideways] of a curve from the base to the tip
  const edges = {
    1: [bend * 0.3 + width * 0.85, bend + width * 1.2],
    '-1': [bend * 0.3 - width * 0.95, bend - width * 1.2],
  } as const;
  /** How far the edge on a side is from the straight line between base and tip, at a part of the way. */
  const edge = (t: number, side: 1 | -1): number => {
    const [near, far] = edges[side];
    let out = 0;
    for (let k = 0; k <= 1; k += 0.05) {
      const along = 3 * (1 - k) ** 2 * k * 0.16 + 3 * (1 - k) * k * k * 0.55 + k ** 3;
      if (along > t) break;
      out = 3 * (1 - k) ** 2 * k * near + 3 * (1 - k) * k * k * far;
    }
    return out;
  };
  const outline =
    `M${at(0, 0)}C${at(0.12, edges[1][0])} ${at(0.5, edges[1][1])} ${at(1, 0)}` +
    `C${at(0.6, edges[-1][1])} ${at(0.2, edges[-1][0])} ${at(0, 0)}Z`;
  const sides = Array.from({ length: veins }, (_, i) => {
    const t = 0.16 + (i * 0.5) / Math.max(1, veins - 1);
    const end = Math.min(0.86, t + 0.15);
    return ([1, -1] as const)
      .map((side) => {
        const to = rib(end) + (edge(end, side) - rib(end)) * 0.78;
        return `M${at(t, rib(t))}Q${at(t + 0.05, rib(t) + (to - rib(t)) * 0.6)} ${at(end, to)}`;
      })
      .join('');
  }).join('');
  return (
    <g>
      <path
        d={outline}
        fill={shade ? greens.dark : greens.middle}
        stroke={greens.line}
        strokeWidth="0.35"
        strokeLinejoin="round"
      />
      {/* the half in the light */}
      <path
        d={`M${at(0, 0)}C${at(0.12, bend * 0.3 + width * 0.8)} ${at(0.5, bend + width * 1.1)} ${at(1, 0)}Q${at(0.5, bend)} ${at(0, 0)}Z`}
        fill={greens.light}
        opacity={shade ? 0.32 : 0.55}
      />
      <path
        d={`M${at(0, 0)}Q${at(0.5, bend)} ${at(0.94, bend * 0.05)}${sides}`}
        fill="none"
        stroke={shade ? greens.light : greens.line}
        strokeWidth="0.28"
        strokeLinecap="round"
        opacity="0.5"
      />
    </g>
  );
}

/** A small four-pointed star of light (it twinkles, see `.plant__sparkle`). */
export function Sparkle({ x, y, size }: { x: number; y: number; size: number }) {
  const [a, b] = [size, size * 0.24];
  return (
    <path
      className="plant__sparkle"
      d={`M${f(x)} ${f(y - a)}L${f(x + b)} ${f(y - b)}L${f(x + a)} ${f(y)}L${f(x + b)} ${f(y + b)}L${f(x)} ${f(y + a)}L${f(x - b)} ${f(y + b)}L${f(x - a)} ${f(y)}L${f(x - b)} ${f(y - b)}Z`}
      fill="#ffffff"
      stroke="#f5c542"
      strokeWidth="0.18"
    />
  );
}

/** The soft light behind a golden flower or a flower of the week. */
export function Halo({
  id,
  color,
  at,
  r,
}: {
  id: string;
  color: 'gold' | 'blue';
  at: Point;
  r: number;
}) {
  return (
    <g>
      <Round
        id={`${id}halo`}
        at={at}
        r={r}
        colors={
          color === 'gold'
            ? [
                [0, '#fff0a0', 0.95],
                [0.5, '#ffe27a', 0.5],
                [1, '#ffe27a', 0],
              ]
            : [
                [0, '#b9a6ff', 0.8],
                [0.55, '#b0c6ff', 0.4],
                [1, '#b0c6ff', 0],
              ]
        }
      />
      <circle className="plant__glow" cx={at[0]} cy={at[1]} r={r} fill={`url(#${id}halo)`} />
    </g>
  );
}

/** The feathery leaves of cosmos, marigolds, daisies: thin twigs, all in one line. */
export function Feather({
  from,
  to,
  pairs = 6,
  reach = 2,
  width = 0.38,
  greens = GREEN,
}: {
  from: Point;
  to: Point;
  pairs?: number;
  reach?: number;
  width?: number;
  greens?: Greens;
}) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / length, dy / length];
  let d = `M${f(from[0])} ${f(from[1])}L${f(to[0])} ${f(to[1])}`;
  for (let i = 1; i <= pairs; i++) {
    const t = i / (pairs + 0.6);
    const [x, y] = [from[0] + dx * t, from[1] + dy * t];
    const out = reach * (0.55 + 0.45 * Math.sin(Math.PI * t));
    for (const s of [1, -1]) {
      const [ex, ey] = [x + (ux * 0.75 + uy * s) * out, y + (uy * 0.75 - ux * s) * out];
      d += `M${f(x)} ${f(y)}Q${f(x + (ux * 0.2 + uy * s * 0.62) * out)} ${f(y + (uy * 0.2 - ux * s * 0.62) * out)} ${f(ex)} ${f(ey)}`;
    }
  }
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke={greens.line} strokeWidth={width + 0.24} />
      <path d={d} stroke={greens.middle} strokeWidth={width} />
    </g>
  );
}

/** A little earth heaped round the foot of the plant, drawn over it: the plant grows out of the ground. */
export function SoilHeap() {
  return (
    <g>
      <path
        d="M10.8 29.4C11.4 27.9 13.6 27.2 16 27.2C18.4 27.2 20.6 27.9 21.2 29.4C19.6 30.3 12.4 30.3 10.8 29.4Z"
        fill="#74502f"
      />
      <path
        d="M12.2 28.2C13.2 27.6 14.6 27.4 16 27.4C17 27.4 18 27.5 18.8 27.8"
        fill="none"
        stroke="#b58a60"
        strokeWidth="0.45"
        strokeLinecap="round"
        opacity="0.8"
      />
      <path
        d={dots([
          [13.4, 29, 0.32],
          [17.8, 28.7, 0.36],
          [15.8, 29.5, 0.28],
        ])}
        fill="#432a17"
        opacity="0.5"
      />
    </g>
  );
}

/**
 * The ground a flower stands on: a small mound of dug earth with grass round it. In the garden the
 * grass takes the colours of the time of day.
 */
export function Soil({ id }: { id: string }) {
  return (
    <g>
      <Along
        id={`${id}soil`}
        from={[0, 25.6]}
        to={[0, 30.8]}
        colors={[
          [0, '#a87b53'],
          [0.45, '#7d5535'],
          [1, '#583820'],
        ]}
      />
      <ellipse cx="16" cy="29.4" rx="12.2" ry="2.2" fill="#17330d" opacity="0.18" />
      <path
        d="M5.4 29.1C6.2 26.9 10.6 25.7 16 25.7C21.4 25.7 25.8 26.9 26.6 29.1C25 31 7 31 5.4 29.1Z"
        fill={`url(#${id}soil)`}
      />
      <path
        d="M8.4 27.8C10.4 26.8 12.8 26.4 15.4 26.3M18.6 26.4C20.4 26.6 22 26.9 23.2 27.4"
        fill="none"
        stroke="#c9a077"
        strokeWidth="0.5"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d={dots([
          [11.2, 28.7, 0.55],
          [20.8, 28.4, 0.6],
          [16.6, 29.5, 0.5],
          [13.4, 29.7, 0.35],
          [23, 29.2, 0.4],
        ])}
        fill="#432a17"
        opacity="0.55"
      />
      <path
        d={dots([
          [9.6, 28.9, 0.35],
          [18.8, 29.1, 0.4],
          [14.4, 28.3, 0.3],
        ])}
        fill="#c39a72"
        opacity="0.8"
      />
      <path
        d="M4.2 30.3Q4.6 27.9 3.2 26.4Q5.4 27.4 5.6 29.6Q6 27.2 7.4 26.2Q6.6 28.2 7 30.4ZM25 30.5Q25.2 28.4 24.4 26.9Q26.2 27.8 26.4 29.6Q26.9 27.4 28.8 26.4Q27.6 28.2 27.8 30.3Z"
        style={{ fill: 'var(--g-blade1, #4f9a38)' }}
      />
      <path
        d="M5.4 30.5Q5.8 28.9 5 27.6Q6.6 28.8 6.6 30.6ZM26.2 30.6Q26.8 29 28 28.2Q27.2 29.4 27.4 30.6Z"
        style={{ fill: 'var(--g-blade2, #7cc25a)' }}
      />
    </g>
  );
}

/** The stones round the pool: x, y, half width, half height, turn. */
const POOL_STONES = [
  [4.4, 27.3, 1.7, 0.95, -24],
  [7.6, 26.1, 1.6, 0.8, -12],
  [11.4, 25.5, 1.8, 0.8, -4],
  [15.6, 25.3, 1.9, 0.75, 0],
  [19.8, 25.5, 1.8, 0.8, 5],
  [23.8, 26, 1.7, 0.85, 12],
  [27.2, 27, 1.7, 0.95, 24],
  [29, 28.6, 1.3, 1, 0],
  [3, 28.9, 1.3, 1, 0],
  [27.4, 30.3, 1.8, 1, -22],
  [23.4, 31.3, 1.9, 0.95, -8],
  [18.8, 31.8, 2, 0.95, 0],
  [14, 31.8, 2, 0.95, 2],
  [9.2, 31.4, 1.9, 0.95, 8],
  [5, 30.5, 1.8, 1, 22],
] as const;

/** A small round pool for the flowers that live in water. */
export function Pool({ id }: { id: string }) {
  return (
    <g>
      <Along
        id={`${id}pool`}
        from={[0, 25.8]}
        to={[0, 31.4]}
        colors={[
          [0, '#4d9fce'],
          [0.45, '#8fd3f3'],
          [1, '#5fb0de'],
        ]}
      />
      <ellipse cx="16" cy="29.4" rx="14.6" ry="2.9" fill="#17330d" opacity="0.16" />
      <ellipse cx="16" cy="28.6" rx="13.2" ry="3.3" fill="#7f857c" />
      <path d={ovals(POOL_STONES)} fill="#b4b9b0" stroke="#737a70" strokeWidth="0.26" />
      <path
        d={ovals(
          POOL_STONES.map(([x, y, rx, ry, turn]) => [x - 0.2, y - 0.25, rx * 0.55, ry * 0.4, turn]),
        )}
        fill="#e1e5dd"
      />
      <ellipse
        cx="16"
        cy="28.6"
        rx="11.6"
        ry="2.55"
        fill={`url(#${id}pool)`}
        stroke="#3a7ba6"
        strokeWidth="0.3"
      />
      <path
        d="M12.6 28.4C13.4 27.7 18.6 27.7 19.4 28.4M11 28.9C12.6 30 19.4 30 21 28.9M6.8 28H9.4M22.4 27.4H24.8M9 29.8H10.6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.34"
        strokeLinecap="round"
        opacity="0.75"
      />
    </g>
  );
}

/** Snow over the earth, for the flower that comes through it. */
export function SnowHeap({ id }: { id: string }) {
  return (
    <g>
      <Along
        id={`${id}snow`}
        from={[0, 25.4]}
        to={[0, 30.4]}
        colors={[
          [0, '#ffffff'],
          [1, '#c9def0'],
        ]}
      />
      <path
        d="M6.4 28.9C7 27 9.4 26.6 11 26.9C12.4 25.7 14.4 26.4 15.6 26.9C17.4 25.9 19.8 25.9 21 27C22.8 26.6 25 27.2 25.6 28.9C24.8 30.3 21.6 29.7 20.2 29.9C18.4 30.9 16 30 14.4 30C12.4 30.7 10.2 30.2 9.2 29.8C7.8 30.2 6.6 29.8 6.4 28.9Z"
        fill={`url(#${id}snow)`}
        stroke="#9dbcd6"
        strokeWidth="0.28"
        strokeLinejoin="round"
      />
      <path
        d="M9 28.2C10 27.6 11 27.7 11.8 28M17.4 27.6C18.6 27 19.8 27.1 20.6 27.6"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.45"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Grey stones by the foot of a mountain flower. */
export function Stones() {
  return (
    <g stroke="#6d736d" strokeWidth="0.3" strokeLinejoin="round">
      <path
        d="M6.2 29.8C5.6 28 7 26.4 9 26.4C11 26.3 12.4 27.8 12 29.8C10.4 30.6 7.6 30.6 6.2 29.8Z"
        fill="#a7ada6"
      />
      <path
        d="M20 30.2C19.6 28.8 20.8 27.4 22.6 27.4C24.6 27.4 25.8 28.8 25.4 30.2C24 31 21.4 31 20 30.2Z"
        fill="#969d96"
      />
      <path
        d="M7.4 27.8C8 27.2 9 27 9.8 27.2M21.4 28.6C22 28.2 22.8 28.1 23.4 28.3"
        fill="none"
        stroke="#e4e8e2"
        strokeWidth="0.45"
        strokeLinecap="round"
      />
    </g>
  );
}
