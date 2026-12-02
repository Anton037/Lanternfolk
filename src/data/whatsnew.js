// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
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
  {
    version: "5.4.8",
    title: "Wave events worth chasing",
    items: [
      "Light the Lantern Festival route for shards and Fire Burst, with a hull repair for lighting every lantern.",
      "Snow Wind ice refills dashes, and Sandstorm whirlwinds can be dispersed for rewards.",
      "Firefly nectar repairs hull and boosts speed through mud. Star Paths reward warps with faster fire and stronger warped shots.",
      "Hot Wind makes Fire Burst charge faster and reach farther. Falling Stars hit wider and drop more shards.",
      "Gold Carts glide over obstacles, offer a bigger jackpot, and can leave without holding up a wave.",
      "Lethal burns end attacks on time, beams follow changing cover, and landings sound like the ground underneath them.",
      "Crystal Towers have split prism emitters. Chip damage has gentler feedback, and Second Chance has its own sound.",
    ],
  },
];
