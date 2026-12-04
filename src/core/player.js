// Player movement, aiming, weapons and powers.
import { dampFactor, turnToward, angleDiff, TAU } from "./util.js";
import { DASH_TIME, walkStep } from "./walk.js";
import { aimFromMuzzle, muzzlePoint } from "../data/weapons.js";
import { MAX_PLAYER_BULLETS } from "./world-rules.js";
import { bossCardNova, novaBlast } from "./boss-cards.js";
// share of the dash burst kept when a dash ends on an ice sheet (Snow Ridge)
const ICE_DASH_EXIT = 0.6;

const RL_HAZARD_SRC = new Set(["lava", "pollen", "acid", "trap", "devil"]);

function rlChipDamage(player, dmg) {
  const sum = (player.chipAcc || 0) + Math.max(0, dmg),
    whole = Math.floor(sum + 1e-9);
  player.chipAcc = Math.max(0, sum - whole);
  return whole;
}

const RL_THAW_PERIOD = 20;

const RL_THAW_K = 0.4;

const RL_RUSHERS = new Set([
  "firePot",
  "wildBoar",
  "blinkBlade",
  "bogHopper",
  "bombMaker",
  "frostSkater",
  "sandScarab",
]);

const SING_DAMAGE = 90;

const SING_PULL_TIME = 1.5;

const SING_PULL_RADIUS = 1.7;

const SING_PULL = 50;

export function idle(world, dt) {
  if (world.chronoT > 0) world.chronoT = Math.max(0, world.chronoT - dt);
  let player = world.player;
  if (player.slipT > 0) player.slipT = Math.max(0, player.slipT - dt);
  if (player.tributeT > 0) player.tributeT = Math.max(0, player.tributeT - dt);
  if (player.chronoCd > 0) player.chronoCd = Math.max(0, player.chronoCd - dt);
  if (player.reactiveGrazeCd > 0) player.reactiveGrazeCd = Math.max(0, player.reactiveGrazeCd - dt);
  if (player.grazeT > 0) player.grazeT = Math.max(0, player.grazeT - dt);
  if (player.echoQueue) player.echoQueue.length = 0;
  world.updatePickups(dt);
  for (let bullet of world.eb) bullet.life = 0;
  world.sweep();
}

export function updatePlayer(world, dt, input) {
  let player = world.player,
    stats = world.stats;
  input = input || {};
  player.iT = Math.max(0, player.iT - dt);
  const maxDash = stats.dashCharges || 1;
  if (player.dashN == null) player.dashN = maxDash;
  if (player.dashN < maxDash) {
    player.dashCdT -= dt;
    if (player.dashCdT <= 0) {
      player.dashN++;
      player.dashCdT = player.dashN < maxDash ? stats.dashCd : 0;
    }
  } else if (player.dashCdT > 0) {
    player.dashCdT = Math.max(0, player.dashCdT - dt);
  }
  // Gadget recharge, one charge at a time
  if (player.gadgetN < stats.gadgetMax && world.state === "fight") {
    player.gadgetT -= dt;
    if (player.gadgetT <= 0) {
      player.gadgetN++;
      player.gadgetT = player.gadgetN < stats.gadgetMax ? stats.gadgetCd : 0;
      world.emit("gadgetReady", { n: player.gadgetN });
    }
  }
  player.hurtT = Math.max(0, player.hurtT - dt);
  if (player.corrodeT > 0) player.corrodeT = Math.max(0, player.corrodeT - dt);
  if (player.dazeT > 0) player.dazeT = Math.max(0, player.dazeT - dt);
  if (player.singeT > 0) {
    player.singeT = Math.max(0, player.singeT - dt);
    player._singeTick = (player._singeTick || 0) + dt;
    if (player._singeTick >= 0.5) {
      player._singeTick -= 0.5;
      const src = player.singeSrc || "lava";
      const singeDmg = 3 * world.dmgMul * Math.max(0, 1 - (stats.hazardResist || 0));
      world.hurtPlayer(singeDmg, player.x, player.y, src, true);
      if (!player.alive) return;
    }
  } else {
    player._singeTick = 0;
  }
  if (player.rushT > 0) {
    player.rushT -= dt;
    if (player.rushT <= 0) {
      player.rushN = 0;
    }
  }
  if (stats.shieldCd > 0 && !player.shield) {
    player.shieldT += dt;
    if (player.shieldT >= stats.shieldCd) {
      player.shield = true;
      player.shieldT = 0;
      world.emit("shieldUp");
    }
  }
  if (stats.regen > 0 && player.hp < stats.maxHp) {
    player.hp = Math.min(stats.maxHp, player.hp + stats.regen * dt);
  }
  let mx = +input.mx || 0,
    my = +input.my || 0,
    len = Math.hypot(mx, my);
  if (len > 0.08) {
    mx /= len;
    my /= len;
    player.moving = true;
  } else {
    mx = 0;
    my = 0;
    player.moving = false;
  }
  if (input.dash && player.dashN > 0 && player.dashT <= 0) {
    let dx = mx,
      dy = my;
    if (!player.moving) {
      const point = input.dashPoint;
      dx = point ? point.x - player.x : 0;
      dy = point ? point.y - player.y : 0;
      if (Math.hypot(dx, dy) < 0.3) {
        if (input.aim && Math.hypot(+input.ax || 0, +input.ay || 0) > 0.2) {
          dx = +input.ax || 0;
          dy = +input.ay || 0;
        } else if (input.hasLook && Math.hypot(+input.lookX || 0, +input.lookY || 0) > 0.2) {
          dx = +input.lookX || 0;
          dy = +input.lookY || 0;
        } else {
          dx = Math.cos(player.face);
          dy = Math.sin(player.face);
        }
      }
    }
    let norm = Math.hypot(dx, dy) || 1;
    player.dashX = dx / norm;
    player.dashY = dy / norm;
    player.dashT = DASH_TIME;
    player.dashN--;
    if (player.dashCdT <= 0) player.dashCdT = stats.dashCd;
    player.dashAt = world.time;
    player.grazedDash = false;
    player.dashId++;
    world.runStats.dashes++;
    player.iT = Math.max(player.iT, 0.24);
    // Chrono Dash: 1.1s slow to 55% with 4.0s internal cooldown
    if (stats.timeDash && (player.chronoCd || 0) <= 0) {
      world.chronoT = 1.1;
      player.chronoCd = 4.0;
    }
    world.emit("dash", { x: player.x, y: player.y, a: Math.atan2(player.dashY, player.dashX) });
  }
  let dashEnded = false;
  if (player.dashT > 0) {
    player.air = true;
    player.dashT = Math.max(0, player.dashT - dt);
    player.vx = player.dashX * 28;
    player.vy = player.dashY * 28;
    dashEnded = player.dashT <= 0;
    if (stats.shockDash) {
      world.dashHits();
    }
    // Mirror Shield ('reactive') dash graze-parry: dashing within 1.4m of an enemy bullet emits a chime wave (2.5s CD)
    if (stats.shieldPulse && (player.reactiveGrazeCd || 0) <= 0 && world.eb.length) {
      for (const b of world.eb) {
        if (b.life > 0 && (b.x - player.x) ** 2 + (b.y - player.y) ** 2 < 1.96) {
          player.reactiveGrazeCd = 2.5;
          world.triggerReactivePulse();
          break;
        }
      }
    }
    if (stats.trail) {
      player.trailT -= dt;
      if (player.trailT <= 0) {
        player.trailT = 0.025;
        if (world.trails.length < 80) {
          world.trails.push({ x: player.x, y: player.y, life: 1.8 });
        }
      }
    }
  } else {
    const onIce = world.arena.onIce(player.x, player.y);
    if (player.slowT > 0) {
      player.slowT -= dt;
    }
    const biome = world.arena.biome;
    let baseGrip = onIce ? 2.4 : biome.grip || 16;
    if (!onIce && biome.id === "snowRidge") {
      baseGrip *= 1 + RL_THAW_K * (0.5 - 0.5 * Math.cos((world.time / RL_THAW_PERIOD) * Math.PI * 2));
    }
    const mudMul = biome.mud || 1;
    const speed = stats.speed * (onIce ? 1.14 : 1) * mudMul * (player.slowT > 0 ? 0.65 : 1);
    // A ground's own walking footing (Sun Dunes sand slides and ploughs into turns, Ember Hill basalt plants hard).
    // Above walking speed (the end of a dash, a knockback) the plain grip still sheds the burst, so dashes keep
    // their length.
    const v = Math.hypot(player.vx, player.vy);
    if (!onIce && biome.footing && v <= speed * 1.05) {
      const foot = biome.footing;
      if (!player.moving) baseGrip = foot.stop;
      else baseGrip = foot.go * (foot.turn && player.vx * mx + player.vy * my < 0.7 * v ? foot.turn : 1);
    }
    const grip = dampFactor(baseGrip, dt);
    player.vx += (mx * speed - player.vx) * grip;
    player.vy += (my * speed - player.vy) * grip;
  }
  const x0 = player.x,
    y0 = player.y;
  player.x += player.vx * dt;
  player.y += player.vy * dt;
  world.arena.resolve(player, player.r);
  player.onIce = world.arena.onIce(player.x, player.y);
  // a dash that ends on ice carries 60% of its burst into the slide: still long, but not the 9-12 m it was
  if (dashEnded && player.onIce) {
    player.vx *= ICE_DASH_EXIT;
    player.vy *= ICE_DASH_EXIT;
  }
  // The walker: footsteps and the landing after a dash
  walkStep(world, x0, y0, dt);
  if (player.moving && player.dashT <= 0) {
    player.face = turnToward(player.face, Math.atan2(my, mx), 14 * dt);
  }
  let manual = !!input.aim && Math.hypot(+input.ax || 0, +input.ay || 0) > 0.2,
    aim = null;
  if (manual) {
    const cursor = Number.isFinite(input.aimX) && Number.isFinite(input.aimY);
    const dx = cursor ? input.aimX - player.x : input.ax;
    const dy = cursor ? input.aimY - player.y : input.ay;
    const direction = Math.atan2(dy, dx);
    const assisted = input.assist !== false ? world.assistAim(direction) : null;
    aim = assisted ?? (cursor ? aimFromMuzzle(stats.weapon, dx, dy) : direction);
    player.target = null;
  } else {
    let target = world.pickTarget();
    player.target = target;
    if (target) aim = aimFromMuzzle(stats.weapon, target.x - player.x, target.y - player.y);
  }
  let firing =
    (manual && !input.aimOnly) ||
    (!!input.fire && aim != null) ||
    (!!input.auto && aim != null && player.target != null);
  if (aim != null) {
    player.aim = firing || manual ? aim : turnToward(player.aim, aim, 30 * dt);
  } else if (input.hasLook) {
    player.aim = turnToward(player.aim, Math.atan2(input.lookY, input.lookX), 22 * dt);
  } else if (player.moving) {
    player.aim = turnToward(player.aim, player.face, 10 * dt);
  }
  player.firing = firing;
  player.manual = manual;
  let rate = stats.weapon.rate * stats.rateMul * (1 + (stats.killStreak ? 0.05 * player.rushN : 0));
  player.fireT -= dt;
  if (firing && aim != null) {
    let shots = 0;
    for (; player.fireT <= 0 && shots < 3;) {
      world.fire(player.aim);
      player.fireT += 1 / rate;
      shots++;
    }
    if (player.fireT < 0) {
      player.fireT = 0;
    }
  } else {
    if (player.fireT < 0) {
      player.fireT = 0;
    }
  }
  if (input.fireBurst) {
    world.fireBurst();
  }
  if (input.gravityBell) {
    world.useGadget(input);
  }
}

// Shots stop at walls (only the Lance slug flies through), so nothing behind a wall is a target
export function shotsCrossWalls(world) {
  return !!(world.stats.starLance && world.stats.weapon.starSpear);
}

export function canSee(world, enemy) {
  return world.shotsCrossWalls() || world.arena.los(world.player.x, world.player.y, enemy.x, enemy.y, 0.15);
}

export function targetAim(world, enemy) {
  const { player, arena } = world;
  const weapon = world.stats.weapon;
  const aim = aimFromMuzzle(weapon, enemy.x - player.x, enemy.y - player.y);
  const muzzle = muzzlePoint(weapon, player.x, player.y, aim);
  if (
    arena.outside(muzzle.x, muzzle.y) ||
    (!world.shotsCrossWalls() &&
      (!arena.los(player.x, player.y, muzzle.x, muzzle.y) || !arena.los(muzzle.x, muzzle.y, enemy.x, enemy.y, 0.15)))
  ) {
    return null;
  }
  return aim;
}

export function assistAim(world, angle) {
  let player = world.player,
    bestAim = null,
    bestErr = Infinity,
    bestDist = Infinity,
    range = world.stats.range + 2;
  for (let enemy of world.enemies) {
    if (enemy.dead || enemy.spawnT > 0.2 || enemy.ghost) continue;
    let dx = enemy.x - player.x,
      dy = enemy.y - player.y,
      dist = Math.hypot(dx, dy);
    if (dist > range) continue;
    let err = Math.abs(angleDiff(angle, Math.atan2(dy, dx))),
      cone = Math.min(0.35, 0.12 + Math.atan2(enemy.r, dist));
    if (err < Math.min(cone, 0.22 + (0.05 * dist) / range) && (err < bestErr || (err === bestErr && dist < bestDist))) {
      const aim = world.targetAim(enemy);
      if (aim != null) {
        bestAim = aim;
        bestErr = err;
        bestDist = dist;
      }
    }
  }
  // A live bomb the player can shoot (Mine Cart pots, Ember King crucibles) closer to the aim line than the
  // assisted enemy is the intended target: keep the manual aim so the shot can set it off.
  if (bestAim != null) {
    for (const hazard of world.hazards) {
      if (!hazard.shootable || hazard.t >= hazard.delay) continue;
      const dx = hazard.x - player.x,
        dy = hazard.y - player.y,
        dist = Math.hypot(dx, dy);
      if (dist > range || dist < 0.01) continue;
      const err = Math.abs(angleDiff(angle, Math.atan2(dy, dx)));
      if (err < bestErr && err < Math.atan2(hazard.hitR || 0.7, dist) + 0.06) return null;
    }
  }
  return bestAim;
}

// Smarter auto-aim. Enemies behind a wall are skipped (the shots would only hit the
// wall); close enemies come first, rushers that explode or ram you even more so; enemies that
// are immune right now (shield phase) only when nothing else is in reach; the current target is
// kept while it is still a good one, so the aim does not flicker between two similar enemies.
export function pickTarget(world) {
  let player = world.player,
    range = world.stats.range + 2.5,
    best = null,
    bestScore = 1 / 0;
  for (let enemy of world.enemies) {
    if (enemy.dead || enemy.spawnT > 0.2 || enemy.ghost) continue;
    if (enemy.shielded && best && !best.shielded) continue;
    let dist = Math.hypot(enemy.x - player.x, enemy.y - player.y) - enemy.r;
    if (dist > range) continue;
    let score = dist;
    if (dist < 4) score *= 0.6;
    else if (dist < 7 && RL_RUSHERS.has(enemy.type)) score *= 0.75;
    if (enemy === player.target) score *= 0.8;
    if ((score < bestScore || (best?.shielded && !enemy.shielded)) && world.targetAim(enemy) != null) {
      bestScore = score;
      best = enemy;
    }
  }
  return best;
}

export function shotOrigin(world, angle) {
  const { player, arena } = world;
  const mouth = muzzlePoint(world.stats.weapon, player.x, player.y, angle);
  if (world.shotsCrossWalls() && !arena.outside(mouth.x, mouth.y)) return mouth;
  const dx = mouth.x - player.x,
    dy = mouth.y - player.y,
    distance = Math.hypot(dx, dy),
    clear = arena.rayLen(player.x, player.y, Math.atan2(dy, dx), distance);
  if (clear >= distance) return mouth;
  return {
    x: player.x + (dx * clear) / distance,
    y: player.y + (dy * clear) / distance,
    height: mouth.height,
    blocked: true,
  };
}

export function fire(world, angle, echo = null) {
  const stats = world.stats,
    player = world.player,
    weapon = stats.weapon;
  const slipBoost = stats.slip > 0 && player.slipT > 0,
    slipMul = slipBoost ? 1 + (stats.slip > 1 ? 0.5 : 0.3) : 1,
    shotDmgMul = stats.dmgMul * slipMul;
  const { x, y } = player;
  let blockedBurst = false;
  const count = weapon.count + (weapon.cone ? stats.extra * 2 : stats.extra),
    mouth = world.shotOrigin(angle);
  if (!echo) player.shotN = (player.shotN || 0) + 1;
  const fourthShot = !echo && player.shotN % 4 === 0,
    heavy = !!(stats.overdrive && fourthShot),
    lantern = weapon.id === "lanternGun" && fourthShot,
    twinDisc = !!(stats.twinRings && weapon.id === "ringBlade"),
    launch = {
      w: weapon.id,
      x: mouth.x,
      y: mouth.y,
      height: mouth.height,
      blocked: mouth.blocked,
      a: angle,
      heavy,
      lanternBeat: lantern && !heavy,
    },
    shoot = (dir, mul) => {
      if (world.pb.length >= MAX_PLAYER_BULLETS) return;
      const spread = (world.rng.next() - 0.5) * 2 * weapon.spread,
        heading = dir + spread,
        speed = weapon.speed * stats.velMul * (weapon.cone ? 0.85 + world.rng.next() * 0.3 : 1),
        effMul = mul * (echo?.mul ?? 1),
        bullet = {
          id: world.nextId++,
          x: mul === 1 ? mouth.x : x + Math.cos(dir) * 0.75,
          y: mul === 1 ? mouth.y : y + Math.sin(dir) * 0.75,
          vx: Math.cos(heading) * speed,
          vy: Math.sin(heading) * speed,
          a: heading,
          r: weapon.r * stats.sizeMul * (twinDisc ? 1.4 : 1),
          dmg: weapon.dmg * shotDmgMul * effMul * (twinDisc ? 1.35 : 1) * (lantern ? 1.3 : 1),
          baseDmg: weapon.dmg * effMul,
          life: weapon.life * (weapon.cone ? 0.85 + world.rng.next() * 0.3 : 1),
          pierce: stats.starLance && weapon.starSpear ? 999 : stats.pierce,
          bounce: weapon.boomerang ? 0 : stats.bounce,
          hits: [],
          w: weapon.id,
          age: 0,
          homing: stats.homing,
          dashBoost: slipBoost,
          pierceCount: 0,
        };
      if (echo) bullet.isEcho = true;
      if (mul === 1) bullet.launch = launch;
      if (effMul !== 1) bullet.mul = effMul;
      if (weapon.explode) bullet.dm = shotDmgMul;
      if (heavy && mul >= 1) {
        bullet.dmg *= 2.4;
        bullet.r *= 1.65;
        bullet.pierce += 2;
        bullet.vx *= 1.2;
        bullet.vy *= 1.2;
        bullet.heavy = true;
        bullet.solarSplash = 1.8;
      }
      if (weapon.boomerang) {
        bullet.boom = true;
        bullet.turn = weapon.life * 0.5;
        bullet.life = 4;
        bullet.sp = speed;
        bullet.spin = 0;
      }
      if (weapon.drag) {
        bullet.drag = weapon.drag;
        bullet.grow = weapon.grow;
      }
      if (mul === 1 && mouth.blocked) {
        if (!blockedBurst && (weapon.explode || stats.payloadR)) {
          blockedBurst = true;
          world.bulletBurst(bullet, null);
        }
        return;
      }
      if (
        mul !== 1 &&
        (world.arena.outside(bullet.x, bullet.y) ||
          (!world.shotsCrossWalls() && world.arena.rayLen(x, y, dir, 0.75) < 0.75))
      )
        return;
      world.pb.push(bullet);
    };
  if (mouth.blocked) world.emit("spark", { x: mouth.x, y: mouth.y, w: weapon.id });
  if (weapon.cone) {
    let arc = weapon.cone + stats.extra * 0.08;
    for (let i = 0; i < count; i++) shoot(angle - arc / 2 + (arc * (i + 0.5)) / count, 1);
  } else {
    for (let i = 0; i < count; i++) shoot(angle + (i - (count - 1) / 2) * weapon.fan, 1);
  }
  // Back Shot adds a rear spread, plus a shot to each side at level two.
  if (stats.rear >= 1) {
    const rearN = Math.max(1, Math.ceil(count * 0.5));
    for (let i = 0; i < rearN; i++) {
      const off = rearN > 1 ? (i - (rearN - 1) / 2) * Math.max(0.12, weapon.fan || 0.14) : 0;
      shoot(angle + Math.PI + off, 0.75);
    }
  }
  if (stats.rear >= 2) {
    const sideN = Math.max(1, Math.floor(1 + stats.extra * 0.5));
    for (let i = 0; i < sideN; i++) {
      const off = sideN > 1 ? (i - (sideN - 1) / 2) * Math.max(0.12, weapon.fan || 0.14) : 0;
      shoot(angle + Math.PI / 2 + off, 0.75);
      shoot(angle - Math.PI / 2 + off, 0.75);
    }
  }
  if (echo) launch.echoOf = echo.launch;
  world.emit("shot", launch);
  // Deterministic Echo Shot ('echo'): Lv 1 every 4th shot (0.80x), Lv 2 every 3rd shot (0.95x) after 0.10s
  if (!echo && stats.echo > 0 && world.state === "fight" && player.alive) {
    const every = stats.echo > 1 ? 3 : 4;
    if (player.shotN % every === 0) {
      if (!player.echoQueue) player.echoQueue = [];
      player.echoQueue.push({
        t: 0.1,
        angle: angle + world.rng.range(-0.025, 0.025),
        mul: stats.echo > 1 ? 0.95 : 0.8,
        launch,
      });
    }
  }
}

export function dashHits(world) {
  let player = world.player;
  world.hash.query(player.x, player.y, 1.1, (enemy) => {
    if (!(
      enemy.dead ||
      enemy.dashHit === player.dashId ||
      Math.hypot(enemy.x - player.x, enemy.y - player.y) > enemy.r + 1.1
    )) {
      enemy.dashHit = player.dashId;
      world.hurtEnemy(enemy, world.stats.shockDash * world.stats.dmgMul, player.dashX, player.dashY, 6, false, "dash");
      world.emit("zap", { x: enemy.x, y: enemy.y });
    }
  });
}

export function singularityTarget(world, input) {
  const player = world.player;
  let angle = player.aim,
    dist = 9;
  const hasCursor = input.aim && Number.isFinite(input.aimX) && Number.isFinite(input.aimY);
  if (hasCursor) {
    const dx = input.aimX - player.x,
      dy = input.aimY - player.y,
      rawDist = Math.hypot(dx, dy);
    if (rawDist > 0.25) {
      angle = Math.atan2(dy, dx);
      dist = Math.min(13, Math.max(1.5, rawDist));
    }
  } else if (input.aim && (input.ax || input.ay)) {
    angle = Math.atan2(input.ay, input.ax);
    dist = 11;
    let bestDist = null,
      bestScore = -1e9;
    for (const enemy of world.enemies) {
      if (enemy.dead || enemy.ghost) continue;
      const dx = enemy.x - player.x,
        dy = enemy.y - player.y,
        ed = Math.hypot(dx, dy);
      if (ed < 1.2 || ed > 14) continue;
      const err = Math.abs(angleDiff(angle, Math.atan2(dy, dx)));
      if (err > 0.32 || !world.canSee(enemy)) continue;
      const score = (0.32 - err) * 20 - ed * 0.25 + (enemy.boss ? 5 : enemy.elite ? 2 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestDist = ed;
      }
    }
    if (bestDist != null) dist = bestDist;
  } else {
    const near = [];
    for (const enemy of world.enemies) {
      if (enemy.dead || enemy.ghost || near.length >= 60) continue;
      if (Math.hypot(enemy.x - player.x, enemy.y - player.y) < 16 && world.canSee(enemy)) near.push(enemy);
    }
    let best = null,
      bestScore = -1e9;
    for (const enemy of near) {
      let crowd = 0;
      for (const other of near) if (Math.hypot(other.x - enemy.x, other.y - enemy.y) < 4.5) crowd++;
      const score = crowd * 10 - Math.hypot(enemy.x - player.x, enemy.y - player.y) * 0.2 + (enemy.elite ? 4 : 0);
      if (score > bestScore) {
        bestScore = score;
        best = enemy;
      }
    }
    if (best) {
      angle = Math.atan2(best.y - player.y, best.x - player.x);
      dist = Math.hypot(best.x - player.x, best.y - player.y);
    }
  }
  const reach = world.arena.rayLen(player.x, player.y, angle, dist);
  if (reach < dist) dist = Math.max(0, reach - 0.4);
  return { x: player.x + Math.cos(angle) * dist, y: player.y + Math.sin(angle) * dist, dist };
}

export function useGadget(world, input) {
  const player = world.player,
    stats = world.stats;
  if (!player.alive || world.state !== "fight") return false;
  if (player.gadgetN <= 0) {
    world.emit("gadgetDeny");
    return false;
  }
  const target = world.singularityTarget(input),
    dur = 0.16 + target.dist * 0.022,
    forwardX = Math.cos(player.aim),
    forwardY = Math.sin(player.aim),
    fx = player.x + forwardX * 0.35 + forwardY * 0.46,
    fy = player.y + forwardY * 0.35 - forwardX * 0.46;
  player.gadgetN--;
  if (player.gadgetT <= 0) player.gadgetT = stats.gadgetCd;
  world.singularities.push({ fx, fy, tx: target.x, ty: target.y, t: 0, dur, pullT: -1, launchHeight: 1.05 });
  world.emit("gravityBell", { x: fx, y: fy, tx: target.x, ty: target.y, dur, handCast: true });
  return true;
}

export function updateSingularities(world, dt) {
  if (!world.singularities.length) return;
  const stats = world.stats,
    radius = stats.gadgetR,
    pullR = radius * SING_PULL_RADIUS;
  for (const sing of world.singularities) {
    sing.t += dt;
    if (sing.t < sing.dur) continue;
    if (sing.pullT < 0) {
      sing.pullT = 0;
      sing.r = pullR;
      world.emit("singOpen", { x: sing.tx, y: sing.ty, r: pullR, dur: SING_PULL_TIME });
    }
    sing.pullT += dt;
    if (sing.pullT < SING_PULL_TIME) {
      const ramp = Math.min(1, sing.pullT / 0.5);
      world.hash.query(sing.tx, sing.ty, pullR, (enemy) => {
        if (enemy.dead || enemy.ghost) return;
        const dx = sing.tx - enemy.x,
          dy = sing.ty - enemy.y,
          d = Math.hypot(dx, dy);
        if (d > pullR + enemy.r) return;
        // Bell Boost ('gsyphon'): mark enemies inside the chime pull field
        if (stats.bellBoost) enemy.inChimeT = Math.max(enemy.inChimeT || 0, 0.25);
        // Fire Bell ('gfire'): marks pulled enemies (+25% dmg taken for 3.5s) and tugs bosses at 35% strength
        if (stats.gadgetFire) enemy.chimeVulnT = Math.max(enemy.chimeVulnT || 0, 3.5);
        if (enemy.boss && !stats.gadgetFire) return;
        if (d < 0.35) return;
        const bossMul = enemy.boss ? 0.35 : 1,
          mass = (1 / (0.6 + enemy.r * enemy.r * 1.6)) * (enemy.elite ? 0.6 : 1) * bossMul,
          falloff = Math.min(1, d / 1.2) * (1 - 0.35 * Math.min(1, d / pullR)),
          push = SING_PULL * ramp * falloff * mass * dt;
        enemy.kx += (dx / d) * push;
        enemy.ky += (dy / d) * push;
        if (!enemy.boss) enemy.slowT = Math.max(enemy.slowT, 0.1);
      });
      continue;
    }
    sing.done = true;
    const dmg = SING_DAMAGE * stats.dmgMul * stats.gadgetDmg;
    world.explode(sing.tx, sing.ty, radius, dmg, {
      enemies: true,
      knock: 2.5,
      kind: "gravityBell",
      burn: stats.gadgetFire ? dmg * 0.25 : 0,
    });
    if (stats.gadgetFire)
      world.burnPools.push({
        id: world.nextId++,
        x: sing.tx,
        y: sing.ty,
        r: radius * 0.8,
        life: 4.0,
        dps: dmg * 0.35,
        hostile: false,
      });
    // Event Horizon ('blackstar'): collapsing Chimes fire 8 primary weapon bolts outward
    if (stats.fireWell && world.pb.length < MAX_PLAYER_BULLETS - 8) {
      const weapon = stats.weapon,
        speed = weapon.speed * stats.velMul,
        twinDisc = stats.twinRings && weapon.boomerang;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const bolt = {
          id: world.nextId++,
          x: sing.tx,
          y: sing.ty,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          a,
          r: weapon.r * stats.sizeMul * (twinDisc ? 1.4 : 1),
          dmg: weapon.dmg * stats.dmgMul * (twinDisc ? 1.35 : 1),
          baseDmg: weapon.dmg,
          life: Math.min(1.1, weapon.life),
          pierce: stats.starLance && weapon.starSpear ? 999 : stats.pierce,
          bounce: weapon.boomerang ? 0 : stats.bounce,
          hits: [],
          w: weapon.id,
          age: 0,
          homing: stats.homing,
          pierceCount: 0,
        };
        if (weapon.boomerang) {
          bolt.boom = true;
          bolt.turn = weapon.life * 0.5;
          bolt.life = 4;
          bolt.sp = speed;
          bolt.spin = 0;
        }
        if (weapon.explode) bolt.dm = stats.dmgMul;
        if (weapon.drag) {
          bolt.drag = weapon.drag;
          bolt.grow = weapon.grow;
        }
        world.pb.push(bolt);
      }
    }
    world.hash.query(sing.tx, sing.ty, radius, (enemy) => {
      if (!enemy.dead && !enemy.boss && Math.hypot(enemy.x - sing.tx, enemy.y - sing.ty) < radius + enemy.r)
        enemy.slowT = Math.max(enemy.slowT, 1.2);
    });
    for (const bullet of world.eb) {
      if (bullet.life > 0 && Math.hypot(bullet.x - sing.tx, bullet.y - sing.ty) < radius * 1.15) {
        bullet.life = 0;
        world.emit("pop", { x: bullet.x, y: bullet.y, src: bullet.src, kind: bullet.kind, frost: bullet.frost });
      }
    }
  }
  world.singularities = world.singularities.filter((sing) => !sing.done);
}

export function fireBurst(world) {
  let player = world.player,
    stats = world.stats;
  if (player.fireBurst < 100 || !player.alive || world.state !== "fight") return;
  player.fireBurst = 0;
  player.iT = Math.max(player.iT, 0.5);
  world.triggerHitstop(0.065);
  // Event Horizon ('blackstar'): Fire Burst drops a free Gravity Bell at target/cursor
  if (stats.fireWell) {
    const target = world.singularityTarget({});
    world.singularities.push({ fx: player.x, fy: player.y, tx: target.x, ty: target.y, t: 0, dur: 0.14, pullT: -1 });
    world.emit("gravityBell", { x: player.x, y: player.y, tx: target.x, ty: target.y, dur: 0.14 });
  }
  // With Event Collapse the blast comes after the pull (boss-cards.js)
  const radius = stats.novaR;
  if (bossCardNova(world, radius)) return;
  novaBlast(world, radius);
}

// Raw charge (Overcharge per-kill bonus) is not scaled by the charge rate, so the card text holds
export function addNova(world, amount, raw = false) {
  let player = world.player,
    before = player.fireBurst;
  player.fireBurst = Math.min(100, player.fireBurst + amount * (raw ? 1 : world.stats.novaMul));
  if (before < 100 && player.fireBurst >= 100) {
    world.emit("novaReady");
  }
}

/* The last twelve hits of the run for the recap on the end screen; the ticks of a hazard (acid, lava) that
       follow each other within 1.5 s are one entry */
export function logHit(world, src, dmg, chip, lethal) {
  const key = src || "?",
    log = world.hitLog,
    last = log[log.length - 1];
  world.takenBy[key] = (world.takenBy[key] || 0) + dmg;
  if (!lethal && chip && last && last.chip && last.src === key && world.time - last.t < 1.5) {
    last.dmg += dmg;
    last.t = world.time;
    last.n++;
    return;
  }
  log.push({ t: world.time, wave: world.wave, src: key, dmg, chip: !!chip, n: 1 });
  if (log.length > 12) log.shift();
}

export function triggerReactivePulse(world) {
  const stats = world.stats,
    player = world.player;
  if (!stats.shieldPulse || world._rlReacting) return;
  const radius = stats.shieldPulse > 1 ? 4.2 : 3.5,
    dmg = (stats.shieldPulse > 1 ? 85 : 55) * stats.dmgMul;
  world._rlReacting = true;
  try {
    world.explode(player.x, player.y, radius, dmg, {
      enemies: true,
      knock: 10,
      kind: "shieldPulse",
    });
  } finally {
    world._rlReacting = false;
  }
  for (const bullet of world.eb) {
    const distSq = (bullet.x - player.x) ** 2 + (bullet.y - player.y) ** 2;
    if (bullet.life > 0 && distSq < (radius * 1.2) ** 2) {
      world.tryDashGraze(distSq, player.r * 0.8 + bullet.r);
      bullet.life = 0;
      world.emit("pop", { x: bullet.x, y: bullet.y, src: bullet.src, kind: bullet.kind, frost: bullet.frost });
    }
  }
}

export function tryDashGraze(world, distSq, hitR) {
  const player = world.player;
  if (
    world.state !== "fight" ||
    !player.alive ||
    player.dashT <= 0 ||
    player.grazedDash ||
    !(world.time - player.dashAt <= 0.12) ||
    distSq >= (hitR + 0.4) ** 2
  )
    return;
  player.grazedDash = true;
  player.grazeT = 1.5;
  player.dashCdT = Math.max(0, player.dashCdT - 0.35);
  world.addNova(8, true);
  world.triggerHitstop(0.018, true);
  world.emit("graze", { x: player.x, y: player.y, r: hitR });
}

export function hurtPlayer(world, dmg, srcX, srcY, src, chip = false, contact = false) {
  // God mode from the developer panel (?dev)
  if (world.devGod) return false;
  // 2.5.0 B: no damage while the Emergency Shield barrier is up
  if (world.barrierT > 0 && world.player.alive && world.state === "fight") return false;
  const stats = world.stats,
    player = world.player;
  // Light Armor ('armorCore') absorbs enemy hits (hazardResist handles hazard ticks separately).
  // Every chip tick (acid, devils, burn pools, singe) has already been scaled by hazardResist, even when an enemy
  // or boss is its source, so Armor must not reduce it a second time.
  const armor = Math.min(0.5, stats.armor || 0);
  if (armor > 0 && !chip && !RL_HAZARD_SRC.has(src)) dmg = dmg * (1 - armor);
  if (contact && stats.meleeResist > 0) dmg = dmg * (1 - stats.meleeResist);
  if (player.corrodeT > 0 && !chip) dmg = dmg * 1.15;
  let hpBefore = player.hp,
    hit,
    shieldBlocked = false;
  if (!player.alive || (!chip && player.iT > 0) || player.dashT > 0 || world.state !== "fight" || world.god)
    hit = false;
  else if (player.shield && !chip) {
    player.shield = false;
    player.shieldT = 0;
    player.iT = 0.6;
    shieldBlocked = true;
    world.triggerHitstop(0.024);
    world.emit("shieldBreak", { x: player.x, y: player.y });
    hit = false;
  } else if (chip && !(dmg = rlChipDamage(player, dmg))) {
    hit = false;
  } else {
    dmg = Math.round(dmg);
    player.hp -= dmg;
    const hullLost = Math.min(dmg, hpBefore);
    world.runStats.dmgTaken += hullLost;
    world.lastHit = src || null;
    world.logHit(src, hullLost, chip, player.hp <= 0);
    if (!chip) {
      world.triggerHitstop(0.05);
      player.iT = 0.65;
      player.hurtT = 0.3;
    }
    world.waveDmg += dmg;
    if (srcX != null && !chip) {
      let dx = player.x - srcX,
        dy = player.y - srcY,
        dist = Math.hypot(dx, dy) || 1;
      player.vx += (dx / dist) * 7;
      player.vy += (dy / dist) * 7;
    }
    world.emit("hurt", { dmg: dmg, x: player.x, y: player.y, sx: srcX, sy: srcY, chip: chip });
    if (player.hp <= 0) {
      if ((world.ws.revive || 0) > 0 && !world.revived) {
        world.revived = true;
        player.hp = Math.round(world.stats.maxHp * 0.5);
        player.iT = 2.2;
        player.fireBurst = 100;
        world.fireBurst();
        world.emit("revive", { x: player.x, y: player.y });
      } else {
        player.hp = 0;
        player.alive = false;
        player.moving = player.firing = player.air = false;
        world.state = "dead";
        world.stateT = 0;
        world.emit("die", { x: player.x, y: player.y });
      }
    }
    hit = true;
  }
  if (shieldBlocked && player.alive && stats.shieldPulse) {
    world.triggerReactivePulse();
  }
  if (hit && player.alive) {
    // Mirror Shield ('reactive'): emits chime pulse on real hit
    if (stats.shieldPulse && !chip) {
      world.triggerReactivePulse();
    }
  }
  // 2.5.0 B: Emergency Shield: once per wave below 30% hull, a short barrier and some repair
  if (
    hit &&
    stats.barrierT > 0 &&
    !world.barrierUsed &&
    player.alive &&
    world.state === "fight" &&
    player.hp > 0 &&
    player.hp < stats.maxHp * 0.3
  ) {
    world.barrierUsed = true;
    world.barrierT = stats.barrierT;
    player.hp = Math.min(stats.maxHp, player.hp + Math.round(stats.maxHp * stats.barrierHeal));
    world.barrierOwnShield = !player.shield;
    world.barrierShieldT = player.shieldT;
    player.shield = true;
    world.emit("barrier", { x: player.x, y: player.y, t: stats.barrierT });
    world.emit("heal", { x: player.x, y: player.y });
  }
  return hit;
}
