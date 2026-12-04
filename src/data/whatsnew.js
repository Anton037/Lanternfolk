// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.16.0",
    title: "Arenas you can hear",
    items: [
      "Each biome now has its own long, layered soundscape that swells up in the quiet moments between waves.",
      "Morning birdsong fades as a biome goes on, and the wind picks up as its Guardian draws near.",
      "Guardian weather is heard as well as seen: rain, blizzard, a volcano's roar, bubbling spores, sand gusts and chiming stars.",
      "Every biome has its own echo, its own arrival chime, and little creatures that chirp, chitter and squish.",
    ],
  },
  {
    version: "5.15.0",
    title: "Weapon mastery and a clearer screen",
    items: [
      "Every weapon has three mastery goals in the Journal, each with a shard reward.",
      "On big monitors the HUD and menus grow with the window, so they stay easy to read.",
      "On phones, tips and enemy introductions now appear at the bottom centre instead of over your character.",
      "On your first runs, the Bell and Burst buttons appear once the game introduces them.",
      "Pause stats use plain words with a short hint under each, and the results screen no longer has an empty gap.",
    ],
  },
  {
    version: "5.14.0",
    title: "Living arenas",
    items: [
      "Cloud shadows drift over the arenas, leaf light dapples Moss Bog and pools of starlight wheel through Star Hall.",
      "Sunbeams slowly brighten and dim with dust drifting through them, and lanterns, crystals and braziers glow on the floor.",
      "Swallows, snow buntings, dragonflies, moths and butterflies live at the edges and scatter when you come close.",
      "Leaves, petals and ash drift down, grass sways, ice glints, lily pads bob, Storm Court drizzles and hot air shimmers over lava and dunes.",
    ],
  },
  {
    version: "5.13.1",
    title: "Defensive upgrades weighed too",
    items: [
      "Time Dash is now Epic, since it protects you rather than adding damage.",
      "Healing Drops mends a little less often and a little less per drop.",
    ],
  },
  {
    version: "5.13.0",
    title: "Upgrades earn their rarity",
    items: [
      "Extra Shots, Piercing Shots, Bouncing Shots and Spark Chain are now Legendary and rarer, and Piercing Shots pierces two more enemies per pick.",
      "Fire Wave is now Epic and Seeking Shots Rare, so each tier offers cards of similar strength.",
      "Burning Shots, Big Crits, Dash Boost, Bell Wave, Wide Bell and Quick Streak hit harder; Bell Boost refunds a little less.",
      "Four Masterworks have new recipes so they no longer need two Legendaries.",
    ],
  },
];
