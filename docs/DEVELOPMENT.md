# Development

## How the game is put together

Lanternfolk is plain ES modules with no runtime dependencies: a custom WebGL2 (`#version 300 es`) renderer, WebAudio,
and a little DOM for pages and the duel HUD. `build.js` bundles everything from `src/main.js` into one file with
esbuild and copies `public/` into `dist/`. `npm run dev` rebuilds on every change and serves `dist/`.

The code is layered so the game can be tested without a browser:

- **`src/rules/`**: the duel as pure, deterministic rules (`duel.js`). The state is plain JSON, so a duel in progress
  saves as it is. Every change is pushed onto `state.events`, which the table drains and plays back as animation and
  sound. `guardian-rules.js` holds each Guardian's table rule, `ai.js` the Wayfarer's puppet planning, `forecast.js`
  plays the end of the turn on a copy of the state so the table can show what it will do, `rng.js` the
  seeded random numbers and `autoplay.js` a greedy Keeper for the simulator and tests.
- **`src/content/`**: data only. Cards (`cards.js`), charms, encounters, the starting satchels (and when each opens),
  every story line with
  a stable id (`story.js`, ready for a recorded narrator) and the music scores (`music.js`).
- **`src/journey/`**: the journey (`run.js`: seeded land maps, stops, rewards, flames and endings) and the save
  (`save.js`).
- **`src/table/`**: the 3D room. `table-scene.js` owns the engine, scene, seated camera and lights and answers "what is
  under the pointer?" (the canvas rectangle is read once per frame, so the HUD tags never force a layout). `room.js` builds the night around the table for each land (the lantern pool, the
  far lanterns, the stars and the drifting petals or snow; static parts are merged into a few meshes, and the carved
  table legs and the hanging lantern's frame are in `room-props.js`),
  `board-view.js` the lanes, lamps, dial, Wick and Hearth (carved in `board-props.js`; still pieces become one toy and
  the stitched board is merged, so a duel draws in about 300 calls), `card-view.js` + `card-face.js` the cards (faces painted
  on a canvas), `figures.js` the little folk standing on the cards (each one carved in `folk/`: `parts.js` holds the
  shared stands, heads, ears and archetype bodies, `keeper.js`, `meadow.js` and `ridge.js` the folk of each deck), `figure-portraits.js` a small offscreen studio
  that renders each figure once into the art window of painted card faces (reader, shops, rewards), `opponent-view.js`
  the Wayfarer (who works the puppet rods, lays cards and pushes paper slips across) and where the Guardians sit,
  `hands-view.js` the Keeper's hands, `map-view.js` the storybook map with its stop tags and `duel-controller.js` the
  input, the duel menu, the once-only table lines, the strike and heart tags beside board cards and the playback of
  duel events. `particles.js` keeps the petals, snow, sparks, motes, dust and smoke on the CPU and writes them each
  frame as camera-facing quads into two dynamic meshes (one added as light, one blended); `table-fx.js` turns duel
  moments into effects (each land throws its own flecks, knocked wooden folk shed shavings and paint flecks) and
  short real light flashes, and keeps the air alive
  (lamplight dust, dust in the hanging lantern's light, fireflies by night, Hush motes). `Room.update` draws the
  lantern pool in at night and brings out the stars, lifts the dark at the dawn ending (`TableScene.dawn`), eases the
  grade over the storybook page and kindles the lantern as a duel begins (`Room.kindle`). A Hushed duel dims the
  lantern, lets violet light and mist in from the dark and darkens the puppet screen (`TableScene.setHushed`);
  `endingMoment` plays an ending on the table before the storybook closes.
- **`src/art/`**: the whittler's bench. Everything you see is a carved, hand-painted wooden toy ("Whittled Folk"):
  `toy-kit.js` turns and cuts the parts (`turned` lathe pieces, `knob` heads and beads, `flatCut` extruded
  outlines, `tube` from `src/engine/sculpt.js`), places them, tints them and paints them on a shared canvas sheet
  (`paintTurned`, `paintCut`, `paintFacing`); `toy-dress.js` gives a finished toy its four finishes (painted wood,
  bare carved wood, brass, lit glass) and a `workshop` lets many moving parts share one sheet. `guardians.js` carves
  the Blossom Stag and the Ice Crystal, each with its idle life and a second-phase change; `materials.js` holds the
  material helpers. The Keeper's knitted hands (`hands-view.js`), the Wayfarer (`opponent-view.js`), the storybook
  map and its lantern pawn (`map-view.js`) are carved with the same kit.
- **`src/engine/`**: the renderer. A geometry marked `dynamic` keeps its GPU buffers and only refreshes the vertices
  in use (`usedVertices`, drawn up to `drawCount`); the `particle` program draws every particle shape from its uv.
  Merged static meshes (`mergeStaticNodes`) are owned by their root, and `Room.build` releases them when the room is
  dressed for another land. One `std140` frame UBO, painterly cel shading that samples the surface atlas per
  finish (`SURFACE_SPEC` in `webgl2.js`), the lantern pool (`scene.pool`: the sun, sky and
  fill reach only as far as the hanging lantern's light, so everything beyond falls into the dark), rotated-Poisson
  PCF sun shadows fitted to the table (`scene.shadowBox`; the
  engine picks 1024² on phones and 2048² on desktop), up to 16 point lights from the light rig, MSAA where both attachments
  support it, Kawase bloom for glowing pieces, ACES tone mapping with a grade and vignette (`scene.grade`), contrast-adaptive sharpening, and
  context-loss recovery. `sculpt.js` sweeps smooth tubes along a curve (tails, wire, antlers, stems) for the toy kit. `post-pipeline.js` also holds the adaptive pacing: when frames run late for a while the
  resolution steps down (and on weak devices shadow size and MSAA after it), and back up when frames are on time.
- **`src/sound/`**: `audio.js` (buses and the mix: music about 4 dB over the room, make-up gain and a limiter for
  about -20 LUFS; the three banks, table sound effects, the lantern's flame, each land's night air with a cricket or a gust and the
  far-off chimes of other lanterns now and then, and its weather,
  which only blows during a Guardian duel and swells in its second phase; a Hushed duel pulls the music back, and big
  table moments duck it for a breath through the `DUCK` table) and
  `music.js` (a look-ahead scheduler that plays the scores live on the sampled instruments in the form A B A' C, with
  night arrangements, a Guardian's second-phase layers and crossfades; each land has its own road and campfire
  tunes; the duel scores sit lower, under the table sounds). The `*-bank.js` modules are generated region tables for the banks.
- **`src/ui/`**: storybook pages and choices (`screens.js`, with the ink headpieces of `vignettes.js`), the duel HUD, card reader, Old Moth's tips and the
  Wayfarer's paper slips (`hud.js`), the performance overlay and the turn-your-device card shown when a screen is held
  upright (`orientation.js`: the game is played in landscape).

Keep gameplay randomness in the seeded rules and journey. Cosmetic randomness (sway, flicker, drift) belongs in the
table and sound code.

## Testing a duel directly

Add `?duel=<encounter id>` to the address (for example `http://localhost:8124/?duel=blossomStag`) to sit straight
down at that duel with the starting deck. It plays on a scratch save in memory (your settings are borrowed, nothing is
written back), so testing never touches a real journey. Encounter ids are in `src/content/encounters.js`. In the
browser console,
`window.__lanternfolk` exposes the save, the table, the map, the duel in progress and the audio for inspection.
`npm run sim` plays hundreds of duels with the autoplayer and prints win rates per encounter and deck.

## Verification

Run `npm run check` before every pull request. [Testing](TESTING.md) lists what each test covers. Screenshots and
experiments belong in the ignored `work/` folder. `LF_RENDERER=auto` (the default) prefers the GPU and allows
software fallback for the browser test; `gpu` requires hardware drawing and `swiftshader` forces software drawing.
`LF_NO_MINIFY=1 npm run build` builds an unminified bundle for debugging.

## Release identity and offline updates

`package.json` owns the version and `lanternfolk.build`. `build.js` puts both into the bundle, the HTML, the build
metadata (`src/build-info.json` is its template) and the service worker. Bundle and stylesheet names carry a content
hash, and the worker's snapshot identity also covers the HTML, every public asset and the release metadata, so
changed content always installs a new snapshot.

Every URL the game uses is relative, so the same `dist/` works at any address. The worker's scope is the folder it is
served from and its cache names include that scope, so two deployments on one origin never touch each other's
caches. It keeps the current and the previous complete snapshot, rejects incomplete or mixed installs, and tells the
page when a new version is ready (it opens next time). Old Riftline caches are removed when it activates.

For a release, update `version` and `lanternfolk.build` in `package.json`, run `npm install` to sync
`package-lock.json`, and run `npm run check`.

## Deployment

`.github/workflows/test.yml` runs `npm run check` on pull requests. `.github/workflows/pages.yml` runs the unit tests,
builds and deploys `dist/` to GitHub Pages when `main` changes; Pages must use GitHub Actions as its source. After a
deployment, compare the published `build-info.json` with the version, build id and asset identity of the local
build.

### Moving the game to a new address

Saves live in `localStorage`, which belongs to the origin (`https://anton037.github.io`), not to the path, so
renaming the repository (and with it the Pages path) keeps every save. Players who open the old address need a page
there that sends them on and retires the old service worker: `tools/old-address/` holds that page and worker and
explains how to publish them.
