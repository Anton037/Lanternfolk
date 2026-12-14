// The core rules a player relies on: the parry window reflects gold ink, violet can't be parried but slips pass
// through it, refolding keeps your momentum, presses are never lost, ink creatures never strike unseen, and the saves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createGame, STEP } from "../src/game/game.js";
import { shoot } from "../src/game/foes.js";
import { heroCentre } from "../src/game/hero.js";
import { grade, record, loadSave } from "../src/save.js";
import { CHAPTER1 } from "../src/levels/ch1.js";

const idle = { x: 0, down: false, jumpHeld: false, jump: false, act: false, parry: false, dodge: false, form: null };
const run = (G, sec, inp = () => ({})) => {
  for (let i = 0; i < sec / STEP; i++) G.step(STEP, { ...idle, ...inp(G) });
};
const game = () => {
  const G = createGame(CHAPTER1.levels[0], { forms: ["fox", "crane", "hare"] });
  run(G, 0.5); // settle on the ground
  return G;
};
/** A shot flying at the hero from the right, arriving in about `t` seconds. */
const incoming = (G, kind, t = 0.5) => {
  const c = heroCentre(G.hero);
  shoot(G, { x: c.x + 6 * t + 0.6, y: c.y, vx: -6, vy: 0, kind, r: 0.3 });
  return G.shots.at(-1);
};

test("a parry in time reflects gold ink back as the hero's", () => {
  const G = game();
  const s = incoming(G, "gold");
  // open the fan just before it arrives
  run(G, 0.6, (G) => ({ parry: G.t > 0.5 + 0.4 && G.t < 0.5 + 0.45 }));
  assert.equal(G.stats.parries, 1);
  assert.equal(s.owner, "hero");
  assert.equal(G.hero.hp, 5);
});

test("gold ink that isn't parried hurts", () => {
  const G = game();
  incoming(G, "gold");
  run(G, 0.8);
  assert.equal(G.hero.hp, 4);
  assert.equal(G.stats.hits, 1);
});

test("violet ink can't be parried, but a slip lets it pass", () => {
  const G = game();
  incoming(G, "violet");
  run(G, 0.8, (G) => ({ parry: G.t > 0.85 && G.t < 0.9 }));
  assert.equal(G.hero.hp, 4, "the fan does nothing against violet");
  const G2 = game();
  incoming(G2, "violet");
  run(G2, 0.8, (G) => ({ dodge: G.t > 0.85 && G.t < 0.9 }));
  assert.equal(G2.hero.hp, 5, "slipped into the page");
});

test("refolding mid-jump keeps the hero's speed", () => {
  const G = game();
  run(G, 0.35, () => ({ x: 1, jump: true, jumpHeld: true }));
  const vx = G.hero.vx;
  run(G, STEP * 2, () => ({ x: 1, jumpHeld: true, form: "crane" }));
  assert.equal(G.hero.form, "crane");
  assert.ok(Math.abs(G.hero.vx - vx) < 2, `vx ${vx.toFixed(2)} -> ${G.hero.vx.toFixed(2)}`);
});

test("a press during hit-stop, or a moment too early, still counts", () => {
  const G = game();
  G.hitstop = 0.08;
  run(G, STEP, () => ({ parry: true })); // the page is frozen this step
  run(G, 0.1);
  assert.ok(G.hero.parry || G.hero.parryCd > 0, "the fan opened after the freeze");
  // tap Act again before the first slash can be cancelled: the second slash follows
  const G2 = game();
  run(G2, STEP, () => ({ act: true }));
  run(G2, 0.06, () => ({}));
  run(G2, STEP, () => ({ act: true }));
  run(G2, 0.3);
  assert.equal(G2.hero.chain, 2, "the early tap became the second slash");
});

test("an ink creature never starts an attack where the player can't see it", () => {
  const G = createGame(CHAPTER1.levels[1], { forms: ["fox", "crane"] });
  const spitter = G.foes.find((e) => e.kind === "spitter");
  G.foes = [spitter];
  G.hero.x = spitter.x - 6;
  G.hero.y = spitter.y;
  G.canSee = () => false; // say it sits under a button
  run(G, 4, (G) => ((G.hero.x = spitter.x - 6), {}));
  assert.equal(G.shots.length, 0);
  assert.equal(G.stats.hits, 0);
  G.canSee = () => true;
  run(G, 4, (G) => ((G.hero.x = spitter.x - 6), {}));
  assert.ok(G.shots.length > 0 || G.stats.hits > 0, "in sight, it spits");
});

test("grades and personal bests", () => {
  assert.equal(grade({ hits: 0, deaths: 0, time: 99, par: 40 }), "Perfect Fold");
  assert.equal(grade({ hits: 2, deaths: 0, time: 40, par: 40 }), "Crisp Edge");
  assert.equal(grade({ hits: 2, deaths: 0, time: 80, par: 40 }), "Creased");
  assert.equal(grade({ hits: 9, deaths: 2, time: 80, par: 40 }), "Crumpled");
  const save = { best: {} };
  record(save, "1-B", { time: 50, grade: "Creased", total: 0 });
  const fresh = record(save, "1-B", { time: 45, grade: "Crisp Edge", total: 0 });
  assert.deepEqual(save.best["1-B"], { time: 45, grade: "Crisp Edge", total: 0 });
  assert.equal(fresh.time, true);
  assert.equal(fresh.grade, true);
  const none = record(save, "1-B", { time: 60, grade: "Crumpled", total: 0 });
  assert.deepEqual(none, {});
});

/** A localStorage stand-in for Node. */
const store = (items = {}) => ({
  items,
  getItem: (k) => (k in items ? items[k] : null),
  setItem: (k, v) => (items[k] = String(v)),
  removeItem: (k) => delete items[k],
});

test("a player of the old card game keeps their sound settings once, and the old saves are removed", () => {
  const old = { settings: { master: 0.5, music: 0.8, sfx: 1, muted: false, performanceOverlay: true }, meta: {} };
  const s = store({ "lanternfolk.save.v1": JSON.stringify(old), "riftline.save.v1": "{}" });
  const save = loadSave(s);
  assert.deepEqual(save.settings, { music: 0.4, sfx: 0.5, vibrate: true, perf: true, fullscreen: true });
  assert.deepEqual(save.unlocked, ["1-1"]);
  assert.deepEqual(Object.keys(s.items), []);
  // a muted old game stays quiet; a broken old save carries nothing
  assert.equal(
    loadSave(store({ "lanternfolk.save.v1": JSON.stringify({ settings: { muted: true } }) })).settings.music,
    0,
  );
  assert.equal(loadSave(store({ "riftline.save.v1": "{oops" })).settings.music, 0.7);
});

test("a save from when the game was called Lanternfolk carries over whole, once", () => {
  const mine = { unlocked: ["1-1", "1-2"], seen: { prologue: true }, best: { "1-1": { time: 61 } }, dash: false };
  const s = store({ "lanternfolk.pages.v1": JSON.stringify(mine) });
  const save = loadSave(s);
  assert.deepEqual(save.unlocked, ["1-1", "1-2"]);
  assert.equal(save.best["1-1"].time, 61);
  assert.equal(save.settings.fullscreen, true);
  assert.deepEqual(Object.keys(s.items), ["papertale.save.v1"]);
  // the new save wins over a leftover old one
  const both = store({
    "papertale.save.v1": JSON.stringify({ unlocked: ["1-1"] }),
    "lanternfolk.pages.v1": JSON.stringify(mine),
  });
  assert.deepEqual(loadSave(both).unlocked, ["1-1"]);
  assert.deepEqual(Object.keys(both.items), ["papertale.save.v1"]);
});
