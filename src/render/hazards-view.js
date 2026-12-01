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
import { clamp, TAU, makeRng } from "../core/util.js";
import { FINISH } from "./palette.js";

const WHITE = new Color(0xffffff);
const SAND = new Color(0xbfa48b);
const SAND_DEEP = new Color(0x816a67);
const ICE_SHARD = new Color(0xe4f8ff);
const ACID = new Color(0x58f09c);
const ACID_LITE = new Color(0xc8ffe0);
const COAT = new Color(0x52ecff);
const PORTAL_A = new Color(FINISH.lavender);
const PORTAL_B = new Color(FINISH.jade);
const LANTERN_LIGHT = new Color(0xffc867);
const LANTERN_READY = new Color(0xfff0b4);

const fac = (color, r, p) => meshPart(octahedron(r), color, p);
const baseDisk = (color, r, h, y, segs = 12) => meshPart(cylinder(r * 0.91, r, h, segs), color, { y });

const MODELS = {
  lantern: () => ({
    body: [
      baseDisk(0x33404a, 0.57, 0.16, 0.08, 8),
      baseDisk(FINISH.brass, 0.43, 0.1, 0.22, 8),
      baseDisk(FINISH.copper, 0.4, 0.13, 1.04, 8),
      fac(FINISH.brass, 0.16, { y: 1.16, sy: 0.8 }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4 + Math.PI / 4;
        return baseDisk(0x745a42, 0.062, 0.78, 0.62, 6).translate(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36);
      }),
    ],
    glow: [fac(0xffffff, 0.29, { y: 0.62, sy: 1.3, ry: Math.PI / 4 })],
  }),
  // Shelf: beveled glacier crystals & slate-ice rim stones
  shard: () => ({
    body: [
      meshPart(icosahedron(0.68, 0), 0x8cc8e8, { y: 0.4, sy: 0.62, sz: 0.68, rz: -0.14 }),
      fac(0x3a7cac, 0.62, { x: 0.2, y: 0.34, sy: 0.48, sx: 0.5, ry: 0.34 }),
    ],
  }),
  // Flats: warm terracotta-ochre swirling sand ribbons
  funnel: () => ({
    body: [meshPart(dustRibbon(0.16), 0x736560), meshPart(dustRibbon(Math.PI * 0.85), 0xa7998b)],
    glow: [meshPart(dustRibbon(Math.PI * 1.46), 0xc0b0a5)],
  }),
  // Marsh: organic clustered mossy bog-stones & floating lily-pad tufts with tiny lotus buds
  bank: () => ({
    body: [
      ...Array.from({ length: 11 }, (_, i) => {
        const jitter = Math.sin(i * 2.13);
        const a = (i * TAU) / 11 + jitter * 0.2;
        const r = 0.96 + Math.cos(i * 2.7) * 0.08;
        const size = 0.14 + (i % 3) * 0.04;
        return meshPart(icosahedron(size, 0), i % 3 === 0 ? 0x264c38 : i % 3 === 1 ? 0x326246 : 0x1e3c2e, {
          x: Math.cos(a) * r,
          z: Math.sin(a) * r,
          y: 0.045 + (i % 2) * 0.02,
          ry: -a + jitter * 0.6,
          sx: 0.9 + (i % 3) * 0.22,
          sy: 0.38 + (i % 2) * 0.14,
          sz: 1.05 + Math.abs(jitter) * 0.45,
        });
      }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4 + 0.42 + (i % 2) * 0.24;
        const px = Math.cos(a) * (0.82 + (i % 2) * 0.07);
        const pz = Math.sin(a) * (0.82 + (i % 2) * 0.07);
        const padR = 0.2 + (i % 2) * 0.05;
        return [
          baseDisk(i % 2 ? 0x3b8654 : 0x2f7448, padR, 0.032, 0.044, 7).translate(px, 0, pz),
          ...(i % 2 === 0
            ? [meshPart(octahedron(0.065), 0xf4a8bc, { x: px + 0.03, y: 0.085, z: pz - 0.02, sy: 0.85 })]
            : []),
        ];
      }).flat(),
    ],
  }),
  bubble: () => ({ glow: [meshPart(icosahedron(1, 0), 0xffffff, { sy: 0.84 })] }),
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
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = start + (i / count) * TAU + rng.range(-0.22, 0.22);
    const d = rr * rng.range(0.86, 0.99);
    const w = rng.range(0.12, 0.22);
    out.push({
      dx: Math.cos(a) * d,
      dz: Math.sin(a) * d,
      a,
      w,
      h: rng.range(0.15, 0.4) * (i % 4 === 0 ? 1.5 : 1),
      lean: rng.range(0.15, 0.5),
      tone: [1, 0.88, 0.78][i % 3],
    });
  }
  return out;
}

const seedOf = (x, y) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
const MAX = { surf: 24, part: 24, bubble: 64, stone: 64 };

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
            surface: name === "funnel" ? "dust" : name === "shard" ? "ice" : "stone",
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
    pool = this.pl["s:" + kind] = new this.Pool(discXZ(1, 36), mat, max);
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
    if (world.bioEv?.lanterns?.length) this.lanterns(world.bioEv.lanterns, world.state === "fight");
  }
  lanterns(lanterns, active) {
    const r = this.r;
    const model = this.get("lantern", 3);
    for (const { x, y, r: radius, lit } of lanterns) {
      model.body.y(x, 0, y, 0, 1);
      model.glow.colC(model.glow.y(x, 0, y, 0, 1), LANTERN_LIGHT, lit ? 1 : 0.32);
      if (lit) r.sprites.colC(r.sprites.bb(x, 0.62, y, 1.85, r.B), LANTERN_LIGHT, 0.48);
      else if (active) {
        r.ringPool.colC(r.ringPool.y(x, 0.06, y, 0, radius), LANTERN_READY, 0.88);
        r.ringPool.colC(r.ringPool.y(x, 0.07, y, 0, radius * 0.76), LANTERN_LIGHT, 0.46);
      }
    }
  }
  devils(dt, world, quality) {
    const r = this.r;
    const time = r.time;
    const funnel = this.get("funnel");
    const dust = this.surf("dust", 24);
    for (const devil of world.arena.devils) {
      if (devil.dispersed) continue;
      const x = devil.x,
        z = devil.y,
        rr = devil.r,
        seed = devil.ph;
      funnel.body.y(x, 0, z, time * (3.4 + devil.spd), rr, 1, rr);
      funnel.glow.colC(funnel.glow.y(x, 0.4, z, -time * 2.2, rr * 0.62, 1, rr * 0.62), WHITE, 0.5);
      this.put(dust, x, 0.045, z, time * 1.3 + seed, rr, 0.9, seed);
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
      const seed = seedOf(x, z);
      this.put(sheet, x, 0.03, z, seed * TAU, rr * 1.1, 1, seed);
      if (world.event === "snowWind" && world.state === "fight" && !patch.drained) {
        r.ringPool.colC(r.ringPool.y(x, 0.065, z, 0, rr), LANTERN_READY, 0.85);
      }
      let list = this.shards.get(patch);
      if (!list) this.shards.set(patch, (list = shardsOf(rr, seed)));
      for (const s of list) {
        shard.colC(shard.yr(x + s.dx, -0.02, z + s.dz, s.a, s.w, s.h, s.w, -s.lean, 0), ICE_SHARD, s.tone * 0.8);
      }
      if (Math.random() < dt * 2 * rr * quality) {
        const a = Math.random() * TAU;
        const d = Math.random() * rr;
        r.emit(x + Math.cos(a) * d, 0.08, z + Math.sin(a) * d, 0, 0.3, 0, 0.5, 0.16, WHITE, { spark: true, drag: 0 });
      }
    }
  }
  acid(dt, world, quality) {
    const r = this.r;
    const time = r.time;
    const pool = this.surf("acid");
    const bubbles = this.get("bubble", MAX.bubble).glow;
    let bank = null;
    for (const puddle of world.arena.acid) {
      const x = puddle.x,
        z = puddle.y;
      const fade = puddle.life != null ? Math.min(1, puddle.life / 1.2) : 1;
      const rr = puddle.r * (0.75 + 0.25 * fade);
      const seed = seedOf(x, z);
      const rot = seed * TAU;
      const coat = !!puddle.mine;
      const permanent = puddle.life == null && !coat;
      this.put(pool, x, 0.035, z, rot, rr * (permanent ? 1.18 : 1), fade, seed, coat ? 1 : 0);
      if (permanent) {
        bank = bank || this.get("bank");
        bank.body.y(x, 0, z, rot, rr, 1, rr);
      }
      const col = coat ? COAT : ACID_LITE;
      if (!permanent)
        r.ringPool.colC(r.ringPool.y(x, 0.045, z, 0, rr), coat ? COAT : ACID, (coat ? 0.35 : 0.16) * fade);
      for (let i = 0; i < 3; i++) {
        const f = (time * (0.45 + 0.1 * i) + seed * 5 + i / 3) % 1;
        const a = seed * 40 + i * 2.4 + Math.floor(time * (0.45 + 0.1 * i) + seed * 5 + i / 3) * 1.7;
        const d = rr * (0.2 + 0.5 * ((i * 0.37 + seed) % 1));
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
        const seed = seedOf(px, pz);
        this.put(swirl, px, 0.05, pz, 0, 1.08, 1, seed, blue);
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
      if (world.event === "starPaths" && world.state === "fight") {
        // Empowering harmonic leyline connecting the portal pair
        const pulse = 0.75 + 0.25 * Math.sin(time * 5.2);
        r.beams.colC(r.beams.seg(portal.ax, portal.ay, portal.bx, portal.by, 0.14, 0.42, 0.04), PORTAL_A, 0.26 * pulse);
        r.beams.colC(r.beams.seg(portal.ax, portal.ay, portal.bx, portal.by, 0.18, 0.14, 0.04), PORTAL_B, 0.56 * pulse);
        r.beams.colC(r.beams.seg(portal.ax, portal.ay, portal.bx, portal.by, 0.22, 0.045, 0.03), WHITE, 0.7 * pulse);
        if (Math.random() < dt * 12 * quality) {
          const f = Math.random();
          r.emit(
            portal.ax + (portal.bx - portal.ax) * f,
            0.22,
            portal.ay + (portal.by - portal.ay) * f,
            0,
            1.1,
            0,
            0.48,
            0.16,
            f < 0.5 ? PORTAL_A : PORTAL_B,
            { spark: true, drag: 1.5 },
          );
        }
      }
    }
    for (const portal of world.arena.portals) {
      const next = portal.next;
      if (!next) continue;
      const k = clamp((portal.moveIn || 0) / 1.6, 0, 1);
      const blink = 0.5 + (Math.floor(time * 10) % 2) * 0.35;
      for (let blue = 0; blue < 2; blue++) {
        const x = blue ? next.bx : next.ax;
        const y = blue ? next.by : next.ay;
        const ox = blue ? portal.bx : portal.ax;
        const oy = blue ? portal.by : portal.ay;
        const col = blue ? PORTAL_B : PORTAL_A;
        r.ringPool.colC(r.ringPool.y(x, 0.06, y, time * 3, 1.05 + k * 1.3), col, blink);
        r.ringPool.colC(r.ringPool.y(x, 0.05, y, -time * 2, 0.6), col, 0.55);
        r.discs.colC(r.discs.y(x, 0.03, y, 0, 1.05), col, 0.14 + (1 - k) * 0.22);
        r.beams.colC(r.beams.seg(ox, oy, x, y, 0.08, 0.05, 0.05), col, 0.22 + (1 - k) * 0.22);
      }
    }
  }
}
