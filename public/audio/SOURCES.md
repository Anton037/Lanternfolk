# Riftline audio

Riftline ships four offline-cached CC0 acoustic audio banks:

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

## 4. Layered biome soundscape & creature voices (`public/audio/soundscape.mp3`)

A 44,100 Hz mono 48 kbps MP3 bank built with `python3 tools/build-soundscape.py` (which generates `src/audio/soundscape-bank.js`) and played via `src/audio/soundscape.js`. Each biome has a long base loop, a detail loop of another length (so the room only repeats after minutes), an optional morning layer and a Guardian weather loop; 14 short creature voices follow.

Sources (all CC0 1.0 Universal, OpenGameArt.org):

- **Storm Court**: `park_ambience_wind.wav` + `park_ambience_birds.wav` (Park Ambiences), `storm_arwen_2022.mp3` (Storm Arwen 2022) gusts, `amb_rain_loop_1.wav` (Rain Loop 1) for the drizzle and the Guardian's rain
- **Snow Ridge**: `wind3.wav` and `wind5.wav` (wind1 pack), `storm_arwen_2022.mp3` blizzard
- **Moss Bog**: `swamp.ogg` (Swamp Environment Audio), `crickets-oneloop.mp3` (Crickets, loopable), `amb_morning.wav` (Morning Sounds), `water_boiling.ogg` (30 CC0 SFX Loops) for the spores
- **Ember Hill**: `fire.wav` (Fireplace Sound Loop), slowed `water_boiling.ogg` for lava, a low-passed `storm_arwen_2022.mp3` roar
- **Sun Dunes**: `wind1.wav`, `wind4.wav` and `wind2.wav` (wind1 pack)
- **Star Hall**: `dungeon_ambient_1.ogg` (Loopable Dungeon Ambience), `atmo.mp3` (Dripping Water Loop)
- **Creature voices**: `cute_*`, `bug_*`, `slime_*` and `burble_*` from 80 CC0 Creature SFX and 80 CC0 Creature SFX #2

## 5. Local object, footstep and splash sounds (`public/audio/local.mp3`)

A 44,100 Hz mono 64 kbps MP3 bank built with `python3 tools/build-local.py` (which generates `src/audio/local-bank.js`) and played via `src/audio/local.js`: looping sounds of single objects that follow the Lantern Keeper's distance to them, plus splashes, wading and sparks.

Sources (all CC0 1.0 Universal, OpenGameArt.org):

- **Bog pools, splashes and wading**: `splash_*`, `loop_water_02`, `loop_bubbles_*`, `bubble_02` from 40 CC0 water / splash / slime SFX (opengameart.org/content/40-cc0-water-splash-slime-sfx); `loop_bubbles_02` slowed down is Ember Hill's lava
- **Storm Court copper**: `crackleelectricityloop.wav` (Electricity Game Sound Pack) under a synthesised 100 Hz coil hum; `spark.wav` and `continuousspark.wav` (Electricity Sound Effects) for the little arcs
- **Braziers and lanterns**: `fire.wav` (Fireplace Sound Loop), brighter and closer than the biome bed
- **Glass spires, arches and dust devils**: `wind4.wav` (wind1 pack) through a narrow band-pass, so it whistles
- **Star Hall orrery**: `ticking_clock.wav` (Ticking clock, opengameart.org/content/ticking-clock)
- **Synthesised here**: the star monoliths' soft singing and the hiss of skates on ice
