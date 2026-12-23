import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import type { AccountClient } from './sync/account';
import { applyTheme, rememberedTheme } from './ui/theme';
import './styles/tokens.css';
import './styles/base.css';
import './styles/components.css';
import './styles/study.css';
import './styles/mascot.css';

applyTheme(rememberedTheme()); // before the first paint, so a dark device never flashes white

const root = document.getElementById('root');
if (!root) throw new Error('Root element #root not found');

// Demo data for screenshots and manual testing: `npm run dev`, then open `/?seed`. Removed from builds.
if (import.meta.env.DEV && new URLSearchParams(location.search).has('seed')) {
  const [{ seedDemoData }, { getDb }] = await Promise.all([
    import('./dev/seed'),
    import('./db/db'),
  ]);
  await seedDemoData(getDb());
}

// A lived-in app with a pretend account, for the README screenshots: `?demo` (signed in) or
// `?demo=out` (the sign-in page). Removed from builds, like the seed above.
let demoAccount: AccountClient | undefined;
const demo = import.meta.env.DEV ? new URLSearchParams(location.search).get('demo') : null;
if (import.meta.env.DEV && demo !== null) {
  const [{ setupDemo }, { getDb }] = await Promise.all([import('./dev/demo'), import('./db/db')]);
  demoAccount = await setupDemo(getDb(), demo !== 'out');
}

// Every flower and the garden in all its states, for checking the drawings: `?gallery`. Removed from builds.
const params = new URLSearchParams(location.search);
if (import.meta.env.DEV && params.has('gallery')) {
  (await import('./dev/gallery')).showGallery(root, params);
} else {
  createRoot(root).render(
    <StrictMode>
      <App account={demoAccount} />
    </StrictMode>,
  );
}
