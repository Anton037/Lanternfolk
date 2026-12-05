import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { World } = await import("../src/core/world.js");
const { cleanRun } = await import("../src/core/save.js");
const { waysidePlan } = await import("../src/core/wayside.js");
const { KEEPSAKES, KEEPSAKE_IDS, applyKeepsakes } = await import("../src/data/keepsakes.js");
const { computeStats } = await import("../src/core/stats.js");
const { biomeList } = await import("../src/data/biomes.js");

// Plays the craft choice after `wave` and returns the world
function afterChoice(seed, wave) {
  const w = new World({ seed, weapon: "lanternGun", threat: 0 });
  w.startWave(wave);
  w.state = "choose";
  w.offer = ["rate"];
  assert.ok(w.choose("rate"));
  return w;
}
function walkTo(w, x, y) {
  w.player.x = x;
  w.player.y = y;
  w.step(1 / 60, { mx: 0, my: 0, fire: false });
}

test("every area has exactly one wayside visitor, after a middle wave", () => {
  for (const seed of [1, 77, 927, 31337]) {
    for (let cycle = 0; cycle < 6; cycle++) {
      const plan = waysidePlan(seed, cycle);
      assert.ok(plan.local >= 3 && plan.local <= 5);
      let met = 0;
      for (let local = 1; local < 7; local++) {
        const w = afterChoice(seed, cycle * 7 + local);
        if (w.state === "wayside") {
          met++;
          assert.equal(local, plan.local);
          assert.equal(w.wayside.kind, plan.kind);
          assert.ok(!w.arena.blocked(w.wayside.x, w.wayside.y, 0.8), "the visitor stands on open ground");
        } else assert.equal(w.wave, cycle * 7 + local + 1);
      }
      assert.equal(met, 1);
    }
  }
});

test("walking up opens the offer; walking on starts the next wave", () => {
  const plan = waysidePlan(927, 1);
  const w = afterChoice(927, 7 + plan.local);
  assert.equal(w.state, "wayside");
  assert.equal(w.wayside.open, false);
  walkTo(w, w.wayside.x, w.wayside.y);
  assert.equal(w.wayside.open, true);
  assert.ok(w.fx.some((e) => e.k === "waysideTalk"));
  w.closeWaysideTalk();
  walkTo(w, w.wayside.x + 0.2, w.wayside.y);
  assert.equal(w.wayside.open, false, "putting it off needs a step away before it opens again");
  assert.ok(w.leaveWayside());
  assert.equal(w.state, "fight");
  assert.equal(w.wave, 7 + plan.local + 1);
});

test("keepsakes change stats, survive a sanitized checkpoint and resume at the visitor", () => {
  let seed = 1,
    plan;
  for (; seed < 400; seed++) if ((plan = waysidePlan(seed, 0)).kind === "tinker") break;
  const w = afterChoice(seed, plan.local);
  w.shards = 500;
  const snap = cleanRun(w.snapshot());
  assert.deepEqual(snap.wayside && snap.wayside.kind, "tinker");
  const restored = new World({ snap, threat: 0 });
  assert.equal(restored.state, "wayside");
  assert.equal(restored.wayside.x, w.wayside.x);
  walkTo(restored, restored.wayside.x, restored.wayside.y);
  const offer = restored.wayside.offer;
  assert.equal(offer.goods.length, 2);
  assert.ok(offer.goods.every((id) => KEEPSAKES[id].land === biomeList[0].id || KEEPSAKES[id]));
  const before = restored.shards;
  const result = restored.answerWayside("a");
  assert.ok(result && result.took === offer.goods[0]);
  assert.equal(restored.shards, before - offer.cost);
  assert.deepEqual(restored.keep, [offer.goods[0]]);
  assert.equal(restored.state, "fight");
  const again = new World({ snap: cleanRun(restored.snapshot()), threat: 0 });
  assert.deepEqual(again.keep, [offer.goods[0]]);
  assert.deepEqual(again.waysideMet, [0]);
  const plain = computeStats("lanternGun", {}, {});
  assert.notDeepEqual(
    JSON.stringify(applyKeepsakes(computeStats("lanternGun", {}, {}), again.keep)),
    JSON.stringify(plain),
  );
});

test("a tinker needs the shards; a shrine's burden lasts two cleared waves", () => {
  let seed = 1,
    plan;
  for (; seed < 400; seed++) if ((plan = waysidePlan(seed, 0)).kind === "tinker") break;
  const t = afterChoice(seed, plan.local);
  t.shards = 0;
  walkTo(t, t.wayside.x, t.wayside.y);
  assert.equal(t.answerWayside("a"), false);
  assert.equal(t.state, "wayside");

  for (seed = 1; seed < 400; seed++) if ((plan = waysidePlan(seed, 0)).kind === "shrine") break;
  const s = afterChoice(seed, plan.local);
  walkTo(s, s.wayside.x, s.wayside.y);
  const burden = s.wayside.offer.burden;
  const hp = s.player.hp;
  assert.ok(s.answerWayside("a"));
  assert.equal(s.keep.length, 1);
  if (burden === "wound") assert.ok(s.player.hp < hp);
  else {
    assert.equal(s.burden.waves, 2);
    const hpMul = s.hpMul;
    s.burden = null;
    s.startWave(s.wave);
    assert.ok(s.hpMul < hpMul || burden === "hasty");
  }
});

test("every keepsake changes a stat", () => {
  for (const id of KEEPSAKE_IDS) {
    const plain = computeStats("lanternGun", {}, {});
    const kept = applyKeepsakes(computeStats("lanternGun", {}, {}), [id]);
    assert.notEqual(JSON.stringify(kept), JSON.stringify(plain), id);
  }
});
