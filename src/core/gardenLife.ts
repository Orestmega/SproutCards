/**
 * What makes the garden alive: which flowers the user has earned, whether the garden is fresh or
 * thirsty, which decorations the user has earned and whether today's watering is ready. Everything is
 * worked out from stored progress and reviews (nothing extra is saved), so it can never be lost.
 */
import type { AchievementId, AchievementState } from './achievements';
import { hashText, seededRng, shuffle } from './random';
import type { WeekState } from './weekly';

export type Rarity = 'common' | 'rare' | 'golden' | 'weekly';

export interface Variety {
  id: string;
  rarity: Rarity;
}

/** Ids are translation keys (`flower.<id>`); the drawing is in `ui/components/FlowerHead.tsx`. */
export const VARIETIES = [
  { id: 'daisy', rarity: 'common' },
  { id: 'tulip', rarity: 'common' },
  { id: 'bellflower', rarity: 'common' },
  { id: 'poppy', rarity: 'common' },
  { id: 'lavender', rarity: 'common' },
  { id: 'cornflower', rarity: 'common' },
  { id: 'marigold', rarity: 'common' },
  { id: 'violet', rarity: 'common' },
  { id: 'daffodil', rarity: 'common' },
  { id: 'forgetmenot', rarity: 'common' },
  { id: 'peony', rarity: 'common' },
  { id: 'iris', rarity: 'common' },
  { id: 'hyacinth', rarity: 'common' },
  { id: 'crocus', rarity: 'common' },
  { id: 'carnation', rarity: 'common' },
  { id: 'cosmos', rarity: 'common' },
  { id: 'sunflower', rarity: 'rare' },
  { id: 'rose', rarity: 'rare' },
  { id: 'orchid', rarity: 'rare' },
  { id: 'lily', rarity: 'rare' },
  { id: 'lotus', rarity: 'rare' },
  { id: 'sakura', rarity: 'rare' },
  { id: 'golden', rarity: 'golden' },
  // flowers of the week: only the weekly chest gives them (all three of a week finished)
  { id: 'edelweiss', rarity: 'weekly' },
  { id: 'gerbera', rarity: 'weekly' },
  { id: 'magnolia', rarity: 'weekly' },
  { id: 'snowdrop', rarity: 'weekly' },
] as const satisfies readonly Variety[];

export type VarietyId = (typeof VARIETIES)[number]['id'];

/** Correct reviews in a row after which a word counts as known for long ("golden"). */
export const GOLDEN_REPS = 5;

export interface RewardFacts {
  /**
   * Learned words: answered cleanly in a session at least once (a leaf or a flower on the beds). Counted
   * from the first success, so studying shows at once, not only after the next day's review.
   */
  blooms: number;
  bestStreak: number;
  /** Words with at least `GOLDEN_REPS` right answers in a row. */
  goldenWords: number;
  /** Weekly goals and challenges finished, over all weeks (see `weekly.ts`). */
  challenges: number;
  /** Weeks with all three finished: each one opens the week's chest. */
  fullWeeks: number;
}

export type GoalKind = 'blooms' | 'streak' | 'golden' | 'challenges' | 'weeks';

export interface Goal {
  kind: GoalKind;
  at: number;
}

export interface Reward {
  /** Stable id, e.g. `blooms-20`: a plot remembers which reward grows on it. */
  id: string;
  variety: VarietyId;
  goal: Goal;
}

const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

/** Learned words, days in a row, long-known words: each step of these earns one flower. */
const STEPS: Record<GoalKind, readonly number[]> = {
  blooms: [
    1, 3, 5, 8, 12, 16, 20, 25, 30, 40, 50, 60, 75, 90, 110, 130, 150, 175, 200, 250, 300, 400, 500,
  ],
  streak: [3, 7, 14, 21, 30, 45, 60, 100],
  golden: [1, 5, 10, 25, 50],
  // every one finished is a flower (as the week card promises): enough for years
  challenges: upTo(600),
  weeks: upTo(200),
};

const GOALS = Object.keys(STEPS) as GoalKind[];

const kindsOf = (rarity: Rarity): VarietyId[] =>
  VARIETIES.filter((v) => v.rarity === rarity).map((v) => v.id);

/** How rare the flower of a goal is: all that is told about it before it is earned. */
export const GOAL_RARITY: Readonly<Record<GoalKind, Rarity>> = {
  blooms: 'common',
  streak: 'rare',
  golden: 'golden',
  challenges: 'rare',
  weeks: 'weekly',
};

/**
 * The kinds each goal can give. The order is the one in which they came, always the same, until the
 * flowers became random; now it only says what was given before that (`Luck.settled`).
 */
const POOLS: Readonly<Record<GoalKind, readonly VarietyId[]>> = {
  blooms: kindsOf('common'),
  streak: kindsOf('rare'),
  golden: kindsOf('golden'),
  challenges: kindsOf('rare').reverse(),
  weeks: kindsOf('weekly'),
};

/**
 * What decides which flowers a user gets. The kind of a flower is a surprise: nobody is told it before
 * the flower is earned. Nothing extra is saved for that: the kinds are drawn from the user's own `seed`
 * (the account), so the same flower comes out on every device and an earned one never changes.
 */
export interface Luck {
  seed: string;
  /**
   * What had been reached before the flowers became random (see `luck.ts`): those flowers keep the kind
   * they had, because a flower that already grows must not turn into another one.
   */
  settled: RewardFacts;
}

/** One goal's kinds, step by step: every kind of its pool once in a random order, then again. */
function drawKinds(kind: GoalKind, { seed, settled }: Luck): VarietyId[] {
  const pool = POOLS[kind];
  const steps = STEPS[kind];
  const kinds = steps
    .filter((at) => at <= factOf(kind, settled))
    .map((_, i) => pool[i % pool.length] as VarietyId);
  for (let round = 0; kinds.length < steps.length; round++) {
    // Days in a row and weekly challenges both give the rare kinds. In the first round one takes the
    // other's order from the end, so together they bring something new for as long as possible.
    const mirrored = kind === 'challenges' && round === 0;
    const source = mirrored ? 'streak' : kind;
    const order = shuffle(POOLS[source], seededRng(hashText(`${seed}:${source}:${round}`)));
    if (mirrored) order.reverse();
    // a round begun with settled flowers goes on with the kinds it has not given yet
    const given = new Set(kinds.slice(kinds.length - (kinds.length % pool.length)));
    const rest = order.filter((id) => !given.has(id));
    // the same kind never comes twice in a row
    if (rest.length > 1 && rest[0] === kinds[kinds.length - 1])
      rest.push(rest.shift() as VarietyId);
    kinds.push(...rest);
  }
  return kinds.slice(0, steps.length);
}

/**
 * Every flower a user can earn: one per step of a goal, each one flower that can grow on one plot. The
 * screens get only the earned ones (`earnedRewards`) and, for the rest, the goal and how rare it is
 * (`nextGoals`), so a surprise cannot slip out.
 */
export function flowerRewards(luck: Luck): Reward[] {
  return GOALS.flatMap((kind) => {
    const kinds = drawKinds(kind, luck);
    return STEPS[kind].map((at, i): Reward => ({
      id: `${kind}-${at}`,
      variety: kinds[i] as VarietyId,
      goal: { kind, at },
    }));
  });
}

function factOf(kind: GoalKind, facts: RewardFacts): number {
  if (kind === 'blooms') return facts.blooms;
  if (kind === 'streak') return facts.bestStreak;
  if (kind === 'challenges') return facts.challenges;
  if (kind === 'weeks') return facts.fullWeeks;
  return facts.goldenWords;
}

/** The flowers earned so far, in the order of `rewards`. */
export function earnedRewards(rewards: readonly Reward[], facts: RewardFacts): Reward[] {
  return rewards.filter((r) => factOf(r.goal.kind, facts) >= r.goal.at);
}

/** The flower that a step of a goal gave (`undefined` past the last step). */
export function flowerOf(
  rewards: readonly Reward[],
  kind: GoalKind,
  at: number,
): VarietyId | undefined {
  return rewards.find((r) => r.goal.kind === kind && r.goal.at === at)?.variety;
}

/**
 * The flower that each item of this week has brought, `null` for one not finished yet. `finished`: weekly
 * goals and challenges finished over all weeks. The flowers go in the order the items were finished, so
 * a flower stays with its item when the others are finished later.
 */
export function weekFlowers(
  week: WeekState,
  finished: number,
  rewards: readonly Reward[],
): (VarietyId | null)[] {
  const done = week.items
    .filter((item) => item.done)
    .sort((a, b) => (a.doneAt ?? 0) - (b.doneAt ?? 0));
  const before = finished - done.length;
  return week.items.map((item) => {
    const place = done.indexOf(item);
    return place < 0 ? null : (flowerOf(rewards, 'challenges', before + place + 1) ?? null);
  });
}

/** A flower to aim for: what it takes and how rare it is, but not its kind. */
export interface NextGoal {
  goal: Goal;
  rarity: Rarity;
  left: number;
}

/** The next flower of each goal, the closest first; empty when all are earned. */
export function nextGoals(facts: RewardFacts): NextGoal[] {
  return GOALS.flatMap((kind): NextGoal[] => {
    const have = factOf(kind, facts);
    const at = STEPS[kind].find((step) => step > have);
    if (at === undefined) return [];
    return [{ goal: { kind, at }, rarity: GOAL_RARITY[kind], left: at - have }];
  }).sort((x, y) => x.left / x.goal.at - y.left / y.goal.at);
}

/** The kinds found so far (at least one flower of the kind earned), in the order of `VARIETIES`. */
export function foundKinds(earned: readonly Reward[]): VarietyId[] {
  const kinds = new Set(earned.map((r) => r.variety));
  return VARIETIES.map((v) => v.id).filter((id) => kinds.has(id));
}

export function rarityOf(id: VarietyId): Rarity {
  return VARIETIES.find((v) => v.id === id)?.rarity ?? 'common';
}

/** How many plots the garden picture has. */
export const PLOT_COUNT = 15;

/**
 * What grows on each plot: an earned flower (a reward), or nothing. Each earned flower grows on one plot
 * at most, so the garden holds exactly what was earned. Until the user plants anything (`saved` is
 * null, or holds only unknown ids), the earned flowers stand on the plots in order.
 */
export function gardenPlotsOf(
  saved: readonly (string | null)[] | null,
  earned: readonly Reward[],
): (Reward | null)[] {
  const byId = new Map(earned.map((r) => [r.id, r]));
  // an older format (kind names) or ids that no longer exist: start again from the earned flowers;
  // plots the user emptied (all null) stay empty
  const filled = saved?.filter((id) => id !== null) ?? [];
  const usable = saved !== null && (filled.length === 0 || filled.some((id) => byId.has(id)));
  if (!usable) return Array.from({ length: PLOT_COUNT }, (_, i) => earned[i] ?? null);
  const used = new Set<string>();
  return Array.from({ length: PLOT_COUNT }, (_, i) => {
    const id = saved?.[i] ?? null;
    const reward = id ? byId.get(id) : undefined;
    if (!reward || used.has(reward.id)) return null;
    used.add(reward.id);
    return reward;
  });
}

/**
 * How the garden feels: `fresh` when studied today, `thirsty` when the last study was yesterday,
 * `wilted` after two or more days without study, `new` when nothing was ever studied.
 * Wilting is only a picture: no word loses its progress.
 */
export type GardenHealth = 'new' | 'fresh' | 'thirsty' | 'wilted';

function dayNumber(time: number): number {
  const d = new Date(time);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
}

/**
 * How the garden looks, from the last watering (reach the day's goal, then water): watered today it is
 * fresh, yesterday it is thirsty, earlier or never it wilts. Studying alone does not water it. Only a
 * picture: no word ever loses its progress. `studied`: there were answers at all (else a new garden).
 */
export function gardenHealth(
  lastWateredDay: number | null,
  studied: boolean,
  now: number,
): GardenHealth {
  if (lastWateredDay === null) return studied ? 'wilted' : 'new';
  const daysAgo = dayNumber(now) - lastWateredDay;
  if (daysAgo <= 0) return 'fresh';
  return daysAgo === 1 ? 'thirsty' : 'wilted';
}

/** The local calendar day as a stable key, for remembering that today's watering was done. */
export function wateringDay(now: number): number {
  return dayNumber(now);
}

export type WateringState = 'done' | 'ready' | 'notYet';

/** The garden can be watered once a day, when today's goal is reached. */
export function wateringState(
  answersToday: number,
  goal: number,
  lastWateredDay: number | null,
  now: number,
): WateringState {
  if (lastWateredDay === wateringDay(now)) return 'done';
  return answersToday >= goal ? 'ready' : 'notYet';
}

/** Decorations of the garden, each earned with an achievement. Ids are translation keys (`decor.<id>`). */
export const DECORATIONS = [
  { id: 'butterflies', achievement: 'streak3' },
  { id: 'birdhouse', achievement: 'streak7' },
  { id: 'pond', achievement: 'reviews500' },
  { id: 'tree', achievement: 'streak30' },
  { id: 'beehive', achievement: 'bloom100' },
  { id: 'rainbow', achievement: 'streak100' },
] as const satisfies readonly { id: string; achievement: AchievementId }[];

export type DecorationId = (typeof DECORATIONS)[number]['id'];

export interface DecorationState {
  id: DecorationId;
  achievement: AchievementId;
  earned: boolean;
}

export function decorations(achievements: readonly AchievementState[]): DecorationState[] {
  const done = new Set(achievements.filter((a) => a.done).map((a) => a.id));
  return DECORATIONS.map((d) => ({ ...d, earned: done.has(d.achievement) }));
}

/**
 * The decorations that stand in the garden: every earned one, except those the user put away. Unknown ids
 * in the saved list (from an older version) are ignored.
 */
export function shownDecorations(
  list: readonly DecorationState[],
  hidden: readonly string[] | null | undefined,
): DecorationId[] {
  const away = new Set(hidden ?? []);
  return list.filter((d) => d.earned && !away.has(d.id)).map((d) => d.id);
}

/** The saved list of put-away decorations after showing or hiding one. */
export function toggleDecoration(
  hidden: readonly string[] | null | undefined,
  id: DecorationId,
  show: boolean,
): string[] {
  const rest = (hidden ?? []).filter((x) => x !== id);
  return show ? rest : [...rest, id];
}
