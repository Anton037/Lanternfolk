// What a finished run earns and records: the shard payout (with its rows for the results screen), lifetime
// stats, the next Hard level unlock and the run history entry. Pure save bookkeeping, no DOM.
import { RUN_WAVES } from "../data/biomes.js";
import { threatMods, threatLevels } from "../data/progression.js";
import { rlRecordRun } from "./save.js";
import { logError } from "./error-log.js";
import { bossMedal, bossPar } from "./medals.js";
import { bossDefs } from "../data/enemies.js";

export function settleRun(save, world, win, abandoned) {
  const stats = save.stats;
  let mods = threatMods(world.threat),
    salvage = 1 + 0.1 * (save.workshop.extraShards || 0),
    collected = world.shards,
    bonus = win ? Math.round(collected * 0.25) : 0,
    total = Math.round((collected + bonus) * mods.shards * salvage),
    rows = [["Collected", collected]];
  if (bonus) {
    rows.push(["Clear bonus +25%", "+" + bonus]);
  }
  if (world.threat > 0) {
    rows.push([threatLevels[world.threat].name, `\xD7${mods.shards.toFixed(2)}`]);
  }
  if (salvage > 1) {
    rows.push(["Extra Shards", `\xD7${salvage.toFixed(1)}`]);
  }
  let unlocks = [],
    wave = win && !world.endless ? RUN_WAVES : world.wave,
    best = wave > stats.bestWave,
    fastest = win && !world.endless && world.time > 0 && (stats.bestTime <= 0 || world.time < stats.bestTime);
  stats.bestWave = Math.max(stats.bestWave, wave);
  if (fastest) {
    stats.bestTime = world.time;
  }
  stats.bestBy[world.weapon] = Math.max(stats.bestBy[world.weapon] || 0, wave);
  stats.kills += world.kills;
  stats.playTime += world.time;
  stats.shardsEarned += total;
  stats.legendaries += world.legendaries;
  stats.flawless += world.flawless;
  stats.evolved += world.evolved;
  stats.bestCombo = Math.max(stats.bestCombo, world.bestCombo);
  for (let bossId of world.bossKills) stats.bosses[bossId] = (stats.bosses[bossId] || 0) + 1;
  if (win && !world.endless) {
    stats.clears++;
    stats.clearsBy[world.weapon] = (stats.clearsBy[world.weapon] || 0) + 1;
    stats.hardBy[world.weapon] = Math.max(stats.hardBy[world.weapon] ?? 0, world.threat);
    stats.bestClearThreat = Math.max(stats.bestClearThreat, world.threat);
    if (world.threat >= save.threatMax && save.threatMax < 5) {
      save.threatMax = world.threat + 1;
      unlocks.push(`${threatLevels[save.threatMax].name} unlocked`);
    }
  } else {
    stats.deaths += abandoned ? 0 : 1;
  }
  save.shards += total;
  save.run = null;
  try {
    rlRecordRun(save, world, total, !!win, !!abandoned);
  } catch (err) {
    logError("history", err);
  }
  return { rows, total, unlocks, wave, best, fastest };
}

/* Keeps the best medal per boss in the save and lists this one for the results screen. Returns null when the
   kill earned no medal; `better` says whether the save changed. */
export function recordBossMedal(save, world, ev) {
  const def = bossDefs[ev.id];
  if (!def) return null;
  const scale = threatMods(world.threat).boss,
    medal = bossMedal(ev.id, ev.secs, ev.damage, world.stats.maxHp, scale);
  if (!medal) return null;
  const medals = (save.stats.medals = save.stats.medals || {}),
    old = medals[ev.id],
    better = !old || medal > old.medal || (medal === old.medal && ev.secs < old.secs);
  if (better) medals[ev.id] = { medal, secs: Math.round(ev.secs * 10) / 10, damage: Math.round(ev.damage) };
  // The end screen lists every medal of the run with its par time
  world.runMedals.push({
    id: ev.id,
    name: def.name,
    medal,
    secs: Math.round(ev.secs),
    par: Math.round(bossPar(ev.id, scale)),
  });
  return { medal, better, old, name: def.name };
}
