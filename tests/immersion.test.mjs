// Ambient immersion contracts: every biome has its own living touches, they stay subtle, and low power turns them off.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { CLOUD_LIGHT, IMMERSION_OFF_AT } = await import("../src/data/atmosphere.js");
const { CREATURES, FALLING } = await import("../src/render/ambient-life-view.js");
const { HEAT_SHIMMER } = await import("../src/render/screen-grade.js");
const { biomeList } = await import("../src/data/biomes.js");

const ids = biomeList.map((b) => b.id);

test("immersion: every biome has its own cloud light, creatures and falling leaves", () => {
  for (const id of ids) {
    assert.ok(CLOUD_LIGHT[id], `${id} cloud light`);
    assert.ok(CREATURES[id], `${id} creatures`);
    assert.ok(FALLING[id], `${id} falling leaves`);
  }
  const creatureLooks = new Set(ids.map((id) => `${CREATURES[id].kind}:${CREATURES[id].body}`));
  assert.equal(creatureLooks.size, ids.length, "each biome's creatures look different");
  const leafLooks = new Set(ids.map((id) => FALLING[id].cols.join(",")));
  assert.equal(leafLooks.size, ids.length, "each biome's leaves look different");
});

test("immersion: effects stay subtle and small", () => {
  for (const id of ids) {
    // A cloud dims direct sun at most by half, so shadows and attack warnings stay readable underneath.
    assert.ok(CLOUD_LIGHT[id].strength > 0 && CLOUD_LIGHT[id].strength <= 0.5, `${id} cloud strength`);
    // Creatures are tiny next to the ~1 m hero and enemies, and few.
    assert.ok(CREATURES[id].size <= 0.35 && CREATURES[id].n <= 10, `${id} creature size and count`);
    assert.ok(FALLING[id].n <= 16, `${id} leaf count`);
  }
  // About a pixel of heat shimmer, never a wobble.
  for (const heat of Object.values(HEAT_SHIMMER)) assert.ok(heat.strength <= 0.002);
});

test("immersion: the low-power levels switch every layer off by the last level", () => {
  for (const [layer, level] of Object.entries(IMMERSION_OFF_AT)) {
    assert.ok(Number.isInteger(level) && level >= 1 && level <= 3, `${layer} turns off within power levels 1-3`);
  }
});
