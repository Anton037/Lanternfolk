// Exercise real attack state machines and presentation consumers, rather than testing only model construction.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { Node as Group, MeshNode as Mesh } from "../src/engine/scene.js";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { World } = await import("../src/core/world.js"),
  { updateBoss, updateEnemy, bossPatterns, OVERDRIVE } = await import("../src/core/boss-ai.js"),
  { bossDefs, enemyDefs, bossByBiome } = await import("../src/data/enemies.js"),
  { weaponDefs } = await import("../src/data/weapons.js"),
  { BOSS_CARD } = await import("../src/core/boss-cards.js"),
  { biomeList, biomesById, planBiomeRoute } = await import("../src/data/biomes.js"),
  { buildLayout } = await import("../src/core/arena.js"),
  { makeRng, hashString } = await import("../src/core/util.js"),
  { BOSS_EFFECTS, ENEMY_EFFECTS, WEAPON_EFFECTS, BEAM_EFFECTS, shotVoiceFor, attackSurface } =
    await import("../src/data/combat-effects.js"),
  { physicalProfile } = await import("../src/audio/physical-voices.js"),
  { attackVoice, SoundEngine } = await import("../src/audio/sound.js"),
  { WeaponEffectsView } = await import("../src/render/weapon-effects-view.js"),
  { ActorEffectsView } = await import("../src/render/actor-effects-view.js");
const world = (weapon = "lanternGun") => new World({ seed: 731, weapon, threat: 0, ws: {} });
const keys = (o) => Object.keys(o).sort();

test("every current actor, weapon and biome has a complete effects identity", () => {
  assert.deepEqual(keys(BOSS_EFFECTS), keys(bossDefs));
  assert.deepEqual(keys(bossDefs), [...new Set(Object.values(bossByBiome))].sort());
  for (const registry of [bossPatterns, OVERDRIVE, BOSS_CARD]) assert.deepEqual(keys(registry), keys(bossDefs));
  assert.deepEqual(keys(ENEMY_EFFECTS), keys(enemyDefs));
  assert.deepEqual(keys(WEAPON_EFFECTS), keys(weaponDefs));
  assert.equal(new Set(Object.values(BOSS_EFFECTS).map((e) => e.projectile)).size, 6);
  assert.equal(new Set(Object.values(BOSS_EFFECTS).map((e) => e.shot)).size, 6);
  assert.equal(new Set(Object.values(WEAPON_EFFECTS).map((e) => e.projectile)).size, 7);
  for (const [id, fx] of Object.entries(BOSS_EFFECTS)) {
    const p = physicalProfile(shotVoiceFor({ type: "boss", boss: id }));
    assert.equal(p.family, fx.shot, `${id}: must not fall back to another weapon family`);
  }
});

test("all boss patterns and Overdrives retain their source through shots, zones, beams and events", (t) => {
  let patterns = 0,
    shots = 0;
  for (const [type, attacks] of Object.entries(bossPatterns)) {
    let bossShots = 0;
    for (const phase of type === "starHeart" ? [1, 2, 3] : [1, 3])
      for (const attack of new Set([...attacks, OVERDRIVE[type]])) {
        const enraged = phase === 3;
        const w = world(),
          biome = Object.keys(bossByBiome).find((id) => bossByBiome[id] === type) || "emberHill";
        w.route = [biome];
        w.startWave(5);
        w.arena.obs = [];
        w.enemies = [];
        w.player.x = 8;
        w.player.y = 4;
        w.spawnBoss(type);
        const b = w.boss;
        Object.assign(b, {
          x: 0,
          y: 0,
          spawnT: 0,
          st: attack,
          t: 0,
          t2: 0,
          n: 0,
          spin: 0.2,
          ta: 0,
          enraged,
          phaseN: phase,
        });
        b.hp = b.maxHp * (phase === 2 ? 0.55 : enraged ? 0.25 : 0.9);
        w._src = type;
        w.fx = [];
        w.eb = [];
        w.hazards = [];
        w.beams = [];
        for (let frame = 0; frame < 450 && b.st !== "walk"; frame++) {
          w.time += 1 / 30;
          updateBoss(w, b, 1 / 30);
        }
        assert.equal(b.st, "walk", `${type}/${attack}: pattern did not complete`);
        for (const shot of w.eb) {
          assert.equal(shot.src, type, `${type}/${attack}: lost projectile source`);
          assert.equal(shot.kind, BOSS_EFFECTS[type].projectile, `${type}/${attack}: wrong projectile`);
        }
        for (const h of w.hazards) assert.equal(h.src, type, `${type}/${attack}: lost zone source`);
        for (const beam of w.beams) {
          assert.equal(beam.src, type, `${type}/${attack}: lost beam source`);
          assert.ok(BEAM_EFFECTS[beam.skin], `${type}/${attack}: unthemed beam`);
        }
        for (const event of w.fx) assert.equal(event.src, type, `${type}/${attack}/${event.k}: lost effect source`);
        bossShots += w.eb.length;
        patterns++;
      }
    assert.ok(bossShots > 0, `${type}: no actual shots exercised`);
    shots += bossShots;
  }
  assert.ok(patterns >= 70 && shots > 500, `${patterns} patterns, ${shots} shots`);
  t.diagnostic(`${patterns} normal, middle-phase and enraged attack cases; ${shots} source-checked projectiles.`);
});

test("Ember King's molten trench stays cold until each segment's warning ends", () => {
  const w = world();
  w.route = ["emberHill"];
  w.startWave(5);
  w.player.x = 8;
  w.player.y = 0;
  const boss = w.spawnBoss("emberKing");
  Object.assign(boss, { x: 0, y: 0, st: "barrage", spawnT: 0, t: 0, n: 0 });

  updateBoss(w, boss, 1 / 60);
  updateBoss(w, boss, 0.8);
  const delay = Math.min(...w.hazards.map((h) => h.delay));
  assert.equal(w.hazards.length, 9);
  assert.equal(w.burnPools.length, 0);

  w.updateHazards(delay - 0.01);
  assert.equal(w.burnPools.length, 0);
  w.updateHazards(0.02);
  assert.equal(w.burnPools.length, 3);
  assert.ok(w.burnPools.every((pool) => pool.hostile && pool.src === boss.type && pool.life === 3.5));
  w.updateHazards(0.12);
  assert.equal(w.burnPools.length, 6);
  w.updateHazards(0.12);
  assert.equal(w.burnPools.length, 9);
});

test("every ranged enemy uses its own projectile and shot voice in actual AI", () => {
  for (const [type, fx] of Object.entries(ENEMY_EFFECTS)) {
    const w = world();
    w.arena.obs = [];
    w.player.x = 10;
    w.player.y = 0;
    const e = w.spawnEnemy(type, 0, 0, { noVariant: true });
    Object.assign(e, { spawnT: 0, t: 0, los: true });
    w._src = type;
    w.fx = [];
    for (let frame = 0; frame < 300 && !w.eb.length; frame++) {
      w.time += 1 / 30;
      updateEnemy(w, e, 1 / 30);
    }
    if (!fx.projectile) {
      assert.equal(w.eb.length, 0, `${type}: ranged behavior needs an explicit identity`);
      continue;
    }
    assert.ok(w.eb.length, `${type}: no actual shot`);
    for (const shot of w.eb) assert.equal(shot.kind, fx.projectile, type);
    const events = w.fx.filter((e) => e.k === "eshot");
    assert.ok(events.length, type);
    for (const event of events) assert.equal(shotVoiceFor(event), fx.shot, type);
    assert.equal(physicalProfile(fx.shot).family, fx.shot);
  }
});

test("barrel openings determine enemy shot and flash origins, including off-centre volleys", () => {
  const gun = (type, elite = false) => {
    const w = world();
    w.arena.obs = [];
    w.player.x = 0;
    w.player.y = 10;
    const enemy = w.spawnEnemy(type, 0, 0, { elite, noVariant: true });
    Object.assign(enemy, { spawnT: 0, st: 1, t2: 0.001, ta: Math.PI / 2, anchored: true, los: true });
    return { w, enemy };
  };
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} != ${expected}`);
  const fired = (w) => w.fx.find(({ k }) => k === "eshot");

  const brass = gun("snapdragon");
  updateEnemy(brass.w, brass.enemy, 1 / 60);
  close(brass.w.eb[0].x, 0.38);
  close(brass.w.eb[0].y, 0.96);
  close(brass.w.eb[0].launchHeight, 0.76);
  assert.equal(brass.enemy.vx, 0);
  assert.equal(brass.enemy.vy, 0);
  Object.assign(brass.enemy, { st: 1, t2: 0.001 });
  updateEnemy(brass.w, brass.enemy, 1 / 60);
  close(brass.w.eb[1].x, -0.38);

  const tower = gun("watchTower", true);
  updateEnemy(tower.w, tower.enemy, 1 / 60);
  assert.equal(tower.w.eb.length, 3);
  assert.equal(fired(tower.w).muzzles.length, 2);
  close(tower.w.eb[0].x, 0.24 * 1.3);
  close(tower.w.eb[2].x, -0.24 * 1.3);
  close(tower.w.eb[0].y, 1.16 * 1.3);
  for (const shot of tower.w.eb)
    assert.ok(fired(tower.w).muzzles.some((m) => m.x === shot.x && m.y === shot.y && m.height === shot.launchHeight));

  const sniper = gun("longshot");
  updateEnemy(sniper.w, sniper.enemy, 1 / 60);
  close(sniper.w.eb[0].y, 1.66);
  sniper.w.arena.obs = [{ t: "b", x: 0, y: 0.75, w: 0.35, h: 0.1 }];
  Object.assign(sniper.enemy, { st: 1, t2: 0.001 });
  updateEnemy(sniper.w, sniper.enemy, 1 / 60);
  assert.equal(sniper.w.eb.length, 1, "a barrel cannot skip cover between it and its owner");
});

test("explicit attack sources override ambient context and matching surfaces drive both sound and look", () => {
  const w = world();
  w._src = "blossomStag";
  w.fx = [];
  assert.equal(w.hazard({ x: 0, y: 0, r: 1, src: "emberKing" }).src, "emberKing");
  assert.equal(w.beam({ x: 0, y: 0, a: 0, src: "sandDragon", skin: "sun" }).src, "sandDragon");
  w.explode(0, 0, 1, 0, { kind: "stomp", src: "emberKing" });
  assert.equal(w.fx.at(-1).src, "emberKing");
  const cases = [
    ["stomp", "emberKing", "lavaCrack", "aLava"],
    ["stomp", "blossomStag", "crack", "aQuake"],
    ["stomp", "sandDragon", "glass", "aGlass"],
    ["rain", "mossQueen", "acid", "aAcid"],
    ["rain", "starHeart", "rift", "aRift"],
  ];
  for (const [kind, source, surface, voice] of cases) {
    assert.equal(attackSurface(kind, source, "blossomMeadow"), surface);
    assert.equal(attackVoice(kind, source, "blossomMeadow"), voice);
  }
  assert.equal(attackSurface("acornLobber", "acornLobber", "snowRidge", true), "frost");
  assert.equal(attackVoice("acornLobber", "acornLobber", "snowRidge", true), "aIce");
});

class Pool {
  constructor(geometry, material, max = Infinity) {
    this.mesh = new Mesh(geometry, material);
    this.max = max;
    this.n = 0;
  }
  y(...values) {
    assert.ok(values.every(Number.isFinite));
    return this.n < this.max ? this.n++ : -1;
  }
  yr(...values) {
    return this.y(...values);
  }
  seg(...values) {
    return this.y(...values);
  }
  col() {}
  colC() {}
}
test("all seven real player shots reach their distinct render path without mutating simulation shots", () => {
  for (const weapon of keys(weaponDefs)) {
    const w = world(weapon);
    w.fire(0);
    for (const b of w.pb) b.age = 0.15;
    const before = JSON.stringify(w.pb),
      r = {
        scene: new Group(),
        time: 8,
        discPool: new Pool(),
        rocketBodies: new Pool(),
        sprites: { bb: () => 0, colC() {} },
        smokeView: { emit() {} },
        B: {},
      };
    const view = new WeaponEffectsView(r, Pool);
    view.draw(1 / 60, w);
    assert.equal(JSON.stringify(w.pb), before, `${weapon}: rendering changed a live shot`);
    if (weapon === "sparkWand") assert.ok(view.segmentsPool.n >= 18, "Arc Caster must draw an inlaid trace");
    else if (weapon === "fireBellows")
      assert.equal(view.flamePool.n, w.pb.length * 2, "Ember Jet must draw crossed flame ribbons");
    else if (weapon === "ringBlade") assert.ok(r.discPool.n > 0);
    else if (weapon === "emberLauncher") assert.ok(r.rocketBodies.n > 0 && view.flamePool.n > 0);
    else assert.ok(view.segmentsPool.n > 0, weapon);
    for (const p of view.list) {
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
  }
});

test("every Arc Caster shot remains visible at the simulation projectile cap", () => {
  const w = world("sparkWand");
  w.fire(0);
  const shot = w.pb[0];
  w.pb = Array.from({ length: 420 }, (_, i) => ({
    ...shot,
    id: i + 1,
    x: (i % 21) - 10,
    y: Math.floor(i / 21) - 10,
    age: 0.2,
  }));
  const r = { scene: new Group(), time: 8 },
    view = new WeaponEffectsView(r, Pool);
  view.draw(1 / 60, w);
  assert.equal(view.segmentsPool.n, 420 * 9, "shorter arcs still render every projectile under saturation");
  assert.ok(view.segmentsPool.n < view.segmentsPool.max);
  for (const p of view.list) {
    p.mesh.geometry.dispose();
    p.mesh.material.dispose();
  }
});

test("electric projectile contours remain steady as the sheen travels", () => {
  const r = { scene: new Group(), time: 0 };
  const view = new WeaponEffectsView(r, Pool);
  let segments = [];
  view.segment = (...args) => segments.push(args);
  view.arc(2, 3, 0.4, 2, 0.23, 15, 1.4, 8);
  const before = segments;
  segments = [];
  r.time = 0.09;
  view.arc(2, 3, 0.4, 2, 0.23, 15, 1.4, 8);
  assert.deepEqual(
    segments.map((s) => s.slice(0, 7)),
    before.map((s) => s.slice(0, 7)),
  );
  assert.ok(
    segments.some((s, i) => s[7] !== before[i][7]),
    "the light moves along the fixed contours",
  );
});

test("motion and summon effects no longer borrow unrelated actor palettes", () => {
  const bursts = [],
    rings = [],
    r = {
      burst: (...args) => bursts.push(args),
      ring: (...args) => rings.push(args),
      debrisBurst() {},
      line() {},
      flash() {},
      addShake() {},
      smokeView: { emit() {} },
    };
  const view = new ActorEffectsView(r);
  view.consume({ k: "hatch", src: "emberKing", x: 0, y: 0, big: true }, 1);
  assert.ok(bursts.some((b) => b[5].getHex() === BOSS_EFFECTS.emberKing.color));
  assert.ok(!bursts.some((b) => b[5].getHex() === BOSS_EFFECTS.mossQueen.color));
  bursts.length = rings.length = 0;
  view.consume({ k: "blink", src: "bogHopper", leap: true, x: 0, y: 0 }, 1);
  assert.equal(rings.length, 0, "a physical leap must not open a teleport ring");
  view.consume({ k: "blink", src: "sandDragon", x: 0, y: 0 }, 1);
  assert.ok(!bursts.some((b) => b[5].getHex() === BOSS_EFFECTS.iceCrystal.color));
});

test("sound consumption preserves source-aware summons, beam warnings and the Sand Dragon shot", () => {
  const played = [],
    engine = {
      live: () => true,
      play: (...args) => played.push(args),
      bossPush() {},
      bossEnd() {},
      biome: "emberHill",
    };
  SoundEngine.prototype.consume.call(
    engine,
    [
      { k: "eshot", type: "boss", boss: "sandDragon" },
      { k: "hatch", src: "emberKing", big: true },
      { k: "blink", src: "bogHopper", leap: true },
      { k: "beamWarn", skin: "rift" },
    ],
    null,
  );
  assert.deepEqual(
    played.map((p) => p[0]),
    ["eshotDragon", "hatch", "leap", "bwRift"],
  );
  assert.equal(played[1][1].src, "emberKing");
  assert.notEqual(
    physicalProfile("hatch", { src: "emberKing" }).sample,
    physicalProfile("hatch", { src: "mossQueen" }).sample,
  );
});

test("biome map geometry and 6-biome run routes remain deterministic across all 6 biomes", () => {
  for (const biome of Object.values(biomesById)) {
    const first = buildLayout(biome, 4242, 3, false);
    const second = buildLayout(biome, 4242, 3, false);
    assert.equal(
      createHash("sha256").update(JSON.stringify(first)).digest("hex"),
      createHash("sha256").update(JSON.stringify(second)).digest("hex"),
      `${biome.id}: deterministic seeded layout`,
    );
  }
  for (const seed of [101, 202, 303, 404]) {
    const route = planBiomeRoute(makeRng(hashString(seed + ":route")));
    assert.equal(route.length, 6);
    assert.equal(route[0], "blossomMeadow");
    assert.equal(route[5], "starHall");
    assert.equal(new Set(route).size, 6);
  }
});

test("SENTINEL_BEAMS covers every biome, flames use the flame shader, and boss phase shifts emit one cue", async () => {
  const { SENTINEL_BEAMS } = await import("../src/data/combat-effects.js");
  const { biomeList } = await import("../src/data/biomes.js");
  for (const b of biomeList) {
    assert.ok(SENTINEL_BEAMS[b.id], `${b.id}: missing Crystal Tower beam skin`);
  }
  assert.equal(SENTINEL_BEAMS.starHall, "rift");

  const view = new WeaponEffectsView({ scene: new Group(), time: 1 }, Pool);
  const flames = view.flames();
  assert.equal(flames.mesh.material.shader, "flame");
  flames.mesh.geometry.dispose();
  flames.mesh.material.dispose();

  for (const id of keys(bossDefs)) {
    const w = world();
    w.startWave(5);
    w.spawnBoss(id);
    w.boss.spawnT = 0;
    w.fx.length = 0;
    w.boss.hp = w.boss.maxHp * 0.4;
    updateBoss(w, w.boss, 0.05);
    const phaseCues = w.fx.filter((e) => e.k === "phase" || e.k === "enrage");
    assert.equal(phaseCues.length, 1, `${id}: expected one phase/enrage cue, got ${phaseCues.map((e) => e.k)}`);
    assert.equal(phaseCues[0].k, id === "starHeart" ? "phase" : "enrage", id);
    if (id === "starHeart") {
      assert.equal(phaseCues[0].n, 2);
      w.fx.length = 0;
      w.boss.hp = w.boss.maxHp * 0.2;
      updateBoss(w, w.boss, 0.05);
      const p3 = w.fx.filter((e) => e.k === "phase" || e.k === "enrage");
      assert.equal(p3.length, 1, "starHeart phase 3 should emit one cue");
      assert.equal(p3[0].k, "phase");
      assert.equal(p3[0].n, 3);
    }
  }
});

test("enemies and Champions carry matching spawnDur and emit facing/knockback on kill", () => {
  const w = world();
  w.startWave(2);
  const grunt = w.spawnEnemy("smallBug", 3, 2);
  assert.equal(grunt.spawnDur, grunt.spawnT);
  const champ = w.spawnEnemy("ironGolem", -3, 2, { elite: true, champion: true });
  assert.equal(champ.spawnT, 0.8);
  assert.equal(champ.spawnDur, 0.8);
  grunt.face = 1.25;
  grunt.kx = 4.5;
  grunt.ky = -2.25;
  w.fx.length = 0;
  w.killEnemy(grunt);
  const killEv = w.fx.find((e) => e.k === "kill");
  assert.ok(killEv, "expected kill event");
  assert.equal(killEv.face, 1.25);
  assert.equal(killEv.kx, 4.5);
  assert.equal(killEv.ky, -2.25);
});

test("Dart Sprites, Storm Carriers, Frost Skaters and Sand Scarabs give a short aim beat at the old attack rhythm", () => {
  // old: cooldown base + random range, then the attack (a lunge lasts `lunge` s)
  const cases = [
    { type: "dartSprite", event: "charge", base: 2.2, range: 0.8, lunge: 0 },
    { type: "hiveBalloon", event: "aim", base: 2.4, range: 1.0, lunge: 0 },
    { type: "frostSkater", event: "charge", base: 1.6, range: 0.9, lunge: 0.55 },
    { type: "sandScarab", event: "charge", base: 1.1, range: 0.6, lunge: 0.42 },
  ];
  const dt = 1 / 60;
  for (const { type, event, base, range, lunge } of cases) {
    const w = world();
    w.arena.obs = [];
    w.player.x = 0;
    w.player.y = 0;
    const ranged = !lunge;
    const start = ranged ? 10 : 6;
    const e = w.spawnEnemy(type, start, 0, { noVariant: true });
    Object.assign(e, { spawnT: 0, t: 0, los: true });
    w.fx = [];
    const attacks = [];
    let windupAt = null;
    let prevSt = 0;
    for (let frame = 0; frame < 60 * 14 && attacks.length < 5; frame++) {
      w.time += dt;
      e.los = true;
      if (e.st === 0 && !ranged) Object.assign(e, { x: start, y: 0 });
      const shots = w.eb.length;
      updateEnemy(w, e, dt);
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.st === 1 && prevSt !== 1) {
        windupAt = w.time;
        assert.ok(
          w.fx.some((f) => f.k === event && f.type === type),
          `${type}: the aim beat has a sound cue`,
        );
      }
      const attacked = ranged ? w.eb.length > shots : e.st === 2 && prevSt === 1;
      if (attacked) {
        assert.ok(windupAt != null, `${type}: attacked with no aim beat`);
        const beat = w.time - windupAt;
        assert.ok(beat >= 0.24 && beat <= 0.36, `${type}: aim beat ${beat.toFixed(3)} s`);
        attacks.push(w.time);
        windupAt = null;
      }
      prevSt = e.st;
      w.fx.length = 0;
    }
    assert.ok(attacks.length >= 4, `${type}: ${attacks.length} attacks`);
    for (let i = 1; i < attacks.length; i++) {
      const gap = attacks[i] - attacks[i - 1];
      assert.ok(
        gap >= base + lunge - 2 * dt && gap <= base + range + lunge + 2 * dt,
        `${type}: ${gap.toFixed(2)} s between attacks keeps the old rhythm`,
      );
    }
  }
});
