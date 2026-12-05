// Movement, telegraph helpers and attack recovery shared by the Guardians.
import { dampVelocity, TAU, clamp } from "../util.js";

function endBossAttack(boss, delay, opening = true) {
  boss.st = "walk";
  boss.t = delay * (boss.pace || 1);
  boss.openT = opening ? Math.min(0.85, boss.t) : 0;
  boss.n = 0;
  boss.t2 = 0;
  boss.charging = false;
}

function moveBoss(game, boss, dt, aim, dist, speedMul = 1) {
  // Arc Cage's 30% boss slow comes through slowT in moveEnemy; scaling here as well made it 49%
  const speed = boss.speed * (boss.enraged ? 1.3 : 1) * speedMul;
  if (boss.cageSlowT > 0) boss.cageSlowT = Math.max(0, boss.cageSlowT - dt);
  if (boss.type === "mossQueen" || boss.type === "iceCrystal") {
    const orbit = boss.type === "mossQueen" ? 8 : 9,
      approach = dist > orbit + 1 ? 1 : dist < orbit - 1 ? -1 : 0,
      player = game.player,
      nx = (player.x - boss.x) / dist,
      ny = (player.y - boss.y) / dist;
    boss.vx = (nx * approach - ny * 0.7) * speed * 1.4;
    boss.vy = (ny * approach + nx * 0.7) * speed * 1.4;
    return;
  }
  if (boss.type === "starHeart") {
    const player = game.player,
      dx = player.x * 0.25 - boss.x,
      dy = player.y * 0.25 - boss.y,
      len = Math.hypot(dx, dy);
    if (len > 0.5) {
      boss.vx = (dx / len) * speed;
      boss.vy = (dy / len) * speed;
    } else {
      dampVelocity(boss, 0.9, dt);
    }
    return;
  }
  game.chaseDir(boss);
  boss.vx = game.cdx * speed;
  boss.vy = game.cdy * speed;
}

function bossVolley(game, boss, gap = 0) {
  if (gap && game.time - (boss.volleyAt ?? -9) < gap) return;
  boss.volleyAt = game.time;
  game.emit("eshot", { x: boss.x, y: boss.y, type: "boss", boss: boss.type, src: boss.type });
}

function shootRing(game, boss, count, speed, dmg, start, kind) {
  for (let k = 0; k < count; k++) {
    game.shoot(boss.x, boss.y, start + (k / count) * TAU, speed, dmg, { kind, r: 0.27 });
  }
  bossVolley(game, boss);
}

function findOpenSpot(game, x, y, minR, maxR) {
  for (let k = 0; k < 20; k++) {
    const angle = game.rng.next() * TAU,
      dist = game.rng.range(minR, maxR),
      px = x + Math.cos(angle) * dist,
      py = y + Math.sin(angle) * dist;
    if (!game.arena.outside(px, py, 2) && !game.arena.blocked(px, py, 2) && !game.arena.featureBlocked(px, py, 0.6))
      return { x: px, y: py };
  }
  for (let k = 0; k < 16; k++) {
    const angle = (k / 16) * TAU,
      px = clamp(x * 0.4 + Math.cos(angle) * Math.max(minR, 2.5), -game.arena.W + 3, game.arena.W - 3),
      py = clamp(y * 0.4 + Math.sin(angle) * Math.max(minR, 2.5), -game.arena.H + 3, game.arena.H - 3);
    if (!game.arena.outside(px, py, 2) && !game.arena.blocked(px, py, 2) && !game.arena.featureBlocked(px, py, 0.6))
      return { x: px, y: py };
  }
  return null;
}
// The shortest warning a damaging boss ground attack gets (human reaction plus a step is about 0.4 s)
const MIN_TELEGRAPH = 0.45;

export { endBossAttack, moveBoss, bossVolley, shootRing, findOpenSpot, MIN_TELEGRAPH };

const bossPatterns = {
  blossomStag: ["charge", "ring", "petalVolley", "stomp", "charge", "ring"],
  mossQueen: ["summon", "spiral", "burst", "eggs", "spiral", "burst"],
  iceCrystal: ["frostbeam", "teleport", "frostnova", "icelances", "glacier", "teleport", "iceshards"],
  starHeart: ["spiral", "summon", "ring", "cross", "burst", "rain"],
  emberKing: ["barrage", "charge", "summon", "ring", "barrage", "rain"],
  sandDragon: ["rise", "shards", "sunlance", "sandstorm"],
};

const CRESCENDO = {
    blossomStag: "briarRows",
    iceCrystal: "whiteout",
    mossQueen: "plague",
    starHeart: "collapse",
    emberKing: "firestorm",
    sandDragon: "noon",
  },
  OVERDRIVE = CRESCENDO;

function nextBossAttack(game, boss) {
  const attacks = bossPatterns[boss.type];
  if (boss.odDue && CRESCENDO[boss.type]) {
    boss.odDue = false;
    boss.st = CRESCENDO[boss.type];
  } else {
    boss.st = attacks[boss.pattern % attacks.length];
    boss.pattern++;
    if (boss.enraged && boss.pattern % attacks.length === 0) boss.odDue = true;
  }
  boss.t = 0;
  boss.t2 = 0;
  boss.n = 0;
  boss.didBurstOpen = false;
  game.emit("bossAtk", { id: boss.type, atk: boss.st, src: boss.type });
}

export { bossPatterns, CRESCENDO, OVERDRIVE, nextBossAttack };
