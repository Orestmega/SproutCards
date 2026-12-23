import type { Rarity } from '../../core/gardenLife';
import { LEAF, LeafLeft, LeafRight, Soil, Stem, STEM } from './plantParts';

/** The colours of the closed petals, by how rare the flower is: petals, light side, outline, glow. */
const PETALS: Record<Rarity, { fill: string; light: string; line: string; glow?: string }> = {
  common: { fill: '#ff8fb0', light: '#ffb3c9', line: '#cc4f78' },
  rare: { fill: '#9a72f5', light: '#b99cfb', line: '#5b34c4' },
  golden: { fill: '#ffc83d', light: '#ffdf85', line: '#b98200', glow: '#ffe27a' },
  weekly: { fill: '#69b0f5', light: '#9acdfb', line: '#2c6cb8', glow: '#c9b4ff' },
};

const MARK =
  'M13.3 9.8C13.3 7.9 14.5 6.8 16.1 6.8C17.8 6.8 19 7.9 19 9.4C19 11.4 16.2 11.7 16.2 13.8';

/**
 * A flower nobody knows yet: a closed bud with a question mark. Only its colour says how rare it is.
 * Decoration: the text next to it tells what it is for.
 */
export function MysteryFlower({ rarity, size = 40 }: { rarity: Rarity; size?: number }) {
  const { fill, light, line, glow } = PETALS[rarity];
  return (
    <svg
      className="mystery"
      data-rarity={rarity}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      {glow && <circle cx="16" cy="11" r="10.4" fill={glow} opacity="0.45" />}
      <Soil />
      <Stem from={28} to={19} />
      <LeafRight />
      <LeafLeft />
      <g strokeLinejoin="round" strokeLinecap="round" fill="none">
        {/* petals wrapped round each other */}
        <path
          d="M16 1.6C21.4 5 24 9 23.4 13.4C22.8 17.4 19.8 19.6 16 19.6C12.2 19.6 9.2 17.4 8.6 13.4C8 9 10.6 5 16 1.6Z"
          fill={fill}
          stroke={line}
          strokeWidth="0.8"
        />
        <path
          d="M16 1.6C19.8 5.6 21.2 10.4 19.8 15.4C19.2 17.6 17.8 19.2 16 19.6C12.2 19.6 9.2 17.4 8.6 13.4C8 9 10.6 5 16 1.6Z"
          fill={light}
          stroke={line}
          strokeWidth="0.6"
        />
        <path
          d="M10.4 12.4C10.2 9.4 11.6 6.6 13.8 4.6"
          stroke="#ffffff"
          strokeWidth="0.9"
          opacity="0.7"
        />
        {/* the green leaves that hold it closed */}
        <path
          d="M16 20.6C11.8 20.8 8.6 18.2 8.4 14.2C10.4 14.8 11.8 15.8 12.8 17.2C13.4 16 14.6 15.2 16 14.8C17.4 15.2 18.6 16 19.2 17.2C20.2 15.8 21.6 14.8 23.6 14.2C23.4 18.2 20.2 20.8 16 20.6Z"
          fill={LEAF}
          stroke={STEM}
          strokeWidth="0.6"
        />
        <path
          d="M9.8 16.2C10.6 17.8 12 19 13.8 19.4M16 16.6V19.4M22.2 16.2C21.4 17.8 20 19 18.2 19.4"
          stroke={STEM}
          strokeWidth="0.45"
        />
        <path d={`${MARK}M16.2 16.4V16.5`} stroke={line} strokeWidth="3.2" />
        <path d={`${MARK}M16.2 16.4V16.5`} stroke="#ffffff" strokeWidth="1.9" />
      </g>
    </svg>
  );
}
