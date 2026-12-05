# Lanternfolk audio

Lanternfolk ships three offline-cached sound banks. Every recording in them is CC0 1.0 Universal
(https://creativecommons.org/publicdomain/zero/1.0/); the music itself is composed live in `src/sound/music.js`
from the instrument bank (score data in `src/content/music.js`).

## 1. Table foley (`public/audio/foley.wav`)

12 mono 22,050 Hz transients for the cards, the board, the brass dish, the day/night dial, the shadow puppets and a
Guardian sitting down. Built with `python3 tools/build-foley.py` from the trimmed, normalized recordings in
`tools/audio-sources/` (the script also writes `src/sound/foley-bank.js`).

- **Kenney Impact Sounds** (https://kenney.nl/assets/impact-sounds): plate, glass/ceramic, soft and heavy impacts.
- **Kenney RPG Audio** (https://kenney.nl/assets/rpg-audio): clicks, latches and wooden knocks.
- **Versilian Studios Chamber Orchestra 2 Community Edition (VSCO-2-CE)** (https://github.com/sgossner/VSCO-2-CE),
  recorded by Sam Gossner & Simon Dalzell: brake drum, log drum and triangle strikes.

## 2. Instruments and hand percussion (`public/audio/instruments.mp3`)

A 44,100 Hz mono MP3 of pitch-verified multi-samples for the 16 score instruments (`harp`, `marimba`, `celesta`,
`kalimba`, `ceramic`, `brass`, `bow`, `reed`, `bass`, `flute`, `oboe`, `bassoon`, `trumpet`, `tuba`, `violin`,
`pizz`) and 14 percussion hits (`kick`, `tumba`, `conga`, `shaker`, `claves`, `tamb`, `anvil`, `taiko`,
`taikoHand`, `gong`, `snare`, `bongo`, `swell`, `triangle`). Regions are in `src/sound/instrument-bank.js`;
`node tools/pack-audio.mjs` repacks the file to exactly the regions the game uses.

Source: **VSCO-2-CE** (and the VSCO 1 percussion in the same CC0 repository): Concert Harp, Contrabass Pizzicato,
Rosewood Marimba, Glockenspiel, Xylophone, Upright Piano, French Horn, Cello and Viola Sections, Clarinet, Flute,
Oboe, Bassoon, Trumpet, Tuba, Solo Violin and Violin Pizzicato; Timpani, Tumba, Conga, Maraca, Claves, Tambourine,
Brake Drum, large ethnic drum (mallet and hand), gong, snare, high bongo, suspended-cymbal roll and triangle.

## 3. The room (`public/audio/room.mp3`)

A 44,100 Hz mono MP3 with the fire in the tent's lantern stove, a sustained string pad, the land outside the tent
flap (a long base loop, a detail loop of another length so the mix only repeats after minutes, an optional early
layer and the Guardian's weather) and three short accents. Regions are in `src/sound/room-bank.js`;
`node tools/pack-audio.mjs` repacks it.

Sources (OpenGameArt.org unless noted):

- **Fire**: `fire.wav` (Fireplace Sound Loop).
- **String pad**: VSCO-2-CE `Strings/Cello Section/susvib` + `Strings/Viola Section/susvib`, a C3+G3 fifth.
- **Blossom Meadow**: `park_ambience_wind.wav`, `park_ambience_river.wav` and `park_ambience_birds.wav` (Park
  Ambiences); `amb_rain_loop_1.wav` (Rain Loop 1) for the Guardian's spring shower.
- **Snow Ridge**: `wind3.wav` and `wind5.wav` (wind1 pack); `storm_arwen_2022.mp3` for the blizzard.
- **Accents**: `birds-isaiah658_0.ogg` (a songbird), `wind woosh loop.ogg` (a gust), `cricketsounds090613.wav`
  (a cricket).

New recordings can be prepared with `python3 tools/prep-audio.py` (see `docs/ASSET_PIPELINE.md`).
