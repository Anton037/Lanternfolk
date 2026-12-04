// What each cover prop is made of, by the archetype render/arena-cover.js built for it. A shot that hits cover
// sounds like that material (audio/event-router.js "spark") and knocks off a few bits of it (render/combat-events.js).

// FNV-1a, the same hash as core/util.js hashString (kept here so the audio modules need not load core/util.js)
function hashString(str) {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/* The cover archetype the renderer picked for obstacle i of a layout (render/arena-cover.js uses the same hash). */
export function coverVariant(biomeId, ob, i) {
  const seed = hashString(`${biomeId}:obs:${i}:${ob.x}:${ob.y}`);
  return (i + (seed & 3)) % 4;
}

/* [voice, debris colour, debris kind] per biome, by variant.
   debris: "chips" fall, "puff" drifts up and fades, "shards" glint, "embers" rise and glow, "sparks" snap */
export const COVER_MATERIAL = {
  // copper lightning-rod pylon, ceramic insulator bank, copper induction coil, slate grounding bulkhead
  stormCourt: [
    ["coverCopper", 0x7ff0ff, "sparks"],
    ["coverStone", 0xd8d2c4, "chips"],
    ["coverCopper", 0x7ff0ff, "sparks"],
    ["coverStone", 0x55606a, "chips"],
  ],
  // snow-draped cairn, sapphire ice crystals, wooden supply sled, carved glacier arch
  snowRidge: [
    ["coverSnow", 0xf4fbff, "puff"],
    ["coverIce", 0xbfe6ff, "shards"],
    ["coverWood", 0x8a6440, "chips"],
    ["coverIce", 0xd8f2ff, "shards"],
  ],
  // velvet toadstools, mossy log shrine, reed-wrapped cairn, spore pot
  mossBog: [
    ["coverFungus", 0xf2d27a, "puff"],
    ["coverWood", 0x6a5a3a, "chips"],
    ["coverStone", 0x6f8a66, "chips"],
    ["coverFungus", 0x9cf0a8, "puff"],
  ],
  // amethyst obelisk, brass orrery, rune monolith, star-glass sundial
  starHall: [
    ["coverCrystal", 0xd8b8ff, "shards"],
    ["coverBrass", 0xf0c870, "sparks"],
    ["coverStone", 0x6c5c96, "chips"],
    ["coverCrystal", 0xc8e0ff, "shards"],
  ],
  // bronze-banded anvil, magma crag, iron hearth brazier, slag crucible
  emberHill: [
    ["coverAnvil", 0xffd08a, "sparks"],
    ["coverStone", 0xff8a3c, "embers"],
    ["coverBrass", 0xffa040, "embers"],
    ["coverBrass", 0xff7a30, "embers"],
  ],
  // ochre hoodoo, desert-glass spires, sun-compass and urns, fulgurite arch
  sunDunes: [
    ["coverStone", 0xe0a868, "puff"],
    ["coverCrystal", 0x5ae0d0, "shards"],
    ["coverPot", 0xc47a48, "chips"],
    ["coverCrystal", 0xf0e0c0, "shards"],
  ],
};

/* The cover a shot at (x, y) hit, with its material, or null (the arena's edge or open floor). */
export function coverHitAt(arena, x, y, pad = 0.7) {
  const table = COVER_MATERIAL[arena?.biome?.id];
  if (!table) return null;
  let best = null,
    bestD = pad;
  arena.obs.forEach((ob, i) => {
    const d =
      ob.t === "c"
        ? Math.hypot(x - ob.x, y - ob.y) - ob.r
        : Math.hypot(Math.max(0, Math.abs(x - ob.x) - ob.w), Math.max(0, Math.abs(y - ob.y) - ob.h));
    if (d < bestD) {
      bestD = d;
      best = { ob, i };
    }
  });
  if (!best) return null;
  const [voice, color, debris] = table[best.ob.variant ?? coverVariant(arena.biome.id, best.ob, best.i)];
  return { ob: best.ob, voice, color, debris };
}
