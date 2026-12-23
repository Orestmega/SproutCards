import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { GrowthStage } from '../../core/garden';
import type { VarietyId } from '../../core/gardenLife';
import { FLOWERS } from './flowers';
import { dots, Halo, Leaf, Pool, SnowHeap, Soil, SoilHeap, Stem, Stones } from './flowers/kit';
import type { FlowerArt } from './flowers/types';

/** How far a word has grown (the deck screen): a seed, a sprout, a leafy plant, a full green bush. */
const WORD_STAGES: Record<GrowthStage, () => ReactNode> = {
  seed: () => (
    <>
      <path
        d="M16 18.6C19.6 18.6 21.4 21.6 21 24.6C20.6 27.4 18.6 29 16 29C13.4 29 11.4 27.4 11 24.6C10.6 21.6 12.4 18.6 16 18.6Z"
        fill="#c4935f"
        stroke="#6f4826"
        strokeWidth="0.7"
      />
      <path
        d="M13 23.4C13.2 21.6 14.2 20.4 15.6 20.2"
        fill="none"
        stroke="#f0d1a8"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </>
  ),
  sprout: () => (
    <>
      <Leaf from={[16, 18.6]} to={[27.4, 11.6]} width={3} bend={-0.8} shade />
      <Leaf from={[16, 20]} to={[5, 14.4]} width={3} bend={0.8} />
      <Stem d="M16 28C16.3 25 16.2 22 16 18" width={1.9} />
    </>
  ),
  leaf: () => (
    <>
      <Leaf from={[16, 21.4]} to={[28.4, 16.6]} width={3} bend={-0.8} shade />
      <Leaf from={[16, 23.4]} to={[3.8, 18.8]} width={3} bend={0.8} />
      <Leaf from={[16, 13.6]} to={[26, 6.6]} width={2.7} bend={-0.6} shade />
      <Leaf from={[16, 15]} to={[6, 8.4]} width={2.7} bend={0.6} />
      <Stem d="M16 28C16.4 22 15.8 14 16 9" width={1.9} />
      <Leaf from={[16, 10]} to={[16.6, 1.4]} width={2} bend={0.4} veins={2} />
    </>
  ),
  bloom: () => (
    <>
      <Stem d="M16 28V18" width={2.2} />
      <path
        d={dots([
          [10, 17.6, 6],
          [22, 17.6, 6],
          [16, 19.6, 6],
          [16, 10.6, 7.4],
        ])}
        fill="#3b8a2b"
        stroke="#2c6b20"
        strokeWidth="0.7"
      />
      <path
        d={dots([
          [9, 16.6, 4.6],
          [20.8, 16.4, 4.4],
          [15, 9.4, 5.8],
          [15.2, 18.4, 4.2],
        ])}
        fill="#5cab3f"
      />
      <path
        d={dots([
          [8, 15.4, 2.4],
          [13.2, 7.6, 3],
          [19.8, 15, 2],
        ])}
        fill="#a0db74"
        opacity="0.9"
      />
    </>
  ),
};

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
  /** Without the ground (a flower rising out of the weekly chest). */
  noSoil?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (stage !== 'bloom' || !variety) {
    return (
      <g>
        <Soil id={uid} />
        {WORD_STAGES[stage]()}
        <SoilHeap />
      </g>
    );
  }
  const art = FLOWERS[variety];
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
      {art.halo && <Halo id={uid} {...art.halo} />}
      {!noSoil && (art.ground === 'water' ? <Pool id={uid} /> : <Soil id={uid} />)}
      <FlowerParts art={art} u={uid} n={n} dir={dir} />
      {!noSoil && art.ground === 'snow' && <SnowHeap id={uid} />}
      {!noSoil && art.ground !== 'water' && art.ground !== 'snow' && <SoilHeap />}
      {!noSoil && art.ground === 'rocks' && <Stones />}
    </g>
  );
}

/** The parts of a flower, nested the way the wilting bends them: stem, leaves, upper stem, heads. */
function FlowerParts({ art, u, n, dir }: { art: FlowerArt; u: string; n: number; dir: 1 | -1 }) {
  const base = art.leafBase ?? [16, 25];
  const leaf = { '--lx': `${base[0]}px`, '--ly': `${base[1]}px` } as CSSProperties;
  return (
    <g className="plant__sway" style={{ '--sd': `-${(n * 0.9) % 3.4}s` } as CSSProperties}>
      <g className="plant__lower">
        <g className="plant__leaves" style={leaf}>
          {art.right && <g className="plant__leaf-r">{art.right(`${u}r`)}</g>}
          {art.left && <g className="plant__leaf-l">{art.left(`${u}l`)}</g>}
        </g>
        {art.lower(`${u}s`)}
        <g className="plant__upper">
          {art.upper(`${u}t`)}
          {art.heads.map((head, i) => (
            <g
              key={i}
              className="plant__head"
              style={
                {
                  '--px': `${head.neck[0]}px`,
                  '--py': `${head.neck[1]}px`,
                  ...(head.side && { '--dir': head.side }),
                  ...(head.bow && { '--bow': `${head.bow}deg` }),
                } as CSSProperties
              }
            >
              <g
                transform={`translate(${head.at[0]} ${head.at[1]})${head.turn ? ` rotate(${head.turn})` : ''}${head.scale ? ` scale(${head.scale})` : ''}`}
              >
                {head.draw(`${u}${i}`)}
              </g>
            </g>
          ))}
          {/* a petal of the flower's own colour, that falls off when it wilts */}
          <ellipse
            className="plant__petal"
            style={{ '--pd': `${(0.3 + ((n * 113) % 1500) / 1000).toFixed(2)}s` } as CSSProperties}
            cx={16 + dir * 4}
            cy="9"
            rx="1.5"
            ry="2.6"
            fill={art.petal}
          />
        </g>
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
      data-variety={stage === 'bloom' ? (variety ?? 'daisy') : undefined}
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
