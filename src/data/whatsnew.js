// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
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
  {
    version: "5.11.1",
    title: "Every floor its own stone",
    items: [
      "Storm Court is laid with uneven slate, Star Hall with a ring-shaped star chart and Ember Hill with basalt columns.",
      "On phones the Guardian's title card no longer covers the Guardian, and its boss bar appears once the card has gone.",
      "The last Guardians, the Star Heart above all, take longer to bring down.",
      "Journal milestones for Hard clears no longer show negative progress.",
    ],
  },
  {
    version: "5.11.0",
    title: "Richer floors, Guardians and instruments",
    items: [
      "Seven new recorded instruments (flute, oboe, bassoon, trumpet, tuba, violin and pizzicato) and new drums such as taiko, gong, bongos and triangle.",
      "Arena floors are laid stone, snow, leaves and sand with real relief, and benches, tables, rocks and canopies show wood, stone, metal and cloth.",
      "Dust devils whirl grit and portals spiral star motes, and Storm Court's ground stands out more from its blue walls.",
      "Guardians have titles and a new boss bar in their own colour, and Journal milestones show their own icon and progress.",
    ],
  },
];
