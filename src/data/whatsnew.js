// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.7.0",
    title: "Clearer hazards and combat feedback",
    items: [
      "Moss Bog and Snow Ridge now use their visible shorelines for acid and ice contact, and temporary pools show their full active area until they expire.",
      "Enemy status markers use distinct shapes, Healing Stones favor wounded allies, and ability buttons expose readiness to screen readers.",
      "The Keeper’s glow follows the ground, teleports snap consistently in every direction, and dash and burrow particles hold their density across frame rates.",
      "Audio samples recover after interrupted loads, the marsh has a quieter distant river layer, and desert and ember gusts have distinct sounds.",
      "Solid arena props and moving models now cast sun shadows across the visible floor and scenery in all six biomes.",
      "The surface atlas is smaller, and the Sand Dragon tail follows its trail without allocating a new point every time it moves.",
    ],
  },
  {
    version: "5.6.9",
    title: "Stable light shafts and grounded glows",
    items: [
      "Rebuilt the light shafts in all six biomes so they stay anchored as the camera moves, fade softly around scenery, and carry drifting dust in 3D.",
      "Anchored the Home plinth and Guardian glows to their surfaces and spread ambient particles evenly near arena edges.",
    ],
  },
  {
    version: "5.6.8",
    title: "Organic biome shorelines, richer light shafts & motes, jewel pickups, and biome reactivity",
    items: [
      "Made volumetric light rays and dancing dust motes clearer across every biome and doubled GPU-driven multi-layered airborne particles (snowflakes, fireflies, spores, embers, stardust, static sparks, and sand wisps).",
      "Rebuilt Shards into faceted 3-crystal gem clusters with metallic collars, dynamic tilt precession, and magnetic pull comet trails, and upgraded Medkits and Orbit Blades into handcrafted brass-and-crystal relics.",
      "Replaced clean circular swamp bogs, lava burn pools, dust devil skirts, and star-shaped combat scars with irregular organic shorelines, shoreline-hugging mossy boulders, lily pads, glacier shards, natural outer fjord/lagoon/moat banks, grid-free snow & moss floors, and sculpted perimeter snowdrifts, ferns, mushrooms, basalt chunks, and desert boulders.",
      "Added playful interactive environment reactions in every biome: ice-shaving skate sprays on Snow Ridge, lantern-circling fireflies that scatter on dashes in Moss Bog, static conduit sparks & cover arcs in Storm Court, swirling Dust Devil sand pull in Sun Dunes, molten rim embers in Ember Hill, and portal-bound starlight motes & spatial proximity sounds in Star Hall.",
    ],
  },
  {
    version: "5.6.7",
    title: "Seamless boss-wave music, natural biome light shafts, and grounded surface realism",
    items: [
      "Silenced regular combat music on boss waves before the Guardian appears and after it falls so boss themes enter cleanly out of tense biome ambience with no harsh transition.",
      "Anchored softer, wider volumetric light shafts to natural environmental sources in each biome (Moss Bog canopy trees, Star Hall observatory oculus, Storm Court cloud breaks, and sun-side cliffs/ruins).",
      "Removed fake painted water and the floating boardwalk from Moss Bog, removed fake painted ice patches from Snow Ridge snow, recessed Ember Hill floor fissures, and kept edge dressing clear of pools, ice sheets, and portals.",
      "Reworked Storm Court's insulator cover and Star Hall's obsidian monolith bases, and made footprints and dash scuffs surface-accurate on snow, solid ice sheets, bog pools, sand, and stone.",
    ],
  },
  {
    version: "5.6.6",
    title: "Storm Court electric 3D overhaul and 120 FPS mobile GPU optimizations",
    items: [
      "Restyled all five Storm Court enemies, the Sparked variant crown and discharge rings, Storm Warden's volt-ring volleys, and Arc Cage lightning corridors into cohesive storm-slate, copper-coil, and electric-cyan visuals and audio.",
      "Boosted sustained 120 FPS mobile smoothness by capping 120 Hz Retina fill load, tightening high-refresh adaptive scaling so phones lock at 120 FPS instead of hovering near 100 FPS, and cutting fragment ALU across floor, light-shaft, and point-light shaders.",
    ],
  },
];
