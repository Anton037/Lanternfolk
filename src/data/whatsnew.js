// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.5.3",
    title: "Tighter 42-wave pacing, new Master Crafts, and acoustic & relief polish",
    items: [
      "Rebalanced late-run waves (25–42 and Endless): bounded swarm counts, lifted Star Hall finale intensity, and converted surplus budget into elite packs.",
      "Added three late-run Master Craft evolutions (Glacier Break, Astral Chorus, and Blight Bloom) and expanded core stat caps for full 42-wave builds.",
      "Upgraded the music harmonic bed to a real VSCO-2-CE cello & viola fifth-drone and replaced wildlife and weather accents (birdsong, frogs, raindrops, crickets, gusts) with CC0 field recordings.",
      "Added world-space surface relief lighting to arena floors so sunlight and dynamic combat point lights graze stone pavers, sand ripples, snow drifts, and volcanic rock.",
    ],
  },
  {
    version: "5.5.2",
    title: "Real biome ambiences, tactile materials, and enemy polish",
    items: [
      "Every biome now plays a genuine seamless CC0 field recording underneath the music: courtyard rain, alpine wind, marsh crickets, forge fire, desert wind, and deep observatory air.",
      "Blended 10 seamless CC0 Poly Haven material and roughness maps into the terrain and surface atlases for richer stone, snow, moss, volcanic rock, sand, marble, metal, and wood grain.",
      "Refined silhouettes, figure-ground contrast, and animated rigs for Frost Skater, Cinder Slinger, Sand Scarab, Sun Lancer, and Astral Orb.",
    ],
  },
  {
    version: "5.5.1",
    title: "Real acoustic instruments and recorded foley",
    items: [
      "Music and reward chimes now play real multi-sampled studio instruments (concert harp, rosewood marimba, glockenspiel, upright piano, French horn, cello & viola, clarinet, flute, and chamber percussion).",
      "Replaced all 25 synthesized foley transients with genuine CC0 material, weapon, impact, and footstep recordings.",
      "Upgraded room reverb to a warm stereo early-reflection chamber impulse response with natural high-frequency air damping.",
    ],
  },
  {
    version: "5.5.0",
    title: "Six-biome runs and distinct biome rosters",
    items: [
      "Normal runs now span all six areas across 42 waves: Lantern Yard first, the four wild regions in random order, and Star Hall as the finale before Endless.",
      "Every biome lasts 7 waves (with its Guardian on wave 7) and has its own 5 exclusive enemy types with zero overlap between biomes.",
      "Added six new area-native enemies: Lantern Moth, Frost Skater, Cinder Slinger, Sand Scarab, Sun Lancer, and Astral Orb.",
      "Removed wave events so every fight stays focused on each biome's own terrain, hazards, and foes.",
      "Biome hazards stay strictly in their home region, and the Endless Sand Winds mutator is now Swift Volleys.",
    ],
  },
  {
    version: "5.4.9",
    title: "Portal and combat fixes",
    items: [
      "Portals now boost the Ember Launcher's explosion as well as the shell impact.",
      "When a portal turns a Ring Blade, the return can hit enemies the blade already struck on its way out.",
      "Crowded shard drops combine at full value and leave room for spawn warnings.",
      "Damage and Guardian defeats stop when the Keeper's hull fails.",
    ],
  },
];
