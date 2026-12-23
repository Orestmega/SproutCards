import type { ReactNode } from 'react';
import type { Point } from './kit';

/** Draws one part; `u` is a prefix that keeps the ids of its gradients unique on the page. */
export type Part = (u: string) => ReactNode;

export interface Head {
  /** Where the middle of the head is, how big and how turned it is. */
  at: Point;
  scale?: number;
  turn?: number;
  /** Where it is joined to its stem: the point it bows from when it wilts. */
  neck: Point;
  /** The side a small side flower bows to: −1 left, 1 right (the main one leans with its plant). */
  side?: -1 | 1;
  /** How far it bows when it is wilted, in degrees (58 unless said otherwise; a tree only droops). */
  bow?: number;
  draw: Part;
}

/**
 * A flower is made of parts that the wilting moves one by one (see "Wilting" in components.css and
 * `PlantArt` in Plant.tsx): the lower stem, a leaf on each side, the upper stem and the heads.
 * Units: the 32 × 32 box of a plant, which stands on y ≈ 28.
 */
export interface FlowerArt {
  /** A soft light behind the whole flower: gold or blue, where its middle is and how far it reaches. */
  halo?: { color: 'gold' | 'blue'; at: Point; r: number };
  /** What it grows in: dug earth unless said otherwise. */
  ground?: 'earth' | 'water' | 'snow' | 'rocks';
  /** From the ground to y = 20, where the stem bends when it wilts. */
  lower: Part;
  left?: Part;
  right?: Part;
  /** The base of the leaves, which they hang from when it wilts (by default half way up the lower stem). */
  leafBase?: Point;
  /** From y = 20 up, with side shoots and buds. */
  upper: Part;
  heads: readonly Head[];
  /** The colour of the petal that falls when it wilts. */
  petal: string;
}
