# SproutCards

[![CI](https://github.com/Orestmega/SproutCards/actions/workflows/ci.yml/badge.svg)](https://github.com/Orestmega/SproutCards/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

Flashcards for learning any language, as an installable web app (PWA) with a garden that grows as you learn.
It works offline, and an account keeps your decks and progress the same on your phone and computer.

**Try it:** <https://orestmega.github.io/SproutCards/> (you need to create an account with an email).

**Author:** [Orestmega](https://github.com/Orestmega)

The first language pair is English ↔ Ukrainian, but nothing in the code is tied to it: a deck just names two
language codes (`en`, `uk`, `de`, `pt-BR`…). The interface is available in Ukrainian and English.

<p>
  <img src="docs/screenshots/desktop.png" width="780" alt="Home on a big screen: the garden with flowers and decorations, today's goal, the week and the decks">
</p>
<p>
  <img src="docs/screenshots/home.png" width="190" alt="Home screen on a phone">
  <img src="docs/screenshots/learn.png" width="190" alt="Learn mode: choose the translation">
  <img src="docs/screenshots/flashcards.png" width="190" alt="Flashcards mode">
  <img src="docs/screenshots/garden.png" width="190" alt="The garden: a flower for every goal reached">
</p>
<p>
  <img src="docs/screenshots/deck.png" width="190" alt="A deck: how far each word has grown, and the study modes">
  <img src="docs/screenshots/community.png" width="190" alt="Decks shared by the community, with likes and search">
  <img src="docs/screenshots/catalog.png" width="190" alt="Catalog of ready-made decks">
  <img src="docs/screenshots/profile.png" width="190" alt="Profile with the gardener rank and the account">
</p>
<p>
  <img src="docs/screenshots/statistics.png" width="190" alt="Progress: the streak, the main numbers and this week's goals">
  <img src="docs/screenshots/dark.png" width="190" alt="The home screen in the dark theme">
</p>
<p>
  <img src="docs/screenshots/sign-in.png" width="580" alt="Sign-in page with a card that turns over">
</p>

<sub>The screenshots use made-up demo data; take them again with `node scripts/browser/screenshots.mjs`.</sub>

## What it does

**Study**

- **Learn:** multiple choice, then typing, then the reverse direction; mistakes come back a few cards later.
  If your answer was right in another wording, "Count it as right" fixes the grade.
- **Flashcards:** flip, then "I know" / "I don't know" (swipe, buttons or arrow keys); missed cards come back
  in new rounds until all are known.
- **Test** (number of questions and kinds: multiple choice, typing, true/false, matching; retake only the
  words you missed) and **Match**, a timed pairing game.
- Choose how many words a session takes (5 to 50), study the whole deck, or only the starred words.
  Learn and Flashcards save your progress as you go, and an unfinished Learn session can be continued.
- **Spaced repetition:** fixed intervals of 1, 3, 7, 14 and 30 days, behind a small interface so SM-2 or FSRS
  could replace it. Both directions (word → translation and back) have their own progress.
- **Answer checking** ignores case, spaces and (optionally) accents; a small typo gives "Almost" with the
  right answer shown.
- **Speech:** reads words aloud with the device's own voices (Web Speech API).

**The garden**

- Every word grows from a seed to a leaf and a bush as you review it.
- Reaching goals earns flowers (common, rare, golden, flower of the week) that you plant on plots;
  achievements bring decorations (butterflies, a birdhouse, a pond, an apple tree, a beehive, a rainbow).
- The picture follows the time of day. Water the garden after the daily goal; skip days and it wilts
  (no words are ever lost).
- A daily goal, a weekly goal with two challenges and a chest, streaks with freezes, an activity heatmap,
  a forecast, achievements and a word of the day.
- **Sprout**, the mascot, studies with you and dozes off late in the evening. All motion stops when the
  system asks for reduced motion.

**Decks**

- Make your own, paste a whole list of words, import and export (JSON; CSV for cards), full backup file.
  Importing never overwrites anything.
- **Catalog:** 135 ready-made decks, loaded on demand and then kept on the device: three parts of frequent English
  words, eleven topics and 121 small decks by level, A2 to C1, with search and a level filter. The level is an
  estimate by an AI assistant, and the cards are marked as unchecked.
- **Community:** share a deck (the words only, never your progress). Others search by name and words, sort by
  popular or new, filter by language, like decks and add their own copy.

**Accounts and devices**

- Sign up with email and password (with confirmation and password reset); Google and GitHub buttons appear if
  they are switched on in the backend.
- Local first: everything is stored on the device and works offline; signed in, the changes sync between
  devices. A saved session opens the app without a network.
- Delete your account and everything stored with it from the profile. See the "Privacy" page in the app.
- Installable, light and dark themes, a side panel on big screens. New versions apply by themselves, never in
  the middle of a lesson.

## Run it

You need Node.js 24 or newer and npm.

```
npm ci
npm run dev        # development server (open the address it prints)
```

The repository's `.env` points at the public Supabase project (URL and publishable key are public by design).
To run without accounts, set both variables to empty (`VITE_SUPABASE_URL=` in a `.env.local`).

Development-only helpers: `?seed` fills an empty database with a few decks; `?demo` opens a lived-in app with a
pretend account (`?demo=out` shows the sign-in page); `?gallery` shows every flower and closed bud on one page,
`?gallery=garden` the garden at every time of day, `?gallery=rewards` the new-flower screens. None of them is
part of the production build.

| Command | What it does |
|---|---|
| `npm run dev` | development server |
| `npm run build` | type check and production build into `dist/` (plus the service worker) |
| `npm run preview` | serves `dist/` locally |
| `npm run lint` · `npm run typecheck` · `npm run test` | the checks that must pass before every commit |
| `npm run format` | Prettier |
| `npm run cap:sync` | builds the site and copies it into the Android and iOS projects |
| `npm run check:offline` | real Chrome: offline start, self-update and no data loss |
| `npm run check:headers` | real Chrome: the hosting headers (incl. CSP) do not break the built app |
| `npm run check:a11y` | real Chrome: axe-core rules (with a dev server running, accounts switched off) |

## Stack

TypeScript (strict), React 19, Vite 8, `vite-plugin-pwa` (Workbox), IndexedDB through Dexie, React Router (hash
routing, so any static host works), Supabase (Postgres and Auth), Vitest + Testing Library, Capacitor for the
phone apps. No state library, no UI kit, no chart library.

## How it works

```
src/core    pure logic, no React or browser APIs: answer checking, scheduler, Learn engine, quiz, garden,
            sync merge rules, shared decks, statistics (unit-tested)
src/db      Dexie schema and repository (the only code that talks to local storage)
src/sync    account service and sync loop (Supabase is behind an interface; tests use a fake)
src/i18n    translations (uk, en) and plural rules
src/ui      screens, components, study sessions, PWA and account state
supabase    SQL migrations: tables, row level security, triggers, indexes
scripts     catalog building from open data, icon generation, real-browser checks
public      icons and the deck catalog (static JSON files)
```

- **Sync** is offline-first: every record knows when it changed, deletions leave tombstones, and the newer
  change wins on both the client and the server.
- **Security** is in the database: row level security (everyone reads shared decks, only the author writes
  them, your synced records are yours alone), column privileges and triggers for the like counter.
- **Community search** uses a Postgres full-text index; pages are keyset-based (after the last row), not
  `OFFSET`.

Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). [docs/HOW_IT_WORKS.md](docs/HOW_IT_WORKS.md)
and [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) are in Ukrainian.

## What was verified, and what was not

The latest result of each check, with its date:

- 2026-12-23: `npm run lint`, `npm run typecheck`, `npm run test` (1123 tests: logic, storage, sync, screens, whole
  study sessions, every catalog deck) and `npm run build`. GitHub Actions repeats them on every push to `main`.
- 2026-12-23, headless Chrome: the built app starts offline, applies a new version by itself and keeps the decks;
  axe-core found no violations on Home, in the garden and in the window of a plot, in both themes.
- 2026-12-05, headless Chrome: the hosting headers, including a strict Content-Security-Policy, do not break the
  app; axe-core found no violations on 13 screens at 390 and 820 px (with accounts off). On the newer screens it
  found two minor label issues, not fixed yet: the like button in the community and the card on the sign-in page.
- 2026-12-04: the database rules, with a rolled-back SQL script acting as two users.
- 2026-12-03: `npm audit` reports 2 high-severity advisories in `react-router` (server rendering and a deserialiser
  the app does not use); not upgraded yet.

**Not verified** (be sceptical until it is): iPhone and Safari, real Android devices, Firefox, screen readers,
speech with a real Ukrainian voice, Google and GitHub sign-in, publishing and liking decks with a real account
in the hosted app, and months of real use. Lighthouse numbers taken before accounts were added are not repeated.

## Phone apps (Android, iPhone)

The same code is packaged with [Capacitor](https://capacitorjs.com) (`android/`, `ios/`):

- **Android:** run the "Build Android app" GitHub Actions workflow by hand and download the `.apk`. It is a
  debug build for me and my friends, not a store release. Sign-in there is by email only.
- **iPhone:** the project exists but needs a Mac with Xcode and a paid Apple Developer account; it has never
  been built. Use the PWA meanwhile.

Details: [docs/NATIVE_APPS.md](docs/NATIVE_APPS.md) (Ukrainian). Not verified on a real phone.

## Limits

- Sync times come from each device's clock; a very wrong clock can let an older change win.
- The backend runs on Supabase's free plan: it sleeps after a week without use, and the built-in mail sends
  only a few confirmation letters per hour.
- No notifications while the app is closed.
- Clearing the browser's site data removes local decks; what was synced comes back after signing in.

## Content and licences

- **Code:** MIT, see [LICENSE](LICENSE).
- **Example sentences** in the catalog come from [Tatoeba](https://tatoeba.org) (CC BY 2.0 FR). Each deck has a
  file listing the authors of its sentences, and the app has a "Sources and licences" page. The project is
  non-commercial; terms for commercial use have not been confirmed
  ([docs/DATA_SOURCES.md](docs/DATA_SOURCES.md)).
- **Word translations in the catalog were written by an AI assistant and have not been checked by a human.**
  Those cards are marked `reviewed: false` and shown as "Unchecked" in the app. The same assistant chose the words of
  the level decks: A2 to C1 is its estimate, not an official CEFR list.
- No third-party dictionaries, other apps' decks or scraped content are included.

## Hosting

The site is published to GitHub Pages on every push to `main` (`.github/workflows/deploy-pages.yml`); the
database changes in `supabase/migrations/` are applied by hand
([docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md)).

## Author

[Orestmega](https://github.com/Orestmega): idea, development and maintenance. Found a bug or have an idea? Open an
[issue](https://github.com/Orestmega/SproutCards/issues).
