import { HashRouter } from 'react-router-dom';
import { getDb } from './db/db';
import type { AppDatabase } from './db/db';
import type { AccountClient } from './sync/account';
import { AccountProvider } from './ui/account';
import { AppProviders } from './ui/AppProviders';
import { AuthGate } from './ui/AuthGate';
import { PwaProvider } from './ui/pwa';
import { AppRoutes } from './ui/routes';

/**
 * The whole app. A hash router is used on purpose: the app is a static site that must work offline
 * and on any static host without server-side rewrites (`/#/decks/...`).
 */
export function App({
  db = getDb(),
  account,
}: {
  db?: AppDatabase;
  /** The account service (tests pass a fake; `null` = no accounts; left out = the configured one). */
  account?: AccountClient | null;
}) {
  return (
    <AppProviders db={db}>
      <AccountProvider client={account}>
        <PwaProvider>
          <HashRouter>
            <AuthGate>
              <AppRoutes />
            </AuthGate>
          </HashRouter>
        </PwaProvider>
      </AccountProvider>
    </AppProviders>
  );
}
