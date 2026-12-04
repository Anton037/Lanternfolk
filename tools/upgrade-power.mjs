// Upgrade power audit: measures what each run upgrade adds to a mid-run build in the real simulation.
// Usage: node tools/upgrade-power.mjs [--weapons lanternGun,brassShotgun] [--seeds 3] [--json out.json]
//
// Two fights per build, both with the player invulnerable and auto-aiming:
//  - "single": one pinned target 5 m away (boss-like single-target damage), 8 s.
//  - "horde": Coil Walkers (one in ten elite) keep pouring in from a ring 7-11 m out and march at the player,
//    16 s; the player rings the Gravity Bell and Fire Burst whenever ready and dashes sideways every 2.5 s.
//    Score = HP removed from enemies (overkill does not count).
// Power = score with the upgrade / score of the base build. The base build is a typical wave-12 kit:
// Stronger Shots 3, Faster Shots 2, Sharp Aim 1, More Health 2.
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ ??= pkg.version;
globalThis.__RL_BUILD__ ??= pkg.riftline.build;
const { World } = await import("../src/core/world.js");
const { computeStats } = await import("../src/core/stats.js");
const { upgradeList } = await import("../src/data/upgrades.js");
const { weaponDefs } = await import("../src/data/weapons.js");

const args = process.argv.slice(2),
  arg = (name, fallback) => {
    const i = args.indexOf("--" + name);
    return i >= 0 ? args[i + 1] : fallback;
  };
const WEAPONS = arg("weapons", Object.keys(weaponDefs).join(",")).split(","),
  SEEDS = Array.from({ length: +arg("seeds", 3) }, (_, i) => i + 1),
  ONLY = arg("only", ""),
  MODE = arg("mode", "damage"),
  BASE = { dmg: 3, rate: 2, crit: 1, hp: 2 };

function makeWorld(seed, weapon, up, hpMul = 3.2) {
  const w = new World({ seed, weapon, threat: 0, ws: {} });
  w.startWave(1);
  w.plan = [];
  w.planIdx = w.planTotal = 0;
  w.enemies.length = 0;
  w.up = { ...up };
  w.stats = computeStats(weapon, w.up, w.ws);
  w.player.gadgetN = w.stats.gadgetMax;
  w.player.dashN = w.stats.dashCharges || 1;
  w.hpMul = hpMul; // 3.2 is about wave 15; the horde uses tougher walkers so overkill does not hide damage gains
  return w;
}

function single(seed, weapon, up) {
  const w = makeWorld(seed, weapon, up),
    p = w.player,
    e = w.spawnEnemy("coilWalker", p.x + 5, p.y, {}),
    x = e.x,
    y = e.y;
  e.hp = e.maxHp = 1e9;
  const start = w.dmgDealt;
  for (let i = 0; i < 480; i++) {
    p.iT = 1;
    Object.assign(e, { x, y, vx: 0, vy: 0, speed: 0 });
    w.ebullets && (w.ebullets.length = 0);
    w.step(1 / 60, { auto: true, assist: true });
  }
  return (w.dmgDealt - start) / 8;
}

function horde(seed, weapon, up) {
  const w = makeWorld(seed, weapon, up, 8),
    p = w.player,
    cx = p.x,
    cy = p.y;
  let removed = 0,
    n = 0;
  const live = new Set(),
    spawn = () => {
      for (let tries = 0; tries < 20; tries++) {
        const a = w.rng.next() * Math.PI * 2,
          d = 7 + w.rng.next() * 4,
          x = cx + Math.cos(a) * d,
          y = cy + Math.sin(a) * d;
        if (w.arena.blocked(x, y, 0.8)) continue;
        const e = w.spawnEnemy("coilWalker", x, y, { elite: n++ % 10 === 9 });
        live.add(e);
        return;
      }
    };
  for (let i = 0; i < 960; i++) {
    p.iT = 1;
    p.hp = w.stats.maxHp;
    w.ebullets && (w.ebullets.length = 0);
    for (const e of live) {
      if (e.dead || !w.enemies.includes(e)) {
        removed += e.maxHp;
        live.delete(e);
      }
    }
    while (live.size < 14) spawn();
    const t = i / 60,
      dashNow = i % 150 === 75,
      side = (i / 150) % 2 < 1 ? 1 : -1;
    w.step(1 / 60, {
      auto: true,
      assist: true,
      gravityBell: i % 30 === 0,
      fireBurst: true,
      dash: dashNow,
      ax: dashNow ? 0 : 0,
      ay: dashNow ? side : 0,
      mx: 0,
      my: dashNow ? side : 0,
    });
    // keep the player near the middle so the ring stays fair
    if (t % 2.5 > 1.25) {
      p.x += (cx - p.x) * 0.05;
      p.y += (cy - p.y) * 0.05;
    }
  }
  for (const e of live) removed += Math.max(0, e.maxHp - Math.max(0, e.hp));
  return removed / 16;
}

// "survive": the player is mortal, circles the middle and dashes every 2.5 s while walkers, gunners, fire pots
// and longshots keep coming. Score = seconds survived (capped at 120). Used for defensive cards.
function survive(seed, weapon, up) {
  const w = makeWorld(seed, weapon, up, 3.2),
    p = w.player,
    cx = p.x,
    cy = p.y,
    types = ["coilWalker", "voltGunner", "firePot", "coilWalker", "longshot", "voltGunner"];
  w.dmgMul = (w.dmgMul || 1) * 1.6;
  p.hp = w.stats.maxHp;
  let n = 0;
  const live = new Set();
  for (let i = 0; i < 7200; i++) {
    for (const e of live) if (e.dead || !w.enemies.includes(e)) live.delete(e);
    while (live.size < 12) {
      const a = w.rng.next() * Math.PI * 2,
        d = 8 + w.rng.next() * 4,
        x = cx + Math.cos(a) * d,
        y = cy + Math.sin(a) * d;
      if (w.arena.blocked(x, y, 0.8)) continue;
      live.add(w.spawnEnemy(types[n % types.length], x, y, { elite: n++ % 10 === 9 }));
    }
    const ang = Math.atan2(p.y - cy, p.x - cx) + 0.6,
      tx = cx + Math.cos(ang) * 4 - p.x,
      ty = cy + Math.sin(ang) * 4 - p.y;
    w.step(1 / 60, {
      auto: true,
      assist: true,
      mx: tx,
      my: ty,
      dash: i % 150 === 75,
      gravityBell: i % 30 === 0,
      fireBurst: true,
    });
    if (!p.alive || p.hp <= 0) return i / 60;
  }
  return 120;
}

const avg = (f, weapon, up) => SEEDS.reduce((s, seed) => s + f(seed, weapon, up), 0) / SEEDS.length;

const candidates = upgradeList.filter(
  (u) => !u.evo && !u.boss && u.id !== "heal" && (!ONLY || ONLY.split(",").includes(u.id)),
);
const out = {};
for (const weapon of WEAPONS) {
  if (MODE === "survive") {
    const base = avg(survive, weapon, BASE);
    out[weapon] = { base };
    process.stderr.write(`${weapon}: base survives ${base.toFixed(1)} s\n`);
    for (const u of candidates) {
      const row = {};
      for (const lv of [...new Set([1, Math.min(u.max, 3)])]) {
        row["l" + lv] = avg(survive, weapon, { ...BASE, [u.id]: (BASE[u.id] || 0) + lv }) / base;
      }
      out[weapon][u.id] = row;
      process.stderr.write(
        `  ${u.id.padEnd(13)} r${u.rarity} ` +
          Object.entries(row)
            .map(([k, v]) => `${k} ${v.toFixed(2)}`)
            .join("  ") +
          "\n",
      );
    }
    continue;
  }
  const baseS = avg(single, weapon, BASE),
    baseH = avg(horde, weapon, BASE);
  out[weapon] = { base: { single: baseS, horde: baseH } };
  process.stderr.write(`${weapon}: base single ${baseS.toFixed(0)} horde ${baseH.toFixed(0)}\n`);
  for (const u of candidates) {
    const row = {};
    for (const lv of [1, Math.min(u.max, 3)]) {
      if (lv === 1 && row.l1) continue;
      const up = { ...BASE, [u.id]: (BASE[u.id] || 0) + lv };
      const s = avg(single, weapon, up) / baseS,
        h = avg(horde, weapon, up) / baseH;
      row["l" + lv] = { single: s, horde: h };
    }
    out[weapon][u.id] = row;
    process.stderr.write(
      `  ${u.id.padEnd(13)} r${u.rarity} L1 ${row.l1.single.toFixed(2)}/${row.l1.horde.toFixed(2)}` +
        (row.l3 || row.l2
          ? `  L${row.l3 ? 3 : 2} ${(row.l3 || row.l2).single.toFixed(2)}/${(row.l3 || row.l2).horde.toFixed(2)}`
          : "") +
        "\n",
    );
  }
}
const json = arg("json", "");
if (json) fs.writeFileSync(json, JSON.stringify(out, null, 1));
