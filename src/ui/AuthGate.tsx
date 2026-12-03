import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { dayPart } from '../core/cheer';
import type { VarietyId } from '../core/gardenLife';
import { useI18n } from '../i18n';
import type { MessageKey } from '../i18n';
import { useAccount } from './account';
import { GardenScene } from './components/GardenScene';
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

/** A garden in bloom for the picture of the sign-in page (decoration only). */
const SHOWN: (VarietyId | null)[] = [
  'tulip',
  'daisy',
  'lavender',
  'poppy',
  'cornflower',
  'bellflower',
  'daisy',
  'peony',
  'violet',
];
const PLANTS = SHOWN.map((variety) => (variety ? { stage: 'bloom' as const, variety } : null));

const FEATURES: [IconName, MessageKey][] = [
  ['cards', 'auth.feature.cards'],
  ['medal', 'auth.feature.garden'],
  ['cloud', 'auth.feature.sync'],
];

function SignInPage() {
  const { t } = useI18n();
  const [part] = useState(() => dayPart(new Date().getHours()));
  return (
    <main className="auth" id="main">
      <div className="auth__layout">
        <section className="auth__intro" aria-labelledby="auth-brand">
          <h1 className="auth__brand" id="auth-brand">
            <Mascot size={44} />
            SproutCards
          </h1>
          <p className="auth__headline">{t('auth.headline')}</p>
          <p className="auth__lead">{t('auth.lead')}</p>
          <GardenScene part={part} plants={PLANTS} decorations={['butterflies', 'tree']}>
            <div className="garden__sprout auth__sprout">
              <Mascot mood={part === 'night' ? 'sleepy' : 'happy'} size={124} />
            </div>
          </GardenScene>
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
