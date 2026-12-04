import { moveBoss, endBossAttack, bossVolley } from "./shared.js";
import { TAU, clamp } from "../util.js";

export function updateMossQueen(game, boss, dt, aim, dist, shotDmg, rage) {
  const player = game.player;

  moveBoss(game, boss, dt, aim, dist, 0.4);
  if (boss.st === "summon") {
    if (boss.n === 0) {
      boss.n = 1;
      game.hazard({
        x: boss.x,
        y: boss.y,
        r: 3.4,
        delay: 0.85,
        dmg: boss.dmg * 0.72,
        kind: "rain",
        src: "mossQueen",
      });
      const count = game.enemies.length > 70 ? 0 : 4 + rage * 2;
      for (let k = 0; k < count; k++) {
        const angle = (k / count) * TAU + boss.spin,
          kid = game.spawnEnemy(
            k % 2 ? "littlePod" : "smallBug",
            boss.x + Math.cos(angle) * 2.4,
            boss.y + Math.sin(angle) * 2.4,
            { hpF: 1 },
          );
        kid.spawnT = 0.3;
        kid.noDrop = game.rng.chance(0.6);
        kid.kx = Math.cos(angle) * 5.5;
        kid.ky = Math.sin(angle) * 5.5;
      }
      game.emit("hatch", { x: boss.x, y: boss.y, big: true, src: "mossQueen" });
    }
    if (boss.t > 1.1) endBossAttack(boss, 1.4);
    return;
  }
  if (boss.st === "spiral") {
    const arms = 3 + rage;
    for (boss.t2 += dt; boss.t2 > 0.12;) {
      boss.t2 -= 0.12;
      const sway = Math.sin(boss.t * 3.2) * 0.14;
      boss.ta = (boss.ta || 0) + 0.22 + sway;
      const fast = boss.n++ % 2 === 0,
        spd = fast ? 7.4 : 4.9;
      for (let k = 0; k < arms; k++) {
        game.shoot(boss.x, boss.y, boss.ta + (k / arms) * TAU, spd, shotDmg, { r: fast ? 0.25 : 0.29 });
      }
      bossVolley(game, boss, 0.3);
    }
    if (boss.t > 3.1) endBossAttack(boss, 1.4);
    return;
  }
  if (boss.st === "burst") {
    if (!boss.didBurstOpen) {
      boss.didBurstOpen = true;
      for (const side of [-1, 1]) {
        const a = aim + side * 0.55,
          tx = clamp(player.x + Math.cos(a) * 3.0, -game.arena.W + 1.2, game.arena.W - 1.2),
          ty = clamp(player.y + Math.sin(a) * 3.0, -game.arena.H + 1.2, game.arena.H - 1.2);
        game.hazard({
          x: tx,
          y: ty,
          r: 1.75,
          delay: 1.15,
          dmg: boss.dmg * 0.7,
          kind: "thunderMortar",
          src: "mossQueen",
          sx: boss.x,
          sy: boss.y,
        });
      }
      // 5.11.2: a third spore mortar lands where the Keeper is heading, so the two beside it are not a safe lane
      game.hazard({
        x: clamp(player.x + player.vx * 1.0, -game.arena.W + 1.2, game.arena.W - 1.2),
        y: clamp(player.y + player.vy * 1.0, -game.arena.H + 1.2, game.arena.H - 1.2),
        r: 1.6,
        delay: 1.15,
        dmg: boss.dmg * 0.7,
        kind: "thunderMortar",
        src: "mossQueen",
        sx: boss.x,
        sy: boss.y,
      });
    }
    if (boss.t >= 0.35 + boss.n * 0.44 && boss.n < 3 + rage) {
      for (let k = 0; k < 5; k++) game.shoot(boss.x, boss.y, aim + (k - 2) * 0.15, 9.2, shotDmg);
      boss.n++;
      game.emit("eshot", { x: boss.x, y: boss.y, type: "boss", boss: boss.type, src: "mossQueen" });
    }
    if (boss.t > 2.1) endBossAttack(boss, 1.3);
    return;
  }
  if (boss.st === "eggs") {
    if (boss.n === 0) {
      boss.n = 1;
      const room = Math.max(0, 70 - game.enemies.length),
        count = Math.min(room, 2 + rage);
      for (let k = 0; k < count; k++) {
        const angle = aim + (k - (count - 1) / 2) * 0.65,
          kind = k % 2 === 0 ? "sporePod" : "littlePod",
          egg = game.spawnEnemy(kind, boss.x + Math.cos(angle) * 2.1, boss.y + Math.sin(angle) * 2.1, {
            hpF: kind === "sporePod" ? 0.65 : 1,
          });
        egg.spawnT = 0.3;
        egg.kx = Math.cos(angle) * 8.5;
        egg.ky = Math.sin(angle) * 8.5;
        egg.noDrop = true;
        if (game.arena.acid.filter((puddle) => puddle.life != null).length < 12) {
          game.arena.acid.push({
            x: clamp(boss.x + Math.cos(angle) * 2.2, -game.arena.W + 1, game.arena.W - 1),
            y: clamp(boss.y + Math.sin(angle) * 2.2, -game.arena.H + 1, game.arena.H - 1),
            r: 1.45,
            life: 5.0,
          });
        }
      }
      for (let k = 0; k < 2; k++) {
        const tx = clamp(player.x + player.vx * (0.6 + k * 0.45), -game.arena.W + 1.2, game.arena.W - 1.2),
          ty = clamp(player.y + player.vy * (0.6 + k * 0.45), -game.arena.H + 1.2, game.arena.H - 1.2);
        game.hazard({
          x: tx,
          y: ty,
          r: 1.75,
          delay: 1.05 + k * 0.25,
          dmg: boss.dmg * 0.72,
          kind: "thunderMortar",
          src: "mossQueen",
          sx: boss.x,
          sy: boss.y,
        });
      }
      game.emit("hatch", { x: boss.x, y: boss.y, big: true, src: "mossQueen" });
    }
    if (boss.t > 1.35) endBossAttack(boss, 1.55);
    return;
  }
  endBossAttack(boss, 1);
}

export function plague(game, boss, dt, aim, dist, shotDmg) {
  const player = game.player;
  const arena = game.arena;
  const { W, H } = arena;

  moveBoss(game, boss, dt, aim, dist, 0.3);
  if (boss.n === 0) {
    boss.n = 1;
    const start = game.rng.next() * TAU;
    for (let k = 0; k < 6; k++) {
      const angle = start + (k / 6) * TAU,
        x = clamp(player.x + Math.cos(angle) * 4.7, -W + 1, W - 1),
        y = clamp(player.y + Math.sin(angle) * 4.7, -H + 1, H - 1);
      game.hazard({
        x,
        y,
        r: 1.55,
        delay: 0.85 + k * 0.14,
        dmg: boss.dmg * 0.62,
        kind: "rain",
        src: "mossQueen",
        sx: boss.x,
        sy: boss.y,
        // the acid pool forms where the drop lands, when it lands (it used to sit there before the rain fell)
        acidAfter: { r: 1.4, life: 6 },
      });
    }
    for (let k = 0; k < 2; k++) {
      const angle = aim + (k ? 0.75 : -0.75),
        egg = game.spawnEnemy("sporePod", boss.x + Math.cos(angle) * 2.1, boss.y + Math.sin(angle) * 2.1, {});
      egg.spawnT = 0.3;
      egg.noDrop = true;
      egg.kx = Math.cos(angle) * 8.5;
      egg.ky = Math.sin(angle) * 8.5;
    }
    game.emit("hatch", { x: boss.x, y: boss.y, big: true, src: "mossQueen" });
  }
  if (boss.t > 1.15)
    for (boss.t2 += dt; boss.t2 > 0.13;) {
      boss.t2 -= 0.13;
      boss.ta = (boss.ta || 0) + 0.3;
      for (let k = 0; k < 3; k++) {
        const base = (k / 3) * TAU;
        game.shoot(boss.x, boss.y, boss.ta + base, 6.9, shotDmg, { r: 0.25 });
        game.shoot(boss.x, boss.y, -boss.ta * 0.85 + base + 0.45, 5.2, shotDmg, { r: 0.23 });
      }
      bossVolley(game, boss, 0.3);
    }
  if (boss.t > 3.6) endBossAttack(boss, 1.4);
  return;
}
