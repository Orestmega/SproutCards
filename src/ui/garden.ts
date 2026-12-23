// The garden as the screens use it: the earned flowers, this week and what it brought, the days in a
// row, the earned decorations and the watering of the day.
import { useCallback, useEffect, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { evaluateAchievements } from '../core/achievements';
import type { AchievementState } from '../core/achievements';
import { bestRepsByCard, learnedCount } from '../core/garden';
import {
  decorations,
  earnedRewards,
  flowerOf,
  flowerRewards,
  foundKinds,
  GOLDEN_REPS,
  wateringDay,
  weekFlowers,
} from '../core/gardenLife';
import type { DecorationState, Reward, RewardFacts, VarietyId } from '../core/gardenLife';
import { streakState } from '../core/freeze';
import type { StreakState } from '../core/freeze';
import { todayCount } from '../core/habit';
import { settledFacts } from '../core/luck';
import { finishedChallenges, fullWeeks, weeklyGoalTimes, weekState } from '../core/weekly';
import type { WeekState } from '../core/weekly';
import type { Deck } from '../core/types';
import type { Repo } from '../db/repo';
import { META } from '../sync/engine';
import { useApp, useRepo, useSettings } from './AppProviders';

export interface Garden {
  decks: Deck[];
  /** Words in all decks: with none there is nothing to grow yet. */
  words: number;
  times: number[];
  answersToday: number;
  achievements: AchievementState[];
  decorations: DecorationState[];
  /** What earns flowers; the flowers earned (one per reward); the kinds found among them. */
  facts: RewardFacts;
  earned: Reward[];
  found: VarietyId[];
  /** This week's goal and challenges. */
  week: WeekState;
  /** The flower each item of this week brought (`null`: not finished yet, its flower is a surprise). */
  weekFlowers: (VarietyId | null)[];
  /** The flower in this week's chest, once it is open. */
  chestFlower: VarietyId | null;
  /** Days in a row, with the streak freezes earned by weekly goals. */
  streak: StreakState;
}

/** Works the garden out from the stored answers and progress (nothing about it is saved). */
async function readGarden(repo: Repo, now: number, dailyGoal: number): Promise<Garden> {
  const [{ decks, cards, progress, logs }, owner] = await Promise.all([
    repo.gardenSnapshot(),
    repo.getMeta(META.user),
  ]);
  const times = logs.map((log) => log.at);
  // the first time each word was studied, for "new words this week"
  const firstSeen = new Map<string, number>();
  for (const p of progress) {
    const at = p.firstSeenAt ?? p.lastReviewedAt;
    firstSeen.set(p.cardId, Math.min(firstSeen.get(p.cardId) ?? Infinity, at));
  }
  const firstTimes = [...firstSeen.values()];
  const week = weekState(logs, firstTimes, now, dailyGoal);
  // each weekly goal reached earns a freeze that saves a missed day
  const streak = streakState(times, weeklyGoalTimes(logs, dailyGoal), now);
  // what earns flowers: learned words, the best streak, long-known words, weekly challenges
  const facts: RewardFacts = {
    blooms: learnedCount(progress),
    bestStreak: streak.best,
    goldenWords: [...bestRepsByCard(progress).values()].filter((r) => r >= GOLDEN_REPS).length,
    challenges: finishedChallenges(logs, firstTimes, now, dailyGoal),
    fullWeeks: fullWeeks(logs, firstTimes, now, dailyGoal),
  };
  // which flowers: drawn by luck from the account, the same on all of its devices
  const rewards = flowerRewards({
    seed: typeof owner === 'string' ? owner : '',
    settled: settledFacts(logs, firstTimes, dailyGoal),
  });
  const earned = earnedRewards(rewards, facts);
  const achievements = evaluateAchievements({
    totalReviews: logs.length,
    bestStreak: facts.bestStreak,
    blooms: facts.blooms,
    decks: decks.length,
    modesUsed: new Set(logs.map((log) => log.mode)).size,
  });
  return {
    decks,
    words: cards.length,
    times,
    answersToday: todayCount(times, now),
    achievements,
    decorations: decorations(achievements),
    facts,
    earned,
    found: foundKinds(earned),
    week,
    weekFlowers: weekFlowers(week, facts.challenges, rewards),
    chestFlower: week.items.every((item) => item.done)
      ? (flowerOf(rewards, 'weeks', facts.fullWeeks) ?? null)
      : null,
    streak,
  };
}

export function useGarden(now: number): Garden | undefined {
  const repo = useRepo();
  const { dailyGoal } = useSettings();
  return useLiveQuery(() => readGarden(repo, now, dailyGoal), [repo, now, dailyGoal]);
}

/**
 * The flowers a study session has earned. What was earned before is read when the session starts, and
 * once its answers are stored (`saved`) the rest is new: the summary unveils those flowers.
 */
export function useNewFlowers(saved: boolean): Reward[] {
  const { repo, settings } = useApp();
  const { dailyGoal } = settings;
  const before = useRef<Promise<Set<string> | null>>(Promise.resolve(null));
  const [flowers, setFlowers] = useState<Reward[]>([]);
  useEffect(() => {
    before.current = readGarden(repo, Date.now(), dailyGoal).then(
      (garden) => new Set(garden.earned.map((r) => r.id)),
      () => null, // not known: then nothing is called new
    );
  }, [repo, dailyGoal]);
  useEffect(() => {
    if (!saved) return;
    let cancelled = false;
    void Promise.all([before.current, readGarden(repo, Date.now(), dailyGoal)]).then(
      ([had, garden]) => {
        if (cancelled || !had) return;
        setFlowers(garden.earned.filter((r) => !had.has(r.id)));
      },
      () => undefined, // only the unveiling is lost: the flowers are in the garden anyway
    );
    return () => {
      cancelled = true;
    };
  }, [saved, repo, dailyGoal]);
  return flowers;
}

const WATERED_KEY = 'sproutcards.watered';

function readWatered(): number | null {
  try {
    const value = Number(localStorage.getItem(WATERED_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

/**
 * The day the garden was last watered on this device. It is only a small ritual (the progress itself
 * is in the database), so it lives in localStorage and nothing breaks if storage is unavailable.
 */
export function useWatering(): [number | null, (now: number) => void] {
  const [day, setDay] = useState<number | null>(readWatered);
  const water = useCallback((now: number) => {
    const today = wateringDay(now);
    setDay(today);
    try {
      localStorage.setItem(WATERED_KEY, String(today));
    } catch {
      // the rain still falls; tomorrow the button is back anyway
    }
  }, []);
  return [day, water];
}
