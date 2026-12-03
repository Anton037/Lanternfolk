// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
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
  {
    version: "5.6.5",
    title: "Storm Warden & electric roster, sun-synced light shafts, and sharper full-speed controls",
    items: [
      "Always move at full speed as soon as the touch stick leaves the center deadzone, with snappier aim-stick response, cursor/aim-directed stationary dashes, and precision Gravity Bell targeting.",
      "Reworked Storm Court's boss into the Storm Warden (with its electric Arc Cage reward) and rethemed all five Storm Court enemies into Spark Moths, Coil Walkers, Volt Gunners, Thunder Mortars, and Storm Carriers.",
      "Added single-draw-call sun-synced diagonal light shafts with drifting dust motes across all six biomes, plus zero-cost drifting overhead cloud/canopy shadows, animated floor glints, and crisper soft-ground footprints and dash scuffs.",
      "Silenced post-clear ability deny buzzers, removed +0 HP full-health heal bursts, and made raising any volume slider automatically unmute audio.",
    ],
  },
  {
    version: "5.6.4",
    title: "Storm Court elemental rework, living shadows, and calibrated biome ambience",
    items: [
      "Reworked Biome 1 into Storm Court — a high-altitude storm-slate lightning terrace with copper grounding conduits, lightning-rod pylons, a grand arc gantry, storm dynamo, weather vane, and distant sky lightning flashes.",
      "Added slowly turning sun/moon lighting so arena shadows gently sweep over time, plus bob-reactive ground shadows under shards, medkits, and orbiting blades.",
      "Calibrated ambient sound volumes across all six biomes so lava lakes, Dust Devil wind, storm cliffs, alpine wind, marsh water, and astral portals are clearly audible without becoming fatiguing.",
    ],
  },
];
