// Development only: every flower and the garden in all its states on one page, opened with `?gallery`
// (see main.tsx). For checking the drawings by eye; never part of a production build.
//   ?gallery            the flowers, big and small, fresh and wilted, and the closed buds
//   ?gallery=garden     the garden picture at every time of day (`&health=wilted` for its state)
import { createRoot } from 'react-dom/client';
import type { DayPart } from '../core/cheer';
import { DECORATIONS, VARIETIES } from '../core/gardenLife';
import type { GardenHealth } from '../core/gardenLife';
import { GardenScene } from '../ui/components/GardenScene';
import { MysteryFlower } from '../ui/components/MysteryFlower';
import { Plant } from '../ui/components/Plant';

const PARTS: DayPart[] = ['morning', 'afternoon', 'evening', 'night'];

function Flowers({ only }: { only: string | null }) {
  const list = VARIETIES.filter((v) => !only || only.split(',').includes(v.id));
  const big = only ? 300 : 168;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 10, background: '#eef4e6' }}>
      {list.map((v) => (
        <figure key={v.id} style={{ margin: 0, padding: 6, background: '#fff', borderRadius: 14 }}>
          <Plant stage="bloom" variety={v.id} size={big} />
          <figcaption
            style={{ display: 'flex', alignItems: 'end', gap: 6, font: '600 12px sans-serif' }}
          >
            <Plant stage="bloom" variety={v.id} size={56} />
            <Plant stage="bloom" variety={v.id} size={34} />
            {v.id}
          </figcaption>
        </figure>
      ))}
      {(!only || only === 'buds') &&
        (['common', 'rare', 'golden', 'weekly'] as const).map((rarity) => (
          <figure
            key={rarity}
            style={{ margin: 0, padding: 6, background: '#fff', borderRadius: 14 }}
          >
            <MysteryFlower rarity={rarity} size={big} />
            <figcaption>
              <MysteryFlower rarity={rarity} size={44} />
            </figcaption>
          </figure>
        ))}
    </div>
  );
}

function Gardens({ params }: { params: URLSearchParams }) {
  const health = (params.get('health') ?? 'fresh') as GardenHealth;
  const parts = PARTS.filter((p) => !params.get('part') || params.get('part') === p);
  const width = Number(params.get('width')) || 976;
  const from = Number(params.get('from')) || 0;
  const big = params.get('home') === null;
  const plants = Array.from({ length: big ? 15 : 9 }, (_, i) => ({
    stage: 'bloom' as const,
    variety: VARIETIES[(i + from) % VARIETIES.length]!.id,
  }));
  const count = params.get('plants') === null ? plants.length : Number(params.get('plants'));
  return (
    <div style={{ display: 'grid', gap: 16, padding: 16, width: width + 32 }}>
      {parts.map((part) => (
        <GardenScene
          key={part}
          part={part}
          plants={plants.slice(0, count)}
          decorations={params.get('decor') === '0' ? [] : DECORATIONS.map((d) => d.id)}
          health={health}
          big={big}
          startBed={!big}
          onPlot={big ? () => undefined : undefined}
        />
      ))}
    </div>
  );
}

export function showGallery(root: HTMLElement, params: URLSearchParams) {
  createRoot(root).render(
    params.get('gallery') === 'garden' ? (
      <Gardens params={params} />
    ) : (
      <Flowers only={params.get('only')} />
    ),
  );
}
