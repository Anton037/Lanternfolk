import { clamp, dampVelocity, turnToward, TAU, angleDiff } from "../util.js";
import { endBossAttack, shootRing, moveBoss, bossVolley, MIN_TELEGRAPH } from "./shared.js";

const DRAGON_SUN = 0xffd98a;

function spawnSunglassSpires(game, boss) {
  const arena = game.arena;
  if (!arena || !arena.obs) return;
  // Remove excess expired or old spires so at most 4 exist
  arena.obs = arena.obs.filter((ob) => !ob.glassSpire);
  const reserved = [...game.placementReservations(), ...game.enemies.filter((enemy) => !enemy.dead), game.player];
  for (const side of [-1, 1]) {
    const a = (boss.ta || 0) + side * (Math.PI * 0.55),
      sx = clamp(boss.x + Math.cos(a) * 3.4, -arena.W + 2.2, arena.W - 2.2),
      sy = clamp(boss.y + Math.sin(a) * 3.4, -arena.H + 2.2, arena.H - 2.2);
    if (arena.clearForPlacement(sx, sy, 1.1, reserved)) {
      arena.obs.push({ t: "c", x: sx, y: sy, r: 0.72, glassSpire: true, life: 6.0 });
    }
  }
  arena.rebuildCover();
}

function updateSandDragonState(game, boss, dt, aim, dist, shotDmg, rage) {
  const player = game.player,
    arena = game.arena,
    inside = (x, y) => !arena.outside(x, y, 0.8);
  const awaitingEmergence = boss.st === "sandstorm" && (boss.n < 3 || (rage && boss.n < 5));
  boss.diveT = Math.max(awaitingEmergence ? 1e-4 : 0, (boss.diveT || 0) - dt);
  boss.ghost = boss.diveT > 0;
  const end = (walk) => {
    boss.fx = null;
    boss.diveT = 0;
    boss.ghost = false;
    boss.charging = false;
    endBossAttack(boss, walk);
  };
  const emergence = (x, y) => {
    const spot = { x, y };
    const clearance = boss.r + 0.1;
    arena.resolve(spot, clearance);
    if (!arena.blocked(spot.x, spot.y, clearance)) return spot;
    return (
      arena.nearbyPoint(x, y, clearance, 5, [], boss.ta) ||
      arena.freePoint(game.rng, x, y, 0, clearance) || { x: boss.x, y: boss.y }
    );
  };
  const warnEmergence = (distance) => {
    const spot = emergence(player.x + Math.cos(boss.ta) * distance, player.y + Math.sin(boss.ta) * distance);
    boss.tx = spot.x;
    boss.ty = spot.y;
    game.hazard({ ...spot, r: 2.2, delay: 0.55, dmg: 0, kind: "stomp", src: "sandDragon" });
    game.emit("blinkWarn", { ...spot, src: "sandDragon" });
  };
  const chain = (angle, wind, surfaces = false) => {
    const spots = [];
    for (let k = 0; k < 6; k++) {
      const reach = 2.6 + k * 2.3;
      let x = boss.x + Math.cos(angle) * reach,
        y = boss.y + Math.sin(angle) * reach;
      if (!inside(x, y)) break;
      const nextReach = reach + 2.3;
      if (
        surfaces &&
        (k === 5 || !inside(boss.x + Math.cos(angle) * nextReach, boss.y + Math.sin(angle) * nextReach))
      ) {
        ({ x, y } = emergence(x, y));
      }
      spots.push([x, y]);
      game.hazard({
        x,
        y,
        r: 1.5,
        // the first stomps sit next to the dragon: never under MIN_TELEGRAPH (0.21 s in phase 2 was unreadable)
        delay: Math.max(MIN_TELEGRAPH, wind * (0.25 + (0.75 * k) / 5)),
        dmg: boss.dmg * 0.75,
        kind: "stomp",
        src: "sandDragon",
      });
    }
    return spots;
  };
  const surface = (ringSpin, fx = null, fy = null) => {
    boss.diveT = 0;
    boss.ghost = false;
    arena.resolve(boss, boss.r);
    game.explode(boss.x, boss.y, 2.4, 0, { kind: "stomp", src: "sandDragon" });
    shootRing(game, boss, 13 + rage * 3, 6.8, shotDmg, ringSpin);
    game.emit("blink", { x: boss.x, y: boss.y, fx, fy, in: true, src: "sandDragon" });
    game.emit("thud", { x: boss.x, y: boss.y, big: true, src: "sandDragon" });
  };
  switch (boss.st) {
    case "rise": {
      const wind = rage ? 0.85 : 1.0;
      dampVelocity(boss, 0.75, dt);
      if (boss.n === 0) {
        boss.n = 1;
        boss.diveT = wind;
        boss.ghost = true;
        boss.charging = true;
        boss.ta = aim;
        boss.fx = [];
        const offsets = rage ? [-0.5, 0, 0.5] : [0];
        for (const off of offsets) {
          const spots = chain(aim + off, wind, off === 0);
          boss.fx.push(spots.length ? spots[spots.length - 1] : [boss.x, boss.y]);
        }
        game.emit("blinkWarn", { x: boss.x, y: boss.y, src: "sandDragon" });
      }
      boss.face = turnToward(boss.face, boss.ta, 4 * dt);
      if (boss.n === 1 && boss.t >= wind) {
        boss.n = 2;
        boss.charging = false;
        const fromX = boss.x,
          fromY = boss.y;
        // Surface on the center chain (boss.fx[rage ? 1 : 0]) after the 6th bulge reaches its destination
        const centerIdx = rage && boss.fx.length > 1 ? 1 : 0,
          [sx, sy] = boss.fx[centerIdx] || [boss.x, boss.y];
        boss.x = sx;
        boss.y = sy;
        surface(boss.spin, fromX, fromY);
        // Leave behind 2 brittle Glass Pillars (temporary cover for 6s) that shatter when swept by sunlance
        spawnSunglassSpires(game, boss);
      }
      if (boss.t > wind + 0.9) end(2 - rage * 0.5);
      return true;
    }
    case "shards": {
      moveBoss(game, boss, dt, aim, dist, 0.35);
      const salvos = 3 + rage;
      if (boss.t >= 0.4 + boss.n * 0.62 && boss.n < salvos) {
        boss.n++;
        if (boss.n % 2) {
          const wide = 5 + rage * 2,
            mid = (wide - 1) / 2;
          for (let k = 0; k < wide; k++) {
            const off = k - mid,
              speed = 10.2 - Math.abs(off) * 0.72;
            game.shoot(boss.x, boss.y, aim + off * 0.16, speed, shotDmg);
          }
        } else {
          const count = 10 + rage * 4;
          for (let k = 0; k < count; k++) {
            const a = boss.spin + (k / count) * TAU;
            game.shoot(boss.x, boss.y, a, k % 2 ? 7.2 : 5.6, shotDmg);
          }
        }
        bossVolley(game, boss, 0.28);
      }
      if (boss.t > 0.4 + salvos * 0.62 + 0.9) end(1.7 - rage * 0.3);
      return true;
    }
    case "sunlance": {
      dampVelocity(boss, 0.8, dt);
      if (boss.n === 0) {
        boss.n = 1;
        boss.charging = true;
        const dir = game.rng.chance(0.5) ? 1 : -1;
        game.beam({
          x: boss.x,
          y: boss.y,
          a: aim,
          rot: dir * 0.5,
          warn: 1.1,
          dur: 2.6,
          w: 0.8,
          dmg: boss.dmg,
          follow: boss,
          len: 30,
          color: DRAGON_SUN,
          skin: "sun",
        });
        if (rage) {
          game.beam({
            x: boss.x,
            y: boss.y,
            a: aim + Math.PI,
            rot: -dir * 0.5,
            warn: 1.1,
            dur: 2.6,
            w: 0.8,
            dmg: boss.dmg,
            follow: boss,
            len: 30,
            color: DRAGON_SUN,
            skin: "sun",
          });
        }
        game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "sun", src: "sandDragon" });
      }
      if (boss.t > 3.9) end(1.8 - rage * 0.4);
      return true;
    }
    case "sandstorm": {
      moveBoss(game, boss, dt, aim, dist, 0.2);
      if (boss.n === 0) {
        boss.n = 1;
        boss.diveT = 1.5;
        boss.ghost = true;
        boss.charging = true;
        boss.ta = aim + Math.PI + (game.rng.chance(0.5) ? 0.8 : -0.8);
        chain(boss.ta, 0.5);
        game.emit("blinkWarn", { x: boss.x, y: boss.y, src: "sandDragon" });
      }
      // Emit a 0.55s warning ring at the emergence spot before surfacing
      if (boss.n === 1 && boss.t >= 0.95) {
        boss.n = 2;
        warnEmergence(6.5);
      }
      if (boss.n === 2 && boss.t >= 1.5) {
        boss.n = 3;
        const fromX = boss.x,
          fromY = boss.y;
        boss.x = boss.tx;
        boss.y = boss.ty;
        surface(boss.spin, fromX, fromY);
        if (rage) {
          boss.diveT = 1.4;
          boss.ghost = true;
          boss.ta = angleDiff(aim + Math.PI, boss.ta) > 0 ? aim + Math.PI - 0.8 : aim + Math.PI + 0.8;
          chain(boss.ta, 0.85);
        }
      }
      if (boss.n === 3 && rage && boss.t >= 2.35) {
        boss.n = 4;
        warnEmergence(6);
      }
      if (boss.n === 4 && rage && boss.t >= 2.9) {
        boss.n = 5;
        const fromX = boss.x,
          fromY = boss.y;
        boss.x = boss.tx;
        boss.y = boss.ty;
        surface(boss.spin + 0.3, fromX, fromY);
      }
      if (boss.t > (rage ? 4.2 : 2.6)) end(1.6 - rage * 0.3);
      return true;
    }
  }
  return false;
}

export function updateSandDragon(game, boss, dt, aim, dist, shotDmg, rage) {
  if (updateSandDragonState(game, boss, dt, aim, dist, shotDmg, rage)) return;
  endBossAttack(boss, 1);
}

export function noon(game, boss, dt, aim, dist, shotDmg) {
  const arena = game.arena;

  dampVelocity(boss, 0.8, dt);
  if (boss.n === 0) {
    boss.n = 1;
    const dir = game.rng.chance(0.5) ? 1 : -1;
    for (let k = 0; k < 5; k++) {
      game.beam({
        x: boss.x,
        y: boss.y,
        a: aim + 0.7 + (k / 5) * TAU,
        rot: dir * 0.42,
        warn: 1.3,
        dur: 3.0,
        w: 0.8,
        dmg: boss.dmg,
        follow: boss,
        len: 30,
        color: DRAGON_SUN,
        skin: "sun",
      });
    }
    game.emit("beamWarn", { boss: true, x: boss.x, y: boss.y, skin: "sun", src: "sandDragon" });
    for (let ring = 0; ring < 2; ring++) {
      const radius = 4 + ring * 4.4,
        count = Math.ceil((TAU * radius) / 2.6),
        gap = game.rng.next() * TAU;
      for (let k = 0; k < count; k++) {
        const angle = (k / count) * TAU,
          off = Math.abs(((angle - gap + Math.PI * 3) % TAU) - Math.PI);
        if (off < 0.6) continue;
        const x = boss.x + Math.cos(angle) * radius,
          y = boss.y + Math.sin(angle) * radius;
        if (arena.outside(x, y, 0.5)) continue;
        game.hazard({
          x,
          y,
          r: 1.4,
          delay: 1 + ring * 0.5,
          dmg: boss.dmg * 0.75,
          kind: "stomp",
          src: "sandDragon",
        });
      }
    }
  }
  if (boss.t >= 1.5 + (boss.n - 1) * 0.4 && boss.n <= 5) {
    game.shoot(boss.x, boss.y, aim + (boss.n - 3) * 0.4, 8, shotDmg);
    bossVolley(game, boss, 0.25);
    boss.n++;
  }
  if (boss.t > 4.6) endBossAttack(boss, 1.5);
  return;
}
