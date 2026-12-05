// High-contrast enemy/boss danger telegraphs, persistent battle floor marks, spikes, pillars and enemy projectiles.

import { Color } from "../engine/math.js";
import { cylinder, discXZ, octahedron, plane, ring, torus, meshPart, mergeGeometries } from "../engine/geometry.js";
import { Material } from "../engine/scene.js";
import { worldMaterial, emissiveMaterial, hexColor } from "./materials.js";
import { attackSurface, BOSS_EFFECTS, enemyShotHeight } from "../data/combat-effects.js";
import { clamp, TAU } from "../core/util.js";
import { FINISH } from "./palette.js";

const BEAM_CORE = hexColor(FINISH.ivory);
const BEAM_SIDES = [-1, 1];
const BEAM_LOOK = {
  acid: { main: hexColor(FINISH.jade), alt: hexColor(0xd6f5e2) },
  bramble: { main: hexColor(0x5aa83a), alt: hexColor(0xffb4d0) },
  magma: { main: hexColor(0xff7a1f), alt: hexColor(0xffd27a) },
  rift: { main: hexColor(0xae7cff), alt: hexColor(0xf4d29a) },
  iceShot: { main: hexColor(FINISH.glacier), alt: hexColor(0xe8fbff) },
  sun: { main: hexColor(0xff9a2e), alt: hexColor(0xffd27a) },
};

const WHITE = new Color(0xffffff);
const IMPACT_KINDS = new Set([
  "stomp",
  "drill",
  "rain",
  "acornLobber",
  "frost",
  "glacier",
  "mine",
  "bombMaker",
  "fire",
  "volatile",
  "firePot",
  "pollen",
  "crucible",
]);
const LAVA = new Color(0xff6a1f);
const LAVA_HOT = new Color(0xffd67a);
const ICE = new Color(0xbff0ff);
const ACID = new Color(0x46f0ac);
const ACID_LITE = new Color(0xc4ffe0);
const RIFT = new Color(0xb672ff);
const RIFT_PINK = new Color(0xf092cc);
const FIRE = new Color(0xff8a2a);
const FIRE_HOT = new Color(0xffda7a);
const SMOKE = new Color(0x4a4440);
const POLLEN = new Color(0xffc81e);
const POLLEN_HOT = new Color(0xfff2a8);
const FROST_SHOT = new Color(0x28a4f0);
const RIFT_RIM_SHOT = new Color(FINISH.lavender);
// Pollen-bright spore core: the queen's sage green vanished against the bog floor and its green debris.
const SPORE_HOT = new Color(0xeaff7c);

const SHOT = {
  orb: new Color(0xff4284),
  bolt: new Color(0xff845c),
  fast: new Color(0xff3030),
  watchTower: new Color(0xe85a4a),
  dartSprite: new Color(0xf06b62),
  starSpider: new Color(0xd684ff),
  hiveBalloon: new Color(0xffa820),
  cinderBolt: new Color(0xff7e30),
  sunBolt: new Color(0xffe07a),
  astralPulse: new Color(0xc89cff),
  ...Object.fromEntries(Object.values(BOSS_EFFECTS).map((effect) => [effect.projectile, new Color(effect.color)])),
};

const DUST = {
  blossomMeadow: new Color(0x8a9a5a),
  snowRidge: new Color(0x9ec8e2),
  mossBog: new Color(0x2f4238),
  starHall: new Color(0x64429e),
  emberHill: new Color(0x7c6a5c),
  sunDunes: new Color(0xb69464),
};

const Z = { crack: 0, lavaCrack: 1, molten: 2, frost: 3, acid: 4, rift: 5, target: 6, burn: 7, glass: 8 };
const BEAM_ZONE = { acid: Z.acid, rift: Z.rift, iceShot: Z.frost, magma: Z.molten, fireBellows: Z.burn, sun: Z.glass };
const CUE = { friendly: 0, warning: 1, active: 2 };
const M = { burn: 0, crack: 1, molten: 2, frost: 3, slime: 4, rift: 5 };
const MARK_LIFE = [7, 6, 8, 5, 6, 5];

function lookOf(kind, src, biome, chill) {
  return Z[attackSurface(kind, src, biome, chill)];
}

const fac = (c, r, p) => meshPart(octahedron(r), c, p);
const ringM = (c, r, w, p, n = 16) => meshPart(torus(r, w, 5, n), c, p);
const ringT = (r, y) => ringM(0xffffff, r, 0.022, { y, rx: Math.PI / 2 });
const BASALT = 0x3b2c32;
const PORCELAIN = 0xd6bfa0;
const COPPER = 0xc97652;

const MODELS = {
  mine: () => ({
    body: [
      meshPart(cylinder(0.25, 0.36, 0.09, 6), BASALT, { y: 0.052 }),
      fac(COPPER, 0.29, { y: 0.125, sy: 0.53 }),
      ringM(PORCELAIN, 0.24, 0.026, { y: 0.147, rx: Math.PI / 2 }),
    ],
    glow: [fac(0xffffff, 0.09, { y: 0.28, sy: 0.65 }), ringT(0.224, 0.148)],
  }),
  charge: () => ({
    body: [
      fac(COPPER, 0.29, { y: 0.12, sx: 1.38, sy: 0.53, sz: 0.82 }),
      ringM(PORCELAIN, 0.17, 0.037, { y: 0.16, rx: Math.PI / 2 }),
      ...[-1, 1].map((z) => fac(BASALT, 0.14, { z: z * 0.17, y: 0.083, sx: 1.24, sy: 0.57 })),
    ],
    glow: [fac(0xffffff, 0.07, { y: 0.305, sy: 0.7 })],
  }),
  shell: () => ({
    body: [
      fac(PORCELAIN, 0.27, { x: 0.087, sx: 1.7, sy: 0.61, sz: 0.61 }),
      fac(COPPER, 0.22, { x: -0.16, sx: 0.93, sy: 0.39, sz: 0.96 }),
      ringM(BASALT, 0.12, 0.028, { x: -0.06, ry: Math.PI / 2 }),
    ],
    glow: [ringM(0xffffff, 0.135, 0.022, { x: 0.09, ry: Math.PI / 2 })],
  }),
  spike: () => ({
    body: [
      fac(0x4692c8, 0.7, { y: 0.51, sx: 0.8, sy: 0.74, sz: 0.66, rz: -0.3 }),
      fac(0x255a88, 0.6, { x: 0.22, y: 0.33, sy: 0.52, sx: 0.63, rz: 0.34 }),
    ],
  }),
  crystal: () => ({
    body: [
      fac(0x2268a4, 1, { sx: 1.65, sy: 0.6, sz: 0.73, rx: 0.36 }),
      fac(0x164470, 0.65, { x: -0.66, z: 0.14, sx: 1.07, sy: 0.56, sz: 0.73, ry: 0.26 }),
    ],
    glow: [fac(0xffffff, 0.63, { x: 0.61, y: 0.07, sx: 1.5, sy: 0.31, sz: 0.46 })],
  }),
  cinder: () => ({
    body: [
      fac(BASALT, 1, { sx: 1.42, sy: 0.76, sz: 0.86, rz: 0.27 }),
      fac(COPPER, 0.78, { x: 0.2, sx: 1.36, sy: 0.95, sz: 0.94 }),
    ],
    glow: [
      ringM(0xffffff, 0.56, 0.06, { x: 0.49, ry: Math.PI / 2 }, 12),
      fac(0xffffff, 0.56, { x: 0.93, sy: 0.42, sz: 0.58 }),
    ],
  }),
  glasshot: () => ({
    body: [
      fac(0x9a4c1c, 1, { sx: 2.1, sy: 0.39, sz: 0.54, rx: 0.42 }),
      fac(0x208e84, 0.54, { x: -0.64, z: 0.31, sx: 1.52, sy: 0.22, ry: -0.27 }),
    ],
    glow: [fac(0xffffff, 0.75, { x: 0.9, sx: 1.56, sy: 0.16, sz: 0.19 })],
  }),
  weavershot: () => ({
    glow: [
      ringM(0xffffff, 0.55, 0.06, { ry: Math.PI / 2, rx: 0.5 }, 10),
      fac(0xffffff, 0.4, { x: 0.33, sx: 1.2, sy: 0.55 }),
    ],
  }),
  pod: () => ({
    body: [
      fac(0x689e86, 1, { sx: 1.16, sy: 0.72, sz: 0.73 }),
      ...[-1, 1].map((s) =>
        fac(PORCELAIN, 0.62, { x: -0.49, z: s * 0.62, sx: 1.28, sy: 0.35, sz: 0.59, ry: s * 0.31 }),
      ),
    ],
    glow: [fac(0xffffff, 0.36, { x: 0.84, sx: 1.48, sy: 0.48 })],
  }),
  dart: () => ({
    glow: [
      fac(0xffffff, 0.86, { sx: 1.28, sy: 0.36, sz: 0.41 }),
      fac(0xffffff, 0.49, { x: -0.4, sx: 1.25, sy: 0.17, sz: 0.98 }),
    ],
  }),
  // Blossom Stag shot: a wreath of petals around a glowing pollen heart.
  petalRing: () => ({
    body: [ringM(0x5aa83a, 0.82, 0.1, { rx: Math.PI / 2 }, 12), fac(0xffc2d8, 0.6, { sy: 0.32 })],
    glow: [ringM(0xffffff, 0.66, 0.1, { rx: Math.PI / 2 }, 10), fac(0xffffff, 0.36, { sy: 0.6 })],
  }),
  spore: () => ({
    // Warm pollen shell with a lit crown: the old sage body read as leaf debris on the bog floor.
    body: [fac(0x8a8f34, 0.95, { sy: 0.76 }), fac(0xcfd66a, 0.62, { y: 0.25, sy: 0.55 })],
    glow: [fac(0xffffff, 0.44, { y: 0.46, sy: 0.7 })],
  }),
  ringshot: () => ({
    glow: [ringM(0xffffff, 0.82, 0.11, { rx: Math.PI / 2 }, 14), fac(0xffffff, 0.38, {})],
  }),
};

const MAX = { zone: 64, lane: 48, mark: 64, part: 140, shotRim: 360 };

const SHOT_MODELS = new Set([
  "crystal",
  "cinder",
  "glasshot",
  "weavershot",
  "pod",
  "dart",
  "petalRing",
  "spore",
  "ringshot",
]);

export class AttackView {
  constructor(r, Pool) {
    this.r = r;
    this.Pool = Pool;
    this.pl = {};
    this.list = [];
    this.marks = [];
    this.spikes = [];
    this.pillars = [];
    this.seeds = new WeakMap();
  }
  get(name, max = MAX.part) {
    let set = this.pl[name];
    if (set) return set;
    const m = MODELS[name]();
    const isShot = SHOT_MODELS.has(name);
    const mk = (parts, glow) => {
      const mat = glow
        ? emissiveMaterial({ vertexColors: true, emissiveIntensity: isShot ? 1.28 : 1.18, fog: !isShot })
        : worldMaterial({
            color: 0xffffff,
            vertexColors: true,
            surface: name === "crystal" || name === "spike" ? "ice" : name === "glasshot" ? "crystal" : "armor",
            fog: !isShot,
          });
      const pool = new this.Pool(mergeGeometries(parts.flat()), mat, max);
      pool.mesh.renderOrder = isShot ? (glow ? 7 : 6) : glow ? 3 : 2;
      this.r.scene.add(pool.mesh);
      this.list.push(pool);
      return pool;
    };
    set = this.pl[name] = {
      body: m.body ? mk(m.body, false) : null,
      glow: m.glow ? mk(m.glow, true) : null,
    };
    return set;
  }
  cuePool(geometry, max, lane) {
    const mat = new Material({
      shader: "zoneTelegraph",
      transparent: true,
      depthWrite: false,
      doubleSide: true,
      fog: false,
      uniforms: { uWarn: { value: this.r.warnColor }, uLane: { value: lane ? 1 : 0 } },
    });
    const pool = new this.Pool(geometry, mat, max);
    pool.mesh.renderOrder = 6;
    this.r.scene.add(pool.mesh);
    this.list.push(pool);
    return pool;
  }
  lane(x, z, ex, ez, width, progress, state, look) {
    const pool = (this.lanePool ??= this.cuePool(
      plane()
        .rotateX(-Math.PI / 2)
        .translate(0.5, 0, 0),
      MAX.lane,
      true,
    ));
    pool.col(pool.seg(x, z, ex, ez, 0.055, width, 1), progress, state, look / 8);
  }
  warningLane(x, z, ex, ez, width, progress) {
    this.lane(x, z, ex, ez, width, progress, CUE.warning, Z.target);
  }
  beamFloor(beam, ex, ez) {
    const state = beam.live ? CUE.active : CUE.warning;
    const progress = beam.live ? 1 : clamp(beam.t / Math.max(beam.warn, 1e-4), 0, 1);
    this.lane(beam.x, beam.y, ex, ez, beam.w, progress, state, BEAM_ZONE[beam.skin] ?? Z.target);
  }
  shotRims() {
    if (!this.shotRimPool) {
      const geo = mergeGeometries([
        // Smooth round halo (was a 4-sided diamond that read as a flat sticker).
        meshPart(ring(0.6, 0.8, 16).rotateX(Math.PI / 2), 0xfff0d4),
        meshPart(ring(0.8, 0.9, 16).rotateX(Math.PI / 2), 0x18111a),
      ]);
      const mat = emissiveMaterial({
        vertexColors: true,
        transparent: true,
        doubleSide: true,
        opacity: 0.92,
        fog: false,
      });
      const pool = new this.Pool(geo, mat, MAX.shotRim);
      pool.mesh.renderOrder = 9;
      this.r.scene.add(pool.mesh);
      this.list.push(pool);
      this.shotRimPool = pool;
    }
    return this.shotRimPool;
  }
  markPool() {
    if (!this._markPool) {
      this.markMat = new Material({
        shader: "floorMark",
        transparent: true,
        depthWrite: false,
        doubleSide: false,
        fog: true,
      });
      this._markPool = new this.Pool(discXZ(1, 24), this.markMat, MAX.mark);
      this._markPool.mesh.renderOrder = 0;
      this.r.scene.add(this._markPool.mesh);
      this.list.push(this._markPool);
    }
    return this._markPool;
  }
  mark(x, z, radius, look = M.burn) {
    const life = MARK_LIFE[look] || 6;
    const maxCap = MAX.mark - 4;
    if (this.marks.length < maxCap) {
      this.marks.push({ x, z, r: radius, look, life, max: life, a: Math.random() * TAU, seed: Math.random() });
    } else {
      let oldest = 0;
      for (let i = 1; i < this.marks.length; i++) {
        if (this.marks[i].life < this.marks[oldest].life) oldest = i;
      }
      const m = this.marks[oldest];
      m.x = x;
      m.z = z;
      m.r = radius;
      m.look = look;
      m.life = life;
      m.max = life;
      m.a = Math.random() * TAU;
      m.seed = Math.random();
    }
  }
  biomeId() {
    return (this.r.biome && this.r.biome.id) || "blossomMeadow";
  }
  clear() {
    this.marks.length = this.spikes.length = this.pillars.length = 0;
  }
  update(dt, world) {
    const r = this.r;
    this.quality = Math.min(1, r.maxParticles / 1400);
    this.drawMarks(dt);
    this.drawZones(dt, world);
    this.drawSpikes(dt);
    this.drawPillars(dt);
  }
  drawBeam(beam, ex, ez, len, time, dt) {
    const r = this.r;
    const look = BEAM_LOOK[beam.skin === "fireBellows" ? "magma" : beam.skin];
    if (!beam.live || !look) return false;
    const particleDt = dt * Math.min(1, r.maxParticles / 1400);
    const ca = Math.cos(beam.a),
      sa = Math.sin(beam.a);
    const b = r.beams;
    const sheen = 0.95 + Math.sin(time * 5) * 0.04;
    if (beam.skin === "fireBellows" || beam.skin === "magma") {
      r.weaponView.flameBeam(beam, len);
      b.colC(b.seg(beam.x, beam.y, ex, ez, 0.08, beam.w * 0.9, 0.03), look.main, 0.24);
      if (Math.random() < particleDt * 14) {
        const d = Math.random() * len;
        r.emit(beam.x + ca * d, 0.8, beam.y + sa * d, ca, 1.5, sa, 0.4, 0.14, look.main, { drag: 2, grav: -1 });
      }
    } else if (beam.skin === "rift") {
      let px = beam.x,
        pz = beam.y;
      for (let i = 1; i <= 8; i++) {
        const along = (len * i) / 8;
        const off = Math.sin(time * 9 + i * 1.3) * beam.w * 0.45 * (i < 8 ? 1 : 0);
        const qx = beam.x + ca * along - sa * off;
        const qz = beam.y + sa * along + ca * off;
        b.colC(b.seg(px, pz, qx, qz, 1, beam.w * 0.92 * sheen, beam.w * 0.56), look.main, 0.64);
        px = qx;
        pz = qz;
      }
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * 0.26, beam.w * 0.26), BEAM_CORE, 0.82);
    } else if (beam.skin === "iceShot") {
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * (0.9 + sheen * 0.06), beam.w * 0.6), look.main, 0.56);
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * 0.38, beam.w * 0.32), look.alt, 0.66);
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * 0.16, beam.w * 0.16), BEAM_CORE, 0.82);
      const n = Math.max(4, Math.round(len / 1.4));
      const reach = Math.max(0.22, beam.w * 0.75);
      const thin = Math.max(0.05, beam.w * 0.09);
      for (let i = 1; i < n; i++) {
        const along = (len * (i + 0.3 * Math.sin(i * 2.7 + time * 0.6))) / n;
        for (const side of BEAM_SIDES) {
          const out = side * (beam.w * 0.45);
          const tip = side * (beam.w * 0.45 + reach * (0.55 + 0.45 * Math.abs(Math.sin(i * 1.9 + side))));
          const back = -reach * 0.55;
          b.colC(
            b.seg(
              beam.x + ca * along - sa * out,
              beam.y + sa * along + ca * out,
              beam.x + ca * (along + back) - sa * tip,
              beam.y + sa * (along + back) + ca * tip,
              1,
              thin,
              thin * 0.5,
            ),
            look.main,
            0.68,
          );
        }
      }
    } else if (beam.skin === "acid") {
      let px = beam.x,
        pz = beam.y;
      for (let i = 1; i <= 6; i++) {
        const along = (len * i) / 6;
        const qx = beam.x + ca * along;
        const qz = beam.y + sa * along;
        const swell = 0.8 + 0.3 * Math.sin(time * 14 - i * 1.6);
        b.colC(b.seg(px, pz, qx, qz, 1, beam.w * swell * sheen, beam.w * 0.54), look.main, 0.64);
        px = qx;
        pz = qz;
      }
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * 0.28, beam.w * 0.28), look.alt, 0.8);
    } else if (beam.skin === "sun") {
      let px = beam.x,
        pz = beam.y;
      for (let i = 1; i <= 7; i++) {
        const along = (len * i) / 7;
        const off = Math.sin(time * 5 + i * 1.1) * beam.w * 0.3 * (i < 7 ? 1 : 0);
        const qx = beam.x + ca * along - sa * off;
        const qz = beam.y + sa * along + ca * off;
        b.colC(
          b.seg(px, pz, qx, qz, 1, beam.w * (1.14 + 0.12 * Math.sin(time * 8 - i)) * sheen, beam.w * 0.58),
          look.main,
          0.64,
        );
        px = qx;
        pz = qz;
      }
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * 0.32, beam.w * 0.32), look.alt, 0.72);
      b.colC(b.seg(beam.x, beam.y, ex, ez, 1, beam.w * 0.14, beam.w * 0.14), BEAM_CORE, 0.82);
    } else {
      // Blossom Meadow bramble lash: two twisting thorny vines braided along the lane, budding pink blossoms
      b.colC(b.seg(beam.x, beam.y, ex, ez, 0.85, beam.w * 0.92 * sheen, beam.w * 0.42), look.main, 0.5);
      const segs = Math.max(6, Math.round(len / 1.1));
      const thorn = Math.max(0.05, beam.w * 0.1);
      for (const side of BEAM_SIDES) {
        let px = beam.x,
          pz = beam.y;
        for (let i = 1; i <= segs; i++) {
          const along = (len * i) / segs;
          const off = side * Math.sin(i * 1.3 + time * 3.2) * beam.w * 0.3;
          const qx = beam.x + ca * along - sa * off;
          const qz = beam.y + sa * along + ca * off;
          b.colC(b.seg(px, pz, qx, qz, 0.9, beam.w * 0.22, beam.w * 0.18), look.main, 0.86);
          // Thorns hook outward from each vine segment.
          const tip = off + side * beam.w * 0.34;
          b.colC(
            b.seg(
              qx,
              qz,
              beam.x + ca * (along - 0.2) - sa * tip,
              beam.y + sa * (along - 0.2) + ca * tip,
              0.92,
              thorn,
              thorn * 0.4,
            ),
            look.main,
            0.9,
          );
          if (i % 2 === (side > 0 ? 0 : 1))
            r.sprites.colC(r.sprites.bb(qx, 0.95, qz, beam.w * 0.42, r.B), look.alt, 0.62);
          px = qx;
          pz = qz;
        }
      }
      b.colC(b.seg(beam.x, beam.y, ex, ez, 0.92, beam.w * 0.12, beam.w * 0.12), look.alt, 0.7);
      if (Math.random() < particleDt * 14) {
        const d = Math.random() * len;
        r.emit(
          beam.x + ca * d,
          0.9,
          beam.y + sa * d,
          (Math.random() - 0.5) * 1.6,
          0.9,
          (Math.random() - 0.5) * 1.6,
          0.7,
          0.12,
          look.alt,
          { drag: 2.4, grav: 1.2 },
        );
      }
    }
    r.sprites.colC(r.sprites.bb(ex, 1, ez, 1.05, r.B), look.main, 0.36);
    if (Math.random() < particleDt * 28) {
      r.emit(
        ex,
        0.8,
        ez,
        (Math.random() - 0.5) * 6,
        2 + Math.random() * 3,
        (Math.random() - 0.5) * 6,
        0.35,
        0.2,
        look.alt,
        beam.skin === "bramble" ? { drag: 2.4, grav: 2.5 } : { spark: true, drag: 2, grav: 8 },
      );
    }
    return true;
  }
  drawMarks(dt) {
    if (!this.marks.length) return;
    const pool = this.markPool();
    let keep = 0;
    for (const mk of this.marks) {
      mk.life -= dt;
      if (mk.life <= 0) continue;
      this.marks[keep++] = mk;
      const idx = pool.y(mk.x, 0.018 + (keep % 4) * 0.001, mk.z, mk.a, mk.r);
      if (idx >= 0) pool.col(idx, mk.life / mk.max, mk.seed, mk.look / 8);
    }
    this.marks.length = keep;
  }
  drawZones(dt, world) {
    const r = this.r;
    const time = r.time;
    const biome = world.arena ? world.arena.biome.id : this.biomeId();
    if (!world.hazards.length && !world.burnPools?.length) return;
    const pool = (this.zonePool ??= this.cuePool(discXZ(1, 48), MAX.zone, false));
    for (const hazard of world.hazards) {
      if (hazard.done) continue;
      const k = clamp(hazard.t / (hazard.delay || 1), 0, 1);
      const x = hazard.x,
        z = hazard.y,
        rr = hazard.r || 1.2;
      if (hazard.kind === "tether") {
        let seed = this.seeds.get(hazard);
        if (seed == null) this.seeds.set(hazard, (seed = Math.random()));
        this.zoneDetail(hazard, Z.rift, k, seed, dt, time, biome);
        continue;
      }
      const practice = hazard.kind === "dashPractice";
      const look = practice ? Z.target : lookOf(hazard.kind, hazard.src, biome, hazard.chill);
      let seed = this.seeds.get(hazard);
      if (seed == null) this.seeds.set(hazard, (seed = Math.random()));
      r.shadows.y(x, 0.03, z, 0, rr * 2.4);
      const idx = pool.y(x, 0.045, z, 0, rr);
      const dangerous = hazard.dmg > 0 && !hazard.friendly;
      const state = practice || dangerous ? CUE.warning : CUE.friendly;
      pool.col(idx, k, state, look / 8);
      this.zoneDetail(hazard, look, k, seed, dt, time, biome);
    }
    for (const fire of world.burnPools || []) {
      if (fire.hostile && fire.life > 0) pool.col(pool.y(fire.x, 0.047, fire.y, 0, fire.r), 1, CUE.active, Z.burn / 8);
    }
  }
  zoneDetail(hazard, look, k, seed, dt, time, biome) {
    const r = this.r;
    const x = hazard.x,
      z = hazard.y,
      rr = hazard.r || 1.2;
    const q = this.quality;

    if (hazard.kind === "tether") {
      const { ax, ay, bx, by } = hazard;
      this.lane(ax, ay, bx, by, 1.1, 1, CUE.active, Z.rift);
      const pulse = 0.75 + Math.sin(time * 14 + seed * TAU) * 0.25;
      const w = 0.09 + 0.05 * k;
      r.beams.colC(r.beams.seg(ax, ay, bx, by, 0.72, w * 1.6, w * 0.7), RIFT, 0.55 + k * 0.35);
      r.beams.colC(r.beams.seg(ax, ay, bx, by, 0.74, w * 0.65, w * 0.45), WHITE, 0.75 * pulse);
      r.ringPool.colC(r.ringPool.y(ax, 0.08, ay, time * 2.5, 0.65 + 0.15 * pulse), RIFT, 0.62);
      r.ringPool.colC(r.ringPool.y(bx, 0.08, by, -time * 2.5, 0.65 + 0.15 * pulse), RIFT_PINK, 0.62);
      if (Math.random() < dt * q * (10 + 14 * k)) {
        const f = Math.random();
        r.emit(
          ax + (bx - ax) * f,
          0.72,
          ay + (by - ay) * f,
          0,
          0.9,
          0,
          0.35,
          0.14,
          Math.random() < 0.4 ? WHITE : RIFT_PINK,
          { spark: true, drag: 1.5 },
        );
      }
      return;
    }

    if (hazard.kind === "mine" || hazard.kind === "bombMaker" || hazard.crucibleBomb) {
      const P = this.get(hazard.crucibleBomb ? "cinder" : hazard.kind === "mine" ? "mine" : "charge");
      const pop = clamp(hazard.t / 0.12, 0, 1);
      const baseScale = hazard.crucibleBomb ? 0.58 : 1.0;
      const s = baseScale * (0.45 + 0.55 * pop + (k > 0.78 ? Math.sin(time * 38) * 0.06 : 0));
      const yaw = seed * TAU + (hazard.crucibleBomb ? time * 1.8 : 0);
      const py = hazard.crucibleBomb ? 0.36 : 0;
      P.body.y(x, py, z, yaw, s);
      const wick = P.glow.y(x, py, z, yaw, s);
      P.glow.colC(wick, k > 0.72 ? r.warnColor : FIRE_HOT, 0.9 + 0.65 * Math.abs(Math.sin(time * (6 + 18 * k))));
      if (hazard.shootable) {
        // Clear turquoise-gold rotating ring showing players they can shoot this bomb early!
        const pulse = 0.72 + 0.28 * Math.sin(time * 12);
        r.ringPool.colC(
          r.ringPool.y(x, 0.12, z, time * 3.6, hazard.crucibleBomb ? 1.15 : 0.78),
          ACID_LITE,
          0.72 * pulse,
        );
        r.ringPool.colC(
          r.ringPool.y(x, 0.14, z, -time * 2.4, hazard.crucibleBomb ? 0.85 : 0.54),
          FIRE_HOT,
          0.62 * pulse,
        );
      }
      if (Math.random() < dt * q * (8 + k * 20))
        r.emit(x, 0.34, z, (Math.random() - 0.5) * 1.4, 1.8 + k * 2, (Math.random() - 0.5) * 1.4, 0.3, 0.12, FIRE_HOT, {
          spark: true,
          drag: 2,
        });
    }
    if (hazard.sx != null) {
      const hx = hazard.sx + (x - hazard.sx) * k;
      const hz = hazard.sy + (z - hazard.sy) * k;
      const hy = 0.8 + Math.sin(Math.PI * k) * 7;
      const dist = Math.hypot(x - hazard.sx, z - hazard.sy) || 1;
      const pitch = Math.atan2(7 * Math.PI * Math.cos(Math.PI * k), dist);
      const yaw = Math.atan2(z - hazard.sy, x - hazard.sx);
      r.shadows.y(hx, 0.025, hz, 0, 0.9 * (0.4 + 0.6 * k));
      if (hazard.src === "emberKing") {
        const P = this.get("cinder");
        const size = 0.36;
        P.body.col(P.body.yr(hx, hy, hz, yaw, size, size, size, pitch, time * 4), 1, 1, 1);
        P.glow.colC(P.glow.yr(hx, hy, hz, yaw, size, size, size, pitch, time * 4), FIRE_HOT, 1.35);
        if (Math.random() < dt * q * 10) r.emit(hx, hy, hz, 0, 0.3, 0, 0.4, 0.11, FIRE_HOT, { grav: 3, spark: true });
      } else {
        const P = this.get("shell");
        const cold = hazard.chill;
        P.body.yr(hx, hy, hz, yaw, 1.2, 1.2, 1.2, pitch, time * 8);
        P.glow.colC(P.glow.yr(hx, hy, hz, yaw, 1.2, 1.2, 1.2, pitch, time * 8), cold ? ICE : FIRE, cold ? 1.45 : 1.1);
        if (Math.random() < dt * 30 * q)
          r.emit(hx, hy, hz, 0, cold ? -0.2 : 0.3, 0, 0.45, cold ? 0.3 : 0.4, cold ? ICE : SMOKE, {
            drag: 1,
            grow: 1.4,
          });
      }
    }
    if (hazard.kind === "pollen") {
      // Blossom Meadow Pollen-dusted: a swelling golden pollen ring with motes puffing up before it bursts
      r.ringPool.colC(r.ringPool.y(x, 0.08, z, time * 3.4, rr * (0.45 + k * 0.52)), POLLEN_HOT, 0.62 + k * 0.4);
      r.discs.colC(r.discs.y(x, 0.06, z, seed * TAU, rr * (0.3 + k * 0.65)), POLLEN, 0.16 + k * 0.18);
      if (Math.random() < dt * q * (12 + k * 24)) {
        const a = Math.random() * TAU,
          d = rr * (0.2 + Math.random() * 0.65);
        r.emit(
          x + Math.cos(a) * d,
          0.14,
          z + Math.sin(a) * d,
          (Math.random() - 0.5) * 1.4,
          1.2 + k * 1.6,
          (Math.random() - 0.5) * 1.4,
          0.5,
          0.15,
          POLLEN_HOT,
          {
            drag: 2.0,
          },
        );
      }
    }
    switch (look) {
      case Z.glass: {
        const P = this.get("glasshot");
        for (let i = 0; i < 6; i++) {
          const a = seed * TAU + (i * TAU) / 6;
          const d = rr * (0.28 + 0.07 * (i % 3));
          const s = (0.08 + k * 0.14) * rr;
          P.body.col(
            P.body.yr(x + Math.cos(a) * d, 0.03 + k * 0.12, z + Math.sin(a) * d, a, s, s, s, 0.55 + k * 0.45, 0),
            1,
            1,
            1,
          );
        }
        if (Math.random() < dt * q * (10 * k))
          r.emit(x, 0.12, z, 0, 0.5, 0, 0.35, 0.09, SHOT.glass, { spark: true, drag: 2 });
        break;
      }
      case Z.lavaCrack:
      case Z.molten:
        if (Math.random() < dt * q * (6 + 30 * k))
          r.emit(
            x + (Math.random() - 0.5) * rr,
            0.1,
            z + (Math.random() - 0.5) * rr,
            0,
            1 + 2.5 * k,
            0,
            0.6,
            0.16,
            Math.random() < 0.5 ? LAVA : FIRE_HOT,
            { drag: 1, spark: true },
          );
        break;
      case Z.crack:
        if (k > 0.5 && Math.random() < dt * q * (20 * k)) {
          const a = Math.random() * TAU,
            d = Math.random() * rr * k;
          r.emit(
            x + Math.cos(a) * d,
            0.1,
            z + Math.sin(a) * d,
            0,
            0.8,
            0,
            0.5,
            0.25,
            DUST[biome] || DUST.blossomMeadow,
            {
              drag: 2,
              grow: 1,
            },
          );
        }
        break;
      case Z.frost:
        if (Math.random() < dt * q * (12 + 20 * k)) {
          const a = Math.random() * TAU,
            d = rr * (1 - k * Math.random());
          r.emit(x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d, 0, 0.4, 0, 0.7, 0.14, WHITE, { spark: true, drag: 0 });
        }
        break;
      case Z.acid:
        if (Math.random() < dt * q * (8 + 20 * k)) {
          const a = Math.random() * TAU,
            d = Math.random() * rr * (0.2 + 0.8 * k);
          r.emit(x + Math.cos(a) * d, 0.1, z + Math.sin(a) * d, 0, 1 + k, 0, 0.5, 0.16, ACID_LITE, { drag: 2 });
        }
        break;
      case Z.rift:
        if (Math.random() < dt * q * (18 * k + 4)) {
          const a = Math.random() * TAU,
            d = rr * (0.8 + Math.random() * 0.3),
            life = 0.5;
          r.emit(
            x + Math.cos(a) * d,
            0.2 + Math.random() * 0.6,
            z + Math.sin(a) * d,
            (-Math.cos(a) * d) / life,
            0,
            (-Math.sin(a) * d) / life,
            life,
            0.18,
            Math.random() < 0.3 ? RIFT_PINK : RIFT,
            { drag: 0 },
          );
        }
        break;
      case Z.burn:
        if (Math.random() < dt * q * (8 + 14 * k))
          r.emit(
            x + (Math.random() - 0.5) * rr,
            0.15,
            z + (Math.random() - 0.5) * rr,
            0,
            1.4,
            0,
            0.45,
            0.25,
            Math.random() < 0.5 ? FIRE : FIRE_HOT,
            { drag: 1, grow: 0.6 },
          );
        break;
    }
  }
  spikeBurst(x, z, radius) {
    const n = Math.round(clamp(radius * 4, 6, 18));
    const list = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.4;
      const d = radius * (i % 3 === 0 ? 0.25 + Math.random() * 0.3 : 0.6 + Math.random() * 0.35);
      list.push({
        dx: Math.cos(a) * d,
        dz: Math.sin(a) * d,
        a,
        h: (0.8 + Math.random() * 0.9) * Math.min(1.6, 0.55 + radius * 0.3),
        w: 0.12 + Math.random() * 0.1,
        lean: 0.15 + Math.random() * 0.35,
        delay: Math.random() * 0.06,
      });
    }
    if (this.spikes.length <= 12) {
      this.spikes.push({ x, z, t: 0, list, shat: false });
    } else {
      let oldest = 0;
      for (let i = 1; i < this.spikes.length; i++) {
        if (this.spikes[i].t > this.spikes[oldest].t) oldest = i;
      }
      this.spikes[oldest] = { x, z, t: 0, list, shat: false };
    }
  }
  drawSpikes(dt) {
    if (!this.spikes.length) return;
    const P = this.get("spike");
    let keep = 0;
    for (const burst of this.spikes) {
      burst.t += dt;
      if (burst.t > 1.1) continue;
      this.spikes[keep++] = burst;
      if (!burst.shat && burst.t > 0.5) {
        burst.shat = true;
        this.r.debrisBurst(burst.x, burst.z, 0.6, 10, ICE, 0.12, 5);
        this.r.burst(burst.x, burst.z, 0.6, 12, 5, WHITE, 0.45, 0.18, { spark: true, drag: 3 });
      }
      for (const s of burst.list) {
        const t = burst.t - s.delay;
        if (t < 0) continue;
        let h = 0;
        if (t < 0.08) h = t / 0.08;
        else if (t < 0.5) h = 1 - 0.1 * ((t - 0.08) / 0.42);
        else h = Math.max(0, 0.9 * (1 - (t - 0.5) / 0.4));
        if (h <= 0.01) continue;
        P.body.yr(burst.x + s.dx, 0, burst.z + s.dz, s.a, s.w, s.h * h, s.w, -s.lean, 0);
      }
    }
    this.spikes.length = keep;
  }
  pillar(x, z, w, h, color, life) {
    if (this.pillars.length <= 40) {
      this.pillars.push({ x, z, w, h, col: color, t: 0, life });
    } else {
      let oldest = 0;
      for (let i = 1; i < this.pillars.length; i++) {
        if (this.pillars[i].t / this.pillars[i].life > this.pillars[oldest].t / this.pillars[oldest].life) oldest = i;
      }
      const p = this.pillars[oldest];
      p.x = x;
      p.z = z;
      p.w = w;
      p.h = h;
      p.col = color;
      p.t = 0;
      p.life = life;
    }
  }
  drawPillars(dt) {
    let keep = 0;
    const r = this.r;
    for (const p of this.pillars) {
      p.t += dt;
      if (p.t >= p.life) continue;
      this.pillars[keep++] = p;
      const f = p.t / p.life;
      const h = p.h * Math.pow(Math.sin(Math.PI * Math.min(1, f * 1.4 + 0.1)), 0.6);
      r.columns.colC(
        r.columns.y(p.x, 0, p.z, 0, p.w * (1 - f * 0.5), Math.max(0.05, h), p.w * (1 - f * 0.5)),
        p.col,
        1 - f,
      );
    }
    this.pillars.length = keep;
  }
  impact(ev, world, shakeK) {
    const r = this.r;
    const x = ev.x,
      z = ev.y,
      rr = ev.r;
    const biome = world?.arena ? world.arena.biome.id : this.biomeId();
    const dust = DUST[biome] || DUST.blossomMeadow;
    const dustCol = this._dustCol || (this._dustCol = new Color());
    const kind = ev.kind;
    const look = kind === "firePot" ? Z.target : lookOf(kind, ev.src, biome, ev.chill);
    if (!IMPACT_KINDS.has(kind)) {
      return false;
    }
    const shake = (amount) => r.addShake(amount * shakeK);
    if (kind === "pollen") {
      // a soft golden puff of pollen, drifting up and out
      r.burst(x, z, 0.3, 22, 4.5, POLLEN_HOT, 0.6, 0.3, { up: 3, drag: 1.4, grow: 1.6 });
      r.burst(x, z, 0.3, 12, 3.0, POLLEN, 0.7, 0.34, { up: 2, drag: 1.2, grow: 1.4 });
      r.ring(x, z, rr * 0.3, rr * 1.3, POLLEN, 0.32);
      r.flash(x, z, rr * 1.15, 0.42, POLLEN, 7);
      this.mark(x, z, rr * 0.9, M.burn);
      shake(0.08);
      return true;
    }
    switch (look) {
      case Z.glass:
        r.burst(x, z, 0.2, Math.round(10 + rr * 4), 3 + rr, DUST.sunDunes, 0.55, 0.2, { up: 2, drag: 3 });
        r.burst(x, z, 0.4, Math.round(9 + rr * 3), 4 + rr, SHOT.glass, 0.4, 0.12, { up: 4, grav: 8, spark: true });
        r.debrisBurst(x, z, 0.25, Math.round(5 + rr * 2), SHOT.glass, 0.1, 4 + rr);
        r.ring(x, z, 0.2, rr * 1.1, SHOT.glass, 0.3);
        r.flash(x, z, rr * 1.5, 0.75, SHOT.glass, 5);
        this.mark(x, z, rr * 0.9, M.crack);
        shake(0.18);
        break;
      case Z.crack:
      case Z.lavaCrack: {
        r.ring(x, z, rr * 0.3, rr * 1.1, WHITE, 0.3);
        r.ring(x, z, rr * 0.2, rr * 1.4, dust, 0.5, 0.1);
        const n = Math.round(clamp(rr * 7, 8, 28));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + Math.random() * 0.3;
          const s = 3 + rr * 2.2;
          r.emit(
            x + Math.cos(a) * rr * 0.4,
            0.25,
            z + Math.sin(a) * rr * 0.4,
            Math.cos(a) * s,
            0.6,
            Math.sin(a) * s,
            0.6,
            0.45,
            dust,
            { drag: 3, grow: 1.6 },
          );
        }
        r.debrisBurst(
          x,
          z,
          0.3,
          Math.round(clamp(rr * 3, 4, 14)),
          dustCol.copy(dust).multiplyScalar(0.6),
          0.16,
          4 + rr,
        );
        if (look === Z.lavaCrack) {
          r.burst(x, z, 0.3, Math.round(8 + rr * 4), 4 + rr, LAVA_HOT, 0.6, 0.2, {
            up: 6,
            grav: 9,
            spark: true,
            drag: 1,
          });
          r.flash(x, z, rr * 2, 1.15, LAVA, 4);
        } else r.flash(x, z, rr * 1.4, 0.65, r.warnColor, 6);
        this.mark(x, z, rr * 1.1, M.crack);
        shake(kind === "drill" ? 0.1 : 0.25);
        break;
      }
      case Z.molten:
        this.pillar(x, z, rr * 0.45, 2.5 + rr * 1.6, LAVA, 0.5);
        r.burst(x, z, 0.3, Math.round(10 + rr * 6), 3 + rr * 1.5, LAVA, 0.8, 0.45, { up: 7, grav: 9, drag: 1.5 });
        r.burst(x, z, 0.3, 8, 3, LAVA_HOT, 0.5, 0.3, { up: 9, spark: true });
        r.ring(x, z, rr * 0.3, rr * 1.2, LAVA, 0.35);
        r.flash(x, z, rr * 2.6, 1.25, LAVA, 3.5);
        this.mark(x, z, rr * 0.95, M.molten);
        shake(kind === "acornLobber" ? 0.2 : 0.12);
        break;
      case Z.frost:
        this.spikeBurst(x, z, rr);
        r.ring(x, z, rr * 0.3, rr * 1.15, ICE, 0.4);
        r.burst(x, z, 0.3, Math.round(10 + rr * 4), rr * 2, WHITE, 0.6, 0.22, { spark: true, up: 3 });
        r.flash(x, z, rr * 1.8, 0.9, ICE, 4);
        this.mark(x, z, rr * 1.05, M.frost);
        shake(0.1);
        break;
      case Z.acid:
        r.burst(x, z, 0.3, Math.round(14 + rr * 6), 2.5 + rr, ACID, 0.8, 0.35, { up: 6, grav: 12, drag: 1 });
        r.burst(x, z, 0.3, 8, 2, ACID_LITE, 0.5, 0.2, { up: 4, spark: true, grav: 8 });
        r.ring(x, z, rr * 0.3, rr * 1.15, ACID, 0.35);
        r.flash(x, z, rr * 1.8, 0.85, ACID, 4);
        this.mark(x, z, rr * 0.9, M.slime);
        shake(0.12);
        break;
      case Z.rift:
        this.pillar(x, z, rr * 0.22, 11, RIFT, 0.35);
        this.pillar(x, z, rr * 0.1, 12, WHITE, 0.2);
        r.burst(x, z, 0.4, Math.round(12 + rr * 5), 4 + rr * 2, RIFT, 0.5, 0.35, { spark: true });
        r.burst(x, z, 0.4, 6, 3, RIFT_PINK, 0.5, 0.3, { up: 5 });
        r.ring(x, z, rr * 0.2, rr * 1.2, RIFT, 0.35);
        r.flash(x, z, rr * 2.4, 1.35, RIFT, 3.5);
        this.mark(x, z, rr * 0.9, M.rift);
        shake(0.2);
        break;
      case Z.burn: {
        const vol = kind === "volatile";
        r.burst(x, z, 0.3, vol ? 22 : 8, vol ? rr * 3 : 2.5, vol ? FIRE : FIRE_HOT, 0.5, vol ? 0.5 : 0.35, {
          up: 3,
          grow: 0.8,
        });
        if (vol) {
          r.ring(x, z, rr * 0.3, rr * 1.1, FIRE, 0.3);
          r.burst(x, z, 0.4, 10, 7, WHITE, 0.3, 0.2, { spark: true, drag: 4 });
        }
        r.flash(x, z, rr * 1.8, vol ? 1.15 : 0.65, FIRE, 5);
        this.mark(x, z, rr * (vol ? 0.8 : 0.6), M.burn);
        shake(vol ? 0.12 : 0.04);
        break;
      }
      default:
        r.burst(x, z, 0.5, Math.round(8 + rr * 5), rr * 4, FIRE, 0.45, 0.5 + rr * 0.12);
        r.burst(x, z, 0.5, 8, rr * 5, FIRE_HOT, 0.3, 0.2, { spark: true, drag: 4 });
        r.emit(x, 0.6, z, 0, 0, 0, 0.15, rr * 2.2, FIRE_HOT, { drag: 0 });
        for (let i = 0; i < 4; i++) {
          r.smokeView.emit(
            x + (Math.random() - 0.5) * rr,
            0.6,
            z + (Math.random() - 0.5) * rr,
            rr * 0.6,
            0x4a4440,
            0.55,
          );
        }
        r.debrisBurst(x, z, 0.3, 5, dustCol.copy(dust).multiplyScalar(0.5), 0.12, 5);
        r.ring(x, z, rr * 0.3, rr, FIRE, 0.3);
        r.flash(x, z, rr * 1.6, 1.15, FIRE, 4.5);
        this.mark(x, z, rr * 0.75, M.burn);
        shake(kind === "acornLobber" ? 0.25 : 0.1);
    }
    // Heavy enemy blasts bend the air around them; small pops do not.
    if (rr >= 2.2 || kind === "acornLobber" || kind === "stomp" || kind === "rain")
      r.addShockwave?.(x, z, Math.min(0.0055, 0.0025 + rr * 0.0008), rr * 1.5, 0.45);
    return true;
  }
  shots(world, dt = 1 / 60) {
    const r = this.r;
    const time = r.time;
    const basis = r.B;
    for (const shot of world.eb) {
      if (shot.life <= 0) continue;
      const h = enemyShotHeight(shot);
      const kind = shot.kind;
      let color = shot.frost ? FROST_SHOT : SHOT[kind] || SHOT.orb;
      const rim = this.shotRims();
      rim.colC(
        rim.bb(
          shot.x + basis.fx * 0.06,
          h + basis.fy * 0.06,
          shot.y + basis.fz * 0.06,
          Math.max(0.18, shot.r * 1.06),
          basis,
        ),
        WHITE,
      );
      const angle = Math.atan2(shot.vy, shot.vx);
      const ca = Math.cos(angle),
        sa = Math.sin(angle);
      r.shadows.y(shot.x, 0.035, shot.y, 0, Math.max(0.45, shot.r * 3.0));
      let halo = 2.75,
        light = 0.32;
      switch (kind) {
        case "bolt":
        case "fast":
        case "watchTower": {
          const heavy = kind === "watchTower";
          const len = shot.r * (kind === "fast" ? 5.6 : heavy ? 3.8 : 3.1);
          const trail = shot.launchHeight ? Math.min(len, Math.hypot(shot.vx, shot.vy) * shot.age) : len;
          r.ebCore.colC(r.ebCore.y(shot.x, h, shot.y, angle, len * 0.94, shot.r * 0.78, shot.r * 0.78), color, 1.32);
          r.ebCore.col(
            r.ebCore.y(
              shot.x + ca * shot.r * 0.15,
              h + 0.03,
              shot.y + sa * shot.r * 0.15,
              angle,
              len * 0.48,
              shot.r * 0.38,
              shot.r * 0.38,
            ),
            1.0,
            0.96,
            0.9,
          );
          if (trail > 0.02) {
            r.beams.colC(
              r.beams.seg(shot.x - ca * trail, shot.y - sa * trail, shot.x, shot.y, h, heavy ? 0.095 : 0.055, 0.055),
              color,
              0.82,
            );
          }
          if (heavy && Math.random() < dt * 7)
            r.emit(shot.x, h, shot.y, 0, 0.3, 0, 0.16, 0.1, color, { spark: true, drag: 5 });
          break;
        }
        case "shard": {
          const P = this.get("crystal"),
            s = shot.r * 1.4,
            roll = time * 5 + shot.x;
          P.body.col(P.body.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), 1, 1, 1);
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), FROST_SHOT, 0.9);
          break;
        }
        case "starSpider":
        case "astralPulse": {
          const P = this.get("weavershot"),
            s = shot.r * 1.3;
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, time * 8), color, 1.15);
          halo = 3;
          break;
        }
        case "dartSprite":
        case "sunBolt": {
          const P = this.get("dart"),
            s = shot.r * 1.2;
          P.glow.colC(P.glow.y(shot.x, h, shot.y, angle, s, s, s), color, 0.95);
          break;
        }
        case "hiveBalloon": {
          const P = this.get("pod"),
            s = shot.r * 1.3,
            roll = Math.sin(time * 5 + shot.x) * 0.2;
          P.body.col(P.body.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), 1, 1, 1);
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), color, 1.05);
          if (Math.random() < dt * 6)
            r.emit(shot.x - ca * 0.3, h - 0.08, shot.y - sa * 0.3, 0, -0.2, 0, 0.3, 0.12, color, { grav: 2 });
          break;
        }
        case "cinder":
        case "cinderBolt": {
          const P = this.get("cinder"),
            s = shot.r * 1.4,
            roll = time * 3 + shot.x;
          // The dark slug vanished on the lava-lit floor: a molten bead rides on top and the halo is wider and hotter.
          if (!shot.frost) color = FIRE;
          P.body.col(P.body.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), 1, 1, 1);
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), FIRE_HOT, 1.35);
          r.ebCore.colC(r.ebCore.y(shot.x, h + s * 0.72, shot.y, roll, shot.r * 1.15), FIRE, 1.3);
          r.ebCore.col(r.ebCore.y(shot.x, h + s * 0.86, shot.y, 0.7, shot.r * 0.62), 1.0, 0.94, 0.78);
          halo = 3.6;
          light = 0.62;
          if (Math.random() < dt * 8)
            r.emit(shot.x - ca * 0.25, h - 0.04, shot.y - sa * 0.25, 0, 0.35, 0, 0.4, 0.09, FIRE_HOT, {
              grav: 3,
              spark: true,
            });
          break;
        }
        case "petal-ring": {
          const P = this.get("petalRing"),
            size = shot.r * 1.05,
            roll = time * 2.2;
          P.body.col(P.body.yr(shot.x, h, shot.y, angle, size, size, size, 0, roll), 1, 1, 1);
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, size, size, size, 0, roll), color, 0.95);
          r.sprites.colC(r.sprites.bb(shot.x, h, shot.y, shot.r * 2.2, basis), color, 0.28);
          continue;
        }
        case "spore": {
          const P = this.get("spore"),
            s = shot.r * 1.2,
            roll = time * 2 + shot.x;
          if (!shot.frost) color = SPORE_HOT;
          P.body.col(P.body.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), 1, 1, 1);
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), color, 1.2);
          if (Math.random() < dt * 5)
            r.emit(shot.x, h - 0.08, shot.y, 0, -0.3, 0, 0.45, 0.1, ACID_LITE, { grav: 3, drag: 1 });
          halo = 3;
          light = 0.42;
          break;
        }
        case "riftorb": {
          const P = this.get("ringshot"),
            s = shot.r * 0.95;
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle + Math.PI / 2, s, s, s, 0, time * 7 + shot.x), color, 0.95);
          r.sprites.colC(r.sprites.bb(shot.x, h, shot.y, shot.r * 2.5, basis), RIFT_RIM_SHOT, 0.34);
          break;
        }
        case "glass": {
          const P = this.get("glasshot"),
            s = shot.r * 1.2,
            roll = Math.sin(time * 4 + shot.x) * 0.15;
          P.body.col(P.body.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), 1, 1, 1);
          P.glow.colC(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, roll), color, 1.15);
          if (Math.random() < dt * 6)
            r.emit(shot.x - ca * 0.3, h, shot.y - sa * 0.3, 0, 0, 0, 0.18, 0.08, color, { spark: true, drag: 0 });
          halo = 3;
          light = 0.34;
          break;
        }
        default:
          r.ebCore.colC(r.ebCore.y(shot.x, h, shot.y, 0, shot.r * 0.88), color, 1.15);
          r.ebCore.col(r.ebCore.y(shot.x, h + 0.04, shot.y, 0.7, shot.r * 0.44), 1.0, 0.96, 0.9);
      }
      if (shot.frost && kind !== "shard") {
        const P = this.get("crystal"),
          s = shot.r * 1.05;
        P.glow.col(P.glow.yr(shot.x, h, shot.y, angle, s, s, s, 0, time * 9), 0.78, 0.98, 1.15);
        if (Math.random() < dt * 7) r.emit(shot.x, h, shot.y, 0, -0.2, 0, 0.3, 0.1, ICE, { drag: 2 });
      }
      r.sprites.colC(r.sprites.bb(shot.x, h, shot.y, shot.r * halo, basis), color, light);
    }
  }
}

export { M as MARK_LOOK };
