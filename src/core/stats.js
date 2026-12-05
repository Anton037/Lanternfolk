// Player stats from weapon, run upgrades and workshop modules (computeStats).

import { weaponDefs } from "../data/weapons.js";
import { applyKeepsakes } from "../data/keepsakes.js";

/* Minimum cooldown floors to prevent infinite invulnerability loops */
const DASH_CD_MIN = 0.8;
const SHIELD_CD_MIN = 3.5;

function computeStats(weaponId, run, workshop) {
  const weapon = weaponDefs[weaponId] || weaponDefs.lanternGun,
    level = (id) => run[id] || 0,
    moduleLevel = (id) => workshop[id] || 0,
    largeShots = level("largeShots") > 0,
    scaled = (id, base, step) => (level(id) ? base + step * (level(id) - 1) : 0),
    has = (id) => level(id) > 0,
    rawShieldCd = level("shield")
      ? [12, 8, 5][Math.min(level("shield"), 3) - 1] *
        (has("halo") ? 0.7 : 1) *
        Math.max(0.45, 1 - 0.08 * level("speed"))
      : 0,
    shieldCd = rawShieldCd > 0 ? Math.max(SHIELD_CD_MIN, rawShieldCd) : 0,
    arc = scaled("sparkChain", 0.4, 0.2),
    wingLv = level("helperWisps"),
    droneBayLv = moduleLevel("sparkHelper"),
    wingmen =
      wingLv > 0 ? 2 + (wingLv > 1 ? 1 : 0) + (has("wispSwarm") ? 1 : 0) + (droneBayLv >= 2 ? 1 : 0) : droneBayLv,
    wingDmgMul = wingLv > 0 ? 1 : droneBayLv >= 1 ? 0.55 : 0,
    wingCycle = (wingLv > 1 ? 0.35 : 0.48) / (droneBayLv >= 2 ? 1.25 : 1);

  const extraCharge = level("extraCharge");
  const stats = {
    weapon,
    maxHp: 100 + 10 * moduleLevel("healthCoat") + 25 * level("hp"),
    speed: 6.2 * (1 + 0.04 * moduleLevel("walkBoots")) * (1 + 0.1 * level("speed")),
    dmgMul: (1 + 0.05 * moduleLevel("shotPower")) * (1 + 0.18 * level("dmg")) * (largeShots ? 1.45 : 1),
    rateMul: (1 + 0.15 * level("rate")) * (largeShots ? 0.88 : 1),
    velMul: (1 + 0.06 * level("crit")) * (has("dragon") ? 1.3 : 1),
    sizeMul: largeShots ? 1.6 : 1,
    twinRings: has("twinRings"),
    extra: level("extraShots") + (has("stormShotgun") ? 1 : 0),
    pierce: (weapon.pierce || 0) + 2 * level("pierce"),
    bounce: level("bounceShot") + (has("stormShotgun") ? 1 : 0),
    crit: 0.05 + 0.1 * level("crit") + 0.1 * level("superCrit"),
    critMul: 2 + 0.06 * level("crit"),
    magnet: 2.4 * (1 + 0.2 * moduleLevel("shardPouch")),
    dashCd: Math.max(
      DASH_CD_MIN,
      1.9 * (1 - 0.08 * moduleLevel("dash")) * (1 - 0.08 * level("speed")) * (has("ghostDash") ? 0.65 : 1),
    ),
    dashCharges: has("ghostDash") ? 2 : 1,
    regen: 0.8 * level("regen"),
    shieldCd,
    orbit: level("orbit"),
    orbitDmg: 18 * (has("halo") ? 2 : 1),
    orbitR: has("halo") ? 2.7 : 2.1,
    bladeScale: has("halo") ? 1.5 : 1,
    iceShot: 0.25 * level("iceShot"),
    shockDash: level("shockDash") ? (level("shockDash") > 1 ? 90 : 60) : 0,
    payloadR: scaled("blastShot", 1.6, 0.35),
    payloadF: scaled("blastShot", 0.3, 0.1),
    arc: has("storm") ? Math.min(0.9, arc + 0.3) : arc,
    arcJumps: has("storm") ? 4 : level("sparkChain") ? 1 + level("sparkChain") : 2,
    chain: (weapon.chain || 0) + (weapon.chain ? level("sparkChain") : 0) + (has("stormWand") ? 2 : 0),
    chainF: has("stormWand") ? 0.82 : 0.7,
    stormWand: has("stormWand"),
    homing: (weapon.homing || 0) + 2.2 * level("seeker") + (has("twinRings") ? 2.5 : 0),
    burningShot: scaled("burningShot", 0.27, 0.12),
    siphonCh: scaled("healingDrops", 0.16, 0.06),
    siphonHp: scaled("healingDrops", 5, 1) * (has("venomNova") ? 2 : 1),
    rear: level("backShot"),
    novaMul: 1 + 0.3 * extraCharge,
    novaR: 6.5 * (1 + 0.25 * Math.min(2, extraCharge) + 0.1 * Math.max(0, extraCharge - 2)),
    helperWisps: wingLv || (droneBayLv >= 1 ? 1 : 0),
    wingmen,
    wingDmgMul,
    wingCycle,
    wingProcMul: 0.35,
    wingSpread: has("wispSwarm") ? 3 : 1,
    killStreak: level("killStreak"),
    timeDash: level("timeDash"),
    fireflyShots: has("fireflyShots"),
    wildfire: has("wildfire"),
    frostShatter: has("frostShatter"),
    starEcho: has("starEcho"),
    venomNova: has("venomNova"),
    trail: has("ghostDash"),
    boomerang: !!weapon.boomerang,
    capacitor: extraCharge,
    burn: weapon.burn || 0,
    burnMul: has("dragon") ? 2 : 1,
    overdrive: has("sunGun"),
    starLance: has("starLance"),
    wideBlast: has("wideBlast"),
    range: weaponRange(weapon) * (has("dragon") ? 1.3 : 1),
  };
  stats.maxHp = Math.max(25, stats.maxHp);
  stats.hunter = level("hunter");
  stats.eliteMul = stats.hunter ? 1.05 + 0.15 * stats.hunter : 1;
  stats.armor = 0.04 * moduleLevel("armor");
  stats.rateMul *= 1 + 0.06 * moduleLevel("quickTrigger");
  stats.hazardResist = Math.min(0.88, 0.08 * moduleLevel("armor"));
  stats.cacheCount = moduleLevel("supplyChest");
  stats.fireWave = level("fireWave");
  stats.crit = Math.min(0.95, stats.crit);
  stats.echo = level("echo");
  stats.range *= 1 + 0.06 * level("crit");
  // Boss Relics (core/boss-cards.js)
  stats.brambleSnare = has("brambleSnare");
  stats.shardField = has("iceShards");
  stats.mossHelpers = has("mossHelpers");
  stats.collapse = has("collapse");
  stats.forgeGift = has("forgeGift");
  stats.fang = has("dragonFang");
  // Combat buildcraft upgrades
  stats.acidCoat = level("acidCoat");
  stats.glazeMul = stats.acidCoat >= 2 ? 0.35 : stats.acidCoat ? 0.2 : 0;
  stats.glazeBossMul = stats.acidCoat >= 2 ? 0.2 : stats.acidCoat ? 0.12 : 0;
  stats.slip = level("dashBoost");
  stats.surge = level("bellWave");
  stats.shieldPulse = level("shieldPulse");
  // New archetype-defining upgrades & Masterwork
  stats.superCrit = level("superCrit");
  stats.momentum = level("momentum");
  stats.closeShot = level("closeShot");
  stats.pointblankDmg = 0.16 * stats.closeShot;
  stats.meleeResist = Math.min(0.6, 0.12 * stats.closeShot);
  stats.hotShot = level("hotShot");
  stats.bellBoost = level("bellBoost");
  stats.fireWell = has("fireWell");
  // Home Workshop modules
  stats.cacheValue = 1 + 0.5 * moduleLevel("supplyChest");
  stats.barrierT = 1 * moduleLevel("emergencyShield");
  stats.barrierHeal = 0.08 * moduleLevel("emergencyShield");
  // Gravity Bell gadget
  stats.gadgetMax = 2 + level("extraBells");
  stats.gadgetCd = 6 * Math.max(0.5, 1 - 0.12 * level("extraBells"));
  stats.gadgetDmg = 1 + 0.4 * level("wideBell");
  stats.gadgetR = 3.4 * (1 + 0.15 * level("wideBell")) * (stats.fireWell ? 1.4 : 1);
  stats.gadgetFire = level("fireBell");
  return stats;
}

function weaponRange(weapon) {
  return weapon.boomerang
    ? weapon.speed * weapon.life * 0.5
    : weapon.drag
      ? (weapon.speed * (1 - Math.exp(-weapon.drag * weapon.life))) / weapon.drag
      : weapon.speed * weapon.life;
}

/* Numbers behind the build, shown on the pause screen. */
function buildStatRows(weaponId, run, workshop, hp, keep = []) {
  const weapon = weaponDefs[weaponId] || weaponDefs.lanternGun,
    now = applyKeepsakes(computeStats(weaponId, run, workshop), keep),
    base = computeStats(weaponId, {}, workshop),
    shots = (s) => (weapon.count || 1) + (s.extra || 0) * (weapon.cone ? 2 : 1),
    perHit = (s) =>
      (weapon.dmg + (weapon.explodeDmg || 0)) * s.dmgMul * (weaponId === "ringBlade" && s.twinRings ? 1.35 : 1),
    perSecond = (s) =>
      perHit(s) * s.rateMul * weapon.rate * shots(s) * (1 + s.crit * (s.critMul - 1)) * (s.overdrive ? 1.35 : 1),
    row = (label, f, unit, better = "up", digits = 1, hint = "") => ({
      label,
      now: f(now),
      base: f(base),
      unit,
      better,
      digits,
      hint,
    });
  /* 5.15.0: player words and a one-line hint for each number (shown under it on the Pause screen) */
  const rows = [
    row("HP", (s) => s.maxHp, "", "up", 0, "Health now and at most"),
    row("Damage per hit", perHit, "", "up", 1, "One shot, before critical hits"),
    row("Shots per second", (s) => weapon.rate * s.rateMul, "/s", "up", 1, "How fast you fire"),
    row("Damage per second", perSecond, "", "up", 0, "Your total damage on one target"),
    row("Critical hit chance", (s) => s.crit * 100, "%", "up", 0, "Chance a shot hits extra hard"),
    row("Critical hit damage", (s) => s.critMul * 100, "%", "up", 0, "How hard a critical hit lands"),
    row("Range", (s) => s.range, " m", "up", 1, "How far your shots fly"),
    row("Move speed", (s) => s.speed, " m/s", "up", 1, "How fast you walk"),
    row("Dash cooldown", (s) => s.dashCd, " s", "down", 2, "Wait before the next dash"),
    row("Damage blocked", (s) => s.armor * 100, "%", "up", 0, "Less damage from enemy hits"),
    row("Healing", (s) => s.regen, " HP/s", "up", 1, "Health you regain each second"),
    row("Pickup reach", (s) => s.magnet, " m", "up", 1, "Shards and drops fly to you from here"),
    row("Fire Burst charging", (s) => s.novaMul * 100, "%", "up", 0, "How fast Fire Burst fills up"),
  ];
  rows[0].hp = hp;
  return rows;
}

export { computeStats, weaponRange, buildStatRows };
