import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import type { SyncRow } from '../core/sync';
import { AppDatabase } from '../db/db';
import { createRepo } from '../db/repo';
import { AccountError } from '../sync/account';
import type { AccountClient, AccountEvent, AccountUser } from '../sync/account';

/** An account service in memory: users must confirm their email; a server keeps rows per user. */
function fakeAccounts() {
  const users = new Map<string, { id: string; password: string; confirmed: boolean }>();
  const rows = new Map<string, SyncRow & { user: string; seq: number }>();
  const resets: string[] = [];
  let seq = 0;
  let current: AccountUser | null = null;
  const listeners = new Set<(event: AccountEvent, user: AccountUser | null) => void>();
  const emit = (event: AccountEvent) => listeners.forEach((l) => l(event, current));

  const client: AccountClient = {
    current: async () => current,
    onChange(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async signUp(email, password) {
      if (!users.has(email))
        users.set(email, { id: `u-${users.size + 1}`, password, confirmed: false });
      return { needsConfirmation: true };
    },
    async signIn(email, password) {
      const user = users.get(email);
      if (!user || user.password !== password) throw new AccountError('invalidCredentials');
      if (!user.confirmed) throw new AccountError('emailNotConfirmed');
      current = { id: user.id, email };
      emit('signedIn');
    },
    async signOut() {
      current = null;
      emit('signedOut');
    },
    async sendPasswordReset(email) {
      resets.push(email);
    },
    async setPassword(password) {
      const user = current && users.get(current.email);
      if (user) user.password = password;
    },
    async deleteAccount() {
      if (!current) return;
      const id = current.id;
      users.delete(current.email);
      for (const [key, row] of rows) if (row.user === id) rows.delete(key);
      current = null;
      emit('signedOut');
    },
    backend(user) {
      return {
        async push(list) {
          for (const row of list) {
            const key = `${user.id}|${row.kind}|${row.id}`;
            const stored = rows.get(key);
            if (stored && row.updatedAt <= stored.updatedAt) continue;
            rows.set(key, { ...row, user: user.id, seq: ++seq });
          }
        },
        async pull(cursor, limit) {
          const mine = [...rows.values()]
            .filter((r) => r.user === user.id && r.seq > cursor)
            .sort((a, b) => a.seq - b.seq)
            .slice(0, limit);
          return {
            rows: mine.map(({ user: _u, seq: _s, ...row }) => row),
            cursor: mine.at(-1)?.seq ?? cursor,
          };
        },
      };
    },
  };
  return {
    client,
    rows,
    resets,
    confirm: (email: string) => {
      const user = users.get(email);
      if (user) user.confirmed = true;
    },
    /** As if the user opened the link of a password reset email. */
    comeBackFromResetEmail(email: string) {
      const user = users.get(email);
      if (!user) return;
      current = { id: user.id, email };
      emit('recovery');
    },
  };
}

let n = 0;
let db: AppDatabase;
let name: string;

beforeEach(async () => {
  name = `account-test-${++n}`;
  db = new AppDatabase(name);
  await createRepo(db).saveSettings({ ...(await createRepo(db).getSettings()), uiLanguage: 'en' });
});

afterEach(async () => {
  db.close();
  await AppDatabase.delete(name);
});

function open(path: string, account?: AccountClient | null) {
  window.location.hash = `#${path}`;
  return render(<App db={db} account={account} />);
}

async function fill(user: ReturnType<typeof userEvent.setup>, email: string, password?: string) {
  const emailField = await screen.findByLabelText('Email');
  await user.clear(emailField);
  await user.type(emailField, email);
  if (password !== undefined) {
    const passwordField = screen.getByLabelText('Password');
    await user.clear(passwordField);
    await user.type(passwordField, password);
  }
}

describe('account', () => {
  it('sign up, confirm the email, sign in: the decks of this device go to the account', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await createRepo(db).createDeck({ name: 'Fruit', learningLang: 'en', translationLang: 'uk' });
    open('/settings', accounts.client);
    await user.click(await screen.findByRole('link', { name: /Account and sync/ }));
    await user.click(await screen.findByRole('button', { name: 'No account yet? Create one' }));

    // checked before anything is sent
    await fill(user, 'not-an-email', 'longenough');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(
      screen.getByText('Please enter an email address like name@example.com.'),
    ).toBeInTheDocument();
    await fill(user, 'me@example.com', 'short');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(screen.getByText('The password needs at least 8 characters.')).toBeInTheDocument();

    await fill(user, 'me@example.com', 'longenough');
    await user.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(/we sent a letter to me@example.com/)).toBeInTheDocument();

    // not confirmed yet
    await fill(user, 'me@example.com', 'longenough');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText(/The email is not confirmed yet/)).toBeInTheDocument();

    accounts.confirm('me@example.com');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await within(screen.getByRole('main')).findByText('me@example.com')).toBeInTheDocument();
    expect(await screen.findByText(/^Synced: /)).toBeInTheDocument();
    expect([...accounts.rows.values()].map((r) => r.data?.name)).toContain('Fruit');
  });

  it('a wrong password is explained; the password can be reset by email', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await accounts.client.signUp('me@example.com', 'longenough');
    accounts.confirm('me@example.com');
    open('/account', accounts.client);
    await fill(user, 'me@example.com', 'wrongpassword');
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Forgot your password?' }));
    await fill(user, 'me@example.com');
    await user.click(screen.getByRole('button', { name: 'Send the link' }));
    expect(
      await screen.findByText(/a link to set a new password is on its way/),
    ).toBeInTheDocument();
    expect(accounts.resets).toEqual(['me@example.com']);

    // the link of the email brings the user back: a new password, then signed in
    accounts.comeBackFromResetEmail('me@example.com');
    const field = await screen.findByLabelText('New password');
    await user.type(field, 'brandnewpass');
    await user.click(screen.getByRole('button', { name: 'Save the password' }));
    expect(await within(screen.getByRole('main')).findByText('me@example.com')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await fill(user, 'me@example.com', 'brandnewpass');
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await within(screen.getByRole('main')).findByText('me@example.com')).toBeInTheDocument();
  });

  it('a deck from another device arrives at sign-in', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await accounts.client.signUp('me@example.com', 'longenough');
    accounts.confirm('me@example.com');
    // the other device already put a deck into the account
    await accounts.client.signIn('me@example.com', 'longenough');
    const me = (await accounts.client.current()) as AccountUser;
    await accounts.client.backend(me).push([
      {
        kind: 'deck',
        id: 'from-laptop',
        data: {
          id: 'from-laptop',
          name: 'Laptop deck',
          learningLang: 'en',
          translationLang: 'uk',
          createdAt: 1,
        },
        updatedAt: 5,
        deleted: false,
      },
    ]);
    await accounts.client.signOut();

    open('/account', accounts.client);
    await fill(user, 'me@example.com', 'longenough');
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    await waitFor(async () =>
      expect((await createRepo(db).listDecks()).map((d) => d.name)).toEqual(['Laptop deck']),
    );
  });

  it('signing out keeps the decks; deleting the account asks first and removes it from the server', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await createRepo(db).createDeck({ name: 'Fruit', learningLang: 'en', translationLang: 'uk' });
    await accounts.client.signUp('me@example.com', 'longenough');
    accounts.confirm('me@example.com');
    open('/account', accounts.client);
    await fill(user, 'me@example.com', 'longenough');
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    await screen.findByText(/^Synced: /);
    expect(accounts.rows.size).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Delete the account' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete the account?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete the account' }));
    expect(await screen.findByText(/The account is deleted/)).toBeInTheDocument();
    expect(accounts.rows.size).toBe(0);
    expect((await createRepo(db).listDecks()).map((d) => d.name)).toEqual(['Fruit']);
  });

  it('without accounts in this version: no account row in the settings, and the screen says so', async () => {
    open('/settings', null);
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.queryByRole('link', { name: /Account and sync/ })).toBeNull();
    window.location.hash = '#/account';
    expect(
      await screen.findByText(
        'Accounts are not available in this version of the app.',
        {},
        { timeout: 10000 },
      ),
    ).toBeInTheDocument();
  });

  it('Home invites to sign in; "Create account" opens the sign-up form; "Not now" is remembered', async () => {
    const user = userEvent.setup();
    localStorage.removeItem('sproutcards.accountPrompt');
    const accounts = fakeAccounts();
    open('/', accounts.client);
    expect(await screen.findByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '#/account',
    );
    const invite = await screen.findByRole('heading', {
      name: 'Keep your progress on every device',
    });
    const card = invite.closest('section') as HTMLElement;
    await user.click(within(card).getByRole('link', { name: 'Create account' }));
    expect(
      await screen.findByRole('heading', { name: 'Create account', level: 2 }, { timeout: 10000 }),
    ).toBeInTheDocument();

    window.location.hash = '#/';
    const again = await screen.findByRole('heading', {
      name: 'Keep your progress on every device',
    });
    await user.click(
      within(again.closest('section') as HTMLElement).getByRole('button', { name: 'Not now' }),
    );
    expect(
      screen.queryByRole('heading', { name: 'Keep your progress on every device' }),
    ).toBeNull();
    expect(localStorage.getItem('sproutcards.accountPrompt')).toBe('later');
    // the small sign-in button stays
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Sign in' }),
    ).toBeInTheDocument();
    localStorage.removeItem('sproutcards.accountPrompt');
  });

  it('signed in: no invitation, and the side panel and the profile show the account', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await accounts.client.signUp('me@example.com', 'longenough');
    accounts.confirm('me@example.com');
    open('/account', accounts.client);
    await fill(user, 'me@example.com', 'longenough');
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    await screen.findByText(/^Synced: /);
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    expect(within(nav).getByRole('link', { name: /me@example.com/ })).toHaveAttribute(
      'href',
      '#/account',
    );

    window.location.hash = '#/';
    await screen.findByRole('heading', { name: 'Home' });
    expect(
      screen.queryByRole('heading', { name: 'Keep your progress on every device' }),
    ).toBeNull();
    window.location.hash = '#/profile';
    expect(
      await screen.findByText('Signed in as me@example.com', {}, { timeout: 10000 }),
    ).toBeInTheDocument();
  });

  it('without accounts Home shows no sign-in at all', async () => {
    open('/', null);
    await screen.findByRole('heading', { name: 'Home' });
    expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull();
    expect(
      screen.queryByRole('heading', { name: 'Keep your progress on every device' }),
    ).toBeNull();
  });

  it('the privacy page says what is stored where', async () => {
    open('/privacy', null);
    expect(
      await screen.findByRole('heading', { name: 'Privacy' }, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Supabase, in Frankfurt/)).toBeInTheDocument();
    expect(screen.getByText(/No trackers/)).toBeInTheDocument();
  });
});
