// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.8.0",
    title: "Tougher Guardians, boss music and a polish pass",
    items: [
      "Guardians have far more health, and burning and beam-skinned enemies now apply their effects.",
      "Every Guardian has its own boss theme, a refreshed design, and an arena that stirs with weather in later phases.",
      "Boss ground attacks always warn for at least 0.45 s, warnings look the same in every area, and off-screen windups show an arrow at the screen edge.",
      "Heavy hits send a shockwave through the screen, each area has its own colour grade, and Android phones vibrate on big moments.",
      "Snow Ridge and Storm Court shadows now fall into view, water has a flat surface with a sun glint, and the mix is louder and clearer.",
      "Dashing off ice keeps 60% of its speed, the Forge shows the true Workshop cost, and phone layouts no longer cut off buttons.",
      "Light Armor no longer reduces hazard damage twice, and Continue no longer starts a fresh run after another tab ended it.",
    ],
  },
  {
    version: "5.7.1",
    title: "Status markers on healthy enemies",
    items: ["Status markers now appear the moment an effect lands, even on an enemy that has not been hit yet."],
  },
  {
    version: "5.7.0",
    title: "Clearer hazards and combat feedback",
    items: [
      "Moss Bog acid and Snow Ridge ice now start exactly at the shoreline you see, and temporary pools show their full size until they fade.",
      "Each enemy status has its own marker shape, Healing Stones favour wounded allies, and screen readers announce when abilities are ready.",
      "The Keeper’s glow sits on the ground, teleports land the same way in every direction, and dash and burrow dust looks the same at any frame rate.",
      "Sounds no longer go missing after a slow load, the marsh has a distant river, and desert and ember gusts each sound different.",
      "Arena props and moving models now cast sun shadows in all six areas.",
      "Arena textures use less memory, and the Sand Dragon’s tail runs more smoothly.",
    ],
  },
  {
    version: "5.6.9",
    title: "Steady light shafts and grounded glows",
    items: [
      "Light shafts in all six areas now stay in place as the camera moves, fade softly around scenery and carry drifting dust.",
      "The Home plinth and boss glows sit on their surfaces, and floating particles spread evenly near the arena edges.",
    ],
  },
  {
    version: "5.6.8",
    title: "Natural shorelines, richer light and lively areas",
    items: [
      "Light rays and dust are clearer in every area, with twice as many snowflakes, fireflies, spores, embers, stardust, sparks and sand wisps.",
      "Shards are now faceted crystal clusters that trail towards you, and Medkits and Spinning Blades have a brass-and-crystal look.",
      "Bogs, lava pools, dust devils and scorch marks have natural edges, with boulders, lily pads, ferns, mushrooms and snowdrifts along shores and arena rims.",
      "Every area reacts to you: ice spray on Snow Ridge, fireflies that scatter as you dash in Moss Bog, sparks in Storm Court, sand pull in Sun Dunes, rim embers in Ember Hill and starlight by the Star Hall portals.",
    ],
  },
];
