import { dampVelocity, clamp, TAU } from "../util.js";
import { endBossAttack, shootRing, findOpenSpot, moveBoss, bossVolley } from "./shared.js";

const PRISM_ICE = 12578815;

export function updateIceCrystal(game, boss, dt, aim, dist, shotDmg, rage) {
  const player = game.player;

  if (boss.st === "frostbeam") {
    dampVelocity(boss, 0.8, dt);
    if (boss.n === 0) {
      boss.n = 1;
      const dir = game.rng.chance(0.5) ? 1 : -1,
        angle = aim - dir * 1.15,
        rot = dir * (rage ? 1.25 : 1),
        beam = {
          x: boss.x,
          y: boss.y,
          rot,
          warn: 0.95,
          dur: 2.2,
          w: 0.85,
          dmg: boss.dmg,
          follow: boss,
          len: 34,
          color: PRISM_ICE,
          skin: "iceShot",
        };
      game.beam({ ...beam, a: angle });
      if (rage) game.beam({ ...beam, a: angle + Math.PI });
      game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "iceShot", src: "iceCrystal" });
    }
    if (boss.t > 3.4) endBossAttack(boss, 1.2);
    return;
  }
  if (boss.st === "teleport") {
    boss.vx = 0;
    boss.vy = 0;
    if (boss.n === 0) {
      boss.n = 1;
      boss.ghost = true;
      shootRing(game, boss, 8, 5.2, shotDmg * 0.85, boss.spin, "shard");
      game.emit("blink", { x: boss.x, y: boss.y, src: "iceCrystal" });
    }
    if (boss.n === 1 && boss.t > 0.45) {
      boss.n = 2;
      const spot = findOpenSpot(game, player.x, player.y, 8, 10.5);
      if (spot) {
        boss.tx = spot.x;
        boss.ty = spot.y;
        game.markers.push({ x: spot.x, y: spot.y, t: 0, dur: 99, type: "_prism", done: false, fake: true });
        game.emit("blinkWarn", { x: spot.x, y: spot.y, fx: boss.x, fy: boss.y, src: "iceCrystal" });
      } else {
        boss.tx = boss.x;
        boss.ty = boss.y;
      }
    }
    if (boss.n === 2 && boss.t > 1.15) {
      boss.n = 3;
      const fromX = boss.x,
        fromY = boss.y;
      game.markers = game.markers.filter((marker) => marker.type !== "_prism");
      boss.x = boss.tx;
      boss.y = boss.ty;
      boss.ghost = false;
      shootRing(game, boss, 12 + rage * 4, 6.5, shotDmg, boss.spin, "shard");
      game.emit("blink", { x: boss.x, y: boss.y, fx: fromX, fy: fromY, in: true, src: "iceCrystal" });
    }
    if (boss.t > 1.6) endBossAttack(boss, 0.9);
    return;
  }
  if (boss.st === "iceshards") {
    moveBoss(game, boss, dt, aim, dist, 0.3);
    if (boss.t >= 0.3 + boss.n * 0.12 && boss.n < 8 + rage * 4) {
      const angle = aim + Math.PI + (boss.n - 4) * 0.4;
      game.shoot(boss.x, boss.y, angle, 5.5, shotDmg, { kind: "shard", homing: 1.3, life: 5, r: 0.24 });
      bossVolley(game, boss, 0.25);
      boss.n++;
    }
    if (boss.t > 2.4) endBossAttack(boss, 1.2);
    return;
  }
  if (boss.st === "icelances") {
    dampVelocity(boss, 0.8, dt);
    const count = 3 + rage * 2;
    if (boss.t >= 0.2 + boss.n * 0.45 && boss.n < count) {
      const tx = player.x + player.vx * 0.5,
        ty = player.y + player.vy * 0.5;
      game.beam({
        x: boss.x,
        y: boss.y,
        a: Math.atan2(ty - boss.y, tx - boss.x),
        warn: 0.6,
        dur: 0.22,
        w: 1,
        dmg: boss.dmg,
        len: 34,
        color: PRISM_ICE,
        skin: "iceShot",
      });
      boss.n++;
      game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, small: true, skin: "iceShot", src: "iceCrystal" });
    }
    if (boss.t > 0.2 + count * 0.45 + 0.8) endBossAttack(boss, 1.2);
    return;
  }
  if (boss.st === "frostnova") {
    dampVelocity(boss, 0.8, dt);
    const rings = 2 + rage;
    if (boss.n === 0) {
      boss.n = 1;
      game.hazard({
        x: boss.x,
        y: boss.y,
        r: 3.6,
        delay: 0.9,
        dmg: boss.dmg * 0.8,
        kind: "frost",
        chill: true,
        src: "iceCrystal",
      });
      game.emit("charge", { x: boss.x, y: boss.y, type: "iceCrystal", src: "iceCrystal" });
    }
    if (boss.n >= 1 && boss.n <= rings && boss.t >= 0.9 + (boss.n - 1) * 0.45) {
      const shots = 14 + rage * 2;
      shootRing(game, boss, shots, 5.2 + boss.n * 0.9, shotDmg, boss.spin + ((boss.n % 2) * Math.PI) / shots, "shard");
      boss.n++;
      game.emit("eshot", { x: boss.x, y: boss.y, type: "boss", boss: boss.type, src: "iceCrystal" });
    }
    if (boss.t > 0.9 + rings * 0.45 + 0.5) endBossAttack(boss, 1.3);
    return;
  }
  if (boss.st === "glacier") {
    moveBoss(game, boss, dt, aim, dist, 0.5);
    if (boss.n === 0) {
      boss.n = 1;
      game.emit("charge", { x: boss.x, y: boss.y, type: "iceCrystal", src: "iceCrystal" });
      const steps = 4 + rage,
        dir = aim;
      for (let k = 0; k < steps; k++) {
        const reach = 3.2 + k * 2.55,
          px = clamp(boss.x + Math.cos(dir) * reach, -game.arena.W + 1.4, game.arena.W - 1.4),
          py = clamp(boss.y + Math.sin(dir) * reach, -game.arena.H + 1.4, game.arena.H - 1.4);
        game.hazard({
          x: px,
          y: py,
          r: 2.15,
          delay: 0.95 + k * 0.16,
          dmg: boss.dmg * 0.58,
          kind: "glacier",
          src: "iceCrystal",
        });
      }
      if (rage) {
        const spot = findOpenSpot(game, player.x, player.y, 2.0, 4.5);
        if (spot) {
          game.hazard({
            x: spot.x,
            y: spot.y,
            r: 2.3,
            delay: 1.35,
            dmg: boss.dmg * 0.55,
            kind: "glacier",
            src: "iceCrystal",
          });
        }
      }
    }
    if (boss.t > 2.5) endBossAttack(boss, 1.3);
    return;
  }
  endBossAttack(boss, 1);
}

export function whiteout(game, boss, dt, aim, dist, shotDmg) {
  dampVelocity(boss, 0.8, dt);
  if (boss.n === 0) {
    boss.n = 1;
    const dir = game.rng.chance(0.5) ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      game.beam({
        x: boss.x,
        y: boss.y,
        a: aim + 0.9 + (k / 3) * TAU,
        rot: dir * 0.9,
        warn: 1.1,
        dur: 3.2,
        w: 0.85,
        dmg: boss.dmg,
        follow: boss,
        len: 34,
        color: PRISM_ICE,
        skin: "iceShot",
      });
    }
    game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "iceShot", src: "iceCrystal" });
  }
  if (boss.t >= 1.4 + (boss.n - 1) * 0.5 && boss.n <= 6) {
    game.shoot(boss.x, boss.y, aim + (boss.n - 3.5) * 0.5, 5.5, shotDmg, {
      kind: "shard",
      homing: 1.2,
      life: 4,
      r: 0.24,
    });
    bossVolley(game, boss, 0.25);
    boss.n++;
  }
  if (boss.t > 4.6) endBossAttack(boss, 1.4);
  return;
}
