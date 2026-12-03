import { deckName } from '../../core/catalog';
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link } from 'react-router-dom';
import { dayPart, nextLine } from '../../core/cheer';
import type { MascotMood } from '../../core/cheer';
import { gardenHealth, gardenPlotsOf, shownDecorations } from '../../core/gardenLife';
import { pickOfTheDay } from '../../core/habit';
import { computeStreak } from '../../core/stats';
import { useI18n } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { hasSavedSession } from '../../sync/config';
import { useAccount } from '../account';
import { useRepo, useSettings } from '../AppProviders';
import { ButtonLink } from '../components/Button';
import { DeckCard } from '../components/DeckCard';
import { GardenScene } from '../components/GardenScene';
import { Avatar } from '../components/Avatar';
import { Icon } from '../components/Icons';
import { Logo } from '../components/Layout';
import { Mascot } from '../components/Mascot';
import { SpeakButton } from '../components/SpeakButton';
import { TodayCard } from '../components/TodayCard';
import { WeekCard } from '../components/WeekCard';
import { useGarden, useWatering } from '../garden';
import { listSnapshots } from '../resume';
import { snapshotProgress } from '../../core/resume';

const DAY_MS = 86_400_000;
/** The list on the home screen stays short; the rest is on the Decks tab. */
const HOME_DECKS = 4;

/** "Not now" on the account invitation is remembered on this device. */
const PROMPT_KEY = 'sproutcards.accountPrompt';

function promptDismissed(): boolean {
  try {
    return localStorage.getItem(PROMPT_KEY) === 'later';
  } catch {
    return false;
  }
}

/** What Sprout says when patted, one after another. */
const PAT_LINES = [
  'mascot.line.0',
  'mascot.line.1',
  'mascot.line.2',
  'mascot.line.3',
  'mascot.line.4',
] as const satisfies readonly MessageKey[];

export function HomeScreen() {
  const { t, tp, language, languageName } = useI18n();
  const repo = useRepo();
  const settings = useSettings();
  const summaries = useLiveQuery(() => repo.deckSummaries(Date.now()), [repo]);
  const logTimes = useLiveQuery(async () => {
    const logs = await repo.listLogs(Date.now() - 400 * DAY_MS);
    return logs.map((log) => log.at);
  }, [repo]);
  const due = summaries?.reduce((sum, s) => sum + s.dueCount, 0);
  const [now] = useState(() => Date.now());
  const [pats, setPats] = useState(0);
  const [line, setLine] = useState(-1); // -1: the usual message, not a pat line
  const garden = useGarden(now);
  const [wateredDay] = useWatering();
  const account = useAccount();
  const [promptHidden, setPromptHidden] = useState(promptDismissed);
  // signed out (a saved session is still being read at start: not "signed out" yet)
  const signedOut = account.available && !account.user && !account.loading && !hasSavedSession();

  // a word from a deck that has cards; the same one all day
  const wordDeck = pickOfTheDay(summaries?.filter((s) => s.cardCount > 0) ?? [], now)?.deck;
  const word = useLiveQuery(
    async () => (wordDeck ? pickOfTheDay(await repo.listCards(wordDeck.id), now) : undefined),
    [repo, wordDeck?.id, now],
  );

  // Where the system supports it, the installed app's icon shows the number of due reviews.
  // It is refreshed only while the app runs; a web app cannot wake itself up to update it.
  useEffect(() => {
    if (due === undefined) return;
    const badging = navigator as Navigator & {
      setAppBadge?: (count: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    const update = due > 0 ? badging.setAppBadge?.(due) : badging.clearAppBadge?.();
    update?.catch(() => undefined);
  }, [due]);

  // late in the evening and at night Sprout dozes; a pat wakes it only for a moment, then it sleeps again
  const hour = new Date(now).getHours();
  const drowsy = hour >= 21 || hour < 5;
  useEffect(() => {
    if (line < 0 || !drowsy) return;
    const timer = setTimeout(() => setLine(-1), 6000);
    return () => clearTimeout(timer);
  }, [line, pats, drowsy]);

  if (!summaries || due === undefined || !logTimes) return null;

  const part = dayPart(new Date(now).getHours());
  // the home picture has room for the first 9 plots of the garden; while they are all empty, a dug bed
  // with seedlings stands there instead, and the flowers take its place as soon as one is planted
  const homePlots = garden
    ? gardenPlotsOf(settings.gardenPlots, garden.earned)
        .slice(0, 9)
        .map((reward) => (reward ? { stage: 'bloom' as const, variety: reward.variety } : null))
    : [];
  // unfinished Learn sessions of decks that still exist
  const resumeList = listSnapshots()
    .flatMap((snapshot) => {
      const deck = summaries.find((s) => s.deck.id === snapshot.deckId)?.deck;
      return deck ? [{ snapshot, deck, ...snapshotProgress(snapshot) }] : [];
    })
    .slice(0, 3);
  const latest = resumeList[0];
  // days in a row with the streak freezes (weekly goals) once the garden is read
  const streak = garden ? garden.streak.current : computeStreak(logTimes, now);
  const cards = summaries.reduce((sum, s) => sum + s.cardCount, 0);

  // the deck with the most reviews waiting, else one with words not studied yet
  const dueDeck = [...summaries]
    .sort((a, b) => b.dueCount - a.dueCount)
    .find((s) => s.dueCount > 0);
  const freshDeck = summaries.find((s) => s.growth.seed > 0);

  // asleep whatever is waiting (see drowsy above)
  let mood: MascotMood = 'normal';
  let message = t('home.welcome');
  if (summaries.length > 0 && due > 0) {
    mood = 'encouraging';
    message = tp('home.dueMessage', due);
  } else if (cards > 0) {
    if (part !== 'night') mood = 'happy';
    message = t('home.nothingDue');
  } else if (summaries.length > 0) {
    message = t('home.addCardsMessage');
  }
  if (drowsy) mood = 'sleepy';
  // after a pat Sprout jumps for joy and says one of its lines instead
  const patLine = PAT_LINES[line];
  if (patLine) {
    mood = pats % 3 === 0 ? 'celebrate' : 'happy';
    message = t(patLine);
  }

  return (
    <>
      <div className="home-top">
        <Logo />
        <h1 className="home-top__title">{t('nav.home')}</h1>
        <div className="home-top__right">
          {signedOut && (
            <Link to="/account" className="signin-chip">
              {t('account.signIn')}
            </Link>
          )}
          <Link
            to="/stats"
            className={streak > 0 ? 'streak-chip streak-chip--alive' : 'streak-chip'}
            aria-label={t('home.streakLabel', { count: streak })}
          >
            <Icon name="flame" />
            {streak}
          </Link>
          <Link to="/profile" className="profile-chip" aria-label={t('profile.open')}>
            <Avatar avatar={settings.avatar} size={40} />
          </Link>
        </div>
      </div>

      <div className="home-grid">
        <div className="home-grid__main">
          <GardenScene
            part={part}
            plants={homePlots}
            startBed
            decorations={
              garden ? shownDecorations(garden.decorations, settings.hiddenDecorations) : undefined
            }
            health={garden ? gardenHealth(wateredDay, garden.times.length > 0, now) : undefined}
          >
            {/* the whole picture opens the garden; Sprout and the bubble sit above this link */}
            <Link to="/garden" className="garden__open">
              <span className="visually-hidden">{t('garden.open')}</span>
            </Link>
            <div className="garden__say">
              <p className="garden__greet">{t(`home.greeting.${part}`)}</p>
              <div aria-live="polite">
                {/* a new key replays the appearing animation for each new line */}
                <p className="garden__message" key={line}>
                  {message}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="mascot-btn garden__sprout"
              aria-label={t('mascot.pat')}
              onClick={() => {
                setPats((p) => p + 1);
                setLine((l) => nextLine(l, PAT_LINES.length));
              }}
            >
              <Mascot mood={mood} size={124} reaction={pats} />
            </button>
          </GardenScene>

          {/* the main action first; then one card for the latest unfinished session */}
          {dueDeck ? (
            <ButtonLink to={`/decks/${dueDeck.deck.id}/learn`} block>
              {t('home.review', { name: deckName(dueDeck.deck, language) })}
            </ButtonLink>
          ) : (
            freshDeck && (
              <ButtonLink to={`/decks/${freshDeck.deck.id}/learn`} block>
                {t('home.learnNew', { name: deckName(freshDeck.deck, language) })}
              </ButtonLink>
            )
          )}

          {latest && (
            <Link
              to={`/decks/${latest.deck.id}/learn?dir=${latest.snapshot.direction}&resume=1`}
              className="resume-card"
            >
              <span className="resume-card__icon" aria-hidden="true">
                <Icon name="learn" />
              </span>
              <span className="list-row__main">
                <span className="list-row__title">
                  {t('resume.continueDeck', { name: deckName(latest.deck, language) })}
                </span>
                <span className="muted">
                  {t('resume.progress', {
                    percent: latest.percent,
                    done: latest.done,
                    total: latest.total,
                  })}
                  {resumeList.length > 1 && ` · ${tp('resume.more', resumeList.length - 1)}`}
                </span>
              </span>
              <span className="chevron" aria-hidden="true">
                ›
              </span>
            </Link>
          )}

          {signedOut && !promptHidden && (
            <section className="card account-prompt" aria-labelledby="account-prompt-title">
              <span className="account-prompt__icon" aria-hidden="true">
                <Icon name="cloud" />
              </span>
              <div className="account-prompt__main">
                <h2 className="account-prompt__title" id="account-prompt-title">
                  {t('account.prompt.title')}
                </h2>
                <p className="muted">{t('account.prompt.text')}</p>
                <div className="account-prompt__actions">
                  <ButtonLink to="/account?mode=signUp" small>
                    {t('account.signUp')}
                  </ButtonLink>
                  <ButtonLink to="/account" variant="secondary" small>
                    {t('account.signIn')}
                  </ButtonLink>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setPromptHidden(true);
                      try {
                        localStorage.setItem(PROMPT_KEY, 'later');
                      } catch {
                        // not remembered: it shows again next time, nothing else happens
                      }
                    }}
                  >
                    {t('account.prompt.later')}
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>

        <div className="home-grid__side">
          <TodayCard times={logTimes} now={now} frozenDays={garden?.streak.frozenDays} />
          {garden && (
            <WeekCard
              week={garden.week}
              now={now}
              fullWeeks={garden.facts.fullWeeks}
              freezes={garden.streak.freezes}
            />
          )}

          {word && wordDeck && (
            <section className="card wotd" aria-labelledby="wotd-title">
              <h2 className="wotd__label" id="wotd-title">
                {t('home.wordOfDay')}
              </h2>
              <p className="wotd__word">
                <span lang={wordDeck.learningLang}>{word.term}</span>
                <SpeakButton text={word.term} lang={wordDeck.learningLang} />
              </p>
              <p className="muted" lang={wordDeck.translationLang}>
                {word.translations.join('; ')}
              </p>
              <p className="muted">
                {deckName(wordDeck, language)} · {languageName(wordDeck.learningLang)}
              </p>
            </section>
          )}
        </div>

        <div className="home-grid__decks">
          <section className="section" aria-labelledby="home-decks">
            <div className="section__head">
              <h2 className="section__title" id="home-decks">
                {t('home.decks')}
              </h2>
              {summaries.length > 0 && (
                <Link className="section__link" to="/decks">
                  {t('home.allDecks')}
                </Link>
              )}
            </div>
            {summaries.length === 0 ? (
              <>
                <ButtonLink to="/catalog" block>
                  {t('decks.catalog')}
                </ButtonLink>
                <ButtonLink to="/decks/new" variant="secondary" block>
                  {t('decks.new')}
                </ButtonLink>
              </>
            ) : (
              <ul className="deck-grid">
                {summaries.slice(0, HOME_DECKS).map((s) => (
                  <DeckCard key={s.deck.id} summary={s} />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}
