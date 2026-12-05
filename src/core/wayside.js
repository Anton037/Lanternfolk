// Wayside encounters (data/keepsakes.js): once in every area, after the craft choice of one middle wave, someone
// waits by the road inside the arena before the next wave. The Keeper walks over to talk (an offer opens) or walks on.
// Everything here is seeded, so a resumed run meets the same visitor with the same offer.
import { makeRng, hashString } from "./util.js";
import { WAVES_PER_BIOME } from "../data/biomes.js";
import { KEEPSAKES, KEEPSAKE_IDS, MAX_KEEPSAKES, SHRINE_BURDENS } from "../data/keepsakes.js";

const KINDS = ["tinker", "shrine", "sprite"];
export const TALK_RADIUS = 1.8;

// The local wave (3, 4 or 5 of the area) after whose craft choice this area's visitor waits, and who it is
export function waysidePlan(seed, cycle) {
  const rng = makeRng(hashString(`${seed}:wayside:${cycle}`));
  return { local: 3 + Math.floor(rng.next() * 3), kind: KINDS[Math.floor(rng.next() * KINDS.length)] };
}

// Is a visitor waiting after the craft choice of `wave`? Only in the middle of an area (never before a Guardian),
// and only once per area.
export function waysideAfter(world, wave) {
  if (wave % WAVES_PER_BIOME === 0) return null;
  const cycle = Math.floor((wave - 1) / WAVES_PER_BIOME),
    local = wave - cycle * WAVES_PER_BIOME,
    plan = waysidePlan(world.seed, cycle);
  if (local !== plan.local || world.waysideMet.includes(cycle)) return null;
  return { cycle, kind: plan.kind };
}

// What the visitor offers. Tinker: two keepsakes for run shards; shrine: one keepsake for a burden;
// sprite: rest (heal) or a spark (Fire Burst and a reroll).
export function waysideOffer(world, cycle, kind) {
  const rng = makeRng(hashString(`${world.seed}:wayside-offer:${cycle}`)),
    land = world.biomeFor(cycle * WAVES_PER_BIOME + 1).id,
    owned = new Set(world.keep),
    free = KEEPSAKE_IDS.filter((id) => !owned.has(id)),
    local = free.filter((id) => KEEPSAKES[id].land === land),
    other = free.filter((id) => KEEPSAKES[id].land !== land);
  const pick = (list) => (list.length ? list.splice(Math.floor(rng.next() * list.length), 1)[0] : null);
  const full = world.keep.length >= MAX_KEEPSAKES;
  if (kind === "tinker") {
    const goods = full ? [] : [pick(local) || pick(other), pick(local) || pick(other)].filter(Boolean);
    return { kind, goods, cost: 20 + world.wave };
  }
  if (kind === "shrine") {
    const burdens = Object.keys(SHRINE_BURDENS);
    return {
      kind,
      goods: full ? [] : [pick(local) || pick(other)].filter(Boolean),
      burden: burdens[Math.floor(rng.next() * burdens.length)],
    };
  }
  return { kind: "sprite", heal: 0.5 };
}

// Where the visitor stands: open ground a few metres from the Keeper, toward the middle of the arena
export function waysideSpot(world) {
  const arena = world.arena,
    p = world.player,
    turn = hashString(`${world.seed}:wayside-spot:${world.wave}`) / 683565275;
  const toward = Math.atan2(-p.y, -p.x);
  for (const reach of [5, 4, 6, 3.5, 7]) {
    for (let i = 0; i < 12; i++) {
      const a = toward + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.42 + turn * 0.1;
      const x = p.x + Math.cos(a) * reach,
        y = p.y + Math.sin(a) * reach;
      if (arena.clearForPlacement(x, y, 1.1)) return { x, y };
    }
  }
  return arena.nearbyPoint(0, 0, 1.1, 6, []) || { x: 0, y: -3 };
}

// The offer is answered: "a" / "b" (tinker goods, shrine keepsake, sprite rest / spark). Returns what happened.
export function answerWayside(world, choice) {
  const w = world.wayside;
  if (!w || !w.offer) return null;
  const offer = w.offer;
  if (offer.kind === "tinker") {
    const id = offer.goods[choice === "b" ? 1 : 0];
    if (!id || world.shards < offer.cost) return null;
    world.shards -= offer.cost;
    world.addKeepsake(id);
    return { took: id };
  }
  if (offer.kind === "shrine") {
    const id = offer.goods[0];
    if (!id) return null;
    world.addKeepsake(id);
    if (offer.burden === "wound") world.player.hp = Math.max(1, world.player.hp * 0.7);
    else world.burden = { kind: offer.burden, waves: 2 };
    return { took: id, burden: offer.burden };
  }
  if (choice === "b") {
    world.player.fireBurst = 100;
    world.rerolls++;
    return { spark: true };
  }
  const before = world.player.hp;
  world.player.hp = Math.min(world.stats.maxHp, world.player.hp + world.stats.maxHp * offer.heal);
  return { heal: Math.round(world.player.hp - before) };
}
