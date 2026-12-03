// Regressions from the subtle-bug sweep: real simulation paths, no browser.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { World } = await import("../src/core/world.js");

const fighting = (ws = {}) => {
  const w = new World({ seed: 7, weapon: "lanternGun", threat: 0, ws });
  w.state = "fight";
  w.player.iT = 0;
  w.player.shield = false;
  return w;
};

test("Light Armor does not reduce enemy-sourced hazard ticks a second time", () => {
  // Burn pools and singe use the enemy as their source but are already scaled by hazardResist.
  const plain = fighting(),
    armored = fighting({ armor: 4 });
  const hpPlain = plain.player.hp,
    hpArmored = armored.player.hp;
  plain.hurtPlayer(10, null, null, "emberKing", true);
  armored.hurtPlayer(10, null, null, "emberKing", true);
  assert.equal(hpPlain - plain.player.hp, 10);
  assert.equal(hpArmored - armored.player.hp, 10);
  // A real hit from that enemy is still reduced by Armor.
  armored.player.iT = 0;
  const before = armored.player.hp;
  armored.hurtPlayer(100, null, null, "emberKing");
  assert.equal(before - armored.player.hp, Math.round(100 * (1 - armored.stats.armor)));
});
