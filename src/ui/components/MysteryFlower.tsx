import { useId } from 'react';
import type { Rarity } from '../../core/gardenLife';
import { Along, Halo, Leaf, Soil, SoilHeap, Sparkle, Stem } from './flowers/kit';

/** The colours of the closed petals, by how rare the flower is: shade, middle, light, outline. */
const PETALS: Record<Rarity, readonly [string, string, string, string]> = {
  common: ['#d9527f', '#ff8fb0', '#ffd3df', '#a8345f'],
  rare: ['#6a3fc9', '#9d78f2', '#dccdff', '#46228f'],
  golden: ['#d98a00', '#ffc62b', '#fff0ad', '#8a5600'],
  weekly: ['#2f72c4', '#63a9f3', '#cfe6ff', '#1f4f8f'],
};

/**
 * A flower nobody knows yet: a closed bud with a question mark. Only its colour says how rare it is.
 * Decoration: the text next to it tells what it is for.
 */
export function MysteryFlower({ rarity, size = 40 }: { rarity: Rarity; size?: number }) {
  const u = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [shade, middle, light, line] = PETALS[rarity];
  const mark =
    'M13.1 10.4C13.1 8.3 14.4 7.1 16.1 7.1C17.9 7.1 19.2 8.3 19.2 10C19.2 12.1 16.2 12.5 16.2 14.7';
  return (
    <svg
      className="mystery"
      data-rarity={rarity}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
      focusable="false"
    >
      {rarity === 'golden' && <Halo id={u} color="gold" at={[16, 12]} r={14} />}
      {rarity === 'weekly' && <Halo id={u} color="blue" at={[16, 12]} r={14} />}
      <Soil id={u} />
      <Along
        id={`${u}a`}
        from={[13, 22]}
        to={[17, 3]}
        colors={[
          [0, shade],
          [0.5, middle],
          [1, light],
        ]}
      />
      <Along
        id={`${u}b`}
        from={[18, 22]}
        to={[20, 4]}
        colors={[
          [0, shade],
          [1, middle],
        ]}
      />
      <Leaf from={[16.2, 26]} to={[26.6, 21]} width={2} bend={-0.8} shade />
      <Leaf from={[15.8, 26.6]} to={[5.4, 21.8]} width={2} bend={0.8} />
      <Stem d="M16 28V20" width={1.5} />
      {/* petals wrapped round each other */}
      <g stroke={line} strokeWidth="0.45" strokeLinejoin="round">
        <path
          d="M16 1.8C22 5 25.4 9.8 24.6 15.2C23.9 19.6 20.2 22 16 22C11.8 22 8.1 19.6 7.4 15.2C6.6 9.8 10 5 16 1.8Z"
          fill={`url(#${u}b)`}
        />
        <path
          d="M16 1.8C19.8 6 21.6 11 20.6 16C20 19 18.4 21 16 22C11.8 22 8.1 19.6 7.4 15.2C6.6 9.8 10 5 16 1.8Z"
          fill={`url(#${u}a)`}
        />
      </g>
      <path
        d="M9.6 14.6C9.4 10.6 11.2 7.2 13.8 5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="0.9"
        strokeLinecap="round"
        opacity="0.6"
      />
      {/* the green leaves that hold it closed */}
      <path
        d="M16 23.2C11.4 23.4 7.4 20.4 7 15.6C9.8 16.6 11.4 18.2 12.4 20C12.8 18 14.2 16.6 16 15.8C17.8 16.6 19.2 18 19.6 20C20.6 18.2 22.2 16.6 25 15.6C24.6 20.4 20.6 23.4 16 23.2Z"
        fill="#5cab3f"
        stroke="#2c6b20"
        strokeWidth="0.4"
        strokeLinejoin="round"
      />
      <path
        d="M8.6 17.6C9.6 20 11.8 21.8 14.4 22.2M16 17.4V21.8"
        fill="none"
        stroke="#a0db74"
        strokeWidth="0.45"
        strokeLinecap="round"
        opacity="0.8"
      />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -0.8)">
        <path d={`${mark}M16.2 17.7V17.8`} stroke={line} strokeWidth="3.4" />
        <path d={`${mark}M16.2 17.7V17.8`} stroke="#ffffff" strokeWidth="2.1" />
      </g>
      <SoilHeap />
      <Sparkle x={26.4} y={5} size={2} />
      <Sparkle x={6} y={7.4} size={1.5} />
    </svg>
  );
}
