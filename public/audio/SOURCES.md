# Riftline audio

Riftline ships three offline-cached CC0 acoustic audio banks:

## 1. Foley & material bank (`public/audio/physical-bank.wav`)

All 29 mono 22,050 Hz acoustic transients in `physical-bank.wav` are built from trimmed, normalized CC0 recordings stored in `tools/audio-sources/` so the bank can be rebuilt offline with `python3 tools/build-audio-bank.py` (which also updates `src/audio/source-bank.js`).

Sources (all CC0 1.0 Universal):

- **Kenney Impact Sounds** (`https://kenney.nl/assets/impact-sounds`): footsteps on concrete, snow, grass, wood, and carpet; metal, glass, stone/mining, plate, bell, wood, punch, and soft impacts.
- **Kenney RPG Audio** (`https://kenney.nl/assets/rpg-audio`): mechanical clicks & latches, blade draws & slices, metal pot and timber door impacts.
- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** (`https://github.com/sgossner/VSCO-2-CE`): brake drum hammer, wooden log drum, conga, timpani, and triangle shimmer.

## 2. Multi-sampled acoustic orchestra & groove percussion (`public/audio/instruments.mp3`)

A 44,100 Hz mono MP3 bank of 50 pitch-verified melodic multi-samples (across all 16 score instruments: `harp`, `marimba`, `celesta`, `kalimba`, `ceramic`, `brass`, `bow`, `reed`, `bass`, `flute`, `oboe`, `bassoon`, `trumpet`, `tuba`, `violin`, `pizz`) plus 18 acoustic groove & chamber percussion hits (`kick` Timpani, `bdrum` Bass Drum, `tumba`, `conga`, `rim` Woodblock, `shaker` Maraca, `claves`, `tamb` Tambourine, `anvil` Brake Drum, `taiko` and `taikoHand` large ethnic drum, `gong`, `snare`, `bongo`, `logdrum` slit drum, `swell` suspended-cymbal roll, `triangle`, `bells`), built with `python3 tools/build-instruments.py` (which generates `src/audio/instrument-bank.js`).

Source (CC0 1.0 Universal):

- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** — recorded by Sam Gossner & Simon Dalzell:
  - Concert Harp (`Strings/Harp`)
  - Contrabass Pizzicato (`Strings/Contrabass/Pizz`)
  - Rosewood Marimba (`Percussion/Marimba`)
  - Glockenspiel (`Percussion/Glock`)
  - Xylophone (`Percussion/Xylo`)
  - Upright Piano (`Keys/Upright Nr1`)
  - French Horn (`Brass/F Horn/sus`)
  - Cello & Viola Sections (`Strings/Cello Section/susvib`, `Strings/Viola Section/susvib`)
  - Clarinet & Flute (`Woodwinds/Clarinet/susLong`, `Woodwinds/Flute/susvib`)
  - Flute, Oboe, Bassoon (`Woodwinds/`), Trumpet, Tuba (`Brass/`), Solo Violin and Violin Pizzicato (`Strings/`)
  - Timpani, Bass Drum, Tumba, Conga, Woodblock, Maraca, Claves, Tambourine, Brake Drum (`Percussion/`)
  - VSCO 1 legacy percussion included in the same CC0 repository: large ethnic drum (mallet and hand), gong, snare, high bongo, slit drum, suspended-cymbal roll, triangle and bells

## 3. Ambient soundscape, studio string pad & nature accents (`public/audio/ambience.mp3`)

A 44,100 Hz mono 96 kbps MP3 bank built with `python3 tools/build-ambience.py` (which generates `src/audio/ambience-bank.js`) and played via `src/audio/ambience-sampler.js`, `src/audio/beds.js`, and `src/audio/physical-voices.js`.

Sources (all CC0 1.0 Universal):

- **Six seamless biome room-tone loops & spatial marsh water** (OpenGameArt.org):
  - **Storm Court**: `park_ambience_wind.wav` (hushed twilight breeze)
  - **Snow Ridge**: `wind woosh loop.ogg` (alpine ridge wind, swelling near cliff edges & ice)
  - **Moss Bog**: `park_ambience_wind.wav` (damp twilight marsh air) + `VistulaShort.mp3` (soft marsh water near acid pools & banks)
  - **Ember Hill**: `fire.wav` (hearth & kiln crackling fire, surging near lava & molten perimeter)
  - **Sun Dunes**: `wind1.wav` (warm desert wind, intensifying dramatically near Dust Devils)
  - **Star Hall**: `dungeon_ambient_1.ogg` (deep resonant observatory air, swelling near warp portals & void)
- **Studio acoustic string music bed** (VSCO-2-CE):
  - `Strings/Cello Section/susvib` + `Strings/Viola Section/susvib` blended into a seamless C3+G3 fifth-drone pad pitched to each biome's key.
- **Spatial wildlife & weather accents** (OpenGameArt.org):
  - `birds-isaiah658_0.ogg` (woodland songbird), `croak_01_0.mp3` & `ribbit_01.mp3` (marsh frogs), `water drops.mp3` (raindrops & water drips), `cricketsounds090613.wav` (evening crickets), and `wind woosh loop.ogg` (natural wind gusts).

Moss Bog uses the existing river recording as distant water that grows louder near the banks.
Ember Hill and Sun Dunes use excerpts from their own ambience loops for cinder gusts and dust rushes.

All music arrangements (Title, 6 Biomes Fight/Boss, Victory, and Defeat), chimes, room-tone beds, dynamic proximity-reactive spatial loops, harmonic string pads, and biome soundscapes play these banks locally and offline via Web Audio (`src/audio/instrument-sampler.js`, `src/audio/ambience-sampler.js`, `src/audio/beds.js`, `src/audio/physical-voices.js`, `src/audio/voice-pool.js`, and `src/audio/score.js`).
