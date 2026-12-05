# Riftline Asset Pipeline & External Tools Guide

This document describes how to set up the headless CLI asset tools, fetch keyless CC0 materials, prepare audio clips, and drop in externally created assets (from AI generators, DAWs, Blender, Krita, or Material Maker) so they build cleanly into Riftline.

## 1. One-Command Tool Setup (Fresh Machine / VM)

On Debian or Ubuntu, run this before using the asset build or prep scripts. The script uses `sudo apt-get`
for missing system tools and installs Python packages into the active Python environment.

```bash
bash tools/setup-asset-tools.sh
```

This installs `ffmpeg`, `sox`, `imagemagick`, and Python `pillow`, `numpy`, and `scipy`.
If you also need headless 3D mesh conversion/baking, pass `--with-blender`:

```bash
bash tools/setup-asset-tools.sh --with-blender
```

---

## 2. Textures & Painterly Atlases

Riftline's terrain, surface, and VFX atlases (`public/textures/*.webp`) are compiled by `python3 tools/build-art.py` from seamless source maps in `tools/texture-sources/`.
The surface atlas rounds independent data channels by at most one 8-bit value before lossless WebP encoding.

### Fetching Free CC0 PBR Materials (No Account Needed)

Use `tools/fetch-cc0-texture.py` to search and download CC0 textures from **Poly Haven** or **ambientCG**:

```bash
# Search Poly Haven or ambientCG
python3 tools/fetch-cc0-texture.py --source polyhaven --search terracotta
python3 tools/fetch-cc0-texture.py --source ambientcg --search moss

# Download and convert to 512x512 seamless WebP tiles in tools/texture-sources/
python3 tools/fetch-cc0-texture.py --source polyhaven --id terracotta_wall_01 --size 512
python3 tools/fetch-cc0-texture.py --source ambientcg --id Moss003 --name moss_stone --size 512
```

Then wire the new base name into `tools/build-art.py` and rebuild:

```bash
python3 tools/build-art.py
```

### External Texture & 2D Art Drop-In

- **Material Maker** / **Krita** / **Recraft** / **AI image generation**:
  - For PBR tile sources: export square seamless 512×512 (or 1024×1024) diffuse + roughness maps as `tools/texture-sources/<name>_diffuse.webp` and `tools/texture-sources/<name>_rough.webp`.
  - For UI cards, emblems, or VFX sprites: drop raw art into `work/` (gitignored) and pack or convert to WebP in `public/` while keeping the offline PWA cache lean.

---

## 3. Audio (Foley, Ambience, Instruments & Music)

Riftline ships three offline-cached audio banks:

1. `public/audio/physical-bank.wav` — 22,050 Hz mono foley (`python3 tools/build-audio-bank.py` from `tools/audio-sources/*.wav`)
2. `public/audio/ambience.mp3` — 44,100 Hz mono biome loops, river loop, string pad & accents (`python3 tools/build-ambience.py`)
3. `public/audio/instruments.mp3` — 44,100 Hz mono multi-sampled orchestra & groove percussion (`python3 tools/build-instruments.py`)

### Preparing Any Raw Audio Clip

Use `tools/prep-audio.py` on any `.wav`, `.mp3`, `.ogg`, `.flac`, or `.m4a` file (whether downloaded from **Freesound CC0**, **Sonniss GDC**, **OpenGameArt**, **Pianobook**, or generated via **MusicFX**, **Stable Audio**, or **ElevenLabs**):

```bash
# 1. Foley / impact / footstep -> 22,050 Hz mono WAV
python3 tools/prep-audio.py --mode foley work/raw_bell.mp3 --out work/brass_plate.wav

# 2. Seamless ambient/music loop -> 44,100 Hz mono equal-power crossfaded WAV
python3 tools/prep-audio.py --mode loop work/wind_raw.wav --out work/blossomMeadow.wav --dur 6.4 --xfade 1.0 --rms 0.11

# 3. Single-note instrument sample -> 44,100 Hz mono WAV + automatic pitch (Hz / note) detection
python3 tools/prep-audio.py --mode instrument work/felt_piano_c4.wav --out work/piano_c4.wav --rms 0.22
```

The prep commands process individual clips. To rebuild a bank, assemble its full source set first.
The foley builder reads the fixed `CLIP_NAMES` list from `tools/audio-sources/`. The ambience and instrument
builders expect the file names in their source lists in the directory passed to `--src`. When replacing
a source, check its sample rate and pitch, and update the builder's trim or loop settings as needed.

```bash
python3 tools/build-audio-bank.py
# or rebuild either bank from its complete source directory:
python3 tools/build-ambience.py --src work/ambience-sources/
python3 tools/build-instruments.py --src work/instrument-sources/
```

---

## 4. 3D Models & Props (Optional Future Workflow)

Riftline's current WebGL2 engine (`src/engine/`) builds procedural/sculpted geometry in `src/render/models/`.
If you create external `.glb` hero props in **Blender**, **KayKit / Quaternius / Kenney 3D (CC0)**, or **Tripo / Meshy**:

1. Drop raw `.glb` files into `work/` (gitignored).
2. Keep triangle counts diorama-lightweight (typically < 1,500–3,000 tris per prop) and bake textures to small WebP atlases.
3. Headless Blender (`bash tools/setup-asset-tools.sh --with-blender`) can be scripted to decimate, recenter origins, bake AO/diffuse, and export clean JSON/binary buffers or `.glb` assets.

---

## 5. Licensing & Verification Checklist

Before committing any new asset:

1. **Verify license:** Prefer **CC0 1.0** or cleared commercial rights. Avoid shipping non-commercial free-tier AI outputs if the game will be distributed commercially.
2. **Update credits:** Add new third-party textures/models/fonts to `public/THIRD-PARTY-NOTICES.txt` and audio sources to `public/audio/SOURCES.md`.
3. **Verify build & quality:**
   ```bash
   npm run check
   npm run audit:visual   # when textures/visuals change
   npm run verify:audio   # when audio banks or score change
   ```
