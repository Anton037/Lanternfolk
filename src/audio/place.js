// Spatial soundscapes use their own timers and never consume simulation randomness.
import { updateSpatialBed } from "./beds.js";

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
    "kilnResonance",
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
  lanternYard: {
    bed: [
      ["rainDrop", 5.2, 9.8, 0.28],
      ["galleryChime", 9, 17, 0.28, 0.34],
    ],
    far: [
      { id: "kilnResonance", every: [26, 52], big: true },
      { id: "stoneEcho", every: [20, 42] },
      { id: "bird", every: [26, 50] },
    ],
  },
  snowRidge: {
    bed: [
      ["wind", 5.2, 9.8, 0.32],
      ["iceTink", 7.5, 14, 0.26],
    ],
    far: [
      { id: "icicles", every: [15, 32] },
      { id: "crystals", every: [24, 46] },
      { id: "groan", every: [34, 62], big: true },
      { id: "avalanche", every: [72, 130], big: true },
    ],
  },
  mossBog: {
    bed: [
      ["drip", 4.4, 8.6, 0.32, 0],
      ["cricket", 6.5, 12.5, 0.26, 0.35],
    ],
    far: [
      { id: "frogs", every: [18, 38] },
      { id: "bird", every: [26, 52] },
      { id: "splash", every: [24, 52] },
      { id: "breath", every: [42, 66], big: true },
    ],
  },
  sunDunes: {
    bed: [
      ["glassPing", 6.5, 12.5, 0.28, 0],
      ["gust", 8, 15, 0.26],
    ],
    far: [
      { id: "crystals", every: [18, 36] },
      { id: "chirp", every: [26, 52] },
      { id: "dustRush", every: [42, 66], big: true },
      { id: "shimmer", every: [28, 54] },
    ],
  },
  starHall: {
    bed: [
      ["gravityHum", 6.8, 12.0, 0.34, 0.5],
      ["shimmer", 8.5, 15.5, 0.28],
    ],
    far: [
      { id: "crystals", every: [18, 38] },
      { id: "stoneEcho", every: [24, 48] },
      { id: "reversed", every: [26, 52] },
      { id: "swell", every: [38, 62], big: true },
    ],
  },
  emberHill: {
    bed: [
      ["emberPop", 4.2, 8.4, 0.34],
      ["emberRumble", 6.5, 11.5, 0.34, 0],
    ],
    far: [
      { id: "fumarole", every: [18, 36] },
      { id: "cinderGust", every: [30, 58] },
      { id: "rockFall", every: [28, 52] },
      { id: "farBoom", every: [44, 78], big: true },
    ],
  },
};
const PLACE_IDS = Object.keys(PLACE);

const PROP_HEAR = 7;
const COVER_VOICE = {
  lanternYard: "hum",
  snowRidge: "iceTink",
  mossBog: "drip",
  starHall: "gravityHum",
  emberHill: "ventPulse",
  sunDunes: "glassPing",
};
const CORNER_VOICE = {
  lanternYard: ["galleryChime", 5, 10],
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
    maxGain = 0.04,
    loCut = 600,
    hiCut = 2100;

  const samplePoint = (x, y, reach, weight = 1) => {
    const d = Math.hypot(x - player.x, y - player.y);
    const p = smoothProx(d, reach) * weight;
    if (p > prox) {
      prox = p;
      pan = Math.max(-0.82, Math.min(0.82, (x - player.x) / Math.max(4, reach * 0.75)));
    }
  };

  if (biome === "lanternYard") {
    // Flowing stone river canal around the outer walls of Lantern Yard (silent in the middle!)
    const edge = edgeProximity(arena, player, 6.5);
    prox = edge.prox;
    pan = edge.pan;
    maxGain = 0.044;
    loCut = 520;
    hiCut = 2150;
  } else if (biome === "sunDunes") {
    // Desert wind intensifies dramatically as you get closer to wandering Dust Devils (plus light dune edge breeze)
    for (const devil of arena.devils || []) samplePoint(devil.x, devil.y, 11.5, 1.0);
    if (player.inDevil) prox = 1;
    const edge = edgeProximity(arena, player, 4.5);
    if (edge.prox * 0.35 > prox) {
      prox = edge.prox * 0.35;
      pan = edge.pan;
    }
    maxGain = 0.072;
    loCut = 550;
    hiCut = 2500;
  } else if (biome === "emberHill") {
    // Forge hearth & molten fire intensifies near the magma perimeter and active cinder/lava hazards
    const edge = edgeProximity(arena, player, 6.2);
    prox = edge.prox * 0.82;
    pan = edge.pan;
    for (const hz of world.hazards || []) samplePoint(hz.x, hz.y, 8.5, 1.0);
    maxGain = 0.056;
    loCut = 520;
    hiCut = 2400;
  } else if (biome === "snowRidge") {
    // Alpine mountain wind swells near exposed cliff edges & ice sheets (and sharpens when skating fast)
    const edge = edgeProximity(arena, player, 6.2);
    prox = edge.prox * 0.85;
    pan = edge.pan;
    for (const patch of arena.ice || []) samplePoint(patch.x, patch.y, (patch.r || 3) + 4.5, 0.72);
    if (player.onIce) {
      const speedBoost = Math.min(0.28, Math.hypot(player.vx, player.vy) * 0.025);
      prox = Math.min(1, Math.max(prox, 0.45) + speedBoost);
    }
    maxGain = 0.058;
    loCut = 480;
    hiCut = 2250;
  } else if (biome === "mossBog") {
    // Gentle marsh water swells subtly near acid pools and the soggy bog banks
    const edge = edgeProximity(arena, player, 5.5);
    prox = edge.prox * 0.65;
    pan = edge.pan;
    for (const pool of arena.acid || []) samplePoint(pool.x, pool.y, (pool.r || 2.5) + 4.5, 0.9);
    maxGain = 0.036;
    loCut = 440;
    hiCut = 1700;
  } else if (biome === "starHall") {
    // Deep astral observatory resonance swells near warp portals and the outer void edge
    const edge = edgeProximity(arena, player, 5.2);
    prox = edge.prox * 0.55;
    pan = edge.pan;
    for (const portal of arena.portals || []) {
      samplePoint(portal.ax, portal.ay, 9.5, 1.0);
      samplePoint(portal.bx, portal.by, 9.5, 1.0);
    }
    maxGain = 0.058;
    loCut = 420;
    hiCut = 1950;
  }

  const level = prox * maxGain * bossDip;
  const cutoff = loCut + (hiCut - loCut) * prox;
  updateSpatialBed(engine, biome, level, pan, cutoff);
}

function nearestProp(arena, player) {
  let best = null;
  let bestD = PROP_HEAR;
  const take = (x, y, id, lo, hi) => {
    const d = Math.hypot(x - player.x, y - player.y);
    if (d < bestD) {
      bestD = d;
      best = { x, y, id, lo, hi };
    }
  };
  const biome = arena.biome.id;
  for (const ob of arena.obs) take(ob.x, ob.y, COVER_VOICE[biome], 5, 10);
  const cv = CORNER_VOICE[biome];
  if (cv) {
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        take(sx * (arena.W + 1.4), sy * (arena.H + 1.4), cv[0], cv[1], cv[2]);
      }
    }
  }
  if (biome === "lanternYard") {
    // The tall lamps sit on every third section of the exterior sill.
    for (const alongX of [true, false]) {
      const length = alongX ? arena.W : arena.H;
      const edge = alongX ? arena.H : arena.W;
      const along = Math.round((alongX ? player.x : player.y) / 8.4) * 8.4;
      if (Math.abs(along) > length - 0.9) continue;
      for (const side of [-1, 1]) {
        const across = side * (edge + 1.2);
        take(alongX ? along : across, alongX ? across : along, "lampBuzz", 6, 12);
      }
    }
  }
  return best;
}

/* One step of the sounds of the place (called every frame of a running fight). st keeps the timers of each
   hazard; they start anew in a new arena. At most three one-shot accents start in one frame. */
function placeTick(e, world, dt) {
  const arena = world.arena,
    player = world.player;
  updateBiomeProximity(e, world);
  let st = e.placeSt;
  if (!st || st.arena !== arena) st = e.placeSt = { arena, timers: new Map(), featureTimers: new WeakMap(), far: null };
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
    due = (key, lo, hi) => {
      // Temporary hazards can expire many times during a long fight.
      const timers = typeof key === "string" ? st.timers : st.featureTimers;
      let t = timers.get(key);
      if (t == null) t = rand(0, hi);
      t -= dt;
      const out = t <= 0;
      timers.set(key, out ? rand(lo, hi) : t);
      return out;
    };
  // Ice sheets: cracks and creaks under the moving Lantern Keeper, occasional crystal tinkle
  if (arena.ice.length) {
    const speed = Math.hypot(player.vx, player.vy);
    if (player.onIce && player.alive && speed > 2.5 && due("skate", 0.5, 1.2))
      play(Math.random() < 0.55 ? "iceCrack" : "iceCreak", { g: 0.45, pan: 0 });
    for (const patch of arena.ice) if (due(patch, 5, 12)) play("iceTink", at(patch.x, patch.y, 0.5));
  }
  // Acid pools: bubbles near the Lantern Keeper, a sizzle while standing in one
  if (arena.acid.length) {
    for (const pool of arena.acid) if (!pool.mine && due(pool, 2.8, 6.0)) play("acidBubble", at(pool.x, pool.y, 0.45));
    if (player.inAcid && fight && due("sizzle", 0.55, 0.8)) play("acidSizzle", { g: 0.65, pan: 0 });
  }
  // Dust devils in Sun Dunes: spatial gusts follow each wandering whirlwind
  if (arena.devils && arena.devils.length) {
    for (const devil of arena.devils) if (due(devil, 2.2, 4.8)) play("devilHiss", at(devil.x, devil.y, 0.52));
    if (player.inDevil && fight && due("devilWind", 0.55, 0.85)) play("devilHiss", { g: 0.72, pan: 0 });
  }
  // Warp portals in Star Hall: both ends hum, sometimes one whispers
  arena.portals.forEach((portal, i) => {
    if (due("pa" + i, 4.5, 8.5)) play("portalHum", at(portal.ax, portal.ay, 0.45));
    if (due("pb" + i, 4.5, 8.5)) play("portalHum", at(portal.bx, portal.by, 0.45));
  });
  if (arena.portals.length && due("whisper", 9, 18)) {
    const portal = arena.portals[Math.floor(Math.random() * arena.portals.length)];
    play("portalWhisper", at(portal.ax, portal.ay, 0.5));
  }
  // Nearby props: lanterns along the edges of Lantern Yard, forge blocks of Ember Hill, obelisks of Star Hall
  const prop = nearestProp(arena, player);
  if (prop && due("prop:" + prop.id, prop.lo, prop.hi)) {
    const d = Math.hypot(prop.x - player.x, prop.y - player.y);
    play(prop.id, {
      g: Math.pow(Math.max(0, 1 - d / PROP_HEAR), 2) * (world.boss ? 0.3 : 0.45),
      pan: Math.max(-0.82, Math.min(0.82, (prop.x - player.x) / 16)),
    });
  }
  // Biome soundscape: a boss fight thins it out; Endless slowly intensifies past wave 20
  const scape = SCAPE[arena.biome.id];
  if (!scape) return;
  const creep = world.endless ? 1 + Math.min(0.45, Math.max(0, world.wave - 20) * 0.012) : 1,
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
