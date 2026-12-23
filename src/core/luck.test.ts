import { RANDOM_SINCE, settledFacts } from './luck';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
/** Wednesday 2026-12-16, noon: a week and a half before the flowers became random. */
const START = new Date(2026, 11, 16, 12).getTime();
const log = (at: number, cardId: string, result = 'correct') => ({
  at,
  cardId,
  result,
  mode: 'learn',
});

describe('settledFacts', () => {
  it('counts only what was reached before the flowers became random', () => {
    const logs = [
      log(START, 'a'),
      log(START + DAY, 'b'),
      log(START + 2 * DAY, 'a'), // the same word again
      log(START + 2 * DAY + HOUR, 'c', 'wrong'),
      log(RANDOM_SINCE, 'd'), // the first moment of the random ones
      log(RANDOM_SINCE + DAY, 'e'),
    ];
    const facts = settledFacts(logs, [START, START + DAY], 20);
    expect(facts).toMatchObject({ blooms: 2, bestStreak: 3, challenges: 0, fullWeeks: 0 });
  });

  it('counts the weekly goals finished by then', () => {
    // a daily goal of 1: five answers make the weekly goal of that week
    const logs = Array.from({ length: 5 }, (_, i) => log(START + i * HOUR, 'a'));
    const later = logs.map((l) => ({ ...l, at: l.at + 21 * DAY }));
    expect(settledFacts([...logs, ...later], [], 1).challenges).toBe(
      settledFacts(logs, [], 1).challenges,
    );
    expect(settledFacts(logs, [], 1).challenges).toBeGreaterThanOrEqual(1);
  });

  it('is nothing for someone who starts later', () => {
    expect(settledFacts([log(RANDOM_SINCE + DAY, 'a')], [RANDOM_SINCE + DAY], 20)).toEqual({
      blooms: 0,
      bestStreak: 0,
      goldenWords: 0,
      challenges: 0,
      fullWeeks: 0,
    });
  });
});
