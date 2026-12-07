# Testing Lanternfolk

| Command             | Coverage                                                                                                    | Deadline          |
| ------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------- |
| `npm run check`     | Formatting, lint, the production build, then `npm test`                                                     | as below          |
| `npm test`          | The unit tests and the browser test (builds `work/test-dist` first)                                         | build 30 s; 360 s |
| `npm run test:unit` | `tests/duel.test.mjs`, `tests/journey.test.mjs`, `tests/particles.test.mjs`, `tests/figures.test.mjs`       | 60 s              |
| `npm run e2e`       | `tests/table.browser.test.mjs` in Chromium                                                                  | build 30 s; 360 s |
| `npm run sim`       | Not a test: win rates and duel length per encounter (`BOT=smart` plans ahead; `-- 400 iceCrystal` one duel) | none              |

`tools/test.js` is the one entry point; pass `--unit`, `--browser` or `--no-build` (reuse the last test build).
It stops the whole process tree on timeout.

## Unit tests

- **Duel rules** (`tests/duel.test.mjs`): every card and charm is well formed; dawn Glow and draws; an unblocked hit
  snuffs the lamp in its lane before it reaches the Hearth; hits on empty opponent lanes burn the Wick; Glow, Snuff and
  Page costs; relighting; each charm's rule (Thorny, Snowcoat, Frostbite, Glide, Buried, Sunlit/Moonlit on the dial,
  Swarm, Mirage, ...); an empty deck costs Hearth; Guardian phases; the same seed and moves give the same duel and the
  state survives JSON (saved duels); the turn forecast matches what ending the turn really does and leaves the duel
  untouched; every encounter finishes, and a planning Keeper wins ordinary duels most of the time (with a built-up
  deck in the later lands), so the game stays hard but fair.
- **Journey** (`tests/journey.test.mjs`): every land map is a connected road from the arrival duel to the Guardian;
  walking only follows paths; rewards come from the land and the Keeper's folk; charm limits; flames move the journey
  on and decide the ending; every story line, tale, charm and song is complete; five tales per land; satchels open
  with the story (a Guardian calmed, an ending reached) and hold only real folk; the save keeps settings from Riftline,
  drops broken runs and carries the Almanac (folk met, Guardians calmed) and the count of duels played.
- **Particles** (`tests/particles.test.mjs`): particles fill the dynamic meshes while they live and leave on time; a
  full pool drops its oldest; a delayed particle waits; a curved one ends at its target; petals settle flat on the
  cloth.
- **Carved figures** (`tests/figures.test.mjs`): every card has its carved wooden figure and no figure is carved for a
  card that is not dealt; each figure stands on its stand, is about a card's height and stays within 1,500 to 16,000
  triangles; both Guardians carve within their mesh and triangle budget and run through their second phase.

## Browser test

`tests/table.browser.test.mjs` serves the test build under a sub-path (`/any-folder/`, the way GitHub Pages serves
the game) and plays it in Chromium with a fresh profile per test:

- a new journey from the title through the story to the land map, onto the first stop and through the tutorial
  pages; a card is dragged from the hand onto a lane with the mouse; the turn ends and the Wayfarer plays; a reload
  offers "Continue the journey" and sits back down at the same turn with the same card on the table;
- a duel is won through the rules, and the reward pick that follows shows its caption and "Take nothing";
- `?duel=blossomStag`: a Guardian sits down and its duel plays a turn;
- a phone held upright gets the turn-your-device card over the table, and turning it sideways takes the card away;
- the service worker installs every file for offline play (sound banks and textures included) and the game opens
  again with the network cut.

Any page error or console error fails the test. Chromium draws for real (the scene renders; there is no stub), so
the test also catches shader and WebGL errors. `LF_RENDERER=swiftshader` forces software drawing where no GPU is
available; software drawing is slow, which the test's deadlines allow for, and says nothing about real frame rates.

## Looking at the game

For a visual check, build, run `npm run serve` and open the game, or use `?duel=<encounter id>` to sit straight down
at a duel (ids in `src/content/encounters.js`). Check a desktop window, a phone and a tablet held sideways
(landscape), and that a device held upright shows the turn-your-device card.
Screenshots belong in the ignored `work/` folder.
