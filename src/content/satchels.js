// Starting satchels: the 10-card deck a journey begins with. The Lamplighter's is always there; the others
// open as the Keeper's story grows (opens: what the Keeper must have done, checked in satchelsOpen). Each plays
// its own way but none is simply stronger: `npm run sim` prints every satchel against the Meadow's hardest duels.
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
      "nightHeron",
      "lamplighterOwl",
      "inkSprite",
      "burrowRabbit",
      "fieldMouse",
      "lanternMoth",
      "glowWorm",
      "glowWorm",
      "pebbleGolem",
    ],
    opens: "calmed",
    hint: "Calm a Guardian to open it.",
  },
  beekeeper: {
    name: "Beekeeper's Satchel",
    text: "A hive in a basket. Small folk that grow strong together, and a Hive Mother to keep them coming.",
    cards: [
      "busyBee",
      "bumbleBee",
      "hiveMother",
      "ladybird",
      "meadowSnail",
      "dandelionPuff",
      "glowWorm",
      "glowWorm",
      "lanternMoth",
      "fieldMouse",
    ],
    opens: "ending",
    hint: "Reach the end of a journey to open it.",
  },
};

/** Satchels the Keeper may start with, given what carries between journeys (save meta). */
export function satchelsOpen(meta) {
  return Object.keys(SATCHELS).filter((id) => {
    const o = SATCHELS[id].opens;
    if (!o) return true;
    if (o === "calmed") return (meta.calmed || 0) > 0;
    if (o === "ending") return (meta.endings || []).length > 0;
    return false;
  });
}
