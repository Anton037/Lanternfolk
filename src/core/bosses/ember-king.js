import { turnToward, clamp, dampVelocity, TAU } from "../util.js";
import { bossVolley, endBossAttack, shootRing, moveBoss } from "./shared.js";

export function updateEmberKing(game, boss, dt, aim, dist, shotDmg, rage) {
  const player = game.player;

  if (boss.st === "barrage") {
    // Bellows Draught & Anvil Trench: draws air inward for 0.8s, then slams a glowing 3-way molten slag trench
    // that burns for 3.5s alongside cinder-slug fans.
    boss.vx = 0;
    boss.vy = 0;
    if (boss.t < 0.8) {
      if (boss.n === 0) {
        boss.n = 1;
        boss.ta = aim;
        game.emit("charge", { x: boss.x, y: boss.y, type: "emberKing", src: "emberKing" });
      }
      boss.ta = turnToward(boss.ta, aim, 2.2 * dt);
      boss.face = boss.ta;
      if (dist > 2.8 && dist < 13 && player.dashT <= 0) {
        const pull = 3.0 * dt;
        player.x -= ((player.x - boss.x) / dist) * pull;
        player.y -= ((player.y - boss.y) / dist) * pull;
        game.arena.resolve(player, player.r);
      }
      return;
    }
    if (boss.n === 1) {
      boss.n = 2;
      // Slam 3-way molten slag trench that burns for 3.5s
      for (const fork of [-0.42, 0, 0.42]) {
        const a = boss.ta + fork;
        for (let step = 0; step < 3 + rage; step++) {
          const reach = 2.6 + step * 2.5,
            tx = clamp(boss.x + Math.cos(a) * reach, -game.arena.W + 1.3, game.arena.W - 1.3),
            ty = clamp(boss.y + Math.sin(a) * reach, -game.arena.H + 1.3, game.arena.H - 1.3);
          game.hazard({
            x: tx,
            y: ty,
            r: 1.75,
            delay: 0.35 + step * 0.12,
            dmg: boss.dmg * 0.78,
            kind: "stomp",
            src: "emberKing",
          });
          if (game.burnPools && game.burnPools.length < 14) {
            game.burnPools.push({
              x: tx,
              y: ty,
              r: 1.5,
              life: 3.5,
              dps: 14,
              hostile: true,
              playerDps: 14,
              src: "emberKing",
            });
          }
        }
      }
      for (let k = 0; k < 5 + rage * 2; k++) {
        game.shoot(boss.x, boss.y, boss.ta + (k - (4 + rage * 2) / 2) * 0.16, 10.2, shotDmg);
      }
      bossVolley(game, boss, 0.25);
      game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "emberKing" });
    }
    if (boss.t > 1.75) endBossAttack(boss, 1.7 - rage * 0.35);
    return;
  }
  if (boss.st === "charge") {
    const cleaves = 1 + rage;
    if (boss.t2 === 0) {
      boss.t2 = 1;
      boss.ta = aim;
      boss.sub = 0;
      boss.subT = 0;
      game.emit("charge", { x: boss.x, y: boss.y, type: "emberKing", src: "emberKing" });
    }
    boss.subT += dt;
    if (boss.sub === 0) {
      boss.vx = 0;
      boss.vy = 0;
      if (boss.subT < 0.45) boss.ta = turnToward(boss.ta, aim, 3.2 * dt);
      boss.face = turnToward(boss.face, boss.ta, 8 * dt);
      if (boss.subT > (rage ? 0.58 : 0.72)) {
        boss.sub = 1;
        boss.subT = 0;
      }
    } else if (boss.sub === 1) {
      const chargeSpeed = rage ? 15.5 : 13.5;
      boss.vx = Math.cos(boss.ta) * chargeSpeed;
      boss.vy = Math.sin(boss.ta) * chargeSpeed;
      boss.charging = true;
      if ((boss.hitWall && boss.subT > 0.1) || boss.subT > 0.42) {
        boss.charging = false;
        game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "emberKing" });
        for (let k = 0; k < 3 + rage; k++) {
          const reach = 2.6 + k * 2.5,
            fx = clamp(boss.x + Math.cos(boss.ta) * reach, -game.arena.W + 1.2, game.arena.W - 1.2),
            fy = clamp(boss.y + Math.sin(boss.ta) * reach, -game.arena.H + 1.2, game.arena.H - 1.2);
          game.hazard({
            x: fx,
            y: fy,
            r: 1.85,
            delay: 0.62 + k * 0.14,
            dmg: boss.dmg * 0.82,
            kind: "stomp",
            src: "emberKing",
          });
        }
        if (rage) shootRing(game, boss, 10, 7.8, shotDmg, boss.ta);
        boss.sub = 2;
        boss.subT = 0;
      }
    } else {
      dampVelocity(boss, 0.8, dt);
      if (boss.subT > 0.5) {
        boss.n++;
        if (boss.n >= cleaves) endBossAttack(boss, 1.9 - rage * 0.45);
        else {
          boss.sub = 0;
          boss.subT = 0;
          boss.ta = aim;
          game.emit("charge", { x: boss.x, y: boss.y, type: "emberKing", src: "emberKing" });
        }
      }
    }
    return;
  }
  if (boss.st === "summon") {
    // Crucible Bomb Toss: hurls 2 glowing slag-pots onto the arena that the player can shoot before their 1.4s fuse
    // to blast the Tyrant!
    moveBoss(game, boss, dt, aim, dist, 0.35);
    if (boss.n === 0) {
      boss.n = 1;
      for (const side of [-0.45, 0.45]) {
        const a = aim + side,
          reach = clamp(dist * 0.65, 3.2, 6.8),
          tx = clamp(boss.x + Math.cos(a) * reach, -game.arena.W + 1.6, game.arena.W - 1.6),
          ty = clamp(boss.y + Math.sin(a) * reach, -game.arena.H + 1.6, game.arena.H - 1.6);
        game.hazard({
          x: tx,
          y: ty,
          r: 2.25,
          delay: 1.4,
          dmg: boss.dmg * 0.85,
          kind: "rain",
          src: "emberKing",
          sx: boss.x,
          sy: boss.y,
          shootable: true,
          hitR: 0.85,
          crucibleBomb: true,
        });
      }
      for (let k = -1; k <= 1; k++) {
        game.shoot(boss.x, boss.y, aim + k * 0.22, 9.2, shotDmg);
      }
      bossVolley(game, boss, 0.25);
      game.emit("lob", { x: boss.x, y: boss.y, src: "emberKing" });
    }
    if (boss.t > 1.25) endBossAttack(boss, 1.5);
    return;
  }
  if (boss.st === "ring") {
    dampVelocity(boss, 0.85, dt);
    if (boss.n === 0) {
      boss.n = 1;
      const base = aim + Math.PI / 4;
      for (let spoke = 0; spoke < 4; spoke++) {
        const a = base + (spoke / 4) * TAU;
        for (let step = 0; step < 2 + rage; step++) {
          const reach = 3.0 + step * 2.7,
            fx = boss.x + Math.cos(a) * reach,
            fy = boss.y + Math.sin(a) * reach;
          if (game.arena.outside(fx, fy, 1.0)) continue;
          game.hazard({
            x: fx,
            y: fy,
            r: 1.75,
            delay: 0.85 + step * 0.22,
            dmg: boss.dmg * 0.8,
            kind: "stomp",
            src: "emberKing",
          });
        }
      }
      game.emit("charge", { x: boss.x, y: boss.y, type: "emberKing", src: "emberKing" });
    }
    if (boss.n === 1 && boss.t >= 0.95) {
      boss.n = 2;
      shootRing(game, boss, 14 + rage * 6, 8.2 + rage * 0.6, shotDmg, aim);
      game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "emberKing" });
    }
    if (boss.t > 1.9) endBossAttack(boss, 2.0 - rage * 0.5);
    return;
  }
  if (boss.st === "rain") {
    moveBoss(game, boss, dt, aim, dist, 0.4);
    if (boss.t >= 0.42 + boss.n * 0.48 && boss.n < 5 + rage) {
      const lead = 1.25,
        tx = clamp(player.x + player.vx * lead, -game.arena.W + 1.2, game.arena.W - 1.2),
        ty = clamp(player.y + player.vy * lead, -game.arena.H + 1.2, game.arena.H - 1.2);
      game.hazard({
        x: tx,
        y: ty,
        r: 1.95,
        delay: 1.1,
        dmg: boss.dmg * 0.75,
        kind: "rain",
        src: "emberKing",
        sx: boss.x,
        sy: boss.y,
      });
      boss.n++;
    }
    if (boss.t > 3.1) endBossAttack(boss, 1.45);
    return;
  }
  endBossAttack(boss, 1);
}

export function firestorm(game, boss, dt, aim, dist, shotDmg) {
  const player = game.player;
  const arena = game.arena;

  // Hearth-Storm: capped add spawns so it never double-calls bossReinforce + 6 extra units at once!
  moveBoss(game, boss, dt, aim, dist, 0.28);
  if (boss.n === 0) {
    boss.n = 1;
    const activeAdds = game.enemies.filter((e) => !e.dead && !e.boss).length + game.markers.length;
    const count = activeAdds >= 4 ? 0 : Math.min(2, 4 - activeAdds),
      crew = ["brassGuard", "firePot"];
    for (let k = 0; k < count; k++) {
      const angle = (k / Math.max(1, count)) * TAU + boss.spin,
        kid = game.spawnEnemy(crew[k % 2], boss.x + Math.cos(angle) * 2.6, boss.y + Math.sin(angle) * 2.6, {});
      kid.spawnT = 0.35;
      kid.noDrop = true;
      kid.kx = Math.cos(angle) * 6;
      kid.ky = Math.sin(angle) * 6;
    }
    const start = game.rng.next() * TAU,
      gap = game.rng.int(0, 6);
    for (let k = 0; k < 7; k++) {
      const angle = start + (k / 7) * TAU;
      if (k === gap) continue;
      game.hazard({
        x: clamp(player.x + Math.cos(angle) * 4.8, -arena.W + 1, arena.W - 1),
        y: clamp(player.y + Math.sin(angle) * 4.8, -arena.H + 1, arena.H - 1),
        r: 1.9,
        delay: 1.25,
        dmg: boss.dmg * 0.72,
        kind: "rain",
        src: "emberKing",
        sx: boss.x,
        sy: boss.y,
      });
    }
    const dir = game.rng.chance(0.5) ? 1 : -1;
    for (const side of [-1, 1]) {
      game.beam({
        x: boss.x,
        y: boss.y,
        a: aim + side * 0.95,
        rot: side * dir * 0.52,
        warn: 1.15,
        dur: 2.3,
        w: 1.2,
        dmg: boss.dmg * 0.95,
        follow: boss,
        len: 16.5,
        skin: "magma",
      });
    }
    game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "magma", src: "emberKing" });
    game.emit("hatch", { x: boss.x, y: boss.y, big: true, src: "emberKing" });
  }
  if (boss.t >= 1.3 + (boss.n - 1) * 0.65 && boss.n <= 4) {
    boss.n++;
    for (const off of [-0.26, 0, 0.26]) {
      game.shoot(boss.x, boss.y, aim + off, 7.6 + (off === 0 ? 1.0 : 0), shotDmg, { r: 0.27 });
    }
    bossVolley(game, boss, 0.3);
  }
  if (boss.t > 3.7) endBossAttack(boss, 1.6);
  return;
}
