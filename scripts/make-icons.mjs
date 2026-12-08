// Draws the app icons from the mascot picture: Sprout with open eyes (as on the home screen) on a soft
// light-green background. Drawn in headless Chrome, like the mascot pictures (scripts/mascot/build.mjs),
// because Node alone cannot read the WebP picture.
// Run: node scripts/make-icons.mjs
// Writes public/icon-192.png, icon-512.png (rounded, transparent corners), icon-maskable-512.png and
// apple-touch-icon.png (full-bleed, no transparency: the system cuts its own shape), favicon.png, and, when
// the native projects exist, the Android launcher icons and launch screens and the iOS icon and launch
// screens.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launchChrome } from './browser/lib.mjs';

const out = (path) => new URL(`../${path}`, import.meta.url);
const picture = readFileSync(out('src/assets/mascot/sprout-noeyes.webp')).toString('base64');

/** Android's adaptive icon background: the bottom colour of the icon's background. */
const ANDROID_BACKGROUND = '#D3EEBF';

/**
 * One file to draw.
 * - size: canvas side (or width/height for launch screens)
 * - clip: 'none' | 'rounded' | 'circle' (outside it the canvas stays transparent / `canvas` colour)
 * - background: draw the soft green background (false = only Sprout, for Android's foreground layer)
 * - art: Sprout's side as a part of the icon (everything important must stay in the maskable safe zone)
 * - box: for launch screens, the icon's side in pixels, drawn in the middle of a `canvas`-coloured image
 */
const jobs = [];
const add = (path, job) => jobs.push({ path, ...job });

add('public/icon-192.png', { size: 192, clip: 'rounded', background: true, art: 0.84 });
add('public/icon-512.png', { size: 512, clip: 'rounded', background: true, art: 0.84 });
// maskable: the system may cut it to a circle of 80 % of the side, so Sprout is smaller
add('public/icon-maskable-512.png', { size: 512, clip: 'none', background: true, art: 0.68 });
add('public/apple-touch-icon.png', { size: 180, clip: 'none', background: true, art: 0.84 });
add('public/favicon.png', { size: 64, clip: 'rounded', background: true, art: 0.9 });

const androidRes = 'android/app/src/main/res';
if (existsSync(out(androidRes))) {
  const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [name, factor] of Object.entries(densities)) {
    const dir = `${androidRes}/mipmap-${name}`;
    const legacy = Math.round(48 * factor); // old launchers: a finished square / round icon
    const layer = Math.round(108 * factor); // adaptive icon layer; only the middle 66 dp is always visible
    add(`${dir}/ic_launcher.png`, { size: legacy, clip: 'rounded', background: true, art: 0.84 });
    add(`${dir}/ic_launcher_round.png`, { size: legacy, clip: 'circle', background: true, art: 0.76 });
    add(`${dir}/ic_launcher_foreground.png`, { size: layer, clip: 'none', background: false, art: 0.58 });
  }
  writeFileSync(
    out(`${androidRes}/values/ic_launcher_background.xml`),
    [
      '<?xml version="1.0" encoding="utf-8"?>',
      '<resources>',
      `    <color name="ic_launcher_background">${ANDROID_BACKGROUND}</color>`,
      '</resources>',
      '',
    ].join('\n'),
  );
  // launch screens: white with the icon in the middle, same sizes as the files they replace
  for (const entry of readdirSync(out(androidRes))) {
    if (!/^drawable(-(land|port)-[a-z]+)?$/.test(entry)) continue;
    const path = `${androidRes}/${entry}/splash.png`;
    if (existsSync(out(path))) addSplash(path);
  }
}

const iosAssets = 'ios/App/App/Assets.xcassets';
if (existsSync(out(iosAssets))) {
  add(`${iosAssets}/AppIcon.appiconset/AppIcon-512@2x.png`, {
    size: 1024,
    clip: 'none',
    background: true,
    art: 0.84,
  });
  for (const name of readdirSync(out(`${iosAssets}/Splash.imageset`))) {
    if (name.endsWith('.png')) addSplash(`${iosAssets}/Splash.imageset/${name}`);
  }
}

/** A launch image: white, the size of the file it replaces, with the rounded icon in the middle. */
function addSplash(path) {
  const header = readFileSync(out(path));
  const width = header.readUInt32BE(16);
  const height = header.readUInt32BE(20);
  add(path, {
    width,
    height,
    box: Math.round(Math.min(width, height) * 0.28),
    clip: 'rounded',
    background: true,
    art: 0.84,
    canvas: '#ffffff',
  });
}

// Runs in the page: draws every job on a canvas and returns them as PNG data URLs.
const DRAW = `async (jobs, picture) => {
  const img = new Image();
  img.src = 'data:image/webp;base64,' + picture;
  await img.decode();
  const INK = '#2b4a26';
  const EYE_Y = 69.2;
  const EYES_X = [46.4, 73.6];

  // the icon itself in a box of side s at (x, y)
  const icon = (ctx, job, x, y, s) => {
    ctx.save();
    ctx.beginPath();
    if (job.clip === 'rounded') ctx.roundRect(x, y, s, s, s * 0.22);
    else if (job.clip === 'circle') ctx.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
    else ctx.rect(x, y, s, s);
    ctx.clip();
    if (job.background) {
      // a soft morning garden: pale at the top, fresh green at the bottom, a light glow behind Sprout
      const sky = ctx.createLinearGradient(0, y, 0, y + s);
      sky.addColorStop(0, '#f4fbec');
      sky.addColorStop(1, '${ANDROID_BACKGROUND}');
      ctx.fillStyle = sky;
      ctx.fillRect(x, y, s, s);
      const glow = ctx.createRadialGradient(x + s / 2, y + s * 0.42, 0, x + s / 2, y + s * 0.42, s * 0.5);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.85)');
      glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x, y, s, s);
    }
    // Sprout, centred, standing on a soft shadow
    const a = s * job.art;
    const ax = x + (s - a) / 2;
    const ay = y + (s - a) / 2 + s * 0.015;
    const u = a / 120;
    if (job.background) {
      ctx.fillStyle = 'rgba(36, 89, 26, 0.16)';
      ctx.beginPath();
      ctx.ellipse(ax + 60 * u, ay + 113 * u, 36 * u, 5.5 * u, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.drawImage(img, ax, ay, a, a);
    for (const ex of EYES_X) {
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.ellipse(ax + ex * u, ay + EYE_Y * u, 4.4 * u, 5.6 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ax + (ex + 1.5) * u, ay + (EYE_Y - 2) * u, 1.7 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(ax + (ex - 1.4) * u, ay + (EYE_Y + 2.2) * u, 0.75 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  };

  const results = [];
  for (const job of jobs) {
    const w = job.width ?? job.size;
    const h = job.height ?? job.size;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    if (job.canvas) {
      ctx.fillStyle = job.canvas;
      ctx.fillRect(0, 0, w, h);
    }
    const s = job.box ?? job.size;
    icon(ctx, job, Math.round((w - s) / 2), Math.round((h - s) / 2), s);
    results.push(canvas.toDataURL('image/png'));
  }
  return results;
}`;

const browser = await launchChrome({ width: 400, height: 400 });
await browser.goto('about:blank', 300);
const results = await browser.evalJs(
  `(${DRAW})(${JSON.stringify(jobs)}, ${JSON.stringify(picture)})`,
);
browser.close();
if (!Array.isArray(results)) {
  console.error('drawing failed:', results);
  process.exit(1);
}
jobs.forEach((job, i) => {
  writeFileSync(out(job.path), Buffer.from(results[i].split(',')[1], 'base64'));
});
console.log(`${jobs.length} icons written`);
setTimeout(() => process.exit(), 300);
