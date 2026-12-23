/**
 * The common flowers (for learned words). A head is drawn round its own centre (0, 0) and set on its
 * stem; `u` keeps the ids of the gradients unique on the page. The tools are in kit.tsx.
 */
import {
  Along,
  blossom,
  BLUE_GREEN,
  DEEP_GREEN,
  dots,
  fan,
  Feather,
  frill,
  GREY_GREEN,
  Leaf,
  ovals,
  petal,
  polar,
  rays,
  Ring,
  Round,
  spiral,
  Stem,
  vary,
} from './kit';
import type { Greens } from './kit';
import type { FlowerArt, Part } from './types';

// ---------- daisy ----------

const DaisyHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -8.4]}
      colors={[
        [0, '#cbd6e4'],
        [0.4, '#f3f6fb'],
        [1, '#ffffff'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -8.4]}
      colors={[
        [0, '#b3c1d5'],
        [0.6, '#dfe7f1'],
        [1, '#f6f9fd'],
      ]}
    />
    <Round
      id={`${u}c`}
      r={3}
      light={0.35}
      colors={[
        [0, '#fff0a0'],
        [0.45, '#ffcb2e'],
        [1, '#e59312'],
      ]}
    />
    <Ring
      count={16}
      d={petal(8.5, 1.25, { belly: 0.7, tip: 0.85, base: 0.5 })}
      fills={[`url(#${u}b)`, `url(#${u}b)`, '#ccd7e6']}
      stroke="#a6b6cb"
      width={0.24}
      turn={11}
      uneven={0.8}
    />
    <Ring
      count={16}
      d={petal(8, 1.25, { belly: 0.7, tip: 0.85, base: 0.5 })}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#b1bfd2"
      width={0.24}
      uneven={0.8}
    />
    <circle r="3" cy="0.35" fill="#6b5a2a" opacity="0.22" />
    <circle r="2.75" fill={`url(#${u}c)`} stroke="#c57e10" strokeWidth="0.3" />
    <path d={dots(spiral(26, 2.3).map(([x, y]) => [x, y, 0.19]))} fill="#c77a08" opacity="0.6" />
    <path
      d={dots([
        [-1, -1.1, 0.42],
        [-0.2, -1.5, 0.26],
      ])}
      fill="#fffbe0"
      opacity="0.85"
    />
  </>
);

const daisy: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.3 22.6 16 20" width={1.3} />,
  left: () => <Feather from={[15.8, 26.2]} to={[5.6, 21]} pairs={7} reach={2.1} />,
  right: () => <Feather from={[16.2, 25.2]} to={[26.2, 20.4]} pairs={7} reach={2.1} />,
  upper: () => (
    <>
      <Stem d="M16 22.6C12.6 22 9 20.6 7.6 16.6" width={0.85} />
      <Stem d="M16 20.4C15.7 17 15.8 14.4 16 11" width={1.3} />
    </>
  ),
  heads: [
    { at: [7, 14.6], scale: 0.52, turn: -18, neck: [7.6, 16.8], side: -1, draw: DaisyHead },
    { at: [17, 9], neck: [16, 13], turn: 6, draw: DaisyHead },
  ],
  petal: '#ffffff',
};

// ---------- tulip ----------

const tulip: FlowerArt = {
  lower: () => <Stem d="M16 28C16.4 25 16.3 22.8 16 20" width={1.6} greens={BLUE_GREEN} />,
  left: () => (
    <Leaf from={[15.4, 28]} to={[5.6, 12.6]} width={2.5} bend={3.2} veins={0} greens={BLUE_GREEN} />
  ),
  right: () => (
    <Leaf
      from={[16.6, 28]}
      to={[26.6, 15.4]}
      width={2.4}
      bend={-3.4}
      veins={0}
      greens={BLUE_GREEN}
      shade
    />
  ),
  leafBase: [16, 28],
  upper: () => <Stem d="M16 20.4C15.8 18 15.9 16 16 14" width={1.6} greens={BLUE_GREEN} />,
  heads: [
    {
      at: [16, 15.6],
      neck: [16, 15],
      turn: 3,
      draw: (u) => (
        <>
          <Along
            id={`${u}a`}
            to={[0, -13]}
            colors={[
              [0, '#c21f45'],
              [0.4, '#ee4263'],
              [1, '#ff9aa9'],
            ]}
          />
          <Along
            id={`${u}b`}
            to={[0, -13]}
            colors={[
              [0, '#a3153a'],
              [0.6, '#d93156'],
              [1, '#f56a82'],
            ]}
          />
          <Along
            id={`${u}c`}
            from={[-3.6, -4]}
            to={[3.8, -5]}
            colors={[
              [0, '#ff7e92'],
              [0.5, '#f24968'],
              [1, '#cf2a4e'],
            ]}
          />
          {/* the petals behind, the ones at the sides, the one in front */}
          <path
            d="M-4.2 -4C-5 -8 -3.8 -11 -2.2 -12.6C-0.8 -11 0 -9 0 -5ZM4.2 -4C5 -8 3.8 -11 2.2 -12.6C0.8 -11 0 -9 0 -5Z"
            fill={`url(#${u}b)`}
            stroke="#8f1433"
            strokeWidth="0.32"
            strokeLinejoin="round"
          />
          <path
            d="M0 0C-4.8 0.3 -7 -3.4 -6.2 -7.8C-5.9 -9.6 -5.2 -11 -4.6 -11.8C-2.4 -10 -0.6 -6.4 0 0Z"
            fill={`url(#${u}a)`}
            stroke="#a3183b"
            strokeWidth="0.32"
            strokeLinejoin="round"
          />
          <path
            d="M0 0C4.8 0.3 7 -3.4 6.2 -7.8C5.9 -9.6 5.2 -11 4.6 -11.8C2.4 -10 0.6 -6.4 0 0Z"
            fill={`url(#${u}b)`}
            stroke="#8f1433"
            strokeWidth="0.32"
            strokeLinejoin="round"
          />
          <path
            d="M0 0.3C-3.6 -0.6 -4.4 -5 -2.8 -8.6C-2 -10.2 -0.9 -11.4 0 -12.2C0.9 -11.4 2 -10.2 2.8 -8.6C4.4 -5 3.6 -0.6 0 0.3Z"
            fill={`url(#${u}c)`}
            stroke="#a3183b"
            strokeWidth="0.32"
            strokeLinejoin="round"
          />
          <path
            d="M0 -0.8V-10.4M-1.1 -1.4C-1.8 -4 -1.6 -7 -0.7 -9.6M1.1 -1.4C1.8 -4 1.6 -7 0.7 -9.6"
            fill="none"
            stroke="#b81f43"
            strokeWidth="0.25"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M-5 -3.4C-5.6 -6 -5.2 -8.4 -4.5 -10"
            fill="none"
            stroke="#ffd9df"
            strokeWidth="0.75"
            strokeLinecap="round"
            opacity="0.75"
          />
        </>
      ),
    },
  ],
  petal: '#f0506d',
};

// ---------- poppy ----------

const PoppyHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9]}
      colors={[
        [0, '#7d0f0c'],
        [0.3, '#d92a1a'],
        [0.75, '#ff5f3e'],
        [1, '#ff9a78'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9]}
      colors={[
        [0, '#6d0b0a'],
        [0.45, '#bb2115'],
        [1, '#ea4a30'],
      ]}
    />
    {/* two petals behind, two in front, crumpled like silk */}
    <Ring
      count={2}
      d={fan(9, 66, 6, 0.5)}
      fills={[`url(#${u}b)`, `url(#${u}b)`, `url(#${u}b)`]}
      stroke="#8c140c"
      turn={92}
      uneven={0}
    />
    <Ring
      count={2}
      d={fan(8.8, 60, 6, 0.55)}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}a)`]}
      stroke="#9c1a10"
      turn={-2}
      uneven={0}
    />
    <path
      d={rays(11, 3.4, 7, -46, 0.2) /* folds */}
      stroke="#a31a10"
      strokeWidth="0.25"
      strokeLinecap="round"
      opacity="0.45"
    />
    <path
      d="M-5 -6.4C-3.2 -7.8 -0.8 -8.3 1.4 -8.1M-4 -4.6C-2.8 -5.8 -1.4 -6.4 0 -6.5"
      fill="none"
      stroke="#ffd2c0"
      strokeWidth="0.45"
      strokeLinecap="round"
      opacity="0.7"
    />
    {/* the dark blotches at the feet of the petals, the ring of stamens, the seed head */}
    <path
      d={ovals([0, 90, 180, 270].map((a) => [...polar(a, 2.7), 1.7, 1.1, a] as const))}
      fill="#2c1320"
      opacity="0.88"
    />
    <path
      d={rays(20, 1.4, 3.3, 0, 0.15)}
      stroke="#1f1018"
      strokeWidth="0.28"
      strokeLinecap="round"
    />
    <path
      d={dots(
        Array.from(
          { length: 20 },
          (_, i) => [...polar(18 * i, 3.3 + (i % 3) * 0.25), 0.27] as const,
        ),
      )}
      fill="#3a2230"
    />
    <circle r="1.7" fill="#a9cc77" stroke="#4e6b2d" strokeWidth="0.3" />
    <path d={rays(8, 0.2, 1.4)} stroke="#4e6b2d" strokeWidth="0.3" strokeLinecap="round" />
  </>
);

const poppy: FlowerArt = {
  lower: () => <Stem d="M16 28C15.6 25.4 15.7 22.6 16 20" width={1.15} />,
  left: () => <Feather from={[15.8, 26.6]} to={[5.4, 21.8]} pairs={5} reach={2.7} width={0.7} />,
  right: () => <Feather from={[16.2, 25.6]} to={[26, 21.6]} pairs={5} reach={2.5} width={0.7} />,
  upper: () => (
    <>
      {/* a bud on a bent stalk */}
      <Stem d="M16 22C20 21.4 23.6 19.4 24.2 15.6C24.4 13.9 25.8 13.5 26.7 14.6" width={0.8} />
      <g transform="translate(27 17) rotate(-14)">
        <path
          d="M0 -2.6C1.9 -2.2 2 1.4 0 3C-2 1.4 -1.9 -2.2 0 -2.6Z"
          fill="#7fb04f"
          stroke="#3f6b26"
          strokeWidth="0.3"
        />
        <path d="M0 3C-0.7 1.6 -0.7 -0.6 0 -2C0.6 -0.6 0.6 1.6 0 3Z" fill="#ee4a2e" />
      </g>
      <Stem d="M16 20.4C16.3 17 16.2 14.6 16 12" width={1.15} />
    </>
  ),
  heads: [{ at: [15.6, 9.4], neck: [16, 13], turn: -5, draw: PoppyHead }],
  petal: '#f2492d',
};

// ---------- lavender ----------

/** Spikes of lavender from one root: where each ends, and how tall its flowering part is. */
const SPIKES: readonly [x: number, y: number, tall: number][] = [
  [5, 10.4, 7.4],
  [27, 10.6, 7.4],
  [10.2, 5.4, 8.8],
  [21.8, 5.6, 8.8],
  [16, 1.8, 10.4],
];
const SPIKE_ROWS = 7;

const LAVENDER = (() => {
  const back: [number, number, number, number, number][] = [];
  const front: [number, number, number, number, number][] = [];
  const shine: [number, number, number, number, number][] = [];
  for (const [tx, ty, tall] of SPIKES) {
    const lean = (tx - 16) / 25; // how the spike leans outwards
    const turn = (lean * 180) / Math.PI;
    for (let row = 0; row < SPIKE_ROWS; row++) {
      const y = ty + 0.8 + (row / (SPIKE_ROWS - 1)) * tall;
      const x = tx - (y - ty) * lean;
      const w = 0.45 + Math.sin(((row + 1.4) / (SPIKE_ROWS + 1.4)) * Math.PI) * 0.85;
      back.push([x, y - 0.4, w + 0.55, 0.8, turn]);
      front.push(
        [x - w, y - 0.1, 0.5, 0.88, -34 + turn],
        [x + w, y - 0.1, 0.5, 0.88, 34 + turn],
        [x, y - 0.1, 0.5, 0.9, turn],
      );
      shine.push(
        [x - w - 0.12, y - 0.45, 0.17, 0.36, -34 + turn],
        [x - 0.12, y - 0.45, 0.17, 0.36, turn],
      );
    }
  }
  return { back: ovals(back), front: ovals(front), shine: ovals(shine) };
})();

const lavender: FlowerArt = {
  lower: () => (
    <Stem
      d="M15.2 28Q11.8 24 10.6 20M16.8 28Q20.2 24 21.4 20M15.8 28Q14.2 24 13.8 20M16.2 28Q17.8 24 18.2 20M16 28V20"
      width={0.5}
      greens={GREY_GREEN}
    />
  ),
  left: () => (
    <>
      <Leaf from={[15.4, 28]} to={[4.6, 23]} width={0.8} bend={1.4} veins={0} greens={GREY_GREEN} />
      <Leaf from={[15.6, 28]} to={[7.6, 19]} width={0.75} bend={1} veins={0} greens={GREY_GREEN} />
    </>
  ),
  right: () => (
    <>
      <Leaf
        from={[16.6, 28]}
        to={[27.4, 23.2]}
        width={0.8}
        bend={-1.4}
        veins={0}
        greens={GREY_GREEN}
        shade
      />
      <Leaf
        from={[16.4, 28]}
        to={[24.4, 19]}
        width={0.75}
        bend={-1}
        veins={0}
        greens={GREY_GREEN}
        shade
      />
    </>
  ),
  leafBase: [16, 28],
  upper: () => null,
  heads: [
    {
      at: [0, 0],
      neck: [16, 19.6],
      bow: 36,
      draw: () => (
        <>
          <Stem
            d="M10.6 20.2Q8 16.4 5.4 11.4M21.4 20.2Q24 16.4 26.6 11.6M13.8 20.2Q12.6 13 10.4 6.4M18.2 20.2Q19.4 13 21.6 6.6M16 20.2V3"
            width={0.5}
            greens={GREY_GREEN}
          />
          <path d={LAVENDER.back} fill="#5f3fae" />
          <path d={LAVENDER.front} fill="#9d7bea" />
          <path d={LAVENDER.shine} fill="#d9c9ff" />
        </>
      ),
    },
  ],
  petal: '#9d7bea',
};

// ---------- bellflower ----------

/** One hanging bell, from its green cap at (0, 0) down to its mouth. */
const Bell: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, 9]}
      colors={[
        [0, '#5057cf'],
        [0.5, '#7f8bf5'],
        [1, '#c3caff'],
      ]}
    />
    {/* the far lobes and the dark inside of the mouth */}
    <path
      d="M-4.3 8C-3.4 6.4 3.4 6.4 4.3 8C3.2 9 1.8 8.8 0 8.2C-1.8 8.8 -3.2 9 -4.3 8Z"
      fill="#3d43a6"
    />
    <path d="M0 6V9.6" stroke="#fff0b8" strokeWidth="0.6" strokeLinecap="round" />
    <path
      d="M0 0.2C-2.4 0.4 -3 2.4 -3.2 4.4C-3.4 6.2 -4 7.2 -5 8.2C-3.9 8.6 -3 8.2 -2.4 7.4C-1.9 8.4 -0.9 9.1 0 9.3C0.9 9.1 1.9 8.4 2.4 7.4C3 8.2 3.9 8.6 5 8.2C4 7.2 3.4 6.2 3.2 4.4C3 2.4 2.4 0.4 0 0.2Z"
      fill={`url(#${u}a)`}
      stroke="#3b41a8"
      strokeWidth="0.32"
      strokeLinejoin="round"
    />
    <path
      d="M1.2 0.5C2.6 1.2 3 2.8 3.2 4.4C3.4 6.2 4 7.2 5 8.2C3.9 8.6 3 8.2 2.4 7.4C1.9 6 2 3 1.2 0.5Z"
      fill="#3d43a6"
      opacity="0.22"
    />
    <path
      d="M0 1.2V8.8M-1.2 1.4C-1.8 3.4 -1.8 5.6 -2.4 7.2M1.2 1.4C1.8 3.4 1.8 5.6 2.4 7.2"
      fill="none"
      stroke="#4b53c4"
      strokeWidth="0.25"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M-2.1 2.4C-2.5 3.8 -2.6 5.2 -3 6.4"
      fill="none"
      stroke="#eef0ff"
      strokeWidth="0.55"
      strokeLinecap="round"
      opacity="0.8"
    />
    <path
      d="M-2 1.6Q-1.7 -0.7 0 -0.7Q1.7 -0.7 2 1.6Q1.1 0.8 0 1.7Q-1.1 0.8 -2 1.6Z"
      fill="#5cab3f"
      stroke="#2c6b20"
      strokeWidth="0.28"
      strokeLinejoin="round"
    />
  </>
);

const bellflower: FlowerArt = {
  lower: () => <Stem d="M16 28C15.7 25.4 15.7 22.6 16 20" width={1.2} />,
  left: () => <Leaf from={[15.7, 25.8]} to={[5.8, 21]} width={1.8} bend={0.8} />,
  right: () => <Leaf from={[16.2, 24]} to={[25.8, 19.6]} width={1.7} bend={-0.8} shade />,
  upper: () => (
    <>
      <Stem d="M15.9 16.6C18.4 15.6 20.6 14 22.6 13.8" width={0.6} />
      <Stem d="M15.6 12C13.4 10.4 11.4 9 9.4 8.8" width={0.6} />
      <Stem d="M16 20.4C16.2 15 15.2 9 16.4 4.6C16.9 2.9 18.6 2 20.4 2.8" width={1.1} />
    </>
  ),
  heads: [
    { at: [22.9, 13.9], scale: 0.84, turn: -8, neck: [22.6, 13.8], side: 1, draw: Bell },
    { at: [9, 8.9], scale: 1, turn: 10, neck: [9.4, 8.8], side: -1, draw: Bell },
    { at: [20.8, 3], scale: 1, turn: -14, neck: [20.4, 2.8], side: 1, draw: Bell },
  ],
  petal: '#7d8cf0',
};

// ---------- cornflower ----------

const CornflowerHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9]}
      colors={[
        [0, '#1c2f97'],
        [0.5, '#3b73ee'],
        [1, '#8fc0ff'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9]}
      colors={[
        [0, '#172780'],
        [0.6, '#2c57cc'],
        [1, '#5f97fa'],
      ]}
    />
    {/* the scaly green cup under the flower */}
    <path
      d="M-2.7 4.4C-3.4 7.6 -1.8 10 0 10.2C1.8 10 3.4 7.6 2.7 4.4Z"
      fill="#8aa97a"
      stroke="#4c6a45"
      strokeWidth="0.32"
    />
    <path
      d="M-2.6 6.4L0 8L2.6 6.4M-2.2 8.2L0 9.6L2.2 8.2M-1.3 5.4L0 6.4L1.3 5.4"
      fill="none"
      stroke="#4c6a45"
      strokeWidth="0.3"
      strokeLinejoin="round"
    />
    <Ring
      count={10}
      d={fan(9.4, 17, 3, 1.7, true)}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#1b3394"
      width={0.28}
      uneven={0.8}
      flat={0.86}
    />
    <Ring
      count={8}
      d={fan(6.6, 17, 3, 1.1, true)}
      fills={[`url(#${u}a)`, `url(#${u}b)`, `url(#${u}b)`]}
      stroke="#182c84"
      width={0.26}
      turn={14}
      uneven={0.8}
      flat={0.86}
    />
    {/* the violet tufts of the middle */}
    <path
      d={rays(24, 0.3, 3.3, 5, 0.25)}
      stroke="#4a2494"
      strokeWidth="0.55"
      strokeLinecap="round"
      transform="scale(1 0.86)"
    />
    <path
      d={rays(14, 0.8, 3, 12, 0.3)}
      stroke="#a35fd8"
      strokeWidth="0.38"
      strokeLinecap="round"
      transform="scale(1 0.86)"
    />
    <path
      d={dots(
        Array.from(
          { length: 9 },
          (_, i) => [...polar(i * 40 + 8, 2.2 + (i % 2) * 0.9), 0.26] as const,
        ),
      )}
      fill="#f3d9ff"
      transform="scale(1 0.86)"
    />
  </>
);

const cornflower: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.3 22.8 16 20" width={1.05} greens={GREY_GREEN} />,
  left: () => (
    <>
      <Leaf
        from={[15.8, 27.4]}
        to={[4.8, 19.4]}
        width={0.95}
        bend={1.6}
        veins={0}
        greens={GREY_GREEN}
      />
      <Leaf
        from={[15.9, 24.6]}
        to={[9, 15.8]}
        width={0.75}
        bend={0.8}
        veins={0}
        greens={GREY_GREEN}
      />
    </>
  ),
  right: () => (
    <Leaf
      from={[16.3, 26]}
      to={[26.8, 17.2]}
      width={0.95}
      bend={-1.6}
      veins={0}
      greens={GREY_GREEN}
      shade
    />
  ),
  upper: () => (
    <>
      <Stem d="M16 22.4C19.8 21.4 23 19 24.2 15" width={0.7} greens={GREY_GREEN} />
      <g transform="translate(24.6 13.2) rotate(12) scale(0.62)">
        <path
          d="M-2 0L-3.4 -4.6L-1.6 -3.4L-1.2 -5.8L0 -4L1.2 -5.8L1.6 -3.4L3.4 -4.6L2 0Z"
          fill="#3b73ee"
          stroke="#1b3394"
          strokeWidth="0.4"
          strokeLinejoin="round"
        />
        <path
          d="M-2.6 -0.6C-3.4 2 -2 4.4 0 4.6C2 4.4 3.4 2 2.6 -0.6Z"
          fill="#8aa97a"
          stroke="#4c6a45"
          strokeWidth="0.45"
        />
        <path d="M-2.4 1L0 2.4L2.4 1" fill="none" stroke="#4c6a45" strokeWidth="0.4" />
      </g>
      <Stem d="M16 20.4C15.8 18 15.8 16 16 14" width={1.05} greens={GREY_GREEN} />
    </>
  ),
  heads: [{ at: [15.4, 9.2], neck: [16, 16], turn: -6, draw: CornflowerHead }],
  petal: '#4a84f3',
};

// ---------- marigold ----------

const MarigoldHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -8.8]}
      colors={[
        [0, '#4f0a08'],
        [0.55, '#9c1f10'],
        [1, '#d9491a'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -6.8]}
      colors={[
        [0, '#7a160c'],
        [0.5, '#cf4a16'],
        [1, '#f5871f'],
      ]}
    />
    <Along
      id={`${u}c`}
      to={[0, -4.8]}
      colors={[
        [0, '#c4500f'],
        [1, '#ffc23a'],
      ]}
    />
    {/* velvet petals with golden edges, ring in ring */}
    <Ring
      count={11}
      d={fan(9, 21, 3, 0.32)}
      fills={[`url(#${u}a)`, `url(#${u}a)`, '#8c1c0f']}
      stroke="#ffb42b"
      width={0.42}
      uneven={0.7}
    />
    <Ring
      count={10}
      d={fan(6.9, 23, 3, 0.3)}
      fills={[`url(#${u}b)`, `url(#${u}b)`, '#b83c14']}
      stroke="#ffc13d"
      width={0.36}
      turn={17}
      uneven={0.7}
    />
    <Ring
      count={8}
      d={fan(4.8, 27, 3, 0.28)}
      fills={[`url(#${u}c)`, `url(#${u}c)`, '#e07a18']}
      stroke="#a63c0a"
      width={0.26}
      turn={8}
      uneven={0.8}
    />
    <Ring
      count={6}
      d={fan(2.7, 34, 2, 0.2)}
      fills={['#ffdf80', '#ffd05a', '#f5a92c']}
      stroke="#b85a0c"
      width={0.24}
      turn={25}
    />
    <circle r="0.7" fill="#c9660e" />
  </>
);

const marigold: FlowerArt = {
  lower: () => <Stem d="M16 28C15.7 25.4 15.7 22.8 16 20" width={1.35} />,
  left: () => (
    <Feather
      from={[15.8, 26.6]}
      to={[5, 21.4]}
      pairs={5}
      reach={2.8}
      width={0.75}
      greens={DEEP_GREEN}
    />
  ),
  right: () => (
    <Feather
      from={[16.2, 25.4]}
      to={[26.6, 20.4]}
      pairs={5}
      reach={2.8}
      width={0.75}
      greens={DEEP_GREEN}
    />
  ),
  upper: () => (
    <>
      <Stem d="M16 22.4C19.6 21.8 23 20.4 24.6 16.8" width={0.85} />
      <Stem d="M16 20.4C16.2 17.4 16.1 15 16 12" width={1.35} />
    </>
  ),
  heads: [
    { at: [25, 14.8], scale: 0.48, turn: 16, neck: [24.6, 17], side: 1, draw: MarigoldHead },
    { at: [15.4, 9.4], neck: [16, 14], turn: -4, draw: MarigoldHead },
  ],
  petal: '#d9531c',
};

// ---------- violet ----------

const VioletHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -8.4]}
      colors={[
        [0, '#3a1a80'],
        [0.6, '#6a3cc9'],
        [1, '#9b74ee'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -7.6]}
      colors={[
        [0, '#f6f0ff'],
        [0.3, '#a98bf5'],
        [1, '#8358e8'],
      ]}
    />
    <Along
      id={`${u}c`}
      to={[0, -8]}
      colors={[
        [0, '#ffb41f'],
        [0.28, '#ffe25e'],
        [0.5, '#b79af8'],
        [1, '#8a5ff0'],
      ]}
    />
    <g strokeWidth="0.3" stroke="#3b1c80" strokeLinejoin="round">
      {/* two petals above, one at each side, a broad one below */}
      <path
        d={petal(8.4, 4.1, { belly: 0.64, tip: 0.85 })}
        fill={`url(#${u}a)`}
        transform="rotate(30)"
      />
      <path
        d={petal(8.4, 4.1, { belly: 0.64, tip: 0.85 })}
        fill={`url(#${u}a)`}
        transform="rotate(-30)"
      />
      <path
        d={petal(7.7, 3.6, { belly: 0.64, tip: 0.85 })}
        fill={`url(#${u}b)`}
        transform="rotate(100)"
      />
      <path
        d={petal(7.7, 3.6, { belly: 0.64, tip: 0.85 })}
        fill={`url(#${u}b)`}
        transform="rotate(-100)"
      />
      <path
        d={petal(8, 5, { belly: 0.68, tip: 0.95, base: 0.4 })}
        fill={`url(#${u}c)`}
        transform="rotate(180)"
      />
    </g>
    {/* the dark whiskers that lead a bee to the middle */}
    <path
      d="M0 1.2V4.6M-0.6 1.2C-1 2.4 -1.5 3.4 -2.1 4.2M0.6 1.2C1 2.4 1.5 3.4 2.1 4.2M-1.4 0.2L-3.9 0.2M-1.4 0.7L-3.6 1.5M1.4 0.2L3.9 0.2M1.4 0.7L3.6 1.5"
      fill="none"
      stroke="#34136f"
      strokeWidth="0.32"
      strokeLinecap="round"
    />
    <path
      d="M-3.6 -6.6C-4.6 -5.6 -5 -4.4 -4.8 -3.2M2 -7.2C1.4 -6.4 1 -5.4 1.2 -4.2"
      fill="none"
      stroke="#e2d6ff"
      strokeWidth="0.5"
      strokeLinecap="round"
      opacity="0.65"
    />
    <ellipse cy="0.35" rx="1.15" ry="0.95" fill="#ff9d1c" stroke="#b86a00" strokeWidth="0.25" />
    <ellipse cx="-0.3" cy="0" rx="0.4" ry="0.28" fill="#fff3c4" />
  </>
);

const violet: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.3 22.8 16 20" width={1} />,
  left: () => <Leaf from={[15.6, 27.6]} to={[4.4, 22.4]} width={3.4} bend={0.8} veins={4} />,
  right: () => (
    <Leaf from={[16.4, 27.4]} to={[27.4, 21.6]} width={3.4} bend={-0.8} veins={4} shade />
  ),
  leafBase: [16, 27.6],
  upper: () => (
    <>
      <Stem d="M16 23.6C12.6 23 9 21 7.4 17" width={0.7} />
      <Stem d="M16 20.4C15.7 17.6 15.8 15 16.4 12" width={1} />
    </>
  ),
  heads: [
    { at: [6.8, 14.6], scale: 0.56, turn: -14, neck: [7.4, 17], side: -1, draw: VioletHead },
    { at: [17, 9.4], neck: [16.4, 14], turn: 5, draw: VioletHead },
  ],
  petal: '#8a5ff0',
};

// ---------- daffodil ----------

const daffodil: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.3 22.8 16 20" width={1.4} greens={BLUE_GREEN} />,
  left: () => (
    <>
      <Leaf
        from={[15.4, 28]}
        to={[5, 13.4]}
        width={1.25}
        bend={2.4}
        veins={0}
        greens={BLUE_GREEN}
      />
      <Leaf
        from={[15.7, 28]}
        to={[10.8, 15.6]}
        width={1}
        bend={0.8}
        veins={0}
        greens={BLUE_GREEN}
      />
    </>
  ),
  right: () => (
    <Leaf
      from={[16.6, 28]}
      to={[27, 14.6]}
      width={1.25}
      bend={-2.4}
      veins={0}
      greens={BLUE_GREEN}
      shade
    />
  ),
  leafBase: [16, 28],
  upper: () => (
    <>
      <Stem d="M16 20.4C15.7 17.4 15.8 15 16 12" width={1.4} greens={BLUE_GREEN} />
      <path
        d="M14.9 17.4C13 16 12.4 14.4 12.8 12.8C14.2 13.4 15.4 15 15.9 16.6Z"
        fill="#d9c79a"
        stroke="#8a7440"
        strokeWidth="0.28"
        strokeLinejoin="round"
      />
    </>
  ),
  heads: [
    {
      at: [16, 9.4],
      neck: [16, 14],
      turn: 5,
      draw: (u) => (
        <>
          <Along
            id={`${u}a`}
            to={[0, -9]}
            colors={[
              [0, '#e9bb2c'],
              [0.45, '#ffe66b'],
              [1, '#fffbd6'],
            ]}
          />
          <Along
            id={`${u}b`}
            to={[0, -9]}
            colors={[
              [0, '#d9a51c'],
              [0.6, '#f7d94f'],
              [1, '#fff3a8'],
            ]}
          />
          <Round
            id={`${u}c`}
            at={[0.3, 0.9]}
            r={4}
            colors={[
              [0, '#b8450a'],
              [0.5, '#ea7a0c'],
              [0.8, '#ff9f1f'],
              [1, '#ffc25a'],
            ]}
          />
          <Ring
            count={3}
            d={petal(9, 3.3, { belly: 0.48, tip: 0.25, base: 0.9 })}
            fills={[`url(#${u}b)`, `url(#${u}b)`, `url(#${u}b)`]}
            stroke="#c2921a"
            turn={60}
          />
          <Ring
            count={3}
            d={petal(9, 3.3, { belly: 0.48, tip: 0.25, base: 0.9 })}
            fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}a)`]}
            stroke="#cf9f24"
          />
          <path
            d={rays(6, 3.6, 7.6)}
            stroke="#c9981e"
            strokeWidth="0.28"
            strokeLinecap="round"
            opacity="0.7"
          />
          {/* the trumpet: its side, its waved rim, the deep inside */}
          <path
            d={frill(3.3, 12, 0.12, [-0.1, 0])}
            fill="#e0800c"
            stroke="#a8520a"
            strokeWidth="0.3"
          />
          <path
            d={frill(3.9, 12, 0.26, [0.3, 0.9])}
            fill={`url(#${u}c)`}
            stroke="#b85c08"
            strokeWidth="0.32"
          />
          <path
            d={rays(12, 2.5, 3.7)}
            stroke="#c4620a"
            strokeWidth="0.28"
            strokeLinecap="round"
            transform="translate(0.3 0.9)"
            opacity="0.8"
          />
          <circle cx="0.3" cy="1" r="2.3" fill="#8f3606" opacity="0.75" />
          <path
            d="M0.3 1L-0.7 0.1M0.3 1L1.3 0.2M0.3 1L0.4 2.2"
            stroke="#ffd84a"
            strokeWidth="0.4"
            strokeLinecap="round"
          />
          <path
            d={dots([
              [-0.8, 0, 0.36],
              [1.4, 0.1, 0.36],
              [0.4, 2.3, 0.36],
              [0.3, 0.9, 0.42],
            ])}
            fill="#ffe680"
          />
          <path
            d="M-2.9 -0.6C-2.4 -1.6 -1.4 -2.4 -0.2 -2.6"
            fill="none"
            stroke="#fff0c4"
            strokeWidth="0.5"
            strokeLinecap="round"
          />
        </>
      ),
    },
  ],
  petal: '#ffe564',
};

// ---------- forget-me-not ----------

/** Where the small flowers of the cluster are, their size, and which of three blues. */
const FORGETS: readonly [x: number, y: number, size: number, blue: number][] = [
  [-6.6, 1.4, 2.7, 2],
  [6.8, 1, 2.7, 2],
  [-4.7, -3.8, 2.8, 1],
  [4.6, -4, 2.8, 1],
  [0, -6.4, 2.7, 1],
  [2.9, 3.2, 2.7, 1],
  [-2.6, 2.4, 3, 0],
  [2, -0.9, 3.1, 0],
  [-1.6, -2.6, 2.9, 0],
];

const forgetmenot: FlowerArt = {
  lower: () => <Stem d="M16 28C15.7 25.4 15.7 22.8 16 20" width={1.15} />,
  left: () => <Leaf from={[15.7, 27]} to={[4.8, 21.4]} width={2.1} bend={0.7} veins={3} />,
  right: () => <Leaf from={[16.3, 26]} to={[27, 20.2]} width={2.1} bend={-0.7} veins={3} shade />,
  upper: () => <Stem d="M16 20.4C16.2 18.6 16.1 17 16 16" width={1.15} />,
  heads: [
    {
      at: [16, 10.4],
      neck: [16, 17.6],
      draw: (u) => (
        <>
          {['#a9dbff', '#86c6fb', '#66adf0'].map((color, i) => (
            <Round
              key={color}
              id={`${u}${i}`}
              r={3}
              colors={[
                [0, '#ffffff'],
                [0.32, color],
                [1, color],
              ]}
            />
          ))}
          <Stem
            d="M0 7C-1 4 -4.6 4 -6.4 1.8M0 7C1.2 4 4.6 3.6 6.6 1.4M0 7C-0.4 2 -3 -1 -4.6 -3.6M0 7C0.4 2 3 -1 4.6 -3.8M0 7V-6M0 7C0 5 -1.6 4 -2.6 2.6M0 7C0.6 5.6 2 4.4 2.8 3.4"
            width={0.45}
          />
          {/* pink buds that will turn blue */}
          <path
            d={dots([
              [-8.7, 3.4, 0.85],
              [-9.2, 0.4, 0.7],
              [9, 3, 0.85],
              [-2.6, -7.9, 0.8],
              [2.5, -8.2, 0.85],
              [7.3, -5, 0.8],
              [-7.4, -4.8, 0.75],
            ])}
            fill="#f7a6cf"
            stroke="#c0628f"
            strokeWidth="0.24"
          />
          {FORGETS.map(([x, y, size, blue]) => (
            <path
              key={`${x}${y}`}
              d={blossom(5, size, { width: 0.1 })}
              fill={`url(#${u}${blue})`}
              stroke="#3a7fc9"
              strokeWidth="0.24"
              strokeLinejoin="round"
              transform={`translate(${x} ${y}) rotate(${x * 17 + y * 9})`}
            />
          ))}
          <path
            d={dots(FORGETS.map(([x, y, size]) => [x, y, size * 0.27]))}
            fill="#ffd23f"
            stroke="#ffffff"
            strokeWidth="0.3"
          />
          <path d={dots(FORGETS.map(([x, y]) => [x, y, 0.27]))} fill="#b8690a" />
        </>
      ),
    },
  ],
  petal: '#8fcafd',
};

// ---------- peony ----------

const PeonyHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9]}
      colors={[
        [0, '#b3315f'],
        [0.5, '#ee6b98'],
        [1, '#ffb9d0'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9]}
      colors={[
        [0, '#9c2751'],
        [0.6, '#d9537f'],
        [1, '#f58fb0'],
      ]}
    />
    <Along
      id={`${u}c`}
      to={[0, -5.4]}
      colors={[
        [0, '#d9507f'],
        [0.6, '#ff9dbd'],
        [1, '#ffe3ec'],
      ]}
    />
    <Ring
      count={7}
      d={fan(9.2, 36, 4, 0.3)}
      fills={[`url(#${u}a)`, `url(#${u}b)`, `url(#${u}b)`]}
      stroke="#a82e5c"
      uneven={0.8}
    />
    <Ring
      count={7}
      d={fan(7.4, 36, 4, 0.34)}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#b03362"
      width={0.3}
      turn={26}
      uneven={0.9}
    />
    <Ring
      count={6}
      d={fan(5.4, 40, 4, 0.32)}
      fills={[`url(#${u}c)`, `url(#${u}c)`, `url(#${u}a)`]}
      stroke="#bf3f6f"
      width={0.28}
      turn={6}
      uneven={1}
    />
    <Ring
      count={5}
      d={fan(3.3, 44, 3, 0.26)}
      fills={['#ffe9f0', '#ffd0df', '#fca9c3']}
      stroke="#c54a78"
      width={0.26}
      turn={30}
      uneven={1}
    />
    <path
      d={dots([
        [-0.5, -0.2, 0.36],
        [0.5, -0.4, 0.34],
        [0, 0.5, 0.36],
      ])}
      fill="#ffc83d"
      stroke="#b97a10"
      strokeWidth="0.18"
    />
    <path
      d="M-6.9 -3.6C-6 -5.4 -4.6 -6.8 -2.8 -7.5M-5.2 -2.4C-4.6 -3.8 -3.6 -4.8 -2.4 -5.3"
      fill="none"
      stroke="#fff"
      strokeWidth="0.5"
      strokeLinecap="round"
      opacity="0.65"
    />
  </>
);

const peony: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.3 22.8 16 20" width={1.5} greens={DEEP_GREEN} />,
  left: () => (
    <>
      <Leaf from={[15.8, 25.6]} to={[7.6, 26]} width={1.5} bend={0.4} greens={DEEP_GREEN} />
      <Leaf from={[15.8, 25.4]} to={[4.4, 21.6]} width={1.8} bend={0.6} greens={DEEP_GREEN} />
      <Leaf from={[15.8, 25]} to={[8.6, 18.2]} width={1.6} bend={0.4} greens={DEEP_GREEN} />
    </>
  ),
  right: () => (
    <>
      <Leaf from={[16.2, 24.8]} to={[24.6, 25]} width={1.5} bend={-0.4} greens={DEEP_GREEN} shade />
      <Leaf
        from={[16.2, 24.6]}
        to={[27.6, 20.6]}
        width={1.8}
        bend={-0.6}
        greens={DEEP_GREEN}
        shade
      />
      <Leaf
        from={[16.2, 24.2]}
        to={[23.2, 17.4]}
        width={1.6}
        bend={-0.4}
        greens={DEEP_GREEN}
        shade
      />
    </>
  ),
  upper: () => <Stem d="M16 20.4C15.8 18 15.9 16 16 13" width={1.5} greens={DEEP_GREEN} />,
  heads: [{ at: [16, 9.6], neck: [16, 15.6], turn: 3, draw: PeonyHead }],
  petal: '#ff94b6',
};

// ---------- iris ----------

const iris: FlowerArt = {
  lower: () => <Stem d="M16 28C15.8 25.4 15.8 22.8 16 20" width={1.5} greens={BLUE_GREEN} />,
  left: () => (
    <>
      <Leaf from={[15, 28]} to={[4.8, 12.6]} width={1.7} bend={1.6} veins={0} greens={BLUE_GREEN} />
      <Leaf
        from={[15.4, 28]}
        to={[9.6, 16.4]}
        width={1.5}
        bend={0.8}
        veins={0}
        greens={BLUE_GREEN}
      />
    </>
  ),
  right: () => (
    <>
      <Leaf
        from={[17, 28]}
        to={[27, 13.8]}
        width={1.7}
        bend={-1.6}
        veins={0}
        greens={BLUE_GREEN}
        shade
      />
      <Leaf
        from={[16.6, 28]}
        to={[22, 17.4]}
        width={1.4}
        bend={-0.6}
        veins={0}
        greens={BLUE_GREEN}
        shade
      />
    </>
  ),
  leafBase: [16, 28],
  upper: () => (
    <>
      <Stem d="M16 20.4C16.2 18 16.1 16 16 13" width={1.5} greens={BLUE_GREEN} />
      <path
        d="M14.7 18.6C13.6 16.6 14 14.4 15.2 13C16.2 14.6 16.4 16.8 15.8 18.8Z"
        fill="#8cc79a"
        stroke="#22603f"
        strokeWidth="0.28"
        strokeLinejoin="round"
      />
    </>
  ),
  heads: [
    {
      at: [16, 10.4],
      neck: [16, 14.4],
      draw: (u) => (
        <>
          <Along
            id={`${u}a`}
            from={[0, 0]}
            to={[-8, 5]}
            colors={[
              [0, '#a58bfa'],
              [0.5, '#6c48dc'],
              [1, '#4322a8'],
            ]}
          />
          <Along
            id={`${u}b`}
            from={[0, 0]}
            to={[8, 5]}
            colors={[
              [0, '#8d70f0'],
              [0.5, '#5835c4'],
              [1, '#381a92'],
            ]}
          />
          <Along
            id={`${u}c`}
            to={[0, -10]}
            colors={[
              [0, '#7a58e6'],
              [0.6, '#a68dfb'],
              [1, '#ddd2ff'],
            ]}
          />
          <Along
            id={`${u}d`}
            from={[0, -1]}
            to={[0, 9.6]}
            colors={[
              [0, '#b6a0ff'],
              [0.45, '#7450e4'],
              [1, '#3b1c9a'],
            ]}
          />
          <g stroke="#31188a" strokeWidth="0.32" strokeLinejoin="round">
            {/* the falls at the sides */}
            <path
              d="M0 0C-3 -1.8 -8 -1.6 -9 2.4C-9.5 4.8 -8 6.6 -6 6.4C-3.4 6 -1.4 3.6 0 0Z"
              fill={`url(#${u}a)`}
            />
            <path
              d="M0 0C3 -1.8 8 -1.6 9 2.4C9.5 4.8 8 6.6 6 6.4C3.4 6 1.4 3.6 0 0Z"
              fill={`url(#${u}b)`}
            />
            {/* the standards: three petals upright */}
            <path d="M0 0C-2.8 -3.4 -2.6 -7.8 0.3 -10.2C2.8 -7.8 2.8 -3.4 0 0Z" fill="#7857dd" />
            <path
              d="M0 0.2C-4.6 -1.2 -6.8 -5.4 -4.4 -9.2C-1.8 -9.2 0.9 -5.6 0 0.2Z"
              fill={`url(#${u}c)`}
            />
            <path
              d="M0 0.2C4.6 -1.2 6.8 -5.4 4.4 -9.2C1.8 -9.2 -0.9 -5.6 0 0.2Z"
              fill={`url(#${u}c)`}
            />
            {/* the fall in front */}
            <path
              d="M0 -0.8C-2.8 0.2 -4.1 3.4 -3.7 6.2C-3.3 8.4 -1.7 9.7 0 9.7C1.7 9.7 3.3 8.4 3.7 6.2C4.1 3.4 2.8 0.2 0 -0.8Z"
              fill={`url(#${u}d)`}
            />
          </g>
          <path
            d="M-1.2 4.4C-1.8 5.6 -2.2 6.8 -2.2 7.8M0 5.2V8.8M1.2 4.4C1.8 5.6 2.2 6.8 2.2 7.8M-3.4 1.4C-5 1.4 -6.8 2.2 -7.6 3.6M-3 2.4C-4.4 3 -5.8 4 -6.4 5.2M3.4 1.4C5 1.4 6.8 2.2 7.6 3.6M3 2.4C4.4 3 5.8 4 6.4 5.2"
            fill="none"
            stroke="#e6dcff"
            strokeWidth="0.3"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M0 -0.4C-1.2 1 -1.3 3.2 0 5C1.3 3.2 1.2 1 0 -0.4Z"
            fill="#ffe27a"
            stroke="#c98a12"
            strokeWidth="0.24"
          />
          <path d="M0 0.2V3.8" stroke="#ff8a1c" strokeWidth="0.75" strokeLinecap="round" />
          <path
            d="M-4.4 -7.4C-4.8 -5.8 -4.4 -4.2 -3.4 -2.8M3 -7.8C2.4 -6.6 2 -5.2 2 -4"
            fill="none"
            stroke="#ffffff"
            strokeWidth="0.45"
            strokeLinecap="round"
            opacity="0.6"
          />
        </>
      ),
    },
  ],
  petal: '#7a58e6',
};

// ---------- hyacinth ----------

/** The small stars of the spike, back to front: x, y, and how much light they get (0 most). */
const STARS = (() => {
  const list: [x: number, y: number, light: number][] = [];
  const rows = [
    { y: -8.6, xs: [0] },
    { y: -6.9, xs: [-1.9, 1.9] },
    { y: -4.8, xs: [-3.2, 0, 3.2] },
    { y: -2.5, xs: [-4, -1.5, 1.5, 4] },
    { y: 0, xs: [-3.6, 0, 3.6] },
    { y: 2.4, xs: [-4.1, -1.5, 1.5, 4.1] },
    { y: 4.9, xs: [-3.5, 0, 3.5] },
    { y: 7, xs: [-2.2, 2.2] },
  ];
  // from the edges to the middle, so the ones in front lie on top
  for (const { y, xs } of rows) for (const x of xs) list.push([x, y, x < -1 ? 0 : x > 2 ? 2 : 1]);
  return list.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0]));
})();

const hyacinth: FlowerArt = {
  lower: () => <Stem d="M16 28C16.2 25.4 16.2 22.8 16 20" width={1.9} />,
  left: () => (
    <>
      <Leaf from={[15, 28]} to={[4.6, 15.6]} width={1.8} bend={2.4} veins={0} greens={BLUE_GREEN} />
      <Leaf from={[15.4, 28]} to={[9.4, 19.4]} width={1.5} bend={1} veins={0} greens={BLUE_GREEN} />
    </>
  ),
  right: () => (
    <>
      <Leaf
        from={[17, 28]}
        to={[27.4, 16.2]}
        width={1.8}
        bend={-2.4}
        veins={0}
        greens={BLUE_GREEN}
        shade
      />
      <Leaf
        from={[16.6, 28]}
        to={[22.4, 20]}
        width={1.4}
        bend={-0.8}
        veins={0}
        greens={BLUE_GREEN}
        shade
      />
    </>
  ),
  leafBase: [16, 28],
  upper: () => <Stem d="M16 20.4V18" width={1.9} />,
  heads: [
    {
      at: [16, 11],
      scale: 0.96,
      neck: [16, 19.4],
      bow: 44,
      draw: (u) => (
        <>
          <Stem d="M0 9.6V-6" width={1.95} />
          {(
            [
              ['#ffc3e0', '#f277b5'],
              ['#fba0cc', '#e8609f'],
              ['#e67db2', '#cf4b8c'],
            ] as const
          ).map(([tip, base], i) => (
            <Round
              key={tip}
              id={`${u}${i}`}
              r={2.9}
              colors={[
                [0, base],
                [0.35, base],
                [1, tip],
              ]}
            />
          ))}
          {STARS.map(([x, y, light]) => (
            <path
              key={`${x} ${y}`}
              d={blossom(6, 2.75, { width: 0, sharp: true })}
              fill={`url(#${u}${light})`}
              stroke="#a93473"
              strokeWidth="0.24"
              strokeLinejoin="round"
              transform={`translate(${x} ${y}) rotate(${x * 9 + y * 5})`}
            />
          ))}
          <path
            d={dots(STARS.map(([x, y]) => [x, y, 0.5]))}
            fill="#fff3f9"
            stroke="#c2487f"
            strokeWidth="0.24"
          />
        </>
      ),
    },
  ],
  petal: '#fba0cc',
};

// ---------- crocus ----------

/** One goblet standing on (0, 0). */
const CrocusHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -11]}
      colors={[
        [0, '#f3ecff'],
        [0.25, '#b796f5'],
        [0.75, '#8457e0'],
        [1, '#a985f3'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -11]}
      colors={[
        [0, '#d9c9fb'],
        [0.35, '#8a60df'],
        [1, '#6a3fc9'],
      ]}
    />
    <g stroke="#46228f" strokeWidth="0.32" strokeLinejoin="round">
      <path
        d="M0 0C-3.4 -2.4 -3.8 -7.4 -2 -10.6C-0.6 -9.4 0.2 -7.4 0 -4ZM0 0C3.4 -2.4 3.8 -7.4 2 -10.6C0.6 -9.4 -0.2 -7.4 0 -4Z"
        fill={`url(#${u}b)`}
      />
      {/* the orange threads in the middle */}
      <path
        d="M-0.9 -7.6L-1.3 -10.2M0 -7.6L0.1 -10.9M0.9 -7.6L1.4 -10.1"
        stroke="#ff8a1c"
        strokeWidth="0.75"
        strokeLinecap="round"
      />
      <path d="M0 0C-4.2 -1.2 -6.2 -5.6 -4.8 -10C-2.2 -8.8 0 -4.8 0 0Z" fill={`url(#${u}a)`} />
      <path d="M0 0C4.2 -1.2 6.2 -5.6 4.8 -10C2.2 -8.8 0 -4.8 0 0Z" fill={`url(#${u}b)`} />
      <path d="M0 0.2C-3.2 -1.6 -3.4 -6.4 0 -9.8C3.4 -6.4 3.2 -1.6 0 0.2Z" fill={`url(#${u}a)`} />
    </g>
    <path
      d="M0 -1.4V-8M-0.9 -1.8C-1.4 -3.6 -1.3 -5.4 -0.8 -7M0.9 -1.8C1.4 -3.6 1.3 -5.4 0.8 -7M-3.2 -3C-4.2 -4.8 -4.6 -6.6 -4.3 -8.4M3.2 -3C4.2 -4.8 4.6 -6.6 4.3 -8.4"
      fill="none"
      stroke="#52299f"
      strokeWidth="0.26"
      strokeLinecap="round"
      opacity="0.7"
    />
    <path
      d="M-2 -3.6C-2.3 -5 -2 -6.4 -1.3 -7.6"
      fill="none"
      stroke="#ffffff"
      strokeWidth="0.5"
      strokeLinecap="round"
      opacity="0.7"
    />
  </>
);

/** The pale tube a crocus stands on (it has no green stem). */
const TUBE: Greens = { dark: '#cdbdf0', middle: '#e3d8fa', light: '#ffffff', line: '#7a5cc0' };

const crocus: FlowerArt = {
  lower: () => (
    <>
      <Stem
        d="M13.6 28C12.4 26.4 11 24.6 10 22.6M18.4 28C19.8 26.6 21.4 25 22.4 23.2"
        width={1}
        greens={TUBE}
      />
      <Stem d="M16 28V20" width={1.3} greens={TUBE} />
    </>
  ),
  left: () => (
    <>
      <Leaf from={[14.6, 28]} to={[4.4, 19]} width={0.7} bend={2.2} veins={0} />
      <Leaf from={[15, 28]} to={[8.4, 13.4]} width={0.7} bend={1.4} veins={0} />
    </>
  ),
  right: () => (
    <>
      <Leaf from={[17.4, 28]} to={[27.6, 18.8]} width={0.7} bend={-2.2} veins={0} shade />
      <Leaf from={[17, 28]} to={[24, 13.2]} width={0.7} bend={-1.4} veins={0} shade />
    </>
  ),
  leafBase: [16, 28],
  upper: () => <Stem d="M16 20.4V17.6" width={1.3} greens={TUBE} />,
  heads: [
    { at: [9.8, 23], scale: 0.78, turn: -16, neck: [10, 23], side: -1, draw: CrocusHead },
    { at: [22.7, 23.4], scale: 0.74, turn: 15, neck: [22.4, 23.4], side: 1, draw: CrocusHead },
    { at: [16, 18.2], scale: 1.32, neck: [16, 18.6], draw: CrocusHead },
  ],
  petal: '#8a5fe2',
};

// ---------- carnation ----------

/** Petals of a carnation: a fan of them, from the back row to the front one. */
const RUFFLES: readonly { count: number; spread: number; length: number; fill: string }[] = [
  { count: 8, spread: 104, length: 9.6, fill: 'b' },
  { count: 7, spread: 84, length: 8, fill: 'a' },
  { count: 5, spread: 62, length: 6.2, fill: 'c' },
  { count: 4, spread: 40, length: 4.2, fill: 'd' },
];

const CarnationHead: Part = (u) => (
  <>
    {(
      [
        ['a', '#a5183b', '#ee4568', '#ff94a6'],
        ['b', '#8d1230', '#cf2c50', '#f2667f'],
        ['c', '#c22a4c', '#fb6682', '#ffb7c2'],
        ['d', '#dc4564', '#ff8ea1', '#ffd9df'],
      ] as const
    ).map(([name, base, middle, tip]) => (
      <Along
        key={name}
        id={`${u}${name}`}
        to={[0, name === 'd' ? -4.4 : name === 'c' ? -6.4 : -9.6]}
        colors={[
          [0, base],
          [0.55, middle],
          [1, tip],
        ]}
      />
    ))}
    {/* the green cup */}
    <path
      d="M-2.3 2.6C-2.5 5.4 -1.9 8 -1.2 9.4H1.2C1.9 8 2.5 5.4 2.3 2.6Z"
      fill="#54a578"
      stroke="#22603f"
      strokeWidth="0.32"
      strokeLinejoin="round"
    />
    <path
      d="M-1.4 3.4C-1.5 5.6 -1.2 7.6 -0.8 9"
      stroke="#a5dcb4"
      strokeWidth="0.5"
      fill="none"
      opacity="0.8"
    />
    <g stroke="#94132f" strokeWidth="0.28" strokeLinejoin="round">
      {RUFFLES.map(({ count, spread, length, fill }) =>
        Array.from({ length: count }, (_, i) => {
          // from the sides to the middle, so the middle ones lie on top
          const place = i % 2 ? count - 1 - (i - 1) / 2 : i / 2;
          const angle = -spread + (2 * spread * place) / (count - 1) + vary(place, count) * 3;
          return (
            <path
              key={`${fill}${place}`}
              d={fan(length, 21, 4, 0.75, true)}
              fill={`url(#${u}${fill})`}
              transform={`translate(0 2.2) rotate(${Math.round(angle)})`}
            />
          );
        }),
      )}
    </g>
  </>
);

const carnation: FlowerArt = {
  lower: () => (
    <>
      <Stem d="M16 28C15.8 25.4 15.8 22.8 16 20" width={1.15} greens={BLUE_GREEN} />
      <ellipse
        cx="15.9"
        cy="24.2"
        rx="1.1"
        ry="0.65"
        fill="#54a578"
        stroke="#22603f"
        strokeWidth="0.3"
      />
    </>
  ),
  left: () => (
    <>
      <Leaf
        from={[15.8, 27.8]}
        to={[4.6, 21.6]}
        width={0.85}
        bend={2.6}
        veins={0}
        greens={BLUE_GREEN}
      />
      <Leaf
        from={[15.8, 24.2]}
        to={[7.4, 16.8]}
        width={0.8}
        bend={2}
        veins={0}
        greens={BLUE_GREEN}
      />
    </>
  ),
  right: () => (
    <>
      <Leaf
        from={[16.2, 27.4]}
        to={[27.2, 21]}
        width={0.85}
        bend={-2.6}
        veins={0}
        greens={BLUE_GREEN}
        shade
      />
      <Leaf
        from={[16.2, 24.2]}
        to={[24.8, 16.4]}
        width={0.8}
        bend={-2}
        veins={0}
        greens={BLUE_GREEN}
        shade
      />
    </>
  ),
  upper: () => <Stem d="M16 20.4C16.2 19 16.1 18 16 17" width={1.15} greens={BLUE_GREEN} />,
  heads: [{ at: [16, 9.6], neck: [16, 18], turn: 2, draw: CarnationHead }],
  petal: '#f6607c',
};

// ---------- cosmos ----------

const CosmosHead: Part = (u) => (
  <>
    <Along
      id={`${u}a`}
      to={[0, -9]}
      colors={[
        [0, '#9c1f68'],
        [0.35, '#ee6bb2'],
        [1, '#ffc6e4'],
      ]}
    />
    <Along
      id={`${u}b`}
      to={[0, -9]}
      colors={[
        [0, '#8a1a5b'],
        [0.45, '#d9549c'],
        [1, '#f79dcd'],
      ]}
    />
    <Round
      id={`${u}c`}
      r={2.4}
      light={0.35}
      colors={[
        [0, '#fff0a0'],
        [0.5, '#ffc72e'],
        [1, '#dd8a10'],
      ]}
    />
    <Ring
      count={8}
      d={fan(9.1, 20, 3, 0.62)}
      fills={[`url(#${u}a)`, `url(#${u}a)`, `url(#${u}b)`]}
      stroke="#a02a6e"
      uneven={0.7}
    />
    <path
      d={rays(24, 3.2, 7.4, 0, 0.1)}
      stroke="#b63a80"
      strokeWidth="0.24"
      strokeLinecap="round"
      opacity="0.55"
    />
    <circle r="2.6" cy="0.25" fill="#5c1240" opacity="0.3" />
    <circle r="2.3" fill={`url(#${u}c)`} stroke="#b56e0c" strokeWidth="0.28" />
    <path
      d={dots(Array.from({ length: 12 }, (_, i) => [...polar(i * 30, 1.75), 0.26] as const))}
      fill="#a85a10"
    />
    <path d={dots(spiral(9, 1.1).map(([x, y]) => [x, y, 0.18]))} fill="#d98a14" />
  </>
);

const cosmos: FlowerArt = {
  lower: () => <Stem d="M16 28C16.3 25.4 16.2 22.8 16 20" width={1.05} />,
  left: () => <Feather from={[15.8, 27]} to={[5, 20.6]} pairs={5} reach={3.4} width={0.32} />,
  right: () => <Feather from={[16.2, 26]} to={[27, 20.4]} pairs={5} reach={3.4} width={0.32} />,
  upper: () => (
    <>
      <Stem d="M16 22.8C12 22.2 8.4 20 7.2 15.6" width={0.65} />
      <Stem d="M16 21.6C20.4 21 24.4 18.6 25.8 14.4" width={0.6} />
      {/* a bud */}
      <g transform="translate(26.1 13) rotate(16)">
        <circle r="1.7" cy="-0.6" fill="#ee6bb2" stroke="#a02a6e" strokeWidth="0.3" />
        <path
          d="M-1.7 0.6C-1.5 -0.6 -0.8 -1 -0.5 -0.2C-0.2 -1.2 0.2 -1.2 0.5 -0.2C0.8 -1 1.5 -0.6 1.7 0.6C1 1.7 -1 1.7 -1.7 0.6Z"
          fill="#5cab3f"
          stroke="#2c6b20"
          strokeWidth="0.26"
          strokeLinejoin="round"
        />
      </g>
      <Stem d="M16 20.4C15.7 17.4 15.8 15 16.4 12" width={1.05} />
    </>
  ),
  heads: [
    { at: [6.8, 13.4], scale: 0.58, turn: -14, neck: [7.2, 16], side: -1, draw: CosmosHead },
    { at: [17, 9.2], neck: [16.2, 14], turn: 5, draw: CosmosHead },
  ],
  petal: '#f58ac4',
};

export const COMMON_FLOWERS = {
  daisy,
  tulip,
  bellflower,
  poppy,
  lavender,
  cornflower,
  marigold,
  violet,
  daffodil,
  forgetmenot,
  peony,
  iris,
  hyacinth,
  crocus,
  carnation,
  cosmos,
};
