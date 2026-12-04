// Storybook Omens (Mutators). Hard N awakens N omens during the expedition, one as each new area begins
// (waves 8, 15, 22, 29, 36). In Endless, from wave RUN_WAVES + 1 on, every tenth wave (43, 53, 63 …) awakens or
// strengthens one more. Each omen lasts the rest of the run; the order is shuffled deterministically per seed.

import { makeRng, hashString } from "./util.js";
import { RUN_WAVES, WAVES_PER_BIOME } from "../data/biomes.js";

const MUTATORS = {
    fireBurstFoes: {
      name: "Bursting Enemies",
      desc: "Enemies may burst in a glowing ember ring when felled",
      color: "#e88a4a",
    },
    shielded: {
      name: "Shielded Enemies",
      desc: "Enemies may arrive wrapped in a shimmering ward",
      color: "#8cd4e8",
    },
    hasted: {
      name: "Faster Enemies",
      desc: "Enemies move briskly across the arena",
      color: "#e6c46a",
    },
    armored: {
      name: "Ringing Enemies",
      desc: "Elites and heavy enemies unleash a ringing shockwave at 50% HP",
      color: "#d9a75a",
    },
    barrage: {
      name: "Swift Volleys",
      desc: "Enemy shots fly faster across the arena",
      color: "#e5b878",
    },
  },
  MUTATOR_IDS = Object.keys(MUTATORS),
  MUTATOR_FROM = RUN_WAVES + 1,
  MUTATOR_EVERY = 10,
  MUTATOR_MAX_LEVEL = 3;

/* The waves at which a Hard level awakens its omens: the first wave of areas 2 to threat + 1 */
const hardOmenWaves = (threat) =>
  Array.from({ length: Math.min(threat | 0, MUTATOR_IDS.length) }, (_, k) => 1 + (k + 1) * WAVES_PER_BIOME);

/* The omens in play at `wave` ({ id: level }) and the one gained or raised at this wave (or null) */
function rlMutatorsFor(seed, wave, threat = 0) {
  const mods = {},
    hard = hardOmenWaves(threat).filter((w) => w <= wave),
    endless = wave < MUTATOR_FROM ? 0 : Math.floor((wave - MUTATOR_FROM) / MUTATOR_EVERY) + 1;
  if (!hard.length && !endless) return { mods, gained: null };
  // The empty slot preserves the seeded order used by existing runs with default settings.
  const order = [...MUTATOR_IDS, null],
    rng = makeRng(hashString(seed + ":mutators"));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng.next() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  order.splice(order.indexOf(null), 1);
  const steps = hard.length + endless,
    gainsNow = hard[hard.length - 1] === wave || (endless > 0 && (wave - MUTATOR_FROM) % MUTATOR_EVERY === 0);
  let gained = null;
  for (let n = 0; n < steps; n++) {
    let id;
    if (n < order.length) id = order[n];
    else {
      const open = order.filter((m) => mods[m] < MUTATOR_MAX_LEVEL);
      if (!open.length) break;
      id = open[Math.floor(makeRng(hashString(seed + ":mutator-level:" + n)).next() * open.length)];
    }
    mods[id] = (mods[id] || 0) + 1;
    if (n === steps - 1 && gainsNow) gained = id;
  }
  return { mods, gained };
}

export { MUTATORS, rlMutatorsFor, hardOmenWaves };
