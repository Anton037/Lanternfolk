import test from "node:test";
import assert from "node:assert/strict";
import {
  newRun,
  reachable,
  walkTo,
  cardChoices,
  chooseFlame,
  sewOn,
  canSew,
  STEPS,
  LANDS,
  makeMap,
} from "../src/journey/run.js";
import { CARDS } from "../src/content/cards.js";
import { CHARMS } from "../src/content/charms.js";
import { ENCOUNTERS } from "../src/content/encounters.js";
import { LINES, TALES, endingFor } from "../src/content/story.js";
import { SONGS } from "../src/content/music.js";
import { Save } from "../src/journey/save.js";

test("every land map is a connected road from the arrival duel to the Guardian", () => {
  for (let seed = 1; seed < 60; seed++) {
    const run = newRun({ seed });
    for (const land of LANDS) {
      const map = makeMap(run, land);
      assert.equal(map.steps.length, STEPS);
      assert.equal(map.steps[STEPS - 1][0].kind, "guardian");
      for (let s = 1; s < STEPS; s++)
        for (const n of map.steps[s])
          assert.ok(
            map.steps[s - 1].some((p) => p.next.includes(n.id)),
            `step ${s} node ${n.id} unreachable (seed ${seed})`,
          );
      for (const n of Object.values(map.nodes)) {
        if (["duel", "elite", "guardian"].includes(n.kind)) assert.ok(ENCOUNTERS[n.enc], `missing encounter ${n.enc}`);
        if (n.step < STEPS - 1) assert.ok(n.next.length >= 1);
      }
    }
  }
});

test("walking only follows the paths", () => {
  const run = newRun({ seed: 3 });
  const first = reachable(run);
  assert.deepEqual(first, ["0-0"]);
  assert.ok(!walkTo(run, "2-0"));
  assert.ok(walkTo(run, "0-0"));
  for (const id of reachable(run)) assert.equal(run.map.nodes[id].step, 1);
});

test("rewards come from the land and the Keeper's folk, never tokens or flames", () => {
  const run = newRun({ seed: 9 });
  for (let i = 0; i < 50; i++) {
    const c = cardChoices(run);
    assert.equal(new Set(c).size, 3);
    for (const id of c) {
      assert.ok(CARDS[id] && !CARDS[id].token && !CARDS[id].flame);
      assert.ok(["blossomMeadow", "neutral"].includes(CARDS[id].land));
    }
  }
});

test("a card holds at most two charms and never the same one twice", () => {
  const run = newRun({ seed: 2 });
  const moth = run.deck.findIndex((c) => c.id === "lanternMoth");
  assert.ok(!canSew(run, moth, "lamplighter"));
  assert.ok(sewOn(run, moth, "thorny"));
  assert.ok(!sewOn(run, moth, "mend"));
});

test("flames move the journey on and decide the ending", () => {
  const run = newRun({ seed: 4 });
  assert.equal(chooseFlame(run, "blossomStag", "take"), "next");
  assert.ok(run.deck.some((c) => c.id === "stagFlame"));
  assert.equal(run.map.land, "snowRidge");
  assert.equal(chooseFlame(run, "iceCrystal", "kindle"), "ending");
  assert.equal(endingFor(run.flames), "hush");
  assert.equal(endingFor({ a: "kindle", b: "kindle" }), "dawn");
  assert.equal(endingFor({ a: "take", b: "take" }), "keeper");
});

test("content is complete: lines, tales, charms and songs", () => {
  for (const [id, l] of Object.entries(LINES)) assert.ok(l.text.length > 10, id);
  for (const t of TALES) for (const o of t.options) if (o.give.card) assert.ok(CARDS[o.give.card], o.give.card);
  for (const t of TALES) for (const o of t.options) if (o.give.thread) assert.ok(CHARMS[o.give.thread]);
  for (const g of ["blossomStag", "iceCrystal"]) {
    assert.ok(LINES[`guardian_${g}_before`] && LINES[`kindle_${g}`] && LINES[`take_${g}`]);
    assert.ok(SONGS[`guardian_${g}`]);
  }
  for (const land of LANDS) assert.ok(SONGS[`battle_${land}`] && LINES[`land_${land}`]);
  for (const s of Object.values(SONGS))
    for (const L of s.layers) if (L.kind === "perc") assert.ok(/^[x.]+$/.test(L.steps));
});

test("the save keeps settings from Riftline and drops broken runs", () => {
  const mem = new Map([
    ["riftline.save.v1", JSON.stringify({ settings: { master: 0.5, music: 0.2, sfx: 0.3, performanceOverlay: true } })],
  ]);
  const storage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) };
  const s = new Save(storage);
  assert.equal(s.settings.master, 0.5);
  assert.equal(s.settings.performanceOverlay, true);
  assert.equal(s.meta.fromRiftline, true);
  s.run = { v: 1, deck: [] };
  const again = new Save(storage);
  assert.ok(again.run);
  mem.set("lanternfolk.save.v1", JSON.stringify({ settings: {}, meta: {}, run: { v: 0 } }));
  assert.equal(new Save(storage).run, null);
});
