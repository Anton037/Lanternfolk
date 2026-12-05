// Small seeded random numbers (mulberry32). State is a plain number so it saves with the duel.
export function nextRandom(state) {
  let t = (state.seed = (state.seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randInt = (state, n) => Math.floor(nextRandom(state) * n);

export function shuffle(state, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = randInt(state, i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
