// Wave planning: strictly per-biome spawn plans and upgrade offers.

import { enemyDefs, spawnWeights, heavyEnemies } from "../data/enemies.js";
import { clamp, weightedPick } from "./util.js";
import { rarityWeights, bossRarityWeights, upgradeList } from "../data/upgrades.js";
import { RL_BIOME_INFO, WAVES_PER_BIOME, RUN_WAVES } from "../data/biomes.js";

// Cards that do nothing for the active weapon are excluded from offers.
function deadForWeapon(id, weapon, owned) {
  if (weapon === "ringBlade") return id === "bounceShot" || id === "pierce";
  if (weapon === "starSpear") return id === "pierce" && (owned.starLance || 0) > 0;
  return false;
}

// Dampened rarity pool weighting so larger Rare/Epic pools never dilute individual card weights below Legendaries.
function rollUpgradeOffer(rng, owned, wave, hpFrac, count, boss, exclude = [], weapon = null, banned = []) {
  const pool = upgradeList.filter(
      (upgrade) =>
        !(
          upgrade.evo ||
          banned.includes(upgrade.id) ||
          upgrade.boss ||
          deadForWeapon(upgrade.id, weapon, owned) ||
          (owned[upgrade.id] || 0) >= upgrade.max ||
          (upgrade.id === "heal" && hpFrac > 0.7) ||
          (boss && upgrade.rarity < 2)
        ),
    ),
    weightOf = (upgrade) => {
      let weight = (boss ? bossRarityWeights : rarityWeights)[upgrade.rarity] || 1;
      if (!boss) {
        if (upgrade.rarity === 3) weight += wave * 0.25;
        if (upgrade.rarity === 4) weight += wave * 0.12;
      }
      if (upgrade.id === "heal") {
        weight *= hpFrac < 0.35 ? 3 : 1.2;
      }
      if (exclude.includes(upgrade.id)) {
        weight *= 0.05;
      }
      // Square-root pool-size dampening prevents large Rare/Epic pools from dropping below Legendary per-card weight
      return weight / Math.sqrt(Math.max(1, countRarity(pool, upgrade.rarity)));
    },
    picks = [],
    evos = upgradeList.filter(
      (upgrade) =>
        upgrade.evo &&
        !owned[upgrade.id] &&
        !banned.includes(upgrade.id) &&
        (!upgrade.weapon || upgrade.weapon === weapon) &&
        Object.entries(upgrade.evo).every(([id, need]) => (owned[id] || 0) >= need),
    );
  if (evos.length) {
    const weights = evos.map((upgrade) => (upgrade.weapon ? 3 : 1) * (exclude.includes(upgrade.id) ? 0.05 : 1));
    picks.push(weightedPick(rng, evos, weights).id);
  }
  const left = pool.slice();
  for (; picks.length < count && left.length;) {
    let total = 0;
    for (const upgrade of left) total += weightOf(upgrade);
    let roll = rng.next() * total,
      pick = left[left.length - 1];
    for (const upgrade of left) {
      roll -= weightOf(upgrade);
      if (roll <= 0) {
        pick = upgrade;
        break;
      }
    }
    picks.push(pick.id);
    left.splice(left.indexOf(pick), 1);
  }
  // Never offer only Common cards: upgrade the last slot to Rare or higher
  if (!boss && picks.length > 1 && picks.every((id) => upgradeList.find((upgrade) => upgrade.id === id).rarity < 2)) {
    const better = left.filter((upgrade) => upgrade.rarity >= 2);
    let total = 0;
    for (const upgrade of better) total += weightOf(upgrade);
    if (better.length) {
      let roll = rng.next() * total,
        pick = better[better.length - 1];
      for (const upgrade of better) {
        roll -= weightOf(upgrade);
        if (roll <= 0) {
          pick = upgrade;
          break;
        }
      }
      picks[picks.length - 1] = pick.id;
    }
  }
  return picks;
}

function countRarity(list, rarity) {
  let count = 0;
  for (const upgrade of list) {
    if (upgrade.rarity === rarity) count++;
  }
  return count;
}

function waveBudget(wave, tm) {
  const scaled = 1 + (Math.max(1, wave) - 1) * 0.56;
  return (16 + 8 * scaled + 0.3 * scaled * scaled) * tm.budget;
}

function rlBiomeStart(wave) {
  return Math.floor((Math.max(1, wave) - 1) / WAVES_PER_BIOME) * WAVES_PER_BIOME + 1;
}

function rlBiomeLocalWave(wave) {
  return ((Math.max(1, wave) - 1) % WAVES_PER_BIOME) + 1;
}

function rlEnemyFrom(type, biome, wave) {
  const def = enemyDefs[type];
  const info = RL_BIOME_INFO[biome];
  if (!def || !info || !info.enemies.includes(type)) return 999;
  const start = rlBiomeStart(wave);
  if (wave > RUN_WAVES) return start;
  return start + Math.max(0, (def.localFrom || 1) - 1);
}

let RL_BIOME_CUR = "lanternYard";
function set_RL_BIOME_CUR(biomeId) {
  return (RL_BIOME_CUR = biomeId || "lanternYard");
}

function planWave(rng, wave, tm, boss, biomeId = null) {
  const activeBiome = biomeId || RL_BIOME_CUR || "lanternYard";
  const info = RL_BIOME_INFO[activeBiome] || RL_BIOME_INFO.lanternYard;
  const mix = info.mix || {};
  const localWave = wave > RUN_WAVES ? WAVES_PER_BIOME : rlBiomeLocalWave(wave);
  const bossTier = Math.max(0, Math.floor(wave / WAVES_PER_BIOME) - 1);
  let budget = waveBudget(wave, tm) * (boss ? 0.18 + 0.025 * Math.min(6, bossTier) : 1);
  const types = info.enemies.filter(
    (type) => enemyDefs[type] && (enemyDefs[type].localFrom || 1) <= localWave && (!boss || !heavyEnemies[type]),
  );
  const caps = {
      mushroomNest: 1 + Math.floor(wave / 10),
      ironGolem: 2 + Math.floor(wave / 6),
      longshot: 2 + Math.floor(wave / 6),
      sporePod: 3 + Math.floor(wave / 5),
      shieldGuard: 2 + Math.floor(wave / 8),
      bellCannon: 2 + Math.floor(wave / 8),
      blinkBlade: 3 + Math.floor(wave / 6),
      mossHealer: 1 + Math.floor(wave / 12),
      bogHopper: 2 + Math.floor(wave / 7),
      watchTower: 1 + Math.floor(wave / 10),
      wildBoar: 2 + Math.floor(wave / 8),
      mineCart: 2 + Math.floor(wave / 10),
      bombMaker: 2 + Math.floor(wave / 9),
      starGhost: 2 + Math.floor(wave / 10),
      crystalTower: 1 + Math.floor(wave / 11),
      supplyKite: 1 + Math.floor(wave / 12),
      dartSprite: 3 + Math.floor(wave / 7),
      burrowMole: 2 + Math.floor(wave / 10),
      healingStone: 1 + Math.floor(wave / 14),
      starSpider: 2 + Math.floor(wave / 10),
      astralOrb: 1 + Math.floor(wave / 11),
    },
    counts = {},
    spawns = [],
    eliteChance = wave >= WAVES_PER_BIOME + 1 ? 0.035 + 0.004 * wave + tm.elite : 0;
  let tries = 0;
  for (; budget >= 1 && tries++ < 500;) {
    const fits = types.filter((type) => enemyDefs[type].cost <= budget && (counts[type] || 0) < (caps[type] ?? 999));
    if (!fits.length) break;
    const type = weightedPick(
      rng,
      fits,
      fits.map((type) => (spawnWeights[type] || 1) * (mix[type] || 1)),
    );
    counts[type] = (counts[type] || 0) + 1;
    budget -= enemyDefs[type].cost;
    spawns.push({
      type,
      elite: type !== "smallBug" && type !== "lanternMoth" && rng.chance(eliteChance),
    });
  }
  for (let i = spawns.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [spawns[i], spawns[j]] = [spawns[j], spawns[i]];
  }
  const quarter = Math.floor(spawns.length / 4),
    head = spawns.slice(0, quarter),
    tail = spawns.slice(quarter),
    heavyHead = head.filter((spawn) => heavyEnemies[spawn.type] || spawn.elite),
    order = head.filter((spawn) => !(heavyEnemies[spawn.type] || spawn.elite)).concat(tail, heavyHead),
    groups = [],
    groupSize = clamp(4 + Math.floor(wave / 4), 4, 12),
    gap = boss ? 6.1 : Math.max(1.4, 2.85 - wave * 0.035);
  let next = 0;
  for (; next < order.length;) {
    const size = groupSize + rng.int(-1, 1),
      members = [];
    let weight = 0;
    for (; next < order.length && weight < size;) {
      const spawn = order[next++];
      members.push(spawn);
      weight += spawn.type === "smallBug" || spawn.type === "lanternMoth" ? 0.5 : 1;
    }
    groups.push({ gap: gap * rng.range(0.85, 1.15), members });
  }
  return groups;
}

export { planWave, rollUpgradeOffer, set_RL_BIOME_CUR, rlEnemyFrom, rlBiomeStart, rlBiomeLocalWave };
