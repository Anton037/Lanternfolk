# Asset pipeline

How Lanternfolk's textures, icons and sound banks are made and rebuilt. Models are not files: every figure, the
Guardians, the Wayfarer, the Keeper's hands, the duel pieces and the table and its lantern are carved and hand-painted
wooden toys built in code with the toy kit (`src/art/toy-kit.js`: turned, cut and knob parts painted on a canvas
sheet; see docs/DEVELOPMENT.md), and card faces are painted on a canvas at runtime (`src/table/card-face.js`). A new
folk is a builder function in `src/table/folk/` keyed by its card's `model`; keep it about 1.1 units tall on its
stand, facing +x, and within 4,000 to 16,000 triangles.

## 1. Tools

On Debian or Ubuntu:

```bash
bash tools/setup-asset-tools.sh
```

It installs `ffmpeg` (with `sudo apt-get` if missing) and the Python packages `pillow` and `numpy` into the active
Python environment.

## 2. Surface atlas and app icons

`python3 tools/build-art.py` writes:

- `public/textures/surface-atlas.webp`: the painterly brushwork every cel-shaded material samples. One tile per
  finish: metal, cloth (a woven weave), organic, paper (laid paper tooth for card faces, the map and the puppet
  screen), wood and stone, ice and crystal. Each tile blends a seamless CC0 Poly Haven map from
  `tools/texture-sources/` with directional gouache strokes. `SURFACE_SPEC` in `src/engine/webgl2.js` maps finishes
  to tiles.
- the lantern app icons in `public/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`,
  `apple-touch-icon.png`, `favicon-48.png`).

To use another material map, fetch it as a seamless tile pair with `tools/fetch-cc0-texture.py` (Poly Haven and
ambientCG offer keyless CC0 APIs), name it in `make_surface_atlas()` and rebuild:

```bash
python3 tools/fetch-cc0-texture.py --source polyhaven --search terracotta
python3 tools/fetch-cc0-texture.py --source polyhaven --id terracotta_wall_01 --size 512
python3 tools/build-art.py
```

Hand-made tiles work the same way: square, seamless `tools/texture-sources/<name>_diffuse.webp` and
`<name>_rough.webp`.

## 3. Sound banks

| Bank                           | What it holds                                             | Rebuilt by                     |
| ------------------------------ | --------------------------------------------------------- | ------------------------------ |
| `public/audio/foley.wav`       | 12 table foley transients, 22,050 Hz mono                 | `python3 tools/build-foley.py` |
| `public/audio/instruments.mp3` | 16 sampled instruments and 14 percussion hits             | `node tools/pack-audio.mjs`    |
| `public/audio/room.mp3`        | the lantern's flame, a string pad, each land's night air, accents | `node tools/pack-audio.mjs room` |

Each bank has a generated region table in `src/sound/` (`foley-bank.js`, `instrument-bank.js`, `room-bank.js`); never
edit those by hand. The banks hold exactly what `src/sound/audio.js` and `src/sound/music.js` play. Where every
recording came from is in `public/audio/SOURCES.md`.

- **Foley**: the clip list is `CLIP_NAMES` in `tools/build-foley.py`; each clip is a prepared WAV in
  `tools/audio-sources/`.
- **Instruments and room**: `tools/pack-audio.mjs` cuts the regions named in its `KEEP` list out of the current
  packs, lays them end to end and re-encodes. To add a sound, prepare it, append it to the pack with ffmpeg, add its
  region to the bank module and list it in `KEEP`; to drop one, remove it from `KEEP`.

### Preparing a recording

`tools/prep-audio.py` turns any `.wav`, `.mp3`, `.ogg`, `.flac` or `.m4a` into the format a bank expects:

```bash
# a foley transient: 22,050 Hz mono WAV for tools/audio-sources/
python3 tools/prep-audio.py --mode foley work/raw_bell.mp3 --out tools/audio-sources/brass_plate.wav

# a seamless loop for the room (e.g. a new land's night air): 44,100 Hz mono, equal-power crossfade
python3 tools/prep-audio.py --mode loop work/wind_raw.wav --out work/new_land_base.wav --dur 17 --xfade 1.0 --rms 0.11

# a single instrument note: 44,100 Hz mono WAV, with its detected pitch printed for the region's rootHz
python3 tools/prep-audio.py --mode instrument work/felt_piano_c4.wav --out work/piano_c4.wav --rms 0.22
```

## 4. Before committing an asset

1. **License.** Prefer CC0 1.0 or cleared commercial rights.
2. **Credits.** Add fonts, textures and recordings to `public/THIRD-PARTY-NOTICES.txt`, and recordings to
   `public/audio/SOURCES.md`.
3. **Offline list.** A new file in `public/` that the game loads must be added to `FILES` in `src/sw.js`; the build
   fails if a listed file is missing.
4. **Check.** Run `npm run check`, then look at the game (see [Testing](TESTING.md)).
