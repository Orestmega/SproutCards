import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import { VARIETIES } from '../core/gardenLife';
import { weekChallenges, weekStart } from '../core/weekly';
import { AppDatabase } from '../db/db';
import { createRepo } from '../db/repo';

// Flowers are a surprise: nobody is told which one a goal gives until it is earned.

let n = 0;
let db: AppDatabase;
let name: string;

beforeEach(() => {
  localStorage.clear();
  // after flowers became random (only the clock is fake, timers run as usual)
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2027, 0, 14, 12) }); // a Thursday
  name = `flowers-test-${++n}`;
  db = new AppDatabase(name);
});

afterEach(async () => {
  vi.useRealTimers();
  db.close();
  await AppDatabase.delete(name);
});

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const NAMES: Record<string, string> = {
  edelweiss: 'Edelweiss',
  gerbera: 'Gerbera',
  magnolia: 'Magnolia',
  snowdrop: 'Snowdrop',
};

function open(path: string) {
  window.location.hash = `#${path}`;
  return render(<App db={db} />);
}

async function makeDeck(words: [string, string][]) {
  const repo = createRepo(db);
  const deck = await repo.createDeck({ name: 'Fruit', learningLang: 'en', translationLang: 'uk' });
  const cards = [];
  for (const [term, translation] of words) {
    cards.push(await repo.addCard(deck.id, { term, translations: [translation] }));
  }
  await repo.saveSettings({ ...(await repo.getSettings()), uiLanguage: 'en', dailyGoal: 10 });
  return { repo, deck, cards };
}

/** This week: the weekly goal is reached (50 answers), and with `full` both challenges too. */
async function studyThisWeek(full: boolean) {
  const words = Array.from({ length: 20 }, (_, i): [string, string] => [`word${i}`, `слово${i}`]);
  const { repo, deck, cards } = await makeDeck(words);
  const monday = weekStart(Date.now());
  const modes = ['learn', 'flip', 'test', 'match'] as const;
  const logs = Array.from({ length: full ? 160 : 50 }, (_, i) => {
    const at = full ? monday + (i % 4) * DAY + 8 * HOUR + i * 1000 : Date.now() - i * 1000;
    return {
      at: Math.min(at, Date.now()),
      cardId: cards[i % cards.length]!.id,
      deckId: deck.id,
      direction: 'forward' as const,
      mode: full ? modes[i % 4]! : ('learn' as const),
      result: 'correct' as const,
    };
  });
  const progress = full
    ? cards.map((card) => ({
        id: `${card.id}:forward`,
        cardId: card.id,
        deckId: deck.id,
        direction: 'forward' as const,
        reps: 1,
        intervalDays: 1,
        dueAt: Date.now() + DAY,
        lapses: 0,
        lastReviewedAt: monday + 8 * HOUR,
      }))
    : [];
  await repo.saveSession(progress, logs);
}

const weekCard = async () =>
  (await screen.findByRole('heading', { name: 'This week' })).closest('section') as HTMLElement;

describe('flowers are a surprise', () => {
  it('a finished weekly item shows the flower it brought; the chest still keeps its secret', async () => {
    await studyThisWeek(false);
    open('/');
    const card = await weekCard();
    const done = card.querySelectorAll('.weekly__item--done');
    expect(done.length).toBeGreaterThanOrEqual(1);
    for (const item of done) {
      const id = item.querySelector('[data-variety]')?.getAttribute('data-variety');
      expect(VARIETIES.find((v) => v.id === id)?.rarity).toBe('rare');
      expect(item).toHaveTextContent('It brought a flower to your garden');
    }
    // not finished yet: nothing about which flower comes next
    for (const item of card.querySelectorAll('.weekly__item:not(.weekly__item--done)')) {
      expect(item.querySelector('[data-variety]')).toBeNull();
      expect(item).toHaveTextContent('+ a rare flower');
    }
    const chest = card.querySelector('.chest') as HTMLElement;
    expect(chest).toHaveTextContent('Which flower is inside is a surprise.');
    expect(chest.querySelector('[data-variety]')).toBeNull();
    expect(chest.querySelector('.chest__fl')).toBeNull(); // nor drawn inside the chest
    for (const flower of Object.values(NAMES)) expect(chest).not.toHaveTextContent(flower);
  });

  it('with all three finished the chest is open and shows its flower', async () => {
    await studyThisWeek(true);
    // the challenges of this week are all reachable with these answers
    expect(weekChallenges(weekStart(Date.now()))).toHaveLength(2);
    open('/');
    const card = await weekCard();
    const chest = card.querySelector('.chest') as HTMLElement;
    await waitFor(() => expect(chest).toHaveClass('chest--open'));
    const id = chest.querySelector('svg[data-variety]')?.getAttribute('data-variety') as string;
    expect(Object.keys(NAMES)).toContain(id);
    expect(chest).toHaveTextContent(`Flower of the week: ${NAMES[id]}.`);
    expect(chest.querySelector('.mystery')).toBeNull();
  });

  it('a session that earns a flower unveils it at the end, and it grows in the garden', async () => {
    const user = userEvent.setup();
    const { deck } = await makeDeck([['apple', 'яблуко']]);
    open(`/decks/${deck.id}/flip`);
    await user.click(await screen.findByRole('button', { name: /Show answer/ }));
    await user.click(await screen.findByRole('button', { name: /I know it/ }));
    const title = await screen.findByRole('heading', { name: 'A new flower in your garden!' });
    const box = title.closest('section') as HTMLElement;
    expect(box).toHaveTextContent('for 1 learned word');
    const id = box.querySelector('svg[data-variety]')?.getAttribute('data-variety');
    expect(VARIETIES.find((v) => v.id === id)?.rarity).toBe('common');
    const flower = box.querySelector('.new-flower__name')?.textContent as string;

    act(() => {
      window.location.hash = '#/garden';
    });
    expect(await screen.findByRole('button', { name: `Plot 1: ${flower}` })).toBeInTheDocument();
  });

  it('a session without a new flower says nothing about flowers', async () => {
    const user = userEvent.setup();
    const { repo, deck, cards } = await makeDeck([
      ['apple', 'яблуко'],
      ['pear', 'груша'],
    ]);
    // one word is learned already (its flower is earned); the next flower needs three
    await repo.saveSession(
      [
        {
          id: `${cards[0]!.id}:forward`,
          cardId: cards[0]!.id,
          deckId: deck.id,
          direction: 'forward',
          reps: 1,
          intervalDays: 1,
          dueAt: Date.now() + DAY,
          lapses: 0,
          lastReviewedAt: Date.now(),
        },
      ],
      [],
    );
    open(`/decks/${deck.id}/flip`);
    await user.click(await screen.findByRole('button', { name: /Show answer/ }));
    await user.click(await screen.findByRole('button', { name: /I know it/ }));
    await screen.findByRole('group', { name: 'Session summary' });
    await waitFor(async () => expect(await db.progress.count()).toBe(2)); // saved
    await act(() => new Promise((resolve) => setTimeout(resolve, 200)));
    expect(screen.queryByText('A new flower in your garden!')).toBeNull();
  });
});
