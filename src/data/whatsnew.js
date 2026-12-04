// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.10.0",
    title: "Every area and Guardian sounds and looks like itself",
    items: [
      "Each area's music has its own key, mode, tempo, groove and instruments, from Storm Court's swung lo-fi beat to Sun Dunes' Hijaz caravan.",
      "Every Guardian has its own tempo, drum kit and enraged layer, announces itself with its own motif, and replays it when its phase changes.",
      "Seven new recorded instruments (flute, oboe, bassoon, trumpet, tuba, violin and pizzicato) and new drums such as taiko, gong, bongos and triangle.",
      "Arena floors are laid stone, snow, leaves and sand with real relief, and benches, tables, rocks and canopies show wood, stone, metal and cloth.",
      "Dust devils whirl grit and portals spiral star motes, and Storm Court's ground stands out more from its blue walls.",
      "Guardians have titles and a new boss bar in their own colour, and Journal milestones show their own icon and progress.",
    ],
  },
  {
    version: "5.9.0",
    title: "Omens on Hard and honest weapon numbers",
    items: [
      "Each Hard level awakens one more omen as a new area begins, so Hard 1 to 5 each play differently.",
      "Weapon cards show damage per second against one target and against a crowd, measured in real fights.",
    ],
  },
  {
    version: "5.8.1",
    title: "A tidier results screen",
    items: [
      "The results screen shows your best combo next to wave, time, kills and bosses, and drops the separate crits and dashes panel.",
    ],
  },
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
];
