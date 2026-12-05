// Takes the README screenshots in Chrome, using the dev server's demo mode (`?demo`: made-up data and a
// pretend account, see src/dev/demo.ts). The clock is set to early afternoon, so the garden is in daylight
// whenever the script runs.
// Run (dev server must be running): npm run dev, then
//   node scripts/browser/screenshots.mjs http://localhost:5173 docs/screenshots
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launchChrome, sleep } from './lib.mjs';

const [base = 'http://localhost:5173', outDir = 'docs/screenshots'] = process.argv.slice(2);
mkdirSync(outDir, { recursive: true });

/** Moves the page's clock to today 14:00 (it keeps running from there). */
const DAYLIGHT = `(() => {
  const Real = Date;
  const target = new Real();
  target.setHours(14, 0, 0, 0);
  const shift = target.getTime() - Real.now();
  globalThis.Date = class extends Real {
    constructor(...args) {
      if (args.length === 0) super(Real.now() + shift);
      else super(...args);
    }
    static now() {
      return Real.now() + shift;
    }
  };
})()`;

async function open(options) {
  const browser = await launchChrome(options);
  await browser.send('Page.addScriptToEvaluateOnNewDocument', { source: DAYLIGHT });
  return browser;
}

const shot = async (browser, name) => {
  writeFileSync(join(outDir, `${name}.png`), await browser.screenshot());
  console.log(`saved ${name}.png`);
};

/** Opens a screen of the signed-in demo and waits until it is drawn. */
async function visit(browser, route, settle = 2500) {
  await browser.goto(`${base}/?demo#/${route}`, 200);
  await browser.reload(settle);
}

// ---- phone ----
const phone = await open({ width: 390, height: 780 });
await visit(phone, '', 6000); // the first visit builds the demo data
await visit(phone, '', 3000);
await shot(phone, 'home');

// the studied deck (the others are new): the one with "Frequent" in its name
await visit(phone, 'decks');
const deck = await phone.evalJs(
  "[...document.querySelectorAll('a[href*=\"/decks/\"]')].find((a) => /Frequent/.test(a.textContent))?.getAttribute('href')",
);
const deckRoute = String(deck).replace(/^#?\/?/, '');
await visit(phone, deckRoute);
await shot(phone, 'deck');
await visit(phone, `${deckRoute}/learn?size=10`);
await shot(phone, 'learn');
await visit(phone, `${deckRoute}/flip?size=10`);
await shot(phone, 'flashcards');
await visit(phone, 'garden');
await shot(phone, 'garden');
await visit(phone, 'stats');
await shot(phone, 'statistics');
await visit(phone, 'community');
await shot(phone, 'community');
await visit(phone, 'catalog');
await shot(phone, 'catalog');
await visit(phone, 'profile');
await shot(phone, 'profile');

// dark theme: the theme is a setting, so switch it in Settings
await visit(phone, 'settings');
await phone.evalJs(
  "[...document.querySelectorAll('[role=radio]')].find((b) => b.textContent.trim() === 'Dark')?.click()",
);
await sleep(800);
await visit(phone, '', 3000);
await shot(phone, 'dark');
await visit(phone, 'settings');
await phone.evalJs(
  "[...document.querySelectorAll('[role=radio]')].find((b) => b.textContent.trim() === 'Light')?.click()",
);
await sleep(800);
phone.close();

// ---- big screen ----
const desktop = await open({ width: 1280, height: 860 });
await desktop.goto(`${base}/?demo#/`, 6000);
await desktop.reload(3500);
await shot(desktop, 'desktop');
await desktop.goto(`${base}/?demo=out#/`, 200);
await desktop.reload(3000);
await shot(desktop, 'sign-in');
console.log(desktop.problems.join('\n') || 'no console problems');
desktop.close();
setTimeout(() => process.exit(), 300);
