# Papertale audio

Papertale ships three offline-cached sound banks. Every recording in them is CC0 1.0 Universal
(https://creativecommons.org/publicdomain/zero/1.0/); the music itself is composed live in `src/audio/music.js`
from the instrument bank (score data in `src/audio/songs.js`), and most sound effects are layered in
`src/audio/sfx.js` from these banks and synthesized noise.

## 1. Foley (`public/audio/foley.wav`)

39 mono 44,100 Hz transients. Ten are recordings (landings, blows, parries, cracked paper, ice, the Hare's stomp
and the arena gate), kept at their 22,050 Hz source rate and upsampled when the bank is built. The other 29 are
takes made for Papertale by `tools/synth-foley.py` from shaped noise and damped resonances (footsteps on paper,
grass, snow, rock and card planks, the menu's pencil ticks, the blade's snip and the slap of a blow), several of
each so repeats vary; they are original and dedicated to the public domain under CC0 like the rest of the bank.
Built with `python3 tools/build-foley.py` from `tools/audio-sources/` (the script also writes
`src/audio/foley-bank.js`).

- **Kenney Impact Sounds** (https://kenney.nl/assets/impact-sounds): plate, glass/ceramic, soft and heavy impacts.
- **Kenney RPG Audio** (https://kenney.nl/assets/rpg-audio): clicks, latches and wooden knocks.
- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** (https://github.com/sgossner/VSCO-2-CE),
  recorded by Sam Gossner & Simon Dalzell: brake drum, log drum and triangle strikes.

## 2. Instruments and hand percussion (`public/audio/instruments.mp3`)

A 44,100 Hz mono MP3 of pitch-verified multi-samples for the 16 score instruments (`harp`, `marimba`, `celesta`,
`kalimba`, `ceramic`, `brass`, `bow`, `reed`, `bass`, `flute`, `oboe`, `bassoon`, `trumpet`, `tuba`, `violin`,
`pizz`) and 14 percussion hits (`kick`, `tumba`, `conga`, `shaker`, `claves`, `tamb`, `anvil`, `taiko`,
`taikoHand`, `gong`, `snare`, `bongo`, `swell`, `triangle`). Regions are in `src/audio/instrument-bank.js`;
`node tools/pack-audio.mjs` repacks the file to exactly the regions the game uses.

Source: **VSCO-2-CE** (and the VSCO 1 percussion in the same CC0 repository): Concert Harp, Contrabass Pizzicato,
Rosewood Marimba, Glockenspiel, Xylophone, Upright Piano, French Horn, Cello and Viola Sections, Clarinet, Flute,
Oboe, Bassoon, Trumpet, Tuba, Solo Violin and Violin Pizzicato; Timpani, Tumba, Conga, Maraca, Claves, Tambourine,
Brake Drum, large ethnic drum (mallet and hand), gong, snare, high bongo, suspended-cymbal roll and triangle.

## 3. The lands (`public/audio/ambience.mp3`)

A 44,100 Hz mono MP3 with each land's ambience (a long base loop, a detail loop of another length so the mix only
repeats after minutes, an optional early layer and the land's weather) and three short accents. Lantern Pond uses
the park loops (wind, river and birds), Snow Ridge the ridge winds. Regions are in `src/audio/ambience-bank.js`;
`node tools/pack-audio.mjs` repacks it.

Sources (OpenGameArt.org unless noted):

- **Lantern Pond** (the `lanternPond` region): `park_ambience_wind.wav`, `park_ambience_river.wav` and
  `park_ambience_birds.wav` (Park Ambiences); `amb_rain_loop_1.wav` (Rain Loop 1) for the weather layer.
- **Snow Ridge** (`snowRidge`): `wind3.wav` and `wind5.wav` (wind1 pack); `storm_arwen_2022.mp3` for the gusts.
- **Accents**: `birds-isaiah658_0.ogg` (a songbird), `wind woosh loop.ogg` (a gust), `cricketsounds090613.wav`
  (a cricket, at dusk on the pond, where the birds go quiet).

New recordings can be prepared with `python3 tools/prep-audio.py` (see `docs/ASSET_PIPELINE.md`).
