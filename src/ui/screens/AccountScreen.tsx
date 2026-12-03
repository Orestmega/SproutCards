import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '../../i18n';
import type { MessageKey } from '../../i18n';
import { accountErrorCode, looksLikeEmail, MIN_PASSWORD } from '../../sync/account';
import { useAccount } from '../account';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { TextField } from '../components/Fields';
import { PageHeader } from '../components/Layout';
import { Notice } from '../components/Notice';

type Mode = 'signIn' | 'signUp' | 'reset';

/** A message for any failure of the account service. */
function errorKey(error: unknown): MessageKey {
  return `account.error.${accountErrorCode(error)}` as MessageKey;
}

/**
 * The account: sign in, create an account, reset the password; once signed in, the sync status, sign
 * out, change the password and delete the account. Everything works without an account too.
 */
export function AccountScreen() {
  const { t } = useI18n();
  const account = useAccount();
  const { start } = account;
  const [deleted, setDeleted] = useState(false);

  // the account service is loaded when this screen opens
  useEffect(() => {
    void start();
  }, [start]);

  return (
    <>
      <PageHeader title={t('account.title')} backTo="/settings" />
      {deleted && <Notice kind="success">{t('account.deleted')}</Notice>}
      {!account.available ? (
        <Notice>{t('account.unavailable')}</Notice>
      ) : account.recovery && account.user ? (
        <NewPassword />
      ) : account.user ? (
        <SignedIn onDeleted={() => setDeleted(true)} />
      ) : account.loading ? (
        <p className="muted">{t('account.loading')}</p>
      ) : (
        <SignedOut />
      )}
      <p className="muted">
        <Link to="/privacy">{t('account.privacy')}</Link>
      </p>
    </>
  );
}

function SignedOut() {
  const { t } = useI18n();
  const account = useAccount();
  // `/account?mode=signUp` (from "Create an account") opens the sign-up form
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'signUp' ? 'signUp' : 'signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const switchTo = (next: Mode) => {
    setMode(next);
    setError(null);
    setDone(null);
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setDone(null);
    if (!looksLikeEmail(email)) return setError(t('account.error.invalidEmail'));
    if (mode === 'signUp' && password.length < MIN_PASSWORD) {
      return setError(t('account.error.shortPassword', { min: MIN_PASSWORD }));
    }
    if (mode === 'signIn' && password === '')
      return setError(t('account.error.invalidCredentials'));
    setBusy(true);
    try {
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
    } catch (failure) {
      setError(t(errorKey(failure)));
    } finally {
      setBusy(false);
    }
  }

  const title =
    mode === 'signIn'
      ? t('account.signIn')
      : mode === 'signUp'
        ? t('account.signUp')
        : t('account.resetTitle');

  return (
    <section className="section" aria-labelledby="account-form-title">
      <p>{t('account.intro')}</p>
      <h2 className="section__title" id="account-form-title">
        {title}
      </h2>
      {done && <Notice kind="success">{done}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <form className="form" onSubmit={(event) => void submit(event)} noValidate>
        {mode === 'reset' && <p className="muted">{t('account.resetText')}</p>}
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
          {mode === 'reset' ? t('account.sendReset') : title}
        </Button>
      </form>
      <div className="account__links">
        {mode === 'signIn' && (
          <>
            <button type="button" className="link-btn" onClick={() => switchTo('signUp')}>
              {t('account.noAccount')}
            </button>
            <button type="button" className="link-btn" onClick={() => switchTo('reset')}>
              {t('account.forgot')}
            </button>
          </>
        )}
        {mode !== 'signIn' && (
          <button type="button" className="link-btn" onClick={() => switchTo('signIn')}>
            {mode === 'signUp' ? t('account.haveAccount') : t('account.backToSignIn')}
          </button>
        )}
      </div>
    </section>
  );
}

function SyncStatus() {
  const { t, language } = useI18n();
  const { sync } = useAccount();
  if (sync.state === 'syncing') return <p aria-live="polite">{t('account.sync.syncing')}</p>;
  if (sync.state === 'failed') {
    return (
      <p aria-live="polite">
        {sync.error === 'network' ? t('account.sync.failedNetwork') : t('account.sync.failed')}
      </p>
    );
  }
  if (sync.lastAt === null) return <p aria-live="polite">{t('account.sync.never')}</p>;
  const when = new Intl.DateTimeFormat(language, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(sync.lastAt);
  return <p aria-live="polite">{t('account.sync.done', { when })}</p>;
}

function SignedIn({ onDeleted }: { onDeleted: () => void }) {
  const { t } = useI18n();
  const account = useAccount();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setError(null);
    try {
      await action();
    } catch (failure) {
      setError(t(errorKey(failure)));
    }
  }

  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      <section className="section" aria-labelledby="account-me">
        <h2 className="section__title" id="account-me">
          {t('account.signedInAs')}
        </h2>
        <div className="setting-group">
          <p>
            <strong>{account.user?.email}</strong>
          </p>
          <SyncStatus />
          <Button
            variant="secondary"
            disabled={account.sync.state === 'syncing'}
            onClick={() => void account.syncNow()}
          >
            {t('account.syncNow')}
          </Button>
        </div>
      </section>

      <section className="section" aria-label={t('account.changePassword')}>
        {changing ? (
          <NewPassword onDone={() => setChanging(false)} />
        ) : (
          <Button variant="secondary" onClick={() => setChanging(true)}>
            {t('account.changePassword')}
          </Button>
        )}
      </section>

      <section className="section" aria-label={t('account.signOut')}>
        <div className="setting-group">
          <p className="muted">{t('account.signOutNote')}</p>
          <Button variant="secondary" onClick={() => void run(() => account.signOut())}>
            {t('account.signOut')}
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            {t('account.delete')}
          </Button>
        </div>
      </section>

      {confirmDelete && (
        <ConfirmDialog
          title={t('account.deleteTitle')}
          confirmLabel={t('account.delete')}
          danger
          onConfirm={() => {
            setConfirmDelete(false);
            void run(async () => {
              await account.deleteAccount();
              onDeleted();
            });
          }}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>{t('account.deleteText')}</p>
        </ConfirmDialog>
      )}
    </>
  );
}

/** A new password: after a reset email (recovery) or from the account screen. */
function NewPassword({ onDone }: { onDone?: () => void }) {
  const { t } = useI18n();
  const account = useAccount();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < MIN_PASSWORD) {
      return setError(t('account.error.shortPassword', { min: MIN_PASSWORD }));
    }
    setBusy(true);
    try {
      await account.setPassword(password);
      setSaved(true);
      setPassword('');
      onDone?.();
    } catch (failure) {
      setError(t(errorKey(failure)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="section" aria-labelledby="account-new-password">
      <h2 className="section__title" id="account-new-password">
        {t('account.recoveryTitle')}
      </h2>
      {saved && <Notice kind="success">{t('account.passwordSaved')}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <form className="form" onSubmit={(event) => void submit(event)} noValidate>
        <TextField
          label={t('account.newPassword')}
          type="password"
          autoComplete="new-password"
          hint={t('account.passwordHint', { min: MIN_PASSWORD })}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <Button type="submit" block disabled={busy}>
          {t('account.savePassword')}
        </Button>
      </form>
    </section>
  );
}
