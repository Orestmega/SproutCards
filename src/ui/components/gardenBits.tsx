import type { CSSProperties } from 'react';
import { LEAF, LEAF_LIGHT, STEM } from './plantParts';
import { dots } from './svgPath';

/*
 * Small things that stand or lie in the grass of the garden: stones, mushrooms, the watering can, and the
 * dug bed that waits for the first flower. Flat colours with thin darker lines, like the flowers.
 */

/** Three blades of grass that hide the foot of a thing, so it stands in the grass and not on it. */
function Blades({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${scale})`}
      d="M-2.4 .6L-3.4 -2.6L-1 .4L-.4 -4.4L.7 .5L2.4 -2.8L2 .7Z"
      style={{ fill: 'var(--g-blade2)' }}
    />
  );
}

/** A big stone and a small one, with a light top, a crack and a little moss. */
export function Stones({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeLinejoin="round">
      <ellipse cx="3" cy="3" rx="13" ry="2.4" fill="#1e3a12" opacity="0.18" />
      <g stroke="#6d7672" strokeWidth="0.7">
        <path
          d="M8.2 3.4C7.4 1.4 8.6 -.8 11 -1.2C13.6 -1.6 15.6 .2 15.4 2.2C15.3 3.2 14.6 3.6 13.6 3.6Z"
          fill="#8b9491"
        />
        <path
          d="M-6.6 3.4C-8.2 .8 -6.4 -3.4 -2.6 -4.4C1.6 -5.4 6.2 -3.2 7 .2C7.4 2.2 6.6 3.6 5 3.6Z"
          fill="#9aa3a0"
        />
      </g>
      <path
        d="M-5.6 -.4C-4.8 -2.6 -2.4 -3.8 .4 -3.7C2 -3.6 3.4 -3 4.2 -2.2C1.4 -2.8 -3 -2.4 -5.6 -.4ZM9.4 .4C9.8 -.4 11.4 -.7 12.8 -.2C11.4 -.1 10.2 0 9.4 .4Z"
        fill="#cdd4d1"
      />
      <path
        d="M3.4 -2.2L2.5 -1.2L3.3 -.3L2.4 .8M-2.6 1.6L-1.6 1.1"
        fill="none"
        stroke="#7b8480"
        strokeWidth="0.6"
        strokeLinecap="round"
      />
      <path
        d={dots([
          [-4, 1.4],
          [-2.8, 2.2],
          [-4.9, 2.4],
          [12.6, 2.2],
        ])}
        style={{ stroke: 'var(--g-blade1)' }}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <Blades x={-7} y={3.4} />
      <Blades x={7.6} y={4} scale={0.9} />
    </g>
  );
}

function Mushroom({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`} strokeLinejoin="round">
      <path
        d="M-1.1 -3.6C-.9 -2 -1.2 -.8 -1.6 .4C-.6 .9 .6 .9 1.6 .4C1.2 -.8 .9 -2 1.1 -3.6Z"
        fill="#f3e6cf"
        stroke="#b79d74"
        strokeWidth="0.5"
      />
      <path
        d="M-4.4 -3.6C-4.4 -6.6 -2.4 -8.2 0 -8.2C2.4 -8.2 4.4 -6.6 4.4 -3.6C2.8 -2.8 -2.8 -2.8 -4.4 -3.6Z"
        fill="#e2564b"
        stroke="#a93328"
        strokeWidth="0.6"
      />
      <path
        d="M-3.2 -5C-2.8 -6.4 -1.8 -7.2 -.4 -7.3"
        fill="none"
        stroke="#ff9185"
        strokeWidth="0.7"
        strokeLinecap="round"
      />
      <path
        d={dots([
          [-1.4, -5],
          [1.5, -6.2],
          [2.6, -4.3],
          [0.4, -4.2],
        ])}
        stroke="#fff6ea"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </g>
  );
}

/** Two mushrooms side by side. */
export function Mushrooms({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse cx="2.6" cy="1" rx="8" ry="1.6" fill="#1e3a12" opacity="0.18" />
      <Mushroom x={0} y={0} />
      <Mushroom x={6.4} y={1.6} scale={0.68} />
      <Blades x={3.2} y={2} scale={0.8} />
      <Blades x={-3} y={1.2} scale={0.7} />
    </g>
  );
}

/** The watering can, in a 48 × 48 box (the garden screen shows it big, the first bed small). */
export function WateringCanArt() {
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d="M11 19C11.5 9.5 25.5 9 28 19" fill="none" stroke="#2d6fb8" strokeWidth="2.6" />
      <path d="M12.6 15.4C14.4 11.6 22 11 25.4 15" fill="none" stroke="#8cc6ff" strokeWidth="0.8" />
      <path
        d="M29 27L40.4 14.6L43.6 17.4L29.4 34Z"
        fill="#4fa6ff"
        stroke="#2d6fb8"
        strokeWidth="1.5"
      />
      <path d="M31 27.4L40.6 17" fill="none" stroke="#a6d4ff" strokeWidth="1" />
      <path
        d="M37.8 12.6L45.6 19.2C46.8 17.6 46.2 14.8 44 13C41.8 11.2 39.2 11.2 37.8 12.6Z"
        fill="#8cc6ff"
        stroke="#2d6fb8"
        strokeWidth="1.4"
      />
      <path
        d={dots([
          [41, 13.6],
          [43, 14.6],
          [44.6, 16.4],
          [42.4, 16],
        ])}
        stroke="#2d6fb8"
        strokeWidth="1"
      />
      <path
        d="M8 19H31L29.4 39.4C29.3 40.6 28.6 41 27.6 41H11.4C10.4 41 9.7 40.6 9.6 39.4Z"
        fill="#4fa6ff"
        stroke="#2d6fb8"
        strokeWidth="1.5"
      />
      <path
        d="M8.8 24.4C14 26 25 26 30.4 24.4L30.1 28.2C25 29.8 14.4 29.8 9.1 28.2Z"
        fill="#8cc6ff"
      />
      <path
        d="M9.4 34.4C14 36 25 36 29.6 34.4L29.4 38.8C29.3 40 28.6 40.4 27.6 40.4H11.4C10.4 40.4 9.8 40 9.7 38.8Z"
        fill="#2d6fb8"
        opacity="0.25"
      />
      <path d="M12 22.4L12.9 35" fill="none" stroke="#d4eaff" strokeWidth="1.4" />
      <ellipse
        cx="19.5"
        cy="19"
        rx="11.5"
        ry="2"
        fill="#2f7fd0"
        stroke="#2d6fb8"
        strokeWidth="1.2"
      />
    </g>
  );
}

/** A seedling with two leaves; `delay` (s) so the three of them do not sway in step. */
function Seedling({ x, delay }: { x: number; delay: number }) {
  return (
    <g transform={`translate(${x} -6.5)`} strokeLinejoin="round" strokeLinecap="round">
      <g className="garden__tuft" style={{ animationDelay: `${-delay}s` }}>
        <path d="M0 .6V-6" stroke={STEM} strokeWidth="1.5" />
        <g stroke={STEM} strokeWidth="0.5">
          <path d="M0 -4.6C1.6 -8.6 5.4 -9 7 -7.2C5.2 -4.4 2 -3.8 0 -4.6Z" fill={LEAF} />
          <path d="M0 -3.8C-1.6 -7.6 -5.2 -7.8 -6.8 -6C-5 -3.4 -2 -3 0 -3.8Z" fill={LEAF_LIGHT} />
        </g>
        <path
          d="M1.2 -5.2C2.6 -6.2 4 -6.8 5.6 -7M-1.2 -4.3C-2.6 -5.2 -3.8 -5.7 -5.4 -5.9"
          fill="none"
          stroke={STEM}
          strokeWidth="0.4"
        />
      </g>
    </g>
  );
}

const pathFill: CSSProperties = { fill: 'var(--g-path)' };

/** Home before the first flower: a dug bed with seedlings and a watering can, a sign, stones, mushrooms. */
export function StartBed() {
  return (
    <g className="garden__bed">
      <path
        d="M120 240 Q140 222 178 214 Q214 207 226 196 L238 199 Q228 214 192 222 Q156 230 146 240Z"
        style={pathFill}
        opacity="0.6"
      />
      {/* pebbles on the path and grass along its edges */}
      <path
        d={dots([
          [140, 236],
          [152, 229],
          [166, 224],
          [180, 219],
          [196, 216],
          [210, 211],
          [222, 204],
          [146, 230],
          [205, 214.6],
        ])}
        stroke="#fff4d6"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.5"
      />
      <Blades x={150} y={224.6} />
      <Blades x={189} y={211.6} scale={0.9} />
      <Blades x={174} y={226.8} />
      <Blades x={216} y={213.4} scale={0.9} />
      <g transform="translate(66 204) scale(0.92)" strokeLinejoin="round">
        <ellipse cx="0" cy="7" rx="38" ry="4" fill="#1e3a12" opacity="0.18" />
        <path d="M-33 -4Q0 -11 33 -4Z" fill="#6e4b30" stroke="#54371f" strokeWidth="0.8" />
        <path
          d={dots([
            [-26, -5.2],
            [-11, -6.6],
            [-5, -5.4],
            [9, -6.6],
            [13, -5.2],
            [26, -5.2],
          ])}
          stroke="#a57a55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
        <Seedling x={-18} delay={0} />
        <Seedling x={0} delay={0.8} />
        <Seedling x={18} delay={1.6} />
        {/* the wooden box: two boards, their grain, a lighter edge and nails */}
        <path d="M-34 -4H34L31 6H-31Z" fill="#b97a44" stroke="#7a4f24" strokeWidth="1.2" />
        <path d="M-34 -4H34L33.4 -2.2H-33.4Z" fill="#dba56c" />
        <path
          d="M-32.4 1H32.4M-28 -.6H-14M-6 -.8H8M14 -.5H27M-26 3.4H-12M-4 3.8H12M18 3.3H26"
          stroke="#8f5a2b"
          strokeWidth="0.6"
          strokeLinecap="round"
        />
        <path
          d={dots([
            [-30.6, -0.6],
            [30.6, -0.6],
            [-29.4, 3.6],
            [29.4, 3.6],
          ])}
          stroke="#6b4320"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
        <Blades x={-32} y={6.6} />
        <Blades x={20} y={7} scale={0.9} />
        <g transform="translate(34.5 -11.6) scale(0.45)">
          <WateringCanArt />
        </g>
      </g>
      {/* a sign with a seedling */}
      <g transform="translate(262 206)" strokeLinejoin="round" strokeLinecap="round">
        <ellipse cx="1" cy="0.8" rx="8" ry="1.6" fill="#1e3a12" opacity="0.18" />
        <path d="M0 0V-22" stroke="#7a4f24" strokeWidth="3.6" />
        <path d="M0 0V-22" stroke="#a96f3a" strokeWidth="2.4" />
        <path d="M-.6 -2V-18" stroke="#cf9a62" strokeWidth="0.6" />
        <rect
          x="-13"
          y="-35"
          width="26"
          height="16"
          rx="3"
          fill="#d9a066"
          stroke="#7a4f24"
          strokeWidth="1.2"
        />
        <path d="M-10.8 -33.4H10.8" stroke="#f0c592" strokeWidth="0.9" />
        <path
          d="M-10.6 -29.4H-7.4M7.8 -30.4H10.8M-10.8 -23.4H-6M6.6 -22.4H10.6"
          stroke="#b57d45"
          strokeWidth="0.6"
        />
        <path
          d={dots([
            [-11, -21],
            [11, -21],
            [-11, -32],
            [11, -32],
          ])}
          stroke="#7a4f24"
          strokeWidth="0.9"
        />
        <path d="M0 -21.5V-28" stroke={STEM} strokeWidth="1.5" />
        <g stroke={STEM} strokeWidth="0.5">
          <path d="M0 -26.6C2 -31 6.4 -31.4 8 -29.2C6 -26 2.4 -25.6 0 -26.6Z" fill={LEAF} />
          <path
            d="M0 -25.6C-2 -30 -6.4 -30.4 -8 -28.2C-6 -25 -2.4 -24.6 0 -25.6Z"
            fill={LEAF_LIGHT}
          />
        </g>
        <path
          d="M1.6 -27.2C3.2 -28.4 4.8 -29 6.6 -29.1M-1.6 -26.2C-3.2 -27.4 -4.8 -28 -6.6 -28.1"
          fill="none"
          stroke={STEM}
          strokeWidth="0.4"
        />
        <Blades x={-1.6} y={0.6} />
        <Blades x={2.6} y={0.8} scale={0.8} />
      </g>
      <Stones x={206} y={227} />
      <Mushrooms x={96} y={231} />
    </g>
  );
}
