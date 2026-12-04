import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';
import type { SyncRow } from '../core/sync';
import { AppDatabase } from '../db/db';
import { createRepo } from '../db/repo';
import { AccountError } from '../sync/account';
import type { AccountClient, AccountEvent, AccountUser, OAuthProvider } from '../sync/account';

/** An account service in memory: users must confirm their email; a server keeps rows per user. */
function fakeAccounts(providers: OAuthProvider[] = []) {
  const users = new Map<string, { id: string; password: string; confirmed: boolean }>();
  const rows = new Map<string, SyncRow & { user: string; seq: number }>();
  const resets: string[] = [];
  const oauth: OAuthProvider[] = [];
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
      if (!users.has(email)) {
        users.set(email, { id: `u-${users.size + 1}`, password, confirmed: false });
      }
      return { needsConfirmation: true };
    },
    async signIn(email, password) {
      const user = users.get(email);
      if (!user || user.password !== password) throw new AccountError('invalidCredentials');
      if (!user.confirmed) throw new AccountError('emailNotConfirmed');
      current = { id: user.id, email };
      emit('signedIn');
    },
    providers: async () => providers,
    async signInWith(provider) {
      oauth.push(provider);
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
    oauth,
    /** A confirmed account, as if made earlier. */
    async existing(email = 'me@example.com', password = 'longenough') {
      await client.signUp(email, password);
      const user = users.get(email);
      if (user) user.confirmed = true;
    },
    confirm(email: string) {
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
  localStorage.removeItem('sproutcards.auth');
  db.close();
  await AppDatabase.delete(name);
});

function open(path: string, account?: AccountClient | null) {
  window.location.hash = `#${path}`;
  return render(<App db={db} account={account} />);
}

type User = ReturnType<typeof userEvent.setup>;

async function fill(user: User, email: string, password?: string) {
  const emailField = await screen.findByLabelText('Email');
  await user.clear(emailField);
  await user.type(emailField, email);
  if (password !== undefined) {
    const passwordField = screen.getByLabelText('Password');
    await user.clear(passwordField);
    await user.type(passwordField, password);
  }
}

/** The sign-in page stands in place of the app. */
async function signInPage() {
  return screen.findByRole('heading', { name: 'SproutCards', level: 1 });
}

async function signIn(user: User, email = 'me@example.com', password = 'longenough') {
  await fill(user, email, password);
  await user.click(screen.getByRole('button', { name: 'Sign in' }));
}

describe('the app is for signed-in users', () => {
  it('signed out: the sign-in page instead of the app, at any address', async () => {
    open('/decks', fakeAccounts().client);
    await signInPage();
    expect(screen.queryByRole('navigation', { name: 'Main navigation' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Decks' })).toBeNull();
    expect(screen.getByRole('radio', { name: 'Sign in' })).toBeChecked();
  });

  it('create an account, confirm the email, sign in: the app opens and the decks go to the account', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await createRepo(db).createDeck({ name: 'Fruit', learningLang: 'en', translationLang: 'uk' });
    open('/', accounts.client);
    await signInPage();
    await user.click(screen.getByRole('radio', { name: 'Create account' }));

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
    expect(screen.getByRole('radio', { name: 'Sign in' })).toBeChecked();

    await signIn(user);
    expect(await screen.findByText(/The email is not confirmed yet/)).toBeInTheDocument();

    accounts.confirm('me@example.com');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
    await waitFor(() =>
      expect([...accounts.rows.values()].map((r) => r.data?.name)).toContain('Fruit'),
    );
    // the side panel shows the profile with the sync state
    const nav = screen.getByRole('navigation', { name: 'Main navigation' });
    const profile = within(nav).getByRole('link', { name: /Profile/ });
    expect(profile).toHaveAttribute('href', '#/profile');
    await waitFor(() => expect(profile).toHaveTextContent('Synced'));
  });

  it('a wrong password is explained; a forgotten one is reset by email', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await accounts.existing();
    open('/', accounts.client);
    await signInPage();
    await signIn(user, 'me@example.com', 'wrongpassword');
    expect(await screen.findByText('Wrong email or password.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Forgot your password?' }));
    await fill(user, 'me@example.com');
    await user.click(screen.getByRole('button', { name: 'Send the link' }));
    expect(
      await screen.findByText(/a link to set a new password is on its way/),
    ).toBeInTheDocument();
    expect(accounts.resets).toEqual(['me@example.com']);

    // the link of the email brings the user back, signed in, to set a new password
    accounts.comeBackFromResetEmail('me@example.com');
    const field = await screen.findByLabelText('New password', {}, { timeout: 10000 });
    await user.type(field, 'brandnewpass');
    await user.click(screen.getByRole('button', { name: 'Save the password' }));
    expect(
      (await within(screen.getByRole('main')).findAllByText('me@example.com')).length,
    ).toBeGreaterThan(0);

    // signing out brings the sign-in page back; the new password works
    await user.click(screen.getByRole('button', { name: 'Sign out' }));
    await signInPage();
    await signIn(user, 'me@example.com', 'brandnewpass');
    // the profile holds the account
    window.location.hash = '#/profile';
    expect(
      await screen.findByRole('heading', { name: 'Account' }, { timeout: 10000 }),
    ).toBeInTheDocument();
  });

  it('a deck made on another device arrives at sign-in', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await accounts.existing();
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

    open('/', accounts.client);
    await signInPage();
    await signIn(user);
    await waitFor(async () =>
      expect((await createRepo(db).listDecks()).map((d) => d.name)).toEqual(['Laptop deck']),
    );
  });

  it('deleting the account asks first, removes it from the server and keeps the decks here', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await createRepo(db).createDeck({ name: 'Fruit', learningLang: 'en', translationLang: 'uk' });
    await accounts.existing();
    // the old account address leads to the profile, where the account is
    open('/account', accounts.client);
    await signInPage();
    await signIn(user);
    expect(await screen.findByText(/^Synced: /, {}, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Profile', level: 1 })).toBeInTheDocument();
    expect(accounts.rows.size).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: 'Delete the account' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete the account?' });
    await user.click(within(dialog).getByRole('button', { name: 'Delete the account' }));
    await signInPage();
    expect(accounts.rows.size).toBe(0);
    expect((await createRepo(db).listDecks()).map((d) => d.name)).toEqual(['Fruit']);
  });

  it('Google and GitHub appear only when they are switched on in the account service', async () => {
    const user = userEvent.setup();
    const none = open('/', fakeAccounts().client);
    await signInPage();
    expect(screen.queryByRole('button', { name: 'Continue with Google' })).toBeNull();
    none.unmount();

    const accounts = fakeAccounts(['google', 'github']);
    open('/', accounts.client);
    await signInPage();
    await user.click(await screen.findByRole('button', { name: 'Continue with Google' }));
    expect(screen.getByRole('button', { name: 'Continue with GitHub' })).toBeInTheDocument();
    expect(screen.getByText('or with email')).toBeInTheDocument();
    expect(accounts.oauth).toEqual(['google']);
  });

  it('signed in before and now offline: the app opens with the data of this device', async () => {
    localStorage.setItem('sproutcards.auth', '{"saved":"session"}');
    const accounts = fakeAccounts();
    const offline: AccountClient = {
      ...accounts.client,
      current: () => Promise.reject(new AccountError('network')),
    };
    open('/', offline);
    expect(await screen.findByRole('heading', { name: 'Home' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'SproutCards', level: 1 })).toBeNull();
  });

  it('the privacy page can be read before signing in', async () => {
    open('/privacy', fakeAccounts().client);
    expect(
      await screen.findByRole('heading', { name: 'Privacy' }, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Supabase, in Frankfurt/)).toBeInTheDocument();
    expect(screen.getByText(/No trackers/)).toBeInTheDocument();
  });

  it('signed in: the profile shows the email, the sync and the account actions', async () => {
    const user = userEvent.setup();
    const accounts = fakeAccounts();
    await accounts.existing();
    open('/profile', accounts.client);
    await signInPage();
    await signIn(user);
    const heading = await screen.findByRole('heading', { name: 'Account' }, { timeout: 10000 });
    const section = heading.closest('section') as HTMLElement;
    expect(within(section).getByText('me@example.com')).toBeInTheDocument();
    for (const name of ['Sync now', 'Change the password', 'Sign out', 'Delete the account']) {
      expect(within(section).getByRole('button', { name })).toBeInTheDocument();
    }
    // no separate account row in the settings any more
    window.location.hash = '#/settings';
    await screen.findByRole('heading', { name: 'Settings' });
    expect(screen.queryByRole('link', { name: /Account and sync/ })).toBeNull();
  });

  it('the card of the sign-in page turns over on a tap, and the next tap brings a new word', async () => {
    const user = userEvent.setup();
    open('/', fakeAccounts().client);
    await signInPage();
    await user.click(screen.getByRole('button', { name: 'Turn the card over: apple' }));
    await user.click(screen.getByRole('button', { name: 'Next card (now: яблуко)' }));
    expect(screen.getByRole('button', { name: 'Turn the card over: friend' })).toBeInTheDocument();
  });
});

describe('a build without accounts', () => {
  it('opens straight away; the profile has no account part', async () => {
    open('/profile', null);
    expect(
      await screen.findByRole('heading', { name: 'Profile', level: 1 }, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Account' })).toBeNull();
  });
});
