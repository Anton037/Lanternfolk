// Extracted hazard and biome-feature simulation helpers for World.
// Deterministic: never calls Math.random() (uses world.rng or seeded makeRng).

import { clamp } from "./util.js";

function partitionMineAcid(list) {
  let has = false;
  for (let i = 0; i < list.length; i++) {
    if (list[i].mine) {
      has = true;
      break;
    }
  }
  if (!has) return null;
  const own = [];
  let w = 0;
  for (let i = 0; i < list.length; i++) {
    const pool = list[i];
    if (pool.mine) own.push(pool);
    else list[w++] = pool;
  }
  list.length = w;
  return own;
}

function inOwnAcid(live, enemy) {
  for (let i = 0; i < live.length; i++) {
    const pool = live[i];
    if ((enemy.x - pool.x) ** 2 + (enemy.y - pool.y) ** 2 < pool.r * pool.r) return true;
  }
  return false;
}

function pointToSegDistSq(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    len2 = dx * dx + dy * dy;
  if (len2 <= 1e-8) return (px - ax) ** 2 + (py - ay) ** 2;
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  const cx = ax + dx * t - px,
    cy = ay + dy * t - py;
  return cx * cx + cy * cy;
}

function updateFeatures(world, dt) {
  // Expire temporary Sand Dragon Glass Pillars cleanly
  if (world.arena?.obs?.length) {
    let spireExpired = false;
    for (const ob of world.arena.obs) {
      if (ob.glassSpire) {
        ob.life -= dt;
        if (ob.life <= 0) spireExpired = true;
      }
    }
    if (spireExpired) {
      world.arena.obs = world.arena.obs.filter((ob) => !ob.glassSpire || ob.life > 0);
      world.arena.rebuildCover();
    }
  }

  const coat = !!world.stats.acidCoat;
  let mine = null,
    live = null;
  if (coat || world.arena.acid.some((p) => p.mine)) {
    mine = partitionMineAcid(world.arena.acid) || [];
    live = mine;
  }

  try {
    const arena = world.arena,
      player = world.player;
    if (arena.acid.length) {
      for (const pool of arena.acid) {
        if (pool.life != null) pool.life -= dt;
      }
      let w = 0,
        expired = false;
      for (let i = 0; i < arena.acid.length; i++) {
        const pool = arena.acid[i];
        if (pool.life != null && pool.life <= 0) expired = true;
        else arena.acid[w++] = pool;
      }
      if (expired) arena.acid.length = w;
      player.inAcid = player.alive && arena.inAcid(player.x, player.y);
      if (player.inAcid && world.state === "fight") {
        player.acidT += dt;
        if (player.acidT >= 0.5) {
          player.acidT = 0;
          world.hurtPlayer(
            2 * world.dmgMul * Math.max(0, 1 - (world.stats.hazardResist || 0)),
            null,
            null,
            "acid",
            true,
          );
        }
      } else {
        player.acidT = 0.35;
      }
      // A pool refreshes corrosion without shortening ongoing corrosion from enemy attacks or crafts.
      for (const enemy of world.enemies) {
        if (!enemy.boss && arena.inAcid(enemy.x, enemy.y)) {
          enemy.corrodeT = Math.max(enemy.corrodeT || 0, 0.25);
          enemy.corrode = true;
        }
      }
    } else {
      player.inAcid = false;
    }

    // Sun Dunes Dust Devils (exclusive to Sun Dunes)
    if (arena.devils && arena.devils.length && world.state === "fight") {
      let inActiveDevil = false;
      for (const devil of arena.devils) {
        devil.a += Math.sin(world.time * 0.37 + devil.ph) * dt * 0.7;
        const nx = devil.x + Math.cos(devil.a) * devil.spd * dt,
          ny = devil.y + Math.sin(devil.a) * devil.spd * dt;
        if (
          Math.abs(nx) < arena.W - 1.2 - devil.r &&
          Math.abs(ny) < arena.H - 1.2 - devil.r &&
          !arena.blocked(nx, ny, devil.r * 0.7)
        ) {
          devil.x = nx;
          devil.y = ny;
        } else {
          devil.a += Math.PI * (0.5 + 0.4 * Math.sin(devil.ph * 3.1));
        }
        const dxp = player.x - devil.x,
          dyp = player.y - devil.y,
          d2 = dxp * dxp + dyp * dyp;
        if (player.alive && d2 < devil.r * devil.r) {
          inActiveDevil = true;
          const away = Math.atan2(dyp, dxp);
          player.vx += Math.cos(away) * 5.5 * dt;
          player.vy += Math.sin(away) * 5.5 * dt;
        }

        // Dust devils toss light Sun Dunes scarabs sideways and curve passing projectiles.
        const rCurve = devil.r + 0.65;
        world.hash.query(devil.x, devil.y, devil.r + 0.5, (enemy) => {
          if (enemy.dead || enemy.type !== "sandScarab") return;
          const ex = enemy.x - devil.x,
            ey = enemy.y - devil.y,
            ed = Math.hypot(ex, ey);
          if (ed < devil.r + enemy.r && ed > 0.05) {
            const tangX = -ey / ed,
              tangY = ex / ed;
            enemy.kx += (tangX * 9 + (ex / ed) * 4) * dt;
            enemy.ky += (tangY * 9 + (ey / ed) * 4) * dt;
          }
        });
        for (const list of [world.pb, world.eb]) {
          for (const b of list) {
            if (b.life <= 0) continue;
            const bx = b.x - devil.x,
              by = b.y - devil.y;
            if (bx * bx + by * by < rCurve * rCurve) {
              const spd = Math.hypot(b.vx, b.vy);
              if (spd > 0.1) {
                const ang = Math.atan2(b.vy, b.vx) + 2.4 * dt;
                b.vx = Math.cos(ang) * spd;
                b.vy = Math.sin(ang) * spd;
                if (b.a != null) b.a = ang;
              }
            }
          }
        }

        devil.nearT = (devil.nearT || 0) - dt;
        if (d2 < 25 && devil.nearT <= 0) {
          devil.nearT = 2.2 + (devil.ph % 1);
          world.emit("devilNear", { x: devil.x, y: devil.y });
        }
      }
      player.devilT = Math.max(0, (player.devilT || 0) - dt);
      if (inActiveDevil && player.devilT <= 0) {
        player.devilT = 0.5;
        world.hurtPlayer(
          3 * world.dmgMul * Math.max(0, 1 - (world.stats.hazardResist || 0)),
          null,
          null,
          "devil",
          true,
        );
      }
      player.inDevil = player.alive && inActiveDevil;
    } else player.inDevil = false;

    // Star Hall portals transport the Keeper, most enemies, and projectiles.
    if (arena.portals.length) {
      if (player.portalT > 0) player.portalT -= dt;
      for (const portal of arena.portals) {
        for (const [fromX, fromY, toX, toY] of [
          [portal.ax, portal.ay, portal.bx, portal.by],
          [portal.bx, portal.by, portal.ax, portal.ay],
        ]) {
          if (player.alive && player.portalT <= 0 && Math.hypot(player.x - fromX, player.y - fromY) < 0.8) {
            const speed = Math.hypot(player.vx, player.vy),
              dirX = speed > 0.5 ? player.vx / speed : 0,
              dirY = speed > 0.5 ? player.vy / speed : 1;
            world.emit("warp", { x: player.x, y: player.y, tx: toX, ty: toY, who: "player" });
            player.x = toX + dirX * 1.2;
            player.y = toY + dirY * 1.2;
            world.arena.resolve(player, player.r);
            player.portalT = 0.9;
          }
          // Non-boss enemies warp through portals (2.5s per-enemy CD with 0.4s arrival shimmer)
          if (world.state === "fight") {
            world.hash.query(fromX, fromY, 1.0, (enemy) => {
              if (
                enemy.dead ||
                enemy.boss ||
                enemy.ghost ||
                enemy.spawnT > 0 ||
                (enemy.portalCd || 0) > world.time ||
                Math.hypot(enemy.x - fromX, enemy.y - fromY) > 0.78 + enemy.r * 0.35
              )
                return;
              const spd = Math.hypot(enemy.vx, enemy.vy) || 1,
                dirX = enemy.vx / spd,
                dirY = enemy.vy / spd;
              enemy.x = toX + dirX * (enemy.r + 0.65);
              enemy.y = toY + dirY * (enemy.r + 0.65);
              world.arena.resolve(enemy, enemy.r);
              enemy.portalCd = world.time + 2.5;
              enemy.warpShimmerT = 0.4;
              world.emit("warp", { x: fromX, y: fromY, tx: enemy.x, ty: enemy.y, who: "enemy" });
            });
          }
          for (const list of [world.pb, world.eb]) {
            for (const bullet of list) {
              if (
                !(bullet.life <= 0 || (bullet.warpT || 0) > world.time) &&
                Math.abs(bullet.x - fromX) < 0.75 &&
                Math.abs(bullet.y - fromY) < 0.75
              ) {
                const speed = Math.hypot(bullet.vx, bullet.vy) || 1;
                bullet.x = toX + (bullet.vx / speed) * 0.9;
                bullet.y = toY + (bullet.vy / speed) * 0.9;
                bullet.warpT = world.time + 0.35;
                if (list === world.pb && !bullet.portalBoost) {
                  bullet.portalBoost = 1.2;
                  bullet.dmg *= bullet.portalBoost;
                }
                if (bullet.boom && !bullet.back) {
                  bullet.back = true;
                  bullet.hits.length = 0;
                }
                world.warpFx = (world.warpFx || 0) + 1;
                if (world.warpFx % 2 === 1) {
                  world.emit("warp", { x: fromX, y: fromY, tx: toX, ty: toY, who: "shot" });
                }
              }
            }
          }
        }
      }
    }
  } finally {
    if (mine) {
      for (const pool of mine) pool.life -= dt;
      let w = 0;
      for (let i = 0; i < mine.length; i++) if (mine[i].life > 0) mine[w++] = mine[i];
      mine.length = w;
      live = mine;
      world.arena.acid.push(...live);
    }
  }
  if (live && live.length) {
    for (const enemy of world.enemies) {
      if (!enemy.boss && inOwnAcid(live, enemy)) {
        enemy.corrodeT = Math.max(enemy.corrodeT || 0, 0.25);
        enemy.corrode = true;
      }
    }
  }
}

// Player projectiles can detonate enemy bombs before the fuse expires.
function shootEnemyBomb(world, bullet, prevX, prevY) {
  const segDx = bullet.x - prevX,
    segDy = bullet.y - prevY,
    segLen2 = segDx * segDx + segDy * segDy;
  for (const hazard of world.hazards) {
    if (!hazard.shootable || hazard.t >= hazard.delay) continue;
    const along = segLen2 > 1e-8 ? clamp(((hazard.x - prevX) * segDx + (hazard.y - prevY) * segDy) / segLen2, 0, 1) : 0;
    const cx = prevX + segDx * along - hazard.x,
      cy = prevY + segDy * along - hazard.y,
      hitR = (hazard.hitR || 0.7) + bullet.r;
    if (cx * cx + cy * cy <= hitR * hitR) {
      hazard.t = hazard.delay;
      hazard.shotByPlayer = true;
      return true;
    }
  }
  return false;
}

function updateHazards(world, dt) {
  const player = world.player;
  for (const hazard of world.hazards) {
    hazard.t += dt;
    // Star Spider's 3.0s Star-Silk Tether between (ax, ay) and (bx, by)
    if (hazard.kind === "tether" && !hazard.done) {
      if (
        player.alive &&
        world.state === "fight" &&
        pointToSegDistSq(player.x, player.y, hazard.ax, hazard.ay, hazard.bx, hazard.by) < (0.55 + player.r) ** 2
      ) {
        if (player.dashT > 0) {
          // Dashing through snaps the tether with a bonus spark and Fire Burst charge
          hazard.done = true;
          hazard.t = hazard.delay;
          world.addNova(8, true);
          world.emit("spark", { x: player.x, y: player.y, w: "sparkWand" });
          continue;
        } else {
          if (1.1 >= player.slowT) player.slowKind = "shock";
          player.slowT = Math.max(player.slowT, 1.1);
        }
      }
      if (hazard.t >= hazard.delay) {
        hazard.done = true;
      }
      continue;
    }

    if (!hazard.done && hazard.t >= hazard.delay) {
      hazard.done = true;
      if (hazard.acidAfter && world.arena.acid.filter((p) => p.life != null).length < 16)
        world.arena.acid.push({ x: hazard.x, y: hazard.y, ...hazard.acidAfter });
      if (hazard.kind === "dashPractice") {
        world.emit("dashPractice", { x: hazard.x, y: hazard.y, r: hazard.r });
        continue;
      }
      if (hazard.shotByPlayer) {
        // Player-detonated Mine Cart Ember-Pot or Ember King Crucible Bomb: blasts enemies (and Boss!) with 0 friendly fire
        const blastDmg = hazard.crucibleBomb ? 140 * (world.stats.dmgMul || 1) : 65 * (world.stats.dmgMul || 1);
        world.explode(hazard.x, hazard.y, hazard.r * 1.35, blastDmg, {
          enemies: true,
          knock: 5.5,
          kind: "fire",
          burn: 16 * (world.stats.dmgMul || 1),
          src: "weapon",
        });
        if (hazard.crucibleBomb && world.boss && !world.boss.dead) {
          const dBoss = Math.hypot(world.boss.x - hazard.x, world.boss.y - hazard.y);
          if (dBoss <= hazard.r * 1.5 + world.boss.r) {
            world.boss.stunT = Math.max(world.boss.stunT || 0, 0.85);
            world.triggerHitstop?.(0.025);
          }
        }
        continue;
      }
      if (hazard.kind === "pollen") world.pollenBurst(hazard);
      if (hazard.slag && world.burnPools.length < 14) {
        world.burnPools.push({
          x: hazard.x,
          y: hazard.y,
          r: 1.5,
          life: 3.5,
          dps: 14,
          hostile: true,
          playerDps: 14,
          src: hazard.src,
        });
      }
      // Ember Hill Flareheart variant ('fire'): ignites nearby foes AND spawns a 2.5s molten pool
      if (hazard.kind === "fire") {
        world.hash.query(hazard.x, hazard.y, hazard.r, (enemy) => {
          if (enemy.dead || enemy.boss || Math.hypot(enemy.x - hazard.x, enemy.y - hazard.y) > hazard.r + enemy.r * 0.5)
            return;
          const prev = enemy.burnT > 0 ? enemy.burnDps : 0;
          enemy.burnT = Math.max(enemy.burnT, 2.8);
          enemy.burnDps = Math.max(prev, Math.max(12, enemy.maxHp * 0.1));
          enemy.burnSrc = "lava";
        });
        if (world.burnPools && world.burnPools.length < 12) {
          world.burnPools.push({
            x: hazard.x,
            y: hazard.y,
            r: hazard.r * 0.9,
            life: 2.5,
            dps: 16 * (world.stats.dmgMul || 1),
            hostile: true,
            playerDps: 12,
            src: hazard.src || "lava",
          });
        }
      }
      world.explode(hazard.x, hazard.y, hazard.r, 0, {
        player: hazard.dmg > 0,
        dmgPlayer: hazard.dmg,
        kind: hazard.kind,
        src: hazard.src,
        chill: hazard.chill || hazard.kind === "frost" || hazard.kind === "glacier",
      });
    }
  }
  let w = 0;
  for (let i = 0; i < world.hazards.length; i++) {
    if (world.hazards[i].t < world.hazards[i].delay + 0.4) world.hazards[w++] = world.hazards[i];
  }
  world.hazards.length = w;
}

export { updateFeatures, updateHazards, shootEnemyBomb };
