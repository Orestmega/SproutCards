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

/**
 * Two cards of an English–Ukrainian deck, the front one showing the word (decoration only: the
 * words are an example, like a card of the catalog; the language names follow the interface).
 */
function CardsPicture() {
  const { languageName } = useI18n();
  return (
    <div className="auth__cards" aria-hidden="true">
      <div className="auth__card-shape auth__card-shape--back">
        <span className="auth__card-lang">{languageName('uk')}</span>
        <span className="auth__card-word">яблуко</span>
      </div>
      <div className="auth__card-shape auth__card-shape--front">
        <span className="auth__card-lang">{languageName('en')}</span>
        <span className="auth__card-word">apple</span>
        <span className="auth__card-hint">
          <Icon name="flip" />
        </span>
      </div>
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
          <CardsPicture />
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
