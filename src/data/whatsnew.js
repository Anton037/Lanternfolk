// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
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
  {
    version: "5.12.0",
    title: "Smoother on gentle devices",
    items: [
      "When a phone or laptop keeps struggling, the game now eases its resolution, shadow detail and edge smoothing further, and restores them once it runs smoothly again.",
    ],
  },
  {
    version: "5.11.2",
    title: "Guardians grow with the journey",
    items: [
      "Each Guardian hits harder, shoots faster and lasts longer the later it stands in your expedition, so the Star Heart finale is always the toughest fight.",
      "The Moss Queen lands a spore mortar where you are heading, and the Ember King and Ice Crystal hit a little softer early on.",
    ],
  },
];
