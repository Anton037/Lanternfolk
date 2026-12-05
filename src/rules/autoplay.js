// A simple, decent Keeper that plays a whole turn on its own. Used by the balance simulator (tools/sim.js),
// tests, and the dev panel's "play for me" button. It is deliberately greedy, not clever: real players
// should beat it, so the numbers it produces are a floor for difficulty tuning.
import { LANES, whyNot, playCard, tend, endTurn, strikeOf, RELIGHT_COST } from "./duel.js";

function laneValue(state, lane, card) {
  const foe = state.foe;
  const threat = foe.board[lane] ? strikeOf(state, "foe", lane) : 0;
  const incoming = foe.queue[lane] ? foe.queue[lane].strike : 0;
  let v = 0;
  v += (threat + incoming) * 1.4; // block what is coming
  if (state.you.lamps[lane]) v += threat + incoming > 0 ? 2 : 0.4; // protect lit lamps
  if (!foe.board[lane])
    v += card.strike * 1.1; // free hits on the Wick
  else if (card.strike >= foe.board[lane].heart) v += 2.2;
  return v;
}

/** Play one full Keeper turn and end it. Returns the number of cards played. */
export function autoTurn(state) {
  let played = 0;
  // keep the economy alive: relight first when two or more lamps are dark
  if (state.you.lamps.filter((l) => !l).length >= 2 && state.you.glow >= RELIGHT_COST + 1) {
    const dark = [1, 2, 0, 3].find((l) => !state.you.lamps[l] && !state.foe.frozen.includes(l));
    if (dark != null) tend(state, { kind: "relight", lane: dark });
  }
  for (let guard = 0; guard < 12 && !state.result; guard++) {
    let best = null;
    state.you.hand.forEach((card, hi) => {
      if (card.cost.snuff && state.you.lamps.filter(Boolean).length <= card.cost.snuff) return;
      for (let lane = 0; lane < LANES; lane++) {
        if (whyNot(state, hi, lane)) continue;
        const v = laneValue(state, lane, card) + card.strike + card.heart * 0.6;
        if (!best || v > best.v) best = { hi, lane, v };
      }
    });
    if (!best) break;
    playCard(state, best.hi, best.lane);
    played++;
  }
  if (!state.result && !state.tendUsed && state.you.glow >= RELIGHT_COST) {
    const dark = [1, 2, 0, 3].find((l) => !state.you.lamps[l] && state.you.board[l] == null);
    const any = dark ?? [1, 2, 0, 3].find((l) => !state.you.lamps[l]);
    if (any != null) tend(state, { kind: "relight", lane: any });
  }
  if (!state.result) endTurn(state);
  return played;
}

// ---------- a stronger player: tries many turn plans on copies of the table and keeps the best ----------
function evaluate(s) {
  if (s.result === "win") return 1e6 + s.you.hearth * 100;
  if (s.result === "lose") return -1e6;
  let v = s.you.hearth * 3.2 + s.you.lamps.filter(Boolean).length * 2.4 - s.foe.wick * 2.6 - s.foe.phaseIndex * -30;
  for (const c of s.you.board) if (c) v += c.strike * 1.1 + c.heart * 0.6;
  for (const c of s.foe.board) if (c) v -= c.strike * 1.3 + c.heart * 0.45;
  for (const c of s.foe.queue) if (c) v -= c.strike * 0.6;
  v += s.you.hand.length * 0.5;
  return v;
}

function legalMoves(s) {
  const moves = [];
  s.you.hand.forEach((card, hi) => {
    for (let lane = 0; lane < LANES; lane++) if (!whyNot(s, hi, lane)) moves.push({ k: "play", hi, lane });
  });
  if (!s.tendUsed && s.you.glow >= RELIGHT_COST)
    for (let l = 0; l < LANES; l++)
      if (!s.you.lamps[l] && !s.foe.frozen.includes(l)) moves.push({ k: "relight", lane: l });
  return moves;
}

function applyMove(s, m) {
  if (m.k === "play") playCard(s, m.hi, m.lane);
  else tend(s, { kind: "relight", lane: m.lane });
}

const clone = (s) => {
  const c = JSON.parse(JSON.stringify(s));
  c.events = [];
  return c;
};

/** Plan and play the Keeper's turn by sampling `tries` random plans and keeping the best outcome. */
export function smartTurn(state, tries = 48, rand = Math.random) {
  let best = null,
    bestV = -Infinity;
  for (let t = 0; t < tries; t++) {
    const s = clone(state);
    const plan = [];
    for (let step = 0; step < 8; step++) {
      const moves = legalMoves(s);
      if (!moves.length || (step > 0 && rand() < 0.12)) break;
      const m = moves[Math.floor(rand() * moves.length)];
      plan.push(m);
      applyMove(s, m);
    }
    endTurn(s);
    const v = evaluate(s);
    if (v > bestV) {
      bestV = v;
      best = plan;
    }
  }
  for (const m of best || []) applyMove(state, m);
  endTurn(state);
}
