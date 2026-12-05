// The duel: Lanternfolk's table game as pure, deterministic rules. No DOM, no WebGL.
// The state is plain JSON (it saves as it is). Every change is also pushed to state.events,
// which the 3D table (src/table) drains and plays back as animation and sound.
//
// The table: 4 lanes. The Keeper's row has a lamp behind each lane; the opponent's row has a puppet screen
// above it showing next turn's arrivals. Lit lamps give Glow at dawn. An unblocked hit on the Keeper's side
// snuffs the lamp in that lane (the whole hit is spent on it); a hit on a dark lane goes to the Hearth.
// A hit on an empty opponent lane burns their Wick. The dial turns: 3 turns of day, 3 of night.
import { CARDS } from "../content/cards.js";
import { GUARDIAN_RULES } from "./guardian-rules.js";
import { nextRandom, randInt, shuffle } from "./rng.js";
import { planPuppets } from "./ai.js";

export const LANES = 4;
export const HAND_LIMIT = 7;
export const RELIGHT_COST = 2;
export const HUSH_TURN = 12;
export const OPENING_HAND = 4;
// The Keeper's own lantern always gives this much Glow, on top of the lit lamps
export const LANTERN_GLOW = 1;

const YOU = "you",
  FOE = "foe";

let uidCounter = 1;

/** A card on the table or in a hand: the printed card plus what happened to it this duel. */
export function makeInstance(state, entry) {
  const id = typeof entry === "string" ? entry : entry.id;
  const def = CARDS[id];
  if (!def) throw new Error(`Unknown card ${id}`);
  const extraCharms = typeof entry === "string" ? [] : entry.charms || [];
  const told = typeof entry === "string" ? false : !!entry.told;
  const charms = [...new Set([...def.charms, ...extraCharms])].slice(0, 3);
  const inst = {
    uid: state ? state.nextUid++ : uidCounter++,
    id,
    strike: def.strike + (told ? 1 : 0),
    heart: def.heart + (told ? 1 : 0),
    maxHeart: def.heart + (told ? 1 : 0),
    charms,
    kin: def.kin,
    special: def.special,
    cost: { ...def.cost },
    told,
    skip: 0,
    burn: 0,
    buried: false,
    mirageUsed: false,
    coatUsed: false,
  };
  return inst;
}

const has = (card, charm) => !!card && card.charms.includes(charm);
export const isNight = (state) => state.dial >= 3;
const emit = (state, e) => state.events.push(e);
const sideOf = (state, side) => (side === YOU ? state.you : state.foe);
const other = (side) => (side === YOU ? FOE : YOU);

/** Start a duel. deck: card ids or { id, charms, told } entries; foe: an encounter from content/encounters.js. */
export function createDuel({ deck, hearth = 10, foe, seed = 1, lamps = [false, true, true, false], lantern = null }) {
  const state = {
    seed: seed | 0 || 1,
    nextUid: 1,
    turn: 0,
    dial: 0,
    phase: "you",
    result: null,
    lantern,
    tendUsed: false,
    events: [],
    you: {
      hearth,
      lamps: lamps.slice(0, LANES),
      glow: 0,
      deck: [],
      hand: [],
      discard: [],
      board: Array(LANES).fill(null),
    },
    foe: {
      encounter: foe.id,
      name: foe.name,
      guardian: foe.guardian || null,
      phaseIndex: 0,
      phases: foe.phases.map((p) => ({ ...p })),
      wick: foe.phases[0].wick,
      wickMax: foe.phases[0].wick,
      deck: [],
      board: Array(LANES).fill(null),
      queue: Array(LANES).fill(null),
      marks: [],
      frozen: [],
      plans: 0,
    },
  };
  state.you.deck = shuffle(
    state,
    deck.map((e) => makeInstance(state, e)),
  );
  loadFoePhase(state, 0, true);
  for (let i = 0; i < OPENING_HAND; i++) draw(state, true);
  planFoe(state);
  beginYourTurn(state);
  return state;
}

function loadFoePhase(state, index, opening) {
  const foe = state.foe;
  const ph = foe.phases[index];
  foe.phaseIndex = index;
  foe.wick = ph.wick;
  foe.wickMax = ph.wick;
  foe.deck = ph.deck.map((id) => makeInstance(state, id));
  foe.deckPos = 0;
  if (opening || ph.opening) {
    for (const o of ph.opening || []) {
      if (!foe.board[o.lane]) {
        foe.board[o.lane] = makeInstance(state, o.id);
        emit(state, { t: "step", side: FOE, lane: o.lane, card: foe.board[o.lane] });
      }
    }
  }
}

// ---------- drawing ----------
function draw(state, quiet = false) {
  const you = state.you;
  if (!you.deck.length && quiet) return null;
  if (!you.deck.length) {
    you.hearth -= 1;
    emit(state, { t: "blank", hearth: you.hearth });
    checkEnd(state);
    return null;
  }
  const card = you.deck.shift();
  if (you.hand.length >= HAND_LIMIT) {
    you.discard.push(card);
    emit(state, { t: "overdraw", card });
    return null;
  }
  you.hand.push(card);
  emit(state, { t: "draw", card, quiet });
  return card;
}

function addToHand(state, id) {
  const you = state.you;
  if (you.hand.length >= HAND_LIMIT) return;
  const card = makeInstance(state, id);
  you.hand.push(card);
  emit(state, { t: "gift", card });
}

// ---------- strike numbers ----------
/** The strike a card would make right now, with every charm and table rule applied. */
export function strikeOf(state, side, lane) {
  const card = sideOf(state, side).board[lane];
  if (!card || card.buried) return 0;
  let s = card.strike;
  const night = isNight(state);
  if (has(card, "sunlit") && !night) s += 1;
  if (has(card, "moonlit") && night) s += 1;
  if (has(card, "swarm") && card.kin) {
    const row = sideOf(state, side).board;
    for (let i = 0; i < LANES; i++) if (i !== lane && row[i] && row[i].kin === card.kin && !row[i].buried) s += 1;
  }
  if (has(card, "kindled")) s += state.you.lamps.filter((l) => !l).length;
  const rule = guardianRule(state);
  if (rule?.strikeBonus) s += rule.strikeBonus(state, side, lane, card) || 0;
  return Math.max(0, s);
}

/** Can effects (not strikes) target this card? Shy Light hides it at night while its lamp is dark. */
export function targetable(state, side, lane) {
  const card = sideOf(state, side).board[lane];
  if (!card) return false;
  if (has(card, "shyLight") && isNight(state) && (side === FOE || !state.you.lamps[lane])) return false;
  return true;
}

function guardianRule(state) {
  const g = state.foe.guardian;
  if (!g) return null;
  const ruleId = state.foe.phases[state.foe.phaseIndex]?.rule;
  return GUARDIAN_RULES[ruleId] || null;
}

// ---------- the Keeper's turn ----------
function beginYourTurn(state) {
  if (state.result) return;
  const you = state.you;
  state.turn += 1;
  if (state.turn > 1) {
    state.dial = (state.dial + 1) % 6;
    emit(state, { t: "dial", dial: state.dial, night: isNight(state) });
  }
  state.phase = "you";
  state.tendUsed = false;
  draw(state);
  if (state.result) return;
  // dawn charms on the Keeper's side
  for (let lane = 0; lane < LANES; lane++) {
    const card = you.board[lane];
    if (!card) continue;
    card.coatUsed = false;
    if (card.buried) {
      card.buried = false;
      card.strike += 1;
      card.heart += 1;
      card.maxHeart += 1;
      emit(state, { t: "flip", side: YOU, lane, card });
    }
    if (has(card, "mend")) {
      for (const n of [lane - 1, lane + 1]) {
        const m = you.board[n];
        if (m && m.heart < m.maxHeart) {
          m.heart += 1;
          emit(state, { t: "heal", side: YOU, lane: n, amount: 1, heart: m.heart });
        }
      }
    }
    if (card.special === "dawnBee") addToHand(state, "busyBee");
  }
  for (const card of state.foe.board) if (card) card.coatUsed = false;
  let glow = LANTERN_GLOW + you.lamps.filter(Boolean).length;
  for (const card of you.board) if (has(card, "glowing")) glow += 1;
  if (state.lantern === "emberLantern" && state.turn === 1) glow += 1;
  you.glow = glow;
  emit(state, { t: "dawn", turn: state.turn, glow, night: isNight(state) });
}

/** Why a card can't be played in a lane right now, or null if it can. */
export function whyNot(state, handIndex, lane) {
  if (state.result) return "over";
  if (state.phase !== "you") return "notYourTurn";
  const you = state.you;
  const card = you.hand[handIndex];
  if (!card) return "noCard";
  if (lane < 0 || lane >= LANES) return "noLane";
  if (you.board[lane]) return "occupied";
  const cost = card.cost;
  if (cost.glow != null && you.glow < cost.glow) return "glow";
  if (cost.snuff != null && you.lamps.filter(Boolean).length < cost.snuff) return "lamps";
  if (cost.page != null && you.hand.length - 1 < cost.page) return "pages";
  return null;
}

/** Play a card from hand into an empty lane. choice: { snuff: [lanes], discard: [handIndexes] } */
export function playCard(state, handIndex, lane, choice = {}) {
  const reason = whyNot(state, handIndex, lane);
  if (reason) return { ok: false, reason };
  const you = state.you;
  const card = you.hand[handIndex];
  const cost = card.cost;
  if (cost.glow) {
    you.glow -= cost.glow;
    emit(state, { t: "spend", glow: you.glow, amount: cost.glow });
  }
  if (cost.snuff) {
    let picks = (choice.snuff || []).filter((l) => you.lamps[l]);
    if (picks.length < cost.snuff) {
      // default: put out the lamps furthest from this lane first
      const lit = [0, 1, 2, 3].filter((l) => you.lamps[l] && !picks.includes(l));
      lit.sort((a, b) => Math.abs(b - lane) - Math.abs(a - lane));
      picks = picks.concat(lit).slice(0, cost.snuff);
    }
    for (const l of picks.slice(0, cost.snuff)) setLamp(state, l, false, "snuffCost");
  }
  let discards = [];
  if (cost.page) {
    discards = (choice.discard || []).filter((i) => i !== handIndex && you.hand[i]);
    if (discards.length < cost.page) {
      const rest = you.hand
        .map((c, i) => ({ c, i }))
        .filter(({ i }) => i !== handIndex && !discards.includes(i))
        .sort((a, b) => costValue(a.c) - costValue(b.c));
      discards = discards.concat(rest.map((r) => r.i)).slice(0, cost.page);
    }
  }
  const remove = new Set([handIndex, ...discards.slice(0, cost.page || 0)]);
  const discarded = you.hand.filter((_, i) => remove.has(i) && i !== handIndex);
  you.hand = you.hand.filter((_, i) => !remove.has(i));
  for (const d of discarded) {
    you.discard.push(d);
    emit(state, { t: "discard", card: d });
  }
  placeCard(state, YOU, lane, card);
  return { ok: true };
}

const costValue = (c) => (c.cost.glow ?? 0) + (c.cost.snuff ?? 0) * 2 + (c.cost.page ?? 0) + c.strike + c.heart * 0.5;

function placeCard(state, side, lane, card) {
  const row = sideOf(state, side).board;
  row[lane] = card;
  if (has(card, "buried")) card.buried = true;
  emit(state, { t: "play", side, lane, card });
  if (has(card, "lamplighter") && side === YOU && !state.you.lamps[lane] && !laneFrozen(state, lane))
    setLamp(state, lane, true, "lamplighter");
  if (has(card, "stargazer") && side === YOU) {
    const top = state.you.deck.slice(0, 3);
    top.sort((a, b) => b.strike + b.heart - (a.strike + a.heart));
    state.you.deck.splice(0, top.length, ...top);
    emit(state, { t: "stargaze", cards: top.map((c) => c.id) });
  }
}

function setLamp(state, lane, lit, why) {
  if (state.you.lamps[lane] === lit) return;
  state.you.lamps[lane] = lit;
  emit(state, { t: "lamp", lane, lit, why });
}

export const laneFrozen = (state, lane) => state.foe.frozen.includes(lane);

/** The free Tend action, once per turn: relight a lamp, swap neighbours, or tuck a card and draw. */
export function tend(state, action) {
  if (state.result || state.phase !== "you") return { ok: false, reason: "notYourTurn" };
  if (state.tendUsed) return { ok: false, reason: "tendUsed" };
  const you = state.you;
  if (action.kind === "relight") {
    const l = action.lane;
    if (you.lamps[l]) return { ok: false, reason: "lit" };
    if (laneFrozen(state, l)) return { ok: false, reason: "frozen" };
    if (you.glow < RELIGHT_COST) return { ok: false, reason: "glow" };
    you.glow -= RELIGHT_COST;
    emit(state, { t: "spend", glow: you.glow, amount: RELIGHT_COST });
    setLamp(state, l, true, "tend");
  } else if (action.kind === "swap") {
    const { a, b } = action;
    if (Math.abs(a - b) !== 1 || a < 0 || b < 0 || a >= LANES || b >= LANES)
      return { ok: false, reason: "notNeighbours" };
    if (!you.board[a] && !you.board[b]) return { ok: false, reason: "empty" };
    [you.board[a], you.board[b]] = [you.board[b], you.board[a]];
    emit(state, { t: "swap", side: YOU, a, b });
  } else if (action.kind === "tuck") {
    const card = you.hand[action.hand];
    if (!card) return { ok: false, reason: "noCard" };
    you.hand.splice(action.hand, 1);
    you.deck.push(card);
    emit(state, { t: "tuck", card });
    draw(state);
  } else return { ok: false, reason: "unknown" };
  state.tendUsed = true;
  return { ok: true };
}

// ---------- striking ----------
// Each creature strikes once, left to right by where it stood when the row began (Glide can move it on).
function strikeRow(state, side) {
  const row = sideOf(state, side).board;
  const order = row.slice();
  for (const card of order) {
    if (state.result) return;
    const lane = row.indexOf(card);
    if (card && lane >= 0) strikeLane(state, side, lane);
  }
}

function strikeLane(state, side, lane) {
  const me = sideOf(state, side);
  const card = me.board[lane];
  if (!card || card.buried) return;
  if (side === YOU && laneFrozen(state, lane)) {
    emit(state, { t: "frozenSkip", side, lane });
    return;
  }
  if (card.skip > 0) {
    card.skip -= 1;
    emit(state, { t: "skip", side, lane });
    return;
  }
  const s = strikeOf(state, side, lane);
  if (s <= 0) return;
  const foeSide = other(side);
  const them = sideOf(state, foeSide);
  const target = them.board[lane];
  if (target) {
    if (has(target, "mirage") && !target.mirageUsed) {
      target.mirageUsed = true;
      emit(state, { t: "strike", side, lane, at: "card", amount: 0, miss: true });
    } else {
      emit(state, { t: "strike", side, lane, at: "card", amount: s });
      const dealt = damage(state, foeSide, lane, s, "strike");
      const still = them.board[lane] === target;
      if (still && dealt > 0) {
        if (has(card, "frostbite")) {
          target.skip = Math.max(target.skip, 1);
          emit(state, { t: "chill", side: foeSide, lane });
        }
        if (has(card, "smoulder")) {
          target.burn += 1;
          emit(state, { t: "burn", side: foeSide, lane, burn: target.burn });
        }
      }
      if (has(target, "pollen")) {
        for (const n of [lane - 1, lane + 1])
          if (me.board[n] && targetable(state, side, n)) damage(state, side, n, 1, "pollen");
      }
      if (has(target, "thorny") && me.board[lane] === card) damage(state, side, lane, 1, "thorns");
    }
  } else if (side === YOU) {
    emit(state, { t: "strike", side, lane, at: "wick", amount: s });
    burnWick(state, s);
  } else {
    if (state.you.lamps[lane]) {
      emit(state, { t: "strike", side, lane, at: "lamp", amount: s });
      setLamp(state, lane, false, "hit");
    } else {
      emit(state, { t: "strike", side, lane, at: "hearth", amount: s });
      hurtHearth(state, s);
    }
  }
  if (state.result) return;
  // Glide, and the Ice Crystal's frozen table, slide a creature right after it strikes
  const glide = has(card, "glide") || guardianRule(state)?.iceTable;
  if (glide && me.board[lane] === card) {
    for (let k = 1; k < LANES; k++) {
      const to = (lane + k) % LANES;
      if (!me.board[to]) {
        me.board[to] = card;
        me.board[lane] = null;
        emit(state, { t: "move", side, from: lane, to });
        break;
      }
      if (!has(card, "glide")) break;
      break;
    }
  }
}

function burnWick(state, amount) {
  const foe = state.foe;
  foe.wick = Math.max(0, foe.wick - amount);
  emit(state, { t: "wick", wick: foe.wick, max: foe.wickMax, amount });
  if (foe.wick <= 0) endFoePhase(state);
}

function hurtHearth(state, amount) {
  state.you.hearth -= amount;
  emit(state, { t: "hearth", hearth: state.you.hearth, amount });
  checkEnd(state);
}

/** Damage a creature. Returns the damage that landed (after Snowcoat). */
function damage(state, side, lane, amount, why) {
  const row = sideOf(state, side).board;
  const card = row[lane];
  if (!card || amount <= 0) return 0;
  if (has(card, "snowcoat") && !card.coatUsed) {
    card.coatUsed = true;
    emit(state, { t: "coat", side, lane });
    return 0;
  }
  card.heart -= amount;
  emit(state, { t: "damage", side, lane, amount, heart: card.heart, why });
  if (card.heart <= 0) fall(state, side, lane);
  return amount;
}

function fall(state, side, lane) {
  const me = sideOf(state, side);
  const card = me.board[lane];
  if (!card) return;
  me.board[lane] = null;
  emit(state, { t: "fall", side, lane, card });
  if (side === YOU && !CARDS[card.id].token) state.you.discard.push(card);
  if (has(card, "sprouting")) placeCard(state, side, lane, makeInstance(state, "sprout"));
  if (has(card, "emberHeart") && side === YOU) {
    const dark = [lane, 0, 1, 2, 3].find((l) => !state.you.lamps[l] && !laneFrozen(state, l));
    if (dark != null) setLamp(state, dark, true, "emberHeart");
  }
  if (card.special === "fallBees") {
    if (side === YOU) {
      addToHand(state, "busyBee");
      addToHand(state, "busyBee");
    } else {
      state.foe.deck.splice(state.foe.deckPos, 0, makeInstance(state, "busyBee"), makeInstance(state, "busyBee"));
    }
  }
}

function endFoePhase(state) {
  const foe = state.foe;
  const next = foe.phaseIndex + 1;
  if (next < foe.phases.length) {
    foe.queue = Array(LANES).fill(null);
    foe.marks = [];
    foe.frozen = [];
    loadFoePhase(state, next, false);
    emit(state, { t: "phase", index: next, wick: foe.wick, rule: foe.phases[next].rule });
    for (const o of foe.phases[next].opening || []) {
      if (!foe.board[o.lane]) {
        foe.board[o.lane] = makeInstance(state, o.id);
        emit(state, { t: "step", side: FOE, lane: o.lane, card: foe.board[o.lane] });
      }
    }
  } else {
    state.result = "win";
    state.phase = "over";
    emit(state, { t: "win" });
  }
}

function checkEnd(state) {
  if (state.result) return;
  if (state.you.hearth <= 0) {
    state.result = "lose";
    state.phase = "over";
    emit(state, { t: "lose" });
  }
}

// ---------- the opponent's turn ----------
/** End the Keeper's turn: the Keeper's creatures strike, then the opponent's whole turn runs. */
export function endTurn(state) {
  if (state.result || state.phase !== "you") return { ok: false };
  state.phase = "strike";
  emit(state, { t: "endTurn" });
  strikeRow(state, YOU);
  if (state.result) return { ok: true };
  foeTurn(state);
  if (!state.result) beginYourTurn(state);
  return { ok: true };
}

function foeTurn(state) {
  state.phase = "foe";
  const foe = state.foe;
  emit(state, { t: "foeTurn" });
  // puppets step down from the screen into free slots
  for (let lane = 0; lane < LANES; lane++) {
    const q = foe.queue[lane];
    if (q && !foe.board[lane]) {
      foe.queue[lane] = null;
      placeCard(state, FOE, lane, q);
      emit(state, { t: "step", side: FOE, lane, card: q });
    }
  }
  const rule = guardianRule(state);
  if (rule?.beforeStrike) rule.beforeStrike(state, ruleApi);
  if (state.result) return;
  strikeRow(state, FOE);
  if (state.result) return;
  dusk(state);
  if (state.result) return;
  planFoe(state);
}

function dusk(state) {
  const night = isNight(state);
  emit(state, { t: "dusk", night });
  for (const side of [YOU, FOE]) {
    const me = sideOf(state, side);
    for (let lane = 0; lane < LANES; lane++) {
      const card = me.board[lane];
      if (!card) continue;
      if (card.burn > 0) {
        emit(state, { t: "burnTick", side, lane, amount: card.burn });
        damage(state, side, lane, card.burn, "burn");
      }
    }
    for (let lane = 0; lane < LANES; lane++) {
      const card = me.board[lane];
      if (!card) continue;
      if (card.special === "chill") {
        const o = other(side);
        if (sideOf(state, o).board[lane] && targetable(state, o, lane)) {
          sideOf(state, o).board[lane].skip = Math.max(1, sideOf(state, o).board[lane].skip);
          emit(state, { t: "chill", side: o, lane });
        }
      }
      // Echo works at nightfall: the dusk that turns the dial to night
      if (has(card, "echo") && state.dial === 2) {
        for (const n of [lane - 1, lane + 1]) {
          if (n >= 0 && n < LANES && !me.board[n]) {
            placeCard(state, side, n, makeInstance(state, "echoShade"));
            break;
          }
        }
      }
    }
  }
  // the Hush creeps in on long duels
  if (state.turn >= HUSH_TURN) {
    const lit = [0, 1, 2, 3].filter((l) => state.you.lamps[l]);
    if (lit.length) setLamp(state, lit[randInt(state, lit.length)], false, "hush");
    emit(state, { t: "hush" });
    burnWick(state, 1);
  }
}

function planFoe(state) {
  const foe = state.foe;
  const ph = foe.phases[foe.phaseIndex];
  foe.plans += 1;
  const perTurn = Array.isArray(ph.perTurn)
    ? (ph.perTurn[foe.plans - 1] ?? ph.perTurn[ph.perTurn.length - 1])
    : ph.perTurn;
  const picks = [];
  for (let i = 0; i < perTurn; i++) {
    if (!foe.deck.length) break;
    if (foe.deckPos >= foe.deck.length) {
      // the opponent's deck cycles: a shuffled fresh copy, so long duels never run dry
      foe.deck = shuffle(
        state,
        foe.deck.map((c) => makeInstance(state, c.id)),
      );
      foe.deckPos = 0;
    }
    picks.push(foe.deck[foe.deckPos++]);
  }
  const lanes = planPuppets(state, picks, nextRandom);
  picks.forEach((card, i) => {
    const lane = lanes[i];
    if (lane == null) {
      foe.deckPos = Math.max(0, foe.deckPos - 1);
      return;
    }
    foe.queue[lane] = card;
    emit(state, { t: "puppet", lane, card });
  });
  const rule = guardianRule(state);
  if (rule?.afterPlan) rule.afterPlan(state, ruleApi);
}

// What Guardian rules may do (src/rules/guardian-rules.js)
const ruleApi = {
  emit,
  damage,
  fall,
  setLamp,
  targetable,
  strikeOf,
  randInt,
  hurtHearth,
  placeCard,
  makeInstance,
};

/** Hand the events produced since the last call to the table view. */
export function takeEvents(state) {
  const out = state.events;
  state.events = [];
  return out;
}
