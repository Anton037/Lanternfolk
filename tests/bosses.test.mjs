// The Guardians stay hard but fair: a skilled bot that parries gold and slips violet (tools/bossbot.mjs) beats each
// one without dying most of the time, and a bot that never parries or slips is beaten nearly every time. Bots are
// random, so the bounds are wide; a big balance change shows up here.
import { test } from "node:test";
import assert from "node:assert/strict";
import { fights } from "../tools/bossbot.mjs";

for (const boss of ["heron", "owl"]) {
  test(`${boss}: a skilled player wins without dying`, () => {
    const r = fights(boss, 16, 0.9);
    assert.ok(r.wins >= 8, `${r.wins}/16 wins`);
    assert.ok(r.parries >= 3, `parries per fight ${r.parries.toFixed(1)}: the fight should be won by parrying`);
  });
  test(`${boss}: a player who never parries or slips loses`, () => {
    const r = fights(boss, 16, 0.9, { passive: true });
    assert.ok(r.wins <= 6, `${r.wins}/16 wins without parrying`);
  });
}
