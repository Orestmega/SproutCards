import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import { useAccount } from './account';
import { AutoUpdate } from './components/AutoUpdate';
import { Icon } from './components/Icons';
import type { IconName } from './components/Icons';
import { Mascot } from './components/Mascot';
import { SignInForm } from './components/SignInForm';

/**
 * The app is for signed-in users (the owner's decision, 2026-12-04): until someone signs in, the
 * sign-in page stands in its place. A session saved on this device opens the app even without
 * network (`offline`). Builds without accounts (tests, a fork without a project) are not gated.
 * The privacy page stays readable before signing in.
 */
export function AuthGate({ children }: { children: ReactNode }) {
  const account = useAccount();
  const { pathname } = useLocation();
  if (!account.available || account.user || account.offline || pathname === '/privacy') {
    return <>{children}</>;
  }
  if (!account.checked) {
    // a saved session is being read: a calm Sprout instead of a flash of the sign-in page
    return (
      <div className="auth auth--waiting" aria-busy="true">
        <Mascot mood="normal" size={96} />
      </div>
    );
  }
  return <SignInPage />;
}

const FEATURES: [IconName, MessageKey][] = [
  ['flip', 'auth.feature.flip'],
  ['learn', 'auth.feature.learn'],
  ['clock', 'auth.feature.review'],
];

/** Example words of an English–Ukrainian deck for the card on the sign-in page. */
const SAMPLE_CARDS: [term: string, translation: string][] = [
  ['apple', 'яблуко'],
  ['friend', 'друг'],
  ['journey', 'подорож'],
  ['water', 'вода'],
  ['book', 'книга'],
  ['sunrise', 'світанок'],
  ['kind', 'добрий'],
  ['garden', 'сад'],
];

/**
 * A card to play with: a tap turns it over to the translation, the next tap brings the next word.
 * The words are examples (like a catalog card); the language names follow the interface.
 */
export function SampleCard() {
  const { t, languageName } = useI18n();
  const [index, setIndex] = useState(0);
  const [turned, setTurned] = useState(false);
  const [term, translation] = SAMPLE_CARDS[index % SAMPLE_CARDS.length] as [string, string];

  function tap() {
    if (turned) {
      // back to the front, already with the next word (the front is hidden while it changes)
      setIndex((i) => i + 1);
      setTurned(false);
    } else {
      setTurned(true);
    }
  }

  return (
    <div className="auth__cards">
      <div className="auth__card-shape auth__card-shape--back" aria-hidden="true" />
      <button
        type="button"
        className={turned ? 'auth__flip auth__flip--turned' : 'auth__flip'}
        onClick={tap}
        aria-label={t(turned ? 'auth.card.next' : 'auth.card.turn', {
          word: turned ? translation : term,
        })}
      >
        <span className="auth__flip-inner">
          <span className="auth__card-shape auth__card-face" lang="en">
            <span className="auth__card-lang">{languageName('en')}</span>
            <span className="auth__card-word">{term}</span>
            <span className="auth__card-hint" aria-hidden="true">
              <Icon name="flip" />
            </span>
          </span>
          <span className="auth__card-shape auth__card-face auth__card-face--back" lang="uk">
            <span className="auth__card-lang">{languageName('uk')}</span>
            <span className="auth__card-word">{translation}</span>
            <span className="auth__card-hint" aria-hidden="true">
              <Icon name="flip" />
            </span>
          </span>
        </span>
      </button>
      <p className="auth__card-tip muted">{t('auth.card.tip')}</p>
    </div>
  );
}

function SignInPage() {
  const { t } = useI18n();
  return (
    <main className="auth" id="main">
      <AutoUpdate />
      <div className="auth__layout">
        <section className="auth__intro" aria-labelledby="auth-brand">
          <h1 className="auth__brand" id="auth-brand">
            <Mascot size={44} />
            SproutCards
          </h1>
          <p className="auth__headline">{t('auth.headline')}</p>
          <p className="auth__lead">{t('auth.lead')}</p>
          <SampleCard />
          <ul className="auth__features">
            {FEATURES.map(([icon, text]) => (
              <li key={text}>
                <span className="auth__feature-icon" aria-hidden="true">
                  <Icon name={icon} />
                </span>
                {t(text)}
              </li>
            ))}
          </ul>
        </section>

        <section className="auth__panel" aria-label={t('auth.tabs')}>
          <SignInForm heading />
          <p className="auth__foot">
            <Link to="/privacy">{t('auth.privacy')}</Link>
            <span aria-hidden="true"> · </span>
            <span>{t('privacy.project')}</span>
          </p>
        </section>
      </div>
    </main>
  );
}
