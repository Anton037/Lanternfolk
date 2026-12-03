// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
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
  {
    version: "5.6.3",
    title: "Reworked silhouettes and sharper dioramas",
    items: [
      "Read Guardians by their new silhouettes and phase changes, and spot reworked enemies across Storm Court, Snow Ridge, Moss Bog, and Star Hall.",
      "See finer ground and model detail with higher scene resolution on phones and desktop and better anti-aliasing selection for each GPU.",
    ],
  },
  {
    version: "5.6.2",
    title: "Unique menu music, biome floor rework, 120 FPS mobile tuning, and Android fullscreen",
    items: [
      "Composed a cozy G Major acoustic Home Menu theme distinct from Storm Court, and paused combat music cleanly on wave clear before resuming on the next wave.",
      "Removed the separate Ambient slider so Settings stays focused on Master, Effects, and Music while keeping balanced biome ambiences automatically audible whenever sound is on.",
      "Reworked Sun Dunes into pure sunlit desert sand and sandstone and smoothed Star Hall tile seams.",
      "Boosted 120 FPS mobile smoothness with packed HDR buffers, 60 Hz shadow cadence at 120 Hz, and a lighter 2D overlay canvas, plus added a Fullscreen toggle for Android browsers.",
    ],
  },
];
