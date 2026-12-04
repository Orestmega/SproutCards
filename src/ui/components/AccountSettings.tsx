import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../i18n';
import { MIN_PASSWORD } from '../../sync/account';
import { useAccount } from '../account';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { TextField } from './Fields';
import { Notice } from './Notice';
import { accountErrorKey } from './SignInForm';

const errorKey = accountErrorKey;

/**
 * The account part of the profile: the email and the sync status, "sync now", a new password, sign out
 * and delete the account. After a "reset your password" email it asks for the new password first.
 */
export function AccountSettings() {
  const account = useAccount();
  if (!account.available || !account.user) return null;
  return (
    <>
      {account.recovery && <NewPassword />}
      <SignedIn />
    </>
  );
}

export function SyncStatus() {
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

function SignedIn() {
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
          {t('account.title')}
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

        {changing && <NewPassword onDone={() => setChanging(false)} />}

        <div className="setting-group">
          {!changing && (
            <Button variant="secondary" onClick={() => setChanging(true)}>
              {t('account.changePassword')}
            </Button>
          )}
          <p className="muted">{t('account.signOutNote')}</p>
          <Button variant="secondary" onClick={() => void run(() => account.signOut())}>
            {t('account.signOut')}
          </Button>
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            {t('account.delete')}
          </Button>
          <p className="muted">
            <Link to="/privacy">{t('account.privacy')}</Link>
          </p>
        </div>
      </section>

      {confirmDelete && (
        <ConfirmDialog
          title={t('account.deleteTitle')}
          confirmLabel={t('account.delete')}
          danger
          onConfirm={() => {
            setConfirmDelete(false);
            void run(() => account.deleteAccount());
          }}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>{t('account.deleteText')}</p>
        </ConfirmDialog>
      )}
    </>
  );
}

/** A new password: after a reset email (recovery) or from the profile. */
export function NewPassword({ onDone }: { onDone?: () => void }) {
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
      <form className="form setting-group" onSubmit={(event) => void submit(event)} noValidate>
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
