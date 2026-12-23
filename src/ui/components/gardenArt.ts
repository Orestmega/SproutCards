import { dots } from './svgPath';

/**
 * The fixed details of the garden picture (after the owner's design, design/feedback/scene-demo.html):
 * bushes on the back hill, a fringe of small blades along every hill, grass clumps, tiny wildflowers,
 * light patches, fireflies, and a row of tiny trees far away. They are made once, from a seeded random
 * sequence, so the picture is the same on every visit and every device. Pure geometry: no React, no DOM.
 * Units: the 400 × 240 scene.
 */

type Point = { x: number; y: number };

/** The tops of the three hills, back to front (the same curves as the hill shapes in GardenScene). */
export const HILLS = [
  'M0 150 Q80 104 180 138 T400 118',
  'M0 182 Q120 134 240 168 T400 152',
  'M0 214 Q140 168 280 196 T400 186',
] as const;

/** The tops of the two far hills, back to front, in the units of the far picture (800 × 160). */
export const FAR_HILLS = [
  'M0 70 Q60 30 120 58 Q190 10 260 52 Q330 26 390 50 Q470 6 540 48 Q610 24 680 46 Q740 20 800 40',
  'M0 100 Q90 60 190 92 Q290 56 380 88 Q480 62 580 90 Q690 58 800 84',
] as const;

/** The three near hills as plain numbers: start, control, middle, end (the second control mirrors the first). */
const HILL_POINTS: readonly (readonly number[])[] = [
  [0, 150, 80, 104, 180, 138, 400, 118],
  [0, 182, 120, 134, 240, 168, 400, 152],
  [0, 214, 140, 168, 280, 196, 400, 186],
];

/** A small repeatable random sequence (Park–Miller), the same one the design used. */
function random(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function quad(a: Point, c: Point, b: Point, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
  };
}

/** Points along a hill top, evenly spaced by length, so `at(0.5)` is half way along the curve. */
function hillCurve(hill: number): (fraction: number) => Point {
  const [x0, y0, cx, cy, x1, y1, x2, y2] = HILL_POINTS[hill] as number[] as [
    number,
    number,
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const start = { x: x0, y: y0 };
  const control = { x: cx, y: cy };
  const middle = { x: x1, y: y1 };
  const mirror = { x: 2 * x1 - cx, y: 2 * y1 - cy };
  const end = { x: x2, y: y2 };
  const STEPS = 200;
  const points: Point[] = [];
  for (let i = 0; i <= STEPS; i++) points.push(quad(start, control, middle, i / STEPS));
  for (let i = 1; i <= STEPS; i++) points.push(quad(middle, mirror, end, i / STEPS));
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    lengths.push((lengths[i - 1] as number) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[lengths.length - 1] as number;
  return (fraction) => {
    const target = Math.min(Math.max(fraction, 0), 1) * total;
    let i = 1;
    while (i < lengths.length - 1 && (lengths[i] as number) < target) i++;
    const before = lengths[i - 1] as number;
    const span = (lengths[i] as number) - before || 1;
    const k = (target - before) / span;
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  };
}

const f1 = (n: number) => n.toFixed(1);

export interface Circle {
  cx: number;
  cy: number;
  r: number;
}

/** Many discs as one path. */
function discs(list: readonly Circle[]): string {
  return list
    .map(({ cx, cy, r }) => {
      const d = f1(2 * r);
      return `M${f1(cx - r)} ${f1(cy)}a${f1(r)} ${f1(r)} 0 1 0 ${d} 0a${f1(r)} ${f1(r)} 0 1 0 -${d} 0Z`;
    })
    .join('');
}

export interface Bush {
  x: number;
  y: number;
  scale: number;
  /** The whole bush (dark puffs), then the lighter puffs on their top left. */
  base: string;
  light: string;
  /** Small leaves, drawn as short bent lines: in the shade and in the light. */
  leavesDark: string;
  leavesLight: string;
  /** Where its berries or tiny flowers are (some bushes). */
  spots: [number, number][];
  kind: 'plain' | 'berries' | 'flowers';
}

export interface Clump {
  x: number;
  y: number;
  scale: number;
  /** The blades in the two greens, each colour as one path. */
  dark: string;
  light: string;
  /** Seconds: every clump sways at its own moment. */
  delay: number;
}

interface Wildflower {
  x: number;
  y: number;
  color: string;
}

/** All the wildflowers as a few paths (one per colour): many flowers, few elements. */
export interface WildPaths {
  stems: string;
  petals: { color: string; d: string }[];
  middles: string;
}

export interface Patch {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  light: boolean;
}

export interface GardenArt {
  bushes: Bush[];
  clumps: Clump[];
  wild: WildPaths;
  /** One path of small blades along the top of each hill, back to front. */
  fringe: [string, string, string];
  patches: Patch[];
  fireflies: Circle[];
  /** Small marks of grass (three blades) all over each hill, back to front. */
  marks: [string, string, string];
  /** Tiny trees on the nearer far hill, in the units of the far picture. */
  farTrees: string;
  /** Small still stars, in the units of the sky (400 wide; on a wide screen it goes on to both sides). */
  farStars: string;
}

const WILDFLOWER_COLORS = ['#fffdf2', '#ffe27a', '#ffc2d1', '#d9d2ff'];
/** Where bushes stand along the back hill, and what grows on them. */
const BUSHES: [number, Bush['kind']][] = [
  [0.06, 'plain'],
  [0.1, 'flowers'],
  [0.3, 'berries'],
  [0.5, 'plain'],
  [0.53, 'plain'],
  [0.74, 'flowers'],
  [0.9, 'plain'],
];

function makeBush(R: () => number, x: number, y: number, scale: number, kind: Bush['kind']): Bush {
  const n = 4 + Math.floor(R() * 2);
  const base: Circle[] = [];
  const light: Circle[] = [];
  const spots: [number, number][] = [];
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1) - 0.5;
    const px = t * 9 + (R() - 0.5) * 1.2;
    const r = 2.6 + R() * 1.4 - Math.abs(t) * 1.6;
    const py = -r * 0.75 - (0.5 - Math.abs(t)) * 4.6;
    base.push({ cx: px, cy: py, r });
    light.push({ cx: px - r * 0.28, cy: py - r * 0.32, r: r * 0.62 });
  }
  if (kind !== 'plain') {
    for (let j = 0; j < 5; j++) {
      spots.push([Number(((R() - 0.5) * 9).toFixed(1)), Number((-1.5 - R() * 5).toFixed(1))]);
    }
  }
  return {
    x,
    y,
    scale,
    base: discs(base),
    light: discs(light),
    spots,
    kind,
    leavesDark: base
      .map(
        ({ cx, cy, r }) =>
          `M${f1(cx + r * 0.2)} ${f1(cy + r * 0.5)}q${f1(r * 0.4)} ${f1(r * 0.05)} ${f1(r * 0.55)} ${f1(-r * 0.4)}`,
      )
      .join(''),
    leavesLight: light
      .map(
        ({ cx, cy, r }) =>
          `M${f1(cx - r * 0.55)} ${f1(cy)}q${f1(r * 0.05)} ${f1(-r * 0.5)} ${f1(r * 0.6)} ${f1(-r * 0.6)}`,
      )
      .join(''),
  };
}

/** Every second wildflower gets two neighbours, so they grow in small groups. */
function makeWild(flowers: Wildflower[]): WildPaths {
  const all = flowers.flatMap((f, i) =>
    i % 2 ? [f] : [f, { ...f, x: f.x - 3.6, y: f.y + 1.5 }, { ...f, x: f.x + 2.9, y: f.y + 2.3 }],
  );
  const petalsOf = ({ x, y }: Wildflower) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
      return [
        Number((x + Math.cos(a) * 0.85).toFixed(2)),
        Number((y + Math.sin(a) * 0.85).toFixed(2)),
      ];
    });
  return {
    stems: all
      .map((f) => `M${f1(f.x)} ${f1(f.y + 3.4)}V${f1(f.y)}M${f1(f.x)} ${f1(f.y + 2.9)}l1.3-.9`)
      .join(''),
    petals: WILDFLOWER_COLORS.map((color) => ({
      color,
      d: dots(all.filter((f) => f.color === color).flatMap(petalsOf)),
    })),
    middles: dots(all.map((f) => [Number(f1(f.x)), Number(f1(f.y))])),
  };
}

/** A band along the top of a hill, `depth` units high: the light falls on it. */
export function hillLight(hill: number, depth: number): string {
  const [, y0 = 0, cx = 0, cy = 0, x1 = 0, y1 = 0, , y2 = 0] = HILL_POINTS[hill] ?? [];
  // forward along the top (HILLS), then back along the same curve `depth` lower
  return (
    `${HILLS[hill]}V${y2 + depth}Q${2 * x1 - cx} ${2 * y1 - cy + depth} ${x1} ${y1 + depth}` +
    `Q${cx} ${cy + depth} 0 ${y0 + depth}Z`
  );
}

/** Marks of grass below the top of each hill. Their own random sequence: the rest stays where it was. */
function makeMarks(hills: readonly ((fraction: number) => Point)[]): [string, string, string] {
  const R = random(29);
  return hills.map((hill, i) => {
    let d = '';
    for (let n = 0; n < 46; n++) {
      const q = hill((n + R()) / 46);
      const y = q.y + 5 + R() * (i === 2 ? 40 : 30);
      const h = 1.5 + R() * 1.3;
      d += `M${f1(q.x - 1.1)} ${f1(y - h * 0.8)}L${f1(q.x - 0.2)} ${f1(y)}L${f1(q.x + 0.1)} ${f1(y - h * 1.3)}M${f1(q.x + 0.2)} ${f1(y)}L${f1(q.x + 1.2)} ${f1(y - h * 0.7)}`;
    }
    return d;
  }) as [string, string, string];
}

/** A place on the nearer far hill: `part` is one of its four curves, `t` (0..1) the way along it. */
function onFarHill(part: number, t: number): Point {
  // the numbers of the path: x and y of the start, then of a control point and an end for every curve
  const numbers = (FAR_HILLS[1].match(/\d+/g) ?? []).map(Number);
  const [x0 = 0, y0 = 0, cx = 0, cy = 0, x1 = 0, y1 = 0] = numbers.slice(part * 4);
  return quad({ x: x0, y: y0 }, { x: cx, y: cy }, { x: x1, y: y1 }, t);
}

/** The part of the hill, the place on it (0..1), the height of the tree; odd ones are firs. */
const FAR_TREES: readonly (readonly [number, number, number])[] = [
  [0, 0.2, 9],
  [0, 0.27, 12],
  [0, 0.33, 8],
  [0, 0.7, 10],
  [0, 0.76, 13],
  [1, 0.36, 9],
  [1, 0.43, 12],
  [1, 0.5, 10],
  [1, 0.8, 9],
  [2, 0.24, 10],
  [2, 0.3, 13],
  [2, 0.36, 9],
  [2, 0.66, 12],
  [2, 0.72, 9],
  [3, 0.3, 9],
  [3, 0.36, 12],
  [3, 0.42, 9],
  [3, 0.74, 11],
];

function makeFarTrees(): string {
  return FAR_TREES.map(([part, t, h], i) => {
    const { x, y } = onFarHill(part, t);
    if (i % 2) {
      // a fir: two triangles
      return (
        `M${f1(x)} ${f1(y - h)}L${f1(x + 3.4)} ${f1(y - h * 0.42)}H${f1(x - 3.4)}Z` +
        `M${f1(x)} ${f1(y - h * 0.7)}L${f1(x + 4.6)} ${f1(y + 1)}H${f1(x - 4.6)}Z`
      );
    }
    // a round tree on a short trunk
    const r = h * 0.42;
    return (
      `M${f1(x + 0.8)} ${f1(y + 1)}V${f1(y - h * 0.4)}H${f1(x - 0.8)}V${f1(y + 1)}Z` +
      `M${f1(x - r)} ${f1(y - h + r)}a${f1(r)} ${f1(r)} 0 1 0 ${f1(2 * r)} 0a${f1(r)} ${f1(r)} 0 1 0 ${f1(-2 * r)} 0Z`
    );
  }).join('');
}

function makeClump(R: () => number, x: number, y: number, scale: number): Clump {
  let dark = '';
  let light = '';
  for (let k = 0; k < 5; k++) {
    const bx = (k - 2) * 1.5;
    const h = 5 + R() * 4.5 - Math.abs(k - 2) * 1.2;
    const lean = (k - 2) * 1.6 + (R() - 0.5) * 1.4;
    const w = 1.3;
    const blade =
      `M${f1(bx - w / 2)} 0 Q${f1(bx + lean * 0.3)} ${f1(-h * 0.55)} ${f1(bx + lean)} ${f1(-h)} ` +
      `Q${f1(bx + lean * 0.25 + w * 0.3)} ${f1(-h * 0.5)} ${f1(bx + w / 2)} 0Z`;
    if (k % 2) light += blade;
    else dark += blade;
  }
  return { x, y, scale, dark, light, delay: -Number(f1(R() * 3)) };
}

function makeFarStars(): string {
  const R = random(5);
  return dots(
    Array.from({ length: 64 }, () => [Math.round(R() * 1040 - 470), Math.round(R() * 150)]),
  );
}

/** Builds the details of the picture; the same result on every call. */
export function makeGardenArt(): GardenArt {
  const R = random(7);
  const hills = [hillCurve(0), hillCurve(1), hillCurve(2)] as const;

  const bushes = BUSHES.map(([fraction, kind]) => {
    const q = hills[0](fraction);
    return makeBush(R, q.x, q.y + 2.2, 1.25 + R() * 0.5, kind);
  });

  const clumps: Clump[] = [];
  const wildflowers: Wildflower[] = [];
  for (const [hill, n, dy] of [
    [hills[1], 20, 12],
    [hills[2], 24, 16],
  ] as const) {
    for (let i = 0; i < n; i++) {
      const q = hill((i + R() * 0.8) / n);
      clumps.push(makeClump(R, q.x, q.y + 4 + R() * dy, 0.7 + R() * 0.6));
    }
    for (let i = 0; i < n / 2; i++) {
      const q = hill(R());
      wildflowers.push({
        x: q.x,
        y: q.y + 5 + R() * (dy + 8),
        color: WILDFLOWER_COLORS[i % 4] as string,
      });
    }
  }

  const fringe = hills.map((hill) => {
    let d = '';
    for (let step = 0; step < 223; step++) {
      const q = hill(step * 0.0045);
      const h = 1.4 + R() * 2.2;
      const lean = (R() - 0.5) * 1.4;
      d +=
        `M${f1(q.x - 0.7)} ${f1(q.y + 0.6)} L${f1(q.x + lean)} ${f1(q.y - h)} ` +
        `L${f1(q.x + 0.7)} ${f1(q.y + 0.6)}Z`;
    }
    return d;
  }) as [string, string, string];

  const patches: Patch[] = [];
  for (let i = 0; i < 14; i++) {
    const q = (i % 2 ? hills[1] : hills[2])(R());
    patches.push({
      cx: q.x,
      cy: q.y + 8 + R() * 18,
      rx: 10 + R() * 14,
      ry: 2.4 + R() * 2,
      light: i % 3 !== 0,
    });
  }

  const fireflies = Array.from({ length: 12 }, () => ({
    cx: 20 + R() * 360,
    cy: 150 + R() * 70,
    r: 1.3,
  }));

  return {
    bushes,
    clumps,
    wild: makeWild(wildflowers),
    fringe,
    patches,
    fireflies,
    marks: makeMarks(hills),
    farTrees: makeFarTrees(),
    farStars: makeFarStars(),
  };
}
