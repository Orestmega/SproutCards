/**
 * When the flowers became random. Before, every step of a goal gave a fixed kind (the first learned word
 * a daisy, the first chest an edelweiss…) and the app said which. Flowers earned in those days stay
 * what they were; the ones after are drawn by luck (`flowerRewards` in `gardenLife.ts`).
 */
import { streakState } from './freeze';
import type { RewardFacts } from './gardenLife';
import { finishedChallenges, fullWeeks, weeklyGoalTimes } from './weekly';
import type { WeekLog } from './weekly';

/** 24 December 2026, midnight UTC (one moment for every device, whatever its time zone). */
export const RANDOM_SINCE = Date.UTC(2026, 11, 24);

/**
 * What the user had reached before `since`. Worked out from the answers, which are the same on every
 * device of the user. `firstSeen` is, per word, the first time it was studied.
 */
export function settledFacts(
  logs: readonly (WeekLog & { cardId: string })[],
  firstSeen: readonly number[],
  dailyGoal: number,
  since = RANDOM_SINCE,
): RewardFacts {
  const before = logs.filter((log) => log.at < since);
  const seenBefore = firstSeen.filter((time) => time < since);
  return {
    // every word answered right by then; some may have been forgotten since, which does no harm here
    blooms: new Set(before.filter((log) => log.result === 'correct').map((log) => log.cardId)).size,
    bestStreak: streakState(
      before.map((log) => log.at),
      weeklyGoalTimes(before, dailyGoal),
      since,
    ).best,
    goldenWords: 0, // always a golden flower: there is nothing random about it
    challenges: finishedChallenges(before, seenBefore, since, dailyGoal),
    fullWeeks: fullWeeks(before, seenBefore, since, dailyGoal),
  };
}
