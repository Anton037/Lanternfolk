// Starting satchels: the 10-card deck a journey begins with. 7.0 has two; more unlock in later releases.
export const SATCHELS = {
  lamplighter: {
    name: "Lamplighter's Satchel",
    text: "Steady light and sturdy friends. Keeps your lamps burning.",
    cards: [
      "lanternMoth",
      "lanternMoth",
      "glowWorm",
      "fieldMouse",
      "fieldMouse",
      "hearthCat",
      "pebbleGolem",
      "wanderingFox",
      "weaverSpider",
      "tinkerBadger",
    ],
  },
  nightOwl: {
    name: "Night Owl's Satchel",
    text: "Puts out its own lamps for strong creatures early. For bold Keepers.",
    cards: [
      "candleMouse",
      "candleMouse",
      "fieldMouse",
      "inkSprite",
      "paperCrane",
      "burrowRabbit",
      "wanderingFox",
      "lamplighterOwl",
      "nightHeron",
      "pebbleGolem",
    ],
    locked: true,
  },
};
