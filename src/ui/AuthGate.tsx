import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { dayPart } from '../core/cheer';
import { useI18n } from '../i18n';
import { useAccount } from './account';
import { GardenScene } from './components/GardenScene';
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

function SignInPage() {
  const { t } = useI18n();
  const [part] = useState(() => dayPart(new Date().getHours()));
  return (
    <main className="auth" id="main">
      <div className="auth__card">
        <GardenScene part={part} plants={[]} startBed>
          <div className="garden__sprout auth__sprout">
            <Mascot mood={part === 'night' ? 'sleepy' : 'happy'} size={112} />
          </div>
        </GardenScene>
        <div className="auth__body">
          <h1 className="auth__title">SproutCards</h1>
          <p className="auth__lead">{t('auth.lead')}</p>
          <SignInForm />
        </div>
      </div>
      <p className="auth__foot">
        <Link to="/privacy">{t('auth.privacy')}</Link>
        <span aria-hidden="true"> · </span>
        <span>{t('privacy.project')}</span>
      </p>
    </main>
  );
}
