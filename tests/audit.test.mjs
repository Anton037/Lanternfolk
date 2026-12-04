// Regressions discovered by the repository/game audit; real simulation and persisted save shapes.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { World } = await import("../src/core/world.js");
const { cleanRun } = await import("../src/core/save.js");
const { updateEnemy, updateBoss } = await import("../src/core/boss-ai.js");
const { computeStats, buildStatRows } = await import("../src/core/stats.js");
const world = () => new World({ seed: 42, weapon: "lanternGun", threat: 0, ws: {} });

test("old shards approach the player at a bounded speed and can be collected", () => {
  const w = world();
  const p = w.player;
  const shard = w.mkPickup("shard", p.x + 2.5, p.y, 5);
  Object.assign(shard, { t: 90, vx: 0, vy: 0, pull: true });
  w.pickups = [shard];
  for (let i = 0; i < 30 && !shard.dead; i++) {
    const distance = Math.abs(p.x - shard.x);
    w.updatePickups(1 / 60);
    assert.ok(distance - Math.abs(p.x - shard.x) < 0.7);
    assert.ok(shard.x >= p.x, "a shard should not jump across the Keeper");
  }
  assert.equal(shard.dead, true);
  assert.equal(w.shards, 5);
});

test("burst openers fire once, and portal volleys stay at their launch mouth", () => {
  for (const id of ["mossQueen", "starHeart"]) {
    const w = world();
    w.time = 60;
    w.arena.obs = [];
    w.arena.portals = id === "starHeart" ? [{ ax: -8, ay: 0, bx: 8, by: 0 }] : [];
    const boss = w.spawnBoss(id);
    Object.assign(boss, { st: "burst", spawnT: 0, n: 0, t: 0, phaseN: 1 });
    for (let i = 0; i < 24; i++) updateBoss(w, boss, 1 / 60);
    if (id === "mossQueen") {
      assert.equal(w.hazards.length, 3); // two bracketing mortars and one where the Keeper is heading
      assert.equal(w.eb.length, 5);
    } else {
      assert.equal(w.beams.length, 1);
      assert.equal(w.fx.filter((ev) => ev.k === "beamWarn").length, 1);
      const portalShots = w.eb.filter((bullet) => bullet.x === 8 && bullet.y === 0);
      assert.equal(portalShots.length, 3);
      assert.ok(portalShots.every((bullet) => bullet.warpT > w.time));
      w.updateFeatures(1 / 60);
      assert.ok(portalShots.every((bullet) => bullet.x > 7));
    }
  }
});

test("Fire Well fires eight correctly scaled rockets and long-lived Twin Rings", () => {
  for (const weapon of ["emberLauncher", "ringBlade"]) {
    const w = new World({ seed: 42, weapon, threat: 0 });
    const { stats } = w;
    stats.fireWell = 1;
    stats.twinRings = weapon === "ringBlade" ? 1 : 0;
    stats.dmgMul = 1.5;
    assert.equal(w.useGadget({}), true);
    for (let i = 0; i < 150 && !w.pb.length; i++) w.updateSingularities(1 / 60);
    assert.equal(w.pb.length, 8);
    for (const bolt of w.pb) {
      if (weapon === "emberLauncher") {
        assert.equal(bolt.dm, stats.dmgMul);
      } else {
        assert.equal(bolt.life, 4);
        assert.equal(bolt.spin, 0);
        assert.equal(bolt.dmg, stats.weapon.dmg * stats.dmgMul * 1.35);
        assert.equal(bolt.r, stats.weapon.r * stats.sizeMul * 1.4);
      }
    }
  }
});

test("new waves clear status timers, and frost requires a successful hit", () => {
  const w = world();
  const timers = ["singeT", "_singeTick", "dazeT", "corrodeT", "slowT", "chipAcc", "rushN", "rushT"];
  for (const key of timers) w.player[key] = 1.5;
  w.startWave(2);
  assert.ok(timers.every((key) => w.player[key] === 0));
  const frost = () => {
    w.hazard({ x: w.player.x, y: w.player.y, delay: 0, r: 2, dmg: 12, kind: "glacier", src: "iceCrystal" });
    w.updateHazards(1 / 60);
  };
  frost();
  assert.equal(w.player.slowT, 0);
  w.player.iT = 0;
  w.player.shield = true;
  frost();
  assert.equal(w.player.slowT, 0);
  w.player.iT = 0;
  frost();
  assert.equal(w.player.slowT, 1.6);
});

test("Shield Pulse still grants Perfect Dash credit, and Quick Streak counts every tenth boss hit", () => {
  const w = world();
  const p = w.player;
  Object.assign(p, { dashT: 0.1, dashAt: w.time, dashCdT: 1 });
  w.stats.shieldPulse = 1;
  const shot = w.shoot(p.x + 0.5, p.y, 0, 6, 1);
  w.triggerReactivePulse();
  assert.equal(shot.life, 0);
  assert.equal(p.dashCdT, 0.65);
  assert.equal(w.fx.filter((event) => event.k === "graze").length, 1);

  w.stats.killStreak = 1;
  const boss = w.spawnBoss("stormWarden");
  boss.spawnT = 0;
  for (let i = 0; i < 9; i++) w.hurtEnemy(boss, 2, 0, 0, 0, false);
  assert.equal(p.rushN, 0);
  w.hurtEnemy(boss, 2, 0, 0, 0, false);
  assert.equal(p.rushN, 1);
  assert.equal(p.rushT, 4);
});

test("hostile pools respect hazard resistance and spare the Guardian", async () => {
  const { updateBossCards } = await import("../src/core/boss-cards.js");
  const w = world();
  const boss = w.spawnBoss("emberKing");
  Object.assign(boss, { x: w.player.x, y: w.player.y, spawnT: 0 });
  w.hash.build(w.enemies);
  w.dmgMul = 2;
  w.stats.hazardResist = 0.5;
  w.burnPools.push({ x: boss.x, y: boss.y, r: 2, life: 3, dps: 14, hostile: true, playerDps: 14, src: "emberKing" });
  const before = w.player.hp;
  updateBossCards(w, 0.5);
  assert.equal(boss.burnT, 0);
  assert.equal(before - w.player.hp, 7);
  assert.equal(w.lastHit, "emberKing");
  w.state = "cleared";
  w.player.singeT = 0;
  updateBossCards(w, 0.5);
  assert.equal(w.player.singeT, 0);
});

test("resuming Endless preserves every boss defeat, including repeat bosses", () => {
  const a = world();
  a.endless = true;
  a.bossKills = ["stormWarden", "mossQueen", "stormWarden"];
  const b = new World({ snap: cleanRun(JSON.parse(JSON.stringify(a.snapshot()))), ws: {} });
  assert.deepEqual(b.bossKills, a.bossKills);
});

test("a champion's rally expires on ordinary allies after the champion leaves", () => {
  const w = world();
  const champion = w.spawnEnemy("coilWalker", 0, 0, { champion: true, noVariant: true });
  const ally = w.spawnEnemy("coilWalker", 2, 0, { noVariant: true });
  champion.spawnT = ally.spawnT = 0;
  w.hash.build(w.enemies);
  w.variantTick(champion, 1 / 60);
  assert.ok(ally.rallyT > 0);
  champion.dead = true;
  for (let i = 0; i < 30; i++) w.statusTick(ally, 1 / 60);
  assert.ok(ally.rallyT <= 0);
});

test("Sunstruck boosts and expires for every eligible enemy role", () => {
  for (const type of ["coilWalker", "voltGunner", "wildBoar", "burrowMole"]) {
    const w = world();
    w.arena.obs = [];
    const e = w.spawnEnemy(type, 0, -10, { noVariant: true });
    e.spawnT = 0;
    e.t = 10;
    e.los = true;
    const base = { ...e };
    updateEnemy(w, base, 1 / 60);
    e.sunT = 0.6;
    updateEnemy(w, e, 1 / 60);
    assert.ok(Math.hypot(e.vx, e.vy) > Math.hypot(base.vx, base.vy) * 2, type);
    assert.equal(e.speed, base.speed, "temporary boost must not compound");
    for (let i = 0; i < 40; i++) updateEnemy(w, e, 1 / 60);
    assert.equal(e.sunT, 0, type);
  }
});

test("Brass Shotgun DPS includes both extra pellets per Extra Shots level", () => {
  const up = { extraShots: 1 };
  const s = computeStats("brassShotgun", up, {});
  const row = buildStatRows("brassShotgun", up, {}, 100).find((r) => r.label === "Damage per second");
  assert.equal(row.now, 10 * 2 * 8 * (1 + s.crit * (s.critMul - 1)));
});

test("late-wave enemy shots collide along their path and stop at intervening walls", () => {
  const w = world();
  w.arena.obs = [];
  w.player.x = w.player.y = 0;
  w.player.iT = 0;
  w.shoot(-0.9, 0, 0, 108, 10);
  w.updateEBullets(1 / 60);
  assert.equal(w.player.hp, 90);
  w.eb = [];
  w.player.iT = 0;
  w.arena.obs = [{ t: "b", x: -1.5, y: 0, w: 0.3, h: 1 }];
  w.shoot(-2, 0, 0, 240, 10);
  w.updateEBullets(1 / 60);
  assert.equal(w.player.hp, 90, "wall must stop the shot before it hits the player");
});

test("Star Heart reinforcements include pending spawns in their crowd limit", () => {
  const w = world();
  w.spawnBoss("starHeart");
  const boss = w.boss;
  boss.spawnT = 0;
  for (let i = 0; i < 100; i++) {
    boss.st = "summon";
    boss.n = 0;
    boss.t = 0;
    updateBoss(w, boss, 1 / 60);
  }
  assert.equal(w.enemies.length + w.markers.length, 74);
  w.markers.length -= 4;
  boss.st = "summon";
  boss.n = 0;
  updateBoss(w, boss, 1 / 60);
  assert.equal(w.enemies.length + w.markers.length, 74, "summoning resumes when room returns");
});

test("rays stop exactly at thin/nearby cover and arena edges", () => {
  const a = world().arena;
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
  a.obs = [{ t: "b", x: 1.025, y: 0, w: 0.025, h: 1 }];
  close(a.rayLen(0, 0, 0, 10), 1);
  close(a.rayLen(0, 0, 0, a.W + 1, true), a.W);
  close(a.rayLen(0, 0, Math.PI, 10), 10);
  close(a.rayLen(0, 2, 0, 10), 10);
  a.obs = [{ t: "c", x: 0.45, y: 0, r: 0.1 }];
  close(a.rayLen(0, 0, 0, 10), 0.35);
  close(a.rayLen(0.45, 0, 0, 10), 0);
  a.obs = [{ t: "b", x: 2, y: 2, w: 0.5, h: 0.5 }];
  close(a.rayLen(0, 0, Math.PI / 4, 10), 1.5 * Math.SQRT2);
  close(a.rayLen(2, 2, 0, 10), 0);
  a.obs = [];
  close(a.rayLen(a.W - 0.1, 0, 0, 10), 0.1);
  close(a.rayLen(0, a.H - 0.2, Math.PI / 2, 10), 0.2);
  close(a.rayLen(0, 0, 0, 0), 0);
});

test("nearby cover blocks beams and gadget landings", () => {
  const w = world();
  w.arena.obs = [{ t: "b", x: 1.025, y: 0, w: 0.025, h: 1 }];
  w.player.x = 2;
  w.player.y = 0;
  w.player.iT = 0;
  const beam = w.beam({ x: 0, y: 0, a: 0, warn: 0, len: 10 });
  assert.ok(Math.abs(beam.cur - 1) < 1e-8, "the warning should stop at cover on its first frame");
  w.updateBeams(1 / 60);
  assert.equal(w.player.hp, 100);
  assert.ok(Math.abs(beam.cur - 1) < 1e-8);
  w.player.x = 1.65;
  w.updateBeams(1 / 60);
  assert.equal(w.player.hp, 100, "the beam's rounded endpoint must not reach through cover");
  w.player.x = w.player.y = 0;
  const target = w.singularityTarget({ aim: true, ax: 1, ay: 0 });
  assert.ok(target.x >= 0 && target.x < 1, `gadget crossed wall: ${target.x}`);
  w.arena.obs = [{ t: "b", x: 0, y: 0, w: 0.1, h: 0.1 }];
  w.beams.length = 0;
  const blocked = w.beam({ x: 0, y: 0, a: 0, warn: 0, len: 10 });
  w.updateBeams(1 / 60);
  assert.equal(blocked.cur, 0);
  assert.equal(w.player.hp, 100, "a fully blocked beam cannot hit at its origin");
});

test("a lethal singe tick cannot move, heal, fire, or spend an ability", () => {
  const w = world();
  const p = w.player;
  const before = { x: p.x, y: p.y, dashes: p.dashN };
  Object.assign(p, { hp: 1, singeT: 1, _singeTick: 0.499, fireBurst: 100 });
  w.stats.regen = 2;
  w.fx.length = 0;
  w.step(1 / 60, { mx: 1, ax: 1, aim: true, dash: true, fireBurst: true, gravityBell: true });
  assert.equal(w.state, "dead");
  assert.equal(p.hp, 0);
  assert.deepEqual({ x: p.x, y: p.y, dashes: p.dashN }, before);
  assert.deepEqual(
    w.fx.map((event) => event.k),
    ["hurt", "die"],
  );
});

test("stationary beams update their reach when temporary cover changes", () => {
  const w = world();
  w.arena.obs = [{ t: "c", x: 0, y: 0, r: 0.72, glassSpire: true, life: 0.08 }];
  Object.assign(w.player, { x: 3, y: 0, iT: 0 });
  w.beam({ x: -4, y: 0, a: 0, len: 8, warn: 0.2, dur: 0.5, dmg: 12, src: "crystalTower" });
  w.updateBeams(0.05);
  assert.ok(w.beams[0].cur < 4);
  const hp = w.player.hp;
  w.updateFeatures(0.1);
  assert.equal(w.arena.obs.length, 0);
  w.updateBeams(0.2);
  assert.equal(w.beams[0].cur, 8);
  assert.equal(w.player.hp, hp - 12);
});

test("the dash landing uses the ground under the Keeper and does not count as a footstep", () => {
  const w = world();
  w.arena.obs = [];
  w.arena.ice = [{ x: 0, y: 0, r: 1 }];
  Object.assign(w.player, { x: 0.8, y: 0, onIce: true, dashX: 1, dashT: 0.01, stride: 0.9, air: true });
  w.fx.length = 0;
  w.updatePlayer(1 / 60, {});
  assert.equal(w.player.onIce, false);
  assert.equal(w.player.stride, 0.9);
  assert.deepEqual(
    w.fx.map(({ k, ground }) => [k, ground]),
    [["land", "flagstone"]],
  );
});

test("no wave events exist and Star Hall portals boost Ember Launcher splash without stacking", () => {
  const probe = world();
  probe.endless = true;
  for (let wave = 1; wave <= 60; wave++) {
    probe.startWave(wave);
    assert.equal(probe.event, undefined, `wave ${wave} must not start a wave event`);
    assert.equal(probe.bioEv, undefined, `wave ${wave} must not create a biome event`);
    assert.equal(probe.previewWave(wave).event, undefined, `previewWave(${wave}) must not include an event`);
  }

  function blast(warp) {
    const w = new World({ seed: 42, weapon: "emberLauncher" });
    w.arena.obs = [];
    w.arena.portals = [{ ax: -4, ay: 0, bx: 4, by: 0 }];
    w.stats.crit = 0;
    w.fire(0);
    const rocket = w.pb[0];
    const direct = rocket.dmg;
    if (warp) {
      for (let pass = 0; pass < 2; pass++) {
        w.time = pass;
        Object.assign(rocket, { x: -4, y: 0 });
        w.updateFeatures(1 / 60);
      }
      assert.equal(rocket.dmg, direct * 1.2);
    }
    const foe = w.spawnEnemy("ironGolem", 6.8, 0, { noVariant: true });
    const hp = foe.hp;
    w.hash.build(w.enemies);
    Object.assign(rocket, { x: 4.9, y: 0 });
    w.bulletBurst(rocket, null);
    return hp - foe.hp;
  }
  assert.ok(Math.abs(blast(true) - blast(false) * 1.2) < 1e-8);
});

test("every biome owns exclusive hazards and exclusive enemies across standard and Endless waves", async () => {
  const { RL_BIOME_INFO, WAVES_PER_BIOME, RUN_WAVES } = await import("../src/data/biomes.js");
  const { biomeVariants, enemyDefs, RL_ENEMY_TIPS } = await import("../src/data/enemies.js");
  const { updateEnemy } = await import("../src/core/boss-ai.js");
  const { makeRng } = await import("../src/core/util.js");

  // 1. All 6 biome rosters are strictly pairwise disjoint (5 enemies each = 30 total)
  const seen = new Map();
  for (const [biomeId, info] of Object.entries(RL_BIOME_INFO)) {
    assert.equal(info.enemies.length, 5, `${biomeId} must have 5 exclusive enemies`);
    for (const enemyId of info.enemies) {
      assert.ok(!seen.has(enemyId), `${enemyId} appears in both ${seen.get(enemyId)} and ${biomeId}`);
      seen.set(enemyId, biomeId);
      assert.equal(enemyDefs[enemyId]?.biome, biomeId, `${enemyId} biome metadata must match ${biomeId}`);
      assert.ok(RL_ENEMY_TIPS[enemyId], `${enemyId} must have a codex tip`);
    }
    for (const variantEnemy of biomeVariants[biomeId].types) {
      assert.ok(info.enemies.includes(variantEnemy), `${biomeId} variant ${variantEnemy} must belong to ${biomeId}`);
    }
  }

  // 2. Across waves 1..84 (normal + Endless with all mutators active), hazards and enemies never leak across biomes
  for (const seed of [17, 42, 731]) {
    const w = new World({ seed, weapon: "lanternGun", threat: 0, ws: {} });
    assert.equal(w.route.length, 6);
    assert.equal(w.route[0], "stormCourt");
    assert.equal(w.route[5], "starHall");
    assert.equal(WAVES_PER_BIOME, 7);
    assert.equal(RUN_WAVES, 42);
    w.endless = true;
    for (let wave = 1; wave <= 84; wave++) {
      w.startWave(wave);
      const biomeId = w.biomeFor(wave).id;
      const allowed = new Set(RL_BIOME_INFO[biomeId].enemies);
      if (biomeId !== "sunDunes") assert.equal(w.arena.devils.length, 0, `${biomeId} wave ${wave} has dust devils`);
      if (biomeId !== "snowRidge") assert.equal(w.arena.ice.length, 0, `${biomeId} wave ${wave} has ice`);
      if (biomeId !== "mossBog") assert.equal(w.arena.acid.length, 0, `${biomeId} wave ${wave} has acid`);
      if (biomeId !== "starHall") assert.equal(w.arena.portals.length, 0, `${biomeId} wave ${wave} has portals`);
      for (const group of w.plan) {
        for (const member of group.members) {
          assert.ok(allowed.has(member.type), `off-biome enemy ${member.type} planned in ${biomeId} wave ${wave}`);
        }
      }
      if (w.championPending) {
        assert.ok(allowed.has(w.championPending), `off-biome champion ${w.championPending} in ${biomeId} wave ${wave}`);
      }
      const champ = w.championType(biomeId, wave, makeRng(wave));
      assert.ok(allowed.has(champ), `championType returned off-biome ${champ} for ${biomeId}`);
    }
  }

  // 3. All 6 new biome-native enemies step cleanly and produce finite state
  const aiWorld = world();
  aiWorld.arena.obs = [];
  for (const type of ["sparkMoth", "frostSkater", "cinderSlinger", "sandScarab", "sunLancer", "astralOrb"]) {
    const foe = aiWorld.spawnEnemy(type, 8, 2, { noVariant: true });
    foe.spawnT = 0;
    foe.t = 0;
    foe.los = true;
    for (let i = 0; i < 45; i++) updateEnemy(aiWorld, foe, 1 / 60);
    assert.ok(Number.isFinite(foe.vx) && Number.isFinite(foe.vy), `${type} velocity must stay finite`);
  }
});

test("a portal-triggered Ring Blade return can hit an enemy from its outbound pass", () => {
  const w = new World({ seed: 42, weapon: "ringBlade" });
  w.arena.obs = [];
  w.arena.portals = [{ ax: -4, ay: 0, bx: 4, by: 0 }];
  w.stats.crit = 0;
  const foe = w.spawnEnemy("ironGolem", 6, 2, { noVariant: true });
  foe.spawnT = 0;
  w.fire(0);
  const blade = w.pb[0];
  const initial = foe.hp;
  w.bulletHit(blade, foe);
  const hit = initial - foe.hp;
  assert.ok(hit > 0);
  Object.assign(blade, { x: -4, y: 0 });
  w.updateFeatures(1 / 60);
  assert.equal(blade.back, true);
  const afterOutbound = foe.hp;
  w.probeHit(blade, foe, foe.x, foe.y, false);
  assert.ok(Math.abs(afterOutbound - foe.hp - hit * 1.2 * 1.25) < 1e-8);
  w.time = 1;
  Object.assign(blade, { x: -4, y: 0 });
  w.updateFeatures(1 / 60);
  assert.deepEqual(blade.hits, [foe.id], "additional return warps must not reset the hit list");
});

test("a full shard field stays bounded and preserves every drop's value", () => {
  const w = world();
  w.pickups = [];
  for (let i = 0; i < 260; i++) w.dropShards(0, 0, 1);
  for (let i = 0; i < 100; i++) w.dropShards(0, 0, 33);
  assert.equal(w.pickups.length, 180);
  assert.equal(
    w.pickups.reduce((sum, pickup) => sum + pickup.v, 0),
    3560,
  );
});

test("projectiles in flight cannot add damage or defeat a Guardian after hull failure", () => {
  const w = world();
  w.arena.obs = [];
  w.player.iT = 0;
  const boss = w.spawnBoss("stormWarden");
  Object.assign(boss, { hp: 1, phaseN: 2, spawnT: 0, enraged: true, x: 2, y: 2 });
  w.fire(0);
  const bullet = w.pb[0];
  Object.assign(bullet, { x: boss.x, y: boss.y, age: 0.1, vx: 0, vy: 0 });
  w.hash.build(w.enemies);
  w.hurtPlayer(w.player.hp, w.player.x, w.player.y, "stormWarden");
  const damage = w.dmgDealt;
  w.updatePBullets(1 / 60);
  assert.equal(w.state, "dead");
  assert.equal(w.dmgDealt, damage);
  assert.equal(boss.hp, 1);
  assert.ok(!w.fx.some((event) => event.k === "bossDown"));
});

test("boss medals of the run survive Save & Continue", () => {
  const a = world();
  a.runMedals.push({ id: "stormWarden", name: "Storm Warden", medal: 3, secs: 41, par: 65 });
  const b = new World({ snap: cleanRun(JSON.parse(JSON.stringify(a.snapshot()))), ws: {} });
  assert.deepEqual(b.runMedals, a.runMedals);
  const junk = cleanRun({ ...JSON.parse(JSON.stringify(a.snapshot())), runMedals: [{ id: "nope", name: 1 }, null] });
  assert.deepEqual(junk.runMedals, []);
});

test("velocity damping never accelerates, even with a retention above 1", async () => {
  const { dampVelocity } = await import("../src/core/util.js");
  const actor = { vx: 6, vy: -3 };
  for (let i = 0; i < 30; i++) dampVelocity(actor, 10, 1 / 60);
  assert.ok(Math.abs(actor.vx) <= 6 && Math.abs(actor.vy) <= 3);
  dampVelocity(actor, 0.85, 1 / 60);
  assert.ok(Math.abs(actor.vx) < 6);
});

test("windup enemies brake instead of accelerating while they aim", () => {
  for (const type of ["cinderSlinger", "sunLancer", "astralOrb"]) {
    const w = world();
    const enemy = w.spawnEnemy(type, 6, 0, { noVariant: true });
    enemy.spawnT = 0;
    enemy.st = 1;
    enemy.t = 0.4;
    enemy.vx = 3;
    enemy.vy = 0;
    for (let i = 0; i < 12; i++) updateEnemy(w, enemy, 1 / 60);
    assert.ok(Math.hypot(enemy.vx, enemy.vy) < 3, `${type} should slow down during its windup`);
  }
});

test("Ice Shards splinters chill as frost so Glacier Break can use them", async () => {
  const { updateBossCards } = await import("../src/core/boss-cards.js");
  const w = world();
  const enemy = w.spawnEnemy("coilWalker", 3, 0, { noVariant: true });
  enemy.spawnT = 0;
  enemy.hp = enemy.maxHp = 9999;
  w.hash.build(w.enemies);
  w.splinters = [{ x: enemy.x, y: enemy.y, vx: 0, vy: 0, life: 1, dmg: 1, from: -1 }];
  updateBossCards(w, 1 / 60);
  assert.ok(enemy.frostT > 0 && enemy.slowT > 0);
});

test("boss hit relics keep a minimum gap so rapid-fire builds cannot chain them", async () => {
  const { bossCardBossHit } = await import("../src/core/boss-cards.js");
  const w = world();
  w.up.dragonFang = 1;
  w.stats = computeStats(w.weapon, w.up, w.ws);
  const boss = { boss: true, dead: false, x: 0, y: 4, r: 1.5, id: 999 };
  w.lances = [];
  for (let i = 0; i < 160; i++) bossCardBossHit(w, boss);
  assert.equal(w.lances.length > 0, true, "the first proc fires");
  const first = w.lances.length;
  w.time += 1.3;
  for (let i = 0; i < 16; i++) bossCardBossHit(w, boss);
  assert.equal(w.lances.length, first * 2, "one more proc once the gap has passed, not ten");
});

test("enemy beams and Cinder Slinger bolts lay the debuff their look promises", async () => {
  const { shoot } = await import("../src/core/projectiles.js");
  const w = world();
  w.state = "fight";
  const p = w.player;
  p.iT = 0;
  const bolt = shoot(w, p.x - 0.6, p.y, 0, 0.01, 1, { kind: "cinderBolt", burn: true, src: "cinderSlinger" });
  assert.equal(bolt.burn, true);
  w.updateEBullets(1 / 60);
  assert.ok(p.singeT > 0, "a Cinder Slinger bolt singes");
});

test("every boss ground attack gives at least the minimum warning, in both phases", async () => {
  const { MIN_TELEGRAPH } = await import("../src/core/bosses/shared.js");
  const { bossOrder } = await import("../src/data/enemies.js");
  for (const id of bossOrder) {
    const w = world();
    w.wave = 7;
    w.startWave(7);
    w.planIdx = w.plan.length;
    w.enemies.length = 0;
    w.bossPending = null;
    const boss = w.spawnBoss(id);
    let shortest = Infinity;
    const seen = new Set();
    for (let i = 0; i < 60 * 45 && !boss.dead; i++) {
      if (i === 60 * 20) boss.hp = boss.maxHp * 0.3; // into phase 2 / 3
      w.player.hp = w.stats.maxHp;
      w.step(1 / 60, {});
      for (const h of w.hazards)
        if (!seen.has(h)) {
          seen.add(h);
          if (h.dmg > 0 && !h.friendly && !h.shootable && !h.mine && h.src === id)
            shortest = Math.min(shortest, h.delay);
        }
      w.fx.length = 0;
    }
    assert.ok(Number.isFinite(shortest), `${id}: no ground attack seen in 45 s`);
    assert.ok(shortest >= MIN_TELEGRAPH - 1e-9, `${id}: a ground attack warned for only ${shortest.toFixed(2)} s`);
  }
});

test("Moss Queen's plague pools form where the rain lands, not before", () => {
  const w = world();
  const before = w.arena.acid.length;
  w.hazard({ x: 3, y: 3, r: 1.5, delay: 0.8, dmg: 5, kind: "rain", src: "mossQueen", acidAfter: { r: 1.4, life: 6 } });
  w.state = "fight";
  for (let i = 0; i < 30; i++) w.updateHazards(1 / 60);
  assert.equal(w.arena.acid.length, before, "no pool while the drop is still falling");
  for (let i = 0; i < 40; i++) w.updateHazards(1 / 60);
  assert.equal(w.arena.acid.length, before + 1);
});
