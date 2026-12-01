# Riftline audio

The first 25 mono acoustic transients in `physical-bank.wav` were synthesized for Riftline using warm
handcrafted modal resonances and tactile surface foley (felted kalimba, rosewood marimba, glazed
celesta bells, antique brass, clay hand-drums, rain-slicked slate, powdery snow, glacier ice skates,
mossy bog squelch, astral obsidian chimes, volcanic cinder crunch, desert sand-glass and reeds). The
source is `tools/build-audio-bank.py`, which also generates the clip offsets in
`src/audio/source-bank.js`. Run it with Python 3 to rebuild the 22,050 Hz, 16-bit PCM bank.

The bank also includes four edited CC0 recordings from [Kenney Impact Sounds](https://kenney.nl/assets/impact-sounds).
The source filenames below refer to the [CC0 Sounds mirror](https://cc0-sounds.exi.software/collection/kenney_impactsounds/).
The mono, filtered and faded inputs are kept in `tools/audio-sources/` so the bank can be rebuilt offline.

| Bank clip | Kenney source | Riftline use |
| --- | --- | --- |
| `foley_metal` | `impactMetal_light_002.ogg` | Guard blocks |
| `foley_glass` | `impactGlass_light_002.ogg` | Shield and armor deflections |
| `foley_wood` | `impactWood_light_001.ogg` | Light hits on organic enemies |
| `foley_heavy` | `impactWood_heavy_002.ogg` | Heavy weapon hits |

Weapon, impact, interface and environmental voices combine the bank with warm modal synthesis and
musical UI/reward chimes in `src/audio/physical-voices.js` and `src/audio/sound.js`. The title,
biome and boss scores are composed and synthesized in `src/audio/score.js`, with spatial biome
soundscapes in `src/audio/place.js`. The game plays these assets locally and offline.
