// The tent around the table: canvas walls, posts, shelves with jars and books, a garland of fairy lights,
// the hanging lantern, the table itself, and an open tent flap with the land outside (blossom orchard
// or snowy pines, with drifting petals or snow). Each land dresses the tent its own way.
import { Node, mergeStaticNodes } from "../engine/scene.js";
import { Color, Vec3 } from "../engine/math.js";
import {
  BEV,
  BOX,
  CYL,
  CYL8,
  CONE,
  SPH,
  SPH_LO,
  TOR,
  LANTERN,
  add,
  group,
  mat,
  glowMat,
  ownGlow,
  seeded,
} from "./kit.js";

export const LAND_LOOK = {
  blossomMeadow: {
    wallA: 0xd9c49a,
    wallB: 0xb0506a,
    rug: 0x7a3a4a,
    sky: [0xffd9b0, 0x9fd0e8],
    nightSky: [0x6a4a7a, 0x1c2450],
    ground: 0x7fb85a,
    garland: [0xffd07a, 0xffa4c4, 0xfff0b8],
    fog: 0x2a1a22,
    clear: 0x1a1016,
    hemiSky: 0x8a7090,
    fill: 0x6a78b8,
    outsideLight: 0xffe0b0,
  },
  snowRidge: {
    wallA: 0xc8d0da,
    wallB: 0x4a6a8a,
    rug: 0x3a4a6a,
    sky: [0xc8d8f0, 0x6a88b8],
    nightSky: [0x3a4a78, 0x0c1638],
    ground: 0xe8f0f8,
    garland: [0xbfe4ff, 0xfff0d0, 0xd8c8ff],
    fog: 0x1a1e2a,
    clear: 0x10141c,
    hemiSky: 0x7a88a8,
    fill: 0x7a9ad8,
    outsideLight: 0xc8dcff,
  },
};

const NIGHT_LIGHT = new Color(0x8ea4ff);
const _c = new Color();

export class Room {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    this.drift = [];
    this.garland = [];
    this.hush = 0;
    this.hushTarget = 0;
  }

  build(land, scene) {
    // the merged tent of the land before is never drawn again: give its GPU buffers back
    this.root.traverse((n) => n.geometry?.merged && n.geometry.releaseGpu());
    this.root.clear();
    for (const l of this._lights || []) this.lights.remove(l);
    this._lights = [];
    this.drift = [];
    this.garland = [];
    this.land = land;
    const L = LAND_LOOK[land] || LAND_LOOK.blossomMeadow;
    this.look = L;
    const R = this.root;
    const rnd = seeded(land.length * 13 + 5);
    const light = (o) => {
      const l = this.lights.add(o);
      this._lights.push(l);
      return l;
    };

    scene.clearColor = new Color(L.clear);
    scene.fogColor = new Color(L.fog);
    scene.fogNear = 16;
    scene.fogFar = 46;
    scene.sunDir = new Vec3(0.25, 0.92, 0.3).normalize();
    scene.sunColor = new Color(0xffd2a0);
    scene.sunIntensity = 0.5;
    scene.hemiSky = new Color(L.hemiSky);
    scene.hemiGround = new Color(0x2a1a14);
    scene.hemiIntensity = 0.34;
    scene.fillDir = new Vec3(-0.5, 0.4, -0.7).normalize();
    scene.fillColor = new Color(L.fill);
    scene.fillIntensity = 0.2;
    scene.rimColor = new Color(0xffc890);
    scene.shadowTint = new Color(0x2a1830);
    scene.bloomStrength = 0.42;
    scene.bloomThreshold = 1.05;
    this.baseSun = 0.5;
    this.baseHemi = 0.34;

    // ---------- floor and rug ----------
    add(BOX, mat(0x3b261c, "wood"), { y: -4.6, sx: 60, sy: 0.4, sz: 60 }, R);
    for (let i = -6; i <= 6; i++)
      add(BOX, mat(i % 2 ? 0x34221a : 0x402a1e, "wood"), { x: i * 2.2, y: -4.38, sx: 2.1, sy: 0.04, sz: 40 }, R);
    add(CYL, mat(L.rug, "cloth"), { y: -4.33, z: -2, sx: 22, sy: 0.06, sz: 22 }, R);
    add(TOR, mat(0xd7a64a, "cloth"), { y: -4.3, z: -2, sx: 20, sy: 0.3, sz: 20 }, R);

    // ---------- tent walls: stripes, with an open flap on the back left ----------
    const FLAP = [-9.6, -4.8];
    for (let i = -5; i <= 5; i++) {
      const x = i * 2.4;
      if (x > FLAP[0] - 0.1 && x < FLAP[1] + 0.1) continue;
      add(
        BOX,
        mat(i % 2 === 0 ? L.wallA : L.wallB, "cloth"),
        { x, y: 3, z: -17, sx: 2.4, sy: 18, sz: 0.3, rx: -0.08 },
        R,
      );
    }
    // the flap: two canvas panels tied back with rope, a lintel above
    add(BOX, mat(L.wallA, "cloth"), { x: -7.2, y: 9.6, z: -17.4, sx: 5.0, sy: 5, sz: 0.3, rx: -0.08 }, R);
    add(
      BOX,
      mat(L.wallB, "cloth"),
      { x: FLAP[0] - 0.4, y: 2.6, z: -16.6, sx: 1.2, sy: 13, sz: 0.25, ry: 0.5, rz: 0.08 },
      R,
    );
    add(
      BOX,
      mat(L.wallB, "cloth"),
      { x: FLAP[1] + 0.4, y: 2.6, z: -16.6, sx: 1.2, sy: 13, sz: 0.25, ry: -0.5, rz: -0.08 },
      R,
    );
    for (const x of [FLAP[0] - 0.3, FLAP[1] + 0.3])
      add(TOR, mat(0xc8a46a, "cloth"), { x, y: 3.2, z: -16.4, rx: Math.PI / 2, sx: 0.8, sy: 0.8, sz: 2 }, R);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++)
        add(
          BOX,
          mat(i % 2 === 0 ? L.wallA : L.wallB, "cloth"),
          { x: side * 14, y: 3, z: -15 + i * 3.2, sx: 0.3, sy: 18, sz: 3.2, rz: side * 0.1 },
          R,
        );
      add(CYL8, mat(0x5a3a24, "wood"), { x: side * 12.6, y: 2, z: -15.6, sx: 0.7, sy: 14, sz: 0.7 }, R);
      add(CYL8, mat(0x5a3a24, "wood"), { x: side * 12.6, y: 2, z: 8, sx: 0.7, sy: 14, sz: 0.7 }, R);
    }
    // roof canvas sloping up to the ridge pole
    add(CYL8, mat(0x5a3a24, "wood"), { y: 19, z: -8, rx: Math.PI / 2, sx: 0.5, sy: 18, sz: 0.5 }, R);

    // ---------- outside, through the flap ----------
    this.buildOutside(R, L, land, rnd, FLAP);
    this.outsideLight = light({
      x: -7.2,
      y: 4,
      z: -15.5,
      color: L.outsideLight,
      radius: 9,
      intensity: 0.9,
      priority: 1,
    });
    this.outsideDay = new Color(L.outsideLight);
    // the Hush at the flap: violet haze that rolls in for a Hushed duel (hidden otherwise)
    this.haze = [];
    for (let k = 0; k < 12; k++) {
      const m = ownGlow(0x8a5ad8, 0.9, { additive: true, opacity: 0 });
      const n = add(SPH_LO, m, { s: 1 }, R);
      this.haze.push({
        n,
        m,
        x: FLAP[0] + 0.6 + rnd() * 4,
        y: -3.6 + rnd() * 4.5,
        z: -15.6 + rnd() * 2.2,
        ph: rnd() * 9,
      });
    }
    this.hazeLight = light({ x: -7.0, y: 1.5, z: -13.5, color: 0x9a6aff, radius: 10, intensity: 0, priority: 2 });

    // ---------- shelves, jars and books ----------
    for (const [sx, sy] of [
      [-10.5, 1.2],
      [4.5, 1.6],
      [8.8, 3.8],
    ]) {
      add(BEV, mat(0x6a4630, "wood"), { x: sx, y: sy, z: -15.8, sx: 4.6, sy: 0.3, sz: 1.2 }, R);
      for (let i = 0; i < 5; i++) {
        const kind = rnd();
        const x = sx - 1.8 + i * 0.9 + rnd() * 0.2;
        if (kind < 0.5)
          add(
            BEV,
            mat([0x7a2f2a, 0x2f4a6a, 0x5a6a2a, 0x8a6a2a][i % 4], "cloth"),
            { x, y: sy + 0.75, z: -15.8, sx: 0.35, sy: 1.2 + rnd() * 0.3, sz: 0.9, rz: (rnd() - 0.5) * 0.15 },
            R,
          );
        else {
          add(
            CYL,
            mat(0xbfd8d0, "crystal", { transparent: true, opacity: 0.55 }),
            { x, y: sy + 0.6, z: -15.8, sx: 0.6, sy: 0.9, sz: 0.6 },
            R,
          );
          add(SPH, glowMat([0x9cff7a, 0xffc85a, 0x9ad8ff][i % 3], 1.5), { x, y: sy + 0.55, z: -15.8, s: 0.25 }, R);
        }
      }
    }
    // the little music box on the shelf (it "plays" the land's tune)
    this.musicBox = group({ x: 8.6, y: 4.1, z: -15.6 }, R);
    add(BEV, mat(0x8a5232, "wood"), { y: 0.3, sx: 1.2, sy: 0.6, sz: 0.8 }, this.musicBox);
    this.musicLid = group({ y: 0.6, z: -0.4 }, this.musicBox);
    add(BEV, mat(0x9a6242, "wood"), { y: 0.05, z: 0.4, sx: 1.25, sy: 0.12, sz: 0.85 }, this.musicLid);
    this.musicLid.rotation.x = -0.9;
    this.musicDancer = add(CONE, mat(0xffd8e8, "cloth"), { y: 0.75, sx: 0.25, sy: 0.4, sz: 0.25 }, this.musicBox);

    // ---------- fairy-light garland ----------
    for (let i = 0; i <= 30; i++) {
      const t = i / 30;
      const x = -12 + t * 24;
      const y = 10.6 - Math.sin(t * Math.PI) * 2.2 - Math.sin(t * Math.PI * 4) * 0.25;
      this.garland.push(add(SPH_LO, glowMat(L.garland[i % 3], 2.2), { x, y, z: -13.5, s: 0.3 }, R));
    }
    light({ x: -6, y: 8.6, z: -13, color: L.garland[0], radius: 9, intensity: 0.8, priority: 1 });
    light({ x: 6, y: 8.6, z: -13, color: L.garland[1], radius: 9, intensity: 0.7, priority: 1 });

    // ---------- land dressing inside the tent ----------
    if (land === "blossomMeadow") {
      // blossom boughs hung from the ridge and a basket of apples
      for (let k = 0; k < 14; k++)
        add(
          SPH_LO,
          mat([0xffb6d0, 0xfff0f4, 0xff9ec4][k % 3], "cloth"),
          { x: -11 + k * 1.7, y: 12.4 - (k % 3) * 0.4, z: -14 + (k % 2), s: 0.7 + rnd() * 0.4 },
          R,
        );
      add(CYL, mat(0xa0743a, "wood"), { x: 10.5, y: -3.6, z: -6, sx: 2, sy: 1.4, sz: 2 }, R);
      for (let k = 0; k < 6; k++)
        add(
          SPH,
          mat(k % 2 ? 0xd84a3a : 0xe8c040, "organic"),
          { x: 10.2 + (k % 3) * 0.4, y: -2.8 + (k > 2 ? 0.3 : 0), z: -6.2 + (k % 2) * 0.5, s: 0.45 },
          R,
        );
    } else if (land === "snowRidge") {
      // wool blankets over a chest, snowshoes on the wall, a little iron stove glowing
      add(BEV, mat(0x5a3a24, "wood"), { x: 10.4, y: -3.4, z: -7, sx: 3, sy: 1.8, sz: 2 }, R);
      add(BEV, mat(0xc8d0e0, "cloth"), { x: 10.4, y: -2.4, z: -7, sx: 3.2, sy: 0.4, sz: 2.2 }, R);
      add(BEV, mat(0x8a3a3a, "cloth"), { x: 10.4, y: -2.1, z: -7, sx: 3.0, sy: 0.3, sz: 2.0, ry: 0.15 }, R);
      for (const x of [6.5, 7.6])
        add(TOR, mat(0x7a5232, "wood"), { x, y: 7, z: -16.6, rx: Math.PI / 2, sx: 0.9, sy: 1.6, sz: 2 }, R);
      add(CYL, mat(0x2a2a30, "metal"), { x: -11, y: -3, z: -9, sx: 1.8, sy: 2.6, sz: 1.8 }, R);
      add(CYL8, mat(0x2a2a30, "metal"), { x: -11, y: 3, z: -9, sx: 0.4, sy: 10, sz: 0.4 }, R);
      add(SPH, glowMat(0xff8a3a, 2.2), { x: -11, y: -3, z: -8.1, sx: 0.8, sy: 0.6, sz: 0.2 }, R);
      light({ x: -10.5, y: -2, z: -7.5, color: 0xff8a3a, radius: 6, intensity: 1.1, flicker: 0.2, priority: 1 });
    }

    // ---------- the table ----------
    const TABLE_W = 17,
      TABLE_D = 12.8;
    add(BEV, mat(0x7a4b2c, "wood"), { y: -0.45, z: -0.2, sx: TABLE_W, sy: 0.9, sz: TABLE_D }, R);
    for (let i = 0; i < 8; i++) {
      const tone = [0x84532f, 0x7a4b2c, 0x8a5a34, 0x744628][i % 4];
      add(
        BOX,
        mat(tone, "wood"),
        {
          x: -TABLE_W / 2 + TABLE_W / 16 + (i * TABLE_W) / 8,
          y: 0.0,
          z: -0.2,
          sx: TABLE_W / 8 - 0.06,
          sy: 0.02,
          sz: TABLE_D - 0.3,
        },
        R,
      );
    }
    for (const [x, z] of [
      [-7.6, -5.8],
      [7.6, -5.8],
      [-7.6, 5.4],
      [7.6, 5.4],
    ])
      add(CYL8, mat(0x5e3a22, "wood"), { x, y: -2.5, z, sx: 0.9, sy: 4.2, sz: 0.9 }, R);

    // ---------- overhead lantern (key light) ----------
    // hung on a chain from the ridge; on a phone (camera higher) it is hoisted out of the way
    this.overheadRig = group({}, R);
    add(CYL, mat(0x3a3036, "metal"), { x: 0, y: 13, z: -1.4, sx: 0.08, sy: 5, sz: 0.08 }, this.overheadRig);
    this.overhead = add(
      LANTERN,
      glowMat(0xffc870, 2.2),
      { x: 0, y: 9.6, z: -1.4, sx: 1.5, sy: 1.7, sz: 1.5 },
      this.overheadRig,
    );
    add(CONE, mat(0x5a4a3a, "metal"), { x: 0, y: 11.2, z: -1.4, sx: 1.8, sy: 0.8, sz: 1.8 }, this.overheadRig);
    this.overheadRig.position.y = this.hoist || 0;
    this.keyLight = light({
      x: 0,
      y: 8.4,
      z: -0.8,
      color: 0xffcf8a,
      radius: 16,
      intensity: 1.45,
      flicker: 0.03,
      priority: 3,
    });

    // everything that never moves is baked into a few meshes (one per look), so a phone draws the tent cheaply
    mergeStaticNodes(
      R,
      new Set([
        ...this.drift.map((d) => d.n),
        ...this.garland,
        this.musicBox,
        this.overheadRig,
        ...this.sky.map((k) => k.mat),
      ]),
    );
  }

  /** Lift the hanging lantern above a phone's higher camera (the key light itself stays put). */
  setHoist(dy) {
    this.hoist = dy;
    if (this.overheadRig) this.overheadRig.position.y = dy;
  }

  buildOutside(R, L, land, rnd, FLAP) {
    // sky card and ground far beyond the flap; the sky turns to dusk and night with the dial, when the moon
    // and the stars come out over the land
    const skyPart = (day, night, k, p) => {
      const m = ownGlow(day, k, { fog: false });
      add(BOX, m, p, R);
      this.sky.push({ mat: m, day: new Color(day), night: new Color(night) });
    };
    this.sky = [];
    skyPart(L.sky[1], L.nightSky[1], 0.85, { x: -7.2, y: 8, z: -32, sx: 30, sy: 26, sz: 0.2 });
    skyPart(L.sky[0], L.nightSky[0], 0.95, { x: -7.2, y: -1, z: -31.8, sx: 30, sy: 6, sz: 0.2 });
    this.starMat = ownGlow(0xfff6e0, 2.2, { additive: true, opacity: 0, fog: false });
    for (let k = 0; k < 46; k++)
      add(
        SPH_LO,
        this.starMat,
        { x: -16 + rnd() * 17, y: 2.5 + rnd() * 15, z: -31.4, s: 0.05 + rnd() * rnd() * 0.16 },
        R,
      );
    this.moonMat = ownGlow(0xfff2d0, 1.9, { transparent: true, opacity: 0, fog: false });
    add(SPH, this.moonMat, { x: -9.8, y: 4.4, z: -31.2, s: 1.7 }, R);
    this.moonHalo = ownGlow(0xc8d0ff, 0.5, { additive: true, opacity: 0, fog: false });
    add(SPH, this.moonHalo, { x: -9.8, y: 4.4, z: -31.3, s: 3.4 }, R);
    this.sky.push({ mat: this.starMat }, { mat: this.moonMat }, { mat: this.moonHalo });
    add(
      BOX,
      mat(L.ground, land === "snowRidge" ? "stone" : "cloth"),
      { x: -7.2, y: -4.5, z: -24, sx: 26, sy: 0.4, sz: 14 },
      R,
    );
    if (land === "blossomMeadow") {
      for (let k = 0; k < 7; k++) {
        const x = FLAP[0] - 4 + k * 1.6 + rnd(),
          z = -20 - rnd() * 8;
        add(CYL8, mat(0x6a4630, "wood"), { x, y: -2.2, z, sx: 0.35, sy: 4.6, sz: 0.35 }, R);
        for (let b = 0; b < 4; b++)
          add(
            SPH,
            mat([0xffb6d0, 0xffd6e4, 0xff9ec4][b % 3], "organic"),
            { x: x + (rnd() - 0.5) * 2, y: 0.6 + rnd() * 1.4, z: z + (rnd() - 0.5) * 1.5, s: 1.6 + rnd() * 0.8 },
            R,
          );
      }
      for (let k = 0; k < 30; k++)
        add(
          CONE,
          mat(0x6aa64a, "organic"),
          { x: FLAP[0] - 5 + rnd() * 12, y: -4.1, z: -18 - rnd() * 10, sx: 0.15, sy: 0.6 + rnd() * 0.4, sz: 0.15 },
          R,
        );
    } else {
      for (let k = 0; k < 8; k++) {
        const x = FLAP[0] - 4 + k * 1.5 + rnd(),
          z = -20 - rnd() * 9,
          h = 4 + rnd() * 3;
        add(CYL8, mat(0x4a3424, "wood"), { x, y: -3.6, z, sx: 0.3, sy: 1.6, sz: 0.3 }, R);
        for (let b = 0; b < 3; b++) {
          add(
            CONE,
            mat(0x2f5a4a, "organic"),
            { x, y: -3 + b * h * 0.25, z, sx: 2.6 - b * 0.7, sy: h * 0.4, sz: 2.6 - b * 0.7 },
            R,
          );
          add(
            CONE,
            mat(0xf4f8ff, "stone"),
            { x, y: -2.6 + b * h * 0.25 + h * 0.12, z, sx: 1.8 - b * 0.55, sy: h * 0.25, sz: 1.8 - b * 0.55 },
            R,
          );
        }
      }
      // distant mountain
      add(CONE, mat(0xb8c8e0, "stone"), { x: -4, y: -1, z: -30, sx: 16, sy: 12, sz: 4 }, R);
      add(CONE, mat(0xffffff, "stone"), { x: -4, y: 3.8, z: -29.8, sx: 6.5, sy: 4.8, sz: 1.8 }, R);
    }
    // drifting petals / snow, just outside and a few that wander in
    const col = land === "snowRidge" ? 0xffffff : 0xffb6d0;
    for (let k = 0; k < 46; k++) {
      const inside = k > 34;
      const n = add(SPH_LO, land === "snowRidge" ? glowMat(col, 0.9) : mat(col, "cloth"), { s: 0.15 }, R);
      n.scale.set(
        land === "snowRidge" ? 0.12 : 0.2,
        land === "snowRidge" ? 0.12 : 0.04,
        land === "snowRidge" ? 0.12 : 0.14,
      );
      this.drift.push({
        n,
        x0: inside ? (rnd() - 0.5) * 22 : FLAP[0] - 3 + rnd() * 9,
        z0: inside ? -12 + rnd() * 10 : -18 - rnd() * 9,
        ph: rnd() * 20,
        sp: 0.5 + rnd() * 0.6,
        top: inside ? 11 : 12,
      });
    }
  }

  /** dim: 0 day .. 1 deep night (the room grows darker at night and only lamps keep the lanes bright) */
  update(t, dt, scene, night = 0) {
    for (const d of this.drift) {
      const fall = ((t * d.sp + d.ph) % 16) / 16;
      d.n.position.set(d.x0 + Math.sin(t * 0.7 + d.ph) * 0.8, d.top - fall * 16, d.z0 + Math.cos(t * 0.5 + d.ph) * 0.5);
      d.n.rotation.set(t * 1.3 + d.ph, t * 0.8, 0);
    }
    this.garland.forEach((g, i) => {
      const k = 0.85 + 0.15 * Math.sin(t * 1.5 + i * 1.7);
      g.scale.set(0.3 * k, 0.3 * k, 0.3 * k);
    });
    if (this.musicDancer) this.musicDancer.rotation.y = t * 1.6;
    this.hush += (this.hushTarget - this.hush) * (1 - Math.exp(-dt * 0.8));
    const h = this.hush;
    scene.sunIntensity = this.baseSun * (1 - night * 0.6) * (1 - h * 0.55);
    scene.hemiIntensity = this.baseHemi * (1 - night * 0.45) * (1 - h * 0.35);
    if (this.keyLight) this.keyLight.target = (1.45 - night * 0.55) * (1 - h * 0.4);
    // dusk outside the flap: the sky darkens, the moon rises, the stars come out and the light turns blue
    for (const k of this.sky) if (k.day) k.mat.color.copy(k.day).lerp(k.night, night);
    const stars = Math.max(0, Math.min(1, (night - 0.55) / 0.35));
    if (this.starMat) {
      this.starMat.opacity = stars * (0.85 + 0.15 * Math.sin(t * 1.7));
      this.moonMat.opacity = stars;
      this.moonHalo.opacity = stars * 0.35;
    }
    if (this.outsideLight) {
      _c.copy(this.outsideDay).lerp(NIGHT_LIGHT, night);
      this.outsideLight.r = _c.r;
      this.outsideLight.g = _c.g;
      this.outsideLight.b = _c.b;
      this.outsideLight.target = 0.9 - night * 0.35;
    }
    if (this.hazeLight) this.hazeLight.target = h * 1.1;
    for (const z of this.haze || []) {
      z.n.visible = h > 0.01;
      if (!z.n.visible) continue;
      const s = 2.8 + Math.sin(t * 0.3 + z.ph) * 0.7;
      z.n.position.set(
        z.x + Math.sin(t * 0.17 + z.ph) * 0.8 + h * 1.2,
        z.y + Math.sin(t * 0.23 + z.ph) * 0.4,
        z.z + h * 1.5,
      );
      z.n.scale.set(s * 1.4, s * 0.8, s);
      z.m.opacity = h * (0.05 + Math.sin(t * 0.5 + z.ph) * 0.02);
    }
  }
}
