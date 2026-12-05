// Development only: a lived-in app for the README screenshots, opened with `?demo` (signed in) or
// `?demo=out` (the sign-in page). Catalog decks, a few weeks of study, a blooming garden and some shared
// decks, with an in-memory account service instead of the real one. Never part of a production build
// (see main.tsx).
import { parseCatalogIndex, prepareCatalogBundle } from '../core/catalog';
import { parseExchange } from '../core/exchange';
import { wateringDay } from '../core/gardenLife';
import { progressId } from '../core/types';
import type { Progress, ReviewLog } from '../core/types';
import type { AppDatabase } from '../db/db';
import { createRepo } from '../db/repo';
import type { AccountClient } from '../sync/account';
import { fakeAccounts } from '../test/fakeAccounts';

const DAY = 86_400_000;
const DECKS = ['freq-en-uk-1', 'topic-travel-en-uk', 'topic-food-en-uk', 'topic-nature-en-uk'];

const json = async (path: string) => (await fetch(`./catalog/${path}`)).text();

async function seed(db: AppDatabase): Promise<void> {
  const repo = createRepo(db);
  await db.open();
  if ((await repo.listDecks()).length > 0) return;

  const index = parseCatalogIndex(JSON.parse(await json('index.json')));
  const now = Date.now();
  // the first deck of the list is the newest one on screen, so add them last to first
  for (const [i, id] of [...DECKS].reverse().entries()) {
    const entry = index?.decks.find((d) => d.id === id);
    if (!entry) continue;
    const parsed = parseExchange(await json(entry.file));
    if (!parsed.ok || !parsed.value[0]) continue;
    await repo.importBundles([prepareCatalogBundle(parsed.value[0], entry, 'en', now - DAY + i)]);
  }

  const deck = (await repo.listDecks()).find((d) => d.catalogId === DECKS[0]);
  if (!deck) return;
  const cards = await repo.listCards(deck.id);

  // 46 learned words (a few due now), some on the way, the rest still seeds
  const progress: Progress[] = cards.slice(0, 58).map((card, i) => ({
    id: progressId(card.id, 'forward'),
    cardId: card.id,
    deckId: deck.id,
    direction: 'forward',
    reps: i < 12 ? 6 : i < 46 ? 3 : 1,
    intervalDays: i < 12 ? 30 : 7,
    lapses: 0,
    dueAt: i % 5 === 0 ? now - DAY : now + (1 + (i % 6)) * DAY,
    lastReviewedAt: now - DAY,
  }));
  // five weeks of study, every day, so there is a streak, achievements and decorations
  const logs: ReviewLog[] = [];
  for (let daysAgo = 0; daysAgo < 35; daysAgo++) {
    const answers = daysAgo === 0 ? 14 : 14 + ((daysAgo * 7) % 12);
    for (let n = 0; n < answers; n++) {
      const card = cards[(daysAgo + n) % 58];
      if (!card) continue;
      logs.push({
        at: now - daysAgo * DAY - n * 20_000,
        cardId: card.id,
        deckId: deck.id,
        direction: 'forward',
        mode: n % 3 === 0 ? 'flip' : 'learn',
        result: n % 9 === 4 ? 'wrong' : 'correct',
      });
    }
  }
  await repo.saveSession(progress, logs);
  await repo.saveSettings({ ...(await repo.getSettings()), uiLanguage: 'en', profileName: 'Alex' });
  localStorage.setItem('sproutcards.watered', String(wateringDay(now)));
}

const SHARED: [name: string, description: string, words: [string, string][], likes: number][] = [
  [
    'Kitchen and cooking',
    'Everything on the kitchen table',
    [
      ['knife', 'ніж'],
      ['pan', 'сковорода'],
      ['oven', 'духовка'],
    ],
    24,
  ],
  [
    'At the airport',
    'Check-in, gates and luggage',
    [
      ['gate', 'вихід на посадку'],
      ['luggage', 'багаж'],
      ['delay', 'затримка'],
    ],
    17,
  ],
  [
    'Office English',
    'Meetings and deadlines',
    [
      ['meeting', 'нарада'],
      ['deadline', 'крайній термін'],
      ['desk', 'письмовий стіл'],
    ],
    9,
  ],
  [
    'Animals for kids',
    'Short and friendly words',
    [
      ['cat', 'кіт'],
      ['dog', 'пес'],
      ['cow', 'корова'],
    ],
    31,
  ],
];

/** Prepares the demo data and returns the account service the app should use. */
export async function setupDemo(db: AppDatabase, signedIn: boolean): Promise<AccountClient> {
  await seed(db);
  const accounts = fakeAccounts();
  const other = { id: 'demo-other', email: 'other@example.com' };
  for (const [name, description, words, likes] of SHARED) {
    const id = await accounts.client.community(other).publish(
      {
        sourceDeckId: name,
        name,
        description,
        learningLang: 'en',
        translationLang: 'uk',
        cards: words.map(([term, translation]) => ({
          term,
          translations: [translation],
          reviewed: true,
        })),
      },
      'Marta',
    );
    const stored = accounts.shared.get(id);
    if (stored) stored.likes = likes;
  }
  if (signedIn) {
    await accounts.existing('alex@example.com');
    await accounts.client.signIn('alex@example.com', 'longenough');
  }
  return accounts.client;
}
