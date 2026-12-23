import { evaluateAchievements } from './achievements';
import {
  decorations,
  shownDecorations,
  toggleDecoration,
  earnedRewards,
  flowerOf,
  flowerRewards,
  foundKinds,
  gardenHealth,
  gardenPlotsOf,
  nextGoals,
  PLOT_COUNT,
  rarityOf,
  VARIETIES,
  wateringDay,
  wateringState,
  weekFlowers,
} from './gardenLife';
import type { GoalKind, Reward, RewardFacts } from './gardenLife';

const NOW = new Date(2026, 2, 11, 15).getTime();
const day = (offset: number, hour = 10) => new Date(2026, 2, 11 + offset, hour).getTime();

const none: RewardFacts = {
  blooms: 0,
  bestStreak: 0,
  goldenWords: 0,
  challenges: 0,
  fullWeeks: 0,
};
const rewards = flowerRewards({ seed: 'anna', settled: none });
const kinds = (list: readonly Reward[], goal: GoalKind) =>
  list.filter((r) => r.goal.kind === goal).map((r) => r.variety);

/** The flowers of "anna", written down when flowers became random (December 2026). */
const KEPT = {
  blooms: ['marigold', 'iris', 'tulip', 'hyacinth', 'daffodil'],
  streak: ['lily', 'sakura', 'rose', 'lotus', 'sunflower', 'orchid'],
  challenges: ['orchid', 'sunflower', 'lotus', 'rose', 'sakura', 'lily', 'sakura', 'sunflower'],
  weeks: ['magnolia', 'gerbera', 'edelweiss', 'snowdrop', 'magnolia', 'edelweiss'],
};

describe('flowers as rewards', () => {
  it('nothing is earned at the start; the first learned word earns the first flower', () => {
    expect(earnedRewards(rewards, none)).toEqual([]);
    const first = earnedRewards(rewards, { ...none, blooms: 1 });
    expect(first.map((r) => r.id)).toEqual(['blooms-1']);
    expect(rarityOf(first[0]!.variety)).toBe('common');
  });

  it('every step of a goal is one more flower: words give common kinds, days rare ones', () => {
    const earned = earnedRewards(rewards, { ...none, blooms: 20, bestStreak: 7, goldenWords: 1 });
    expect(kinds(earned, 'blooms')).toHaveLength(7); // 1 3 5 8 12 16 20
    expect(kinds(earned, 'blooms').every((id) => rarityOf(id) === 'common')).toBe(true);
    expect(kinds(earned, 'streak')).toHaveLength(2); // 3 7
    expect(kinds(earned, 'streak').every((id) => rarityOf(id) === 'rare')).toBe(true);
    expect(kinds(earned, 'golden')).toEqual(['golden']);
  });

  it('a finished weekly goal or challenge gives a rare flower, a full week one of the week', () => {
    const earned = earnedRewards(rewards, { ...none, challenges: 3, fullWeeks: 1 });
    expect(earned.map((r) => r.id)).toEqual([
      'challenges-1',
      'challenges-2',
      'challenges-3',
      'weeks-1',
    ]);
    expect(kinds(earned, 'challenges').every((id) => rarityOf(id) === 'rare')).toBe(true);
    expect(rarityOf(flowerOf(rewards, 'weeks', 1)!)).toBe('weekly');
    // the flowers do not run out after a year
    expect(flowerOf(rewards, 'challenges', 500)).toBeDefined();
  });

  it('reward ids are unique, and every kind can be earned', () => {
    expect(new Set(rewards.map((r) => r.id)).size).toBe(rewards.length);
    expect(foundKinds(rewards)).toEqual(VARIETIES.map((v) => v.id));
  });

  it('what to aim for tells the goal and how rare the flower is, never its kind', () => {
    const goals = nextGoals({ ...none, blooms: 3 });
    expect(goals).toHaveLength(5);
    expect(goals).toContainEqual({ goal: { kind: 'blooms', at: 5 }, rarity: 'common', left: 2 });
    expect(goals).toContainEqual({ goal: { kind: 'weeks', at: 1 }, rarity: 'weekly', left: 1 });
    expect(JSON.stringify(goals)).not.toMatch(
      new RegExp(
        VARIETIES.map((v) => `"${v.id}"`)
          .slice(0, 22)
          .join('|'),
      ),
    );
    expect(nextGoals({ ...none, blooms: 500 }).map((g) => g.goal.kind)).not.toContain('blooms');
  });
});

describe('flowers are random', () => {
  it('another person gets other flowers; the same person the same ones on every device', () => {
    expect(flowerRewards({ seed: 'anna', settled: none })).toEqual(rewards);
    const orders = ['anna', 'bohdan', 'cleo', 'dmytro', 'emma', 'fedir'].map((seed) =>
      kinds(flowerRewards({ seed, settled: none }), 'blooms').join(),
    );
    expect(new Set(orders).size).toBe(6);
    // the first flower is not always the same one either
    const firsts = Array.from({ length: 40 }, (_, i) =>
      flowerOf(flowerRewards({ seed: `user-${i}`, settled: none }), 'weeks', 1),
    );
    expect(new Set(firsts).size).toBe(4);
  });

  it('keeps what people already have: this order must never change', () => {
    expect(kinds(rewards, 'blooms').slice(0, 5)).toEqual(KEPT.blooms);
    expect(kinds(rewards, 'streak').slice(0, 6)).toEqual(KEPT.streak);
    expect(kinds(rewards, 'challenges').slice(0, 8)).toEqual(KEPT.challenges);
    expect(kinds(rewards, 'weeks').slice(0, 6)).toEqual(KEPT.weeks);
  });

  it('every kind of a goal comes once before any comes again, and never twice in a row', () => {
    for (const seed of ['anna', 'bohdan', 'cleo', '']) {
      const list = flowerRewards({ seed, settled: none });
      for (const goal of ['blooms', 'streak', 'challenges', 'weeks'] as const) {
        const all = kinds(list, goal);
        const size = new Set(all).size;
        for (let i = 0; i + size <= all.length; i += size) {
          expect(new Set(all.slice(i, i + size)).size, `${seed} ${goal} ${i}`).toBe(size);
        }
        all.forEach((id, i) => expect(id).not.toBe(all[i - 1]));
      }
    }
  });

  it('days in a row and weekly challenges start with different rare kinds', () => {
    for (const seed of ['anna', 'bohdan', 'cleo']) {
      const list = flowerRewards({ seed, settled: none });
      const both = [...kinds(list, 'streak').slice(0, 3), ...kinds(list, 'challenges').slice(0, 3)];
      expect(new Set(both).size).toBe(6);
    }
  });

  it('flowers earned before they became random stay what they were', () => {
    const settled = { ...none, blooms: 12, bestStreak: 7, challenges: 2, fullWeeks: 1 };
    const seeds = ['anna', 'bohdan', 'cleo'];
    const lists = seeds.map((seed) => flowerRewards({ seed, settled }));
    for (const list of lists) {
      expect(kinds(list, 'blooms').slice(0, 5)).toEqual([
        'daisy',
        'tulip',
        'bellflower',
        'poppy',
        'lavender',
      ]);
      expect(kinds(list, 'streak').slice(0, 2)).toEqual(['sunflower', 'rose']);
      expect(kinds(list, 'challenges').slice(0, 2)).toEqual(['sakura', 'lotus']);
      expect(flowerOf(list, 'weeks', 1)).toBe('edelweiss');
      // the rest of the round brings the kinds not given yet
      expect(new Set(kinds(list, 'blooms').slice(0, 16)).size).toBe(16);
      expect(new Set(kinds(list, 'weeks').slice(0, 4)).size).toBe(4);
    }
    // and those are random
    expect(new Set(lists.map((list) => kinds(list, 'blooms').slice(5, 16).join())).size).toBe(3);
  });
});

describe('weekFlowers', () => {
  const item = (doneAt: number | null) => ({
    challenge: { kind: 'days' as const, target: 4 },
    goal: false,
    value: 4,
    done: doneAt !== null,
    doneAt,
  });
  const week = (...items: ReturnType<typeof item>[]) => ({ start: 0, end: 7, items });

  it('gives each finished item the flower it brought, in the order they were finished', () => {
    // 4 finished in the weeks before; this week the third item first, then the first one
    expect(weekFlowers(week(item(null), item(null), item(20)), 5, rewards)).toEqual([
      null,
      null,
      flowerOf(rewards, 'challenges', 5),
    ]);
    // the flower of the third item stays when another one is finished later
    expect(weekFlowers(week(item(30), item(null), item(20)), 6, rewards)).toEqual([
      flowerOf(rewards, 'challenges', 6),
      null,
      flowerOf(rewards, 'challenges', 5),
    ]);
  });
});

describe('gardenPlotsOf', () => {
  const earned = earnedRewards(rewards, { ...none, blooms: 5 }); // 3 flowers

  it('until anything is planted, the earned flowers stand in order: no more than earned', () => {
    const plots = gardenPlotsOf(null, earned);
    expect(plots).toHaveLength(PLOT_COUNT);
    expect(plots.filter(Boolean)).toHaveLength(3);
    expect(plots[0]?.id).toBe('blooms-1');
  });

  it('keeps the plots the user chose; one flower grows on one plot only', () => {
    const plots = gardenPlotsOf(['blooms-3', 'blooms-3', null, 'blooms-1', 'blooms-99'], earned);
    expect(plots.slice(0, 5).map((p) => p?.id ?? null)).toEqual([
      'blooms-3',
      null,
      null,
      'blooms-1',
      null,
    ]);
  });

  it('plots the user emptied stay empty', () => {
    expect(gardenPlotsOf(Array(PLOT_COUNT).fill(null), earned).filter(Boolean)).toHaveLength(0);
  });

  it('an old or broken choice falls back to the earned flowers', () => {
    expect(gardenPlotsOf(['daisy', 'tulip'], earned).filter(Boolean)).toHaveLength(3);
  });
});

describe('gardenHealth', () => {
  it('depends on the watering, not on studying: fresh, thirsty, wilted', () => {
    expect(gardenHealth(null, false, NOW)).toBe('new');
    // studied today but not watered yet: it still wilts
    expect(gardenHealth(null, true, NOW)).toBe('wilted');
    expect(gardenHealth(wateringDay(day(0, 1)), true, NOW)).toBe('fresh');
    expect(gardenHealth(wateringDay(day(-1, 23)), true, NOW)).toBe('thirsty');
    expect(gardenHealth(wateringDay(day(-2)), true, NOW)).toBe('wilted');
  });
});

describe('wateringState', () => {
  it('is ready once the goal is reached, and done after watering today', () => {
    expect(wateringState(5, 20, null, NOW)).toBe('notYet');
    expect(wateringState(20, 20, null, NOW)).toBe('ready');
    expect(wateringState(20, 20, wateringDay(day(-1)), NOW)).toBe('ready');
    expect(wateringState(20, 20, wateringDay(NOW), NOW)).toBe('done');
  });

  it('a watering day is the local calendar day', () => {
    expect(wateringDay(day(0, 0))).toBe(wateringDay(day(0, 23)));
    expect(wateringDay(day(1, 0))).toBe(wateringDay(day(0, 0)) + 1);
  });
});

describe('shownDecorations', () => {
  const list = [
    { id: 'pond' as const, achievement: 'streak7' as const, earned: true },
    { id: 'beehive' as const, achievement: 'firstStep' as const, earned: true },
    { id: 'tree' as const, achievement: 'bloom100' as const, earned: false },
  ];

  it('every earned decoration stands in the garden unless it was put away', () => {
    expect(shownDecorations(list, null)).toEqual(['pond', 'beehive']);
    expect(shownDecorations(list, ['beehive', 'fence'])).toEqual(['pond']);
  });

  it('putting away and bringing back changes only that decoration', () => {
    expect(toggleDecoration(null, 'beehive', false)).toEqual(['beehive']);
    expect(toggleDecoration(['beehive', 'pond'], 'beehive', true)).toEqual(['pond']);
    expect(toggleDecoration(['pond'], 'pond', false)).toEqual(['pond']);
  });
});

describe('decorations', () => {
  it('are earned together with their achievements', () => {
    const none = { totalReviews: 0, bestStreak: 0, blooms: 0, decks: 0, modesUsed: 0 };
    expect(decorations(evaluateAchievements(none)).every((d) => !d.earned)).toBe(true);
    const some = decorations(evaluateAchievements({ ...none, bestStreak: 7 }));
    expect(some.filter((d) => d.earned).map((d) => d.id)).toEqual(['butterflies', 'birdhouse']);
  });
});
