// Headless damage-per-second measurement for the weapon cards: the real simulation fires its auto-aim at
// pinned coil walkers 5 m away (one target, or a pack of five) with no crafts, for ten seconds.
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../../package.json", import.meta.url)));
globalThis.__RL_VERSION__ ??= pkg.version;
globalThis.__RL_BUILD__ ??= pkg.riftline.build;
const { World } = await import("../../src/core/world.js");

export function measureDps(weapon, targets, seeds = [1, 2, 3]) {
  let total = 0;
  for (const seed of seeds) {
    const w = new World({ seed, weapon, threat: 0, ws: {} });
    w.startWave(1);
    w.plan = [];
    w.planIdx = w.planTotal = 0;
    w.enemies.length = 0;
    const p = w.player,
      pack = [];
    for (let i = 0; i < targets; i++) {
      const a = (i / targets) * Math.PI * 2,
        e = w.spawnEnemy("coilWalker", p.x + 5 + Math.cos(a) * 1.2, p.y + Math.sin(a) * 1.2, {});
      e.hp = e.maxHp = 1e9;
      pack.push([e, e.x, e.y]);
    }
    const start = w.dmgDealt;
    for (let i = 0; i < 600; i++) {
      p.iT = 1;
      for (const [e, x, y] of pack) Object.assign(e, { x, y, vx: 0, vy: 0, speed: 0 });
      w.ebullets && (w.ebullets.length = 0);
      w.step(1 / 60, { auto: true, assist: true });
    }
    total += (w.dmgDealt - start) / 10;
  }
  return total / seeds.length;
}
