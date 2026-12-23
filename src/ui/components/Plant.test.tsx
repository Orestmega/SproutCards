import { render } from '@testing-library/react';
import { VARIETIES } from '../../core/gardenLife';
import type { Rarity } from '../../core/gardenLife';
import { MysteryFlower } from './MysteryFlower';
import { Plant } from './Plant';

// The petals and their details are computed, so a mistake shows as "NaN" or "undefined" in a path.
const broken = /NaN|undefined|Infinity/;

describe('Plant', () => {
  it.each(VARIETIES.map((v) => v.id))('draws the %s with sound numbers', (variety) => {
    const { container } = render(<Plant stage="bloom" variety={variety} />);
    const svg = container.querySelector('svg')!;
    expect(svg.getAttribute('data-variety')).toBe(variety);
    expect(svg.innerHTML).not.toMatch(broken);
    // the head is more than one flat shape
    const heads = [...svg.querySelectorAll('.plant__head')];
    expect(heads.at(-1)!.querySelectorAll('path, circle, ellipse').length).toBeGreaterThan(3);
    // the petal that falls off has the colour of the flower
    const petal = svg.querySelector('.plant__petal')!.getAttribute('fill');
    expect(heads.at(-1)!.innerHTML).toContain(`fill="${petal}"`);
  });

  it('every kind looks different', () => {
    const heads = VARIETIES.map((v) => {
      const { container } = render(<Plant stage="bloom" variety={v.id} />);
      return [...container.querySelectorAll('.plant__head')].at(-1)!.innerHTML;
    });
    expect(new Set(heads).size).toBe(VARIETIES.length);
  });

  it('a word without a flower is a green bush', () => {
    const { container } = render(<Plant stage="bloom" />);
    expect(container.querySelectorAll('circle')).toHaveLength(4);
    expect(container.querySelector('.plant__head')).toBeNull();
    expect(container.querySelector('[data-variety]')).toBeNull();
    expect(container.innerHTML).not.toMatch(broken);
  });
});

describe('MysteryFlower', () => {
  it('looks different for every rarity', () => {
    const rarities: Rarity[] = ['common', 'rare', 'golden', 'weekly'];
    const buds = rarities.map((rarity) => {
      const { container } = render(<MysteryFlower rarity={rarity} />);
      const svg = container.querySelector('svg')!;
      expect(svg.getAttribute('data-rarity')).toBe(rarity);
      expect(svg.innerHTML).not.toMatch(broken);
      return svg.innerHTML;
    });
    expect(new Set(buds).size).toBe(rarities.length);
  });
});
