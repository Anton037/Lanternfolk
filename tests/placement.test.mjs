import assert from "node:assert/strict";
import test from "node:test";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { World } = await import("../src/core/world.js");
const { enemyDefs } = await import("../src/data/enemies.js");

const world = (seed = 731) => new World({ seed, weapon: "lanternGun", threat: 0, ws: {} });
const events = {
  lanternYard: "festival",
  snowRidge: "snowWind",
  mossBog: "fireflies",
  starHall: "starPaths",
  emberHill: "hotWind",
  sunDunes: "sandstorm",
};

function checkPlacement(arena, circles, label) {
  for (let i = 0; i < circles.length; i++) {
    const { x, y, r } = circles[i];
    assert.ok(!arena.outside(x, y, r), `${label}, outside at ${x}, ${y}`);
    assert.ok(!arena.blocked(x, y, r), `${label}, cover overlap at ${x}, ${y}`);
    assert.ok(!arena.featureBlocked(x, y, r), `${label}, hazard overlap at ${x}, ${y}`);
    for (const other of circles.slice(0, i)) {
      assert.ok(Math.hypot(other.x - x, other.y - y) >= r + other.r, `${label}, objects overlap`);
    }
  }
}

test("seeded supply caches leave room around cover and biome event hazards", () => {
  for (const [biome, event] of Object.entries(events)) {
    for (const seed of [42, 731]) {
      const w = world(seed);
      w.route = [biome];
      w.endless = true;
      w.eventFor = () => event;
      for (const wave of [4, 8, 23, 46, 65]) {
        w.startWave(wave);
        const label = `${biome}, seed ${seed}, wave ${wave}`;
        const sites = w.pickups.filter(({ cache }) => cache).map(({ x, y }) => ({ x, y, r: 0.35 }));
        checkPlacement(w.arena, sites, label);
      }
      // Restart the same wave after an earlier copy of it acquired temporary cover.
      w.startWave(46);
      const caches = w.pickups.filter(({ cache }) => cache).map(({ x, y }) => ({ x, y }));
      w.arena.obs.push({ t: "c", x: 0, y: 0, r: 5, glassSpire: true });
      w.startWave(46, 0, true);
      assert.deepEqual(
        w.pickups.filter(({ cache }) => cache).map(({ x, y }) => ({ x, y })),
        caches,
      );
      assert.ok(!w.arena.obs.some(({ glassSpire }) => glassSpire));
    }
  }
});

test("a wave waits for space and then places all its enemies at distinct arrivals", () => {
  const w = world();
  const { arena } = w;
  const members = Array.from({ length: 14 }, () => ({ type: "ironGolem", elite: true }));
  w.plan = [{ gap: 2, members }];
  w.groupT = 0;
  arena.obs = [{ t: "b", x: 0, y: 0, w: arena.W, h: arena.H }];
  w.updateSpawns(0.1);
  assert.equal(w.planIdx, 0);
  assert.equal(w.markers.length, 0);

  arena.obs = [{ t: "b", x: -8, y: -8, w: 1.2, h: 3 }];
  arena.acid = [{ x: -8, y: 8, r: 0.3, grow: { to: 3.1 } }];
  arena.portals = [{ ax: 8, ay: -9, bx: -9, by: 1, next: { ax: 11, ay: -5, bx: -12, by: 7 } }];
  assert.ok(w.queueEnemySpawn("kettleGuard", { elite: true, champion: true }));
  w.updateSpawns(0.5);
  assert.equal(w.planIdx, 1);
  assert.equal(w.markers.length, 15);
  const markers = w.markers.map((marker) => ({
    ...marker,
    r: enemyDefs[marker.type].r * 1.3 * (marker.champion ? 1.3 : 1),
  }));
  checkPlacement(arena, markers, "crowded arrivals");
  w.updateMarkers(2);
  assert.equal(w.enemies.length, 15);
  assert.equal(w.markers.length, 0);
});

test("Star Heart's arrival clears the portal and keeps the boss facing the arena", () => {
  const w = world();
  w.route = ["lanternYard", "mossBog", "snowRidge", "starHall"];
  w.startWave(20);
  assert.equal(w.bossPending, "starHeart");
  w.waveT = 2;
  w.updateSpawns(0);
  assert.equal(w.bossPending, null);
  assert.equal(w.boss.type, "starHeart");
  checkPlacement(w.arena, [w.boss], "boss arrival");
  assert.ok(w.boss.y < w.player.y);
});

test("Lantern Festival rewards three traversable checkpoints once and rebuilds them on a wave resume", () => {
  for (const seed of [1, 42, 731, 917, 65535]) {
    const w = world(seed);
    const wave = w.biomeEventWave(1);
    w.startWave(wave);
    const { lanterns } = w.bioEv;
    assert.equal(lanterns.length, 3);
    checkPlacement(w.arena, lanterns, "festival lantern");
    w.player.hp = 5;
    w.player.fireBurst = 0;
    for (const { x, y } of lanterns) {
      Object.assign(w.player, { x, y });
      w.updateFeatures(1 / 60);
      w.updateFeatures(1 / 60);
    }
    assert.equal(w.bioEv.lit, 3);
    assert.equal(w.player.fireBurst, 90);
    assert.equal(w.player.hp, 5 + Math.ceil(w.stats.maxHp * 0.25));
    assert.deepEqual(
      w.fx.filter((event) => event.label === "Lantern lit").map((event) => event.amount),
      [8, 8, 8],
    );
    w.startWave(wave, 0, true);
    assert.equal(w.bioEv.lit, 0);
    assert.deepEqual(
      w.bioEv.lanterns,
      lanterns.map((lantern) => ({ ...lantern, lit: false })),
    );
  }
});
