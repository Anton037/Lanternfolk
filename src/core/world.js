// World state, seeded waves, and the fixed-step simulation.
import { makeRng, hashString, own, clamp, dampFactor } from "./util.js";
import { upgradeList, upgradesById } from "../data/upgrades.js";
import { weaponDefs } from "../data/weapons.js";
import { threatMods, anvilGoods } from "../data/progression.js";
import { BOSS_CARD_CHANCE, resetBossCards, bossCardOffer, updateBossCards } from "./boss-cards.js";
import { planBiomeRoute, RL_BIOME_INFO, biomesById, biomeList } from "../data/biomes.js";
import { computeStats } from "./stats.js";
import {
  set_RL_BIOME_MIX_CUR,
  waveEvents,
  planWave,
  rlEnemyFrom,
  RL_BIOME_EVENT,
  EVENT_CHANCE,
  rlBiomeStart,
  rollUpgradeOffer,
} from "./waves.js";
import { buildLayout, Arena, SpatialHash, rlAddHazard250 } from "./arena.js";
import { rlMutatorsFor } from "./mutators.js";
import { endlessHpBoost } from "./difficulty.js";
import { rlCacheShards } from "./world-rules.js";
import { enemyDefs, bossByBiome, bossOrder } from "../data/enemies.js";
import { updateCaravan, starfallHarvest, updateFeatures, updateHazards, startBiomeEvent } from "./world-hazards.js";
import { updateBoss, updateEnemy } from "./boss-ai.js";
import {
  variantTick,
  statusTick,
  contactDamage,
  enemyDamageMultiplier,
  hurtEnemy,
  burstCap,
  capPhase,
  credit,
  killEnemy,
  addCombo,
  explode,
  chainFrom,
  updateTrails,
  shortArc,
} from "./combat.js";
import {
  idle,
  updatePlayer,
  shotsCrossWalls,
  canSee,
  targetAim,
  assistAim,
  pickTarget,
  shotOrigin,
  fire,
  dashHits,
  singularityTarget,
  useGadget,
  updateSingularities,
  fireBurst,
  addNova,
  logHit,
  triggerReactivePulse,
  tryDashGraze,
  hurtPlayer,
} from "./player.js";
import {
  spawnEnemy,
  spawnBoss,
  dropShards,
  mkPickup,
  updatePickups,
  placementReservations,
  enemySpawnReservations,
  queueEnemySpawn,
  updateMarkers,
  updateSpawns,
  sweep,
} from "./spawning.js";
import {
  updatePBullets,
  probeHit,
  home,
  bulletHit,
  bulletBurst,
  bomblets,
  updateEBullets,
  shoot,
  updateOrbitals,
  updateWingman,
  updateBeams,
  beam,
  hazard,
} from "./projectiles.js";

const RL_SLIP_TIME = 1.0;

function rlStarterKit(world, count) {
  const rng = makeRng(hashString(world.seed + ":kit")),
    pool = upgradeList.filter(
      (upgrade) =>
        upgrade.rarity === 1 &&
        !upgrade.evo &&
        !upgrade.repeat &&
        upgrade.id !== "heal" &&
        (!upgrade.weapon || upgrade.weapon === world.weapon),
    ),
    out = [];
  for (let i = 0; i < count && pool.length; i++) out.push(pool.splice(Math.floor(rng.next() * pool.length), 1)[0].id);
  return out;
}

let SEP_SELF = null;

function sepOther(other) {
  const enemy = SEP_SELF;
  if (other === enemy || other.dead || other.leaping || other.id < enemy.id) return;
  const dx = other.x - enemy.x,
    dy = other.y - enemy.y,
    minDist = enemy.r + other.r,
    distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return;
  const dist = Math.sqrt(distSq) || 0.001,
    push = (minDist - dist) * 0.5,
    massA = enemy.boss ? 20 : enemy.r * enemy.r,
    massB = other.boss ? 20 : other.r * other.r,
    massSum = massA + massB,
    nx = distSq > 1e-6 ? dx / dist : 1,
    ny = distSq > 1e-6 ? dy / dist : 0;
  enemy.x -= nx * push * 2 * (massB / massSum);
  enemy.y -= ny * push * 2 * (massB / massSum);
  other.x += nx * push * 2 * (massA / massSum);
  other.y += ny * push * 2 * (massA / massSum);
}

const rlStep = 1 / 60;

const PLAYER_RADIUS = 0.55;

const World = class {
  constructor(opts) {
    let snap = opts.snap || null;
    this.seed = (snap ? snap.seed : opts.seed) >>> 0;
    this.weapon = own(weaponDefs, snap ? snap.weapon : opts.weapon) ? (snap ? snap.weapon : opts.weapon) : "lanternGun";
    this.threat = clamp((snap ? snap.threat : opts.threat) | 0, 0, 5);
    this.tm = threatMods(this.threat);
    this.ws = { ...(opts.ws || {}) };
    this.up = snap ? { ...snap.up } : {};
    this.wave = snap ? snap.wave : 1;
    this.endless = snap ? !!snap.endless : false;
    this.time = (snap && snap.time) || 0;
    this.kills = (snap && snap.kills) || 0;
    this.shards = (snap && snap.shards) || 0;
    this.shardFrac = (snap && +snap.shardFrac) || 0;
    this.rerolls = snap && snap.rerolls != null ? snap.rerolls | 0 : 1 + (this.ws.reroll || 0);
    // 3.25.0: the upgrades banished in this run (never offered again) and the banishes that are left
    this.banished =
      snap && Array.isArray(snap.banished) ? snap.banished.filter((id) => typeof id === "string").slice(0, 6) : [];
    this.banishes = snap && snap.banishes != null ? snap.banishes | 0 : 2 * (this.ws.seal || 0);
    this.revived = snap ? !!snap.revived : false;
    this.bossKills = snap ? [...(snap.bossKills || [])] : [];
    this.flawless = (snap && snap.flawless) || 0;
    this.legendaries = (snap && snap.legendaries) || 0;
    this.dmgDealt = (snap && snap.dmgDealt) || 0;
    this.bestCombo = (snap && snap.bestCombo) || 0;
    this.evolved = (snap && snap.evolved) || 0;
    this.bossLuck = snap && Number.isFinite(snap.bossLuck) ? clamp(snap.bossLuck, 0, 1) : BOSS_CARD_CHANCE;
    this.offerExclusive = null;
    this.broodN = (snap && snap.broodN) | 0;
    this.tributeN = (snap && snap.tributeN) | 0;
    this.fangN = (snap && snap.fangN) | 0;
    this.hitstopT = 0;
    this.impactAt = -Infinity;
    this.runStats = {
      dmgTaken: (snap && snap.runStats && Number(snap.runStats.dmgTaken)) || 0,
      dashes: (snap && snap.runStats && Number(snap.runStats.dashes)) || 0,
      critHits: (snap && snap.runStats && Number(snap.runStats.critHits)) || 0,
    };
    // Death recap: last hits and totals by source over the run
    this.hitLog = [];
    this.takenBy = {};
    this.dmgSrc = {};
    if (snap && snap.dmgSrc && typeof snap.dmgSrc == "object")
      for (let src in snap.dmgSrc) {
        if (Number.isFinite(snap.dmgSrc[src])) {
          this.dmgSrc[src] = snap.dmgSrc[src];
        }
      }
    if (snap && Array.isArray(snap.hitLog))
      for (const h of snap.hitLog)
        if (h && typeof h.src === "string" && Number.isFinite(h.dmg))
          this.hitLog.push({
            t: +h.t || 0,
            wave: h.wave | 0,
            src: h.src,
            dmg: +h.dmg,
            chip: !!h.chip,
            n: Math.max(1, h.n | 0),
          });
    if (snap && snap.takenBy && typeof snap.takenBy == "object")
      for (let src in snap.takenBy) {
        if (Number.isFinite(snap.takenBy[src])) {
          this.takenBy[src] = snap.takenBy[src];
        }
      }
    this.route = planBiomeRoute(makeRng(hashString(this.seed + ":route")));
    this.combo = 0;
    this.comboT = 0;
    this.trails = [];
    this.hold = false;
    this.nextId = 1;
    this.fx = [];
    this.stats = computeStats(this.weapon, this.up, this.ws);
    this.player = {
      x: 0,
      y: 2,
      vx: 0,
      vy: 0,
      r: PLAYER_RADIUS,
      hp: this.stats.maxHp,
      face: -Math.PI / 2,
      aim: -Math.PI / 2,
      fireT: 0,
      dashT: 0,
      dashCdT: 0,
      dashN: this.stats.dashCharges || 1,
      dashX: 0,
      dashY: 0,
      dashId: 0,
      iT: 0,
      shieldT: 0,
      shield: false,
      fireBurst: 0,
      alive: true,
      moving: false,
      firing: false,
      rushN: 0,
      rushT: 0,
      wings: [],
      target: null,
      hurtT: 0,
      trailT: 0,
      portalT: 0,
      onIce: false,
      shotN: 0,
      gadgetN: this.stats.gadgetMax,
      gadgetT: 0,
      slowT: 0,
      slowKind: "chill",
      acidT: 0,
      inAcid: false,
      chipAcc: 0,
      mossHelpers: [],
      stride: 0,
      air: false,
      hopT: 0,
      gildT: 0,
      starBoostT: 0,
      chronoCd: 0,
      reactiveGrazeCd: 0,
      kilnAcc: 0,
      tributeT: 0,
      leylineT: 0,
      echoQueue: [],
      bossHits: 0,
    };
    if (snap) {
      this.player.hp = clamp(snap.hp, 1, this.stats.maxHp);
    }
    this.chronoT = 0;
    this.singularities = [];
    resetBossCards(this);
    this.offer = null;
    this.offerBoss = false;
    this.state = "fight";
    this.stateT = 0;
    const atAnvil = Array.isArray(snap?.anvil) && this.hasAnvilAhead();
    const atOffer = Array.isArray(snap?.offer);
    this.startWave(this.wave, snap?.fireBurst, !!snap && !atAnvil && !atOffer, atAnvil || atOffer);
    if (atAnvil) {
      this.openAnvil(snap.anvil);
    } else if (atOffer) {
      const offer = snap.offer.filter((id) => own(upgradesById, id));
      this.offerBoss = !!snap.offerBoss;
      this.state = "choose";
      if (Number.isInteger(snap.offerRng)) this.rng = makeRng(snap.offerRng);
      this.offer = offer.length ? offer : this.makeOffer();
      this.offerExclusive = this.offer.find((id) => upgradesById[id].boss) || null;
      if (!this.offer.length) this.skipEmptyChoice();
    }
  }
  triggerHitstop(secs = 0.025, micro = false) {
    if (micro && this.impactAt < this.time && this.time - this.impactAt < 0.13) return;
    this.impactAt = this.time;
    this.hitstopT = Math.max(this.hitstopT, secs);
  }
  emit(kind, data) {
    data = data || {};
    data.k = kind;
    if (data.src == null && this._src) data.src = this._src;
    this.fx.push(data);
    return data;
  }
  // `fireBurst`: the saved charge of a resumed run (null for a new wave); `resumed`: the wave is rebuilt
  // from a snapshot of its start, so it gets the same caches and bonus group as the first time
  startWave(wave, fireBurst, resumed = false, settled = false) {
    this.bioEv = null;
    // 2.5.0 B: a fresh run (not a resumed one: that passes its saved Nova charge) gets its Starter
    // Kit before the first wave is set up, so shield or HP upgrades from the kit count from the start
    const kit = (this.ws.starterKit || 0) | 0;
    let given = null;
    if (kit > 0 && wave === 1 && fireBurst == null && !this.kitGiven && !Object.keys(this.up).length) {
      given = rlStarterKit(this, Math.min(3, kit));
      for (const id of given) this.up[id] = (this.up[id] || 0) + 1;
      this.stats = computeStats(this.weapon, this.up, this.ws);
      this.player.hp = this.stats.maxHp;
    }
    this.kitGiven = true;
    // 2.5.0 B: Emergency Shield is ready again in every wave
    this.barrierUsed = false;
    this.barrierT = 0;
    this.barrierOwnShield = false;
    this.barrierShieldT = 0;
    // 2.4.0: the biome's enemy mix weights the spawn plan (planWave reads it while the wave is set up)
    set_RL_BIOME_MIX_CUR(RL_BIOME_INFO[this.biomeFor(wave).id]?.mix || null);
    try {
      this.wave = wave;
      this.rng = makeRng(hashString(this.seed + ":" + wave));
      let biome = this.biomeFor(wave),
        // 3.30.0: built ahead while the upgrade choice was open (prefetchLayout), else now.
        // 5.1.1: the prefetch carries the Arena and SpatialHash built from this exact layout.
        ahead = this.nextLayout && this.nextLayout.wave === wave ? this.nextLayout : null,
        layout = ahead ? ahead.layout : buildLayout(biome, this.seed, wave, wave === 1 || !!this.bossFor(wave));
      this.nextLayout = null;
      this.arena = ahead ? ahead.arena : new Arena(biome, layout);
      this.hash = ahead ? ahead.hash : new SpatialHash(layout.W, layout.H, 2.5);
      this.enemies = [];
      this.pb = [];
      this.eb = [];
      this.pickups = [];
      this.beams = [];
      this.hazards = [];
      this.markers = [];
      this.trails = [];
      resetBossCards(this);
      this.boss = null;
      this.combo = 0;
      this.comboT = 0;
      let player = this.player;
      player.x = 0;
      player.y = 2;
      player.vx = player.vy = 0;
      player.dashT = 0;
      player.air = player.onIce = player.inAcid = player.inDevil = false;
      player.hurtT = player.portalT = player.slipT = player.acidT = 0;
      player.dashCdT = 0;
      player.dashN = this.stats.dashCharges || 1;
      player.iT = 1;
      player.target = null;
      player.alive = true;
      player.shield = this.stats.shieldCd > 0;
      // 3.0.0: every wave starts with all charges of the gadget
      player.gadgetN = this.stats.gadgetMax;
      player.gadgetT = 0;
      this.singularities = [];
      player.shieldT = 0;
      player.hopT = 0;
      player.gildT = 0;
      player.starBoostT = 0;
      player.devilT = 0;
      player.chronoCd = 0;
      player.reactiveGrazeCd = 0;
      player.grazeT = 0;
      player.grazedDash = false;
      player.singeT = player._singeTick = player.corrodeT = player.dazeT = player.slowT = player.chipAcc = 0;
      player.singeSrc = player.slowKind = null;
      player.rushT = player.rushN = 0;
      this.impactAt = -Infinity;
      player.kilnAcc = 0;
      player.tributeT = 0;
      player.leylineT = 0;
      player.echoQueue = [];
      player.bossHits = 0;
      this.caravan = null;
      this.caravanTryAt = 2;
      let novaFloor = 25 * (this.ws.fireBurst || 0);
      player.fireBurst = fireBurst ?? Math.max(player.fireBurst, novaFloor);
      this.waveT = 0;
      this.waveDmg = 0;
      // 3.3.0: the Endless mutators of this wave (see mutators.js)
      const mutators = rlMutatorsFor(this.seed, wave);
      this.mods = mutators.mods;
      this.hpMul = (1 + 0.085 * (wave - 1) + 0.0058 * (wave - 1) * (wave - 1)) * this.tm.hp * endlessHpBoost(wave);
      this.dmgMul = (1 + 0.035 * (wave - 1)) * this.tm.dmg;
      this.shotMul = 1;
      this.stragglerT = 0;
      let boss = this.bossFor(wave);
      const director = this.arena?.director,
        mode = director?.mode || "standard";
      this.waveMode = mode;
      this.waveIntensity = director?.intensity || 0;
      if (settled) {
        this.event = this.eventFor(wave);
        this.plan = [];
        this.planIdx = this.planTotal = 0;
        this.bossPending = this.championPending = null;
        return;
      }
      // Sand Winds Endless Omen: spawns wandering sunlit dust devils scaled by omen level on non-boss waves
      if (this.mods.barrage && !boss && this.arena) {
        if (!this.arena.devils) this.arena.devils = [];
        const devilRng = makeRng(hashString(this.seed + ":mirage-omen:" + wave));
        for (let d = 0; d < this.mods.barrage; d++) {
          rlAddHazard250(this.arena, "devils", devilRng, this.arena.obs, this.arena.W, this.arena.H, {
            avoid: [{ x: player.x, y: player.y, r: 4 }],
            cap: 9,
            tries: 40,
          });
        }
      }
      this.event = this.eventFor(wave);
      const eventDef = this.event && waveEvents[this.event];
      if (!boss && eventDef?.biome === biome.id) this.startBiomeEvent(this.event, wave);
      this.rainT = 1.5;
      this.champion = null;
      let champRng = makeRng(hashString(this.seed + ":champ:" + wave));
      this.championPending =
        !boss && !this.event && wave >= 3 && (wave - 1) % 5 >= 2 && champRng.chance(0.4)
          ? this.championType(biome.id, wave, champRng)
          : null;
      this.plan =
        boss === "sandDragon"
          ? []
          : planWave(this.rng, wave, this.tm, !!boss, this.event ? waveEvents[this.event].plan : {});
      if (wave > 1 && wave <= 26 && wave % 5 === 1) {
        const local = RL_BIOME_INFO[biome.id]?.introEnemies;
        const opener = this.plan[0]?.members;
        if (local && opener?.length && !opener.some((member) => local.includes(member.type))) {
          for (const group of this.plan.slice(1)) {
            const index = group.members.findIndex((member) => !member.elite && local.includes(member.type));
            if (index < 0) continue;
            const last = opener.length - 1;
            [opener[last], group.members[index]] = [group.members[index], opener[last]];
            break;
          }
        }
      }
      this.planIdx = 0;
      this.planTotal = this.plan.reduce((sum, group) => sum + group.members.length, Number(!!this.championPending));
      this.groupT = wave === 1 ? 1.1 : 0.85;
      this.bossPending = boss;
      this.state = "fight";
      this.stateT = 0;
      this.emit("wave", { n: wave, boss: boss, biome: biome.id, event: this.event });
      if (mutators.gained && !resumed)
        this.emit("mutator", { id: mutators.gained, level: this.mods[mutators.gained], x: player.x, y: player.y });
      const fresh = fireBurst == null || resumed;
      const reserved = [];
      if (fresh && !this.bossPending && !this.boss && wave >= 2) {
        const count = wave % 6 === 0 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          const spot = this.arena.freePoint(
            makeRng(hashString(this.seed + ":cache:" + wave + ":" + i)),
            player.x,
            player.y,
            6.2,
            0.35,
            reserved,
          );
          if (!spot) continue;
          const value = this.rng.chance(0.12) ? 25 : this.rng.chance(0.35) ? 10 : 5,
            kind = this.rng.chance(0.12) ? "heal" : "shard";
          const pickup = this.mkPickup(kind, spot.x, spot.y, kind === "heal" ? 20 : rlCacheShards(this, value));
          pickup.vx = 0;
          pickup.vy = 0;
          pickup.cache = true;
          this.pickups.push(pickup);
          reserved.push({ ...spot, r: 0.8 });
        }
      }
      if (fresh && !this.bossPending && !this.boss && wave >= 2) {
        const extra =
          Math.max(0, this.stats.cacheCount || 0) +
          (mode === "cache-run" ? 2 : 0) +
          (mode === "salvage" ? 2 : 0) +
          (wave % 9 === 0 ? 1 : 0);
        const cacheRng = makeRng(hashString(this.seed + ":cache22:" + wave));
        for (let i = 0; i < extra; i++) {
          const spot = this.arena.freePoint(cacheRng, player.x, player.y, 6.2, 0.35, reserved);
          if (!spot) continue;
          const kind = cacheRng.chance(0.18) ? "heal" : "shard",
            value = kind === "heal" ? 20 : rlCacheShards(this, 5);
          const pickup = this.mkPickup(kind, spot.x, spot.y, value);
          pickup.vx = 0;
          pickup.vy = 0;
          pickup.cache = true;
          this.pickups.push(pickup);
          reserved.push({ ...spot, r: 0.8 });
        }
        const bonusPool =
          {
            barricade: ["wildBoar", "ironGolem"],
            crossfire: ["crystalTower", "watchTower", "dartSprite"],
            "cache-run": ["supplyKite", "mossHealer", "healingStone"],
            riftwalk: ["starGhost", "blinkBlade", "starSpider"],
            gauntlet: ["supplyKite", "bogHopper", "burrowMole"],
            shatter: ["starGhost", "sporePod", "burrowMole"],
            deadzone: ["bombMaker", "ironGolem", "healingStone"],
            minefield: ["bombMaker", "dartSprite"],
            zigzag: ["starSpider", "blinkBlade"],
            salvage: ["supplyKite", "healingStone"],
            turbulence: ["crystalTower", "dartSprite", "starSpider"],
            fortress: ["burrowMole", "shieldGuard", "healingStone"],
          }[mode] || [];
        const avail = bonusPool.filter((id) => enemyDefs[id] && rlEnemyFrom(id, biome.id, wave) <= wave);
        if (wave >= 12 && avail.length) {
          const members = [{ type: cacheRng.pick(avail), elite: false }];
          if (wave >= 24 && cacheRng.chance(0.45)) members.push({ type: cacheRng.pick(avail), elite: false });
          this.plan.push({ gap: 2.35, members });
          this.planTotal += members.length;
        }
      }
    } finally {
      set_RL_BIOME_MIX_CUR(null);
    }
    if (given && given.length) {
      this.emit("kit", { ids: given });
    }
  }
  championType(biome, wave, rng) {
    // 2.4.0: the pack biomes are gone; the five biomes also draw champions from the later enemies
    // Lantern Yard has its own clockwork garrison pool for Endless returns
    const special = {
      lanternYard: ["brassGuard", "firePot", "ironGolem", "longshot", "crystalTower"],
      snowRidge: ["shieldGuard", "brassGuard", "crystalTower", "watchTower"],
      starHall: ["blinkBlade", "ironGolem", "starGhost", "starSpider"],
      mossBog: ["sporePod", "ironGolem", "bombMaker", "supplyKite"],
      // 3.49.0: the Caldera's champions: the burning dead the Tyrant calls up
      emberHill: ["brassGuard", "ironGolem", "firePot", "bombMaker", "wildBoar"],
      sunDunes: ["brassGuard", "wildBoar", "burrowMole", "bellCannon", "longshot", "ironGolem"],
    }[biome];
    if (special) {
      const valid = special.filter((id) => enemyDefs[id] && enemyDefs[id].from <= wave);
      if (valid.length) return rng.pick(valid);
    }
    let pool = (
      {
        lanternYard: ["kettleGuard", "brassGuard"],
        snowRidge: ["shieldGuard", "brassGuard"],
        starHall: ["blinkBlade", "ironGolem"],
        mossBog: ["sporePod", "ironGolem"],
        emberHill: ["kettleGuard", "brassGuard"],
        sunDunes: ["brassGuard", "wildBoar"],
      }[biome] || ["kettleGuard"]
    ).filter((type) => enemyDefs[type].from <= wave);
    return pool.length ? rng.pick(pool) : "kettleGuard";
  }
  eventFor(wave) {
    // 2.5.0 C: a hazard biome's visit gets its biome event, and no other event right next to it
    const eventWave = this.biomeEventWave(wave);
    if (eventWave && eventWave === wave) return RL_BIOME_EVENT[this.biomeFor(wave).id];
    if (eventWave && Math.abs(eventWave - wave) === 1) return null;
    let eligible = (waveNo) => waveNo >= 3 && !this.bossFor(waveNo) && (waveNo - 1) % 5 !== 0,
      eventRng = (waveNo) => makeRng(hashString(this.seed + ":event:" + waveNo));
    if (
      !eligible(wave) ||
      eventRng(wave).next() >= EVENT_CHANCE ||
      (eligible(wave - 1) && eventRng(wave - 1).next() < EVENT_CHANCE)
    )
      return null;
    let rng = eventRng(wave);
    rng.next();
    return ["goldCart", "starfall"][Math.floor(rng.next() * 2)];
  }
  /* 3.22.0: what the next wave brings (a look ahead for the upgrade choice; it changes nothing): the biome and whether
       it is a new one, the boss, the wave event, the mutator that joins in Endless */
  previewWave(n) {
    const biome = this.biomeFor(n),
      boss = this.bossFor(n),
      mutators = rlMutatorsFor(this.seed, n);
    return {
      wave: n,
      biome: biome.id,
      newBiome: n > 1 && this.biomeFor(n - 1).id !== biome.id,
      boss: boss || null,
      event: boss ? null : this.eventFor(n),
      mutator: mutators.gained || null,
    };
  }
  biomeFor(wave) {
    const cycle = Math.floor((Math.max(1, wave) - 1) / 5);
    return biomesById[this.route[cycle % this.route.length]] || biomeList[0];
  }
  bossFor(wave) {
    if (wave % 5 !== 0) return null;
    const byBiome = bossByBiome[this.biomeFor(wave).id];
    if (byBiome) return byBiome;
    return bossOrder[(wave / 5 - 1) % bossOrder.length];
  }
  // 2.5.0 C: the wave of the current biome visit that gets its biome event (0: none)
  biomeEventWave(wave) {
    const id = RL_BIOME_EVENT[this.biomeFor(wave).id];
    if (!id) return 0;
    const start = rlBiomeStart(wave),
      eventWave = start + 1 + Math.floor(makeRng(hashString(this.seed + ":biome-event:" + start)).next() * 3);
    return this.bossFor(eventWave) ? 0 : eventWave;
  }
  // 2.5.0 C: the wave from which an enemy type can spawn in this run's biome at `wave`
  enemyFrom(type, wave) {
    return rlEnemyFrom(type, this.biomeFor(wave).id, wave);
  }
  isFinalWave() {
    return !this.endless && this.wave >= 20;
  }
  snapshot() {
    let snap = {
      v: 1,
      seed: this.seed,
      weapon: this.weapon,
      threat: this.threat,
      wave: this.wave,
      endless: this.endless,
      up: { ...this.up },
      hp: Math.max(1, Math.round(this.player.hp)),
      shards: this.shards,
      // 3.34.0: the part of a shard owed by the kills so far (a resumed run started it at 0 and dropped differently)
      shardFrac: this.shardFrac || 0,
      kills: this.kills,
      time: this.time,
      rerolls: this.rerolls,
      banished: [...this.banished],
      banishes: this.banishes,
      revived: this.revived,
      fireBurst: Math.round(this.player.fireBurst),
      bossKills: [...this.bossKills],
      flawless: this.flawless,
      legendaries: this.legendaries,
      dmgDealt: Math.round(this.dmgDealt),
      bestCombo: this.bestCombo,
      evolved: this.evolved,
      bossLuck: this.bossLuck,
      broodN: this.broodN | 0,
      tributeN: this.tributeN | 0,
      fangN: this.fangN | 0,
      runStats: {
        dmgTaken: Math.round(this.runStats.dmgTaken),
        dashes: this.runStats.dashes | 0,
        critHits: this.runStats.critHits | 0,
      },
      dmgSrc: Object.fromEntries(Object.entries(this.dmgSrc).map(([src, dmg]) => [src, Math.round(dmg)])),
      // 3.46.0: the recap survives a resume — the end screen used to show only the hits taken
      // after it (hitLog: at most twelve plain entries; takenBy: the totals by source)
      hitLog: this.hitLog.map((h) => ({ t: h.t, wave: h.wave, src: h.src, dmg: h.dmg, chip: h.chip, n: h.n })),
      takenBy: { ...this.takenBy },
    };
    if (this.state === "choose" && this.offer) {
      snap.offer = [...this.offer];
      snap.offerBoss = !!this.offerBoss;
      snap.offerRng = this.rng.state;
    }
    if (this.state === "anvil") snap.anvil = [...this.anvilBought];
    return snap;
  }
  choose(id) {
    if (this.state !== "choose" || !this.offer || !this.offer.includes(id)) return false;
    let upgrade = upgradesById[id],
      player = this.player,
      oldMaxHp = this.stats.maxHp;
    this.up[id] = (this.up[id] || 0) + 1;
    if (upgrade.rarity === 4) {
      this.legendaries++;
    }
    if (upgrade.rarity === 5) {
      this.evolved++;
    }
    const gadgetBefore = this.stats.gadgetMax,
      dashBefore = this.stats.dashCharges || 1;
    this.stats = computeStats(this.weapon, this.up, this.ws);
    // 3.0.0: a new gadget cell or dash charge comes charged
    player.gadgetN = Math.min(this.stats.gadgetMax, player.gadgetN + (this.stats.gadgetMax - gadgetBefore));
    player.dashN = Math.min(
      this.stats.dashCharges || 1,
      (player.dashN || 0) + Math.max(0, (this.stats.dashCharges || 1) - dashBefore),
    );
    if (id === "hp") {
      player.hp = Math.min(this.stats.maxHp, player.hp + 20 + (this.stats.maxHp - oldMaxHp - 20));
    }
    if (id === "heal") {
      player.hp = Math.min(this.stats.maxHp, player.hp + this.stats.maxHp * 0.45);
    }
    player.hp = Math.min(player.hp, this.stats.maxHp);
    this.offer = null;
    this.offerExclusive = null;
    this.emit("pick", { id: id, evo: upgrade.rarity === 5, boss: !!upgrade.boss });
    this.advanceAfterChoice();
    return true;
  }
  hasAnvilAhead() {
    return !this.isFinalWave() && this.biomeFor(this.wave).id !== this.biomeFor(this.wave + 1).id;
  }
  advanceAfterChoice() {
    if (this.hasAnvilAhead()) this.openAnvil();
    else this.startWave(this.wave + 1);
  }
  openAnvil(bought = []) {
    this.state = "anvil";
    this.stateT = 0;
    this.anvilBought = new Set(bought);
    this.emit("anvil");
  }
  get anvilOffers() {
    return anvilGoods.map((good) => ({
      ...good,
      cost: good.cost + Math.min(24, this.wave),
      bought: this.anvilBought.has(good.id),
      available: good.available(this),
    }));
  }
  buyAnvil(index) {
    if (this.state !== "anvil") return false;
    const offer = this.anvilOffers[index];
    if (!offer || offer.bought || !offer.available || this.shards < offer.cost) return false;
    this.shards -= offer.cost;
    offer.apply(this);
    this.anvilBought.add(offer.id);
    return true;
  }
  leaveAnvil() {
    if (this.state !== "anvil") return false;
    this.startWave(this.wave + 1);
    this.anvilBought = null;
    return true;
  }
  reroll() {
    if (this.state !== "choose" || this.rerolls <= 0) return false;
    const offer = this.makeOffer(this.offer);
    if (!offer.some((id) => !this.offer.includes(id))) return false;
    this.rerolls--;
    this.offer = offer;
    this.emit("reroll");
    return true;
  }
  /* 3.25.0: banishes a card of the offer for the rest of the run (Seal Cards): it is replaced by another card and the
       upgrade is never offered again. Not the boss card, not the last card of an offer. */
  seal(id) {
    const offer = this.offer;
    if (this.state !== "choose" || this.banishes <= 0 || !offer || !offer.includes(id)) return false;
    if (offer.length < 2 || (this.offerBoss && id === this.offerExclusive) || !upgradesById[id]) return false;
    this.banishes--;
    this.banished.push(id);
    const at = offer.indexOf(id),
      fresh = this.makeOffer([...offer]).find((card) => !offer.includes(card));
    if (fresh) offer[at] = fresh;
    else offer.splice(at, 1);
    this.emit("seal", { id });
    return true;
  }
  makeOffer(exclude = []) {
    let count = 3 + ((this.ws.extraChoice || 0) > 0 ? 1 : 0);
    // Boss Waves grant a guaranteed Boss Relic as a dedicated bonus slot (4th, or 5th with Insight)
    // so the Relic never crowds out normal upgrade progression!
    const exclusive = this.offerBoss ? this.offerExclusive : null;
    const picks = rollUpgradeOffer(
      this.rng,
      this.up,
      this.wave,
      this.player.hp / this.stats.maxHp,
      count,
      this.offerBoss,
      exclude,
      this.weapon,
      this.banished,
    );
    return exclusive ? [exclusive, ...picks] : picks;
  }
  // 2.9.1: opens the upgrade choice after a wave. When nothing is left to offer (every upgrade at its
  // maximum, hull healthy) there is nothing to choose: the empty screen used to hang the run for good.
  beginChoice() {
    this.offerExclusive = this.offerBoss ? bossCardOffer(this) : null;
    const offer = this.makeOffer();
    if (!offer.length) {
      this.skipEmptyChoice();
      return;
    }
    this.state = "choose";
    this.stateT = 0;
    this.offer = offer;
    this.emit("offer");
  }
  /* 3.30.0: builds the layout of the next wave ahead of time (main.js calls it while the upgrade choice is open). A layout
       only depends on the biome, the seed and the wave, so this changes nothing but when the work is done: building it took
       13 to 66 ms on a desktop CPU, a hitch at the moment a card was picked. 5.1.1: the layout key embeds the wave, so every
       wave also built a fresh Arena (flow field, biome props) and SpatialHash inside the transition frame - a visible freeze
       on phones. Both only read the layout (props are seeded from the arena key), so they are built here alongside it. */
  prefetchLayout() {
    const wave = this.wave + 1;
    if ((this.state !== "choose" && this.state !== "anvil") || this.nextLayout?.wave === wave) return;
    const biome = this.biomeFor(wave),
      layout = buildLayout(biome, this.seed, wave, !!this.bossFor(wave));
    this.nextLayout = {
      wave,
      layout,
      arena: new Arena(biome, layout),
      hash: new SpatialHash(layout.W, layout.H, 2.5),
    };
  }
  // no cards: repair the hull a bit, pay a few shards and go on with the next wave
  skipEmptyChoice() {
    const player = this.player,
      hpBefore = Math.ceil(player.hp),
      shards = 10 + Math.floor(this.wave / 2);
    player.hp = Math.min(this.stats.maxHp, player.hp + Math.round(this.stats.maxHp * 0.35));
    const heal = Math.ceil(player.hp) - hpBefore;
    this.shards += shards;
    this.offer = null;
    this.emit("maxed", { heal, shards });
    this.advanceAfterChoice();
  }
  continueEndless() {
    if (this.state === "victory") {
      this.endless = true;
      this.beginChoice();
    }
  }
  /* 3.32.0: the Endless button after the victory screen. The counters of the summary start again (shards, kills,
       bosses, damage, the death recap of the Endless part: 3.28.1), and so does the clock (restartClock). It lived in
       main.js until 3.32.0, and the tests called continueEndless() alone, so they played a different Endless than the
       players (the old clock and counters). Game and tests now use this. */
  enterEndless() {
    if (this.state !== "victory") return false;
    this.shards = 0;
    this.shardFrac = 0;
    this.kills = 0;
    this.bossKills = [];
    this.legendaries = 0;
    this.flawless = 0;
    this.restartClock();
    this.evolved = 0;
    this.dmgSrc = {};
    this.hitLog = [];
    this.takenBy = {};
    this.dmgDealt = 0;
    this.bestCombo = 0;
    this.runStats = { dmgTaken: 0, dashes: 0, critHits: 0 };
    this.continueEndless();
    return true;
  }
  // 3.7.1: the Endless part of a run starts its clock at 0 (game.endless: its summary counts only the Endless part).
  restartClock() {
    const shift = this.time;
    this.time = 0;
    if (this.player.dashAt != null) this.player.dashAt -= shift;
  }
  step(dt, input) {
    const stats = this.stats,
      player = this.player;
    // 2.5.0 B: the Emergency Shield barrier runs out
    if (this.state === "fight" && this.barrierT > 0) {
      this.barrierT -= dt;
      if (this.barrierT <= 0) {
        this.barrierT = 0;
        if (this.barrierOwnShield) {
          const charged = (this.barrierShieldT || 0) + stats.barrierT;
          if (stats.shieldCd > 0 && charged >= stats.shieldCd) {
            player.shieldT = 0;
            this.emit("shieldUp");
          } else {
            player.shield = false;
            player.shieldT = stats.shieldCd > 0 ? charged : 0;
          }
        }
        this.barrierOwnShield = false;
      }
    }
    const dmg = stats.dmgMul,
      rate = stats.rateMul;
    // Molten Anvil Ingot buff (tribute): +35% fire rate & weapon damage for 4s
    if (player.tributeT > 0 && this.state === "fight") {
      stats.dmgMul *= 1.35;
      stats.rateMul *= 1.35;
    }
    const wasDashing = player.dashT > 0;
    try {
      this.stateT += dt;
      if (this.state === "choose" || this.state === "anvil" || this.state === "victory") this.idle(dt);
      else {
        this.time += this.state === "dead" ? 0 : dt;
        this.waveT += dt;
        // Chrono Dash slows enemy world to 55% speed (balanced with 4.0s internal CD)
        let slow = this.chronoT > 0 ? 0.55 : 1;
        if (this.chronoT > 0) this.chronoT = Math.max(0, this.chronoT - dt);
        if (player.chronoCd > 0) player.chronoCd = Math.max(0, player.chronoCd - dt);
        if (player.grazeT > 0) player.grazeT = Math.max(0, player.grazeT - dt);
        if (player.reactiveGrazeCd > 0) player.reactiveGrazeCd = Math.max(0, player.reactiveGrazeCd - dt);
        if (player.tributeT > 0) player.tributeT = Math.max(0, player.tributeT - dt);
        if (player.leylineT > 0) player.leylineT = Math.max(0, player.leylineT - dt);
        if (player.slipT > 0) player.slipT = Math.max(0, player.slipT - dt);
        if (player.starBoostT > 0) player.starBoostT = Math.max(0, player.starBoostT - dt);
        if (this.comboT > 0) {
          this.comboT -= dt;
          if (this.comboT <= 0) {
            if (this.combo >= 5) {
              this.emit("comboEnd", { n: this.combo });
            }
            this.combo = 0;
          }
        }
        if (this.player.alive) {
          this.updatePlayer(dt, input);
          // Delayed deterministic Echo Shot volleys (0.10s after main shot)
          if (player.echoQueue && player.echoQueue.length && this.state === "fight") {
            let ew = 0;
            for (let i = 0; i < player.echoQueue.length; i++) {
              const eq = player.echoQueue[i];
              eq.t -= dt;
              if (eq.t <= 0) this.fire(eq.angle, eq);
              else player.echoQueue[ew++] = eq;
            }
            player.echoQueue.length = ew;
          }
          // Slipstream: trigger the full 1.0s post-dash window when the dash completes
          if (stats.slip && wasDashing && player.dashT <= 0) player.slipT = RL_SLIP_TIME;
        } else {
          this.player.vx *= 0.9;
          this.player.vy *= 0.9;
        }
        this.hash.build(this.enemies);
        if (this.state === "fight") {
          this.updateSpawns(dt);
          updateCaravan(this, dt);
        }
        this.arena.flow.update(this.player.x, this.player.y);
        let slowDt = dt * slow;
        for (let i = 0; i < this.enemies.length; i++) {
          let enemy = this.enemies[i];
          if (!enemy.dead) {
            this.statusTick(enemy, dt);
            if (!enemy.dead) {
              this._src = enemy.type;
              this._var = enemy.variant || null;
              if (enemy.boss) {
                updateBoss(this, enemy, slowDt);
              } else {
                updateEnemy(this, enemy, slowDt);
              }
              if (enemy.variant || enemy.champion) {
                this.variantTick(enemy, slowDt);
              }
              this.moveEnemy(enemy, slowDt);
            }
          }
        }
        this._src = null;
        this._var = null;
        this.separate();
        this.hash.build(this.enemies);
        if (this.player.alive) {
          this.updateOrbitals(dt);
          this.updateWingman(dt);
          this.contactDamage();
        }
        this.updateTrails(dt);
        updateBossCards(this, dt);
        this.updatePBullets(dt);
        // 3.31.0: Chrono Dash slows the enemies' world, not the player's own Gravity Bell
        this.updateSingularities(dt);
        this.updateEBullets(slowDt);
        this.updateBeams(slowDt);
        this.updateHazards(slowDt);
        this.updatePickups(dt);
        this.updateMarkers(dt);
        this.updateFeatures(dt);
        if (this.event === "starfall" && this.state === "fight") {
          this.starfallHarvest(dt);
        }
        this.sweep();
        this.checkWaveEnd();
      }
    } finally {
      stats.dmgMul = dmg;
      stats.rateMul = rate;
    }
  }
  variantTick(enemy, dt) {
    return variantTick(this, enemy, dt);
  }

  starfallHarvest(dt) {
    starfallHarvest(this, dt);
  }
  updateFeatures(dt) {
    updateFeatures(this, dt);
  }
  idle(dt) {
    return idle(this, dt);
  }

  updatePlayer(dt, input) {
    return updatePlayer(this, dt, input);
  }

  shotsCrossWalls() {
    return shotsCrossWalls(this);
  }

  canSee(enemy) {
    return canSee(this, enemy);
  }

  targetAim(enemy) {
    return targetAim(this, enemy);
  }

  assistAim(angle) {
    return assistAim(this, angle);
  }

  pickTarget() {
    return pickTarget(this);
  }

  shotOrigin(angle) {
    return shotOrigin(this, angle);
  }

  fire(angle, echo = null) {
    return fire(this, angle, echo);
  }

  dashHits() {
    return dashHits(this);
  }

  singularityTarget(input) {
    return singularityTarget(this, input);
  }

  useGadget(input) {
    return useGadget(this, input);
  }

  updateSingularities(dt) {
    return updateSingularities(this, dt);
  }

  fireBurst() {
    return fireBurst(this);
  }

  addNova(amount, raw = false) {
    return addNova(this, amount, raw);
  }

  logHit(src, dmg, chip, lethal) {
    return logHit(this, src, dmg, chip, lethal);
  }

  triggerReactivePulse() {
    return triggerReactivePulse(this);
  }

  tryDashGraze(distSq, hitR) {
    return tryDashGraze(this, distSq, hitR);
  }

  hurtPlayer(dmg, srcX, srcY, src, chip = false, contact = false) {
    return hurtPlayer(this, dmg, srcX, srcY, src, chip, contact);
  }

  spawnEnemy(type, x, y, opts = {}) {
    return spawnEnemy(this, type, x, y, opts);
  }

  spawnBoss(id) {
    return spawnBoss(this, id);
  }

  statusTick(enemy, dt) {
    return statusTick(this, enemy, dt);
  }

  chaseDir(enemy) {
    let player = this.player,
      dx = player.x - enemy.x,
      dy = player.y - enemy.y,
      dist = Math.hypot(dx, dy) || 1;
    this.cdx = dx / dist;
    this.cdy = dy / dist;
    if (enemy.los || dist < 2) return;
    let flow = this.arena.flow,
      cell = flow.idx(enemy.x, enemy.y),
      flowX = flow.dx[cell],
      flowY = flow.dy[cell];
    if (flowX !== 0 || flowY !== 0) {
      this.cdx = flowX;
      this.cdy = flowY;
    }
  }
  moveEnemy(enemy, dt) {
    let mul = (enemy.slowT > 0 ? (enemy.boss ? 0.7 : 0.55) : 1) * (enemy.rallyT > 0 ? 1.2 : 1),
      vx = enemy.vx,
      vy = enemy.vy;
    if (!enemy.leaping && this.arena.ice.length && !enemy.boss && this.arena.onIce(enemy.x, enemy.y)) {
      let grip = dampFactor(2.2, dt);
      enemy.svx = (enemy.svx ?? vx) + (vx - (enemy.svx ?? vx)) * grip;
      enemy.svy = (enemy.svy ?? vy) + (vy - (enemy.svy ?? vy)) * grip;
      vx = enemy.svx;
      vy = enemy.svy;
    } else {
      enemy.svx = vx;
      enemy.svy = vy;
    }
    enemy.x += (vx * mul + enemy.kx) * dt;
    enemy.y += (vy * mul + enemy.ky) * dt;
    let damp = dampFactor(7, dt);
    enemy.kx -= enemy.kx * damp;
    enemy.ky -= enemy.ky * damp;
    // Airborne enemies clear obstacles and only stop at the arena bounds.
    if (enemy.leaping) {
      const limX = this.arena.W - enemy.r - 0.15,
        limY = this.arena.H - enemy.r - 0.15;
      let hit = false;
      if (enemy.x < -limX) {
        enemy.x = -limX;
        hit = true;
      } else if (enemy.x > limX) {
        enemy.x = limX;
        hit = true;
      }
      if (enemy.y < -limY) {
        enemy.y = -limY;
        hit = true;
      } else if (enemy.y > limY) {
        enemy.y = limY;
        hit = true;
      }
      enemy.hitWall = hit;
    } else {
      enemy.hitWall = this.arena.resolve(enemy, enemy.r);
    }
  }
  separate() {
    let enemies = this.enemies;
    for (let i = 0; i < enemies.length; i++) {
      let enemy = enemies[i];
      if (!enemy.dead && !enemy.leaping) {
        SEP_SELF = enemy;
        this.hash.query(enemy.x, enemy.y, enemy.r, sepOther);
      }
    }
    SEP_SELF = null;
    for (let enemy of enemies) {
      if (!enemy.dead && !enemy.leaping) {
        this.arena.resolve(enemy, enemy.r);
      }
    }
  }
  contactDamage() {
    return contactDamage(this);
  }

  enemyDamageMultiplier(enemy, burnDt) {
    return enemyDamageMultiplier(this, enemy, burnDt);
  }

  hurtEnemy(enemy, dmg, dx, dy, knock, crit, src = "weapon", extra = null) {
    return hurtEnemy(this, enemy, dmg, dx, dy, knock, crit, src, extra);
  }

  burstCap(enemy, dmg) {
    return burstCap(this, enemy, dmg);
  }

  capPhase(enemy, dmg) {
    return capPhase(this, enemy, dmg);
  }

  credit(src, amount) {
    return credit(this, src, amount);
  }

  killEnemy(enemy) {
    return killEnemy(this, enemy);
  }

  addCombo(cx, cy) {
    return addCombo(this, cx, cy);
  }

  dropShards(x, y, amount) {
    return dropShards(this, x, y, amount);
  }

  mkPickup(kind, x, y, value) {
    return mkPickup(this, kind, x, y, value);
  }

  explode(x, y, radius, dmg, opts = {}) {
    return explode(this, x, y, radius, dmg, opts);
  }

  chainFrom(from, jumps, dmg, hits, src = "weapon", rebound = false) {
    return chainFrom(this, from, jumps, dmg, hits, src, rebound);
  }

  updatePBullets(dt) {
    return updatePBullets(this, dt);
  }

  probeHit(bullet, enemy, sx, sy, starSpear) {
    return probeHit(this, bullet, enemy, sx, sy, starSpear);
  }

  home(bullet, dt) {
    return home(this, bullet, dt);
  }

  bulletHit(bullet, enemy) {
    return bulletHit(this, bullet, enemy);
  }

  bulletBurst(bullet, enemy) {
    return bulletBurst(this, bullet, enemy);
  }

  bomblets(x, y, dmg) {
    return bomblets(this, x, y, dmg);
  }

  updateEBullets(dt) {
    return updateEBullets(this, dt);
  }

  shoot(x, y, angle, speed, dmg, opts = {}) {
    return shoot(this, x, y, angle, speed, dmg, opts);
  }

  updateOrbitals(dt) {
    return updateOrbitals(this, dt);
  }

  updateWingman(dt) {
    return updateWingman(this, dt);
  }

  updateTrails(dt) {
    return updateTrails(this, dt);
  }

  updateBeams(dt) {
    return updateBeams(this, dt);
  }

  beam(opts) {
    return beam(this, opts);
  }

  hazard(opts) {
    return hazard(this, opts);
  }

  updateHazards(dt) {
    updateHazards(this, dt);
  }
  shortArc(hazard) {
    return shortArc(this, hazard);
  }

  updatePickups(dt) {
    return updatePickups(this, dt);
  }

  placementReservations() {
    return placementReservations(this);
  }

  enemySpawnReservations() {
    return enemySpawnReservations(this);
  }

  queueEnemySpawn(type, options = {}) {
    return queueEnemySpawn(this, type, options);
  }

  updateMarkers(dt) {
    return updateMarkers(this, dt);
  }

  updateSpawns(dt) {
    return updateSpawns(this, dt);
  }

  sweep() {
    return sweep(this);
  }

  checkWaveEnd() {
    if (this.state === "fight") {
      if (
        this.planIdx >= this.plan.length &&
        !this.bossPending &&
        !this.championPending &&
        this.enemies.length === 0 &&
        this.markers.length === 0 &&
        this.waveT > 1.8
      ) {
        this.state = "cleared";
        this.stateT = 0;
        if (this.waveDmg === 0 && this.wave >= 8) {
          this.flawless++;
        }
        let boss = !!this.bossFor(this.wave);
        if (boss) {
          let player = this.player;
          player.hp = Math.min(this.stats.maxHp, player.hp + this.stats.maxHp * 0.3);
        }
        this.offerBoss = boss;
        this.emit("cleared", { n: this.wave, boss: boss, flawless: this.waveDmg === 0 });
      }
    } else if (this.state === "cleared" && ((this.stateT > 1.2 && this.pickups.length === 0) || this.stateT > 2.7)) {
      for (let pickup of this.pickups) {
        if (pickup.dead) continue;
        if (pickup.kind === "shard") this.shards += pickup.v;
        if (pickup.kind === "heal") this.player.hp = Math.min(this.stats.maxHp, this.player.hp + pickup.v);
      }
      this.pickups.length = 0;
      this.singularities = [];
      resetBossCards(this);
      if (this.isFinalWave()) {
        this.state = "victory";
        this.stateT = 0;
        this.emit("victory");
      } else {
        this.beginChoice();
      }
    }
  }
  startBiomeEvent(id, wave) {
    startBiomeEvent(this, id, wave);
  }
};

export { World, rlStep };
