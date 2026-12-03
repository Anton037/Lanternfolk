// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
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
  {
    version: "5.6.7",
    title: "Smoother boss music, natural light and grounded surfaces",
    items: [
      "Boss themes now start cleanly: the regular fight music fades before the boss arrives and stays quiet after it falls.",
      "Softer, wider light shafts come from real sources in each area, like the Moss Bog trees and the Star Hall oculus.",
      "Moss Bog loses its painted water and floating boardwalk, Snow Ridge its painted ice, and Ember Hill’s floor cracks now sink into the ground.",
      "Storm Court cover and Star Hall monoliths are reworked, and footprints and dash marks now match snow, ice, bog, sand and stone.",
    ],
  },
];
