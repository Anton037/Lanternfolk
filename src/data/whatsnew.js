// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.6.2",
    title: "Unique menu music, biome floor rework, 120 FPS mobile tuning, and Android fullscreen",
    items: [
      "Composed a cozy G Major acoustic Home Menu theme distinct from Lantern Yard, and paused combat music cleanly on wave clear before resuming on the next wave.",
      "Removed the separate Ambient slider so Settings stays focused on Master, Effects, and Music while keeping balanced biome ambiences automatically audible whenever sound is on.",
      "Reworked Sun Dunes into pure sunlit desert sand and sandstone, cleared courtyard rain puddles in Lantern Yard (keeping the calm outer canal river), and smoothed Star Hall tile seams.",
      "Boosted 120 FPS mobile smoothness with packed HDR buffers, 60 Hz shadow cadence at 120 Hz, and a lighter 2D overlay canvas, plus added a Fullscreen toggle for Android browsers.",
    ],
  },
  {
    version: "5.6.1",
    title: "Dynamic biome ambience, victory & defeat music, sharper resolution, and clearer teleports",
    items: [
      "Replaced persistent noisy water and background hiss with whisper-soft air and dynamic proximity-reactive ambience across all six biomes — including river flow near Lantern Yard's outer edges and intensifying wind near Sun Dunes Dust Devils.",
      "Added dedicated Victory and Defeat acoustic music themes for end-of-run screens, plus an unmistakable wave-clear chime and golden lantern celebration pulse.",
      "Added departure/arrival rings, warp streaks, underground tremor rings, and leap shadows so enemy teleports, burrows, phase-glides, and boss dives are always clear to read.",
      "Raised desktop and mobile rendering resolution and added Contrast Adaptive Sharpening (CAS) with smart MSAA skipping for crisp visuals at smooth frame rates.",
      "Locked phones and tablets to landscape-only play with zero rendering behind the rotate prompt, and stripped all pre-5.x save migration code and stale internal names.",
    ],
  },
  {
    version: "5.6.0",
    title: "Crisp architectural UI and groove-driven acoustic biome music",
    items: [
      "Redesigned the HUD, ability tiles, cards, and menus with squared-with-soft-corners framing and a lighter top bar so the arena stays front and center.",
      "Rewrote all seven musical themes (Title and all six biomes, fight and Guardian boss) in cohesive single-key progressions with authored 4-bar melodies and steady rhythmic grooves.",
      "Added CC0 VSCO-2-CE Contrabass Pizzicato and five acoustic groove percussion instruments (bass drum, tumba, woodblock rim, shaker, and forge anvil) to the offline instrument bank.",
    ],
  },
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
      "Every biome now plays a genuine seamless CC0 field recording underneath the music: twilight breeze, alpine wind, marsh air, forge fire, desert wind, and deep observatory air.",
      "Blended 10 seamless CC0 Poly Haven material and roughness maps into the terrain and surface atlases for richer stone, snow, moss, volcanic rock, sand, marble, metal, and wood grain.",
      "Refined silhouettes, figure-ground contrast, and animated rigs for Frost Skater, Cinder Slinger, Sand Scarab, Sun Lancer, and Astral Orb.",
    ],
  },
];
