import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useI18n } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { accountErrorCode, looksLikeEmail, MIN_PASSWORD } from '../../sync/account';
import type { OAuthProvider } from '../../sync/account';
import { useAccount } from '../account';
import { Button } from './Button';
import { TextField } from './Fields';
import { Notice } from './Notice';

type Mode = 'signIn' | 'signUp' | 'reset';

/** A message for any failure of the account service. */
export function accountErrorKey(error: unknown): MessageKey {
  return `account.error.${accountErrorCode(error)}` as MessageKey;
}

/** The marks of the sign-in services, drawn as their own sign-in buttons show them. */
function ProviderMark({ provider }: { provider: OAuthProvider }) {
  if (provider === 'google') {
    return (
      <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">
        <path
          fill="#EA4335"
          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
        />
        <path
          fill="#4285F4"
          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
        />
        <path
          fill="#FBBC05"
          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
        />
        <path
          fill="#34A853"
          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true" focusable="false">
      <path
        fill="currentColor"
        d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z"
      />
    </svg>
  );
}

/**
 * Signing in: Google / GitHub (when switched on), or email and password; a tab for a new account and a
 * way to reset a forgotten password. Used by the sign-in page and the account screen.
 */
export function SignInForm({ heading = false }: { heading?: boolean }) {
  const { t } = useI18n();
  const account = useAccount();
  const { start } = account;
  // `?mode=signUp` opens the sign-up tab
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signUp' ? 'signUp' : 'signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  // the account service (and the list of sign-in services) is loaded when the form is shown
  useEffect(() => {
    void start();
  }, [start]);

  const switchTo = (next: Mode) => {
    setMode(next);
    setError(null);
    setDone(null);
  };

  async function run(action: () => Promise<void>) {
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      await action();
    } catch (failure) {
      setError(t(accountErrorKey(failure)));
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(null);
    if (!looksLikeEmail(email)) return setError(t('account.error.invalidEmail'));
    if (mode === 'signUp' && password.length < MIN_PASSWORD) {
      return setError(t('account.error.shortPassword', { min: MIN_PASSWORD }));
    }
    if (mode === 'signIn' && password === '') {
      return setError(t('account.error.invalidCredentials'));
    }
    await run(async () => {
      if (mode === 'signIn') {
        await account.signIn(email, password);
      } else if (mode === 'signUp') {
        const { needsConfirmation } = await account.signUp(email, password);
        if (needsConfirmation) {
          setDone(t('account.confirmSent', { email: email.trim() }));
          setMode('signIn');
          setPassword('');
        }
      } else {
        await account.sendPasswordReset(email);
        setDone(t('account.resetSent', { email: email.trim() }));
      }
    });
  }

  const submitLabel =
    mode === 'signIn'
      ? t('account.signIn')
      : mode === 'signUp'
        ? t('account.signUp')
        : t('account.sendReset');

  return (
    <div className="signin">
      {mode === 'reset' ? (
        <div className="signin__reset-head">
          <h2 className="signin__title">{t('account.resetTitle')}</h2>
          <p className="muted">{t('account.resetText')}</p>
        </div>
      ) : (
        <>
          {/* the sign-in page greets; the account screen has its own title */}
          {heading && (
            <div className="signin__head">
              <h2 className="signin__title">
                {mode === 'signIn' ? t('auth.welcomeBack') : t('auth.newAccount')}
              </h2>
              <p className="muted">
                {mode === 'signIn' ? t('auth.welcomeBackText') : t('auth.newAccountText')}
              </p>
            </div>
          )}
          <div className="seg signin__tabs" role="radiogroup" aria-label={t('auth.tabs')}>
            {(['signIn', 'signUp'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                role="radio"
                aria-checked={mode === tab}
                className="seg__btn"
                onClick={() => switchTo(tab)}
              >
                {tab === 'signIn' ? t('account.signIn') : t('account.signUp')}
              </button>
            ))}
          </div>
        </>
      )}

      {done && <Notice kind="success">{done}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}

      {mode !== 'reset' && account.providers.length > 0 && (
        <>
          <div className="signin__providers">
            {account.providers.map((provider) => (
              <button
                key={provider}
                type="button"
                className="btn btn--secondary btn--block signin__provider"
                disabled={busy}
                onClick={() => void run(() => account.signInWith(provider))}
              >
                <ProviderMark provider={provider} />
                {t(`auth.with.${provider}`)}
              </button>
            ))}
          </div>
          <p className="signin__or">
            <span>{t('auth.or')}</span>
          </p>
        </>
      )}

      <form className="form signin__form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField
          label={t('account.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        {mode !== 'reset' && (
          <TextField
            label={t('account.password')}
            type="password"
            autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
            hint={mode === 'signUp' ? t('account.passwordHint', { min: MIN_PASSWORD }) : undefined}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        )}
        <Button type="submit" block disabled={busy}>
          {submitLabel}
        </Button>
      </form>

      <div className="account__links">
        {mode === 'signIn' && (
          <button type="button" className="link-btn" onClick={() => switchTo('reset')}>
            {t('account.forgot')}
          </button>
        )}
        {mode === 'reset' && (
          <button type="button" className="link-btn" onClick={() => switchTo('signIn')}>
            {t('account.backToSignIn')}
          </button>
        )}
      </div>
    </div>
  );
}
