// The night around the table: every land a duel can be played in has its own look for the room and its own night
// air, and the dark's sounds only ask for accents the room pack holds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ENCOUNTERS } from "../src/content/encounters.js";
import { LAND_LOOK } from "../src/table/room.js";
import { NIGHT_AIR, ACCENTS } from "../src/sound/room-bank.js";

const LANDS = [...new Set(Object.values(ENCOUNTERS).map((e) => e.land))];

test("every land has its own night round the table", () => {
  assert.ok(LANDS.length >= 2);
  for (const land of LANDS) {
    const L = LAND_LOOK[land];
    assert.ok(L, `${land} has a room look`);
    assert.equal(L.far.length >= 2, true, `${land} has far lanterns`);
    for (const key of ["shadow", "high"]) assert.equal(L.grade[key].length, 3);
    assert.ok(L.grade.vignette > 1, `${land}'s corners fall into the dark`);
    assert.ok(NIGHT_AIR[land]?.base, `${land} has a night air loop`);
  }
  // no two lands share their far lanterns' colours
  const firsts = LANDS.map((l) => LAND_LOOK[l].far.join());
  assert.equal(new Set(firsts).size, firsts.length);
});

test("the room pack holds the dark's accents", () => {
  for (const name of ["cricket", "gust"]) assert.ok(ACCENTS[name]?.duration > 0.2, name);
});
