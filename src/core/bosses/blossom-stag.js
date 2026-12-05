import { turnToward, clamp, dampVelocity, TAU } from "../util.js";
import { shootRing, endBossAttack } from "./shared.js";
import { BOSS_CHARGES } from "../../data/boss-charges.js";

export function updateBlossomStag(game, boss, dt, aim, dist, shotDmg, rage) {
  if (boss.st === "charge") {
    // Storm Charge: telegraphed rush leaving 2 delayed lightning discharge pads in its wake
    const charges = 2 + rage;
    const charge = BOSS_CHARGES.blossomStag;
    if (boss.t2 === 0) {
      boss.t2 = 1;
      boss.ta = aim;
      boss.sub = 0;
      boss.subT = 0;
      boss.wakeN = 0;
      game.emit("charge", { x: boss.x, y: boss.y, type: "blossomStag", src: "blossomStag" });
    }
    boss.subT += dt;
    if (boss.sub === 0) {
      boss.vx = 0;
      boss.vy = 0;
      if (boss.subT < 0.5) boss.ta = turnToward(boss.ta, aim, 3 * dt);
      boss.face = turnToward(boss.face, boss.ta, 8 * dt);
      if (boss.subT > charge.windup[rage]) {
        boss.sub = 1;
        boss.subT = 0;
        boss.wakeN = 0;
      }
    } else if (boss.sub === 1) {
      const chargeSpeed = charge.speed[rage];
      boss.vx = Math.cos(boss.ta) * chargeSpeed;
      boss.vy = Math.sin(boss.ta) * chargeSpeed;
      boss.charging = true;
      if (boss.wakeN < 2 && boss.subT >= 0.22 + boss.wakeN * 0.28) {
        boss.wakeN++;
        game.hazard({
          x: clamp(boss.x, -game.arena.W + 1.5, game.arena.W - 1.5),
          y: clamp(boss.y, -game.arena.H + 1.5, game.arena.H - 1.5),
          r: 1.9,
          delay: 0.95,
          dmg: boss.dmg * 0.72,
          kind: "stomp",
          src: "blossomStag",
        });
      }
      if ((boss.hitWall && boss.subT > 0.1) || boss.subT > charge.duration) {
        boss.charging = false;
        if (boss.hitWall) {
          game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "blossomStag" });
          game.explode(boss.x, boss.y, 2.4, 0, { kind: "stomp", src: "blossomStag" });
          if (rage) shootRing(game, boss, 10, 7.5, shotDmg, boss.spin);
        }
        boss.sub = 2;
        boss.subT = 0;
      }
    } else {
      dampVelocity(boss, 0.8, dt);
      if (boss.subT > 0.45) {
        boss.n++;
        if (boss.n >= charges) {
          endBossAttack(boss, 2.1 - rage * 0.55);
        } else {
          boss.sub = 0;
          boss.subT = 0;
          boss.ta = aim;
          game.emit("charge", { x: boss.x, y: boss.y, type: "blossomStag", src: "blossomStag" });
        }
      }
    }
    return;
  }
  if (boss.st === "ring") {
    // Volt Ring: rhythmic alternating fast outer lightning waves & slower counter-offset inner arcs
    dampVelocity(boss, 0.85, dt);
    const volleys = 3 + rage,
      gap = 0.54;
    if (boss.t >= 0.38 + boss.n * gap && boss.n < volleys) {
      const fast = boss.n % 2 === 0,
        count = fast ? 14 + rage * 4 : 12 + rage * 4,
        spd = fast ? 8.6 + rage * 0.8 : 5.8 + rage * 0.6;
      shootRing(game, boss, count, spd, shotDmg, boss.spin + (fast ? 0 : Math.PI / count));
      boss.n++;
    }
    if (boss.t > 0.38 + volleys * gap + 0.45) {
      endBossAttack(boss, 2.3 - rage * 0.65);
    }
    return;
  }
  if (boss.st === "petalVolley") {
    boss.vx = 0;
    boss.vy = 0;
    if (boss.n === 0) {
      boss.n = 1;
      game.emit("charge", { x: boss.x, y: boss.y, type: "blossomStag", src: "blossomStag" });
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * TAU + Math.PI / 4;
        game.hazard({
          x: clamp(boss.x + Math.cos(a) * 6.5, -game.arena.W + 1.5, game.arena.W - 1.5),
          y: clamp(boss.y + Math.sin(a) * 6.5, -game.arena.H + 1.5, game.arena.H - 1.5),
          r: 2.3,
          delay: 1.0,
          dmg: boss.dmg * 0.8,
          kind: "stomp",
          src: "blossomStag",
        });
      }
    }
    if (boss.n === 1 && boss.t >= 0.95) {
      boss.n = 2;
      shootRing(game, boss, 12 + rage * 4, 8.0, shotDmg, aim);
      game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "blossomStag" });
    }
    if (boss.t > 1.7) {
      endBossAttack(boss, 1.9 - rage * 0.35);
    }
    return;
  }
  if (boss.st === "stomp") {
    // Thunder Slam: 3-beat concentric ripple — inner slam, 4 cardinal storm pads, then outer lightning volley
    boss.vx = 0;
    boss.vy = 0;
    if (boss.n === 0) {
      boss.n = 1;
      game.hazard({ x: boss.x, y: boss.y, r: 4.2, delay: 0.95, dmg: boss.dmg, kind: "stomp", src: "blossomStag" });
      game.emit("charge", { x: boss.x, y: boss.y, type: "blossomStag", src: "blossomStag" });
    }
    if (boss.n === 1 && boss.t >= 0.42) {
      boss.n = 2;
      const base = aim + (rage ? Math.PI / 4 : 0),
        pads = rage ? 6 : 4;
      for (let k = 0; k < pads; k++) {
        const angle = base + (k / pads) * TAU,
          px = clamp(boss.x + Math.cos(angle) * 5.6, -game.arena.W + 1.4, game.arena.W - 1.4),
          py = clamp(boss.y + Math.sin(angle) * 5.6, -game.arena.H + 1.4, game.arena.H - 1.4);
        game.hazard({ x: px, y: py, r: 2.05, delay: 1.05, dmg: boss.dmg * 0.8, kind: "stomp", src: "blossomStag" });
      }
    }
    if (boss.n === 2 && boss.t > 1.0) {
      boss.n = 3;
      shootRing(game, boss, 14 + rage * 4, 8.4, shotDmg, aim);
      game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "blossomStag" });
    }
    if (boss.t > 1.75) {
      endBossAttack(boss, 1.95 - rage * 0.35);
    }
    return;
  }
  endBossAttack(boss, 1);
}

export function briarRows(game, boss, dt, aim, dist, shotDmg) {
  const arena = game.arena;
  const { W, H } = arena;

  // Arc Cage: paired storm-lightning corridors clamped to the arena boundary intersection
  // so every corridor beam spans the arena with cur > 0 and deals real damage!
  boss.vx = 0;
  boss.vy = 0;
  const corridorPair = (angle, warn) => {
    const dx = Math.cos(angle),
      dy = Math.sin(angle),
      nx = -dy,
      ny = dx,
      boundX = W - 0.05,
      boundY = H - 0.05;
    for (const offset of [-5.2, 5.2]) {
      const cx = nx * offset,
        cy = ny * offset;
      let tMin = -Infinity,
        tMax = Infinity;
      if (Math.abs(dx) > 1e-8) {
        const t1 = (-boundX - cx) / dx,
          t2 = (boundX - cx) / dx;
        tMin = Math.max(tMin, Math.min(t1, t2));
        tMax = Math.min(tMax, Math.max(t1, t2));
      } else if (Math.abs(cx) > boundX) {
        continue;
      }
      if (Math.abs(dy) > 1e-8) {
        const t1 = (-boundY - cy) / dy,
          t2 = (boundY - cy) / dy;
        tMin = Math.max(tMin, Math.min(t1, t2));
        tMax = Math.min(tMax, Math.max(t1, t2));
      } else if (Math.abs(cy) > boundY) {
        continue;
      }
      if (tMin >= tMax) continue;
      const sx = clamp(cx + dx * tMin, -boundX, boundX),
        sy = clamp(cy + dy * tMin, -boundY, boundY),
        span = Math.max(1, tMax - tMin + 1);
      game.beam({
        x: sx,
        y: sy,
        a: angle,
        len: span,
        warn,
        dur: 1.15,
        w: 0.78,
        dmg: boss.dmg,
        skin: "laser",
      });
    }
  };
  if (boss.n === 0) {
    boss.n = 1;
    corridorPair(0, 1.25);
    corridorPair(Math.PI / 2, 1.25);
    game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "laser", src: "blossomStag" });
    game.emit("charge", { x: boss.x, y: boss.y, type: "blossomStag", src: "blossomStag" });
  }
  if (boss.n === 1 && boss.t > 2.35) {
    boss.n = 2;
    corridorPair(Math.PI / 4, 1.1);
    corridorPair((3 * Math.PI) / 4, 1.1);
    game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "laser", src: "blossomStag" });
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * TAU + Math.PI / 4,
        cx = clamp(boss.x + Math.cos(a) * 6.8, -W + 1.8, W - 1.8),
        cy = clamp(boss.y + Math.sin(a) * 6.8, -H + 1.8, H - 1.8);
      game.hazard({ x: cx, y: cy, r: 2.0, delay: 1.05, dmg: boss.dmg * 0.78, kind: "stomp", src: "blossomStag" });
    }
  }
  if (boss.n === 2 && boss.t > 4.0) {
    boss.n = 3;
    shootRing(game, boss, 20, 7.6, shotDmg, boss.spin);
    game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "blossomStag" });
  }
  if (boss.t > 4.65) endBossAttack(boss, 1.8);
  return;
}
