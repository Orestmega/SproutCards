import { useId, useSyncExternalStore } from 'react';
import type { DecorationId } from '../../core/gardenLife';
import { butterflyRoute } from './butterflyRoute';
import type { RouteStop } from './butterflyRoute';
import { dots } from './svgPath';

/*
 * The garden decorations (the owner's design, design/feedback/decor-demo.html and decos.js). Each one is
 * drawn in its own box (w × h) and stands on the box's bottom edge. Only small, cheap motion: the apple
 * tree sways, a bird hops on the birdhouse roof, bees fly round the hive, the pond shines, the reeds bend.
 * The style is the one of the flowers: flat colours, a thin darker outline, small details inside. Many
 * small marks of one colour are one path, so a richer picture has fewer elements.
 */

/** The size of each drawing's box. */
export const DECOR_BOX: Record<DecorationId, { w: number; h: number }> = {
  tree: { w: 64, h: 64 },
  birdhouse: { w: 40, h: 64 },
  pond: { w: 96, h: 30 },
  beehive: { w: 40, h: 48 },
  rainbow: { w: 96, h: 52 },
  butterflies: { w: 48, h: 32 },
};

/** What the decoration cards show of each drawing (with some air round it). */
const CARD_VIEW: Record<DecorationId, string> = {
  tree: '-14 -2 92 68',
  birdhouse: '-14 -2 68 68',
  pond: '-4 -14 104 52',
  beehive: '-14 -2 68 52',
  rainbow: '-2 -4 100 58',
  butterflies: '-6 -6 60 42',
};

const reducedMotion = {
  subscribe(change: () => void) {
    const query = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    query?.addEventListener?.('change', change);
    return () => query?.removeEventListener?.('change', change);
  },
  read: () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
};

/**
 * Whether the device asks for less motion. CSS stops the CSS animations by itself; the SVG animation
 * elements (bees, flying butterflies) are not drawn at all then.
 */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(reducedMotion.subscribe, reducedMotion.read, () => false);
}

function Grad({
  id,
  from,
  to,
  vertical,
}: {
  id: string;
  from: string;
  to: string;
  vertical?: boolean;
}) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={vertical ? '0' : '1'} y2={vertical ? '1' : '0'}>
      <stop offset="0" stopColor={from} />
      <stop offset="1" stopColor={to} />
    </linearGradient>
  );
}

const n2 = (n: number) => Number(n.toFixed(2));

/** Ellipses [x, y, rx, ry] as one path; with three numbers they are circles. */
function ovals(list: readonly (readonly number[])[]): string {
  return list
    .map(([x = 0, y = 0, rx = 0, ry = rx]) => {
      const half = `a${n2(rx)} ${n2(ry)} 0 1 0`;
      return `M${n2(x - rx)} ${n2(y)}${half} ${n2(2 * rx)} 0${half} ${n2(-2 * rx)} 0Z`;
    })
    .join('');
}

/** Tufts of three grass blades standing at [x, y], `h` high, as one path. */
function tufts(list: readonly (readonly number[])[]): string {
  return list
    .map(([x = 0, y = 0, h = 4]) =>
      [
        `M${n2(x - 1.6)} ${y}L${n2(x - 2.5)} ${n2(y - h * 0.62)}L${n2(x - 0.4)} ${y}Z`,
        `M${n2(x - 0.7)} ${y}L${n2(x + 0.2)} ${n2(y - h)}L${n2(x + 0.8)} ${y}Z`,
        `M${n2(x + 0.4)} ${y}L${n2(x + 2.4)} ${n2(y - h * 0.7)}L${n2(x + 1.6)} ${y}Z`,
      ].join(''),
    )
    .join('');
}

const APPLES = [
  [20, 26],
  [30, 17],
  [42, 27],
  [36, 33],
  [25, 35],
  [47, 20],
  [14, 32],
] as const;

/** The crown of the tree: the dark puffs behind, the middle green ones, the light ones on the top left. */
const CROWN = ovals([
  [32, 24, 15],
  [17, 29, 10.5],
  [47, 29, 10.5],
  [23, 16, 10],
  [41, 15, 10],
  [32, 35, 10],
]);
const CROWN_MIDDLE = ovals([
  [28, 19, 11],
  [15, 26, 7],
  [43, 24, 8],
  [21, 13, 7],
  [37, 11, 7],
]);
const CROWN_LIGHT = ovals([
  [24, 14, 5],
  [35, 8.5, 3.6],
  [13, 23, 3.4],
  [40, 20, 3.6],
]);

function Tree({ u }: { u: string }) {
  return (
    <>
      <defs>
        <Grad id={`${u}trunk`} from="#a5744a" to="#6e4626" />
      </defs>
      <ellipse cx="33" cy="61.5" rx="22" ry="2.6" fill="#1e3a12" opacity="0.2" />
      <path
        d="M28.5 62 C29.5 52 29.5 44 27.5 36 L37 36 C35 44 35 52 36 62 Z"
        fill={`url(#${u}trunk)`}
        stroke="#5a3a1c"
        strokeWidth="0.9"
      />
      <g fill="none" strokeLinecap="round">
        <path d="M28.6 62 q-3 .2 -5 -1.4 M36 62 q3 .2 5 -1.4" stroke="#6e4626" strokeWidth="1.6" />
        <path d="M31 45 Q25 40 21 33 M34 42 Q39 37 42 31" stroke="#6e4626" strokeWidth="2" />
        {/* the bark: light on the left, lines and a knot on the right */}
        <path d="M30.1 60.4C30.8 54.6 31 50.4 30.7 46.4" stroke="#c99a68" strokeWidth="0.9" />
        <path
          d="M32 60.6V55.4M32.4 52.6V47.4M33.9 57.4V51.8M34.2 48.6V45.6"
          stroke="#5a3a1c"
          strokeWidth="0.6"
          opacity="0.75"
        />
      </g>
      <g className="decor__sway">
        {/* one outline round the whole crown: the puffs cover its inner parts */}
        <path d={CROWN + CROWN_MIDDLE} fill="#3f8a2a" stroke="#2c6b20" strokeWidth="1.8" />
        <path d={CROWN} fill="#3f8a2a" />
        <path d={CROWN_MIDDLE} fill="#58a83c" />
        <path d={CROWN_LIGHT} fill="#8fd068" opacity="0.85" />
        {/* leaves in the shade, in the middle and in the light */}
        <g fill="none" strokeWidth="0.8" strokeLinecap="round">
          <path
            d="M50.2 34q2.9-.5 4.2-3.2M53 27.4q2-.8 2.5-3M45.6 37.2q2.7.5 4.8-1.1M37.4 42q2.7-.4 3.8-2.8M28 42.4q-2.3-1-2.9-3.3M31.6 43.8q1.6.4 3.1-.3M12.4 36.6q-2.6-1-3.2-3.5M19 37.6q-2.3.4-3.9-1M47.2 19q2.2-.6 2.8-2.7M47.2 11.8q1.2-1 .9-2.6"
            stroke="#2c6b20"
            opacity="0.8"
          />
          <path
            d="M31 27q3-.2 4.5-2.6M24.4 28.4q-2.6-.6-3.4-2.9M34 21.4q2.2-.4 3-2.3M27.6 23.4q1.9.6 3.5-.5M17.2 31.4q2.3-.4 3-2.5M11.2 30.6q-1.6-1.1-1.7-2.9M45.8 30q2.6-.5 3.5-2.9M39.6 29.4q-1.7-.8-2.1-2.5M27.4 10.4q1.4-.8 1.6-2.3M41 14.6q1.8-.7 1.9-2.5M17.2 18.2q-1.8-.7-2.2-2.5"
            stroke="#3b8427"
          />
          <path
            d="M22 12.2q1.8-.2 2.6-1.8M24.6 15.8q2-.3 2.7-2.1M20.8 15.6q1.5.6 2.8-.2M34.4 9.8q1.8-.2 2.4-1.8M33.4 7.2q1.2 0 1.8-1.1M12 24.4q1.8-.1 2.5-1.7M11.6 21.8q1.1 0 1.7-1M39.4 21.6q1.8-.2 2.4-1.8M38.6 18.8q1.1 0 1.7-1"
            stroke="#5fae42"
          />
        </g>
        <path
          d={ovals(APPLES.map(([x, y]) => [x, y, 2.5]))}
          fill="#e8384f"
          stroke="#a8243a"
          strokeWidth="0.5"
        />
        <g strokeLinecap="round">
          <path
            d={APPLES.map(([x, y]) => `M${x} ${n2(y - 2)}v-1.7`).join('')}
            stroke="#5a3a1c"
            strokeWidth="0.6"
          />
          <path
            d={dots(APPLES.map(([x, y]) => [n2(x - 0.8), n2(y - 0.9)]))}
            stroke="#ffd5da"
            strokeWidth="1.3"
          />
        </g>
        {/* a little leaf on every stalk */}
        <path
          d={APPLES.map(([x, y]) => `M${x} ${n2(y - 3)}q1.3-2 3.4-1.2q-1 2-3.4 1.2Z`).join('')}
          fill="#a5dc7f"
          stroke="#2c6b20"
          strokeWidth="0.4"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="45" cy="60.6" r="2" fill="#e8384f" stroke="#a8243a" strokeWidth="0.5" />
      <circle cx="20" cy="61" r="1.8" fill="#d8344a" stroke="#a8243a" strokeWidth="0.5" />
      <path
        d={dots([
          [44.4, 59.9],
          [19.4, 60.4],
        ])}
        stroke="#ffb9c1"
        strokeWidth="0.9"
        strokeLinecap="round"
      />
      <path
        d={tufts([
          [25.4, 63, 4.4],
          [38.6, 63, 4],
        ])}
        fill="#4f9a38"
      />
      <path d={tufts([[29, 63.4, 3]])} fill="#7cc25a" />
    </>
  );
}

function Birdhouse({ u }: { u: string }) {
  // a wooden house with a gable, shingled roof and a round door on a braced post, a bird on the roof
  return (
    <>
      <defs>
        <Grad id={`${u}wall`} from="#f8d79e" to="#dc9d5c" vertical />
        <Grad id={`${u}roof`} from="#f07563" to="#c23f31" vertical />
        <Grad id={`${u}pole`} from="#b07b4c" to="#6b4424" />
      </defs>
      <ellipse cx="20" cy="62.6" rx="10" ry="2" fill="#1e3a12" opacity="0.22" />
      <rect
        x="18.2"
        y="38"
        width="3.6"
        height="24.6"
        rx="0.8"
        fill={`url(#${u}pole)`}
        stroke="#5a3a1c"
        strokeWidth="0.6"
      />
      <path d="M19.2 41 V61" stroke="#e0b27f" strokeWidth="0.5" opacity="0.5" />
      <path
        d="M20 50 L13.4 41.6 M20 50 L26.6 41.6"
        stroke="#7a4d29"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path d="M17.8 57 q-3.4 -1.6 -3.2 -5 q2.8 1.2 3.2 5z" fill="#5fa543" />
      <path d="M22.2 54 q3.4 -1.4 3.6 -4.6 q-3 1 -3.6 4.6z" fill="#4f9a38" />
      <path
        d="M13 62.4 q1.4 -4 2.6 -5 M15.4 62.6 q.6 -3.4 2 -4.6 M24.6 62.6 q-.4 -3.6 -2 -5 M27 62.4 q-1 -3 -2.4 -4"
        stroke="#4f9a38"
        strokeWidth="1"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="13.2" cy="58.6" r="1.1" fill="#fff" />
      <circle cx="13.2" cy="58.6" r="0.45" fill="#ffd34d" />
      <circle cx="26.6" cy="59.4" r="1" fill="#ff9db4" />
      <rect x="9.4" y="38.6" width="21.2" height="3" rx="1" fill="#8a5a2f" />
      <path
        d="M10.4 39 V22.4 L20 13.4 L29.6 22.4 V39Z"
        fill={`url(#${u}wall)`}
        stroke="#9c6430"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M15.2 18.4 V39 M20 14 V39 M24.8 18.4 V39"
        stroke="#b77a3e"
        strokeWidth="0.6"
        opacity="0.45"
      />
      <path
        d="M10.8 22.6 L20 14 L29.2 22.6 V25.4 L20 17 L10.8 25.4Z"
        fill="#7a4d29"
        opacity="0.25"
      />
      <circle cx="20" cy="28" r="4.4" fill="#c9884a" />
      <circle cx="20" cy="28" r="3.5" fill="#3a2414" />
      <path
        d="M17.6 26.6 a3 3 0 0 1 4.2 -1.2"
        stroke="#000"
        strokeWidth="1"
        opacity="0.35"
        fill="none"
      />
      <circle cx="20" cy="34.4" r="1.15" fill="#7a4d29" />
      <path
        d="M20 21.6 c-.9 -1.3 -2.6 -.4 -1.7 .9 l1.7 1.5 1.7 -1.5 c.9 -1.3 -.8 -2.2 -1.7 -.9z"
        fill="#e8594b"
      />
      <path
        d="M3.4 24 L20 8.8 L36.6 24 L33.8 26.6 L20 13.8 L6.2 26.6Z"
        fill={`url(#${u}roof)`}
        stroke="#8c2a22"
        strokeWidth="0.9"
        strokeLinejoin="round"
      />
      <path
        d="M8.4 21 l2.4 2.2 M12.2 17.6 l2.4 2.2 M16 14.1 l2.4 2.2 M31.6 21 l-2.4 2.2 M27.8 17.6 l-2.4 2.2 M24 14.1 l-2.4 2.2"
        stroke="#8c2a22"
        strokeWidth="0.6"
        opacity="0.55"
      />
      <path
        d="M5.4 23.2 L20 9.9 L34.6 23.2"
        stroke="#fff"
        strokeWidth="0.7"
        opacity="0.35"
        fill="none"
      />
      <circle cx="20" cy="9.4" r="1.5" fill="#8c2a22" />
      <g className="decor__bird">
        <g transform="translate(28.6 14.2) rotate(-6)">
          <path d="M-3 0.4 L-6.2 -1.4 L-5.6 1.6Z" fill="#3f6fd0" />
          <ellipse cx="0" cy="0" rx="3.6" ry="3" fill="#5b8ff0" />
          <ellipse cx="0.8" cy="1" rx="2.1" ry="1.7" fill="#d6e5ff" />
          <path d="M-2.2 -.4 q1.6 -1.4 3 .2 q-1.6 1 -3 -.2z" fill="#3f6fd0" />
          <circle cx="1.9" cy="-1.1" r="0.6" fill="#1d2b3a" />
          <circle cx="2.1" cy="-1.3" r="0.2" fill="#fff" />
          <path d="M3.4 -.6 l1.8 .5 -1.8 .6z" fill="#f2a03d" />
        </g>
      </g>
    </>
  );
}

/** The stones round the pond: the big ones, and small ones in the gaps between them. */
const POND_STONES = [
  [9, 16, 3.6],
  [14, 24, 3.2],
  [26, 27.4, 3.6],
  [44, 28.4, 3.2],
  [62, 27.6, 3.6],
  [78, 24.6, 3.2],
  [87, 17, 3.4],
  [80, 9.4, 3],
  [60, 6.4, 3],
  [36, 6.2, 3.2],
  [18, 8.6, 3],
] as const;
const POND_PEBBLES = [
  [10.4, 20.4, 2.3],
  [20, 26.2, 2.4],
  [35, 28.3, 2.5],
  [53.2, 28.4, 2.5],
  [70.4, 26.6, 2.4],
  [84, 21.4, 2.3],
  [85, 12.8, 2.1],
  [70.4, 7.4, 2.3],
  [48.2, 5.7, 2.3],
  [26.8, 6.9, 2.3],
  [12.2, 11.8, 2.2],
] as const;

const POND_WATER =
  'M12 17.6 C11 10.6 28 8 48 8.4 C69 8.8 86 11 84.6 17.8 C83 24 63 26.2 46 26 C27 25.8 13 24 12 17.6Z';

/** A lily pad: a flat round leaf with a notch towards `turn` degrees, and its veins. */
function lilyPad(x: number, y: number, rx: number, ry: number, turn: number) {
  const at = (angle: number, k = 1) => {
    const a = ((turn + angle) * Math.PI) / 180;
    return `${n2(x + Math.cos(a) * rx * k)} ${n2(y + Math.sin(a) * ry * k)}`;
  };
  return {
    leaf: `M${x} ${y}L${at(20)}A${rx} ${ry} 0 1 1 ${at(-20)}Z`,
    veins: [70, 125, 180, 235, 290].map((angle) => `M${x} ${y}L${at(angle, 0.76)}`).join(''),
  };
}
const PADS = [lilyPad(63.4, 17.4, 4.6, 2.5, -40), lilyPad(71.6, 21.4, 3.5, 1.9, 200)];

function Pond({ u }: { u: string }) {
  return (
    <>
      <defs>
        {/* the water mirrors the sky of the garden (plain blue outside it) */}
        <linearGradient id={`${u}water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--g-s2, #bfe6ff)' }} />
          <stop offset="1" style={{ stopColor: 'var(--g-s1, #7fc8ff)' }} />
        </linearGradient>
      </defs>
      <path
        d="M8 18 C6 9 26 5 48 5.5 C72 6 92 9 89 18 C87 26 64 29 46 28.6 C24 28.4 10 26 8 18Z"
        fill="#8f938b"
        stroke="#6d7169"
        strokeWidth="0.8"
      />
      <path d={POND_WATER} fill="#3f8fc4" />
      <path d={POND_WATER} fill={`url(#${u}water)`} style={{ opacity: 'var(--g-mirror, 0.6)' }} />
      <g fill="none" strokeLinecap="round">
        {/* the shade under the far shore, the light on the water behind it, still ripples */}
        <path
          d="M12.6 16.4C14.4 10.8 30 8.8 48 9.2C67 9.6 82.6 11.4 84 16.8"
          stroke="#235f8c"
          strokeWidth="1.3"
          opacity="0.4"
        />
        <path d="M20 13.6C30 11.2 50 10.8 70 12.2" stroke="#fff" strokeWidth="1" opacity="0.4" />
        <path
          d="M21 18.4h6.6M24.4 20.5h3.6M41 22.8h9M46 24.5h4.6M72 15h5M38 17.4h4"
          stroke="#fff"
          strokeWidth="0.6"
          opacity="0.4"
        />
      </g>
      {/* every stone: a dark underside, the stone, its light top */}
      <path
        d={ovals(
          [...POND_PEBBLES, ...POND_STONES].map(([x, y, r]) => [x, y + r * 0.2, r, r * 0.62]),
        )}
        fill="#7d8279"
        stroke="#6d7169"
        strokeWidth="0.5"
      />
      <path
        d={ovals(POND_PEBBLES.map(([x, y, r]) => [x, y - r * 0.06, r * 0.92, r * 0.54]))}
        fill="#9da198"
      />
      <path
        d={ovals(POND_STONES.map(([x, y, r]) => [x, y - r * 0.06, r * 0.95, r * 0.56]))}
        fill="#a9ada4"
      />
      <path
        d={ovals(
          [...POND_PEBBLES, ...POND_STONES].map(([x, y, r]) => [
            x - r * 0.17,
            y - r * 0.24,
            r * 0.55,
            r * 0.27,
          ]),
        )}
        fill="#cfd3ca"
      />
      <g className="decor__shine">
        <path
          d="M30 15 h9 M52 20 h7"
          stroke="#fff"
          strokeWidth="0.9"
          strokeLinecap="round"
          opacity="0.7"
        />
      </g>
      <path
        d={PADS.map((pad) => pad.leaf).join('')}
        fill="#58a83c"
        stroke="#2f7a22"
        strokeWidth="0.5"
        strokeLinejoin="round"
      />
      <path
        d={PADS.map((pad) => pad.veins).join('')}
        stroke="#8fd068"
        strokeWidth="0.4"
        strokeLinecap="round"
      />
      {/* the water lily: petals from the back to the front */}
      <g stroke="#cf5a7c" strokeWidth="0.35" strokeLinejoin="round">
        <path
          d="M62.4 16.6C60.2 16.7 58.9 15.5 58.7 14C60.5 13.9 61.9 15 62.4 16.6ZM62.4 16.6C64.6 16.7 65.9 15.5 66.1 14C64.3 13.9 62.9 15 62.4 16.6Z"
          fill="#ffc9d6"
        />
        <path
          d="M62.4 16.6C60.3 15.8 59.9 13.8 60.5 12.4C62 13.2 62.7 14.9 62.4 16.6ZM62.4 16.6C64.5 15.8 64.9 13.8 64.3 12.4C62.8 13.2 62.1 14.9 62.4 16.6Z"
          fill="#ffabbf"
        />
        <path
          d="M62.4 16.6C61.2 14.9 61.3 13 62.4 11.7C63.5 13 63.6 14.9 62.4 16.6Z"
          fill="#ff8fa8"
        />
      </g>
      <g className="decor__reed">
        {/* long leaves behind the reeds */}
        <path
          d="M11.4 21.6C10.4 14.6 12.6 8.8 17 5.4C15 10.4 14 15.6 13.4 21.6ZM9 21.8C8.2 16.4 5.8 11.6 2 8.4C3 13.4 5.2 18 7.4 21.8Z"
          fill="#5fa543"
          stroke="#3b7d28"
          strokeWidth="0.4"
          strokeLinejoin="round"
        />
        <path
          d="M12.6 21.6V2.6M9.8 21.6V1M7 21.6V3.6"
          stroke="#4f7a32"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <g fill="#7a4f24" stroke="#573511" strokeWidth="0.4">
          <rect x="11.6" y="5" width="2" height="5.2" rx="1" />
          <rect x="8.8" y="3.4" width="2" height="5.2" rx="1" />
          <rect x="6" y="6" width="2" height="5" rx="1" />
        </g>
        <path
          d="M12.2 6.2V8.6M9.4 4.6V7M6.6 7.2V9.4"
          stroke="#b58449"
          strokeWidth="0.45"
          strokeLinecap="round"
        />
        <path d="M10.4 22C10.2 18 11.2 14.6 14 12.4C13 15.8 12.6 18.8 12.4 22Z" fill="#7cc25a" />
      </g>
      {/* grass between the stones and at the feet of the reeds */}
      <path
        d={tufts([
          [9.6, 23, 4.4],
          [31, 30, 3.6],
          [82.6, 25.6, 4.4],
          [90, 20.4, 4],
        ])}
        fill="#4f9a38"
      />
      <path
        d={tufts([
          [6.4, 22, 3.4],
          [57.4, 30.4, 3.2],
          [86, 24.2, 3.4],
        ])}
        fill="#7cc25a"
      />
    </>
  );
}

/** Two bees fly loops round the hive (SVG animation along a path; not drawn when motion is reduced). */
const BEE_PATHS = [
  ['M20 37 C27 34 40 31 44 23 C48 15 37 10 31 16 C25 22 35 30 25 35 C23 36 21.5 37 20 37', 7, 0],
  ['M20 37 C13 33 1 31 -3 22 C-6 14 4 9 9 15 C14 21 6 30 15 35 C17.5 36 19 37 20 37', 8.6, 3.4],
] as const;

function Beehive({ u, still }: { u: string; still: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id={`${u}hive`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="1" stopColor="#e0a526" />
        </linearGradient>
        <Grad id={`${u}stand`} from="#a5744a" to="#6e4626" />
      </defs>
      <ellipse cx="20" cy="46.6" rx="13" ry="1.6" fill="#1e3a12" opacity="0.2" />
      <path
        d="M8.5 46.6 V38.4 H31.5 V46.6Z"
        fill={`url(#${u}stand)`}
        stroke="#5a3a1c"
        strokeWidth="0.7"
        strokeLinejoin="round"
      />
      <path
        d="M14.2 41V46.2M20 41.2V46.2M25.8 41V46.2"
        stroke="#5a3a1c"
        strokeWidth="0.5"
        strokeLinecap="round"
        opacity="0.7"
      />
      <ellipse
        cx="20"
        cy="38.4"
        rx="11.5"
        ry="2.2"
        fill="#c49a63"
        stroke="#8a5a2f"
        strokeWidth="0.7"
      />
      <ellipse cx="20" cy="38.4" rx="6" ry="1.1" fill="none" stroke="#9c6430" strokeWidth="0.5" />
      <path
        d="M9 38 Q8.4 13 20 9 Q31.6 13 31 38Z"
        fill={`url(#${u}hive)`}
        stroke="#b8860b"
        strokeWidth="1"
      />
      <path
        d="M9.4 32 Q20 35 30.6 32 M9.8 25.6 Q20 28.6 30.2 25.6 M11.6 19.2 Q20 22 28.4 19.2 M14.6 13.6 Q20 15.6 25.4 13.6"
        stroke="#c58f12"
        strokeWidth="1"
        fill="none"
      />
      <path
        d="M24.6 14.8Q28.2 20.5 28.9 36.2"
        stroke="#b97f0c"
        strokeWidth="1.6"
        opacity="0.35"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M14 34.6V36.4M19 35.4V36.6M25.6 34.8V36.4M13.4 28.4V30.8M18 29.4V31.8M23.4 29.4V31.8M27.4 28.4V30.6M15.6 22.4V24.8M20.6 23.2V25.4M25 22.6V24.8M18 16.8V18.8M22.6 16.8V18.8"
        stroke="#c58f12"
        strokeWidth="0.55"
        strokeLinecap="round"
        opacity="0.75"
      />
      <path
        d="M13.6 30 Q13 20 17 14"
        stroke="#fff6d0"
        strokeWidth="1.6"
        opacity="0.6"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M16.6 38 a3.4 3 0 0 1 6.8 0z"
        fill="#4a2e1a"
        stroke="#a87410"
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <path
        d={tufts([
          [7.6, 47.4, 4.6],
          [32.4, 47.4, 4.2],
        ])}
        fill="#4f9a38"
      />
      <g strokeLinecap="round">
        <path d="M4.6 47.4V44M35.8 47.4V44.6" stroke="#4f9a38" strokeWidth="0.6" />
        <path
          d={dots([
            [4.6, 43.4],
            [35.8, 44],
          ])}
          stroke="#fff"
          strokeWidth="2.4"
        />
        <path
          d={dots([
            [4.6, 43.4],
            [35.8, 44],
          ])}
          stroke="#ffd34d"
          strokeWidth="1"
        />
      </g>
      {!still &&
        BEE_PATHS.map(([path, dur, begin]) => (
          <g key={path} className="decor__bee">
            <g opacity="0">
              <animate
                attributeName="opacity"
                dur={`${dur}s`}
                begin={`${begin}s`}
                repeatCount="indefinite"
                values="0;1;1;0"
                keyTimes="0;.06;.9;1"
              />
              <animateMotion
                dur={`${dur}s`}
                begin={`${begin}s`}
                repeatCount="indefinite"
                path={path}
                rotate="auto"
                calcMode="spline"
                keyTimes="0;1"
                keySplines=".3 0 .7 1"
              />
              <g className="decor__buzz">
                <ellipse rx="2.4" ry="1.6" fill="#ffc83d" stroke="#6b4a10" strokeWidth="0.35" />
                <path d="M-.7 -1.5 v3 M.8 -1.5 v3" stroke="#2a1d1a" strokeWidth="0.6" />
                <circle cx="2.1" cy="-0.2" r="0.55" fill="#2a1d1a" />
                <g className="decor__bee-wing">
                  <ellipse cx="-0.3" cy="-1.9" rx="1.5" ry="0.9" fill="#fff" />
                  <ellipse cx="0.9" cy="-1.7" rx="1.1" ry="0.7" fill="#fff" opacity="0.8" />
                </g>
              </g>
            </g>
          </g>
        ))}
    </>
  );
}

const RAINBOW = ['#ff6b6b', '#ffa94d', '#ffe24d', '#6fd45a', '#4fa6ff', '#a678e3'];

function Rainbow({ u }: { u: string }) {
  return (
    <>
      {/* the bands fade out towards the clouds at their feet */}
      <defs>
        <linearGradient id={`${u}fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.72" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${u}mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="96" height="52">
          <rect width="96" height="52" fill={`url(#${u}fade)`} />
        </mask>
      </defs>
      <g mask={`url(#${u}mask)`} fill="none" opacity="0.8">
        {/* a soft pale edge round the bands; it stays inside the box (43 + 5 = 48, half of its width) */}
        <path d="M5 52 A43 43 0 0 1 91 52" stroke="#fff" strokeWidth="10" opacity="0.1" />
        <path d="M5 52 A43 43 0 0 1 91 52" stroke="#fff" strokeWidth="6" opacity="0.14" />
        {RAINBOW.map((color, i) => {
          const r = 42 - i * 3.4;
          return (
            <path
              key={color}
              d={`M${6 + i * 3.4} 52 A${r} ${r} 0 0 1 ${90 - i * 3.4} 52`}
              stroke={color}
              strokeWidth="3.6"
            />
          );
        })}
      </g>
      {[10, 86].map((x) => (
        <g key={x} opacity="0.94">
          <path
            d={`${ovals([
              [x - 5, 48, 4],
              [x, 45, 5],
              [x + 5, 48, 4],
            ])}M${x - 7} 48a2 2 0 0 0 0 4h14a2 2 0 0 0 0-4Z`}
            style={{ fill: 'var(--g-cloud, #fff)' }}
          />
          <path
            d={`M${x - 8.6} 49.4Q${x} 51.6 ${x + 8.6} 49.4A2 2 0 0 1 ${x + 7} 52H${x - 7}A2 2 0 0 1 ${x - 8.6} 49.4Z`}
            style={{ fill: 'var(--g-cloudB, #dcecf7)' }}
          />
        </g>
      ))}
    </>
  );
}

/** One wing (the other is its mirror). */
function Wing({ c1, c2, spots = true }: { c1: string; c2: string; spots?: boolean }) {
  return (
    <>
      <path
        d="M0 0 C-5 -9 -12 -8 -11 -2 C-10 1.4 -4 1 0 0Z"
        fill={c1}
        stroke="#5c3a52"
        strokeWidth="0.55"
      />
      <path
        d="M0 .4 C-4 2 -8 7 -4.6 7.6 C-2 8 -.6 4 0 .4Z"
        fill={c2}
        stroke="#5c3a52"
        strokeWidth="0.55"
      />
      <path
        d="M-1.2 -1C-3.6 -3.6 -6 -5.6 -8.6 -6.2M-1.6 -.3C-4.4 -1 -6.8 -1.2 -9.4 -.6M-1.2 1.6C-2.8 3.2 -4 4.8 -4.7 6.4"
        fill="none"
        stroke="#5c3a52"
        strokeWidth="0.35"
        strokeLinecap="round"
        opacity="0.4"
      />
      <circle cx="-7" cy="-3.4" r="1.2" fill="#fff" opacity="0.8" />
      {spots && <circle cx="-3.6" cy="4.4" r="0.8" fill="#fff" opacity="0.7" />}
    </>
  );
}

function Body() {
  return (
    <>
      <ellipse rx="0.95" ry="4.5" cy="1" fill="#3a2a2a" />
      <path
        d="M-.3 -3 q-1.4 -3 -2.8 -3.6 M.3 -3 q1.4 -3 2.8 -3.6"
        stroke="#3a2a2a"
        strokeWidth="0.5"
        fill="none"
      />
    </>
  );
}

/** Two butterflies resting in the air, slowly opening and closing their wings (cards, still garden). */
function RestingButterflies() {
  return (
    <>
      {(
        [
          [14, 18, '#ff9db4', '#ffc2d1', 1, 0.1],
          [35, 11, '#8fb4ff', '#c3d6ff', 0.8, 0],
        ] as const
      ).map(([x, y, c1, c2, scale, delay]) => (
        <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
          <g className="decor__flap" style={{ animationDelay: `-${delay}s` }}>
            <Wing c1={c1} c2={c2} />
          </g>
          <g transform="scale(-1 1)">
            <g className="decor__flap" style={{ animationDelay: `-${delay}s` }}>
              <Wing c1={c1} c2={c2} />
            </g>
          </g>
          <Body />
        </g>
      ))}
    </>
  );
}

/**
 * A decoration drawn in its own box (DECOR_BOX). `still`: no SVG animation elements (motion reduced).
 * Gradient ids are made unique, since the same decoration can be on the page twice (garden and card).
 */
export function DecorationArt({ id, still = false }: { id: DecorationId; still?: boolean }) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  switch (id) {
    case 'tree':
      return <Tree u={u} />;
    case 'birdhouse':
      return <Birdhouse u={u} />;
    case 'pond':
      return <Pond u={u} />;
    case 'beehive':
      return <Beehive u={u} still={still} />;
    case 'rainbow':
      return <Rainbow u={u} />;
    case 'butterflies':
      return <RestingButterflies />;
  }
}

/** A decoration as an icon for its card. */
export function DecorationIcon({ id, size = 48 }: { id: DecorationId; size?: number }) {
  const still = useReducedMotion();
  return (
    <svg
      className="decor"
      width={Math.round(size * 1.55)}
      height={size}
      viewBox={CARD_VIEW[id]}
      preserveAspectRatio="xMidYMax meet"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <DecorationArt id={id} still={still} />
    </svg>
  );
}

/** One butterfly following its route: a flight path, a wing beat and a bob on the same timeline. */
function FlyingButterfly({
  c1,
  c2,
  scale,
  stops,
  speed,
}: {
  c1: string;
  c2: string;
  scale: number;
  stops: readonly RouteStop[];
  speed: number;
}) {
  const route = butterflyRoute(stops, speed);
  const timing = { dur: `${route.dur}s`, repeatCount: 'indefinite', calcMode: 'spline' } as const;
  const wing = (
    <animateTransform
      attributeName="transform"
      type="scale"
      values={route.wing.values}
      keyTimes={route.wing.keyTimes}
      keySplines={route.wing.keySplines}
      {...timing}
    />
  );
  return (
    <g className="decor__butterfly">
      <g>
        <animateMotion
          path={route.path}
          keyPoints={route.keyPoints}
          keyTimes={route.keyTimes}
          keySplines={route.keySplines}
          {...timing}
        />
        <g>
          <animateTransform
            attributeName="transform"
            type="translate"
            values={route.bob.values}
            keyTimes={route.bob.keyTimes}
            keySplines={route.bob.keySplines}
            {...timing}
          />
          <g transform={`scale(${scale})`}>
            <g>
              {wing}
              <Wing c1={c1} c2={c2} spots={false} />
            </g>
            <g transform="scale(-1 1)">
              <g>
                {wing}
                <Wing c1={c1} c2={c2} spots={false} />
              </g>
            </g>
            <Body />
          </g>
        </g>
      </g>
    </g>
  );
}

export interface ButterflyPlans {
  pink: readonly RouteStop[];
  blue: readonly RouteStop[];
}

/** The two garden butterflies, flying across the whole picture (garden units, 400 × 240). */
export function ButterflyFlight({ plans }: { plans: ButterflyPlans }) {
  return (
    <>
      <FlyingButterfly c1="#ff9db4" c2="#ffc2d1" scale={0.5} stops={plans.pink} speed={19} />
      <FlyingButterfly c1="#8fb4ff" c2="#c3d6ff" scale={0.42} stops={plans.blue} speed={17} />
    </>
  );
}
