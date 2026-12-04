// Soundscape contracts: every biome has its own layered bed, room, arrival chime and critter wingbeat, the bank
// clips fit the shipped file, and the creature voices only belong to enemies that exist.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const { SCAPE_LOOPS, SCAPE_VOICES } = await import("../src/audio/soundscape-bank.js");
const { SCAPE_MIX, SCAPE_LEVEL, BIOME_ROOM, CREATURE_VOICE, biomeArc, bossWeather } =
  await import("../src/audio/soundscape.js");
const { ARRIVAL_CHIMES } = await import("../src/audio/event-router.js");
const { soundCue, takeSoundCues } = await import("../src/audio/cues.js");
const { biomeList } = await import("../src/data/biomes.js");
const enemies = await import("../src/data/enemies.js");

const ids = biomeList.map((b) => b.id);

test("soundscape: every biome has a long layered bed, a level, a room and its own arrival chime", () => {
  for (const id of ids) {
    const loops = SCAPE_LOOPS[id];
    assert.ok(loops?.base && loops.base.duration >= 15, `${id} base loop is long`);
    assert.ok(loops.detail && loops.detail.duration !== loops.base.duration, `${id} detail loop has its own length`);
    assert.ok(SCAPE_MIX[id]?.detail, `${id} mix`);
    assert.ok(SCAPE_LEVEL[id] > 0, `${id} level`);
    assert.ok(BIOME_ROOM[id]?.sec > 0, `${id} room`);
    assert.ok(ARRIVAL_CHIMES[id]?.length >= 3, `${id} arrival chime`);
  }
  // no two biomes share the same room or the same arrival instruments
  const rooms = new Set(ids.map((id) => JSON.stringify(BIOME_ROOM[id])));
  assert.equal(rooms.size, ids.length);
  const chimes = new Set(ids.map((id) => ARRIVAL_CHIMES[id].map((n) => n[3]).join()));
  assert.equal(chimes.size, ids.length);
});

test("soundscape: the bank's clips sit inside the shipped file", () => {
  const bytes = fs.statSync(new URL("../public/audio/soundscape.mp3", import.meta.url)).size;
  const seconds = (bytes * 8) / 48000;
  for (const clip of [...Object.values(SCAPE_LOOPS).flatMap((l) => Object.values(l)), ...Object.values(SCAPE_VOICES)])
    assert.ok(clip.start >= 0 && clip.start + clip.duration <= seconds + 0.5, JSON.stringify(clip));
});

test("soundscape: creature voices belong to real enemies", () => {
  const all = JSON.stringify(
    Object.keys(enemies).map((k) => (typeof enemies[k] === "object" ? Object.keys(enemies[k]) : [])),
  );
  for (const type of Object.keys(CREATURE_VOICE)) assert.ok(all.includes(`"${type}"`), type);
});

test("soundscape: the bed follows the biome's waves and the boss phase", () => {
  assert.equal(biomeArc({ wave: 1 }), 0);
  assert.equal(biomeArc({ wave: 7 }), 1);
  assert.equal(biomeArc({ wave: 8 }), 0);
  assert.equal(bossWeather({ state: "fight", boss: { phaseN: 1 } }), 0);
  assert.ok(bossWeather({ state: "fight", boss: { phaseN: 2 } }) > 0);
  assert.equal(bossWeather({ state: "fight", boss: { phaseN: 3 } }), 1);
  assert.equal(bossWeather({ state: "fight", boss: { phaseN: 3, dead: true } }), 0);
});

test("soundscape: renderer cues are bounded and go stale", () => {
  takeSoundCues();
  for (let i = 0; i < 50; i++) soundCue("flee", i, 0);
  assert.ok(takeSoundCues().length <= 12);
  assert.equal(takeSoundCues().length, 0);
});
