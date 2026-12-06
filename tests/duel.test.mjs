// Contracts of the duel rules (src/rules/duel.js): lamps, costs, charms, the dial, phases and determinism.
import test from "node:test";
import assert from "node:assert/strict";
import {
  createDuel,
  playCard,
  endTurn,
  tend,
  takeEvents,
  makeInstance,
  strikeOf,
  whyNot,
  LANTERN_GLOW,
} from "../src/rules/duel.js";
import { ENCOUNTERS } from "../src/content/encounters.js";
import { CARDS, POOL_IDS } from "../src/content/cards.js";
import { CHARMS } from "../src/content/charms.js";
import { SATCHELS } from "../src/content/satchels.js";
import { autoTurn, smartTurn } from "../src/rules/autoplay.js";
import { forecast } from "../src/rules/forecast.js";

// An opponent that never raises puppets, so a test controls the whole table
const QUIET = { id: "quiet", name: "Quiet", phases: [{ wick: 20, deck: ["fieldMouse"], perTurn: 0, opening: [] }] };

function duel(deck = Array(12).fill("fieldMouse"), foe = QUIET) {
  const s = createDuel({ deck, hearth: 10, foe, seed: 42 });
  takeEvents(s);
  return s;
}
const put = (s, side, lane, id) => (s[side].board[lane] = makeInstance(s, id));
const handCard = (s, id) => {
  s.you.hand.push(makeInstance(s, id));
  return s.you.hand.length - 1;
};

test("every card and charm is well formed", () => {
  for (const id of Object.keys(CARDS)) {
    const c = CARDS[id];
    assert.ok(c.name && c.model, id);
    assert.equal(Object.keys(c.cost).length, 1, id);
    for (const ch of c.charms) assert.ok(CHARMS[ch], `${id} charm ${ch}`);
    assert.ok(c.charms.length <= 2, id);
  }
  assert.ok(POOL_IDS.length >= 55);
  for (const e of Object.values(ENCOUNTERS))
    for (const ph of e.phases)
      for (const id of [...ph.deck, ...(ph.opening || []).map((o) => o.id)]) assert.ok(CARDS[id], `${e.id}: ${id}`);
  for (const sat of Object.values(SATCHELS)) assert.equal(sat.cards.length, 10);
});

test("dawn gives Glow for the lantern plus each lit lamp, and draws a card", () => {
  const s = duel();
  assert.equal(s.turn, 1);
  assert.equal(s.you.glow, LANTERN_GLOW + 2);
  assert.equal(s.you.hand.length, 5);
});

test("an unblocked hit snuffs the lamp in its lane first, then reaches the Hearth", () => {
  const s = duel();
  put(s, "foe", 1, "wildBoar");
  endTurn(s);
  assert.equal(s.you.lamps[1], false);
  assert.equal(s.you.hearth, 10);
  endTurn(s);
  assert.equal(s.you.hearth, 7);
});

test("a hit on an empty opponent lane burns the Wick; Wick at 0 wins", () => {
  const s = duel();
  put(s, "you", 0, "storyBear");
  s.foe.wick = 4;
  endTurn(s);
  assert.equal(s.result, "win");
});

test("costs: Glow, Snuff and Page", () => {
  const s = duel();
  s.you.glow = 1;
  const big = handCard(s, "tinkerBadger");
  assert.equal(whyNot(s, big, 0), "glow");
  const owl = handCard(s, "nightHeron"); // snuff 2
  assert.equal(playCard(s, owl, 0).ok, true);
  assert.equal(s.you.lamps.filter(Boolean).length, 0);
  const crane = handCard(s, "paperCrane"); // page 1
  const before = s.you.hand.length;
  assert.equal(playCard(s, crane, 3).ok, true);
  assert.equal(s.you.hand.length, before - 2);
  assert.equal(s.you.discard.length, 1);
});

test("Lamplighter lights its lane; Tend relights for 2 Glow once per turn", () => {
  const s = duel();
  const moth = handCard(s, "lanternMoth");
  playCard(s, moth, 0);
  assert.equal(s.you.lamps[0], true);
  s.you.lamps[3] = false;
  s.you.glow = 5;
  assert.equal(tend(s, { kind: "relight", lane: 3 }).ok, true);
  assert.equal(s.you.glow, 3);
  assert.equal(tend(s, { kind: "relight", lane: 3 }).reason, "tendUsed");
});

test("Thorny hurts the attacker; Snowcoat ignores the first hit each turn", () => {
  const s = duel();
  put(s, "you", 0, "fieldMouse");
  put(s, "foe", 0, "hedgehog");
  put(s, "you", 1, "storyBear");
  put(s, "foe", 1, "ermine");
  endTurn(s);
  assert.equal(s.you.board[0], null, "mouse fell to thorns and the hedgehog's strike");
  assert.equal(s.foe.board[1].heart, 2, "snowcoat blocked the bear");
});

test("Frostbite makes the struck creature skip its next strike", () => {
  const s = duel();
  put(s, "you", 0, "iceWisp");
  put(s, "foe", 0, "pebbleGolem");
  s.foe.board[0].strike = 2;
  s.you.board[0].heart = 5;
  endTurn(s);
  assert.equal(s.you.board[0].heart, 5);
});

test("Glide slides right after striking; Buried flips up at dawn with +1/+1", () => {
  const s = duel();
  put(s, "you", 0, "snowHare");
  endTurn(s);
  assert.equal(s.you.board[0], null);
  assert.equal(s.you.board[1].id, "snowHare");
  const r = handCard(s, "burrowRabbit");
  s.you.glow = 3;
  playCard(s, r, 3);
  assert.equal(strikeOf(s, "you", 3), 0);
  endTurn(s);
  assert.equal(s.you.board[3].buried, false);
  assert.equal(s.you.board[3].strike, 2);
});

test("Sunlit and Moonlit follow the dial: three turns of day, three of night", () => {
  const s = duel();
  put(s, "you", 0, "butterfly");
  put(s, "you", 1, "snowyOwlet");
  assert.equal(strikeOf(s, "you", 0), 3);
  assert.equal(strikeOf(s, "you", 1), 1);
  s.dial = 3;
  assert.equal(strikeOf(s, "you", 0), 2);
  assert.equal(strikeOf(s, "you", 1), 2);
});

test("Swarm counts kin on the same row; Mirage dodges the first strike", () => {
  const s = duel();
  put(s, "you", 0, "busyBee");
  put(s, "you", 1, "busyBee");
  put(s, "you", 2, "bumbleBee");
  assert.equal(strikeOf(s, "you", 0), 3);
  put(s, "foe", 3, "pebbleGolem");
  s.foe.board[3].charms.push("mirage");
  put(s, "you", 3, "storyBear");
  endTurn(s);
  assert.equal(s.foe.board[3].heart, 5);
});

test("drawing from an empty deck costs 1 Hearth", () => {
  const s = duel(["fieldMouse"]);
  assert.equal(s.you.deck.length, 0);
  assert.equal(s.you.hearth, 9, "the first dawn found a blank page");
  endTurn(s);
  assert.equal(s.you.hearth, 8);
});

test("Guardian duels change phase when the first Wick burns out", () => {
  const s = createDuel({ deck: SATCHELS.lamplighter.cards, foe: ENCOUNTERS.blossomStag, seed: 3 });
  s.foe.wick = 1;
  put(s, "you", 3, "storyBear");
  s.foe.board[3] = null;
  endTurn(s);
  assert.equal(s.foe.phaseIndex, 1);
  assert.equal(s.foe.wick > 5, true);
  assert.ok(takeEvents(s).some((e) => e.t === "phase"));
});

test("the same seed and moves give the same duel, and the state survives JSON", () => {
  const run = () => {
    const s = createDuel({ deck: SATCHELS.lamplighter.cards, foe: ENCOUNTERS.meadowHedge, seed: 99 });
    for (let i = 0; i < 30 && !s.result; i++) autoTurn(s);
    return s;
  };
  const a = run(),
    b = run();
  assert.equal(a.result, b.result);
  assert.equal(a.turn, b.turn);
  const c = JSON.parse(JSON.stringify(a));
  assert.deepEqual(c.you.lamps, a.you.lamps);
});

test("every encounter finishes, and a planning Keeper beats ordinary duels most of the time", () => {
  // the Keeper reaches the second land with a few of the first land's folk in the deck (as in tools/sim.js)
  const built = [...SATCHELS.lamplighter.cards, "bumbleBee", "orchardDoe", "hedgehog", "thistleKnight"];
  let wins = 0;
  for (const enc of Object.values(ENCOUNTERS)) {
    for (let g = 0; g < 3; g++) {
      const deck = enc.land === "blossomMeadow" ? SATCHELS.lamplighter.cards : built;
      const s = createDuel({ deck, foe: enc, seed: 11 + g });
      let n = 0;
      let r = 0.5;
      while (!s.result && n++ < 80) smartTurn(s, 16, () => (r = (r * 9301 + 49297) % 233280) / 233280);
      assert.ok(s.result, `${enc.id} ended`);
      if (enc.kind === "duel" && s.result === "win") wins++;
    }
  }
  assert.ok(wins >= 16, `ordinary duel wins: ${wins}/24`);
});

test("the forecast tells what ending the turn will do, without touching the duel", () => {
  const s = duel();
  put(s, "foe", 1, "wildBoar"); // lamp 1 is lit: the boar snuffs it
  put(s, "foe", 0, "wildBoar"); // lamp 0 is dark: the boar reaches the Hearth
  put(s, "you", 3, "wildBoar"); // nothing faces it: it burns the Wick
  const before = JSON.stringify(s);
  const fc = forecast(s);
  assert.equal(JSON.stringify(s), before, "the real duel is untouched");
  const boar = strikeOf(s, "foe", 0);
  assert.deepEqual(fc.lanes[1], { lamp: true, hearth: 0 });
  assert.deepEqual(fc.lanes[0], { lamp: false, hearth: boar });
  assert.equal(fc.lanes[2], null);
  assert.equal(fc.wick, strikeOf(s, "you", 3));
  assert.equal(fc.wickOut, false);
  // and the turn plays out as told
  const wick = s.foe.wick,
    hearth = s.you.hearth;
  endTurn(s);
  assert.equal(s.foe.wick, wick - fc.wick);
  assert.equal(s.you.hearth, hearth - boar);
  assert.equal(s.you.lamps[1], false);
  // no forecast while the Wayfarer plays or once the duel is over
  s.result = "win";
  assert.equal(forecast(s), null);
});

test("the forecast only calls the Wick out when the last phase's Wick goes out", () => {
  const twoPhase = {
    id: "twoPhase",
    name: "Two phases",
    phases: [
      { wick: 1, deck: ["fieldMouse"], perTurn: 0, opening: [] },
      { wick: 20, deck: ["fieldMouse"], perTurn: 0, opening: [] },
    ],
  };
  const s = duel(undefined, twoPhase);
  put(s, "you", 3, "wildBoar");
  assert.equal(forecast(s).wickOut, false, "the first Wick going out wakes the second phase");
  const last = duel(undefined, { ...QUIET, phases: [{ ...QUIET.phases[0], wick: 1 }] });
  put(last, "you", 3, "wildBoar");
  assert.equal(forecast(last).wickOut, true);
});
