/**
 * The account of the app (optional): who is signed in, and the sync loop that keeps this device and
 * the account's other devices in step. Without an account (or without a configured service) the app
 * works exactly as before; nothing here blocks it.
 *
 * The account service is loaded only when needed: at start if this device has a saved session or was
 * opened from an email link, otherwise when the account screen asks for it.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import type {
  AccountClient,
  AccountErrorCode,
  AccountUser,
  CommunityService,
  OAuthProvider,
} from '../sync/account';
import { accountErrorCode } from '../sync/account';
import {
  accountsConfigured,
  hasSavedSession,
  loadSupabaseAccount,
  openedFromEmailLink,
} from '../sync/config';
import { META, syncOnce } from '../sync/engine';
import { useRepo } from './AppProviders';
import { isNativeApp } from './native';

/** How often a signed-in, visible app syncs on its own. */
const SYNC_EVERY_MS = 2 * 60_000;

export type SyncState = 'idle' | 'syncing' | 'failed';

export interface AccountValue {
  /** Whether accounts exist in this build at all. */
  available: boolean;
  /** The service is being loaded or the saved session read. */
  loading: boolean;
  /** Whether it is known by now if someone is signed in (false while a saved session is read). */
  checked: boolean;
  user: AccountUser | null;
  /**
   * A session is saved on this device but could not be checked (no network): the app opens anyway,
   * with the device's own data, and syncs once it can.
   */
  offline: boolean;
  /** Sign-in services switched on in the account service (not in the phone app, see below). */
  providers: OAuthProvider[];
  /** Came back from a "reset your password" email: the screen asks for a new password. */
  recovery: boolean;
  sync: { state: SyncState; lastAt: number | null; error: AccountErrorCode | null };
  /** Shared decks of the community (signed in only). */
  community: CommunityService | null;
  /** Loads the service (the account screen calls it); `null` when accounts are not available. */
  start(): Promise<AccountClient | null>;
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signInWith(provider: OAuthProvider): Promise<void>;
  signOut(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;
  setPassword(password: string): Promise<void>;
  deleteAccount(): Promise<void>;
  syncNow(): Promise<void>;
  endRecovery(): void;
}

const AccountContext = createContext<AccountValue | null>(null);

const unavailable = () => Promise.reject(new Error('Accounts are not available'));

/** Outside an AccountProvider (a screen rendered on its own): as if the build had no accounts. */
const NO_ACCOUNTS: AccountValue = {
  available: false,
  loading: false,
  checked: true,
  user: null,
  offline: false,
  providers: [],
  recovery: false,
  sync: { state: 'idle', lastAt: null, error: null },
  community: null,
  start: () => Promise.resolve(null),
  signUp: unavailable,
  signIn: unavailable,
  signInWith: unavailable,
  signOut: unavailable,
  sendPasswordReset: unavailable,
  setPassword: unavailable,
  deleteAccount: unavailable,
  syncNow: () => Promise.resolve(),
  endRecovery: () => undefined,
};

export function useAccount(): AccountValue {
  return useContext(AccountContext) ?? NO_ACCOUNTS;
}

/**
 * @param client a ready client (tests); `null` turns accounts off; left out, the configured service
 *   (Supabase from `.env`) is used.
 */
export function AccountProvider({
  client: given,
  children,
}: {
  client?: AccountClient | null;
  children: ReactNode;
}) {
  const repo = useRepo();
  const available = given !== null && (given !== undefined || accountsConfigured);
  const [client, setClient] = useState<AccountClient | null>(null);
  const [loading, setLoading] = useState(false);
  // something to check at start: a saved session or an email link (otherwise nobody is signed in)
  const [needsCheck] = useState(
    () => available && (given !== undefined || hasSavedSession() || openedFromEmailLink()),
  );
  const [checked, setChecked] = useState(!needsCheck);
  const [offline, setOffline] = useState(false);
  const [providers, setProviders] = useState<OAuthProvider[]>([]);
  const [user, setUser] = useState<AccountUser | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [sync, setSync] = useState<AccountValue['sync']>({
    state: 'idle',
    lastAt: null,
    error: null,
  });
  const loadingClient = useRef<Promise<AccountClient | null> | null>(null);

  const start = useCallback((): Promise<AccountClient | null> => {
    if (!available) return Promise.resolve(null);
    loadingClient.current ??= (async () => {
      setLoading(true);
      try {
        const ready = given ?? (await loadSupabaseAccount());
        ready.onChange((event, changed) => {
          if (event === 'signedOut') setUser(null);
          else setUser(changed);
          if (event === 'recovery') {
            setRecovery(true);
            window.location.hash = '#/profile';
          }
        });
        setUser(await ready.current());
        setOffline(false);
        // sign-in with Google or GitHub goes through a web page: only on the website, not in the
        // phone app (its pages would open in the phone's browser, not come back to the app)
        if (!isNativeApp()) {
          ready.providers().then(setProviders, () => undefined); // none shown when unknown
        }
        // the code of an email link has been used: take it out of the address
        if (openedFromEmailLink()) {
          history.replaceState(null, '', `${location.pathname}${location.hash}`);
        }
        setClient(ready);
        return ready;
      } catch (error) {
        loadingClient.current = null; // try again next time (offline at start, for example)
        // signed in before, but the network is down: let the user in with this device's data
        if (hasSavedSession() && accountErrorCode(error) === 'network') setOffline(true);
        if (hasSavedSession() && !navigator.onLine) setOffline(true);
        return null;
      } finally {
        setLoading(false);
        setChecked(true);
      }
    })();
    return loadingClient.current;
  }, [available, given]);

  // at start only when there is something to pick up: a saved session or an email link
  useEffect(() => {
    if (needsCheck) void start();
  }, [needsCheck, start]);

  // back online with a saved session that could not be checked: check it now
  useEffect(() => {
    if (!offline) return;
    const retry = () => void start();
    window.addEventListener('online', retry);
    return () => window.removeEventListener('online', retry);
  }, [offline, start]);

  // when the last sync was (shown in the profile); nothing to show if the database cannot say
  useEffect(() => {
    repo.getMeta(META.lastSync).then(
      (at) => {
        if (typeof at === 'number') setSync((s) => ({ ...s, lastAt: s.lastAt ?? at }));
      },
      () => undefined,
    );
  }, [repo]);

  // one round at a time; a request during a round runs once more right after it
  const running = useRef(false);
  const again = useRef(false);
  const syncNow = useCallback(async () => {
    if (!client || !user) return;
    if (running.current) {
      again.current = true;
      return;
    }
    running.current = true;
    try {
      do {
        again.current = false;
        setSync((s) => ({ ...s, state: 'syncing', error: null }));
        try {
          await syncOnce(repo, client.backend(user), user);
          setSync({ state: 'idle', lastAt: Date.now(), error: null });
        } catch (error) {
          const code = navigator.onLine === false ? 'network' : accountErrorCode(error);
          setSync((s) => ({ ...s, state: 'failed', error: code }));
          again.current = false;
        }
      } while (again.current);
    } finally {
      running.current = false;
    }
  }, [client, user, repo]);

  // while signed in: now, every few minutes while the app is open, when the network comes back and
  // when the app is hidden (so the last answers leave the device)
  useEffect(() => {
    if (!client || !user) return;
    void syncNow();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') void syncNow();
    }, SYNC_EVERY_MS);
    const onChange = () => void syncNow();
    window.addEventListener('online', onChange);
    document.addEventListener('visibilitychange', onChange);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', onChange);
      document.removeEventListener('visibilitychange', onChange);
    };
  }, [client, user, syncNow]);

  const community = useMemo(() => (client && user ? client.community(user) : null), [client, user]);

  const need = useCallback(async () => {
    const ready = client ?? (await start());
    if (!ready) throw new Error('Accounts are not available');
    return ready;
  }, [client, start]);

  const value: AccountValue = {
    available,
    loading,
    checked,
    user,
    offline,
    providers,
    recovery,
    sync,
    community,
    start,
    async signUp(email, password) {
      return (await need()).signUp(email, password);
    },
    async signIn(email, password) {
      const ready = await need();
      await ready.signIn(email, password);
      setUser(await ready.current());
    },
    async signInWith(provider) {
      await (await need()).signInWith(provider);
    },
    async signOut() {
      await (await need()).signOut();
      setUser(null);
      setOffline(false);
    },
    async sendPasswordReset(email) {
      await (await need()).sendPasswordReset(email);
    },
    async setPassword(password) {
      await (await need()).setPassword(password);
      setRecovery(false);
    },
    async deleteAccount() {
      await (await need()).deleteAccount();
      setUser(null);
      // the next account on this device starts from the beginning
      await repo.setMeta(META.user, null);
      setSync({ state: 'idle', lastAt: null, error: null });
    },
    syncNow,
    endRecovery: () => setRecovery(false),
  };

  return <AccountContext.Provider value={value}>{children}</AccountContext.Provider>;
}
