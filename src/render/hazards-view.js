// Render ice sheets, acid pools, portals and dust devils.

import { Color } from "../engine/math.js";
import {
  cylinder,
  discXZ,
  icosahedron,
  octahedron,
  dustRibbon,
  meshPart,
  mergeGeometries,
} from "../engine/geometry.js";
import { Material } from "../engine/scene.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import { BOG_SHORE, ICE_SHORE, shoreEdge, surfaceSeed } from "../core/shoreline.js";
import { TAU, makeRng } from "../core/util.js";
import { FINISH } from "./palette.js";
import { soundCue } from "../audio/cues.js";

const WHITE = new Color(0xffffff);
const SAND = new Color(0xbfa48b);
const SAND_DEEP = new Color(0x816a67);
const ICE_SHARD = new Color(0xe4f8ff);
const ACID_LITE = new Color(0xc8ffe0);
const BOG_RIPPLE = new Color(0x3f8a6c);
const COAT = new Color(0x52ecff);
const PORTAL_A = new Color(FINISH.lavender);
const PORTAL_B = new Color(FINISH.jade);
const BOG_STONE = [new Color(0x28523c), new Color(0x366a4c), new Color(0x204030)];
const LILY_PAD = [new Color(0x3b8a56), new Color(0x2e7648)];

const fac = (color, r, p) => meshPart(octahedron(r), color, p);
const baseDisk = (color, r, h, y, segs = 12) => meshPart(cylinder(r * 0.91, r, h, segs), color, { y });

const MODELS = {
  // Shelf: beveled glacier crystals & slate-ice rim stones
  shard: () => ({
    body: [
      meshPart(icosahedron(0.68, 0), 0x8cc8e8, { y: 0.4, sy: 0.62, sz: 0.68, rz: -0.14 }),
      fac(0x3a7cac, 0.62, { x: 0.2, y: 0.34, sy: 0.48, sx: 0.5, ry: 0.34 }),
    ],
  }),
  // Sun Dunes: warm terracotta-ochre swirling sand ribbons
  funnel: () => ({
    body: [meshPart(dustRibbon(0.16), 0x736560), meshPart(dustRibbon(Math.PI * 0.85), 0xa7998b)],
    glow: [meshPart(dustRibbon(Math.PI * 1.46), 0xc0b0a5)],
  }),
  // Marsh: mossy bank boulder (tinted per-instance to blend naturally around irregular shorelines)
  bogStone: () => ({
    body: [
      meshPart(icosahedron(0.54, 0), 0xd8f0df, { y: 0.16, sx: 1.12, sy: 0.44, sz: 0.92 }),
      meshPart(icosahedron(0.32, 0), 0x9ec9ad, { x: 0.26, y: 0.11, z: -0.12, sx: 0.95, sy: 0.38, sz: 0.82 }),
    ],
  }),
  // Marsh: organic floating lily-pad tuft (plain & lotus-crowned variants)
  lilyPad: () => ({
    body: [baseDisk(0xdff6e6, 0.52, 0.045, 0.042, 7)],
  }),
  lilyLotus: () => ({
    body: [
      baseDisk(0xdff6e6, 0.52, 0.045, 0.042, 7),
      meshPart(octahedron(0.16), 0xf6b2c6, { x: 0.06, y: 0.14, z: -0.04, sy: 0.88 }),
    ],
  }),
  bubble: () => ({ glow: [meshPart(icosahedron(1, 0), 0xffffff, { sy: 0.84 })] }),
  // sand clumps and grit carried round a dust devil
  grit: () => ({ body: [meshPart(icosahedron(1, 0), 0xffffff, { sy: 0.7 })] }),
  // star motes drawn up a portal's spiral
  mote: () => ({ glow: [fac(0xffffff, 1, { sy: 1.6 })] }),
  // Core: carved midnight-obsidian floating rune stones
  stone: () => ({
    body: [baseDisk(0x281e4a, 0.16, 0.24, -0.06, 5), fac(0x5a428e, 0.19, { y: 0.06, sy: 1.6 })],
    glow: [fac(0xffffff, 0.08, { y: 0.16, z: 0.11, sz: 0.3, sy: 1.45 })],
  }),
};

function shardsOf(rr, seed) {
  const rng = makeRng(Math.floor(seed * 1e9));
  const count = Math.max(5, Math.round(rr * 1.8));
  const start = rng.range(0, TAU);
  const discR = rr * ICE_SHORE.scale;
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * TAU + rng.range(-0.26, 0.26);
    const d = discR * shoreEdge(ICE_SHORE, a, seed) * rng.range(0.82, 0.93);
    const w = rng.range(0.16, 0.27);
    out.push({
      dx: Math.cos(a) * d,
      dz: Math.sin(a) * d,
      a,
      w,
      h: rng.range(0.16, 0.4) * (i % 4 === 0 ? 1.4 : 1),
      lean: rng.range(0.15, 0.46),
      tone: [1, 0.88, 0.78][i % 3],
    });
  }
  return out;
}

function bogBankOf(rr, seed) {
  const rng = makeRng(Math.floor(seed * 1e9) ^ 0x51a7c3);
  const discR = rr * BOG_SHORE.scale;
  const stones = [];
  // Place mossy boulders in natural shoreline clusters (leaving open mossy banks & coves between groups)
  const clusterCount = Math.max(3, Math.round(rr * 1.25));
  for (let c = 0; c < clusterCount; c++) {
    const baseA = (c / clusterCount) * TAU + rng.range(-0.35, 0.35);
    const groupLen = 2 + (c % 2);
    for (let j = 0; j < groupLen; j++) {
      const a = baseA + (j - (groupLen - 1) * 0.5) * rng.range(0.14, 0.26);
      const d = discR * shoreEdge(BOG_SHORE, a, seed) * rng.range(0.93, 1.05);
      const s = rng.range(0.24, 0.52) * Math.min(1.25, 0.7 + rr * 0.16);
      stones.push({
        dx: Math.cos(a) * d,
        dz: Math.sin(a) * d,
        rot: -a + rng.range(-0.8, 0.8),
        sx: s * rng.range(0.85, 1.32),
        sy: s * rng.range(0.75, 1.15),
        sz: s * rng.range(0.82, 1.26),
        col: BOG_STONE[(c + j) % BOG_STONE.length],
      });
    }
  }
  const pads = [];
  const padCount = Math.max(3, Math.round(rr * 1.6));
  const padStart = rng.range(0, TAU);
  for (let i = 0; i < padCount; i++) {
    const a = padStart + (i / padCount) * TAU + rng.range(-0.34, 0.34);
    const d = discR * shoreEdge(BOG_SHORE, a, seed) * rng.range(0.56, 0.78);
    const rPad = rng.range(0.32, 0.56) * Math.min(1.18, 0.74 + rr * 0.14);
    pads.push({
      dx: Math.cos(a) * d,
      dz: Math.sin(a) * d,
      rot: rng.range(0, TAU),
      sx: rPad * rng.range(0.88, 1.14),
      sz: rPad * rng.range(0.84, 1.12),
      lotus: i % 3 === 0,
      col: LILY_PAD[i % LILY_PAD.length],
    });
  }
  return { stones, pads };
}

const MAX = { surf: 24, part: 24, bubble: 64, stone: 64, bogStone: 180, lily: 72, grit: 360, mote: 320 };
const GRIT_PER_DEVIL = 30;
const MOTES_PER_GATE = 14;

export class HazardView {
  constructor(r, Pool) {
    this.r = r;
    this.Pool = Pool;
    this.pl = {};
    this.list = [];
  }
  get(name, max = MAX.part) {
    let set = this.pl[name];
    if (set) return set;
    const m = MODELS[name]();
    const mk = (parts, glow) => {
      const translucent = name === "funnel" || name === "bubble";
      const mat = glow
        ? emissiveMaterial({
            vertexColors: true,
            emissiveIntensity: name === "funnel" ? 0.72 : 1.16,
            transparent: translucent,
            depthWrite: !translucent,
            opacity: name === "funnel" ? 0.22 : 1,
            doubleSide: name === "funnel",
          })
        : worldMaterial({
            color: 0xffffff,
            vertexColors: true,
            surface:
              name === "funnel"
                ? "dust"
                : name === "shard"
                  ? "ice"
                  : name === "lilyPad" || name === "lilyLotus"
                    ? "organic"
                    : "stone",
            transparent: name === "funnel",
            opacity: name === "funnel" ? 0.52 : 1,
            depthWrite: name !== "funnel",
            doubleSide: name === "funnel",
          });
      const pool = new this.Pool(mergeGeometries(parts.flat()), mat, max);
      pool.mesh.renderOrder = glow ? 3 : 1;
      this.add(pool);
      return pool;
    };
    set = this.pl[name] = { body: m.body ? mk(m.body, false) : null, glow: m.glow ? mk(m.glow, true) : null };
    return set;
  }
  surf(kind, max = MAX.surf) {
    let pool = this.pl["s:" + kind];
    if (pool) return pool;
    const mat = new Material({ shader: `hazard_${kind}`, transparent: true, depthWrite: false });
    pool = this.pl["s:" + kind] = new this.Pool(discXZ(1 / Math.cos(Math.PI / 36), 36), mat, max);
    pool.mesh.renderOrder = 1;
    this.add(pool);
    return pool;
  }
  add(pool) {
    this.r.scene.add(pool.mesh);
    this.list.push(pool);
  }
  put(pool, x, y, z, rot, radius, level, seed, flag = 0, height = 1) {
    const idx = pool.y(x, y, z, rot, radius, height, radius);
    if (idx >= 0) pool.col(idx, level, seed, flag);
    return idx;
  }
  update(dt, world) {
    const r = this.r;
    const arena = world.arena;
    const quality = Math.min(1, r.maxParticles / 1400);
    if (arena.ice.length) this.ice(dt, world, quality);
    if (arena.acid.length) this.acid(dt, world, quality);
    if (arena.portals.length) this.portals(dt, world, quality);
    if (arena.devils?.length) this.devils(dt, world, quality);
  }
  devils(dt, world, quality) {
    const r = this.r;
    const time = r.time;
    const funnel = this.get("funnel");
    const dust = this.surf("dust", 24);
    for (const devil of world.arena.devils) {
      const x = devil.x,
        z = devil.y,
        rr = devil.r,
        seed = devil.ph;
      funnel.body.y(x, 0, z, time * (3.4 + devil.spd), rr, 1, rr);
      funnel.glow.colC(funnel.glow.y(x, 0.4, z, -time * 2.2, rr * 0.62, 1, rr * 0.62), WHITE, 0.5);
      this.put(dust, x, 0.045, z, time * 1.3 + seed, rr * 1.08, 0.9, seed);
      // A real column: grit and sand clumps whirl up a widening helix, so the devil has volume
      const grit = this.get("grit", MAX.grit).body;
      for (let i = 0; i < GRIT_PER_DEVIL; i++) {
        const f = (i / GRIT_PER_DEVIL + time * (0.22 + (i % 3) * 0.04) + seed) % 1;
        const h = f * 3.2;
        const orbit = rr * (0.25 + f * 0.75);
        const a = i * 2.39996 + time * (5.2 + devil.spd) * (1.15 - f * 0.4);
        const size = (0.08 + ((i * 37) % 7) * 0.016) * (1 - f * 0.45);
        grit.colC(
          grit.y(x + Math.cos(a) * orbit, 0.05 + h, z + Math.sin(a) * orbit, a * 1.7, size, size, size),
          i % 3 === 0 ? SAND_DEEP : SAND,
          1,
        );
      }
      if (Math.random() < dt * 24 * quality) {
        r.emit(
          x + (Math.random() - 0.5) * rr * 1.7,
          0.1 + Math.random() * 1.5,
          z + (Math.random() - 0.5) * rr * 1.7,
          (Math.random() - 0.5) * 2.4,
          1.6 + Math.random() * 2.6,
          (Math.random() - 0.5) * 2.4,
          0.8,
          0.25,
          Math.random() < 0.5 ? SAND : SAND_DEEP,
          { drag: 1.4, grow: 0.8 },
        );
      }
    }
  }
  ice(dt, world, quality) {
    const r = this.r;
    const sheet = this.surf("ice");
    const shard = this.get("shard", 160).body;
    if (this.iceOf !== world.arena) {
      this.iceOf = world.arena;
      this.shards = new WeakMap();
    }
    for (const patch of world.arena.ice) {
      const x = patch.x,
        z = patch.y,
        rr = patch.r;
      const seed = surfaceSeed(x, z);
      this.put(sheet, x, 0.03, z, 0, rr * ICE_SHORE.scale, 1, seed);
      let list = this.shards.get(patch);
      if (!list) this.shards.set(patch, (list = shardsOf(rr, seed)));
      for (const s of list) {
        shard.colC(shard.yr(x + s.dx, -0.02, z + s.dz, s.a, s.w, s.h, s.w, -s.lean, 0), ICE_SHARD, s.tone * 0.8);
      }
      if (Math.random() < dt * 2 * rr * quality) {
        const a = Math.random() * TAU;
        const d = Math.random() * rr * 1.12 * shoreEdge(ICE_SHORE, a, seed);
        r.emit(x + Math.cos(a) * d, 0.08, z + Math.sin(a) * d, 0, 0.3, 0, 0.5, 0.16, WHITE, { spark: true, drag: 0 });
      }
    }
  }
  acid(dt, world, quality) {
    const r = this.r;
    const time = r.time;
    const pool = this.surf("acid");
    const bubbles = this.get("bubble", MAX.bubble).glow;
    if (this.bogOf !== world.arena) {
      this.bogOf = world.arena;
      this.bogBanks = new WeakMap();
    }
    let bogStones = null;
    let lilyPads = null;
    let lilyLotus = null;
    for (const puddle of world.arena.acid) {
      const x = puddle.x,
        z = puddle.y;
      const fade = puddle.life != null ? Math.max(0.35, Math.min(1, puddle.life / 1.2)) : 1;
      const rr = puddle.r;
      const seed = surfaceSeed(x, z);
      const coat = !!puddle.mine;
      const permanent = puddle.life == null && !coat;
      const discR = rr * (permanent ? BOG_SHORE.scale : 1);
      this.put(pool, x, 0.035, z, 0, discR, fade, seed, permanent ? 0 : coat ? 1 : 2);
      if (permanent) {
        bogStones = bogStones || this.get("bogStone", MAX.bogStone).body;
        lilyPads = lilyPads || this.get("lilyPad", MAX.lily).body;
        lilyLotus = lilyLotus || this.get("lilyLotus", MAX.lily).body;
        let bank = this.bogBanks.get(puddle);
        if (!bank) this.bogBanks.set(puddle, (bank = bogBankOf(rr, seed)));
        for (const st of bank.stones) {
          bogStones.colC(bogStones.y(x + st.dx, 0.01, z + st.dz, st.rot, st.sx, st.sy, st.sz), st.col, 1);
        }
        for (const pd of bank.pads) {
          const target = pd.lotus ? lilyLotus : lilyPads;
          // Pads ride the water: a slow bob, a gentle tilt and a little turn on the current
          const ph = pd.rot * 3.7;
          target.colC(
            target.yr(
              x + pd.dx,
              0.015 + Math.sin(time * 1.1 + ph) * 0.008,
              z + pd.dz,
              pd.rot + Math.sin(time * 0.15 + ph) * 0.14,
              pd.sx,
              1,
              pd.sz,
              Math.sin(time * 0.9 + ph * 1.3) * 0.045,
              Math.cos(time * 0.75 + ph * 0.8) * 0.045,
            ),
            pd.col,
            1,
          );
        }
        // Now and then a drop or a water-strider breaks the surface into a soft ring
        if (Math.random() < dt * 0.55 * rr * quality) {
          const a = Math.random() * TAU;
          const d = Math.random() * discR * 0.6 * shoreEdge(BOG_SHORE, a, seed);
          r.ring(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.04, 0.42 + Math.random() * 0.3, BOG_RIPPLE, 1.5, 0.045);
          soundCue("ripple", x + Math.cos(a) * d, z + Math.sin(a) * d);
        }
      }
      const col = coat ? COAT : ACID_LITE;
      for (let i = 0; i < 3; i++) {
        const f = (time * (0.45 + 0.1 * i) + seed * 5 + i / 3) % 1;
        const a = seed * 40 + i * 2.4 + Math.floor(time * (0.45 + 0.1 * i) + seed * 5 + i / 3) * 1.7;
        const d = discR * (permanent ? shoreEdge(BOG_SHORE, a, seed) : 1) * (0.2 + 0.52 * ((i * 0.37 + seed) % 1));
        const s = (0.04 + 0.07 * f) * fade;
        bubbles.colC(
          bubbles.y(x + Math.cos(a) * d, 0.04 + f * 0.12, z + Math.sin(a) * d, 0, s, s * 0.8, s),
          col,
          0.25 + 0.28 * f,
        );
        if (f > 0.97 && Math.random() < dt * 30 * quality) {
          r.emit(x + Math.cos(a) * d, 0.12, z + Math.sin(a) * d, 0, 0.9, 0, 0.35, 0.12, col, { drag: 1 });
        }
      }
    }
  }
  portals(dt, world, quality) {
    const r = this.r;
    const time = r.time;
    const swirl = this.surf("portal");
    const stone = this.get("stone", MAX.stone);
    for (const portal of world.arena.portals) {
      for (let blue = 0; blue < 2; blue++) {
        const px = blue ? portal.bx : portal.ax;
        const pz = blue ? portal.by : portal.ay;
        const color = blue ? PORTAL_B : PORTAL_A;
        const seed = surfaceSeed(px, pz);
        this.put(swirl, px, 0.05, pz, 0, 1.08, 1, seed, blue);
        // Star dust drawn up the gate in a narrowing spiral, so it reads as a doorway, not a floor decal
        const motes = this.get("mote", MAX.mote).glow;
        for (let i = 0; i < MOTES_PER_GATE; i++) {
          const f = (i / MOTES_PER_GATE + time * 0.32 + seed) % 1;
          const a = i * 2.39996 + time * (blue ? -1.9 : 1.9) * (1 + f);
          const orbit = 1.05 * (1 - f * 0.78);
          const size = 0.08 * (1 - f * 0.5);
          motes.colC(
            motes.y(px + Math.cos(a) * orbit, 0.1 + f * 1.9, pz + Math.sin(a) * orbit, a, size, size, size),
            color,
            (1 - f) * 0.9 + 0.2,
          );
        }
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + time * (blue ? -0.35 : 0.35) + seed * TAU;
          const sx = px + Math.cos(a) * 1.45;
          const sz = pz + Math.sin(a) * 1.45;
          const sy = 0.55 + Math.sin(time * 1.6 + i * 1.9 + seed * 9) * 0.12;
          stone.body.y(sx, sy, sz, a + Math.PI / 2, 1);
          stone.glow.colC(stone.glow.y(sx, sy, sz, a + Math.PI / 2, 1), color, 0.78 + 0.3 * Math.sin(time * 3 + i));
        }
        if (Math.random() < dt * 14 * quality) {
          const angle = Math.random() * TAU;
          r.emit(
            px + Math.cos(angle),
            0.2,
            pz + Math.sin(angle),
            -Math.cos(angle) * 1.6,
            0.8,
            -Math.sin(angle) * 1.6,
            0.5,
            0.22,
            color,
            {
              drag: 0,
            },
          );
        }
      }
    }
  }
}
