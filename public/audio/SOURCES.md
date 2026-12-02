# Riftline audio

Riftline ships two offline-cached CC0 acoustic audio banks:

## 1. Foley & material bank (`public/audio/physical-bank.wav`)

All 29 mono 22,050 Hz acoustic transients in `physical-bank.wav` are built from trimmed, normalized CC0 recordings stored in `tools/audio-sources/` so the bank can be rebuilt offline with `python3 tools/build-audio-bank.py` (which also updates `src/audio/source-bank.js`).

Sources (all CC0 1.0 Universal):
- **Kenney Impact Sounds** (`https://kenney.nl/assets/impact-sounds`): footsteps on concrete, snow, grass, wood, and carpet; metal, glass, stone/mining, plate, bell, wood, punch, and soft impacts.
- **Kenney RPG Audio** (`https://kenney.nl/assets/rpg-audio`): mechanical clicks & latches, blade draws & slices, metal pot and timber door impacts.
- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** (`https://github.com/sgossner/VSCO-2-CE`): brake drum hammer, wooden log drum, conga, timpani, and triangle shimmer.

## 2. Multi-sampled acoustic orchestra & chamber percussion (`public/audio/instruments.mp3`)

A 44,100 Hz mono MP3 bank of 26 pitch-verified melodic multi-samples (across all 8 score instruments: `harp`, `marimba`, `celesta`, `kalimba`, `ceramic`, `brass`, `bow`, `reed`) plus 4 acoustic chamber percussion hits (`kick` Timpani, `conga`, `claves`, `tamb`), built with `python3 tools/build-instruments.py` (which generates `src/audio/instrument-bank.js`).

Source (CC0 1.0 Universal):
- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** — recorded by Sam Gossner & Simon Dalzell:
  - Concert Harp (`Strings/Harp`)
  - Rosewood Marimba (`Percussion/Marimba`)
  - Glockenspiel (`Percussion/Glock`)
  - Xylophone (`Percussion/Xylo`)
  - Upright Piano (`Keys/Upright Nr1`)
  - French Horn (`Brass/F Horn/sus`)
  - Cello & Viola Sections (`Strings/Cello Section/susvib`, `Strings/Viola Section/susvib`)
  - Clarinet & Flute (`Woodwinds/Clarinet/susLong`, `Woodwinds/Flute/susvib`)
  - Timpani, Conga, Claves, Tambourine (`Percussion/`)

All music arrangements, chimes, and spatial biome soundscapes play these banks locally and offline via Web Audio (`src/audio/instrument-sampler.js`, `src/audio/physical-voices.js`, `src/audio/voice-pool.js`, and `src/audio/score.js`).
