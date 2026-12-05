// Player and enemy projectiles, beams and collision.
import { weaponDefs, muzzlePoint } from "../data/weapons.js";
import { clamp, dampFactor, angleDiff, turnToward, TAU } from "./util.js";
import { shootEnemyBomb } from "./world-hazards.js";
import { MAX_PLAYER_BULLETS } from "./world-rules.js";
import { projectileFor } from "../data/combat-effects.js";

const WISP_ANGLES = [2.3, -2.3, 1.3, -1.3, Math.PI];

const MAX_ENEMY_BULLETS = 360;

export function updatePBullets(world, dt) {
  let stats = world.stats,
    arena = world.arena,
    player = world.player;
  let catchPoint;
  for (let bullet of world.pb) {
    if (bullet.life <= 0) continue;
    bullet.life -= dt;
    bullet.age += dt;
    if (bullet.launch && bullet.age === dt) {
      const weapon = weaponDefs[bullet.w];
      const barrelLength = weapon.muzzle[0];
      const dx = Math.cos(bullet.launch.a),
        dy = Math.sin(bullet.launch.a);
      const x = bullet.x,
        y = bullet.y;
      world.hash.query(x, y, bullet.r + Math.max(0.8, barrelLength), (enemy) => {
        // A foe can overlap the barrel at the instant the shot leaves it.
        const back = clamp((x - enemy.x) * dx + (y - enemy.y) * dy, 0, barrelLength);
        return world.probeHit(bullet, enemy, x - dx * back, y - dy * back, !!weapon.starSpear);
      });
      if (bullet.life <= 0) continue;
    }
    if (bullet.boom) {
      if (!bullet.back && bullet.age >= bullet.turn) {
        bullet.back = true;
        bullet.hits.length = 0;
      }
      if (bullet.back) {
        catchPoint ??= muzzlePoint(stats.weapon, player.x, player.y, player.aim);
        let dx = catchPoint.x - bullet.x,
          dy = catchPoint.y - bullet.y,
          dist = Math.hypot(dx, dy) || 0.001;
        if (dist < 0.62 || !player.alive || bullet.age > 4) {
          bullet.life = 0;
          continue;
        }
        let damp = dampFactor(9, dt),
          speed = bullet.sp * 1.15;
        bullet.vx += ((dx / dist) * speed - bullet.vx) * damp;
        bullet.vy += ((dy / dist) * speed - bullet.vy) * damp;
      } else {
        if (bullet.homing > 0 && bullet.age > 0.05) {
          world.home(bullet, dt);
        }
      }
    } else {
      if (bullet.homing > 0 && bullet.age > 0.05) {
        world.home(bullet, dt);
      }
    }
    if (bullet.drag) {
      let keep = 1 - bullet.drag * dt;
      bullet.vx *= keep;
      bullet.vy *= keep;
      bullet.r = Math.min(1.3, bullet.r + bullet.grow * dt);
    }
    let prevX = bullet.x,
      prevY = bullet.y;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    let hitWall = false,
      wallFrac = 1,
      travel = Math.hypot(bullet.vx, bullet.vy) * dt,
      steps = travel > 0.4 ? Math.ceil(travel / 0.4) : 1,
      pierceWalls = stats.starLance && bullet.w === "starSpear";
    for (let i = 1; i <= steps; i++) {
      let frac = i / steps,
        sx = prevX + (bullet.x - prevX) * frac,
        sy = prevY + (bullet.y - prevY) * frac;
      if (arena.outside(sx, sy)) {
        bullet.x = sx;
        bullet.y = sy;
        hitWall = true;
        wallFrac = frac;
        break;
      }
      const inWall = arena.blocked(sx, sy, bullet.r * 0.5);
      if (inWall && !pierceWalls) {
        bullet.x = sx;
        bullet.y = sy;
        hitWall = true;
        wallFrac = frac;
        break;
      }
      // Bright Spear: track each pierced monolith/obstacle for +22% damage per pierce
      if (pierceWalls) {
        if (inWall && !bullet.inWall) {
          bullet.inWall = true;
          bullet.pierceCount = (bullet.pierceCount || 0) + 1;
        } else if (!inWall) {
          bullet.inWall = false;
        }
      }
    }
    let reach = Math.hypot(bullet.vx, bullet.vy) * dt * wallFrac,
      probes = Math.max(hitWall ? 2 : 1, reach > 0.5 ? Math.ceil(reach / 0.5) : 1),
      starSpear = !!weaponDefs[bullet.w].starSpear,
      bounces = bullet.bounce,
      back = bullet.back;
    if (world.state === "fight" && bullet.life > 0 && !bullet.bombHit && world.hazards.length) {
      if (shootEnemyBomb(world, bullet, prevX, prevY)) {
        bullet.bombHit = true;
        world.emit("spark", { x: bullet.x, y: bullet.y, w: bullet.w });
        if (bullet.pierce-- <= 0 && !bullet.boom) bullet.life = 0;
      }
    }
    for (let i = 0; i < probes && bullet.life > 0 && bullet.bounce === bounces && bullet.back === back; i++) {
      let frac = probes > 1 ? ((i + 1) / probes - 1) * wallFrac : 0,
        sx = bullet.x + bullet.vx * dt * frac,
        sy = bullet.y + bullet.vy * dt * frac;
      world._pbCur = bullet;
      world._pbSx = sx;
      world._pbSy = sy;
      world._pbSpear = starSpear;
      world.hash.query(
        sx,
        sy,
        bullet.r + 0.8,
        world._pbProbeFn ||
          (world._pbProbeFn = (enemy) => world.probeHit(world._pbCur, enemy, world._pbSx, world._pbSy, world._pbSpear)),
      );
    }
    if (hitWall && bullet.life > 0 && bullet.bounce === bounces && bullet.back === back) {
      if (bullet.boom && !bullet.back) {
        bullet.back = true;
        bullet.hits.length = 0;
        bullet.x = prevX;
        bullet.y = prevY;
        world.emit("spark", { x: bullet.x, y: bullet.y, w: bullet.w, wall: true });
        continue;
      }
      bullet.life = 0;
      if (
        bullet.bomblet ||
        bullet.w === "emberLauncher" ||
        weaponDefs[bullet.w]?.explode ||
        (stats.payloadR && !bullet.drag)
      ) {
        world.bulletBurst(bullet, null);
      }
      if (!bullet.drag) {
        // wall: a hit on cover or the arena's edge (the place answers in the cover's material)
        world.emit("spark", { x: bullet.x, y: bullet.y, w: bullet.w, wall: true });
      }
      continue;
    }
  }
}

// one enemy near a sample point of a player shot: the bulwark's shield or a hit (returns true to stop the query)
export function probeHit(world, bullet, enemy, sx, sy, starSpear) {
  const stats = world.stats;
  if (bullet.life <= 0) return true;
  if (enemy.dead || enemy.spawnT > 0.15 || enemy.ghost) return;
  let dx = enemy.x - sx,
    dy = enemy.y - sy;
  if (enemy.type === "shieldGuard" && !starSpear && enemy.guardDown <= 0 && !bullet.hits.includes(enemy.id)) {
    let dist = Math.hypot(dx, dy),
      guardR = enemy.r + 0.75 + bullet.r;
    if (dist < guardR && Math.abs(angleDiff(enemy.face, Math.atan2(-dy, -dx))) < 1.15) {
      let gx = enemy.x + Math.cos(enemy.face) * (enemy.r + 0.45),
        gy = enemy.y + Math.sin(enemy.face) * (enemy.r + 0.45);
      if (bullet.boom && !bullet.back) {
        bullet.back = true;
        bullet.hits.length = 0;
      } else {
        if (bullet.drag) {
          bullet.hits.push(enemy.id);
          if (bullet.pierce-- <= 0) {
            bullet.life = 0;
          }
        } else {
          bullet.life = 0;
          if (bullet.w === "emberLauncher" || bullet.bomblet || weaponDefs[bullet.w]?.explode || stats.payloadR) {
            bullet.x = gx;
            bullet.y = gy;
            world.bulletBurst(bullet, null);
          }
        }
      }
      enemy.guard -= bullet.dmg * (stats.hunter ? 2 : 1);
      enemy.guardFlash = 1;
      if (enemy.guard <= 0) {
        enemy.guardDown = 4;
        world.triggerHitstop(0.032);
        world.emit("guardBreak", { x: gx, y: gy });
      } else {
        if (!bullet.drag || world.rng.chance(0.2)) {
          world.emit("block", { x: gx, y: gy });
        }
      }
      return true;
    }
  }
  let hitR = enemy.r + bullet.r;
  if (!(dx * dx + dy * dy > hitR * hitR || bullet.hits.includes(enemy.id))) {
    const bounces = bullet.bounce;
    world.bulletHit(bullet, enemy);
    return bullet.bounce !== bounces;
  }
}

export function home(world, bullet, dt) {
  let heading = Math.atan2(bullet.vy, bullet.vx),
    target = bullet.tgt;
  if (!target || target.dead || target.ghost || bullet.hits.includes(target.id) || bullet.tgtT < world.time - 0.15) {
    target = null;
    let best = 8;
    world.hash.query(bullet.x, bullet.y, 8, (enemy) => {
      if (enemy.dead || enemy.ghost || bullet.hits.includes(enemy.id)) return;
      let dx = enemy.x - bullet.x,
        dy = enemy.y - bullet.y,
        dist = Math.hypot(dx, dy);
      if (!(dist > best || Math.abs(angleDiff(heading, Math.atan2(dy, dx))) > 1.3)) {
        best = dist;
        target = enemy;
      }
    });
    bullet.tgt = target;
    bullet.tgtT = world.time;
  }
  if (!target) return;
  let angle = turnToward(heading, Math.atan2(target.y - bullet.y, target.x - bullet.x), bullet.homing * dt),
    speed = Math.hypot(bullet.vx, bullet.vy);
  bullet.vx = Math.cos(angle) * speed;
  bullet.vy = Math.sin(angle) * speed;
  bullet.a = angle;
}

export function bulletHit(world, bullet, enemy) {
  let stats = world.stats,
    weapon = weaponDefs[bullet.w],
    procMul = bullet.procMul ?? 1;
  bullet.hits.push(enemy.id);
  // Firefly Shots sparks ('bomblet') detonate directly via AoE — no double-hit on impact!
  if (bullet.bomblet) {
    bullet.life = 0;
    if (!enemy.shielded && !enemy.ghost) world.bulletBurst(bullet, enemy);
    return;
  }
  let baseHit = bullet.dmg;
  const native = !bullet.wing && bullet.w === world.weapon;
  if (native && bullet.w === "brassShotgun" && bullet.age <= 0.16) baseHit *= 1.25;
  if (native && bullet.w === "starSpear" && !stats.starLance)
    baseHit *= 1 + 0.12 * Math.min(4, bullet.pierceCount || 0);
  if (native && bullet.w === "ringBlade" && bullet.back) baseHit *= 1.25;
  const thermal =
    native &&
    bullet.w === "fireBellows" &&
    world.time >= (enemy.thawAt ?? 0) &&
    (enemy.frostT > 0 || (world.arena.ice.length && world.arena.onIce(enemy.x, enemy.y)));
  if (thermal) baseHit += 13 * stats.dmgMul;
  // Point-Blank Barrel ('pointblank'): +16% * lv damage to foes within 5.5m
  if (stats.closeShot > 0 && Math.hypot(enemy.x - world.player.x, enemy.y - world.player.y) <= 5.5) {
    baseHit *= 1 + 0.16 * stats.closeShot;
  }
  // Bright Spear ('lance'): +22% damage per pierced foe or monolith
  if (stats.starLance && bullet.w === "starSpear" && (bullet.pierceCount || 0) > 0) {
    baseHit *= 1 + 0.22 * bullet.pierceCount;
  }
  // Hot Shot ('stoke'): +18% / +32% damage to burning foes + instant 0.35s burn detonation
  const immune = enemy.shielded || enemy.ghost;
  if (stats.hotShot > 0 && enemy.burnT > 0 && !immune) {
    baseHit *= 1 + (stats.hotShot > 1 ? 0.32 : 0.18);
  }
  const critCh = Math.min(0.98, stats.crit + (stats.starEcho && bullet.isEcho ? 0.25 : 0));
  let crit = world.rng.chance(critCh),
    superCrit = false,
    effCritMul =
      stats.critMul +
      (stats.starLance && bullet.w === "starSpear" && enemy.boss ? 0.3 : 0) +
      (stats.frostShatter && enemy.frostT > 0 ? 0.25 : 0),
    dmg = baseHit * (crit ? effCritMul : 1);
  // Prismatic Refraction ('overcrit'): crits can Super-Crit (3.0x) and arc a prismatic ray
  if (crit && stats.superCrit > 0) {
    const superCh = Math.min(1, 0.4 * stats.superCrit + Math.max(0, critCh - 0.6));
    if (world.rng.chance(superCh)) {
      superCrit = true;
      dmg = baseHit * (3.0 + (stats.frostShatter && enemy.frostT > 0 ? 0.25 : 0));
    }
  }
  const heavy = !bullet.wing && (bullet.heavy || bullet.w === "starSpear");
  const landed = world.hurtEnemy(
    enemy,
    dmg,
    bullet.vx,
    bullet.vy,
    weapon.knock,
    crit,
    bullet.wing ? "helperWisps" : "weapon",
    superCrit || heavy ? { superCrit, heavy } : null,
  );
  bullet.crit = !!landed && crit;
  if (thermal && landed) {
    enemy.frostT = 0;
    enemy.thawAt = world.time + 0.8;
    world.triggerHitstop(0.023, true);
    world.emit("shatter", { x: enemy.x, y: enemy.y, r: enemy.r, thermal: true });
  }
  if (landed && superCrit) {
    if (stats.starEcho) {
      // +4% Fire Burst charge (fireBurst runs 0..100; player.nova never existed and turned this into NaN)
      world.addNova(4, true);
      if (world.player.gadgetN < stats.gadgetMax) {
        world.player.gadgetT = Math.max(0, world.player.gadgetT - 0.5);
      }
    }
    // Prismatic arc to nearest secondary target
    let near = null,
      best = 6.5;
    world.hash.query(enemy.x, enemy.y, 6.5, (other) => {
      if (other.dead || other.ghost || other === enemy) return;
      const d = Math.hypot(other.x - enemy.x, other.y - enemy.y);
      if (d < best) {
        best = d;
        near = other;
      }
    });
    if (near) {
      world.hurtEnemy(near, dmg * 0.5, near.x - enemy.x, near.y - enemy.y, 1, true, "weapon", { superCrit: true });
      world.emit("chain", { pts: [enemy.x, enemy.y, near.x, near.y], iceCrystal: true });
    }
  }
  // Hot Shot instant 0.35s burn burst
  if (landed && stats.hotShot > 0 && enemy.burnT > 0 && !enemy.dead && enemy.burnDps > 0) {
    world.hurtEnemy(enemy, enemy.burnDps * 0.35, bullet.vx, bullet.vy, 0, false, "burn");
  }
  // Sun Gun ('overdrive') 1.8m radiant splash
  if (landed && bullet.solarSplash) {
    world.explode(enemy.x, enemy.y, bullet.solarSplash, dmg * 0.65, {
      enemies: true,
      knock: 2.2,
      kind: "fireWave",
      crit,
    });
  }
  // Fire Wave ('overload'): every 200 base weapon damage dealt fires a directional 5.5m kiln-flare cone
  if (stats.fireWave > 0 && !bullet.wing && landed) {
    world.player.kilnAcc = (world.player.kilnAcc || 0) + (bullet.baseDmg || weapon.dmg);
    if (world.player.kilnAcc >= 200) {
      world.player.kilnAcc -= 200;
      const coneA = Math.atan2(enemy.y - world.player.y, enemy.x - world.player.x),
        coneDmg = (50 + 20 * stats.fireWave) * stats.dmgMul;
      world.hash.query(world.player.x + Math.cos(coneA) * 2.8, world.player.y + Math.sin(coneA) * 2.8, 3.4, (foe) => {
        if (foe.dead || foe.ghost) return;
        const fx = foe.x - world.player.x,
          fy = foe.y - world.player.y,
          fd = Math.hypot(fx, fy);
        if (fd <= 5.5 + foe.r && Math.abs(angleDiff(coneA, Math.atan2(fy, fx))) <= 0.58) {
          world.hurtEnemy(foe, coneDmg, fx, fy, 4.5, false, "fireWave");
        }
      });
      world.emit("boom", {
        x: world.player.x + Math.cos(coneA) * 2.2,
        y: world.player.y + Math.sin(coneA) * 2.2,
        r: 2.6,
        kind: "fireWave",
      });
    }
  }
  let bounced = false;
  if (landed && stats.iceShot && world.rng.chance(stats.iceShot * procMul)) {
    enemy.slowT = Math.max(enemy.slowT, 2);
    enemy.frostT = 2;
    world.emit("freeze", { x: enemy.x, y: enemy.y });
  }
  // Stackable Embers ('thermite'): up to 5 stacks capped at 2.2 * hitDmg * weapon.rate over 3s
  if (landed && bullet.drag && stats.burn && !enemy.dead) {
    let burn = enemy.burnT > 0 ? enemy.burnDps : 0;
    enemy.burnT = Math.max(enemy.burnT, stats.burningShot ? 3 : 2.5);
    enemy.burnDps = Math.max(burn, stats.burn * stats.burnMul * stats.dmgMul * (1 + (stats.burningShot || 0)));
    enemy.burnSrc = "burn";
  } else if (landed && stats.burningShot && !enemy.dead) {
    const cap = 2.2 * dmg * Math.max(1, weapon.rate || 1);
    const existing = enemy.burnT > 0 ? enemy.burnDps : 0;
    enemy.burnT = 3;
    const addStack = (enemy.burnStacks || 0) < 5;
    if (addStack) enemy.burnStacks = (enemy.burnStacks || 0) + 1;
    const next = addStack ? existing + dmg * stats.burningShot : dmg * stats.burningShot;
    enemy.burnDps = Math.max(existing, Math.min(cap, next));
    enemy.burnSrc = "burn";
  }
  if (landed && stats.chain && !bullet.wing) {
    const rebound = !!(stats.stormWand && native && bullet.w === "sparkWand");
    const jumps = world.chainFrom(enemy, stats.chain, dmg * stats.chainF, bullet.hits, "weapon", rebound);
    if (!jumps && native && bullet.w === "sparkWand" && !stats.stormWand && !enemy.dead) {
      world.hurtEnemy(enemy, dmg * 0.2, bullet.vx, bullet.vy, 0, false, "arc");
      world.emit("chain", { pts: [enemy.x, enemy.y, enemy.x + enemy.r, enemy.y - 0.35] });
    }
  }
  if (landed && stats.arc && world.rng.chance(stats.arc * procMul * (bullet.drag ? 0.25 : 1))) {
    world.chainFrom(enemy, stats.arcJumps, dmg * 0.6, bullet.hits, "arc");
  }
  if (
    landed &&
    (bullet.w === "emberLauncher" ||
      weapon.explode ||
      (stats.payloadR && (!bullet.drag || world.rng.chance(0.2 * procMul))))
  ) {
    world.bulletBurst(bullet, enemy);
  }
  if (bullet.bounce > 0) {
    let next = null,
      best = 8;
    world.hash.query(enemy.x, enemy.y, 8, (other) => {
      if (other.dead || other.ghost || bullet.hits.includes(other.id)) return;
      let dist = Math.hypot(other.x - enemy.x, other.y - enemy.y);
      if (dist < best && world.arena.los(enemy.x, enemy.y, other.x, other.y, 0.1)) {
        best = dist;
        next = other;
      }
    });
    if (next) {
      bullet.bounce--;
      bullet.pierceCount = (bullet.pierceCount || 0) + 1;
      if (landed && stats.momentum > 0 && bullet.pierceCount <= 4) {
        bullet.dmg *= 1 + (stats.momentum > 1 ? 0.38 : 0.22);
        bullet.r *= 1.15;
      }
      let speed = Math.hypot(bullet.vx, bullet.vy),
        angle = Math.atan2(next.y - enemy.y, next.x - enemy.x);
      bullet.x = enemy.x;
      bullet.y = enemy.y;
      bullet.vx = Math.cos(angle) * speed;
      bullet.vy = Math.sin(angle) * speed;
      bullet.a = angle;
      bullet.life = Math.max(bullet.life, 0.35);
      world.emit("bounce", { x: enemy.x, y: enemy.y });
      bounced = true;
    }
  }
  if (!bounced) {
    if (bullet.pierce > 0) {
      bullet.pierce--;
      bullet.pierceCount = (bullet.pierceCount || 0) + 1;
      if (landed && stats.momentum > 0 && bullet.pierceCount <= 4) {
        bullet.dmg *= 1 + (stats.momentum > 1 ? 0.38 : 0.22);
        bullet.r *= 1.15;
        if (bullet.boom) bullet.r = Math.min(bullet.r, weapon.r * stats.sizeMul * (stats.twinRings ? 2.8 : 2));
      }
    } else {
      bullet.life = 0;
    }
  }
  // Acid Coat applies 3.5s of Vitriol Glaze and leaves short-lived acid pools.
  if (landed && stats.acidCoat > 0 && world.state === "fight" && !enemy.dead) {
    const glazeCh = (stats.acidCoat > 1 ? 0.6 : 0.35) * procMul * (bullet.drag ? 0.45 : 1);
    if (world.rng.chance(glazeCh)) {
      enemy.glazeT = Math.max(enemy.glazeT || 0, 3.5);
    }
  }
}

export function bulletBurst(world, bullet, enemy) {
  let stats = world.stats,
    weapon = weaponDefs[bullet.w],
    x = enemy ? enemy.x : bullet.x,
    y = enemy ? enemy.y : bullet.y;
  const power = (bullet.dm ?? stats.dmgMul) * (bullet.mul || 1) * (bullet.portalBoost ?? 1),
    glaze = stats.acidCoat > 0;
  let crit = false;
  if (weapon?.explode && !bullet.wing && !bullet.bomblet && Number.isFinite(weapon.explodeDmg))
    crit = enemy ? !!bullet.crit : world.rng.chance(stats.crit);
  const critMul = crit ? stats.critMul : 1;
  if (bullet.bomblet) {
    world.explode(x, y, 1.5, bullet.dmg, { enemies: true, knock: 1.5, kind: "blastShot", glaze });
    return;
  }
  if (weapon?.explode && bullet.w !== "emberLauncher" && !bullet.wing) {
    let dmg = Number.isFinite(weapon.explodeDmg) ? weapon.explodeDmg * power * critMul : bullet.dmg,
      size = stats.sizeMul > 1 ? 1.15 : 1;
    world.explode(x, y, weapon.explode * size, dmg, { enemies: true, knock: 3, kind: bullet.w, crit, glaze });
  }
  if (bullet.w === "emberLauncher" && !bullet.wing) {
    let wideBlast = stats.wideBlast,
      blast = weapon.explodeDmg * power;
    world.explode(x, y, weapon.explode * (stats.sizeMul > 1 ? 1.25 : 1) * (wideBlast ? 1.35 : 1), blast * critMul, {
      enemies: true,
      knock: 4,
      kind: "emberLauncher",
      burn: wideBlast ? blast * 0.35 : 0,
      crit,
      glaze,
    });
  }
  if (stats.payloadR) {
    world.explode(x, y, stats.payloadR, bullet.dmg * stats.payloadF, {
      enemies: true,
      knock: 1.5,
      kind: "blastShot",
      glaze,
    });
    if (stats.fireflyShots && !bullet.bomblet && !bullet.clustered) {
      bullet.clustered = true;
      world.bomblets(x, y, bullet.dmg * 0.38);
    }
  }
}

export function bomblets(world, x, y, dmg) {
  for (let i = 0; i < 2; i++) {
    if (world.pb.length >= MAX_PLAYER_BULLETS) return;
    let angle = world.rng.next() * TAU;
    world.pb.push({
      id: world.nextId++,
      x: x,
      y: y,
      vx: Math.cos(angle) * 11,
      vy: Math.sin(angle) * 11,
      a: angle,
      r: 0.16,
      dmg: dmg,
      life: 0.8,
      pierce: 0,
      bounce: 0,
      hits: [],
      w: "emberLauncher",
      age: 0,
      homing: 6,
      bomblet: true,
      procMul: 0.35,
    });
  }
}

export function updateEBullets(world, dt) {
  const player = world.player,
    arena = world.arena;
  for (let bullet of world.eb)
    if (!(bullet.life <= 0)) {
      bullet.life -= dt;
      bullet.age += dt;
      if (bullet.homing && bullet.age > 0.3 && bullet.age < 2.4 && player.alive) {
        let heading = Math.atan2(bullet.vy, bullet.vx),
          speed = Math.hypot(bullet.vx, bullet.vy),
          angle = turnToward(heading, Math.atan2(player.y - bullet.y, player.x - bullet.x), bullet.homing * dt);
        bullet.vx = Math.cos(angle) * speed;
        bullet.vy = Math.sin(angle) * speed;
      }
      if (bullet.accel) {
        bullet.vx *= 1 + bullet.accel * dt;
        bullet.vy *= 1 + bullet.accel * dt;
      }
      // Sweep fast Endless shots through walls and the player, rather than testing only the endpoint.
      const steps = Math.max(1, Math.ceil((Math.hypot(bullet.vx, bullet.vy) * dt) / 0.2));
      for (let step = 0; step < steps && bullet.life > 0; step++) {
        bullet.x += (bullet.vx * dt) / steps;
        bullet.y += (bullet.vy * dt) / steps;
        if (
          arena.outside(bullet.x, bullet.y, -0.5) ||
          (bullet.solid !== false && arena.blocked(bullet.x, bullet.y, bullet.r * 0.4))
        ) {
          bullet.life = 0;
          world.emit("pop", { x: bullet.x, y: bullet.y });
          break;
        }
        if (player.alive) {
          let dx = player.x - bullet.x,
            dy = player.y - bullet.y,
            hitR = player.r * 0.8 + bullet.r;
          const distSq = dx * dx + dy * dy;
          if (player.dashT > 0) world.tryDashGraze(distSq, hitR);
          if (distSq < hitR * hitR && player.iT <= 0 && player.dashT <= 0) {
            bullet.life = 0;
            if (world.hurtPlayer(bullet.dmg, bullet.x - bullet.vx * 0.05, bullet.y - bullet.vy * 0.05, bullet.src)) {
              if (bullet.frost) {
                if (player.slowT <= 1.6) player.slowKind = "chill";
                player.slowT = Math.max(player.slowT, 1.6);
                world.emit("chill", { x: player.x, y: player.y });
              }
              // Cinder Slinger bolts: a short singe (3 damage every 0.5 s for 1.5 s)
              if (bullet.burn && player.alive) {
                player.singeT = Math.max(player.singeT || 0, 1.5);
                player.singeSrc = bullet.src || "cinderSlinger";
                world.emit("singe", { x: player.x, y: player.y });
              }
            }
          }
        }
      }
    }
}

/* the debuff a beam lays on the Keeper by its look, when the caster names none (rift beams only hurt) */
const BEAM_SKIN_SPECIAL = {
  iceShot: "chill",
  bramble: "tangle",
  acid: "acid",
  fireBellows: "burn",
  magma: "burn",
  sun: "glass",
};

export function shoot(world, x, y, angle, speed, dmg, opts = {}) {
  if (world.eb.length >= MAX_ENEMY_BULLETS) return null;
  let bullet = {
    x: x,
    y: y,
    vx: Math.cos(angle) * speed * (world.shotMul || 1),
    vy: Math.sin(angle) * speed * (world.shotMul || 1),
    r: opts.r || 0.24,
    dmg: dmg,
    life: opts.life || 5,
    age: 0,
    kind: opts.kind || projectileFor(opts.src || world._src),
    homing: opts.homing || 0,
    accel: opts.accel || 0,
    solid: opts.solid,
    warpT: opts.warpT ? world.time + opts.warpT : 0,
    src: opts.src || world._src,
    frost: world._var === "frost",
    burn: !!opts.burn,
    launchHeight: opts.launchHeight,
  };
  world.eb.push(bullet);
  return bullet;
}

export function updateOrbitals(world, dt) {
  let count = world.stats.orbit;
  if (!count) return;
  let player = world.player,
    radius = world.stats.orbitR,
    dmg = world.stats.orbitDmg * world.stats.dmgMul,
    size = 0.6 * world.stats.bladeScale;
  for (let i = 0; i < count; i++) {
    let angle = world.time * 3.3 + (i * TAU) / count,
      bx = player.x + Math.cos(angle) * radius,
      by = player.y + Math.sin(angle) * radius;
    world.hash.query(bx, by, size, (enemy) => {
      if (!(
        enemy.dead ||
        (enemy.orbAt && enemy.orbAt[i] > world.time) ||
        enemy.spawnT > 0.1 ||
        Math.hypot(enemy.x - bx, enemy.y - by) > enemy.r + size
      )) {
        (enemy.orbAt || (enemy.orbAt = []))[i] = world.time + 0.38;
        world.hurtEnemy(enemy, dmg, enemy.x - player.x, enemy.y - player.y, 2.5, false, "orbit");
      }
    });
    if (world.eb.length)
      for (let bullet of world.eb) {
        if (bullet.life > 0 && (bullet.x - bx) ** 2 + (bullet.y - by) ** 2 < (size + bullet.r) ** 2) {
          bullet.life = 0;
          world.emit("pop", { x: bullet.x, y: bullet.y });
        }
      }
  }
}

export function updateWingman(world, dt) {
  let count = world.stats.wingmen;
  if (!count) return;
  let player = world.player;
  for (; player.wings.length < count;)
    player.wings.push({ x: player.x, y: player.y, a: player.aim, t: player.wings.length * 0.2 });
  let damp = dampFactor(6, dt);
  for (let i = 0; i < count; i++) {
    let wing = player.wings[i],
      offset = WISP_ANGLES[i],
      tx = player.x + Math.cos(player.aim + offset) * 1.5,
      ty = player.y + Math.sin(player.aim + offset) * 1.5;
    wing.x += (tx - wing.x) * damp;
    wing.y += (ty - wing.y) * damp;
    wing.t -= dt;
    if (wing.t > 0) continue;
    let target = null,
      best = 13;
    for (let enemy of world.enemies) {
      if (enemy.dead || enemy.spawnT > 0.2 || enemy.ghost) continue;
      let dist = Math.hypot(enemy.x - wing.x, enemy.y - wing.y);
      if (dist < best && world.arena.los(wing.x, wing.y, enemy.x, enemy.y, 0.1)) {
        best = dist;
        target = enemy;
      }
    }
    if (!target) continue;
    wing.t = world.stats.wingCycle || (world.stats.helperWisps > 1 ? 0.3 : 0.5);
    let angle = Math.atan2(target.y - wing.y, target.x - wing.x),
      spread = world.stats.wingSpread;
    wing.a = angle;
    for (let j = 0; j < spread && !(world.pb.length >= MAX_PLAYER_BULLETS); j++) {
      let shotAngle = angle + (j - (spread - 1) / 2) * 0.16;
      world.pb.push({
        id: world.nextId++,
        x: wing.x,
        y: wing.y,
        vx: Math.cos(shotAngle) * 30,
        vy: Math.sin(shotAngle) * 30,
        a: shotAngle,
        r: 0.14,
        dmg: 11 * world.stats.dmgMul * (world.stats.wingDmgMul || 1),
        life: 0.5,
        pierce: 0,
        bounce: 0,
        hits: [],
        w: "lanternGun",
        age: 0,
        homing: 0,
        wing: true,
        procMul: world.stats.wingProcMul ?? 0.35,
      });
    }
    world.emit("wingShot", { x: wing.x, y: wing.y, a: angle });
  }
}

export function updateBeams(world, dt) {
  let player = world.player;
  for (let beam of world.beams) {
    beam.t += dt;
    if (beam.swing) {
      if (beam.t >= beam.warn) {
        const liveT = beam.t - beam.warn;
        beam.a = beam.a0 + Math.sin(liveT * beam.swing) * (beam.rot >= 0 ? 1 : -1) * 0.92;
      }
    } else if (beam.rot) {
      if (beam.windupLocked) beam.a = beam.a0 + beam.rot * Math.max(0, beam.t - beam.warn);
      else beam.a += beam.rot * dt;
    }
    if (beam.follow) {
      beam.x = beam.follow.x;
      beam.y = beam.follow.y;
      if (beam.follow.dead || (beam.follow.type === "crystalTower" && beam.follow.hunt)) {
        beam.t = 999;
      }
    }
    beam.live = beam.t >= beam.warn && beam.t < beam.warn + beam.dur;
    if (beam.rot || beam.swing || beam.follow || beam.coverRevision !== world.arena.coverRevision) {
      beam.cur = world.arena.rayLen(beam.x, beam.y, beam.a, beam.len);
      beam.coverRevision = world.arena.coverRevision;
    }
    if (beam.live && beam.cur > 0) {
      let endX = beam.x + Math.cos(beam.a) * beam.cur,
        endY = beam.y + Math.sin(beam.a) * beam.cur,
        dx = endX - beam.x,
        dy = endY - beam.y,
        lenSq = dx * dx + dy * dy;
      if (player.alive) {
        let along = lenSq > 0 ? ((player.x - beam.x) * dx + (player.y - beam.y) * dy) / lenSq : 0;
        along = clamp(along, 0, 1);
        let cx = beam.x + dx * along,
          cy = beam.y + dy * along,
          hitR = beam.w * 0.5 + player.r * 0.7;
        if (
          (player.x - cx) ** 2 + (player.y - cy) ** 2 < hitR * hitR &&
          world.arena.los(beam.x, beam.y, player.x, player.y)
        ) {
          if (world.hurtPlayer(beam.dmg, cx, cy, beam.src)) {
            const sp = beam.special || BEAM_SKIN_SPECIAL[beam.skin] || null;
            if (sp === "chill" || sp === "iceShot") {
              player.slowT = Math.max(player.slowT, 1.5);
              player.slowKind = "chill";
              world.emit("chill", { x: player.x, y: player.y });
            } else if (sp === "acid") {
              player.slowT = Math.max(player.slowT, 1.0);
              player.slowKind = "acid";
              player.corrodeT = Math.max(player.corrodeT || 0, 2.0);
              world.emit("corrode", { x: player.x, y: player.y });
            } else if (sp === "tangle") {
              player.slowT = Math.max(player.slowT, 0.75);
              player.slowKind = "tangle";
              world.emit("stun", { x: player.x, y: player.y, skin: "bramble" });
            } else if (sp === "burn") {
              player.singeT = Math.max(player.singeT || 0, 1.5);
              player.singeSrc = beam.src || "lava";
              world.emit("singe", { x: player.x, y: player.y });
            } else if (sp === "glass") {
              player.slowT = Math.max(player.slowT, 0.6);
              player.slowKind = "glass";
              player.dazeT = Math.max(player.dazeT || 0, 1.0);
              world.emit("glare", { x: player.x, y: player.y });
            }
          }
        }
      }
      // Sand Dragon Glass Pillar shatter: sweeping a solar beam through a temporary spire bursts 6 radial splinters
      if (
        (beam.special === "sun" || beam.skin === "sun" || beam.src === "sandDragon") &&
        lenSq > 0 &&
        world.arena.obs.length
      ) {
        let shattered = false;
        for (const ob of world.arena.obs) {
          if (!ob.glassSpire || ob.shattered) continue;
          const along = clamp(((ob.x - beam.x) * dx + (ob.y - beam.y) * dy) / lenSq, 0, 1);
          const cx = beam.x + dx * along,
            cy = beam.y + dy * along,
            obRadius = ob.r || ob.w || 0.72,
            hitR = beam.w * 0.5 + obRadius * 0.85;
          if ((ob.x - cx) ** 2 + (ob.y - cy) ** 2 <= hitR * hitR) {
            ob.shattered = true;
            ob.life = 0;
            shattered = true;
            for (let k = 0; k < 6; k++) {
              const sa = (k / 6) * TAU + beam.a;
              world.shoot(ob.x, ob.y, sa, 11.5, beam.dmg * 0.65, { r: 0.22, src: "sandDragon", kind: "glass" });
            }
            world.emit("boom", { x: ob.x, y: ob.y, r: 2.0, kind: "pop", src: "sandDragon" });
          }
        }
        if (shattered) {
          world.arena.obs = world.arena.obs.filter((ob) => !ob.shattered);
          world.arena.rebuildCover();
        }
      }
    }
  }
  let w = 0;
  for (let i = 0; i < world.beams.length; i++)
    if (world.beams[i].t < world.beams[i].warn + world.beams[i].dur) world.beams[w++] = world.beams[i];
  world.beams.length = w;
}

export function beam(world, opts) {
  const len = opts.len || 30;
  let beam = {
    x: opts.x,
    y: opts.y,
    a: opts.a,
    a0: opts.a,
    len,
    cur: world.arena.rayLen(opts.x, opts.y, opts.a, len),
    coverRevision: world.arena.coverRevision,
    w: opts.w || 0.8,
    warn: opts.warn ?? 0.8,
    dur: opts.dur ?? 0.5,
    t: 0,
    rot: opts.rot || 0,
    swing: opts.swing || 0,
    windupLocked: !!opts.windupLocked,
    dmg: opts.dmg || 20,
    follow: opts.follow || null,
    live: false,
    color: opts.color || 0,
    skin: opts.skin || null,
    special: opts.special || null,
    src: opts.src ?? world._src,
  };
  world.beams.push(beam);
  return beam;
}

export function hazard(world, opts) {
  let hazard = {
    x: opts.x,
    y: opts.y,
    r: opts.r,
    delay: opts.delay ?? 1,
    t: 0,
    dmg: opts.dmg ?? 20,
    kind: opts.kind || "stomp",
    done: false,
    src: opts.src ?? world._src,
    sx: opts.sx,
    sy: opts.sy,
    chill: !!opts.chill,
    friendly: !!opts.friendly,
    shootable: !!opts.shootable,
    mine: !!opts.mine,
    crucibleBomb: !!opts.crucibleBomb,
    slag: !!opts.slag,
    ownerId: opts.ownerId ?? null,
    hitR: opts.hitR ?? 0,
    acidAfter: opts.acidAfter || null,
    ax: opts.ax,
    ay: opts.ay,
    bx: opts.bx,
    by: opts.by,
  };
  world.hazards.push(hazard);
  return hazard;
}
