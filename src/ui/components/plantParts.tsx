import { dots } from './svgPath';

/*
 * What every plant is made of, besides its flower: the soil, the stem and the two leaves. Flat colours
 * with thin darker lines, in a 32 × 32 box; the plant stands at (16, 28).
 */

export const STEM = '#3f8a2a';
export const LEAF = '#58a83c';
export const LEAF_LIGHT = '#7bc15e';

const LUMPS_DARK = dots([
  [8.4, 29.4],
  [12.4, 30.6],
  [19.4, 30.7],
  [21.6, 28.9],
  [24.6, 29.2],
]);
const LUMPS_LIGHT = dots([
  [7.2, 28],
  [11, 29.2],
  [19.6, 27],
  [22.8, 27.6],
  [17.6, 29.8],
]);

/** The dug earth under a plant, with a few blades of grass at its edges (green as the garden's grass). */
export function Soil() {
  return (
    <g>
      <ellipse cx="16" cy="28.4" rx="11.5" ry="3.8" fill="#8a6041" />
      <path
        d="M4.5 28.4A11.5 3.8 0 0 0 27.5 28.4A11.5 2.9 0 0 1 4.5 28.4Z"
        fill="#6c4a31"
        opacity="0.75"
      />
      <ellipse cx="14" cy="27.6" rx="6" ry="1.4" fill="#a3754f" opacity="0.6" />
      <g strokeLinecap="round">
        <path d={LUMPS_DARK} stroke="#64432b" strokeWidth="1" />
        <path d={LUMPS_LIGHT} stroke="#b0835a" strokeWidth="0.8" />
      </g>
      <path
        d="M4.6 30.4L3.6 27.6L5.6 30.2L5.9 26.8L6.7 30.6L8.2 28.4L7.6 31.2Z M24.2 31.4L24 28.9L25.3 31L26.4 27.7L26.6 30.6L28.3 28.6L27.4 30.6Z"
        style={{ fill: 'var(--g-blade2, #6cb74c)' }}
      />
    </g>
  );
}

/** One straight piece of the stem, with light on its left side. */
export function Stem({ from, to, width = 2.6 }: { from: number; to: number; width?: number }) {
  const light = 16 - width * 0.24;
  return (
    <g strokeLinecap="round">
      <path d={`M16 ${from}V${to}`} stroke={STEM} strokeWidth={width} />
      <path d={`M${light} ${from - 0.6}V${to}`} stroke="#67b04a" strokeWidth={width * 0.27} />
    </g>
  );
}

export function LeafRight() {
  return (
    <>
      <path
        d="M16 24 C19 19 25 19 27 22 C24 26 20 27 16 24 Z"
        fill={LEAF}
        stroke={STEM}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <g fill="none" strokeLinecap="round">
        <path d="M18.6 21.9C20.6 20 23.4 19.8 25.4 21.2" stroke={LEAF_LIGHT} strokeWidth="0.7" />
        <path
          d="M17 23.8C19.8 22.8 22.8 22.3 25.6 22.2M19.8 23L20.9 21.5M22.4 22.5L23.6 21.2M20.8 22.8L22.2 24.4M23.2 22.4L24.4 23.6"
          stroke={STEM}
          strokeWidth="0.45"
        />
      </g>
    </>
  );
}

export function LeafLeft() {
  return (
    <>
      <path
        d="M16 25 C13 20 7 20 5 23 C8 27 12 28 16 25 Z"
        fill={LEAF_LIGHT}
        stroke={STEM}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <g fill="none" strokeLinecap="round">
        <path d="M13.4 22.9C11.4 21 8.6 20.8 6.6 22.2" stroke="#a9dd8e" strokeWidth="0.7" />
        <path
          d="M15 24.8C12.2 23.8 9.2 23.3 6.4 23.2M12.2 24L11.1 22.5M9.6 23.5L8.4 22.2M11.2 23.8L9.8 25.4M8.8 23.4L7.6 24.6"
          stroke="#4f9a38"
          strokeWidth="0.45"
        />
      </g>
    </>
  );
}
