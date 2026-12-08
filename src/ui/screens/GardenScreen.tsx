import { deckName } from '../../core/catalog';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { dayPart } from '../../core/cheer';
import {
  firstRewardOf,
  gardenHealth,
  gardenPlotsOf,
  GOLDEN_REPS,
  nextRewards,
  PLOT_COUNT,
  shownDecorations,
  toggleDecoration,
  VARIETIES,
  wateringState,
} from '../../core/gardenLife';
import type { Reward, RewardFacts, VarietyId } from '../../core/gardenLife';
import { useI18n } from '../../i18n';
import { useApp } from '../AppProviders';
import { Button, ButtonLink } from '../components/Button';
import { DecorationIcon } from '../components/Decoration';
import { CheckField } from '../components/Fields';
import { GardenScene } from '../components/GardenScene';
import { PageHeader } from '../components/Layout';
import { EmptyState, Notice } from '../components/Notice';
import { Plant } from '../components/Plant';
import { ProgressBar } from '../components/ProgressBar';
import { useCue } from '../cues';
import { useGarden, useWatering } from '../garden';
import type { Deck } from '../../core/types';

const RAIN_MS = 2600;

/** The garden in full: the picture, today's watering, the flowers and the decorations. */
export function GardenScreen() {
  const { t, tp } = useI18n();
  const { settings, updateSettings } = useApp();
  const { dailyGoal } = settings;
  const cue = useCue();
  const [now] = useState(() => Date.now());
  const garden = useGarden(now);
  const [wateredDay, water] = useWatering();
  const [raining, setRaining] = useState(false);
  /** The plot whose flower is being chosen. */
  const [planting, setPlanting] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  /** The list of decks to study before watering is open. */
  const [choosing, setChoosing] = useState(false);

  useEffect(() => {
    if (!raining) return;
    const timer = setTimeout(() => setRaining(false), RAIN_MS);
    return () => clearTimeout(timer);
  }, [raining]);

  if (!garden) return null;
  const { plants, decks, answersToday, decorations, earned, found, facts } = garden;
  // the look of the garden follows the watering (studying alone does not water it)
  const health = gardenHealth(wateredDay, garden.times.length > 0, now);
  const part = dayPart(new Date(now).getHours());
  const watering = wateringState(answersToday, dailyGoal, wateredDay, now);
  const earnedDecor = decorations.filter((d) => d.earned).map((d) => d.id);
  const shownDecor = shownDecorations(decorations, settings.hiddenDecorations);
  // the decks that have words to study (a deck without cards has nothing to learn)
  const withWords = new Set(plants.map((p) => p.deck.id));
  const studyDecks = decks.filter((d) => withWords.has(d.id));
  // the plots hold earned flowers: each one can grow on one plot, so the garden shows what was earned
  const plots = gardenPlotsOf(settings.gardenPlots, earned);
  const planted = plots.filter((p): p is Reward => p !== null);
  const goals = nextRewards(facts).slice(0, 2);

  function savePlots(list: (string | null)[]) {
    setSaveFailed(false);
    updateSettings({ gardenPlots: list }).catch(() => setSaveFailed(true));
  }

  function plantAt(index: number, reward: Reward | null) {
    const list = plots.map((p) => p?.id ?? null);
    list[index] = reward?.id ?? null;
    savePlots(list);
    setPlanting(null);
    if (reward) cue('correct');
  }

  function onWater() {
    water(now);
    setRaining(true);
    cue('finish');
  }

  return (
    <>
      <PageHeader title={t('garden.title')} />
      {saveFailed && <Notice kind="error">{t('common.saveFailed')}</Notice>}

      <GardenScene
        part={part}
        plants={plots.map((r) => (r ? { stage: 'bloom' as const, variety: r.variety } : null))}
        onPlot={(i) => setPlanting(i)}
        plotLabel={(i) => {
          const reward = plots[i];
          return reward
            ? t('garden.plot.flower', { n: i + 1, flower: t(`flower.${reward.variety}`) })
            : t('garden.plot.empty', { n: i + 1 });
        }}
        label={t('garden.plots')}
        decorations={shownDecor}
        health={raining ? 'fresh' : health}
        raining={raining}
        big
      >
        <p className={`garden__health garden__health--${health}`}>{t(`garden.health.${health}`)}</p>
      </GardenScene>
      <p className="muted">
        {t('garden.plotsCount', { planted: planted.length, earned: earned.length, n: PLOT_COUNT })}{' '}
        {t('garden.plotsHint')}
      </p>
      {goals.length > 0 && (
        <ul className="next-flowers">
          {goals.map(({ reward }) => (
            <li className="next-flower" key={reward.id}>
              <Plant stage="bloom" variety={reward.variety} size={36} />
              <span>
                {t('garden.nextFlower', { flower: t(`flower.${reward.variety}`) })}{' '}
                <strong>{goalText(reward, facts, tp)}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}

      {plants.length === 0 ? (
        <EmptyState title={t('garden.empty.title')} text={t('garden.empty.text')}>
          <ButtonLink to="/catalog">{t('decks.catalog')}</ButtonLink>
        </EmptyState>
      ) : (
        <section className="card water" aria-labelledby="water-title">
          <span className="water__can" aria-hidden="true">
            <WateringCan />
          </span>
          <div className="water__main">
            <h2 className="today__title" id="water-title">
              {t('garden.water.title')}
            </h2>
            <div aria-live="polite">
              {watering === 'done' && <p>{t('garden.water.done')}</p>}
              {watering === 'ready' && <p>{t('garden.water.ready')}</p>}
              {watering === 'notYet' && (
                <>
                  <p>
                    {tp('garden.water.notYet', dailyGoal - answersToday, {
                      done: answersToday,
                      goal: dailyGoal,
                    })}
                  </p>
                  <ProgressBar
                    value={answersToday / dailyGoal}
                    label={t('home.goal.count', { count: answersToday, goal: dailyGoal })}
                  />
                </>
              )}
            </div>
            {watering === 'ready' && <Button onClick={onWater}>{t('garden.water.button')}</Button>}
            {/* one deck: straight to it; more: the user picks which one */}
            {watering === 'notYet' && studyDecks.length === 1 && studyDecks[0] && (
              <ButtonLink to={`/decks/${studyDecks[0].id}/learn`} variant="secondary" small>
                {t('garden.water.study')}
              </ButtonLink>
            )}
            {watering === 'notYet' && studyDecks.length > 1 && (
              <Button variant="secondary" small onClick={() => setChoosing(true)}>
                {t('garden.water.study')}
              </Button>
            )}
          </div>
        </section>
      )}

      <section className="section" aria-labelledby="flowers-title">
        <div className="section__head">
          <h2 className="section__title" id="flowers-title">
            {t('garden.collection')}
          </h2>
          <span className="muted">
            {t('stats.achievementsCount', { done: found.length, total: VARIETIES.length })}
          </span>
        </div>
        <p className="muted">{t('garden.collectionHint')}</p>
        <ul className="ach-grid">
          {VARIETIES.map((v) => {
            const count = earned.filter((r) => r.variety === v.id).length;
            const has = count > 0;
            const first = firstRewardOf(v.id);
            return (
              <li key={v.id}>
                <div className={has ? 'ach ach--done flower' : 'ach flower flower--locked'}>
                  <Plant stage="bloom" variety={v.id} size={56} />
                  <span className="ach__name">{t(`flower.${v.id}`)}</span>
                  <span className={`badge rarity rarity--${v.rarity}`}>
                    {t(`rarity.${v.rarity}`)}
                  </span>
                  <span className="muted">
                    {has
                      ? tp('garden.earnedCount', count)
                      : first
                        ? goalText(first, facts, tp)
                        : ''}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section" aria-labelledby="decor-title">
        <div className="section__head">
          <h2 className="section__title" id="decor-title">
            {t('garden.decorations')}
          </h2>
          <span className="muted">
            {t('stats.achievementsCount', { done: earnedDecor.length, total: decorations.length })}
          </span>
        </div>
        <ul className="ach-grid">
          {decorations.map((d) => (
            <li key={d.id}>
              <div
                className={
                  d.earned ? 'ach ach--done decor-card' : 'ach decor-card decor-card--locked'
                }
              >
                <DecorationIcon id={d.id} size={56} />
                <span className="ach__name">{t(`decor.${d.id}`)}</span>
                <span className="muted">{t(`achievement.${d.achievement}.how`)}</span>
                {d.earned && <span className="visually-hidden">{t('stats.achievementDone')}</span>}
                {d.earned && (
                  <CheckField
                    label={t('decor.inGarden')}
                    checked={shownDecor.includes(d.id)}
                    onChange={(show) => {
                      setSaveFailed(false);
                      updateSettings({
                        hiddenDecorations: toggleDecoration(settings.hiddenDecorations, d.id, show),
                      }).catch(() => setSaveFailed(true));
                    }}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card stack prose" aria-labelledby="garden-how">
        <h2 className="section__title" id="garden-how">
          {t('garden.howTitle')}
        </h2>
        <ul className="garden-rules">
          {(['water', 'wilt', 'flowers', 'golden', 'decor'] as const).map((rule) => (
            <li key={rule}>{t(`garden.rule.${rule}`, { reps: GOLDEN_REPS })}</li>
          ))}
        </ul>
        <Link to="/stats">{t('garden.toProgress')}</Link>
      </section>

      {choosing && <DeckChoice decks={studyDecks} onClose={() => setChoosing(false)} />}
      {planting !== null && (
        <PlotDialog
          index={planting}
          current={plots[planting] ?? null}
          available={earned.filter((r) => !planted.some((p) => p.id === r.id))}
          goal={
            goals[0]
              ? { reward: goals[0].reward, text: goalText(goals[0].reward, facts, tp) }
              : null
          }
          onPlant={(reward) => plantAt(planting, reward)}
          onClose={() => setPlanting(null)}
        />
      )}
    </>
  );
}

type TP = ReturnType<typeof useI18n>['tp'];

/** What is still needed for a reward, e.g. "learn 3 more words". */
function goalText(reward: Reward, facts: RewardFacts, tp: TP): string {
  const { kind, at } = reward.goal;
  if (kind === 'streak') return tp('garden.unlock.streak', at, { now: facts.bestStreak });
  if (kind === 'challenges') {
    return tp('garden.unlock.challenges', Math.max(0, at - facts.challenges));
  }
  if (kind === 'weeks') return tp('garden.unlock.weeks', Math.max(0, at - facts.fullWeeks));
  if (kind === 'golden') {
    return tp('garden.unlock.goldenWords', Math.max(0, at - facts.goldenWords), {
      reps: GOLDEN_REPS,
    });
  }
  return tp('garden.unlock.blooms', Math.max(0, at - facts.blooms));
}

/** Opens a native dialog once it is in the page. */
function useModal() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }, []);
  return ref;
}

/**
 * Choose what grows on a plot: one of the earned flowers not planted yet (each grows on one plot).
 * Flowers of the same kind are grouped with a count. The choice shows at once; "Plant" puts it in.
 */
function PlotDialog({
  index,
  current,
  available,
  goal,
  onPlant,
  onClose,
}: {
  index: number;
  current: Reward | null;
  /** Earned flowers that grow on no plot yet. */
  available: readonly Reward[];
  /** The closest next flower, to show what to aim for. */
  goal: { reward: Reward; text: string } | null;
  onPlant: (reward: Reward | null) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const ref = useModal();
  // the kinds that can go on this plot: its own flower and the free ones, each kind once with a count
  const pool = current ? [current, ...available] : [...available];
  const kinds = VARIETIES.map((v) => v.id).filter((id) => pool.some((r) => r.variety === id));
  const [choice, setChoice] = useState<VarietyId | null>(current?.variety ?? kinds[0] ?? null);
  const chosen =
    choice === current?.variety ? current : (available.find((r) => r.variety === choice) ?? null);
  return (
    <dialog
      ref={ref}
      className="dialog plot-dialog"
      aria-labelledby="plot-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="plot-title">{t('garden.plot.title', { n: index + 1 })}</h2>
      <div className="plot-dialog__preview" aria-hidden="true">
        {choice ? (
          <span className="plot-dialog__grow" key={choice}>
            <Plant stage="bloom" variety={choice} size={96} />
          </span>
        ) : (
          <Plant stage="seed" size={96} />
        )}
      </div>
      <p className="plot-dialog__name" aria-live="polite">
        {choice ? t(`flower.${choice}`) : t('garden.plot.nothing')}
      </p>
      {kinds.length > 0 ? (
        <div className="kind-grid" role="radiogroup" aria-labelledby="plot-title">
          {kinds.map((id) => {
            const free = available.filter((r) => r.variety === id).length;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={choice === id}
                aria-label={`${t(`flower.${id}`)} (${t('garden.plot.free', { count: free })})`}
                className="kind-choice"
                // the keyboard focus starts on the chosen kind, so focus and choice never look like two picks
                autoFocus={id === (current?.variety ?? kinds[0])}
                onClick={(event) => {
                  setChoice(id);
                  event.currentTarget.focus(); // focus follows the choice
                }}
              >
                <Plant stage="bloom" variety={id} size={44} />
                {free > 1 && (
                  <span className="kind-choice__count" aria-hidden="true">
                    ×{free}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <p>{t('garden.plot.allPlanted')}</p>
      )}
      {goal && (
        <p className="muted">
          {t('garden.plot.more', { flower: t(`flower.${goal.reward.variety}`) })} {goal.text}
        </p>
      )}
      <div className="dialog__actions">
        {current && (
          <Button variant="danger" onClick={() => onPlant(null)}>
            {t('garden.plot.remove')}
          </Button>
        )}
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        {kinds.length > 0 && (
          <Button disabled={!chosen || chosen.id === current?.id} onClick={() => onPlant(chosen)}>
            {t('garden.plot.plantIt')}
          </Button>
        )}
      </div>
    </dialog>
  );
}

/** Which deck to study before watering: every deck with words, each one a link to its Learn session. */
function DeckChoice({ decks, onClose }: { decks: readonly Deck[]; onClose: () => void }) {
  const { t, language } = useI18n();
  const ref = useModal();
  return (
    <dialog
      ref={ref}
      className="dialog deck-choice"
      aria-labelledby="deck-choice-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <h2 id="deck-choice-title">{t('garden.water.choose')}</h2>
      <ul className="deck-choice__list">
        {decks.map((deck) => (
          <li key={deck.id}>
            <Link className="deck-choice__item" to={`/decks/${deck.id}/learn`}>
              {deckName(deck, language)}
            </Link>
          </li>
        ))}
      </ul>
      <div className="dialog__actions">
        <Button variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
      </div>
    </dialog>
  );
}

function WateringCan() {
  return (
    <svg width="56" height="56" viewBox="0 0 48 48" focusable="false">
      <path
        d="M8 18 h22 l-2 22 h-18 z"
        fill="#4fa6ff"
        stroke="#2d6fb8"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M30 22 l12 -8 l2 3 l-12 10"
        fill="#4fa6ff"
        stroke="#2d6fb8"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M12 18 q7 -10 14 0" fill="none" stroke="#2d6fb8" strokeWidth="2.5" />
      <ellipse cx="44" cy="14" rx="2.5" ry="1.4" fill="#2d6fb8" />
    </svg>
  );
}
