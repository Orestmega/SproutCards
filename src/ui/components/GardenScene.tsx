import { useId, useMemo } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { DayPart } from '../../core/cheer';
import type { GrowthStage } from '../../core/garden';
import type { DecorationId, GardenHealth, VarietyId } from '../../core/gardenLife';
import { ButterflyFlight, DECOR_BOX, DecorationArt, useReducedMotion } from './Decoration';
import type { RouteStop } from './butterflyRoute';
import { FAR_HILLS, hillLight, HILLS, makeGardenArt } from './gardenArt';
import type { Bush } from './gardenArt';
import { Mushrooms, StartBed, Stones } from './gardenBits';
import { PlantArt } from './Plant';
import { dots } from './svgPath';

type Plot = [x: number, y: number, size: number];

/** Where plants stand in the picture: x, y of the plant's foot, size; back row first. */
const PLOTS: Plot[] = [
  [132, 176, 30],
  [176, 170, 28],
  [92, 186, 32],
  [216, 178, 32],
  [46, 198, 38],
  [150, 206, 38],
  [254, 192, 34],
  [100, 222, 44],
  [204, 216, 42],
];

/** The bigger garden screen has room for more. */
const PLOTS_BIG: Plot[] = [
  ...PLOTS,
  [292, 172, 28],
  [60, 166, 26],
  [330, 186, 32],
  [24, 222, 40],
  [302, 214, 40],
  [354, 226, 44],
];

/** Where each decoration stands: x of its centre, y of its foot, width (decor-demo.html). */
const DECOR_PLACES: Record<DecorationId, Plot> = {
  rainbow: [96, 150, 170],
  tree: [362, 150, 66],
  beehive: [334, 160, 30],
  // the birdhouse post stands in the grass of the back hill, below its top line
  birdhouse: [240, 160, 36],
  pond: [262, 238, 90],
  butterflies: [196, 118, 48],
};

/**
 * The butterflies' rounds through the air; `{ plot, sit }` is a stop on the flower of that plot for
 * `sit` seconds. A plot with no flower (or a wilted one) is simply flown past.
 */
type PlanStop = readonly [x: number, y: number] | { plot: number; sit: number };
const PINK_PLAN: PlanStop[] = [
  [70, 128],
  [118, 112],
  [170, 126],
  [196, 108],
  { plot: 3, sit: 3.4 },
  [262, 120],
  [318, 132],
  [340, 112],
  [286, 104],
  [236, 122],
  [180, 140],
  [120, 138],
  { plot: 0, sit: 3 },
  [96, 120],
];
const BLUE_PLAN: PlanStop[] = [
  [300, 118],
  [262, 104],
  [214, 116],
  [170, 108],
  [128, 122],
  { plot: 2, sit: 3.8 },
  [64, 130],
  [86, 108],
  [150, 118],
  [214, 140],
  [268, 146],
  { plot: 13, sit: 3.2 },
  [340, 148],
  [350, 122],
];

/** The stops of a plan in garden units: a butterfly sits a little above the flower's head. */
function routeStops(
  plan: PlanStop[],
  plots: Plot[],
  blooming: (plot: number) => boolean,
): RouteStop[] {
  return plan.flatMap((stop): RouteStop[] => {
    if (!('plot' in stop)) return [{ x: stop[0], y: stop[1] }];
    const place = plots[stop.plot];
    if (!place || !blooming(stop.plot)) return [];
    const [x, y, size] = place;
    return [{ x, y: y - size + (size * 10) / 32 - 6, sit: stop.sit }];
  });
}

/** The details of the picture: made once, the same on every visit (see gardenArt.ts). */
const ART = makeGardenArt();

const STARS = [
  [30, 26],
  [78, 62],
  [120, 18],
  [168, 48],
  [214, 22],
  [262, 56],
  [306, 16],
  [352, 44],
  [384, 22],
  [56, 8],
  [240, 8],
  [140, 80],
];

/** Twelve thin rays around the sun (it turns slowly). */
const RAYS = Array.from({ length: 12 }, (_, i) => {
  const at = (angle: number) =>
    `${(330 + Math.cos(angle) * 46).toFixed(1)} ${(50 + Math.sin(angle) * 46).toFixed(1)}`;
  const a = (i * Math.PI) / 6;
  return `M330 50 L${at(a - 0.06)} L${at(a + 0.06)}Z`;
});

/** A flock of three birds: top in px, how far into the flight each one starts (s). */
const BIRDS = [
  [34, 0],
  [52, 1.4],
  [52, 2.8],
];

/** The colours of the picture are CSS variables that change with the time of day (components.css). */
const fill = (name: string): CSSProperties => ({ fill: `var(--g-${name})` });
const line = (name: string): CSSProperties => ({ stroke: `var(--g-${name})` });
const stop = (name: string, opacity = 1): CSSProperties => ({
  stopColor: `var(--g-${name})`,
  stopOpacity: opacity,
});

function Cloud({ x, y, scale, second }: { x: number; y: number; scale: number; second?: boolean }) {
  return (
    <g className={second ? 'garden__cloud garden__cloud--2' : 'garden__cloud'}>
      <g transform={`translate(${x} ${y}) scale(${scale})`}>
        <path
          d="M12 26a10 10 0 0 1 2-20 14 14 0 0 1 26-2 11 11 0 0 1 16 10 8 8 0 0 1-2 12z"
          style={{ ...fill('cloud'), ...line('cloudB') }}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        {/* the shade underneath and two round folds */}
        <path
          d="M3.5 18.8C14 23 46 23.4 57.8 19.8C57.4 23.4 56 25.4 54 26H12C7.6 26 4.4 23 3.5 18.8Z"
          style={fill('cloudB')}
          opacity="0.8"
        />
        <path
          d="M18.6 15.6A9 9 0 0 1 28.6 8.8M39.6 14A7 7 0 0 1 48 11.4"
          style={line('cloudB')}
          strokeWidth="1.4"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </g>
  );
}

function Decor({ id, still = false }: { id: DecorationId; still?: boolean }) {
  const [x, y, width] = DECOR_PLACES[id];
  const box = DECOR_BOX[id];
  const height = (box.h * width) / box.w;
  return (
    <svg
      x={x - width / 2}
      y={y - height}
      width={width}
      height={height}
      viewBox={`0 0 ${box.w} ${box.h}`}
      overflow="visible"
      className={`garden__decor garden__decor--${id}`}
    >
      <DecorationArt id={id} still={still} />
    </svg>
  );
}

export interface ScenePlant {
  stage: GrowthStage;
  variety: VarietyId;
}

/** An empty plot: a soft dug mound with a small "+" (only when plots can be tapped). */
function EmptyPlot() {
  return (
    <g>
      <ellipse cx="16" cy="28.6" rx="11" ry="3.6" fill="#6e4b30" opacity="0.85" />
      <ellipse cx="15" cy="27.6" rx="7" ry="1.6" fill="#9a7150" opacity="0.6" />
      <g strokeLinecap="round">
        <path
          d="M9 29.4h.01M12.4 28.8h.01M19 29.2h.01M22.4 28.6h.01M15.6 30.8h.01"
          stroke="#4c321e"
          strokeWidth="1.2"
        />
        <path
          d="M7.4 28.2h.01M20.8 27.2h.01M17.4 30h.01M11 30.6h.01"
          stroke="#a57a55"
          strokeWidth="0.9"
        />
      </g>
      <path
        d="M4.8 30.4L3.8 27.6L5.8 30.2L6.1 26.8L6.9 30.6L8.4 28.4L7.8 31.2Z M24 31.4L23.8 28.9L25.1 31L26.2 27.7L26.4 30.6L28.1 28.6L27.2 30.6Z"
        style={fill('blade2')}
      />
      <g opacity="0.8">
        <circle cx="16" cy="21" r="4.4" fill="#ffffff" opacity="0.7" />
        <path
          d="M16 18.6 V23.4 M13.6 21 H18.4"
          stroke="#3f8a2a"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

/** A bush on the back hill: one outline round all of it, lighter puffs, leaves, berries or flowers. */
function BushArt({ bush }: { bush: Bush }) {
  return (
    <g
      transform={`translate(${bush.x.toFixed(1)} ${bush.y.toFixed(1)}) scale(${bush.scale.toFixed(2)})`}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="0.8" cy="0.6" rx="7.5" ry="1.4" fill="#1e3a12" opacity="0.2" />
      <path d={bush.base} style={line('treeD')} strokeWidth="1" />
      <path d={bush.base} style={fill('tree')} />
      <path d={bush.light} style={fill('treeL')} opacity="0.85" />
      <path d={bush.leavesDark} style={line('treeD')} strokeWidth="0.5" fill="none" opacity="0.8" />
      <path d={bush.leavesLight} style={line('rim')} strokeWidth="0.5" fill="none" opacity="0.55" />
      <path
        d="M-5 -.4 Q0 1 5 -.4"
        style={line('treeD')}
        strokeWidth="1.2"
        fill="none"
        opacity="0.5"
      />
      {bush.kind === 'berries' && (
        <>
          <path d={dots(bush.spots)} stroke="#a8243a" strokeWidth="1.8" />
          <path d={dots(bush.spots)} stroke="#e8475a" strokeWidth="1.3" />
          <path
            d={dots(bush.spots.map(([x, y]) => [x - 0.25, y - 0.25]))}
            stroke="#ffc2ca"
            strokeWidth="0.4"
          />
        </>
      )}
      {bush.kind === 'flowers' && (
        <>
          <path
            d={dots(
              bush.spots.flatMap(([x, y]) => [
                [x, y - 0.7],
                [x + 0.7, y],
                [x, y + 0.7],
                [x - 0.7, y],
              ]),
            )}
            stroke="#fff4f6"
            strokeWidth="1"
          />
          <path d={dots(bush.spots)} stroke="#f2b632" strokeWidth="0.7" />
        </>
      )}
      <path
        d="M-6.4 1L-7.2 -1.4L-5.6 .8L-5 -2.2L-4.4 1ZM4.4 1.2L4 -1.4L5.4 .9L6.6 -1.8L6.4 1.2Z"
        style={fill('blade2')}
      />
    </g>
  );
}

/**
 * The garden picture (after the owner's design, design/feedback/scene-demo.html). Its colours follow
 * the time of day; the plants are the user's earned flowers, the decorations are earned with
 * achievements, and a garden left without water droops (`health`). `children` are drawn on top
 * (Sprout and its words). The picture itself is decoration, except for the plots on the garden screen.
 *
 * Layers, back to front: the sky (sun or moon, stars, clouds), far hills with tiny trees, the land (each
 * hill with its rim and fringe, then what stands on it: bushes, birdhouse; patches, wildflowers, stones,
 * mushrooms; almost nothing in it moves, so the browser can keep it as a still picture), then the living
 * layer (swaying grass, then the tree, hive and pond in front of it, plants, butterflies, fireflies), birds,
 * a shooting star.
 */
export function GardenScene({
  part,
  plants,
  decorations = [],
  health = 'fresh',
  raining = false,
  big = false,
  startBed = false,
  onPlot,
  plotLabel,
  label,
  children,
}: {
  part: DayPart;
  /** In drawing order, one per plot; `null` is an empty plot. Extra plants are not drawn. */
  plants: readonly (ScenePlant | null)[];
  /** Makes every plot a button (the garden screen); the picture is then a labelled group. */
  onPlot?: (index: number) => void;
  plotLabel?: (index: number) => string;
  label?: string;
  decorations?: readonly DecorationId[];
  health?: GardenHealth;
  raining?: boolean;
  big?: boolean;
  /** Home: while nothing grows yet, a dug bed with seedlings stands where the flowers will be. */
  startBed?: boolean;
  children?: ReactNode;
}) {
  // gradients need ids unique on the page (Home and a second picture may meet)
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const plots = big ? PLOTS_BIG : PLOTS;
  const night = part === 'night';
  const dusk = part === 'evening' || night;
  const has = (id: DecorationId) => decorations.includes(id);
  const empty = plots.every((_, i) => !plants[i]);
  const still = useReducedMotion();
  // which plots a butterfly can sit on (a flower that is not wilted); the routes change only with them
  const sitOn = health === 'wilted' ? '' : plots.map((_, i) => (plants[i] ? 1 : 0)).join('');
  const butterflyPlans = useMemo(() => {
    const blooming = (plot: number) => sitOn[plot] === '1';
    return {
      pink: routeStops(PINK_PLAN, plots, blooming),
      blue: routeStops(BLUE_PLAN, plots, blooming),
    };
  }, [sitOn, plots]);
  const rim = (i: number) => (
    <>
      <path
        d={HILLS[i]}
        fill="none"
        style={{ stroke: 'var(--g-rim)' }}
        strokeWidth={1.2 - i * 0.2}
        opacity={0.35 - i * 0.08}
        strokeLinecap="round"
      />
      <path d={ART.fringe[i]} style={fill(`h${i + 1}a`)} />
      {/* the light on the upper side of the hill, and marks of grass all over it */}
      <path d={hillLight(i, 6)} style={fill('rim')} opacity="0.1" />
      <path d={hillLight(i, 12)} style={fill('rim')} opacity="0.09" />
      <path
        d={ART.marks[i]}
        fill="none"
        style={line('blade1')}
        strokeWidth="0.55"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.3 + i * 0.08}
      />
    </>
  );
  const classes = [
    'garden',
    `garden--${part}`,
    `garden--${health}`,
    big && 'garden--big',
    raining && 'garden--raining',
  ];
  return (
    <div className={classes.filter(Boolean).join(' ')} data-part={part} data-health={health}>
      {/* the sky has its own layer: on a wide screen the hills are cropped, the sun must not be */}
      <svg
        className="garden__sky"
        viewBox="0 0 400 110"
        preserveAspectRatio="xMaxYMin meet"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <radialGradient id={`${uid}-glow`}>
            <stop offset="0" style={stop('glow', 0.95)} />
            <stop offset="0.5" style={stop('glow', 0.45)} />
            <stop offset="1" style={stop('glow', 0)} />
          </radialGradient>
          <radialGradient id={`${uid}-sun`} cx="0.38" cy="0.35">
            <stop offset="0" stopColor="#fff7d6" />
            <stop offset="0.55" style={stop('sun')} />
            <stop offset="1" style={stop('sun')} />
          </radialGradient>
        </defs>
        {night && (
          <g>
            <path
              d={ART.farStars}
              stroke="#dfe7ff"
              strokeWidth="1.1"
              strokeLinecap="round"
              opacity="0.45"
            />
            {STARS.map(([x, y], i) => (
              <circle key={i} className="garden__star" cx={x} cy={y} r={i % 3 ? 1.1 : 1.7} />
            ))}
          </g>
        )}
        {night ? (
          <g className="garden__moon">
            <circle cx="330" cy="48" r="40" fill={`url(#${uid}-glow)`} opacity="0.5" />
            <circle cx="330" cy="48" r="20" fill="#f4f1d0" stroke="#dcd5a6" strokeWidth="1" />
            <path
              d="M322 66.2A20 20 0 0 0 346.6 37.2A24 24 0 0 1 322 66.2Z"
              fill="#e2dcb4"
              opacity="0.8"
            />
            <circle cx="323" cy="44" r="3.4" fill="#e2dcb4" />
            <circle cx="336" cy="55" r="2.4" fill="#e2dcb4" />
            <circle cx="337" cy="41" r="1.6" fill="#e2dcb4" />
            <circle cx="326" cy="57" r="1.8" fill="#e2dcb4" />
            <circle cx="331" cy="34" r="1.2" fill="#e2dcb4" />
          </g>
        ) : (
          <g className="garden__sun">
            <circle className="garden__halo" cx="330" cy="50" r="52" fill={`url(#${uid}-glow)`} />
            <g className="garden__rays" opacity="0.35" style={fill('glow')}>
              {RAYS.map((d) => (
                <path key={d} d={d} />
              ))}
            </g>
            <circle
              cx="330"
              cy="50"
              r="22"
              fill={`url(#${uid}-sun)`}
              stroke="#e8960c"
              strokeOpacity="0.45"
              strokeWidth="1.2"
            />
          </g>
        )}
        <Cloud x={40} y={30} scale={0.9} />
        <Cloud x={190} y={58} scale={0.6} second />
      </svg>

      <svg
        className="garden__far"
        viewBox="0 0 800 160"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={`${uid}-haze`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={stop('haze', 0)} />
            <stop offset="1" style={stop('haze', 0.55)} />
          </linearGradient>
        </defs>
        <path d={`${FAR_HILLS[0]} V160 H0Z`} style={fill('far1')} opacity="0.75" />
        <path d={FAR_HILLS[0]} fill="none" style={line('haze')} strokeWidth="2" opacity="0.25" />
        {/* the trees are the hill's own green, only darker */}
        <path d={ART.farTrees} style={fill('far2')} />
        <path d={ART.farTrees} fill="#1e3a12" opacity="0.2" />
        <path d={`${FAR_HILLS[1]} V160 H0Z`} style={fill('far2')} opacity="0.85" />
        <path d={FAR_HILLS[1]} fill="none" style={line('haze')} strokeWidth="1.6" opacity="0.25" />
        <rect x="0" y="80" width="800" height="80" fill={`url(#${uid}-haze)`} />
      </svg>

      {/* the land: almost nothing here moves (only the bird on the birdhouse) */}
      <svg
        className="garden__land"
        viewBox="0 0 400 240"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          {[
            ['h1a', 'h1b'],
            ['h2a', 'h2b'],
            ['h3a', 'h3b'],
          ].map(([top, bottom], i) => (
            <linearGradient key={i} id={`${uid}-h${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={stop(top as string)} />
              <stop offset="1" style={stop(bottom as string)} />
            </linearGradient>
          ))}
        </defs>
        {has('rainbow') && <Decor id="rainbow" />}
        {/* every hill with its own rim and fringe of blades, then what stands on it */}
        <path d={`${HILLS[0]} V240 H0Z`} fill={`url(#${uid}-h0)`} />
        {rim(0)}
        {ART.bushes.map((bush, i) => (
          <BushArt key={i} bush={bush} />
        ))}
        {has('birdhouse') && <Decor id="birdhouse" />}
        <path d={`${HILLS[1]} V240 H0Z`} fill={`url(#${uid}-h1)`} />
        {rim(1)}
        <path d={`${HILLS[2]} V240 H0Z`} fill={`url(#${uid}-h2)`} />
        {rim(2)}
        {ART.patches.map((p, i) => (
          <ellipse
            key={i}
            cx={p.cx.toFixed(1)}
            cy={p.cy.toFixed(1)}
            rx={p.rx.toFixed(1)}
            ry={p.ry.toFixed(1)}
            style={p.light ? fill('rim') : { fill: '#1e3a12' }}
            opacity="0.06"
          />
        ))}
        <g className="garden__wild" strokeLinecap="round" fill="none">
          <path d={ART.wild.stems} style={line('blade1')} strokeWidth="0.55" />
          {ART.wild.petals.map(({ color, d }) => (
            <path key={color} d={d} stroke={color} strokeWidth="1.05" />
          ))}
          <path d={ART.wild.middles} stroke="#f2b632" strokeWidth="0.9" />
        </g>
        {/* stones and mushrooms, where no plot and no pond is */}
        <g className="garden__decor">
          <Stones x={194} y={152} scale={0.5} />
          <Stones x={62} y={232} scale={0.7} />
          <Mushrooms x={385} y={208} scale={0.72} />
          {!(startBed && empty) && <Mushrooms x={158} y={232} scale={0.85} />}
        </g>
      </svg>

      {/* the living layer: grass, plants, butterflies, fireflies */}
      <svg
        className="garden__scene"
        viewBox="0 0 400 240"
        preserveAspectRatio="xMidYMax slice"
        role={onPlot ? 'group' : undefined}
        aria-label={onPlot ? label : undefined}
        aria-hidden={onPlot ? undefined : true}
        focusable="false"
      >
        {ART.clumps.map((clump, i) => (
          <g
            key={i}
            transform={`translate(${clump.x.toFixed(1)} ${clump.y.toFixed(1)}) scale(${clump.scale.toFixed(2)})`}
          >
            {/* every second clump sways: the wind is still seen, with half the work for the browser */}
            <g
              className={i % 2 ? undefined : 'garden__tuft'}
              style={i % 2 ? undefined : { animationDelay: `${clump.delay}s` }}
            >
              <path d={clump.dark} style={fill('blade1')} />
              <path d={clump.light} style={fill('blade2')} />
            </g>
          </g>
        ))}
        {/* the tree, the hive and the pond stand in front of the grass */}
        {has('tree') && <Decor id="tree" />}
        {has('beehive') && <Decor id="beehive" still={still || night} />}
        {has('pond') && <Decor id="pond" />}
        {startBed && empty && <StartBed />}

        {plots.map(([x, y, size], i) => {
          const plant = plants[i] ?? null;
          if (!plant && !onPlot) return null;
          const art = (
            <svg
              x={x - size / 2}
              y={y - size}
              width={size}
              height={size}
              viewBox="0 0 32 32"
              overflow="visible"
            >
              {/* phones draw the plants a little bigger (CSS), growing from the foot */}
              <g className="garden__size">
                {/* a bigger invisible target makes small plants easy to tap */}
                {onPlot && <rect x="-4" y="-4" width="40" height="40" fill="transparent" />}
                {onPlot && (
                  <ellipse className="garden__plot-ring" cx="16" cy="28.4" rx="13.5" ry="4.6" />
                )}
                {/* a new key (another flower planted) plays the growing animation */}
                <g className="garden__grow" key={plant ? plant.variety : 'empty'}>
                  <g className="garden__plant">
                    {plant ? (
                      <PlantArt stage={plant.stage} variety={plant.variety} seed={i} />
                    ) : (
                      <EmptyPlot />
                    )}
                  </g>
                </g>
              </g>
            </svg>
          );
          if (!onPlot) return <g key={i}>{art}</g>;
          return (
            <g
              key={i}
              className={plant ? 'garden__plot' : 'garden__plot garden__plot--empty'}
              role="button"
              tabIndex={0}
              aria-label={plotLabel?.(i)}
              onClick={() => onPlot(i)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onPlot(i);
                }
              }}
            >
              {art}
            </g>
          );
        })}
        {has('butterflies') && !night && (
          // they fly across the whole garden and sit on the flowers now and then
          <g className="garden__flight">
            {still ? <Decor id="butterflies" /> : <ButterflyFlight plans={butterflyPlans} />}
          </g>
        )}
        {dusk && (
          <g className="garden__flies">
            {ART.fireflies.map((c, i) => (
              <circle
                key={i}
                className="garden__fly"
                style={{ animationDelay: `-${(i * 0.6).toFixed(1)}s, -${(i * 0.37).toFixed(1)}s` }}
                cx={c.cx.toFixed(1)}
                cy={c.cy.toFixed(1)}
                r={c.r}
              />
            ))}
          </g>
        )}
      </svg>

      {!dusk && (
        <div className="garden__birds" aria-hidden="true">
          {BIRDS.map(([top, delay], i) => (
            <div
              key={i}
              className="garden__bird"
              style={{ top: `${top}px`, animationDelay: `-${delay}s` }}
            >
              <svg viewBox="0 0 16 10">
                <path
                  d="M0 4 Q4 0 8 5 Q12 0 16 4"
                  stroke="#3b4a5c"
                  strokeWidth="1.4"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          ))}
        </div>
      )}
      {night && <div className="garden__shoot" aria-hidden="true" />}

      {raining && (
        <div className="garden__rain" aria-hidden="true">
          {Array.from({ length: 28 }, (_, i) => (
            <span
              key={i}
              style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.12}s` }}
            />
          ))}
        </div>
      )}
      {children}
    </div>
  );
}
