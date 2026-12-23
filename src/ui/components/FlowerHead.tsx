import type { ReactNode } from 'react';
import type { VarietyId } from '../../core/gardenLife';
import { LEAF, STEM } from './plantParts';
import { dots } from './svgPath';

/*
 * The head of a flower of each kind, centred around (16, 10) in the 32 × 32 box of a plant. The style is
 * simple on purpose: flat colours, a thin darker outline, and a few small details inside (a lighter tip,
 * a vein, seeds in the middle).
 */

/** A point `radius` away from the middle of the flower, `angle` degrees clockwise from the top. */
function at(angle: number, radius: number): [number, number] {
  const a = (angle * Math.PI) / 180;
  return [
    Number((16 + Math.sin(a) * radius).toFixed(2)),
    Number((10 - Math.cos(a) * radius).toFixed(2)),
  ];
}

/** `count` points evenly round the middle of the flower. */
function around(count: number, radius: number, turn = 0): [number, number][] {
  return Array.from({ length: count }, (_, i) => at((360 / count) * i + turn, radius));
}

/** The same small ellipse on every petal, as one path. */
function spots(count: number, rx: number, ry: number, distance: number, turn = 0): string {
  return Array.from({ length: count }, (_, i) => {
    const angle = (360 / count) * i + turn;
    const [x1, y1] = at(angle, distance + ry);
    const [x2, y2] = at(angle, distance - ry);
    const arc = `A${rx} ${ry} ${angle.toFixed(1)} 1 1`;
    return `M${x1} ${y1}${arc} ${x2} ${y2}${arc} ${x1} ${y1}Z`;
  }).join('');
}

/** A line along every petal, from radius `from` to `to`; `spread` adds a shorter one on each side. */
function lines(count: number, from: number, to: number, turn = 0, spread = 0): string {
  const line = (angle: number, end: number) => `M${at(angle, from)}L${at(angle, end)}`;
  return Array.from({ length: count }, (_, i) => {
    const angle = (360 / count) * i + turn;
    if (!spread) return line(angle, to);
    const side = from + (to - from) * 0.72;
    return line(angle, to) + line(angle - spread, side) + line(angle + spread, side);
  }).join('');
}

/** Petals around the middle: `count` ellipses, each with a lighter tip and a vein (when given). */
function Ring({
  count,
  rx,
  ry,
  distance,
  fill,
  stroke,
  light,
  vein,
  spread,
  turn = 0,
}: {
  count: number;
  rx: number;
  ry: number;
  distance: number;
  fill: string;
  stroke: string;
  light?: string;
  vein?: string;
  /** Three veins on a petal instead of one, this many degrees apart. */
  spread?: number;
  turn?: number;
}) {
  return (
    <>
      <g fill={fill} stroke={stroke} strokeWidth="0.7">
        {Array.from({ length: count }, (_, i) => (
          <ellipse
            key={i}
            cx="16"
            cy={10 - distance}
            rx={rx}
            ry={ry}
            transform={`rotate(${(360 / count) * i + turn} 16 10)`}
          />
        ))}
      </g>
      {light && (
        <path d={spots(count, rx * 0.56, ry * 0.44, distance + ry * 0.32, turn)} fill={light} />
      )}
      {vein && (
        <path
          d={lines(count, distance - ry * 0.5, distance + ry * 0.42, turn, spread)}
          stroke={vein}
          strokeWidth="0.45"
          strokeLinecap="round"
        />
      )}
    </>
  );
}

/** The round middle of a flower: seeds in a circle and a little light on the top left. */
function Middle({
  r,
  fill,
  stroke,
  seeds,
  shine,
}: {
  r: number;
  fill: string;
  stroke: string;
  seeds: string;
  shine: string;
}) {
  const [x1, y1] = at(-80, r * 0.68);
  const [x2, y2] = at(-10, r * 0.68);
  return (
    <>
      <circle cx="16" cy="10" r={r} fill={fill} stroke={stroke} strokeWidth="0.7" />
      <g fill="none" strokeLinecap="round">
        <path d={dots([[16, 10.2], ...around(7, r * 0.6, 40)])} stroke={seeds} strokeWidth="0.65" />
        <path
          d={`M${x1} ${y1}A${r * 0.68} ${r * 0.68} 0 0 1 ${x2} ${y2}`}
          stroke={shine}
          strokeWidth="0.6"
        />
      </g>
    </>
  );
}

/** The same drawing on the other side of the stem. */
function Mirrored({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="translate(32 0) scale(-1 1)">{children}</g>
    </>
  );
}

const CORNFLOWER =
  'M16 3 L17.4 7 L21.5 5.2 L19.4 9 L23.5 10.6 L19.2 11.6 L21 15.6 L16.9 13.4 L16 17.5 L15.1 13.4 L11 15.6 L12.8 11.6 L8.5 10.6 L12.6 9 L10.5 5.2 L14.6 7 Z';

/** The eight tips of the cornflower, seen from its middle (16, 10.3). */
const CORNFLOWER_RAYS =
  'M16 7V4.6M17.9 8.1L20 6.4M18.8 10.4L21.6 10.6M18 12.2L19.6 14.2M16 13.4V15.8M14 12.2L12.4 14.2M13.2 10.4L10.4 10.6M14.1 8.1L12 6.4';

const LAVENDER = [3, 5.6, 8.2, 10.8, 13.4].flatMap((y, i): [number, number][] => [
  [14.6, y],
  [17.4, y + (i % 2 ? 0.6 : 0)],
]);

const HYACINTH = [
  [16, 2.6],
  [14, 5],
  [18, 5],
  [13.4, 8],
  [16, 7.6],
  [18.6, 8],
  [13.6, 11],
  [16, 10.6],
  [18.4, 11],
  [16, 13.4],
] as const;

export function FlowerHead({ variety }: { variety: VarietyId }): ReactNode {
  switch (variety) {
    case 'daisy':
      return (
        <>
          <Ring
            count={9}
            rx={1.7}
            ry={3.6}
            distance={3.8}
            fill="#ffffff"
            stroke="#c9d3c4"
            vein="#d3ddcc"
            spread={7}
          />
          <Middle r={2.8} fill="#ffc83d" stroke="#d99a12" seeds="#e0990f" shine="#ffe89c" />
        </>
      );
    case 'tulip':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          <path
            d="M10.5 6 L13 9 L16 4.5 L19 9 L21.5 6 C22.5 12 20 15.5 16 15.5 C12 15.5 9.5 12 10.5 6 Z"
            fill="#e94a60"
            stroke="#c23a4e"
            strokeWidth="0.8"
          />
          <path
            d="M16 4.5C18.4 7.4 19.6 10.6 18.6 13.4C18 14.8 17 15.4 16 15.4C15 15.4 14 14.8 13.4 13.4C12.4 10.6 13.6 7.4 16 4.5Z"
            fill="#f76d7e"
            stroke="#c23a4e"
            strokeWidth="0.6"
          />
          <path
            d="M16 7.4V13.6M14.9 9.4C14.6 11 14.7 12.4 15.1 13.5M17.1 9.4C17.4 11 17.3 12.4 16.9 13.5"
            stroke="#e0485d"
            strokeWidth="0.45"
          />
          <path
            d="M11.2 8.2C11 10.8 11.6 13 12.8 14.2M14.5 8.4C14 9.6 13.8 10.8 14 12"
            stroke="#ff9dab"
            strokeWidth="0.7"
          />
        </g>
      );
    case 'bellflower':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          <path
            d="M16 5 C12 5 11 10 10 13.5 L12 12.6 L14 14 L16 12.8 L18 14 L20 12.6 L22 13.5 C21 10 20 5 16 5 Z"
            fill="#7d8cf0"
            stroke="#4f5cc4"
            strokeWidth="0.8"
          />
          <path d="M13.4 6.9C12.3 8.6 11.9 10.4 11.4 12.1" stroke="#abb5ff" strokeWidth="1" />
          <path
            d="M16 6.6V12M14.6 7C13.9 9 13.8 11 14 13M17.4 7C18.1 9 18.2 11 18 13M19.1 7.6C20 9.2 20.2 10.8 20.5 12"
            stroke="#5d6bd6"
            strokeWidth="0.5"
          />
          <path
            d="M13.6 6.1C13.8 4.6 14.8 3.8 16 3.8C17.2 3.8 18.2 4.6 18.4 6.1L17.1 5.6L16 6.9L14.9 5.6Z"
            fill={LEAF}
            stroke={STEM}
            strokeWidth="0.5"
          />
        </g>
      );
    case 'poppy':
      return (
        <>
          <Ring
            count={4}
            rx={4.2}
            ry={4}
            distance={3.2}
            fill="#ff6b3d"
            stroke="#d1461e"
            light="#ff8a62"
            vein="#e2542a"
            spread={17}
          />
          <path d={spots(4, 1.5, 1.2, 2.7, 0)} fill="#8f2410" opacity="0.6" />
          <circle cx="16" cy="10" r="2.4" fill="#2a1d1a" />
          <g strokeLinecap="round">
            <path d={dots(around(10, 3.2))} stroke="#2a1d1a" strokeWidth="0.7" />
            <path d={lines(6, 0.3, 1.5)} stroke="#7d6558" strokeWidth="0.4" />
          </g>
        </>
      );
    case 'lavender':
      return (
        <>
          <path
            d="M13.6 15C12.4 15.2 11.6 14.6 11.2 13.6C12.4 13.4 13.3 13.9 13.6 15ZM18.4 15.2C19.6 15.4 20.4 14.8 20.8 13.8C19.6 13.6 18.7 14.1 18.4 15.2Z"
            fill={LEAF}
            stroke={STEM}
            strokeWidth="0.4"
          />
          <g fill="#a678e3" stroke="#7d4fbf" strokeWidth="0.5">
            {LAVENDER.map(([x, y]) => (
              <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="1.6" ry="1.9" />
            ))}
          </g>
          <g fill="#bd97f0" stroke="#7d4fbf" strokeWidth="0.45">
            {[1.6, 4.5, 7.1, 9.8, 12.4].map((y) => (
              <ellipse key={y} cx="16" cy={y} rx="1.1" ry="1.3" />
            ))}
          </g>
          <path
            d={dots(LAVENDER.map(([x, y]) => [x + (x < 16 ? -0.6 : 0.5), y - 0.6]))}
            stroke="#d6bdf8"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </>
      );
    case 'cornflower':
      return (
        <>
          <path
            d={CORNFLOWER}
            fill="#3d7bf0"
            stroke="#2856b8"
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <path d={CORNFLOWER_RAYS} stroke="#8db6ff" strokeWidth="0.6" strokeLinecap="round" />
          <path
            d={CORNFLOWER}
            transform="translate(16 10.3) rotate(22.5) scale(0.5) translate(-16 -10.3)"
            fill="#2f63d4"
            stroke="#2856b8"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="10.3" r="1.7" fill="#26338a" />
          <path
            d={dots([[16, 10.3], ...around(5, 1).map(([x, y]) => [x, y + 0.3])])}
            stroke="#a99cff"
            strokeWidth="0.55"
            strokeLinecap="round"
          />
        </>
      );
    case 'sunflower':
      return (
        <>
          <Ring
            count={14}
            rx={1.5}
            ry={3.2}
            distance={5.5}
            fill="#f2b11b"
            stroke="#d18a00"
            turn={360 / 28}
          />
          <Ring
            count={14}
            rx={1.6}
            ry={3.6}
            distance={5.4}
            fill="#ffcf2e"
            stroke="#e09a00"
            light="#ffe07a"
            vein="#eba912"
          />
          <circle cx="16" cy="10" r="4.2" fill="#7a4a1c" stroke="#5a3410" strokeWidth="0.7" />
          <circle cx="16" cy="10" r="2.2" fill="#633a12" />
          <g strokeLinecap="round">
            <path d={dots(around(13, 3.2))} stroke="#b07c3f" strokeWidth="0.7" />
            <path d={dots([[16, 10], ...around(7, 1.4, 20)])} stroke="#97662f" strokeWidth="0.6" />
          </g>
        </>
      );
    case 'rose':
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          {/* the green leaves under the flower */}
          <path
            d="M13.4 14.2C12.6 15.8 11.4 16.8 10 17.2C11.8 17.6 13.8 17 15 15.6ZM18.6 14.2C19.4 15.8 20.6 16.8 22 17.2C20.2 17.6 18.2 17 17 15.6Z"
            fill={LEAF}
            stroke={STEM}
            strokeWidth="0.5"
          />
          <Ring
            count={5}
            rx={3.7}
            ry={3.1}
            distance={3.2}
            fill="#e0304a"
            stroke="#a8243a"
            light="#ee4f66"
            turn={36}
          />
          <circle cx="16" cy="10" r="4.3" fill="#ec4259" stroke="#a8243a" strokeWidth="0.7" />
          <g fill="none">
            <path
              d="M12.9 10.4C12.7 6.8 19.3 6.6 19.3 10.2C19.3 12.8 15 13 14.7 10.7C14.5 9.1 17.5 8.8 17.4 10.5"
              stroke="#a8243a"
              strokeWidth="0.7"
            />
            <path d="M13.9 8.3C14.9 7.4 16.6 7.2 17.8 7.9" stroke="#ff8fa0" strokeWidth="0.6" />
          </g>
        </g>
      );
    case 'marigold':
      return (
        <>
          <Ring
            count={12}
            rx={1.9}
            ry={3.2}
            distance={4.2}
            fill="#ff9d2e"
            stroke="#d96f00"
            light="#ffb861"
          />
          <Ring
            count={8}
            rx={1.6}
            ry={2.4}
            distance={2.2}
            fill="#ffc04d"
            stroke="#d96f00"
            light="#ffdb8f"
          />
          <Ring
            count={5}
            rx={1}
            ry={1.4}
            distance={1.1}
            fill="#ffab38"
            stroke="#c96200"
            turn={20}
          />
          <circle cx="16" cy="10" r="0.8" fill="#b85a00" />
        </>
      );
    case 'violet':
      return (
        <>
          <Ring
            count={5}
            rx={3}
            ry={3.6}
            distance={3.2}
            fill="#8b5cf6"
            stroke="#5b34c4"
            light="#a583fa"
            vein="#5b34c4"
            spread={15}
          />
          <path d={spots(5, 1, 0.8, 2.3)} fill="#efe6ff" opacity="0.85" />
          <circle cx="16" cy="10" r="1.8" fill="#ffd23f" stroke="#c99400" strokeWidth="0.6" />
          <path
            d={dots([
              [16, 10],
              [15.3, 9.5],
              [16.7, 9.5],
            ])}
            stroke="#e88a12"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
        </>
      );
    case 'daffodil':
      return (
        <>
          <Ring
            count={6}
            rx={2.6}
            ry={4.2}
            distance={4}
            fill="#fff2a8"
            stroke="#d9b93a"
            light="#fffad8"
            vein="#e6ca62"
            spread={8}
          />
          {/* the trumpet with its wavy edge */}
          <path
            d={spots(10, 1.1, 0.9, 2.8)}
            fill="#ff9d2e"
            stroke="#d96f00"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <circle cx="16" cy="10" r="2.9" fill="#ff9d2e" />
          <circle cx="16" cy="10" r="1.9" fill="#e97c10" />
          <path
            d={dots([[16, 10], ...around(5, 1)])}
            stroke="#ffd97a"
            strokeWidth="0.7"
            strokeLinecap="round"
          />
        </>
      );
    case 'forgetmenot':
      return (
        <>
          <Ring
            count={5}
            rx={2.8}
            ry={2.8}
            distance={3.4}
            fill="#8fd0ff"
            stroke="#4a94d6"
            light="#bfe5ff"
            vein="#5fa9e4"
            spread={14}
          />
          <path d={spots(5, 0.8, 0.8, 2.2)} fill="#ffffff" />
          <circle cx="16" cy="10" r="1.7" fill="#ffd84d" stroke="#e0a800" strokeWidth="0.7" />
          <circle cx="16" cy="10" r="0.6" fill="#c98a00" />
        </>
      );
    case 'orchid':
      return (
        <>
          <Ring
            count={3}
            rx={2.4}
            ry={5.2}
            distance={4.4}
            fill="#fbd3ee"
            stroke="#d06bb0"
            light="#fdeaf7"
            vein="#e59bcd"
            spread={7}
          />
          <Mirrored>
            <ellipse
              cx="10.6"
              cy="11"
              rx="4.4"
              ry="3.2"
              fill="#f4a6dc"
              stroke="#d06bb0"
              strokeWidth="0.7"
            />
            <path
              d="M14.2 10.7C12.2 10 9.8 9.7 7.8 10M14 11.4C12 11.2 9.8 11.4 7.8 12M13.8 12.2C12.4 12.4 11 12.8 9.8 13.3"
              fill="none"
              stroke="#d873b9"
              strokeWidth="0.45"
              strokeLinecap="round"
            />
            <path
              d="M7.8 8.9C9.2 8.2 11.2 8.1 12.6 8.6"
              fill="none"
              stroke="#fdd6f0"
              strokeWidth="0.7"
              strokeLinecap="round"
            />
          </Mirrored>
          <ellipse
            cx="16"
            cy="12"
            rx="2.4"
            ry="3.2"
            fill="#c0268f"
            stroke="#98166f"
            strokeWidth="0.5"
          />
          <path
            d={dots([
              [15.2, 12.4],
              [16.8, 12.4],
              [16, 13.4],
              [15.4, 14.3],
              [16.6, 14.3],
            ])}
            stroke="#ffb3e4"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
          <circle cx="16" cy="10" r="1.3" fill="#ffd23f" stroke="#d59c00" strokeWidth="0.4" />
        </>
      );
    case 'lily':
      return (
        <>
          <Ring
            count={6}
            rx={2.2}
            ry={5.4}
            distance={4.6}
            fill="#fff0f5"
            stroke="#e68fb0"
            vein="#f2a8c4"
          />
          <path
            d={dots([...around(6, 3.4, 11), ...around(6, 3.9, -10), ...around(6, 5, 7)])}
            stroke="#e4749f"
            strokeWidth="0.55"
            strokeLinecap="round"
          />
          <circle cx="16" cy="10" r="1.1" fill="#d8ecb4" />
          <path
            d="M16 10L13.2 7.2M16 10L18.8 7.2M16 10L14.7 6M16 10L17.3 6M16 10V5.6"
            stroke="#e0a800"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
          <g fill="#c2571a" stroke="#97400e" strokeWidth="0.3">
            <ellipse cx="13" cy="7" rx="0.9" ry="0.7" />
            <ellipse cx="19" cy="7" rx="0.9" ry="0.7" />
            <ellipse cx="14.5" cy="5.6" rx="0.9" ry="0.7" />
            <ellipse cx="17.5" cy="5.6" rx="0.9" ry="0.7" />
            <ellipse cx="16" cy="5" rx="0.9" ry="0.7" />
          </g>
        </>
      );
    case 'peony':
      return (
        <>
          <Ring
            count={9}
            rx={2.7}
            ry={2.4}
            distance={4.6}
            fill="#ffbdd0"
            stroke="#e07a9a"
            light="#ffd6e2"
          />
          <circle cx="16" cy="10" r="4.6" fill="#ffb3c8" />
          <Ring
            count={7}
            rx={2.6}
            ry={3.4}
            distance={2.4}
            fill="#ff8fb0"
            stroke="#e07a9a"
            light="#ffabc4"
          />
          <circle cx="16" cy="10" r="2.3" fill="#ff6f96" stroke="#dd5a80" strokeWidth="0.5" />
          <path
            d="M14.7 10.3C14.6 8.4 17.4 8.4 17.4 10.2C17.4 11.6 15.6 11.6 15.6 10.4"
            fill="none"
            stroke="#d84b74"
            strokeWidth="0.55"
            strokeLinecap="round"
          />
        </>
      );
    case 'iris':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          <path
            d="M16 3 C19 6 18.5 10 16 11 C13.5 10 13 6 16 3 Z"
            fill="#9a7cf2"
            stroke="#4c2f9e"
            strokeWidth="0.8"
          />
          <path
            d="M16 5V9.6M15 6.6C14.8 7.8 14.9 8.8 15.3 9.7M17 6.6C17.2 7.8 17.1 8.8 16.7 9.7"
            stroke="#6d4bd0"
            strokeWidth="0.45"
          />
          <path d="M14.4 5.9C14.1 6.9 14 7.9 14.2 8.8" stroke="#c6b3ff" strokeWidth="0.6" />
          <Mirrored>
            <path
              d="M16 11 C11 9 8 11 8.5 15 C12 15 14.5 13.5 16 11 Z"
              fill="#7b5ae0"
              stroke="#4c2f9e"
              strokeWidth="0.8"
            />
            <path
              d="M14.2 11.5C12.2 11.6 10.6 12.6 9.6 14.2M13.8 12.4C12.6 12.7 11.7 13.3 11 14.2"
              stroke="#5636bb"
              strokeWidth="0.45"
            />
            <path d="M9.4 12.3C10.2 11 11.6 10.5 13.2 10.6" stroke="#a992f7" strokeWidth="0.7" />
          </Mirrored>
          <path
            d="M14.5 11.5 L16 14 L17.5 11.5 Q16 10.4 14.5 11.5Z"
            fill="#ffd23f"
            stroke="#c99400"
            strokeWidth="0.6"
          />
          <path
            d={dots([
              [15.5, 11.7],
              [16.5, 11.7],
              [16, 12.6],
            ])}
            stroke="#ef8a17"
            strokeWidth="0.55"
          />
        </g>
      );
    case 'hyacinth':
      return (
        <>
          <g fill="#f08ac4" stroke="#c4548f" strokeWidth="0.5">
            {HYACINTH.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="1.9" />
            ))}
          </g>
          {/* every little bell is a star with a dark middle */}
          <g strokeLinecap="round">
            <path
              d={HYACINTH.map(
                ([x, y]) =>
                  `M${x} ${y - 1.05}V${y + 1.05}M${x - 1} ${y - 0.5}L${x + 1} ${y + 0.5}M${x + 1} ${y - 0.5}L${x - 1} ${y + 0.5}`,
              ).join('')}
              stroke="#ffc6e4"
              strokeWidth="0.6"
            />
            <path d={dots(HYACINTH)} stroke="#c4548f" strokeWidth="0.75" />
          </g>
        </>
      );
    case 'crocus':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          <Mirrored>
            <path
              d="M11 14 C10 8 12.5 4.5 14.5 4 C15 8 14 12 11 14 Z"
              fill="#c69cf0"
              stroke="#7e3fb8"
              strokeWidth="0.8"
            />
            <path
              d="M13.4 6.4C12.4 8.4 11.9 10.6 11.8 12.6M14 8C13.6 9.8 13 11.4 12.2 12.8"
              stroke="#9c60d2"
              strokeWidth="0.45"
            />
          </Mirrored>
          <path
            d="M16 2.6 C19 6 19 11 16 14.5 C13 11 13 6 16 2.6 Z"
            fill="#a974e8"
            stroke="#7e3fb8"
            strokeWidth="0.8"
          />
          <path d="M14.7 6C14.1 7.6 14 9.6 14.5 11.2" stroke="#d3b1fa" strokeWidth="0.7" />
          <path d="M17.3 6.2C17.8 7.8 17.8 9.8 17.4 11.2" stroke="#8a52cc" strokeWidth="0.45" />
          <path d="M16 6.4 V12" stroke="#ff9d2e" strokeWidth="1.2" />
          <path d="M15.8 6.6V11.4" stroke="#ffc266" strokeWidth="0.5" />
        </g>
      );
    case 'carnation':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          {/* the green cup under the petals */}
          <path
            d="M13.8 13.4L14.7 17C15.4 17.4 16.6 17.4 17.3 17L18.2 13.4Z"
            fill={LEAF}
            stroke={STEM}
            strokeWidth="0.6"
          />
          <path
            d="M9 12 L10 7 L12 9 L13 4.5 L15 8 L16 3.5 L17 8 L19 4.5 L20 9 L22 7 L23 12 C20 15 12 15 9 12 Z"
            fill="#f2506a"
            stroke="#b8243f"
            strokeWidth="0.7"
          />
          <path
            d="M10.4 9.4L10.9 11.6M12.7 7.2L13 10M19.3 7.2L19 10M21.6 9.4L21.1 11.6M16 5.6V8"
            stroke="#ff8b9d"
            strokeWidth="0.6"
          />
          <path
            d="M11.5 12.5 L13 9.5 L14.5 12 L16 8.5 L17.5 12 L19 9.5 L20.5 12.5 C18 13.9 14 13.9 11.5 12.5Z"
            fill="#ff8fa0"
            stroke="#b8243f"
            strokeWidth="0.6"
          />
          <path
            d="M13.6 12.9L14.6 11.6L15.4 13L16 11L16.6 13L17.4 11.6L18.4 12.9C17 13.5 15 13.5 13.6 12.9Z"
            fill="#ffc0ca"
          />
        </g>
      );
    case 'cosmos':
      return (
        <>
          <Ring
            count={8}
            rx={2.2}
            ry={4}
            distance={4.2}
            fill="#ff9ccf"
            stroke="#d46aa4"
            light="#ffbfe0"
            vein="#e67eb6"
            spread={8}
          />
          <path
            d={dots(around(12, 3.5, 15))}
            stroke="#e8a21a"
            strokeWidth="0.6"
            strokeLinecap="round"
          />
          <Middle r={2.6} fill="#ffc83d" stroke="#d99a12" seeds="#dd930c" shine="#ffe89c" />
        </>
      );
    case 'lotus':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          <Mirrored>
            <path
              d="M16 14.4C12 15.8 8 15 5.8 12.2C9.4 10.8 13.2 11.6 16 14.4Z"
              fill="#ffdce8"
              stroke="#d0618c"
              strokeWidth="0.7"
            />
            <path
              d="M16 14 C9 14 6 10 6.5 7 C10 7.5 13 10 16 14 Z"
              fill="#ffc6da"
              stroke="#d0618c"
              strokeWidth="0.8"
            />
            <path
              d="M14 13C11.4 12 9 10.4 7.8 8.4M12.6 11.4C11.2 10.4 9.9 9.4 9 8.4"
              stroke="#ec93b4"
              strokeWidth="0.45"
            />
          </Mirrored>
          <Mirrored>
            <path
              d="M16 14 C11 12 10 7 11.5 4 C14.5 6 16 10 16 14 Z"
              fill="#ffa8c8"
              stroke="#d0618c"
              strokeWidth="0.8"
            />
            <path d="M14.9 12C13.2 10.2 12.2 7.8 12.1 5.8" stroke="#e57ba2" strokeWidth="0.45" />
          </Mirrored>
          <path
            d="M16 14 C13.5 10 14 5 16 2.5 C18 5 18.5 10 16 14 Z"
            fill="#ff8ab4"
            stroke="#d0618c"
            strokeWidth="0.8"
          />
          <path
            d="M16 5.4V11.8M17 7C17.2 8.6 17.1 10 16.7 11.4"
            stroke="#e0628f"
            strokeWidth="0.45"
          />
          <path d="M15 5.8C14.6 7.4 14.6 9 14.9 10.6" stroke="#ffbdd3" strokeWidth="0.7" />
        </g>
      );
    case 'sakura':
      return (
        <>
          <g fill="#ffd1e0" stroke="#e89ab6" strokeWidth="0.7">
            {[0, 72, 144, 216, 288].map((angle) => (
              <path
                key={angle}
                d="M16 10 C13 7.7 12.8 4.4 14.9 3.2 L16 4.4 L17.1 3.2 C19.2 4.4 19 7.7 16 10 Z"
                transform={`rotate(${angle} 16 10)`}
              />
            ))}
          </g>
          <path d={spots(5, 1.3, 1, 4.6)} fill="#ffe6ee" />
          <path d={spots(5, 1, 1.2, 2.2)} fill="#f7a3bf" />
          <g strokeLinecap="round">
            <path d={lines(5, 1, 3.1) + lines(5, 1, 3.6, 36)} stroke="#dd5f82" strokeWidth="0.4" />
            <path
              d={dots([...around(5, 3.2), ...around(5, 3.7, 36)])}
              stroke="#ffc233"
              strokeWidth="0.8"
            />
          </g>
          <circle cx="16" cy="10" r="1.3" fill="#e8627f" stroke="#c4425f" strokeWidth="0.4" />
        </>
      );
    case 'golden':
      return (
        <>
          <Ring
            count={6}
            rx={2.6}
            ry={4.2}
            distance={4}
            fill="#ffd23f"
            stroke="#c99400"
            light="#ffe88e"
            vein="#dfa910"
            spread={8}
          />
          <Middle r={2.8} fill="#fff4c2" stroke="#c99400" seeds="#e0b02c" shine="#ffffff" />
          <Sparkle d="M26 2 l0.8 2 2 0.8 -2 0.8 -0.8 2 -0.8 -2 -2 -0.8 2 -0.8 z" />
        </>
      );
    // flowers of the week (the weekly chest): a soft violet glow marks them (see HeadGlow)
    case 'edelweiss':
      return (
        <g strokeLinejoin="round" strokeLinecap="round">
          <WeeklySparkle />
          <g fill="#ffffff" stroke="#9aa79a" strokeWidth="0.6">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
              <path
                key={angle}
                d="M16 10 L14.2 5.5 L16 2 L17.8 5.5 Z"
                transform={`rotate(${angle} 16 10)`}
              />
            ))}
          </g>
          <path d={lines(8, 3.4, 6.4)} stroke="#c3ccc0" strokeWidth="0.45" />
          <g fill="#f3f7ee" stroke="#aab5a8" strokeWidth="0.45">
            {[22.5, 67.5, 112.5, 157.5, 202.5, 247.5, 292.5, 337.5].map((angle) => (
              <path
                key={angle}
                d="M16 10 L15 7.2 L16 5.2 L17 7.2 Z"
                transform={`rotate(${angle} 16 10)`}
              />
            ))}
          </g>
          <g fill="#d8d36a" stroke="#a9a33c" strokeWidth="0.35">
            {[[16, 10], ...around(6, 1.6)].map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r="0.85" />
            ))}
          </g>
        </g>
      );
    case 'gerbera':
      return (
        <>
          <WeeklySparkle />
          <Ring
            count={16}
            rx={1.1}
            ry={3.6}
            distance={4.6}
            fill="#ff7a59"
            stroke="#d4512f"
            light="#ff9c81"
          />
          <Ring
            count={12}
            rx={0.9}
            ry={2.2}
            distance={2.6}
            fill="#ffb24a"
            stroke="#d98a1c"
            light="#ffd18c"
          />
          <circle cx="16" cy="10" r="2.1" fill="#5a3a22" stroke="#41270f" strokeWidth="0.4" />
          <g strokeLinecap="round">
            <path d={dots(around(11, 2.2))} stroke="#ffd98f" strokeWidth="0.6" />
            <path d={dots([[16, 10], ...around(5, 1)])} stroke="#9a6d45" strokeWidth="0.5" />
          </g>
        </>
      );
    case 'magnolia':
      return (
        <g strokeLinejoin="round" strokeLinecap="round" fill="none">
          <WeeklySparkle />
          <Mirrored>
            <path
              d="M16 14 C10 13 7.5 8 9 4.5 C12 5.5 14.5 9 16 14 Z"
              fill="#ffe1ec"
              stroke="#c77a9c"
              strokeWidth="0.7"
            />
            <path
              d="M14.4 12C12.2 10.6 10.4 8.4 9.8 6.2M14.2 10.4C13 9 11.8 7.6 10.8 6.4"
              stroke="#eab2c9"
              strokeWidth="0.45"
            />
          </Mirrored>
          <path
            d="M16 14 C12.5 11 12.5 5 16 1.8 C19.5 5 19.5 11 16 14 Z"
            fill="#ffc2d8"
            stroke="#c77a9c"
            strokeWidth="0.7"
          />
          <path d="M14.5 5.2C13.8 7 13.8 9.2 14.5 11" stroke="#ffe3ee" strokeWidth="0.8" />
          <path
            d="M16 13 V6M17.2 11.4C17.6 9.8 17.6 8.2 17.3 6.8"
            stroke="#e79ab8"
            strokeWidth="0.55"
          />
          <path
            d="M13.6 12.8C13.6 14.8 14.6 15.8 16 15.8C17.4 15.8 18.4 14.8 18.4 12.8L17.2 13.6L16 12.4L14.8 13.6Z"
            fill={LEAF}
            stroke={STEM}
            strokeWidth="0.5"
          />
        </g>
      );
    case 'snowdrop':
      return (
        <g strokeLinecap="round" fill="none">
          <WeeklySparkle />
          {/* the stem bends over and the white bell hangs from it */}
          <path
            d="M14.7 13C14.7 8 17.6 4.7 21.2 5.3C23.1 5.6 24.3 6.9 24.3 8.4L22.8 8.4C22.8 7.6 22.1 7.1 21 6.9C18.7 6.5 17.3 8.9 17.3 13Z"
            fill={STEM}
          />
          <path d="M15.5 11.6C15.8 8.6 17.8 6.2 20.6 6" stroke="#67b04a" strokeWidth="0.55" />
          <g stroke="#a9b8c6" strokeWidth="0.6" strokeLinejoin="round">
            <path
              d="M23.5 8.5 C20.5 9 19.5 12.5 20.5 15 C22 14 23.5 12 23.5 8.5 Z"
              fill="#ffffff"
            />
            <path
              d="M23.5 8.5 C26.5 9 27.5 12.5 26.5 15 C25 14 23.5 12 23.5 8.5 Z"
              fill="#ffffff"
            />
            <path
              d="M23.5 8.5 C22.1 10.5 22.2 13.7 23.5 15.8 C24.8 13.7 24.9 10.5 23.5 8.5 Z"
              fill="#eef7ff"
            />
          </g>
          <path
            d="M22.3 10.4C21.3 11.4 20.9 12.6 20.9 13.8M24.7 10.4C25.7 11.4 26.1 12.6 26.1 13.8"
            stroke="#d3dee8"
            strokeWidth="0.45"
          />
          <path
            d="M22.9 13.6L23.5 14.4L24.1 13.6"
            stroke="#6fb84f"
            strokeWidth="0.7"
            strokeLinejoin="round"
          />
          <ellipse
            cx="23.5"
            cy="8.4"
            rx="1.1"
            ry="1"
            fill="#7cc25b"
            stroke={STEM}
            strokeWidth="0.4"
          />
        </g>
      );
  }
}

/** A twinkling star next to a special flower. It goes out together with the light when the flower wilts. */
function Sparkle({ d }: { d: string }) {
  return (
    <g className="plant__glow">
      <path className="plant__sparkle" d={d} fill="#ffffff" />
    </g>
  );
}

function WeeklySparkle() {
  return <Sparkle d="M4 3 l0.7 1.8 1.8 0.7 -1.8 0.7 -0.7 1.8 -0.7 -1.8 -1.8 -0.7 1.8 -0.7 z" />;
}

/** The colour and the middle of the light behind the golden flower and the flowers of the week. */
const GLOW: Partial<Record<VarietyId, { color: string; x: number }>> = {
  golden: { color: '#ffe27a', x: 16 },
  edelweiss: { color: '#ddcfff', x: 16 },
  gerbera: { color: '#ddcfff', x: 16 },
  magnolia: { color: '#ddcfff', x: 16 },
  // the bell hangs to the right of the stem
  snowdrop: { color: '#ddcfff', x: 20 },
};

/** That light: it shines behind the stem, and bows together with the head. */
export function HeadGlow({ variety }: { variety: VarietyId }) {
  const glow = GLOW[variety];
  if (!glow) return null;
  return (
    <g className="plant__head">
      <g className="plant__glow" fill={glow.color}>
        <circle cx={glow.x} cy="10" r="9.6" opacity="0.4" />
        <circle cx={glow.x} cy="10" r="7.8" opacity="0.4" />
      </g>
    </g>
  );
}

/** The colour of a fallen petal, per kind: the same as on its head. */
export const PETAL: Record<VarietyId, string> = {
  daisy: '#ffffff',
  tulip: '#e94a60',
  bellflower: '#7d8cf0',
  poppy: '#ff6b3d',
  lavender: '#a678e3',
  cornflower: '#3d7bf0',
  marigold: '#ff9d2e',
  violet: '#8b5cf6',
  daffodil: '#fff2a8',
  forgetmenot: '#8fd0ff',
  peony: '#ff8fb0',
  iris: '#7b5ae0',
  hyacinth: '#f08ac4',
  crocus: '#c69cf0',
  carnation: '#f2506a',
  cosmos: '#ff9ccf',
  sunflower: '#ffcf2e',
  rose: '#e0304a',
  orchid: '#f4a6dc',
  lily: '#fff0f5',
  lotus: '#ffa8c8',
  sakura: '#ffd1e0',
  golden: '#ffd23f',
  edelweiss: '#ffffff',
  gerbera: '#ff7a59',
  magnolia: '#ffc2d8',
  snowdrop: '#ffffff',
};
