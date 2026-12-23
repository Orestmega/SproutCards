# Architecture

## Layers

- `src/core/` — pure logic. No React, no browser APIs, no hidden clock or randomness (time and the
  random generator are passed in). Fully unit-tested.
- `src/db/` — Dexie (IndexedDB) schema and the repository. The only place that talks to storage.
- `src/sync/` — the account service (Supabase behind an interface) and the sync loop.
- `src/i18n/` — translation files (`en.ts` defines the keys, `uk.ts` must have all of them) and the `useI18n()` hook.
- `src/ui/` — React components (`components/`), screens (`screens/`), providers and routes.
- `src/dev/` — helpers for development only, not part of the production bundle: demo data (`/?seed`, `/?demo`) and a
  page with every drawing (`gallery.tsx`: `/?gallery` for the flowers and buds, `/?gallery=garden` for the garden at
  every time of day, `&health=wilted` for its other states, `/?gallery=rewards` for the new-flower screens).
- `scripts/` — reproducible data preparation scripts, run with `node scripts/<name>.ts`.

Dependencies point one way: `ui` → `sync` → `db` → `core`. `core` imports nothing from the other layers.

## Data model (`src/core/types.ts`)

| Type | Meaning |
|---|---|
| `Deck` | name, `learningLang` and `translationLang` (BCP 47 codes — no language is hard-coded), optional description and source |
| `Card` | `term` (learning language), `translations[]` (first is primary), `examples[]`, `notes`, `reviewed` |
| `Progress` | schedule of one card **in one direction**: `reps`, `intervalDays`, `dueAt`, `lapses`, `lastReviewedAt`. Id is `cardId:direction` |
| `ReviewLog` | one row per answer (time, card, mode, level, result) for statistics |
| `Settings` | UI language, speech on/off, ignore accents (no daily limit of new cards) |

`Direction` is `forward` (term → translation) or `backward` (translation → term). Forward and backward
progress of the same card are independent. A card with no `Progress` row has never been studied.

`reviewed: false` marks content of unknown quality (machine translations, CSV imports). Cards typed by
the user are `reviewed: true`.

## Answer checking (`answer.ts`)

`normalizeAnswer` makes two strings comparable: Unicode NFC, lower case, typographic quotes/dashes →
plain, edge punctuation and extra spaces removed, optionally accents removed (setting). On Cyrillic
letters `й`, `ї`, `ё` keep their marks; the stress mark is removed.

`checkAnswer` returns `correct`, `almost` or `wrong`. **Rule for `almost`:** the answer is within a small
edit distance of an accepted answer (swapping two neighbouring letters counts as one edit). Allowed
distance depends on the length of the accepted answer: ≤3 letters → 0, 4–7 → 1, ≥8 → 2. `almost` is
**not** fully correct: the right answer is shown, the level does not rise, and it is not a mistake for
scheduling.

## Scheduler (`scheduler.ts`)

`Scheduler.review(previous, 'correct' | 'wrong', now) → ScheduleState` is the only contract. The default
`createFixedIntervalScheduler` uses 1, 3, 7, 14, 30 days (the last repeats); a mistake resets to the first
interval and counts a lapse. Due dates are the **start of a local calendar day**, so a card is available
from the morning of its day. Replace the implementation (SM-2, FSRS) by providing another `Scheduler`;
`ScheduleState.extra` can hold algorithm-specific numbers.

## Learn engine (`learn.ts`)

A pure state machine: `startSession` → repeated `submitAnswer` → `summarize` / `applySessionToProgress`.

- Levels are data (`LearnConfig.levels`): choice(term→translation), typing(term→translation),
  typing(translation→term). The session `Direction` swaps the sides.
- Correct: level + 1, card goes to the back of the queue. Passing = a correct answer on the last level.
- Wrong or "I don't know": level − 1 (not below 0), mistake counted, card returns after 3–5 cards.
- `almost`: level unchanged, no mistake, card returns after 3–5 cards.
- If a choice question cannot get distractors (one-card deck), it is asked as typing.
- Cards sharing a prompt (duplicates such as two cards for "bank") accept each other's answers.
- Choice options never contain another valid answer.
- Scheduling happens once per card when it **passes**, and a passed card is learned (`reps` ≥ 1). With a mistake in
  the session it starts over (a lapse) and then gets that one success, so it comes back tomorrow; without one it
  moves on to the next interval. Cards that did not pass (interrupted session) are not scheduled.
- `selection.ts` picks due and new cards for a session.

## Other study modes (`flip.ts`, `quiz.ts`, `match.ts`, `voice.ts`)

- **Flashcards** (`flip.ts`): **rounds until everything is known.** Each card is shown once per round; at the end
  of a round the cards marked "don't know" become the next round (new order), and so on until none is left
  (state `phase`: `card` / `roundEnd` / `done`; `continueFlip` starts the next round). The progress bar is the share of
  cards whose latest answer is "know". A card is scheduled **once per session**, by the same rule as in Learn: known
  at the end, it is learned (with a "don't know" on the way it comes back tomorrow); not known yet, it counts as
  `wrong`. Every answer of every round goes to the review log. Round end screen: "You know 12 of 20. Still
  learning: 8".
- **Quiz / test** (`quiz.ts`, screens `QuizSetup`, `QuizScreen`, `quizParts.tsx`): a settings screen first (number of
  questions 5 / 10 / 20 / all; kinds of questions on or off, at least one; remembered in `localStorage`). Four
  kinds: **multiple choice** and **typing** (`buildExercise`, as in Learn), **true/false** ("is this a correct
  pair?"; the false pairing takes the answer of another card) and **matching** (up to 5 pairs on one screen;
  tap an item on the left, then its pair; linked pairs show the same number on both tiles). Cards are dealt to
  the enabled kinds in turn; matching takes a block of cards first (at least a pair; texts that clash are asked
  another way). Every card is one graded item (a matching screen with 4 pairs = 4 items). No feedback until the
  end. Points: correct 1, `almost` 0.5, wrong 0; grades at 90 / 70 / 50 %. **Retake the mistakes:** `missedCardIds`
  (every card not fully right) feeds a new quiz of only those words (`QuizConfig.restrictTo`; wrong options still
  come from the whole deck), repeatable until 100 %. A quiz never changes review dates; it only writes the log.
- **Match** (`match.ts`, `MatchScreen`): a timed game on a board of up to 6 pairs (word tile + translation tile,
  clashing texts skipped). Tap two tiles; a wrong pair is a mistake and is marked ✗ for a moment; the clock starts
  at the first tap and stops at the last pair. Result: time, mistakes, best time (per deck and direction, in
  `localStorage`). Only the review log is written (a card with no wrong try = `correct`); the schedule is not
  changed.
- **Stars** (`Card.starred`, `repo.setStarred`, `StarButton`): mark hard words on the deck list or while studying
  flashcards. "Only starred cards" in the study panel adds `?starred=1`; `StudyGate` then filters the loaded
  cards, so Learn, flashcards, test and Match all work on the starred ones only. The field is optional (no
  migration) and part of the export/import format (`starred`, only when true).
- **Session cards** (`selection.ts`): due cards (most overdue first), then new cards in deck order, up to the session
  size chosen before Learn or Flashcards (`SESSION_SIZES`: 5, 10, 20, 30 or 50; 20 at first). There is no daily limit
  of new cards.
- **Practice** (`?all=1`): any card can be practised ahead of schedule; progress is not changed, only the
  review log is written.
- **Speech** (`src/ui/speech.ts` + `core/voice.ts`): Web Speech API. `pickVoice` chooses an exact language
  match, then the same base language, preferring on-device voices. If there is no voice or no support,
  the button shows a message instead of staying silent. Speech buttons are hidden by the setting.

Study screens live in their own layout (`StudyLayout`: progress bar on top, close button, no bottom
navigation). Each screen loads a **snapshot** of the deck once (`StudyGate`), so live updates cannot change
a running session. Learn and Flashcards **save as you go**: after every answer the new answers and the progress so far
are stored (Flashcards hold back the latest answer, which can still be undone; practice is stored at the end or on
leaving). The test and Match store their answers once, at the end; leaving earlier drops them (a test asks first).
Keyboard: choice options 1–4, Enter submits/continues, Space/Enter turns a flashcard, ← / → answer it.

## Deck catalog (`core/catalog.ts`, `ui/catalog.ts`, `scripts/`, `public/catalog/`)

- Ready-made decks are **static files**: `public/catalog/index.json` plus one deck file per deck in the normal
  export format (`decks/<id>.json`) and an author list (`attribution/<id>.tsv`). There are 135: frequent words in
  three parts of 100, eleven topics, and 121 decks of about 20 words by level (A2, B1, B2, C1). They are fetched one
  at a time, only when the user adds them; they are not part of the app bundle or the precache (the service worker
  caches them on first use, stale-while-revalidate).
- `filterCatalog` searches titles and descriptions in both interface languages and filters by level
  (`CatalogEntry.level`; the 14 starter decks have none). `CatalogScreen` shows 24 decks at a time. A level is only a
  label and a filter: every deck is open to everyone.
- `parseCatalogIndex` validates the index and refuses it as a whole if anything is wrong; file paths may
  only be plain relative paths inside the catalog folder (no `..`, scheme or leading slash).
- Adding a deck downloads the file, validates it with the **same** `parseExchange` as a user import, then
  `prepareCatalogBundle` names it in the interface language, stamps the time and sets `Deck.catalogId`
  (so the catalog shows "already added" and cannot add it twice); `importBundles` writes it in one
  transaction. A network, validation or storage failure adds nothing. After adding, the deck lives in
  IndexedDB and needs no network.
- Content comes from `scripts/` (run by hand, deterministic): `fetch-tatoeba.ts` (official addresses only,
  records sizes and sha256), `candidates.ts` (word frequencies computed from the Tatoeba corpus, proper
  names removed), `build-catalog.ts` (cards + one example per card, never the same sentence twice, a light
  content filter). Word translations were written by an AI assistant: `scripts/data/translations.en-uk.json`, and
  `scripts/data/levels/<level>.json` for the level decks, whose words and levels are its estimate too. Every catalog
  card has `reviewed: false`. Sources, licences and attribution rules: `docs/DATA_SOURCES.md`. A test validates every
  generated file.

## PWA, offline and updates (`ui/pwa.tsx`, `vite.config.ts`)

- **Build:** `vite-plugin-pwa` generates the manifest (standalone, icons "any" + "maskable") and a Workbox
  service worker (`generateSW`). `base: './'` makes every path relative, so the site works from any folder or
  sub-path of a static host.
- **Cache strategy.** The app shell (HTML, JS, CSS, font, icons; about 1.8 MiB before compression in the build of
  2026-12-08) is **precached**: after the first visit
  the app opens with no network, and any navigation falls back to the cached `index.html`
  (`navigateFallback`). Old caches are removed on update (`cleanupOutdatedCaches`). Catalog files
  (`/catalog/`) are not precached; they use **stale-while-revalidate** at run time, so a catalog page that
  was opened once is also available offline and refreshes in the background. A deck that was added is
  copied into IndexedDB and never needs the network again.
- **Updates apply by themselves at a quiet moment** (owner's decision 2026-12-04; `registerType: 'prompt'`
  is kept so the app decides when). `AutoUpdate` (rendered by `PwaBanner` on normal screens and by the
  sign-in page, never inside a study session) calls `applyUpdate` as soon as a new worker waits, unless
  something was typed on the current screen: then on the next screen or when the app is hidden. The app
  checks for a new version at start, every 30 minutes and when it comes back to view. User data lives in
  IndexedDB, which an update does not touch; schema changes use Dexie migrations (see Storage).
- `PwaProvider` is the only place that talks to the service worker, the install event
  (`beforeinstallprompt`) and `navigator.storage`. The rest of the UI reads `usePwa()`; tests supply a fake
  state, and `virtual:pwa-register` is replaced by a stub in Vitest.
- **Install:** Chromium offers the install event (shown as a button in Settings); iPhone/iPad Safari has none,
  so Settings shows the "Add to Home Screen" instructions there.
- **Data protection:** the app quietly asks the browser for persistent storage (`navigator.storage.persist()`);
  what was synced comes back after signing in anyway. Closing the tab in the middle of a Learn session or a
  quiz triggers the browser's confirmation (`beforeunload`); an unexpected rendering error shows a screen
  with a reload button instead of a blank page (`ErrorBoundary`).
- **Reminders (limit of the platform):** a web app cannot show notifications while it is closed without a
  push server, and this project has none. Instead, where `navigator.setAppBadge` exists (installed
  app on some platforms), the icon shows the number of due reviews as of the last time the app ran. The
  number is not refreshed in the background.

## Native apps (`capacitor.config.ts`, `android/`, `ios/`, `ui/native.ts`)

Capacitor wraps the same `dist/` build in an Android/iOS WebView (`npm run cap:sync` copies it in; the copy is
git-ignored). App id `app.sproutcards.mobile`. Where a WebView differs from a browser, the code checks
`isNativeApp()`:

- **Files** (`ui/files.ts`): a WebView cannot download blobs, so the text is written to the app cache
  (`@capacitor/filesystem`) and the system share sheet opens (`@capacitor/share`). Closing the sheet is not an
  error; other failures reach the screens' normal "could not create the file" message.
- **Speech** (`ui/speech.ts`): the phone's engine through `@capacitor-community/text-to-speech`, with the same
  results ('no_voice', 'error') as the browser path, so the UI messages stay the same.
- **No service worker, install prompt or storage request** (`ui/pwa.tsx`): the files are inside the app. Settings
  shows a short description instead.
- **Safe areas:** `viewport-fit=cover` + `env(safe-area-inset-top)` padding (CSS), status bar icons forced dark
  (`SystemBars.style: 'LIGHT'`). That was set when the app had only a light theme; with the dark one it is not checked.
- The database is the same Dexie/IndexedDB, but inside the app's own WebView: it is **separate** from the website's.
- Android is built in the cloud (`.github/workflows/android-apk.yml`, Java 21, Gradle) as a debug apk. Debug keys
  change on every run, so a new apk cannot be installed over an old one (back up, uninstall, install, import).
- iOS: project generated, never built (no Mac). Details: `docs/NATIVE_APPS.md`.

## Statistics (`core/stats.ts`, `core/habit.ts`, `ui/screens/StatsScreen.tsx`)

The Progress tab: days in a row and the longest run, all answers, the share of right answers in 7 days (`accuracy`),
the week card, a heatmap of 18 weeks (`heatmapWeeks`), the reviews due in the next 7 days (`reviewForecast`), the
achievements, and "learned X of Y" for every deck. A word is *learned* once it was passed in Learn or Flashcards in
some direction (`bestRepsByCard` ≥ 1): the same rule as for the rank and the flowers. `repo.statsSnapshot()` reads the
raw rows; the charts are plain CSS (no chart library) with a text list for screen readers. `stageCounts`,
`LEARNED_REPS` (3 right in a row) and `dailyCounts` are left from the first version: only tests use them.

## Exchange formats (`exchange.ts`, `csv.ts`)

- JSON, `format: "sproutcards-deck"` (one deck) or `"sproutcards-backup"` (several), `version: 1`.
  A file with a newer version is refused with a clear code. To change the layout, bump
  `EXCHANGE_VERSION` and add an upgrade step in `parseExchange`.
- `parseExchange` validates everything first and returns **all** problems (code + path) or the data.
  Any error refuses the whole file; nothing is written. Unknown progress entries only produce a warning.
- Import always creates **new** decks with new ids (`remapBundleIds`), so existing data is never
  overwritten; the write is one transaction.
- CSV (`term, translations, example, exampleTranslation, notes`, `|` between translations, `,` `;` or tab
  as delimiter, optional header) carries cards only; imported cards are `reviewed: false`.

## Storage (`src/db`)

Dexie database `sproutcards`. Tables: `decks`, `cards`, `progress`, `reviewLogs`, `settings` (one row),
`deletions` (tombstones for sync), `meta` (device values by key, e.g. the sync cursor). Everything that
touches several tables (delete deck, save session, import) runs in one transaction.

**Schema changes without losing data:** never edit an existing `version(n)` block; add `version(n + 1)`
with only the changed stores and an `.upgrade()` function. `repo.test.ts` opens the current database with
a made-up version 3 and checks the data survived; `sync.test.ts` builds a real version-1 database and
checks the upgrade to version 2.

**Version 2 (sync, 2026-12):** decks, cards, progress and review logs carry `updatedAt` (indexed), review
logs a `uid` that is the same on every device; old rows get them from `createdAt` / `lastReviewedAt` /
`at`. The repository stamps `updatedAt` on every write and leaves a tombstone for every deletion
(`deleteDeck` and `deleteCard` cascade to cards, progress and logs).

## Sync between devices (`core/sync.ts`, `repo.syncChanges` / `repo.applySyncRows`, `supabase/`)

Local-first: the device database stays the source of truth and works offline; a signed-in account syncs
it through Supabase (Postgres). A record travels as a row `{ kind, id, data, updatedAt, deleted }`.
- **Push:** `syncChanges(since)` returns everything changed after the last push (records and tombstones),
  read through the `updatedAt` / `deletedAt` indexes. Review logs travel without their local row number.
- **Pull:** `applySyncRows(rows)` checks every row (`isSyncRow` + required fields per kind), asks
  `planPull` what wins and writes the result in one transaction. Rule: the later `updatedAt` wins; a
  deletion is a row and follows the same rule; equal times keep the local record; logs merge by `uid`.
- **Server** (`supabase/migrations/20261203000000_sync.sql`): one table `sync_records`
  (primary key `user_id, kind, id`, JSON `data`, `updated_at`, `deleted`, `seq`). A trigger ignores an
  update that is not newer and gives every accepted write the next `seq`; a device pulls
  `seq > cursor` through the `(user_id, seq)` index. Row level security: owner only, nothing for `anon`,
  no deletes (a deletion is a row). `delete_my_account()` removes the user and cascades to the records.
- **Known limits:** times come from device clocks (a clock far off can make an older change win); two
  devices writing at the same instant may commit `seq` out of order, so the client should re-pull a
  little overlap (merging is idempotent).
- **Client** (`src/sync/`): `account.ts` is the interface the app needs (sign up / in / out, password reset,
  delete account, a `SyncBackend` with `push` / `pull`); `supabaseAccount.ts` implements it with
  `@supabase/supabase-js` (PKCE flow, so email links come back as `?code=` and do not clash with the hash
  router; session in localStorage `sproutcards.auth`); it is a separate chunk, imported only when the
  device has a saved session, was opened from an email link, or the sign-in page is shown.
  `engine.ts` `syncOnce`: push `syncChanges(pushedAt)`, then pull pages of 500 after the cursor; progress
  in the `meta` table (`sync.user`, `sync.pushedAt` = round start − 1 ms, `sync.cursor`, `sync.lastSync`).
  Another account on the device starts from zero and receives this device's records.
- **UI**: `ui/account.tsx` (`AccountProvider`, `useAccount`; outside a provider it reports "no accounts")
  runs a round at start, every 2 minutes while visible, when the network returns and when the app is
  hidden, one round at a time. The account part lives in the profile (`components/AccountSettings.tsx`: status, sync now, new
  password, sign out, delete with confirmation; the new password form first after a reset email);
  `/account` redirects to `/profile`; `/privacy` is readable before sign-in. `AuthGate` (inside the router) shows the sign-in page instead of the routes until someone is
  signed in (`/privacy` excepted); a saved session that cannot be checked for lack of network
  (`offline`) opens the app. OAuth: `providers()` reads `/auth/v1/settings` (only switched-on providers
  get a button; none in the native app), `signInWith` redirects (PKCE). `App` takes `account` (a fake in tests, `null` = none); `.env` holds the public project URL
  and publishable key, the test config empties them. CSP `connect-src` allows the project host only.

## Shared decks (`core/community.ts`, `AccountClient.community()`, `supabase/migrations/…_community.sql`)

- **Server:** `profiles` (public author name), `shared_decks` (one row per author and source deck, cards
  as JSON, `likes_count`, a stored `tsvector` over name, description and card terms), `deck_likes`
  (primary key `deck_id, user_id`). RLS: public read; insert/update/delete by the owner only; likes by
  their user only (read own). Column privileges keep `likes_count`, `owner_id` and times out of client
  writes; an `after insert/delete` trigger (security definer) keeps `likes_count`; a `before insert`
  trigger caps 50 decks per author; `updated_at` moves only when the content changes. Indexes: GIN on
  `search`, `(likes_count desc, id desc)`, `(created_at desc, id desc)`, `(learning_lang,
  translation_lang)`. Checked in the SQL editor with a rolled-back script acting as two users.
- **Client:** `shareable` builds a publication (words only; catalog decks refused), `parseSummary` /
  `parseDeck` validate rows, `searchQuery` turns text into a prefix `tsquery` (letters and digits
  only), `nextCursor` gives the keyset cursor (`popular`: likes, id; `new`: created_at as sent, id);
  the Supabase client turns it into an `or=(…lt…,and(…eq…,id.lt…))` filter. `sharedToBundle` makes an
  own copy (`source: community:<id>`, cards one ms apart to keep their order).
- **UI:** `/community` (sort, debounced search, language, likes with optimistic update, "show more"),
  `/community/:id` (preview, like, add a copy, stop sharing for the author), `ShareDeck` on the deck
  screen. Tests use `src/test/fakeAccounts.ts`, an in-memory service with the same rules.

## Garden, habit and achievements (`garden.ts`, `habit.ts`, `achievements.ts`)

Nothing here is stored: everything is computed from `Progress` and `ReviewLog`, so there was no schema change and
old backups keep working. `growthStage(reps)` maps a card to seed / sprout / leaf / bloom (a word in bloom is drawn as
a green bush); `gardenPlotsOf` says which earned flower stands on each plot of the picture. `habit.ts` gives today's
count, the week, the longest streak, heatmap weeks and the review forecast. `evaluateAchievements` turns facts
(reviews, streak, blooms, decks, modes used) into a list with progress. No XP or points on purpose: the measure of
success is words learned, not time spent.

`gardenLife.ts`: words have no kind of flower (flowers are only rewards; a well-known word is a green bush),
`gardenHealth` (fresh / thirsty / wilted from the last review day; only a picture), `wateringState` (ready once
the daily goal is reached; the watered day is kept in `localStorage` by `ui/garden.ts`), `decorations` (one per
achievement). In `learn.ts` a card passed in a session is learned (`reps` 1; with mistakes it starts over
first, so it comes back tomorrow), and `submitAnswer(..., countAsCorrect)` takes a typed answer as right.
`ui/garden.ts` (`useGarden`) reads everything in one `repo.gardenSnapshot()` (and the account id from the `meta` table)
and works out the earned flowers, the week and the decorations.

### Which flower: a surprise (`gardenLife.ts`, `random.ts`, `luck.ts`)

- Every step of a goal (`STEPS`) is one flower. The goal decides only how rare it is (`GOAL_RARITY`: learned words
  common, days in a row and weekly items rare, words known for long golden, the weekly chest a flower of the week).
  The kind is drawn by luck, and nobody is told it before the flower is earned.
- `flowerRewards(luck)` draws the kinds. For each goal the kinds of its rarity are shuffled and given one by one, then
  shuffled again: every kind comes once before any repeats, and never twice in a row. Days in a row and weekly items
  share the rare kinds, so in the first round one of them takes the other's order from the end.
- The shuffle is seeded with the account id (`sync.user` in `meta`, an empty text without an account), the goal and the
  round. So nothing about the kinds is saved or synced, and every device works out the same flowers. The price:
  `hashText`, `seededRng` and `shuffle` in `random.ts` must never change, or people's flowers would; a test keeps
  their results. The review log is no seed, because deleting a deck deletes its answers.
- Flowers reached before `RANDOM_SINCE` (2026-12-24, midnight UTC) keep the fixed kind they had: `settledFacts` in
  `luck.ts` works out from the answers what had been reached by then.
- The screens cannot leak a surprise, because they never get it: `earnedRewards` holds only earned flowers,
  `nextGoals` gives a goal, its rarity and what is left, and `weekFlowers` gives `null` for an item not finished yet.
- `useNewFlowers(saved)` compares the earned flowers before a session with those after its answers are stored. The
  summary unveils the new ones (`NewFlowers.tsx`: a closed bud opens); the flower of the chest is only announced there,
  the chest itself opens on Home.

### The drawings (`ui/components`)

- `Plant.tsx`: the stages of a word and how a flower is put together from parts that wilt one after another.
  `FlowerHead.tsx`: the heads of the 27 kinds, their glow and the colour of a fallen petal. `plantParts.tsx`: soil, stem
  and leaves, the same for all. `MysteryFlower.tsx`: the closed bud of a flower not earned yet. `svgPath.ts`: `dots()`
  draws many dots as one path, so small details add few elements.
- `GardenScene.tsx`: the layers of the picture. `gardenArt.ts`: its fixed geometry (bushes, grass, wildflowers, far trees),
  made once from a seeded sequence. `gardenBits.tsx`: stones, mushrooms, the watering can and the dug bed of an empty
  garden. `Decoration.tsx`: the earned decorations. The rules of the style are in `docs/DESIGN.md`.
- The collection's icons sway through `.flower.ach--done > .plant`, and those not found yet are faded through
  `.flower--locked > .plant`. The `>` matters: the group inside each icon has the class `plant` too, and without it the
  rules matched twice (every flower moved two times at once, and in the dark theme the faded ones almost vanished).
- In the garden picture only the plant sways (`.plant__sway`), not the soil under it, and only every second clump of
  grass. The picture got more details but not heavier. Measured on 2026-12-23 in headless Chrome (390×844 at 3x, demo
  data, milliseconds of browser work per second, two runs each): the garden page 537 and 488 before, 618 and 398 now;
  Home 313 and 340 before, 229 and 294 now; 60 frames per second everywhere. The runs differ too much to say more.

### Week, streak and other modules

`weekly.ts`: the week (Monday to Monday, local time) with a weekly goal (daily goal × 5 answers) and two
challenges picked from `CHALLENGE_POOL` by the week's number; `finishedChallenges` counts finished items over
all weeks, which is the `challenges` fact of the rewards. `freeze.ts` (`streakState`): days in a row with streak freezes — each weekly goal reached (`weeklyGoalTimes`)
earns one (at most 2); a missed day uses one instead of breaking the run. Home, Profile and Progress show this streak,
and its best run is the streak fact of the rewards. `weekly.ts` `fullWeeks` counts weeks with all three finished:
each one is a "weeks" reward, a flower of the week (rarity `weekly`). Every finished goal or challenge is a
"challenges" reward; `WeekItem.doneAt` says when it was finished, so each flower stays with its item.
`wholeDeck.ts`: the "learn the whole deck" mode
(`deckLearning`, `wholeDeckChunk`; `?whole=1` on the Learn route). The cheat panel was removed (2026-12-02);
`getSettings` drops an old saved `cheats` value. Learned
words for rewards, achievements and the rank are `learnedCount` (best reps ≥ 1), not blooms.

The garden screen no longer shows every word as a plant (the beds, the seed bag and `gardenBeds.ts` were removed on
2026-12-08 at the owner's request); how far a word has grown stays on the deck screen and the deck cards, and the
progress screen only says how many words of a deck are learned.

`profile.ts`: `gardenRank` (rank by learned words), `activeDays`, `memberSince`, `learnedLanguages`, `cleanName`.
The name and the picture are two settings (`profileName`, `avatar`), so they sync with the account like the other
settings and needed no migration.

Other pure helpers: `bulk.ts` (paste a list of words; separators are tried in order, duplicates are reported),
`hint.ts` (letters of a typed answer), `undoFlip` in `flip.ts` (takes back one answer of the current round).

New settings (`theme`, `dailyGoal`, `soundEnabled`, `hapticsEnabled`, `autoSpeak`) need no migration:
`getSettings` merges saved values over the defaults.

## UI (`src/ui`)

- `App` = `AppProviders` (opens the database, loads settings, provides repository and UI language,
  shows a clear screen if storage is blocked) + `HashRouter` + `AppRoutes`. A hash router is used so the
  static site works offline and on any static host without server rewrites.
- Screens read data with `useLiveQuery` (dexie-react-hooks), so lists update by themselves after a write.
- Routes (`routes.tsx`): `/` home, `/decks`, `/decks/new`, `/decks/:id`, `/decks/:id/edit`, `/decks/:id/cards/new`,
  `/decks/:id/cards/bulk`, `/decks/:id/cards/:cardId`, `/catalog`, `/community`, `/community/:id`, `/garden`,
  `/stats`, `/profile` (`/account` leads there), `/settings`, `/backup` (files), `/sources`, `/privacy`. The study
  screens are `/decks/:id/` + `learn`, `flip`, `test` or `match`.
- i18n: all text goes through `t(key)` / `tp(base, count)` (plural rules from `Intl.PluralRules`; Ukrainian
  needs one/few/many/other). Language names come from `Intl.DisplayNames`. Tests check that `uk` has every
  key, all plural forms and the same placeholders as `en`.
- Destructive actions (delete deck/card) use `ConfirmDialog` (native `<dialog>`). Forms show errors next to
  the field and keep what the user typed; a failed save shows a message and changes nothing.
- Design tokens are CSS custom properties in `src/styles/tokens.css`; see `docs/DESIGN.md`. Styles:
  `base.css` (font, reset), `components.css`, `study.css`, `mascot.css`.
- Theme (`ui/theme.ts`): the choice is in the settings; a copy in `localStorage` is applied in `main.tsx` before the
  first paint, because the database opens later. `system` follows the device through `matchMedia`.
- Sounds and vibration (`ui/cues.ts`): notes synthesised with Web Audio, so no audio files; every failure is
  swallowed, an extra must never break a session.
- `SwipeCard` uses pointer events and leaves a mostly vertical move to the page (`touch-action: pan-y`). It is a
  shortcut only: the buttons and arrow keys remain.
- `Mascot` shows the owner's picture (WebP) inside an SVG and moves it as one piece. There are three versions of the
  picture: as it is (closed, smiling eyes: `happy`, `celebrate`), without eyes (open eyes are drawn on it: `normal`,
  `encouraging`) and without a face (eyes and mouth are drawn: `thinking`, `oops`, `sleepy`). Hover and idle
  animations are pure CSS in `mascot.css`.
- The appearing animation of screen elements uses `animation-fill-mode: backwards`: with `both` a finished
  animation keeps holding `transform` and blocks the hover lift of buttons placed directly on the page.
- `CountUp` keeps the real text in the page for screen readers and paints the moving digits from an attribute.
- **Sprout reacts** (`core/cheer.ts`, pure, tested): `reactTo(combo, outcome, skipped)` gives the mood after an
  answer and the "in a row" count (a right answer adds one, "almost" keeps it, a wrong one resets; cheers at 3,
  5, 10, …); `moodForScore` picks the result mood (celebrate from 90 %, happy from 70 %, else encouraging);
  `dayPart` picks the home greeting. `StudyLayout` shows Sprout in the top bar and gives screens
  `chrome.react(mood, say?)`; what Sprout says goes into a `role="status"` region that exists from the start.
  Learn reacts per answer, Flashcards per "know / don't know", Match per pair; a test shows only `thinking`
  until the end, so Sprout never hints whether an answer was right. The animation is pure CSS: a new
  `reaction` number re-mounts the moving SVG group, which replays its keyframes.

## Testing

Vitest + Testing Library; `fake-indexeddb` gives an in-memory IndexedDB (`src/test/setup.ts`). Logic is
tested before UI. Checks: `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`.

### Real-browser checks (`scripts/browser/`)

Unit and UI tests cannot see a service worker, so three scripts drive a headless Chrome (DevTools Protocol, no
extra dependencies; they use a throw-away profile):

- `npm run check:offline`: makes its own build with accounts switched off, installs its service worker, stops the
  server, reloads (the app and the visited catalog page still open), then fakes a new version and checks that it is
  applied by itself, without a button, and that a deck written to IndexedDB is still there.
- `npm run check:a11y` (with `npm run dev` running, accounts switched off): axe-core on 13 screens, with demo data
  (`/?seed`).
- `npm run check:headers` (after `npm run build` with accounts switched off, or it meets only the sign-in page):
  serves `dist/` with exactly the headers from `dist/_headers`
  (including the strict Content-Security-Policy), adds a catalog deck, visits the main screens and fails on any
  console error or CSP violation.
- Lighthouse is run by hand against `npm run preview`.

## Hosting

The site is on GitHub Pages: `.github/workflows/deploy-pages.yml` checks, builds and publishes it after every push to
`main` (and can be started by hand). The build in `dist/` is plain static files with relative paths, so any static host
or sub-path works. Accounts, sync and shared decks need the Supabase project from `.env`; with both variables empty
the build has no accounts and needs no server. `public/_headers` (Cloudflare Pages, Netlify) sets security headers
(Content-Security-Policy locked to the app's own origin and that project, the only other address the app talks to),
long caching for hashed files and `no-cache` for `index.html`, `sw.js` and the manifest (otherwise users could be stuck
on an old version). GitHub Pages cannot set headers; the app works there without them. What to
check by hand on an iPhone: `docs/IPHONE_TEST.md`.
