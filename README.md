# Lanternfolk

A cozy card journey by lamplight. Sit down at a table that stands alone in the night under its hanging lantern, deal the folk of the land
against the cloaked **Wayfarer**, and walk the road from land to land to calm its Guardian. Plays in the browser on
desktop (mouse and keyboard), tablets and phones held sideways (it is played in landscape: held upright, it asks you to
turn the device), and works offline after the first load.

[Play Lanternfolk](https://anton037.github.io/Lanternfolk/)

## The game

- **The table.** Four lanes. A lamp burns behind each of your lanes: lit lamps give **Glow** at dawn, and an unblocked
  hit snuffs the lamp in its lane before it can reach your **Hearth**. Your folk strike the lane straight ahead; a hit
  on an empty lane burns down the Wayfarer's **Wick**. The Wayfarer works paper shadow puppets above its row, so you
  can see what it will play next turn. Before you end the turn, small paper tags over the lamps and the Wick tell
  what the coming strikes will do (a lamp snuffed, Hearth lost, the Wick burned down), and the lantern button shows
  whose turn it is.
- **Day and night.** A brass dial turns every three turns. Moonlit folk grow bold at night, and some lights grow shy.
- **Costs.** Cards cost Glow, snuff your own lamps, or ask you to give up pages from your hand.
- **Charms.** 20 charms (Old Moth sews them onto your cards) change how a card fights.
- **Satchels.** Every journey starts from a satchel of ten folk. The Lamplighter's is always there; the Night Owl's
  opens when you calm a Guardian and the Beekeeper's when you reach the end of a journey.
- **The Almanac.** On the title: every folk you have met, land by land, the Guardians you calmed and the endings you
  found (with a hint for the ones still hidden).
- **The journey.** Each land is a branching map in the storybook: duels, Hushed duels, visitors, hearths, Old Moth's
  sewing stool, a reflecting pond and short tales with choices, ending at the land's Guardian. A Guardian sits down at
  the table itself and changes the rules of its duel. Calm it, then kindle its land's lantern or take its flame for
  your deck. Your choices lead to one of three endings.
- **Two lands so far:** Blossom Meadow (the Blossom Stag) and Snow Ridge (the Ice Crystal), each with its own folk,
  tales, music and night around the table: rose and gold lanterns of far-off travellers and blossom petals drifting
  down through the lamplight in the Meadow, frost-blue lanterns and falling snow on the Ridge, each with its own night
  air (crickets, or gusts of wind) and far-off lantern chimes. When the dial turns to night the lantern's pool draws
  in, the stars come out over the dark and fireflies wander in over the table.
- **Lamplight.** Everything is dark but the table: the hanging lantern throws a warm pool of light over the cloth,
  the cards and the Wayfarer, and the lamps, the Wick and the far lanterns glow out of the dark. The lantern sinks to
  an ember and kindles up again as each duel begins.
- **Whittled folk.** Everything on and around the table is a carved, hand-painted wooden toy: the folk on their
  painted stands, the Guardians, the Wayfarer in its patched cloak, the Keeper's hands in knitted gloves, the
  toadstool lamps, the dial and the storybook. The folk rock gently on their
  stands, hop onto their cards with a clack and a wobble, rock back when struck in a spray of shavings and paint
  flecks, and clatter onto their sides when they fall.
- **Little things.** Strikes throw blossom petals, snow or paper scraps and sparks, the Wick spits embers, every Glow
  flies from its lamp into the dish at dawn, a won duel sends fireflies up from the table, and each kind of folk has
  its own little voice. Big hits, a snuffed lamp and a Guardian's turn pull the music back for a breath so they
  land. Every stop in the storybook opens under its own ink headpiece. Hushed duels dim the lantern, make the far
  lanterns gutter and send violet light and mist rising out of the dark round the table. The Wayfarer never speaks: now and then it pushes a paper slip across the table.

## Controls

| Action                   | Touch                          | Mouse and keyboard                    |
| ------------------------ | ------------------------------ | ------------------------------------- |
| Play a card              | Drag it onto one of your lanes | Drag it onto one of your lanes        |
| Read a card              | Tap it                         | Point at it                           |
| Relight a dark lamp      | Tap the lamp (2 Glow)          | Click the lamp (2 Glow)               |
| End the turn             | Tap your lantern               | Click your lantern, `Enter` / `Space` |
| Cancel a choice          | Tap Cancel                     | Cancel, `Esc`                         |
| Turn a page of the book  | Tap the page                   | Click, `Enter` / `Space`              |
| Look at a map stop       | Tap it once (tap again to go)  | Point at it, click to go              |
| Settings or leave a duel | The ☰ button at the top       | The ☰ button at the top              |

Settings has volume sliders (music, sounds, the room and the land outside), mute, fast animations and the
performance overlay.

## Development

Use Node.js 22.13+ or 24+.

```sh
npm ci
npm run build
npm run serve
```

The server prints its address. `npm run dev` watches the sources, assets and package metadata and serves `dist/` on
`http://localhost:8124`. Serve the game over HTTP(S) so the service worker, saves and assets behave correctly.

| Command             | Purpose                                                                    |
| ------------------- | -------------------------------------------------------------------------- |
| `npm run check`     | Formatting, lint, build and every test                                     |
| `npm test`          | The unit tests and the browser test                                        |
| `npm run test:unit` | Duel rules, Guardian rules, journey, rewards, saves and the carved figures |
| `npm run e2e`       | Plays the built game in Chromium: journey, a duel and offline install      |
| `npm run sim`       | Plays hundreds of duels with the autoplayer and prints win rates           |

[Development](docs/DEVELOPMENT.md) covers the code and the release process.
[Testing](docs/TESTING.md) lists the tests and what they cover.
[Asset pipeline](docs/ASSET_PIPELINE.md) explains how textures, icons and the sound banks are rebuilt.

## Project structure

| Path           | Contents                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------- |
| `src/rules/`   | The duel as pure, deterministic rules, the Guardians' table rules and the Wayfarer's play     |
| `src/content/` | Cards, charms, encounters, starting satchels, every story line and the music scores           |
| `src/journey/` | The journey: land maps, stops, rewards and the save                                           |
| `src/table/`   | The 3D table in the dark: cards, board, lamps, dial, the Wayfarer, the Keeper's hands, the map |
| `src/art/`     | The toy kit every carved, hand-painted wooden figure and prop is made with, and the Guardians |
| `src/engine/`  | Custom WebGL2 renderer: painterly cel shading, sun shadows, glow, bloom and tone mapping      |
| `src/sound/`   | Live chamber-instrument music, table foley and the room and land soundscape                   |
| `src/ui/`      | Story pages, choices, settings, the duel HUD and the performance overlay                      |
| `public/`      | Fonts, the surface texture atlas, the three CC0 sound banks, app icons and notices            |
| `tests/`       | Node unit tests and the browser test                                                          |
| `tools/`       | Build support, the duel simulator and asset scripts                                           |

`src/main.js` walks the Keeper from the title through the story, maps, stops and duels. `build.js` bundles the game
into `dist/`, and `src/sw.js` installs it for offline play and updates. GitHub Actions tests pull requests and
publishes `main` on GitHub Pages.

## Saves

The journey saves after every step, including a duel in progress, and picks up where it stopped. Saves stay in the
browser (`localStorage`). Players coming from Riftline (this game before 7.0) keep their sound settings.

## Asset credits

[Third-party notices](public/THIRD-PARTY-NOTICES.txt) cover the bundled fonts, CC0 recordings and CC0 textures.
[Audio sources](public/audio/SOURCES.md) list where every sound came from and how the banks are rebuilt.
