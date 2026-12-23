# Design

Light theme, mobile first (360–430 px), then tablet and desktop. The look is original; it does not
copy the interface, branding or characters of other learning apps.

The style in one line: soft green page, white surfaces with soft shadows instead of grey outlines, chunky
buttons with a thicker bottom edge, the rounded font Nunito, springy motion, and a garden: the idea that sets the
app apart. Every word is a plant that grows from a seed to a green bush, and every goal reached brings a flower.

Light and dark themes (Settings: as on device, light, dark). All colours are tokens with one value for each theme,
so a screen is written once. The dark theme turns the dark button light (mint face, dark text).

## The word garden

- **Stages of a word:** seed (not studied), sprout (begun, not learned yet), leaf (right once: learned), green bush
  (right again at the next review). The stronger direction of a card decides. Drawn in `Plant.tsx`, shown next to every
  card and as a legend on the deck screen, and as a growth bar on decks. Words have no flowers: flowers are rewards.
- **How the garden is drawn (decided on 2026-12-23):** simple on purpose. Flat colours, a thin outline in a darker tone
  of the same colour, and a few small details inside: a vein and a lighter tip on a petal, seeds in the middle, veins on
  leaves, a light side on the stem, lumps in the soil, blades of grass at its edge. No faces and no shading on flowers.
  The silhouette and the colour have to tell the kind even at 34 px (the week card). Two other looks were drawn and
  rejected by the owner: detailed, shaded flowers, and chubby flowers with faces like Sprout's.
- **Flowers:** 27 kinds: 16 common, 6 rare, the golden one and 4 flowers of the week. Soil, stem and leaves are the same
  for all (`plantParts.tsx`), the head is each kind's own (`FlowerHead.tsx`). The golden flower and the flowers of the
  week have a soft light behind them and a little star.
- **A surprise:** nobody is told which flower a goal gives. Until it is earned there is a closed bud with a question mark
  (`MysteryFlower.tsx`). Its colour says how rare the flower is (pink common, violet rare, gold golden, blue of the
  week), and the text next to it says the same in words. At the end of a session the bud shakes, opens in a soft light
  and shows the flower (`NewFlowers.tsx`); with reduced motion the flower is simply there.
- **Home scene** (`GardenScene.tsx`, after the owner's `design/feedback/scene-demo.html`): every colour is a
  `--g-*` variable with a set per time of day (morning, afternoon, evening, night). Sun with rays (moves with the
  day), moon, stars and a shooting star at night, birds by day, fireflies in the evening; far hills with tiny trees,
  bushes with small leaves, grass fringe, clumps of grass (every second one sways) and wildflowers in small groups
  (`gardenArt.ts`, seeded);
  stones and mushrooms in the grass (`gardenBits.tsx`). Up to 9 plots show earned flowers; while none
  grows, Home shows a dug bed with seedlings. The height follows the width (aspect-ratio, clamped). The sky is a
  separate layer so a wide screen crops only the hills.
- **Decorations** (`Decoration.tsx`, after the owner's `decor-demo.html`): each drawn in its own box, placed
  by `DECOR_PLACES`. Layer rule: a hill, its rim and fringe, then what stands on it; grass clumps sit behind the
  tree, hive and pond. Small motion only (tree sway, bird hop, bees, pond shine, reeds, butterflies on a route
  that stops on real flowers). Evening warms and dims them, night darkens them and puts the animals to sleep.

- **Garden screen:** the big picture (15 plots, earned decorations, rain while watering, droop when wilted), the next
  flowers to aim for (a closed bud and what it takes), the watering card, the flower collection (kinds not found yet as
  grey silhouettes), decorations, and the rules in plain words. On Home the whole picture is a link to it ("Open your
  garden").
- **Tab icons (2026-11-10, the owner's design, `design/feedback/nav-demo.html`):** home drawn from the roof's peak
  down both sides, then filled softly; the book's cover opens to the left; the garden's stem grows, leaves unfurl and
  the flower blooms with a turn; the bars rise one after another; the sun turns and its centre beats. Only when a tab
  is opened; under reduced motion the icons show their final look.
- **Home order (2026-11-12):** the garden, then the main dark button (review / learn new), then one "continue
  learning" card for the latest unfinished session ("+N more unfinished" when there are more).
- **Week dots:** short day names ("Пн Вт Ср…"), today in bold with a thick ring.
- **Garden wilting:** the owner's demo — per-part wilt values (head, stem in two places, leaves), fading colour,
  one falling petal, a spring back up after watering; no grey overlay.
- **Week card:** a finished item folds to one line with a gold tick and the flower it brought, an open one says only
  "+ a rare flower"; the freezes are one short line; a fresh finish glows gold once; the chest of the week (closed, with
  a closed bud next to it / open, with the flower of the week); streak freezes with a snowflake (also on frozen days in
  the week dots). Flowers of the week have a soft violet glow and a little star.
- **Sprout (current, 2026-11-10, second version): the owner's picture in one piece.** The layers came apart at
  the joints, so the picture moves as a whole again (breath with a soft squash, a gentle sway, the reactions). Faces:
  open eyes are the standard (the eyes of the picture are painted over and drawn in SVG, they blink and glance);
  happy and celebrating keep the picture's own closed, smiling eyes; asleep (night on Home), thinking and oops get a
  drawn face on a picture with eyes and mouth painted over. Built by `scripts/mascot/build.mjs`.
- **Sprout (2026-11-10, first version, replaced the same day):** The owner generated the character with Nano
  Banana; it is cut into seven WebP layers (feet, page, sprout, two arms, body) that stack in a 120 × 120 square,
  so the page rocks, the sprout sways, the arms swing and the feet tap, while the body breathes. The body is 4 %
  taller than in the picture (it looked squashed); the overall size is the one of the first Sprout (Stage 12).
  The face is part of the picture, so moods show through motion and small SVG extras (sparkles, thought dots, a
  drop, z's), not through a different face. To change the picture: replace `design/mascot/sprout.png` (white
  background) and run `scripts/mascot/cut.mjs`, then `build.mjs` (their first line shows how).
- **Sprout (after Stage 19, replaced the same day by the owner's picture):** a plump, perfectly round glossy green ball
  (soft cel shading: a lighter ball over a darker one, light from the top left; same overall size as the Stage 14 drawing), a tall white page tilted behind the head with a folded corner, three gray lines and rounded corners, a sprout with two mirrored leaves growing
  upright from the page's top, small round arms half behind the body, two little feet below. Default face: closed
  smiling eyes, pink cheeks, an open smile with a tongue. Every part moves on its own: the body breathes with a squash,
  the page rocks, each leaf rustles in its own rhythm, the arms swing, the feet tap in turn, the cheeks glow, the
  smile hums, the eyes squeeze shut or glance around. Moods (thinking, oops, encouraging, sleepy) keep their own eyes.
- **Sprout (Stage 14, replaced after Stage 19):** the Stage 12 drawing is back at the owner's request (the Stage 13 one was
  rejected), and the eyes no longer follow the pointer. Kept from Stage 13: leaves flap when happy, the sprout spins
  when celebrating, z's float when asleep, a wiggle on hover.
- **Sprout (Stage 13, rejected):** volume from gradients: light from the top left, shade at the bottom right, the page's
  soft shadow on the head, a shine and a rim light, glassy eyes with white around the pupils. Moves: breathing with
  a little squash, blinking, looking around by itself, pupils following the pointer on Home and Garden, leaves
  flapping when happy, the sprout spinning round when celebrating, z's floating up when asleep, a ticklish wiggle
  on hover.
- **Sprout (Stage 12, replaced):** a soft drop-shaped body with a radial gradient and a light from the top left, darker
  outline, resting arms, feet with a highlight, a page with a folded corner, leaves with veins, big eyes with two
  highlights, a light blush always on.

## Layout

- Phones: a floating tab bar with five tabs (Home, Decks, Garden, Progress, Settings), all of the same width whatever
  the length of the label. From 960 px a side panel with the logo, and wider content: on Home the garden and decks on
  the left, today's goal, the week and the word of the day on the right; deck lists in two columns; study modes in one
  row; forms stay at a readable width.
- Study screens: no navigation; top bar with close, thick progress bar and Sprout.

## Palette

All values are in `src/styles/tokens.css`, with the dark values under `:root[data-theme='dark']`. Main light
values: page `#f5f8f1`, surfaces white, text `#14261a`, muted text `#51624f`, brand green `#58a83c` (fills only),
green text `#2f6b20`, dark button `#17291c`, correct `#1f7a3a`, wrong `#c62828`, "almost" `#8a5200`, sun `#ffc83d`.
Pastel chips (blue, orange, violet, yellow, teal) sit behind icons and deck letters.

## Rules

- Never rely on colour alone: feedback uses an icon and a text label as well. The active tab is a soft pill with a
  bigger icon, the chosen segment is a raised white pill, a matched tile is dashed.
- Contrast of text on its background is at least 4.5:1.
- Primary button: dark face with a thicker bottom edge (a 4 px solid darker shadow) that shrinks on press.
  On hover every button (dark or light) lifts by a pixel and its edge grows.
  Secondary buttons, choice cards, tiles, mode tiles and the question card share the same "edge" idea in light
  colours.
- Choice cards: large, rounded (20 px radius), whole card is the tap target, min height 64 px. A right answer
  "pops", a wrong one shakes; ✓ / ✗ sit in a coloured circle.
- Decks are cards: a coloured letter square (the same deck always gets the same colour), the growth bar, what is due.
- Deck screen: the four study modes are tiles in a 2 × 2 grid (icon, name, one-line description); Learn is the
  dark main tile. The link's accessible name is just the mode; the description is its accessible description.
- After an answer in Learn a sheet rises from the bottom, tinted by the result, with the Continue button.
- Flashcards: a real card that turns in 3D, with the cards to come stacked behind it. Once turned it can be swiped
  (right: know, left: learning) with a stamp that fades in; the buttons do the same. A vertical move scrolls.
- Results: the percentage inside a ring that fills up; confetti for a great result (from 90 %, or a Match game
  with no mistakes or a new best time).
- Buttons with only an icon always have an `aria-label`. Visible keyboard focus ring everywhere.
- Font: Nunito, stored inside the app (Latin, Latin Extended and Cyrillic, about 100 KB); no request to any font
  service. A rarer script falls back to the system font.

## Motion

- Micro-interactions (press, hover, focus) take 150 ms. Things that appear (a new screen or question, a message,
  the dialog) slide or pop in within about 300 ms; the result ring and confetti take up to ~2 s and run once.
- Sprout's idle motion loops softly; its reactions run once.
- Under `prefers-reduced-motion` all of it is off: every animation plays at most once in 0.01 ms (base.css),
  Sprout and the speech bubble stand still, the confetti is not drawn.

## Mascot "Sprout"

A simple green sprout with a "page" on its head: the owner's picture, shown by `src/ui/components/Mascot.tsx` (where it
came from is told in "The word garden" above). It moves as one piece; all its motion is in `mascot.css`:

- **Idle:** a soft breath and a gentle sway; the drawn eyes blink and glance aside.
- **Moods:** `normal` (open eyes); `encouraging` (open eyes, a nod); `happy` (the picture's closed, smiling eyes, a hop);
  `celebrate` (the same eyes, sparkles, a jump); `thinking` (eyes up, thought dots, a slow tilt); `oops` (worried brows,
  a small "o", a drop of sweat, a wobble); `sleepy` (closed eyes, z's, slow breaths: on Home from 21:00 to 5:00).
- **Reactions:** a new `reaction` number replays the mood's animation (the moving group is drawn anew).
- **Where:** the garden picture on Home (tap to pat: Sprout jumps and says one of its lines), study top bar
  (reacts to answers, see `core/cheer.ts`), result screens, empty states, the logo and the sign-in page.
- A low score is met with encouragement, never with a sad face.

## Contrast

Checked by axe-core in real Chrome, not by hand: 13 screens plus the answer, flashcard back and result states, on a
phone in the light and dark themes and on a wide screen: no violations. White text on the brand green is only 3.0:1,
so the brand green is never used behind text.

## Icons

The app icon is Sprout itself, with open eyes as on the home screen, standing on a soft shadow on a pale-to-fresh
green background (since 2026-12-08). `scripts/make-icons.mjs` draws it from the mascot picture in headless Chrome into
`icon-192.png`, `icon-512.png` (rounded, transparent corners), `icon-maskable-512.png` (full bleed; Sprout is smaller, so
it stays inside the central 80 % "safe zone"), `apple-touch-icon.png` and `favicon.png`, plus the Android and iOS icons
and launch screens. Interface icons are line icons in
`src/ui/components/Icons.tsx` (24 × 24, `currentColor`).
