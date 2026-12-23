/**
 * The week: a weekly goal (answers) and two challenges that change every week, the same for everyone on
 * the same week. All worked out from the review log and the first time each word was studied, so past
 * weeks can be counted too (each finished challenge earns a flower, see `gardenLife.ts`).
 */

export type ChallengeKind = 'answers' | 'days' | 'newWords' | 'correct' | 'modes';

export interface Challenge {
  kind: ChallengeKind;
  target: number;
}

/** The challenges a week can bring. Two are picked for each week. */
export const CHALLENGE_POOL: readonly Challenge[] = [
  { kind: 'days', target: 4 },
  { kind: 'days', target: 5 },
  { kind: 'newWords', target: 10 },
  { kind: 'newWords', target: 20 },
  { kind: 'correct', target: 80 },
  { kind: 'correct', target: 120 },
  { kind: 'modes', target: 3 },
];

export interface WeekLog {
  at: number;
  result: string;
  mode: string;
}

export interface WeekItem {
  challenge: Challenge;
  /** The weekly goal (always first) or a challenge of the week. */
  goal: boolean;
  value: number;
  done: boolean;
  /** The moment it was finished (ms), `null` while it is not. */
  doneAt: number | null;
}

export interface WeekState {
  start: number;
  /** The first moment of the next week. */
  end: number;
  items: WeekItem[];
}

const DAY = 86_400_000;

/** Monday 00:00 (local time) of the week containing `time`. */
export function weekStart(time: number): number {
  const d = new Date(time);
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

function nextWeek(start: number): number {
  return weekStart(start + 8 * DAY);
}

/** A stable number for the week (the same on every device). */
function weekNumber(start: number): number {
  const d = new Date(start);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / (7 * DAY));
}

/** The two challenges of a week: different kinds, picked from the pool by the week's number. */
export function weekChallenges(start: number): Challenge[] {
  const n = weekNumber(start);
  const first = CHALLENGE_POOL[n % CHALLENGE_POOL.length] as Challenge;
  let i = (n * 3 + 1) % CHALLENGE_POOL.length;
  while ((CHALLENGE_POOL[i] as Challenge).kind === first.kind) i = (i + 1) % CHALLENGE_POOL.length;
  return [first, CHALLENGE_POOL[i] as Challenge];
}

/** The first answer of each day, each mode…: when something new appeared, by `key`. */
function firstTimes(logs: readonly WeekLog[], key: (log: WeekLog) => string): number[] {
  const first = new Map<string, number>();
  for (const log of logs) {
    const k = key(log);
    first.set(k, Math.min(first.get(k) ?? Infinity, log.at));
  }
  return [...first.values()];
}

/** The moments that counted for a challenge within the week, in order: one each, so `length` is how far it got. */
function moments(
  kind: ChallengeKind,
  logs: readonly WeekLog[],
  firstSeen: readonly number[],
  start: number,
  end: number,
): number[] {
  const inWeek = logs.filter((l) => l.at >= start && l.at < end);
  const times = (() => {
    switch (kind) {
      case 'answers':
        return inWeek.map((l) => l.at);
      case 'correct':
        return inWeek.filter((l) => l.result === 'correct').map((l) => l.at);
      case 'days':
        return firstTimes(inWeek, (l) => new Date(l.at).toDateString());
      case 'modes':
        return firstTimes(inWeek, (l) => l.mode);
      case 'newWords':
        return firstSeen.filter((t) => t >= start && t < end);
    }
  })();
  return times.sort((a, b) => a - b);
}

/**
 * The week of `time`: the weekly goal (`dailyGoal` × 5 answers) and the two challenges, with how far
 * each got. `firstSeen` is, per word, the first time it was studied.
 */
export function weekState(
  logs: readonly WeekLog[],
  firstSeen: readonly number[],
  time: number,
  dailyGoal: number,
): WeekState {
  const start = weekStart(time);
  const end = nextWeek(start);
  const goal: Challenge = { kind: 'answers', target: dailyGoal * 5 };
  const items = [goal, ...weekChallenges(start)].map((challenge, i): WeekItem => {
    const times = moments(challenge.kind, logs, firstSeen, start, end);
    const doneAt = times[challenge.target - 1] ?? null;
    return { challenge, goal: i === 0, value: times.length, done: doneAt !== null, doneAt };
  });
  return { start, end, items };
}

/** How many weekly goals and challenges were finished, over every week from the first answer to now. */
export function finishedChallenges(
  logs: readonly WeekLog[],
  firstSeen: readonly number[],
  now: number,
  dailyGoal: number,
): number {
  if (logs.length === 0) return 0;
  let first = Infinity;
  for (const l of logs) first = Math.min(first, l.at);
  let total = 0;
  for (let start = weekStart(first); start <= now; start = nextWeek(start)) {
    total += weekState(logs, firstSeen, start, dailyGoal).items.filter((i) => i.done).length;
  }
  return total;
}

/** Weeks in which the weekly goal and both challenges were all finished (each one opens the week's chest). */
export function fullWeeks(
  logs: readonly WeekLog[],
  firstSeen: readonly number[],
  now: number,
  dailyGoal: number,
): number {
  if (logs.length === 0) return 0;
  let first = Infinity;
  for (const l of logs) first = Math.min(first, l.at);
  let total = 0;
  for (let start = weekStart(first); start <= now; start = nextWeek(start)) {
    if (weekState(logs, firstSeen, start, dailyGoal).items.every((i) => i.done)) total++;
  }
  return total;
}

/**
 * The moments the weekly goal was reached, one per week at most: the time of the answer that made it
 * (`dailyGoal` × 5 answers in that week). Each one earns a streak freeze (see `freeze.ts`).
 */
export function weeklyGoalTimes(logs: readonly WeekLog[], dailyGoal: number): number[] {
  const target = dailyGoal * 5;
  const byWeek = new Map<number, number[]>();
  for (const l of logs) {
    const start = weekStart(l.at);
    const list = byWeek.get(start) ?? [];
    list.push(l.at);
    byWeek.set(start, list);
  }
  const times: number[] = [];
  for (const list of byWeek.values()) {
    if (list.length < target) continue;
    list.sort((a, b) => a - b);
    times.push(list[target - 1] as number);
  }
  return times.sort((a, b) => a - b);
}
