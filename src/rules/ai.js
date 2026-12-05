// The opponent's planning: which lane each new puppet takes. Readable, a little greedy, never random noise only.
// It likes lanes that put out a lit lamp, lanes where it can win a trade, and lanes that block a strong attacker.
const LANES = 4;

function strikeGuess(card) {
  return card.strike + (card.charms.includes("sunlit") || card.charms.includes("moonlit") ? 0.5 : 0);
}

function laneScore(state, card, lane) {
  const you = state.you;
  const mine = you.board[lane];
  const s = strikeGuess(card);
  let score = 0;
  if (!mine) {
    // an open lane: a lit lamp goes out (costs the Keeper income), a dark one reaches the Hearth
    if (s > 0) score += you.lamps[lane] ? 3 + s * 0.3 : 2 + s * 0.6;
  } else {
    if (s >= mine.heart && !mine.charms.includes("snowcoat")) score += 2.5 + mine.strike * 0.4;
    else score += Math.min(s, mine.heart) * 0.4;
    // blocking a strong attacker protects the Wick
    score += mine.strike * 0.9;
    if (mine.strike >= card.heart && !card.charms.includes("snowcoat")) score -= 1.6;
    if (mine.charms.includes("thorny")) score -= 0.5;
  }
  return score;
}

/** Choose lanes for the cards the opponent drew this turn. Returns one lane (or null) per card. */
export function planPuppets(state, cards, random) {
  const foe = state.foe;
  const taken = new Set();
  for (let l = 0; l < LANES; l++) if (foe.queue[l]) taken.add(l);
  return cards.map((card) => {
    let best = null,
      bestScore = -Infinity;
    for (let l = 0; l < LANES; l++) {
      if (taken.has(l)) continue;
      // a puppet waits above an occupied slot, so prefer lanes that will be free
      const occupied = !!foe.board[l];
      const score = laneScore(state, card, l) - (occupied ? 2.2 : 0) + random(state) * 0.6;
      if (score > bestScore) {
        bestScore = score;
        best = l;
      }
    }
    if (best != null) taken.add(best);
    return best;
  });
}
