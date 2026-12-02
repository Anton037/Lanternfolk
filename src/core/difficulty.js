// 3.0.0: the Endless difficulty curve beyond the 42-wave expedition. One place for the numbers that make a long run
// (Endless) keep getting harder, so that the rest of the code only asks "how much".

import { RUN_WAVES } from "../data/biomes.js";

// Burst cap: an enemy can lose at most this fraction of its maximum hull within BURST_WINDOW seconds, no
// matter how many shots, pierces, explosions and chain jumps land.
const BURST_WINDOW = 0.25,
  BURST_FROM = RUN_WAVES + 18,
  BURST_FLOOR = 0.28;
function burstFraction(wave) {
  if (wave < BURST_FROM) return 1;
  return Math.max(BURST_FLOOR, 0.97 - 0.005 * (wave - BURST_FROM));
}

// Extra hull for regular enemies in Endless beyond RUN_WAVES + 8.
const ENDLESS_HP_FROM = RUN_WAVES + 8;
function endlessHpBoost(wave) {
  return wave <= ENDLESS_HP_FROM ? 1 : 1 + 0.03 * (wave - ENDLESS_HP_FROM);
}

export { BURST_WINDOW, burstFraction, endlessHpBoost };
