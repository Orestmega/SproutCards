import type { CSSProperties } from 'react';
import type { GrowthStage } from '../../core/garden';
import type { VarietyId } from '../../core/gardenLife';
import { FlowerHead, HeadGlow, PETAL } from './FlowerHead';
import { LEAF, LEAF_LIGHT, LeafLeft, LeafRight, Soil, Stem, STEM } from './plantParts';

/** A leaf of a young plant (no flower yet) with its middle line. */
function YoungLeaf({ d, line, light = false }: { d: string; line: string; light?: boolean }) {
  return (
    <>
      <path
        d={d}
        fill={light ? LEAF_LIGHT : LEAF}
        stroke={STEM}
        strokeWidth="0.6"
        strokeLinejoin="round"
      />
      <path
        d={line}
        fill="none"
        stroke={light ? '#4f9a38' : STEM}
        strokeWidth="0.5"
        strokeLinecap="round"
      />
    </>
  );
}

/** The drawing of a stage in a 32×32 box, standing on the bottom edge. A bloom shows its kind. */
export function PlantArt({
  stage,
  variety,
  seed,
  noSoil = false,
}: {
  stage: GrowthStage;
  /** A kind of flower (rewards, the collection). Without it a bloom is a green bush: words have no flowers. */
  variety?: VarietyId;
  /** The plot's number in the garden picture: each flower wilts in its own way. */
  seed?: number;
  /** Without the soil (a flower rising out of the weekly chest). */
  noSoil?: boolean;
}) {
  if (stage === 'seed') {
    return (
      <g>
        <Soil />
        <ellipse
          cx="16"
          cy="24.5"
          rx="4.2"
          ry="5.4"
          fill="#b98a5e"
          stroke="#7a5335"
          strokeWidth="1.4"
        />
        <path
          d="M13.7 25.6C13.6 23.6 14.2 21.8 15.4 20.9"
          stroke="#dcb488"
          strokeWidth="0.9"
          strokeLinecap="round"
          fill="none"
        />
        <path d="M14.4 22.5 Q16 21 17.6 22.5" stroke="#7a5335" strokeWidth="1.1" fill="none" />
      </g>
    );
  }
  if (stage === 'sprout') {
    return (
      <g>
        <Soil />
        <Stem from={28} to={16} width={2.4} />
        <YoungLeaf
          d="M16 18 C18 12 24 11 27 13 C25 18 20 20 16 18 Z"
          line="M17.4 17.4C20 15.4 22.6 14 25.4 13.4M20.4 15.4L20.8 13.6M22.8 14.2L23.4 12.8"
        />
        <YoungLeaf
          light
          d="M16 20 C14 15 9 14 6 16 C8 20 12 22 16 20 Z"
          line="M14.6 19.4C12.2 17.8 9.8 16.8 7.6 16.4M11.8 17.8L11.4 16.2M9.6 17L9 15.6"
        />
      </g>
    );
  }
  if (stage === 'leaf') {
    return (
      <g>
        <Soil />
        <Stem from={28} to={7} />
        <YoungLeaf
          d="M16 20 C19 15 25 15 28 18 C25 22 20 23 16 20 Z"
          line="M17.4 19.8C20.4 18.8 23.4 18.2 26.4 18.1M20.4 18.9L21.4 17.3M23 18.4L24.2 17"
        />
        <YoungLeaf
          light
          d="M16 23 C13 18 7 18 4 21 C7 25 12 26 16 23 Z"
          line="M14.6 22.8C11.6 21.8 8.6 21.2 5.6 21.1M11.6 21.9L10.6 20.3M9 21.4L7.8 20"
        />
        <YoungLeaf
          light
          d="M16 13 C18 8 24 7 26 9 C25 14 20 16 16 13 Z"
          line="M17.2 12.6C19.6 11 22.2 9.9 24.8 9.4M20 11L20.4 9.4M22.2 10L22.8 8.7"
        />
        <YoungLeaf
          d="M16 15 C14 10 9 9 6 11 C8 15 12 17 16 15 Z"
          line="M14.6 14.4C12.2 12.8 9.8 11.8 7.4 11.4M11.8 12.8L11.4 11.2M9.6 12L9 10.7"
        />
        <path
          d="M16 8 C15 4 16 2 16 1 C17 3 18 5 16 8 Z"
          fill={LEAF}
          stroke={STEM}
          strokeWidth="0.6"
          strokeLinejoin="round"
        />
      </g>
    );
  }
  if (!variety) return <Bush />;
  // The owner's design (design/feedback/wilt-demo.html): the parts are separate so a thirsty garden bends
  // them in order (head, then stem, then leaves; see "Wilting" in components.css). `seed` (the plot's
  // number) gives each flower its own side to lean to, its own strength and its own delay.
  const n = seed ?? 0;
  const dir = n % 3 === 1 ? -1 : 1;
  const style = {
    '--dir': dir,
    '--k': (0.85 + ((n * 37) % 30) / 100).toFixed(2),
    '--d': `${((n * 173) % 700) / 1000}s`,
    '--d2': `${((((n * 173) % 700) / 1000) * 0.4).toFixed(2)}s`,
  } as CSSProperties;
  return (
    <g className="plant" style={style}>
      {!noSoil && <Soil />}
      <g className="plant__sway" style={{ '--sd': `-${(n * 0.9) % 3.4}s` } as CSSProperties}>
        <g className="plant__lower">
          <Stem from={28} to={20} />
          <g className="plant__leaves">
            <g className="plant__leaf-r">
              <LeafRight />
            </g>
            <g className="plant__leaf-l">
              <LeafLeft />
            </g>
          </g>
          <g className="plant__upper">
            <HeadGlow variety={variety} />
            <Stem from={20} to={12} />
            <g className="plant__head">
              <FlowerHead variety={variety} />
            </g>
            {/* a petal of the flower's own colour, that falls off when it wilts */}
            <ellipse
              className="plant__petal"
              style={
                { '--pd': `${(0.3 + ((n * 113) % 1500) / 1000).toFixed(2)}s` } as CSSProperties
              }
              cx={16 + dir * 4}
              cy="9"
              rx="1.5"
              ry="2.6"
              fill={PETAL[variety]}
            />
          </g>
        </g>
      </g>
    </g>
  );
}

/** A word known well: a full, round green bush (no flower: flowers are only rewards). */
function Bush() {
  return (
    <g>
      <Soil />
      <Stem from={28} to={18} />
      <g stroke={STEM} strokeWidth="0.6">
        <circle cx="10.5" cy="17" r="6" fill={LEAF} />
        <circle cx="21.5" cy="17" r="6" fill={LEAF} />
        <circle cx="16" cy="11" r="7" fill={LEAF_LIGHT} />
        <circle cx="16" cy="19" r="5.5" fill={LEAF} stroke="none" />
      </g>
      <g fill="none" strokeLinecap="round">
        <path
          d="M7.4 16.4Q8.6 14.6 10.4 14.4M12.4 20.6Q13.8 19 15.8 19M19.6 15.4Q21.4 13.8 23.4 14.4"
          stroke={LEAF_LIGHT}
          strokeWidth="0.9"
        />
        <path
          d="M17.6 13.6Q19.6 13.4 20.6 11.6M8.6 20.4Q10.4 20.8 11.8 19.8M21.4 20.6Q23.4 20.6 24.8 18.8M12.6 14.6Q14 15.4 15.6 14.8"
          stroke={STEM}
          strokeWidth="0.7"
          opacity="0.7"
        />
        <path d="M12.5 9.5 Q14.5 7.5 17 8" stroke="#ffffff" strokeWidth="1.2" opacity="0.5" />
      </g>
    </g>
  );
}

/** One plant as an icon. Decoration unless given a `label`. */
export function Plant({
  stage,
  variety,
  size = 32,
  label,
}: {
  stage: GrowthStage;
  variety?: VarietyId;
  size?: number;
  label?: string;
}) {
  return (
    <svg
      className="plant"
      data-stage={stage}
      data-variety={stage === 'bloom' ? variety : undefined}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <PlantArt stage={stage} variety={variety} />
    </svg>
  );
}
