// Biome tables, palettes and the per-run biome route.

// Each biome owns a consistent hazard family.
const RL_BIOME_HAZARD = {
  snowRidge: "ice",
  starHall: "portals",
  mossBog: "acid",
  // The Sun Dunes: dust devils - the first hazard that moves (they wander the glass)
  sunDunes: "devils",
};
const biomeList = [
  {
    // A sunny spring orchard: clover grass, flower patches, blossom trees, beehives and a windmill on the hill.
    id: "blossomMeadow",
    name: "Blossom Meadow",
    W: 18,
    H: 18,
    floor: 0x2f5a2a,
    grid: 0xffd6e6,
    accent: 0xffc45a,
    fog: 0x8fb8c8,
    sky: 0x8cc4e8,
    ground: 0x24461f,
    wall: 0x6a5238,
    obstacles: [
      { t: "c", x: -7, y: -7, r: 1.3 },
      { t: "c", x: 7, y: -7, r: 1.3 },
      { t: "c", x: -7, y: 7, r: 1.3 },
      { t: "c", x: 7, y: 7, r: 1.3 },
    ],
  },
  {
    // Indigo snowfields and fractured ice beneath a breathing aurora blizzard.
    id: "snowRidge",
    name: "Snow Ridge",
    W: 18,
    H: 18,
    floor: 0x0d1530,
    grid: 0xaee2ff,
    accent: 0x5cc8ff,
    fog: 0x070d1c,
    sky: 0x1a2c52,
    ground: 0x0a1220,
    wall: 0x16233f,
    obstacles: [
      { t: "b", x: -9, y: 0, w: 0.8, h: 3 },
      { t: "b", x: 9, y: 0, w: 0.8, h: 3 },
      { t: "c", x: 0, y: -9.5, r: 1.4 },
      { t: "c", x: 0, y: 9.5, r: 1.4 },
    ],
  },
  {
    // Broken rift strata and floating astrolabes pulse on the Heart's cadence.
    id: "starHall",
    name: "Star Hall",
    W: 17,
    H: 17,
    floor: 854040,
    grid: 10771711,
    accent: 16732120,
    fog: 459791,
    sky: 4860554,
    ground: 525583,
    wall: 1970742,
    obstacles: [
      { t: "c", x: -10, y: -10, r: 1.2 },
      { t: "c", x: 10, y: -10, r: 1.2 },
      { t: "c", x: -10, y: 10, r: 1.2 },
      { t: "c", x: 10, y: 10, r: 1.2 },
    ],
  },
  {
    // Cooled basalt, ash and molten fumaroles beneath the volcano.
    id: "emberHill",
    name: "Ember Hill",
    W: 18,
    H: 18,
    // the base is neutral charcoal so the only warm thing on the field is the molten light itself
    floor: 0x121112,
    grid: 0xffb520,
    accent: 0xffe19a,
    fog: 0x0c0a0b,
    sky: 0x4c1f14,
    ground: 0x0e0c0d,
    wall: 0x241a18,
    obstacles: [
      { t: "b", x: 0, y: -7.6, w: 2.6, h: 0.8 },
      { t: "c", x: -6.5, y: 6.5, r: 1.2 },
      { t: "c", x: 6.5, y: 6.5, r: 1.2 },
      { t: "c", x: -6.5, y: -3, r: 1.1 },
      { t: "c", x: 6.5, y: -3, r: 1.1 },
    ],
  },
  {
    // Dark peat, black water, reeds and mint bioluminescent colonies.
    id: "mossBog",
    name: "Moss Bog",
    W: 18,
    H: 17,
    floor: 0x071310,
    grid: 0x35e8a8,
    accent: 0xb2ffdc,
    fog: 0x04090a,
    sky: 0x11313a,
    ground: 0x050b0c,
    wall: 0x12211f,
    obstacles: [
      { t: "c", x: -8, y: -6, r: 1.4 },
      { t: "c", x: 8, y: 6, r: 1.4 },
      { t: "b", x: 8, y: -7, w: 1.6, h: 0.8 },
      { t: "b", x: -8, y: 7, w: 1.6, h: 0.8 },
    ],
  },
  {
    id: "sunDunes",
    name: "Sun Dunes",
    W: 18,
    H: 17,
    floor: 0x1a130a,
    grid: 0xfff3d6,
    accent: 0xffd27a,
    fog: 0x181209,
    sky: 0x8a7248,
    ground: 0x14100a,
    wall: 0x3a2e1a,
    obstacles: [
      { t: "c", x: -7, y: -4.5, r: 1.35 },
      { t: "c", x: 7, y: 4.5, r: 1.35 },
      { t: "b", x: -5.5, y: 5.5, w: 2.6, h: 0.8 },
      { t: "b", x: 5.5, y: -5.5, w: 2.6, h: 0.8 },
    ],
  },
];
const biomesById = Object.fromEntries(biomeList.map((biome) => [biome.id, biome]));
const WAVES_PER_BIOME = 7;
const RUN_BIOMES = 6;
const RUN_WAVES = WAVES_PER_BIOME * RUN_BIOMES;

// All 6 lands appear on the Lantern Road, 7 road steps each (step = internal wave index, see core/road.js):
// 1. Blossom Meadow (steps 1–7, Blossom Stag)
// 2–5. Snow Ridge, Moss Bog, Ember Hill, and Sun Dunes in random order (steps 8–35)
// 6. Star Hall (steps 36–42, Star Heart final Guardian). Endless begins at step 43.
function planBiomeRoute(rng) {
  let ids = biomeList
    .slice(1)
    .map((biome) => biome.id)
    .filter((id) => id !== "starHall");
  for (let i = ids.length - 1; i > 0; i--) {
    let j = Math.floor(rng.next() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ["blossomMeadow", ...ids, "starHall"];
}

// Strict per-biome exclusive enemy rosters (5 unique enemies per biome, zero overlap)
// and the mechanics that distinguish each biome.
const RL_BIOME_INFO = {
  blossomMeadow: {
    tag: "Spring orchard",
    enemies: ["bumbleBee", "hedgehog", "snapdragon", "acornLobber", "hiveBalloon"],
    introEnemies: ["bumbleBee", "hedgehog", "snapdragon"],
    mix: { bumbleBee: 2.2, hedgehog: 2.0, snapdragon: 1.9, acornLobber: 1.5, hiveBalloon: 1.3 },
  },
  snowRidge: {
    tag: "Glacier drift",
    grip: 6.5,
    enemies: ["frostSkater", "longshot", "shieldGuard", "watchTower", "crystalTower"],
    introEnemies: ["frostSkater", "longshot", "shieldGuard"],
    mix: { frostSkater: 2.2, longshot: 1.9, shieldGuard: 1.9, watchTower: 1.7, crystalTower: 1.6 },
  },
  mossBog: {
    tag: "Firefly tide",
    grip: 24,
    mud: 0.92,
    enemies: ["smallBug", "sporePod", "bogHopper", "mossHealer", "mushroomNest"],
    introEnemies: ["smallBug", "sporePod", "bogHopper"],
    mix: { smallBug: 2.1, sporePod: 2.0, bogHopper: 1.9, mossHealer: 1.6, mushroomNest: 1.7 },
  },
  starHall: {
    tag: "Astral portals",
    enemies: ["dartSprite", "blinkBlade", "starGhost", "starSpider", "astralOrb"],
    introEnemies: ["dartSprite", "blinkBlade", "starGhost"],
    mix: { dartSprite: 2.0, blinkBlade: 2.1, starGhost: 1.9, starSpider: 1.9, astralOrb: 1.6 },
  },
  sunDunes: {
    tag: "Sunglass whirls",
    // loose sand: a softer start and a short slide to a stop, and it ploughs a little as a turn begins
    footing: { go: 13, stop: 11.5, turn: 0.85 },
    enemies: ["sandScarab", "sunLancer", "wildBoar", "burrowMole", "healingStone"],
    introEnemies: ["sandScarab", "sunLancer", "wildBoar"],
    mix: { sandScarab: 2.2, sunLancer: 2.0, wildBoar: 1.9, burrowMole: 1.7, healingStone: 1.4 },
  },
  emberHill: {
    tag: "Basalt forge",
    // firm basalt: boots plant hard (short, snappy stops) but the Keeper gets going a touch heavier
    footing: { go: 15, stop: 23 },
    enemies: ["firePot", "cinderSlinger", "bombMaker", "mineCart", "ironGolem"],
    introEnemies: ["firePot", "cinderSlinger", "bombMaker"],
    mix: { firePot: 2.2, cinderSlinger: 2.0, bombMaker: 1.7, mineCart: 1.7, ironGolem: 1.8 },
  },
};
for (const [id, info] of Object.entries(RL_BIOME_INFO)) {
  if (biomesById[id]) {
    biomesById[id].tag = info.tag;
    if (info.grip) {
      biomesById[id].grip = info.grip;
    }
    // walking footing in place of the grip: go (moving), stop (let go) and turn (a multiplier as a turn begins)
    if (info.footing) biomesById[id].footing = info.footing;
    // The Moss Bog's mud drags (a speed multiplier, see World.step)
    if (info.mud) {
      biomesById[id].mud = info.mud;
    }
  }
}

// Where a step of the Lantern Road is, for players: "Land 2 · Step 3" (Endless counts its laps past the last land)
function stepLabel(wave, endless = false) {
  const land = Math.floor((Math.max(1, wave) - 1) / WAVES_PER_BIOME) + 1,
    step = ((Math.max(1, wave) - 1) % WAVES_PER_BIOME) + 1;
  return endless && wave > RUN_WAVES
    ? `Endless ${Math.ceil((wave - RUN_WAVES) / WAVES_PER_BIOME)} \u00b7 Step ${step}`
    : `Land ${land} \u00b7 Step ${step}`;
}

export { stepLabel, WAVES_PER_BIOME, RUN_WAVES, RL_BIOME_HAZARD, RL_BIOME_INFO, biomesById, planBiomeRoute, biomeList };
