import { nextBossAttack } from "./shared.js";
import { moveBoss, bossVolley, endBossAttack, shootRing } from "./shared.js";
import { TAU, clamp } from "../util.js";

export function updateStarHeart(game, boss, dt, aim, dist, shotDmg, rage) {
  const player = game.player;

  const phase = boss.phaseN;
  moveBoss(game, boss, dt, aim, dist, 0.2);
  if (boss.st === "spiral") {
    // Portal-Refracted Orrery: dual counter-rotating armillary star-spirals + orbs refracted out of the arena portals!
    const arms = 3 + phase,
      portals = game.arena.portals || [];
    boss.t2 += dt;
    const interval = phase === 3 ? 0.1 : 0.12;
    for (; boss.t2 > interval;) {
      boss.t2 -= interval;
      boss.ta = (boss.ta || 0) + 0.21;
      const step = boss.n++,
        counter = phase >= 2 && step % 2 === 1,
        base = counter ? -boss.ta : boss.ta,
        spd = counter ? 7.6 + phase * 0.4 : 5.4 + phase * 0.35;
      for (let k = 0; k < arms; k++) {
        game.shoot(boss.x, boss.y, base + (k / arms) * TAU, spd, shotDmg, { r: counter ? 0.23 : 0.27 });
      }
      // Refract orbs through the arena's portal mouths every 4th pulse
      if (portals.length && step % 4 === 0) {
        const p = portals[step % portals.length],
          mx = step % 8 === 0 ? p.ax : p.bx,
          my = step % 8 === 0 ? p.ay : p.by,
          pAim = Math.atan2(player.y - my, player.x - mx);
        game.shoot(mx, my, pAim, 8.2, shotDmg * 0.9, { r: 0.26, warpT: 0.45 });
      }
      bossVolley(game, boss, 0.3);
    }
    if (boss.t > 3) endBossAttack(boss, 1.2);
    return;
  }
  if (boss.st === "summon") {
    if (boss.n === 0) {
      boss.n = 1;
      let types =
        phase === 1
          ? ["blinkBlade", "dartSprite", "blinkBlade", "dartSprite"]
          : phase === 2
            ? ["starGhost", "blinkBlade", "dartSprite", "starGhost"]
            : ["starSpider", "starGhost", "blinkBlade", "starSpider"];
      const room = Math.max(0, 74 - game.enemies.length - game.markers.length);
      types = types.slice(0, room);
      const placed = types.filter((type) => game.queueEnemySpawn(type, { dur: 1, boss: boss.type })).length;
      if (placed) game.emit("portal", { x: boss.x, y: boss.y, n: placed, src: "starHeart" });
    }
    if (boss.t > 1) endBossAttack(boss, 1.2);
    return;
  }
  if (boss.st === "ring") {
    if (boss.t >= 0.32 + boss.n * 0.56 && boss.n < 2 + phase) {
      const count = 20 + phase * 5,
        points = phase >= 3 ? 6 : 5,
        start = boss.spin + boss.n * 0.32;
      for (let k = 0; k < count; k++) {
        const a = start + (k / count) * TAU,
          starWave = Math.abs(Math.cos((k * points * Math.PI) / count));
        game.shoot(boss.x, boss.y, a, 5.2 + 2.8 * starWave, shotDmg, { r: 0.26 });
      }
      bossVolley(game, boss);
      boss.n++;
    }
    if (boss.t > 0.32 + (2 + phase) * 0.56 + 0.35) endBossAttack(boss, 1.3);
    return;
  }
  if (boss.st === "cross") {
    if (phase === 1) {
      nextBossAttack(game, boss);
      return;
    }
    if (boss.n === 0) {
      boss.n = 1;
      const count = phase === 3 ? 4 : 3,
        rot = (game.rng.chance(0.5) ? 1 : -1) * (phase === 3 ? 0.52 : 0.4);
      for (let k = 0; k < count; k++) {
        game.beam({
          x: boss.x,
          y: boss.y,
          a: aim + 0.6 + (k / count) * TAU,
          rot,
          warn: 1.2,
          dur: 3.1,
          w: 0.9,
          dmg: boss.dmg,
          follow: boss,
          len: 34,
          skin: "rift",
        });
      }
      game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "rift", src: "starHeart" });
    }
    if (phase === 3) boss.t2 += dt;
    if (phase === 3 && boss.t2 > 0.72) {
      boss.t2 = 0;
      for (let k = -1; k <= 1; k++) game.shoot(boss.x, boss.y, aim + k * 0.22, 8.5, shotDmg);
      bossVolley(game, boss, 0.3);
    }
    if (boss.t > 4.5) endBossAttack(boss, 1.4);
    return;
  }
  if (boss.st === "burst") {
    // Portal-Refracted Beams & Orbs: fires beams into the arena's portals that refract out of the exit mouths!
    const portals = game.arena.portals || [];
    if (!boss.didBurstOpen && portals.length) {
      boss.didBurstOpen = true;
      for (const p of portals) {
        const pAimA = Math.atan2(player.y - p.by, player.x - p.bx),
          pAimB = Math.atan2(player.y - p.ay, player.x - p.ax);
        game.beam({
          x: p.bx,
          y: p.by,
          a: pAimA,
          warn: 0.85,
          dur: 0.55,
          w: 0.75,
          dmg: boss.dmg * 0.85,
          len: 28,
          skin: "rift",
        });
        if (phase >= 2) {
          game.beam({
            x: p.ax,
            y: p.ay,
            a: pAimB,
            warn: 0.85,
            dur: 0.55,
            w: 0.75,
            dmg: boss.dmg * 0.85,
            len: 28,
            skin: "rift",
          });
        }
      }
      game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, small: true, skin: "rift", src: "starHeart" });
    }
    if (boss.t >= 0.3 + boss.n * 0.42 && boss.n < 3 + phase) {
      const swing = (boss.n % 2 ? 1 : -1) * 0.08;
      for (let k = 0; k < 7; k++) {
        const off = k - 3,
          spd = 10.6 - Math.abs(off) * 0.9 + phase * 0.4;
        game.shoot(boss.x, boss.y, aim + swing + off * 0.14, spd, shotDmg, { r: 0.26 });
      }
      if (portals.length) {
        const p = portals[boss.n % portals.length],
          pAim = Math.atan2(player.y - p.by, player.x - p.bx);
        for (const off of [-0.18, 0, 0.18]) {
          game.shoot(p.bx, p.by, pAim + off, 9.2, shotDmg * 0.9, { r: 0.25, warpT: 0.45 });
        }
      }
      boss.n++;
      game.emit("eshot", { x: boss.x, y: boss.y, type: "boss", boss: boss.type, src: "starHeart" });
    }
    if (boss.t > 0.3 + (3 + phase) * 0.42 + 0.4) endBossAttack(boss, 1.2);
    return;
  }
  if (boss.st === "rain") {
    if (boss.n === 0) {
      boss.n = 1;
      const pts = 4 + phase,
        rot0 = boss.spin;
      game.hazard({
        x: clamp(player.x, -game.arena.W + 1.5, game.arena.W - 1.5),
        y: clamp(player.y, -game.arena.H + 1.5, game.arena.H - 1.5),
        r: 2.1,
        delay: 1.05,
        dmg: boss.dmg * 0.8,
        kind: "rain",
        src: "starHeart",
      });
      for (let k = 0; k < pts; k++) {
        const a = rot0 + (k / pts) * TAU,
          px = clamp(player.x + Math.cos(a) * 4.6, -game.arena.W + 1.5, game.arena.W - 1.5),
          py = clamp(player.y + Math.sin(a) * 4.6, -game.arena.H + 1.5, game.arena.H - 1.5);
        game.hazard({
          x: px,
          y: py,
          r: 2.1,
          delay: 1.15 + k * 0.11,
          dmg: boss.dmg * 0.8,
          kind: "rain",
          src: "starHeart",
        });
      }
    }
    if (boss.t > 2.4) endBossAttack(boss, 1.2);
    return;
  }
  endBossAttack(boss, 1);
}

export function collapse(game, boss, dt, aim, dist, shotDmg) {
  const player = game.player;
  const arena = game.arena;
  const { W, H } = arena;

  // Celestial Convergence: do not pull the player while dashing, and resolve collision after pull!
  moveBoss(game, boss, dt, aim, dist, 0.2);
  if (boss.t < 1.15 && dist > 3.0 && player.dashT <= 0) {
    const pull = 3.2 * dt;
    player.x -= ((player.x - boss.x) / dist) * pull;
    player.y -= ((player.y - boss.y) / dist) * pull;
    arena.resolve(player, player.r);
  }
  if (boss.n === 0) {
    boss.n = 1;
    const rot = game.rng.chance(0.5) ? 0.55 : -0.55;
    for (let k = 0; k < 4; k++) {
      game.beam({
        x: boss.x,
        y: boss.y,
        a: aim + 0.65 + (k / 4) * TAU,
        rot,
        warn: 1.25,
        dur: 2.8,
        w: 0.82,
        dmg: boss.dmg,
        follow: boss,
        len: 32,
        skin: "rift",
      });
    }
    const start = aim + 0.4;
    for (let k = 0; k < 7; k++) {
      const a = start + k * 1.12,
        rad = 2.0 + k * 0.72,
        x = clamp(player.x + Math.cos(a) * rad, -W + 1.5, W - 1.5),
        y = clamp(player.y + Math.sin(a) * rad, -H + 1.5, H - 1.5);
      game.hazard({
        x,
        y,
        r: 1.8,
        delay: 1.05 + k * 0.24,
        dmg: boss.dmg * 0.78,
        kind: "rain",
        src: "starHeart",
      });
    }
    game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "rift", src: "starHeart" });
  }
  if (boss.n === 1 && boss.t >= 3.2) {
    boss.n = 2;
    shootRing(game, boss, 12, 7.2, shotDmg, boss.spin);
    bossVolley(game, boss, 0.35);
  }
  if (boss.t > 4.35) endBossAttack(boss, 1.4);
  return;
}
