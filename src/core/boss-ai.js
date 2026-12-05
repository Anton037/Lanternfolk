import { bossPatterns, CRESCENDO, OVERDRIVE, nextBossAttack } from "./bosses/shared.js";
// Shared Guardian state transitions and dispatch to biome-specific attacks.
import { updateBlossomStag, briarRows } from "./bosses/blossom-stag.js";
import { updateMossQueen, plague } from "./bosses/moss-queen.js";
import { updateIceCrystal, whiteout } from "./bosses/ice-crystal.js";
import { updateStarHeart, collapse } from "./bosses/star-heart.js";
import { updateEmberKing, firestorm } from "./bosses/ember-king.js";
import { updateSandDragon, noon } from "./bosses/sand-dragon.js";
import { dampVelocity, turnToward } from "./util.js";
import { moveBoss } from "./bosses/shared.js";

const ATTACKS = {
  blossomStag: { update: updateBlossomStag, overdrive: briarRows },
  mossQueen: { update: updateMossQueen, overdrive: plague },
  iceCrystal: { update: updateIceCrystal, overdrive: whiteout },
  starHeart: { update: updateStarHeart, overdrive: collapse },
  emberKing: { update: updateEmberKing, overdrive: firestorm },
  sandDragon: { update: updateSandDragon, overdrive: noon },
};

const REINFORCE = { blossomStag: true, iceCrystal: true, emberKing: true };

function initBoss(game, boss) {
  boss.st = "walk";
  boss.t = 2.2;
  boss.t2 = 0;
  boss.n = 0;
  boss.pattern = 0;
  boss.spin = 0;
  boss.phaseN = 1;
}

function endBossAttack(boss, delay, opening = true) {
  boss.st = "walk";
  boss.t = delay * (boss.pace || 1);
  boss.openT = opening ? Math.min(0.85, boss.t) : 0;
  boss.n = 0;
  boss.t2 = 0;
  boss.charging = false;
}

function shiftBossArenaHazards(game, boss) {
  const arena = game.arena;
  if (!arena) return;
  if (boss.type === "sandDragon") {
    for (const d of arena.devils || []) {
      d.a = (d.a || 0) + Math.PI * 0.5;
    }
  } else if (boss.type === "mossQueen") {
    for (const p of arena.acid || []) {
      if (p.life == null) p.r = Math.min(2.8, p.r + 0.25);
    }
  } else if (boss.type === "iceCrystal") {
    for (const p of arena.ice || []) {
      p.r = Math.min(3.3, p.r + 0.25);
    }
  }
}

function triggerPhaseTransition(game, boss, nextPhase) {
  boss.phaseN = nextPhase;
  boss.enraged = true;
  boss.odDue = true;
  boss.shieldT = 1.0;
  boss.shielded = true;
  boss.diveT = 0;
  boss.ghost = false;
  boss.charging = false;
  for (const shot of game.eb) shot.life = 0;
  game.beams.length = 0;
  if (boss.type === "iceCrystal") {
    game.markers = game.markers.filter((marker) => marker.type !== "_prism");
  }
  shiftBossArenaHazards(game, boss);
  if (typeof game.triggerHitstop === "function") game.triggerHitstop(0.032);
  else game.hitstopT = Math.max(game.hitstopT || 0, 0.032);
  if (boss.type === "starHeart") {
    game.emit("phase", { n: nextPhase, x: boss.x, y: boss.y, src: boss.type });
  } else {
    game.emit("enrage", { id: boss.type, n: nextPhase, x: boss.x, y: boss.y, src: boss.type });
    if (REINFORCE[boss.type]) bossReinforce(game, boss);
  }
  endBossAttack(boss, 1.0, false);
}

function updateBoss(game, boss, dt) {
  game._src = boss.type;
  if (boss.spawnT > 0) {
    boss.vx = 0;
    boss.vy = 0;
    return;
  }
  if (boss.openT > 0) boss.openT = Math.max(0, boss.openT - dt);
  if (boss.stunT > 0) {
    boss.charging = false;
    boss.stunT = Math.max(0, boss.stunT - dt);
    dampVelocity(boss, 0.7, dt);
    if (boss.stunT > 0) return;
  }
  const player = game.player,
    dx = player.x - boss.x,
    dy = player.y - boss.y,
    dist = Math.hypot(dx, dy) || 0.001,
    aim = Math.atan2(dy, dx),
    hpFrac = boss.hp / boss.maxHp,
    shotDmg = boss.dmg * 0.7;

  // Unified HP-gated phase transitions across all 6 Guardians
  if (boss.type === "starHeart") {
    const phase = hpFrac > 0.66 ? 1 : hpFrac > 0.33 ? 2 : 3;
    boss.enraged = phase >= 2;
    if (phase !== boss.phaseN) {
      triggerPhaseTransition(game, boss, phase);
      return;
    }
  } else if (!boss.enraged && hpFrac <= 0.5) {
    triggerPhaseTransition(game, boss, 2);
    return;
  }

  if (boss.shieldT > 0) {
    boss.shieldT = Math.max(0, boss.shieldT - dt);
    boss.shielded = boss.shieldT > 0;
  }

  // Rotate Star Hall portal mouths slowly during Star Heart Phase 3
  if (boss.type === "starHeart" && boss.phaseN >= 3 && game.arena?.portals?.length) {
    const maxR = Math.min(game.arena.W, game.arena.H) - 3.8;
    for (const p of game.arena.portals) {
      const aA = Math.atan2(p.ay, p.ax) + dt * 0.28,
        rA = Math.min(maxR, Math.max(6.5, Math.hypot(p.ax, p.ay))),
        aB = Math.atan2(p.by, p.bx) + dt * 0.28,
        rB = Math.min(maxR, Math.max(6.5, Math.hypot(p.bx, p.by)));
      p.ax = Math.cos(aA) * rA;
      p.ay = Math.sin(aA) * rA;
      p.bx = Math.cos(aB) * rB;
      p.by = Math.sin(aB) * rB;
    }
  }

  const rage = boss.enraged ? 1 : 0;
  boss.spin += dt;

  if (boss.type === "sandDragon" && boss.st === "walk") {
    if (boss.diveT > 0) {
      boss.diveT = Math.max(0, boss.diveT - dt);
      boss.ghost = boss.diveT > 0;
    } else {
      boss.ghost = false;
    }
  }

  if (boss.st === "walk") {
    boss.t -= dt;
    moveBoss(game, boss, dt, aim, dist);
    if (boss.t <= 0) {
      nextBossAttack(game, boss);
    }
    boss.face = turnToward(boss.face, aim, 3 * dt);
    return;
  }

  boss.t += dt;
  const handlers = ATTACKS[boss.type];
  if (!handlers) return endBossAttack(boss, 1);
  // The Guardian's own shots fly faster in the later slots (spawnBoss sets shotMul); other shots keep their speed
  const shotMul = game.shotMul;
  game.shotMul = (shotMul || 1) * (boss.shotMul || 1);
  try {
    if (boss.st === CRESCENDO[boss.type]) handlers.overdrive(game, boss, dt, aim, dist, shotDmg);
    else handlers.update(game, boss, dt, aim, dist, shotDmg, rage);
  } finally {
    game.shotMul = shotMul;
  }
}

function bossReinforce(game, boss) {
  if (game.enemies.length > 60) return;
  const count = 2 + Math.min(3, Math.floor((boss.tier || 0) / 2)),
    biome = game.arena.biome.id;
  let placed = 0;
  for (let k = 0; k < count; k++) {
    const type = game.championType(biome, game.wave, game.rng);
    if (game.queueEnemySpawn(type, { dur: 1.3, boss: boss.type })) placed++;
  }
  if (placed) game.emit("portal", { x: boss.x, y: boss.y, n: placed, src: boss.type });
}
export { updateBoss, initBoss, CRESCENDO, OVERDRIVE, bossPatterns };
export { updateEnemy, ENEMY_HANDLERS } from "./enemy-ai.js";
