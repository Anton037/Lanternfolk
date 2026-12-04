// Spatial soundscapes use their own timers and never consume simulation randomness.
import { updateSpatialBed } from "./beds.js";
import { stormLandmarks } from "../data/storm-landmarks.js";
import { RUN_WAVES } from "../data/biomes.js";
import { updateScape, playCues, creatureChatter } from "./soundscape.js";
import { localTick, playLocalShot } from "./local.js";
import { coverVariant } from "../data/cover-materials.js";

const ACID_GAP = 0.25; // seconds: the shortest gap between two acid bubbles, whichever pools they come from
const HEAR = 16; // metres: how far a hazard is heard
// the level of a hazard at distance d (1 on top of it, 0 at HEAR)
const near = (d) => Math.pow(Math.max(0, 1 - d / HEAR), 1.6);
const smoothProx = (dist, maxDist) => {
  const t = Math.max(0, Math.min(1, 1 - dist / maxDist));
  return t * t * (3 - 2 * t);
};
const rand = (lo, hi) => lo + Math.random() * (hi - lo);

const PLACE = Object.fromEntries(
  [
    "hum",
    "charge",
    "iceCrack",
    "iceCreak",
    "iceTink",
    "acidBubble",
    "acidSizzle",
    "portalHum",
    "portalWhisper",
    "sparks",
    "icicles",
    "gust",
    "groan",
    "frogs",
    "bird",
    "drip",
    "glassPing",
    "dustRush",
    "devilHiss",
    "swell",
    "shimmer",
    "breath",
    "emberRumble",
    "ventPulse",
    "emberPop",
    "fumarole",
    "rockFall",
    "farBoom",
    "cinderGust",
    "galleryChime",
    "stormArc",
    "stormChime",
    "dynamoHum",
    "thunderRoll",
    "stoneEcho",
    "lampBuzz",
    "gravityHum",
    "rainDrop",
    "gutter",
    "wind",
    "cricket",
    "avalanche",
    "crystals",
    "frogChorus",
    "splash",
    "reversed",
    "chirp",
  ].map((id) => [id, (engine, a) => engine.physical.place(engine, id, a)]),
);

const SCAPE = {
  stormCourt: {
    bed: [["wind", 6.5, 12.0, 0.34]],
    // its thunder follows the sky flashes instead (placeTick), so no boom comes from a clear sky
    far: [{ id: "stoneEcho", every: [22, 42] }],
  },
  snowRidge: {
    bed: [
      ["wind", 6.0, 11.0, 0.34],
      ["iceTink", 7.5, 13.5, 0.32],
    ],
    far: [
      { id: "icicles", every: [15, 28] },
      { id: "crystals", every: [22, 40] },
      { id: "groan", every: [32, 56], big: true },
      { id: "avalanche", every: [60, 110], big: true },
    ],
  },
  mossBog: {
    bed: [
      ["drip", 5.2, 9.8, 0.34, 0],
      ["cricket", 7.0, 13.0, 0.3, 0.35],
    ],
    far: [
      { id: "frogs", every: [14, 28] },
      { id: "bird", every: [22, 42] },
      { id: "splash", every: [20, 40] },
      { id: "breath", every: [38, 62], big: true },
    ],
  },
  sunDunes: {
    bed: [
      ["gust", 6.2, 11.5, 0.35],
      ["glassPing", 9.0, 16.0, 0.26, 0],
    ],
    far: [
      { id: "dustRush", every: [24, 44], big: true },
      { id: "chirp", every: [20, 38] },
      { id: "crystals", every: [22, 40] },
    ],
  },
  starHall: {
    bed: [
      ["gravityHum", 6.8, 12.0, 0.36, 0.5],
      ["shimmer", 8.0, 14.5, 0.32],
    ],
    far: [
      { id: "crystals", every: [16, 32] },
      { id: "reversed", every: [22, 44] },
      { id: "stoneEcho", every: [22, 42] },
      { id: "swell", every: [34, 58], big: true },
    ],
  },
  emberHill: {
    bed: [
      ["emberPop", 4.6, 8.8, 0.38],
      ["emberRumble", 6.8, 12.0, 0.38, 0],
    ],
    far: [
      { id: "fumarole", every: [15, 30] },
      { id: "rockFall", every: [24, 44] },
      { id: "cinderGust", every: [24, 46] },
      { id: "farBoom", every: [38, 68], big: true },
    ],
  },
};
const PLACE_IDS = Object.keys(PLACE);

const PROP_HEAR = 7;
/* The small sounds a cover prop makes now and then, by the archetype the renderer built (render/arena-cover.js;
   local.js COVER_LOOPS has the steady ones). Storm Court's copper sounds through its hum and its sparks instead. */
const COVER_VOICE = {
  stormCourt: [null, null, null, null],
  // rune cairn, ice crystals, sled + lantern, glacier arch
  snowRidge: ["iceCreak", "iceTink", null, "icicles"],
  // toadstools, log shrine, frog cairn (its frog croaks until you come close), spore pot
  mossBog: ["drip", "groan", "frogs", "acidBubble"],
  // crystal obelisk, orrery, monolith, star-glass sundial
  starHall: ["crystals", null, "gravityHum", "shimmer"],
  // anvil, magma crag, brazier, crucible
  emberHill: [null, "emberPop", "emberPop", "ventPulse"],
  // hoodoo, glass spires, sun-compass and urns, fulgurite arch
  sunDunes: ["dustRush", "glassPing", null, "crystals"],
};
// a frog that hears you coming goes quiet for this long (and plops into the water once)
const FROG_HUSH = 12;
const CORNER_VOICE = {
  stormCourt: ["stormChime", 5, 10],
  snowRidge: ["icicles", 4.5, 9],
  mossBog: ["frogChorus", 6, 11],
  starHall: ["shimmer", 5, 10],
  emberHill: ["fumarole", 4.5, 9],
  sunDunes: ["crystals", 5, 10],
};

function edgeProximity(arena, player, reach) {
  const dxLeft = arena.W + player.x;
  const dxRight = arena.W - player.x;
  const dyTop = arena.H + player.y;
  const dyBot = arena.H - player.y;
  const minX = Math.min(dxLeft, dxRight);
  const minY = Math.min(dyTop, dyBot);
  const dist = Math.max(0, Math.min(minX, minY));
  const prox = smoothProx(dist, reach);
  const pan =
    minX < minY
      ? dxLeft < dxRight
        ? -0.68
        : 0.68
      : Math.max(-0.5, Math.min(0.5, (player.x / Math.max(1, arena.W)) * 0.5));
  return { prox, pan };
}

function updateBiomeProximity(engine, world) {
  const arena = world.arena,
    player = world.player,
    biome = arena.biome.id,
    bossDip = world.boss ? 0.68 : 1;
  let prox = 0,
    pan = 0,
    maxGain = 0.08,
    loCut = 520,
    hiCut = 2200;

  const samplePoint = (x, y, reach, weight = 1) => {
    const d = Math.hypot(x - player.x, y - player.y);
    const p = smoothProx(d, reach) * weight;
    if (p > prox) {
      prox = p;
      pan = Math.max(-0.82, Math.min(0.82, (x - player.x) / Math.max(4, reach * 0.75)));
    }
  };

  if (biome === "stormCourt") {
    // High-altitude storm wind swells near the outer cliff edges & lightning landmarks (calm in center)
    const edge = edgeProximity(arena, player, 6.2);
    prox = edge.prox * 0.85;
    pan = edge.pan;
    const spots = stormLandmarks(arena.W, arena.H);
    samplePoint(spots.lightningGantry.x, spots.lightningGantry.z, 10.5, 1.0);
    samplePoint(spots.stormDynamo.x, spots.stormDynamo.z, 9.5, 0.92);
    maxGain = 0.092;
    loCut = 480;
    hiCut = 2300;
  } else if (biome === "sunDunes") {
    // Desert wind intensifies dramatically as you get closer to wandering Dust Devils (plus light dune edge breeze)
    for (const devil of arena.devils || []) samplePoint(devil.x, devil.y, 11.5, 1.0);
    if (player.inDevil) prox = 1;
    const edge = edgeProximity(arena, player, 4.8);
    if (edge.prox * 0.4 > prox) {
      prox = edge.prox * 0.4;
      pan = edge.pan;
    }
    maxGain = 0.11;
    loCut = 540;
    hiCut = 2600;
  } else if (biome === "emberHill") {
    // Molten lava moat & forge fire roar clearly near the magma perimeter and active lava hazards (calm in center)
    const edge = edgeProximity(arena, player, 6.8);
    prox = edge.prox * 0.92;
    pan = edge.pan;
    for (const hz of world.hazards || []) samplePoint(hz.x, hz.y, 9.0, 1.0);
    maxGain = 0.105;
    loCut = 520;
    hiCut = 2450;
  } else if (biome === "snowRidge") {
    // Alpine mountain wind swells near exposed cliff edges & ice sheets (and sharpens when skating fast)
    const edge = edgeProximity(arena, player, 6.4);
    prox = edge.prox * 0.88;
    pan = edge.pan;
    for (const patch of arena.ice || []) samplePoint(patch.x, patch.y, (patch.r || 3) + 4.8, 0.78);
    if (player.onIce) {
      const speedBoost = Math.min(0.28, Math.hypot(player.vx, player.vy) * 0.025);
      prox = Math.min(1, Math.max(prox, 0.48) + speedBoost);
    }
    maxGain = 0.095;
    loCut = 480;
    hiCut = 2350;
  } else if (biome === "mossBog") {
    // Gentle marsh lagoon water swells cleanly near acid pools and the soggy bog banks
    const edge = edgeProximity(arena, player, 6.0);
    prox = edge.prox * 0.78;
    pan = edge.pan;
    for (const pool of arena.acid || []) samplePoint(pool.x, pool.y, (pool.r || 2.5) + 4.8, 0.95);
    maxGain = 0.078;
    loCut = 460;
    hiCut = 1850;
  } else if (biome === "starHall") {
    // Deep astral observatory resonance swells near warp portals and the outer void edge
    const edge = edgeProximity(arena, player, 5.5);
    prox = edge.prox * 0.62;
    pan = edge.pan;
    for (const portal of arena.portals || []) {
      samplePoint(portal.ax, portal.ay, 10.0, 1.0);
      samplePoint(portal.bx, portal.by, 10.0, 1.0);
    }
    maxGain = 0.098;
    loCut = 420;
    hiCut = 2050;
  }

  // A quiet centered river distinguishes the marsh even before the player approaches a pool.
  const background = biome === "mossBog" ? 0.022 : 0;
  const level = background + prox * (maxGain - background);
  const cutoff = loCut + (hiCut - loCut) * prox;
  updateSpatialBed(engine, biome, level * bossDip, level ? (pan * (level - background)) / level : 0, cutoff);
}

function nearestProp(arena, player) {
  let best = null;
  let bestD = PROP_HEAR;
  const take = (x, y, id, lo, hi, ob) => {
    const d = Math.hypot(x - player.x, y - player.y);
    if (d < bestD) {
      bestD = d;
      best = { x, y, id, lo, hi, ob };
    }
  };
  const biome = arena.biome.id;
  const voices = COVER_VOICE[biome];
  if (voices)
    arena.obs.forEach((ob, i) => {
      const id = voices[ob.variant ?? coverVariant(biome, ob, i)];
      if (id) take(ob.x, ob.y, id, id === "frogs" ? 4 : 5, id === "frogs" ? 8 : 10, ob);
    });
  const cv = CORNER_VOICE[biome];
  if (cv) {
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        take(sx * (arena.W + 1.4), sy * (arena.H + 1.4), cv[0], cv[1], cv[2]);
      }
    }
  }
  return best;
}

const STORM_ACCENTS = [
  ["lightningGantry", "stormArc", 5.5, 11, 0.82],
  ["chimeRack", "stormChime", 4.0, 8.5, 0.72],
  ["stormDynamo", "dynamoHum", 4.2, 9.0, 0.68],
  ["vaneTerrace", "thunderRoll", 6.5, 13, 0.76],
];

/* One step of the sounds of the place (called every frame of a running fight). st keeps the timers of each
   hazard; they start anew in a new arena. At most three one-shot accents start in one frame.
   skyFlashes: the count of Storm Court sky flashes drawn so far (render/lighting.js), or null. */
function placeTick(e, world, dt, skyFlashes = null) {
  const arena = world.arena,
    player = world.player;
  const isStorm = arena.biome.id === "stormCourt";
  updateBiomeProximity(e, world);
  let st = e.placeSt;
  if (!st || st.arena !== arena) {
    st = e.placeSt = {
      arena,
      timers: new Map(),
      featureTimers: new WeakMap(),
      far: null,
      landmarks: isStorm ? stormLandmarks(arena.W, arena.H) : null,
    };
  }
  const fight = world.state === "fight",
    budget = { n: 3 },
    play = (id, a) => {
      if (budget.n <= 0 || a.g <= 0.02) return;
      budget.n--;
      e.placePlay(id, a);
    },
    at = (x, y, g = 1) => {
      const d = Math.hypot(x - player.x, y - player.y);
      return { g: near(d) * g, pan: Math.max(-0.82, Math.min(0.82, (x - player.x) / 16)), d };
    },
    // true when the timer `key` runs out (and it starts again with lo..hi seconds)
    due = (key, lo, hi, firstHi = hi) => {
      // Temporary hazards can expire many times during a long fight.
      const timers = typeof key === "string" ? st.timers : st.featureTimers;
      let t = timers.get(key);
      if (t == null) t = rand(0, firstHi);
      t -= dt;
      const out = t <= 0;
      timers.set(key, out ? rand(lo, hi) : t);
      return out;
    };
  // The layered bed (lulls, the biome's waves, boss weather), the renderer's cues and the creatures' chatter
  updateScape(e, world);
  playCues(e, world, at, play);
  creatureChatter(e, world, st, dt, at);
  // objects that sound by themselves near the Lantern Keeper, splashes, drips, skates and enemy footfalls
  localTick(e, world, dt, at, play);
  // Ice sheets: cracks and creaks under the moving Lantern Keeper, occasional crystal tinkle
  if (arena.ice.length) {
    const speed = Math.hypot(player.vx, player.vy);
    if (player.onIce && player.alive && speed > 2.5 && due("skate", 0.5, 1.2))
      play(Math.random() < 0.55 ? "iceCrack" : "iceCreak", { g: 0.45, pan: 0 });
    for (const patch of arena.ice) if (due(patch, 5, 12)) play("iceTink", at(patch.x, patch.y, 0.5));
  }
  // Acid pools: bubbles near the Lantern Keeper, stronger at close range, plus a sizzle while standing in one
  if (arena.acid.length) {
    // Pools share one clock: two bubbles never land closer than ACID_GAP s; a pool that comes due too soon waits.
    st.acidT = (st.acidT ?? -ACID_GAP) + dt;
    for (const pool of arena.acid) {
      if (pool.mine) continue;
      const a = at(pool.x, pool.y, 0.58);
      if (!due(pool, a.d < (pool.r || 2) + 4 ? 1.4 : 2.8, a.d < (pool.r || 2) + 4 ? 3.0 : 5.8)) continue;
      if (st.acidT < ACID_GAP) {
        st.featureTimers.set(pool, ACID_GAP - st.acidT + rand(0.02, 0.2));
        continue;
      }
      if (a.g > 0.02 && budget.n > 0) st.acidT = 0;
      play("acidBubble", a);
    }
    if (player.inAcid && fight && due("sizzle", 0.55, 0.8)) play("acidSizzle", { g: 0.65, pan: 0 });
  }
  // Dust devils in Sun Dunes: spatial gusts follow each wandering whirlwind
  if (arena.devils && arena.devils.length) {
    for (const devil of arena.devils) if (due(devil, 2.2, 4.8)) play("devilHiss", at(devil.x, devil.y, 0.52));
    if (player.inDevil && fight && due("devilWind", 0.55, 0.85)) play("devilHiss", { g: 0.72, pan: 0 });
  }
  // Warp portals in Star Hall: both ends hum warmly at close range, sometimes one whispers
  arena.portals.forEach((portal, i) => {
    const a = at(portal.ax, portal.ay, 0.58);
    const b = at(portal.bx, portal.by, 0.58);
    if (due("pa" + i, a.d < 5.5 ? 2.2 : 4.5, a.d < 5.5 ? 4.4 : 8.5)) play("portalHum", a);
    if (due("pb" + i, b.d < 5.5 ? 2.2 : 4.5, b.d < 5.5 ? 4.4 : 8.5)) play("portalHum", b);
  });
  if (arena.portals.length && due("whisper", 9, 18)) {
    const portal = arena.portals[Math.floor(Math.random() * arena.portals.length)];
    play("portalWhisper", at(portal.ax, portal.ay, 0.5));
  }
  // Ember Hill perimeter lava moat: warm hearth crackle rises when walking near the molten rim
  if (arena.biome.id === "emberHill") {
    const rim = edgeProximity(arena, player, 4.8);
    if (rim.prox > 0.15 && due("emberRim", 1.8, 3.6)) play("emberPop", { g: 0.24 + rim.prox * 0.36, pan: rim.pan });
  }
  // Storm Court inlaid copper conduit rings: soft static zip when moving briskly across r≈5.2m or r≈10.4m
  if (isStorm && player.alive) {
    const rDist = Math.hypot(player.x, player.y);
    const onRing = Math.abs(rDist - 5.2) < 0.75 || Math.abs(rDist - 10.4) < 0.75;
    if (onRing && Math.hypot(player.vx, player.vy) > 4.2 && due("conduitZip", 0.9, 1.8)) {
      play("stormArc", { g: 0.26, pan: Math.max(-0.6, Math.min(0.6, player.x / 16)) });
    }
  }
  // Storm Court sky flashes: a distant thunder roll follows each one 1-3 s later (sound travels about 1 km in 3 s),
  // quieter and duller the further the strike, so what the player sees and hears line up.
  if (isStorm && skyFlashes != null) {
    st.skyT = (st.skyT || 0) + dt;
    if (st.skyFlashes == null) st.skyFlashes = skyFlashes;
    else if (skyFlashes !== st.skyFlashes) {
      st.skyFlashes = skyFlashes;
      const delay = rand(1, 3);
      st.thunder = { at: st.skyT + delay, g: rand(0.3, 0.42) * (1.2 - delay * 0.15), pan: rand(-0.85, 0.85) };
    }
    if (st.thunder && st.skyT >= st.thunder.at && budget.n > 0) {
      const { g, pan } = st.thunder;
      st.thunder = null;
      play(Math.random() < 0.7 ? "thunderRoll" : "farBoom", { g: g * (world.boss ? 0.6 : 1), pan });
    }
  }
  if (st.landmarks) {
    for (const [station, id, lo, hi, gain] of STORM_ACCENTS) {
      const { x, z } = st.landmarks[station];
      const sound = at(x, z, gain * (world.boss ? 0.5 : 1));
      if (sound.g > 0.08 && due(station, lo, hi, 1.8)) play(id, sound);
    }
  }
  // Nearby cover and corner props add material sounds at close range.
  const prop = nearestProp(arena, player);
  const propD = prop ? Math.hypot(prop.x - player.x, prop.y - player.y) : 99;
  if (prop?.id === "frogs") {
    // the frog on its cairn stops croaking when the Lantern Keeper comes close, and hops into the water
    const hush = (st.frogHush ||= new WeakMap());
    if (propD < 3 && !(hush.get(prop.ob) > st.t)) {
      if (!hush.has(prop.ob) || hush.get(prop.ob) < st.t - 1)
        playLocalShot(e, "plop", 0.5, Math.max(-0.82, Math.min(0.82, (prop.x - player.x) / 8)), rand(0.9, 1.1));
      hush.set(prop.ob, (st.t || 0) + FROG_HUSH);
    }
  }
  const hushed = prop?.id === "frogs" && st.frogHush?.get(prop.ob) > (st.t || 0);
  if (prop && !hushed && due("prop:" + prop.id, prop.lo, prop.hi)) {
    const d = propD;
    play(prop.id, {
      g: Math.pow(Math.max(0, 1 - d / PROP_HEAR), 2) * (world.boss ? 0.3 : 0.45),
      pan: Math.max(-0.82, Math.min(0.82, (prop.x - player.x) / 16)),
    });
  }
  // Biome soundscape: a boss fight thins it out; Endless slowly intensifies past the last expedition wave
  const scape = SCAPE[arena.biome.id];
  if (!scape) return;
  const creep = world.endless ? 1 + Math.min(0.45, Math.max(0, world.wave - RUN_WAVES) * 0.012) : 1,
    thin = world.boss ? 0.5 : creep,
    t = (st.t = (st.t || 0) + dt);
  const calm = e.musVol > 0 && e.playKind === "fight";
  for (const [id, lo, hi, g, inMusic] of scape.bed)
    if (due("bed:" + id, lo / thin, hi / thin)) {
      const carried = calm && inMusic != null && (inMusic === 0 || (e.intensity || 0) > inMusic);
      play(id, { g: g * (world.boss ? 0.5 : 1) * (carried ? 0.5 : 1), pan: rand(-0.5, 0.5) });
    }
  if (!st.far || st.far.biome !== arena.biome.id) {
    // the first far sounds come soon (2 s up to the shortest rate), then each keeps its own rate
    st.far = { biome: arena.biome.id, next: new Map(), last: null, lastAt: -99, bigUntil: -99 };
    for (const f of scape.far) st.far.next.set(f.id, t + rand(2, f.every[0]));
  }
  const far = st.far;
  for (const f of scape.far) {
    // Let nearby gameplay cues take the available slots before ambience plays.
    if (budget.n <= 0) break;
    const next = far.next.get(f.id);
    if (t < next) continue;
    // never two far sounds within 2.5 s, never the same twice in a row, never two big ones at once: try again soon
    if (t - far.lastAt < 2.5 || far.last === f.id || (f.big && t < far.bigUntil)) {
      far.next.set(f.id, t + rand(2, 6));
      continue;
    }
    far.next.set(f.id, t + rand(f.every[0], f.every[1]) / thin);
    far.last = f.id;
    far.lastAt = t;
    if (f.big) far.bigUntil = t + 4;
    const pan = (Math.random() < 0.5 ? -1 : 1) * rand(0.35, 0.9);
    play(f.id, { g: rand(0.28, 0.55), pan });
    break;
  }
}

export { PLACE, PLACE_IDS, SCAPE, placeTick };
