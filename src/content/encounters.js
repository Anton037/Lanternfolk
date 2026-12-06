// The opponents the Wayfarer plays at each stop. A duel has one or more phases; each phase has a Wick,
// a deck the Wayfarer draws from in order (it cycles), how many puppets it raises per turn, and an opening
// board. Guardian duels name a table rule per phase (src/rules/guardian-rules.js).
const duel = (id, name, land, wick, deck, perTurn, opening = [], extra = {}) => ({
  id,
  name,
  land,
  kind: extra.kind || "duel",
  guardian: extra.guardian || null,
  phases: [{ wick, deck, perTurn, opening, rule: extra.rule || null }],
});

export const ENCOUNTERS = {
  // ---------- Blossom Meadow ----------
  meadowBees: duel(
    "meadowBees",
    "A Hum of Bees",
    "blossomMeadow",
    9,
    ["busyBee", "bumbleBee", "busyBee", "ladybird", "bumbleBee", "busyBee", "snapdragon"],
    [1, 1, 2, 1, 2],
    [{ lane: 1, id: "busyBee" }],
  ),
  meadowHedge: duel(
    "meadowHedge",
    "The Hedgerow",
    "blossomMeadow",
    9,
    ["hedgehog", "fawn", "snapdragon", "ladybird", "acornLobber", "hedgehog"],
    [1, 1, 1, 1],
    [{ lane: 2, id: "hedgehog" }],
  ),
  meadowOrchard: duel(
    "meadowOrchard",
    "Orchard Folk",
    "blossomMeadow",
    10,
    ["fawn", "orchardDoe", "butterfly", "sunflower", "wildBoar", "fawn", "dandelionPuff"],
    [1, 1, 2, 1],
    [],
  ),
  meadowStump: duel(
    "meadowStump",
    "Stump Throwers",
    "blossomMeadow",
    10,
    ["acornLobber", "hedgehog", "acornLobber", "meadowSnail", "wildBoar", "snapdragon"],
    [1, 1, 1, 2],
    [{ lane: 0, id: "meadowSnail" }],
  ),
  meadowElite: duel(
    "meadowElite",
    "The Thistle Watch",
    "blossomMeadow",
    13,
    ["thistleKnight", "hedgehogElder", "bumbleBee", "thistleKnight", "wildBoar", "busyBee", "blossomHart"],
    [1, 1, 2, 1],
    [{ lane: 1, id: "hedgehog" }],
    { kind: "elite" },
  ),
  blossomStag: {
    id: "blossomStag",
    name: "The Blossom Stag",
    land: "blossomMeadow",
    kind: "guardian",
    guardian: "blossomStag",
    phases: [
      {
        wick: 9,
        deck: ["fawn", "bumbleBee", "hedgehog", "orchardDoe", "busyBee", "snapdragon", "wildBoar", "fawn"],
        perTurn: [1, 1, 2, 1],
        opening: [{ lane: 1, id: "fawn" }],
        rule: "stagCharge",
      },
      {
        wick: 10,
        deck: ["thistleKnight", "bumbleBee", "busyBee", "blossomHart", "hedgehogElder", "orchardDoe", "queenBee"],
        perTurn: [1, 2, 1],
        opening: [{ lane: 2, id: "thistleKnight" }],
        rule: "stagBloom",
      },
    ],
  },

  // ---------- Snow Ridge ----------
  ridgeHares: duel(
    "ridgeHares",
    "Hares in the Drifts",
    "snowRidge",
    12,
    ["snowHare", "ermine", "frostFox", "snowyOwlet", "snowHare", "mountainGoat", "frostFox"],
    [2, 1, 2, 2],
    [{ lane: 3, id: "snowHare" }],
  ),
  ridgeSkaters: duel(
    "ridgeSkaters",
    "The Frozen Pond",
    "snowRidge",
    12,
    ["frostSkater", "iceWisp", "sleddingPenguin", "frostSkater", "ermine", "icicleBat", "iceWisp"],
    [2, 1, 2, 1],
    [{ lane: 0, id: "iceWisp" }],
  ),
  ridgeYeti: duel(
    "ridgeYeti",
    "Yeti Snowball Fight",
    "snowRidge",
    11,
    ["yetiCub", "mountainGoat", "shieldGuard", "yetiCub", "icicleBat", "frostFox"],
    [1, 1, 1, 2],
    [{ lane: 1, id: "shieldGuard" }],
  ),
  ridgeTowers: duel(
    "ridgeTowers",
    "The Watch Line",
    "snowRidge",
    9,
    ["watchTower", "frostFox", "icicleBat", "frostSkater", "crystalTower", "ridgeOwl", "frostFox"],
    [2, 1, 1, 2],
    [
      { lane: 2, id: "crystalTower" },
      { lane: 0, id: "iceWisp" },
    ],
  ),
  ridgeElite: duel(
    "ridgeElite",
    "The Old Yeti's Den",
    "snowRidge",
    12,
    ["yetiCub", "icicleBat", "oldYeti", "glacierTortoise", "ridgeOwl", "frostSkater", "yetiCub"],
    [1, 1, 2, 1],
    [{ lane: 1, id: "yetiCub" }],
    { kind: "elite" },
  ),
  iceCrystal: {
    id: "iceCrystal",
    name: "The Ice Crystal",
    land: "snowRidge",
    kind: "guardian",
    guardian: "iceCrystal",
    phases: [
      {
        wick: 9,
        deck: ["iceWisp", "frostSkater", "ermine", "shieldGuard", "frostFox", "iceWisp", "ridgeOwl"],
        perTurn: [1, 1, 2, 1],
        opening: [
          { lane: 0, id: "iceWisp" },
          { lane: 3, id: "ermine" },
        ],
        rule: "iceFreeze",
      },
      {
        wick: 10,
        deck: ["frostSkater", "icicleBat", "glacierTortoise", "sleddingPenguin", "oldYeti", "ridgeOwl", "frostSkater"],
        perTurn: [1, 2, 1],
        opening: [{ lane: 1, id: "glacierTortoise" }],
        rule: "iceTable",
      },
    ],
  },
};

export const LAND_DUELS = {
  blossomMeadow: ["meadowBees", "meadowHedge", "meadowOrchard", "meadowStump"],
  snowRidge: ["ridgeHares", "ridgeSkaters", "ridgeYeti", "ridgeTowers"],
};
export const LAND_ELITES = { blossomMeadow: ["meadowElite"], snowRidge: ["ridgeElite"] };
export const LAND_GUARDIAN = { blossomMeadow: "blossomStag", snowRidge: "iceCrystal" };
