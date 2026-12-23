import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { rarityOf } from '../../core/gardenLife';
import type { Goal, Reward } from '../../core/gardenLife';
import { useI18n } from '../../i18n';
import { MysteryFlower } from './MysteryFlower';
import { Plant } from './Plant';

/**
 * The flowers a session has just earned: a closed bud opens and shows which one it is (until now it was
 * a surprise). The chest of the week keeps its secret: it opens on Home, here is only a note about it.
 */
export function NewFlowers({ flowers }: { flowers: readonly Reward[] }) {
  const { t, tp } = useI18n();
  const chest = flowers.some((r) => r.goal.kind === 'weeks');
  const shown = flowers.filter((r) => r.goal.kind !== 'weeks');
  const reason = ({ kind, at }: Goal): string => {
    if (kind === 'blooms') return tp('flower.from.blooms', at);
    if (kind === 'streak') return tp('flower.from.streak', at);
    if (kind === 'golden') return tp('flower.from.golden', at);
    return t('flower.from.challenges');
  };
  // the region is there from the start, so a screen reader announces what appears in it
  return (
    <div role="status">
      {shown.length > 0 && (
        <section className="new-flowers" aria-labelledby="new-flowers-title">
          <h3 className="new-flowers__title" id="new-flowers-title">
            {tp('flower.new', shown.length)}
          </h3>
          <ul className="new-flowers__list">
            {shown.map((reward, i) => {
              const rarity = rarityOf(reward.variety);
              return (
                <li
                  className={`new-flower new-flower--${rarity}`}
                  key={reward.id}
                  style={{ '--i': i } as CSSProperties}
                >
                  <span className="new-flower__stage" aria-hidden="true">
                    <span className="new-flower__bud">
                      <MysteryFlower rarity={rarity} size={96} />
                    </span>
                    <span className="new-flower__plant">
                      <Plant stage="bloom" variety={reward.variety} size={96} />
                    </span>
                  </span>
                  <span className="new-flower__name">{t(`flower.${reward.variety}`)}</span>
                  <span className={`badge rarity rarity--${rarity}`}>{t(`rarity.${rarity}`)}</span>
                  <span className="muted">{reason(reward.goal)}</span>
                </li>
              );
            })}
          </ul>
          <Link to="/garden">{t('garden.open')}</Link>
        </section>
      )}
      {chest && (
        <p className="new-flowers__chest">
          <Link to="/">{t('flower.chestReady')}</Link>
        </p>
      )}
    </div>
  );
}
