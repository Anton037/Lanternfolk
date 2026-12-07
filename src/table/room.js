// The night around the table. There are no walls: the table stands alone in the dark under its hanging lantern,
// whose warm pool of light holds the cloth, the cards and the Wayfarer, and far off in the dark hang the lanterns
// of other travellers, each over a little table of its own. Each land brings its own night: rose and gold
// lanterns with blossom petals drifting down through the light in the Meadow, frost-blue lanterns and falling
// snow on the Ridge. When the duel turns to night the pool draws in and the stars come out; at the dawn ending
// the dark lifts to a soft morning glow; in a Hushed duel violet light rises out of the dark and the far
// lanterns gutter.
import { Node, mergeStaticNodes } from "../engine/scene.js";
import { workshop, releaseCarving } from "../art/toy-dress.js";
import { flatCut, smoothOutline, place as placeGeo } from "../art/toy-kit.js";
import { carveTableLegs, carveLantern } from "./room-props.js";
import { Color, Vec3 } from "../engine/math.js";
import { BEV, BOX, CYL, CYL8, SPH_LO, TOR, LANTERN, add, group, mat, glowMat, ownGlow, seeded } from "./kit.js";

// a drifting blossom petal: a thin carved chip, lying flat
const PETAL = placeGeo(
  flatCut(
    smoothOutline(
      [
        [0, -0.5],
        [0.45, 0],
        [0, 0.5],
        [-0.45, 0],
      ],
      4,
    ),
    0.2,
    { bevel: 0.07 },
  ),
  { rx: Math.PI / 2 },
);

export const LAND_LOOK = {
  blossomMeadow: {
    rug: 0x5a2a36,
    rugRing: 0xc89a4a,
    // the far lanterns: glass colour, and the faint glow on the little table under each
    far: [0xffc070, 0xffa6bc, 0xffd890],
    farTable: 0x4a2a18,
    stars: 0xfff0d8,
    clear: 0x040203,
    fog: 0x050304,
    dawn: 0x4a3036,
    hemiSky: 0x5a4030,
    sun: 0xffbe78,
    fill: 0x6a5aa0,
    hush: 0x9a6aff,
    grade: { shadow: [0.98, 0.9, 0.92], high: [1.08, 1.0, 0.86], sat: 1.0, con: 1.12, vignette: 2.8 },
  },
  snowRidge: {
    rug: 0x26324a,
    rugRing: 0xa8b8d0,
    far: [0xa8d4ff, 0xfff0c8, 0xc8c0ff],
    farTable: 0x1e2636,
    stars: 0xd8e8ff,
    clear: 0x020306,
    fog: 0x030408,
    dawn: 0x34404e,
    hemiSky: 0x405070,
    sun: 0xffc88a,
    fill: 0x7a9ad8,
    hush: 0x9a7aff,
    grade: { shadow: [0.9, 0.94, 1.08], high: [1.06, 1.0, 0.9], sat: 0.98, con: 1.12, vignette: 2.8 },
  },
};

// the lantern pool: the sun, sky and fill reach only as far as the hanging lantern's light falls (shaders.js)
const POOL = { x: 0, y: 1.0, z: -1.8, radius: 12.5, floor: 0 };
// where the far lanterns hang, out in the dark: x, y, z, size
const FAR = [
  [-14, 2.5, -21, 0.75],
  [16, 5.5, -27, 0.85],
  [-24, 7, -36, 1.0],
  [7, 1.0, -40, 0.9],
  [27, 1.5, -46, 1.0],
  [-6, 9, -52, 1.1],
];
const KEY = 1.75;
const PAGE_LIGHT = new Color(0xfff0dc);
const BLOOM = 0.65;
const _c = new Color();

export class Room {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    this.drift = [];
    this.far = [];
    this.hush = 0;
    this.hushTarget = 0;
  }

  build(land, scene) {
    // the room of the land before is never drawn again: give its GPU buffers back
    releaseCarving(this.root);
    this.root.clear();
    for (const l of this._lights || []) this.lights.remove(l);
    this._lights = [];
    this.drift = [];
    this.far = [];
    this.land = land;
    const L = LAND_LOOK[land] || LAND_LOOK.blossomMeadow;
    this.look = L;
    const R = this.root;
    const rnd = seeded(land.length * 13 + 5);
    const shop = workshop(512, { glow: 1.6 });
    const light = (o) => {
      const l = this.lights.add(o);
      this._lights.push(l);
      return l;
    };

    this.clear = new Color(L.clear);
    this.fog = new Color(L.fog);
    this.dawnCol = new Color(L.dawn);
    this.hushCol = new Color(L.hush);
    scene.clearColor = new Color(L.clear);
    scene.fogColor = new Color(L.fog);
    scene.fogNear = 15;
    scene.fogFar = 30;
    scene.sunDir = new Vec3(0, 1, 0.18).normalize();
    this.sunCol = new Color(L.sun);
    scene.sunColor = new Color(L.sun);
    scene.sunIntensity = 1.1;
    scene.hemiSky = new Color(L.hemiSky);
    scene.hemiGround = new Color(0x140c08);
    scene.hemiIntensity = 0.06;
    scene.fillDir = new Vec3(-0.5, 0.4, -0.7).normalize();
    scene.fillColor = new Color(L.fill);
    scene.fillIntensity = 0.04;
    scene.rimColor = new Color(0xffc890);
    scene.shadowTint = new Color(0x140c14);
    scene.bloomStrength = BLOOM;
    scene.bloomThreshold = 1.05;
    scene.pool = { ...POOL };
    scene.grade = { ...L.grade, shadow: [...L.grade.shadow], high: [...L.grade.high] };
    this.baseSun = 1.1;
    this.baseHemi = 0.06;

    // ---------- a round rug under the table, just catching the spill of the lantern ----------
    add(CYL, mat(L.rug, "cloth"), { y: -4.33, z: -2, sx: 22, sy: 0.06, sz: 22 }, R);
    add(TOR, mat(L.rugRing, "cloth"), { y: -4.3, z: -2, sx: 20, sy: 0.3, sz: 20 }, R);

    // ---------- the table: a thick board on four turned legs ----------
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
    const legs = shop.toy();
    carveTableLegs(legs);
    shop.dress(legs, R);

    // ---------- far off in the dark: other travellers' lanterns over little tables of their own ----------
    // fog never touches them, so they stay small warm points however far away they hang; they sway on long chains
    const cap = ownGlow(0x1e140c, 1, { fog: false });
    for (const [x, y, z, s] of FAR) {
      const k = this.far.length;
      const g = group({ x, y, z }, R);
      const rig = group({}, g);
      const glass = ownGlow(L.far[k % L.far.length], 1.9, { fog: false });
      add(LANTERN, glass, { sx: s, sy: s * 1.7, sz: s }, rig);
      add(CYL8, cap, { y: s * 1.75, sx: s * 1.2, sy: s * 0.3, sz: s * 1.2 }, rig);
      add(CYL8, cap, { y: s * 1.8 + 6, sx: 0.04, sy: 12, sz: 0.04 }, rig);
      // the lit top of the little table below, and its dark edge
      add(CYL, ownGlow(L.farTable, 1, { fog: false }), { y: -s * 1.4, sx: s * 3.4, sy: 0.08, sz: s * 3.4 }, g);
      add(CYL, cap, { y: -s * 1.6, sx: s * 3.5, sy: 0.3, sz: s * 3.5 }, g);
      this.far.push({ rig, glass, base: 1.9, ph: rnd() * 9, sp: 0.3 + rnd() * 0.3 });
    }
    // the stars come out over the dark at night
    this.starMat = ownGlow(L.stars, 2.0, { additive: true, opacity: 0, fog: false });
    for (let k = 0; k < 70; k++)
      add(
        SPH_LO,
        this.starMat,
        { x: -70 + rnd() * 140, y: 4 + rnd() * 40, z: -62 - rnd() * 10, s: 0.08 + rnd() * rnd() * 0.22 },
        R,
      );

    // ---------- the land drifts down through the lantern's light: blossom petals or snow ----------
    const snow = land === "snowRidge";
    for (let k = 0; k < 30; k++) {
      // snow is a softly lit bead; a petal is a little carved, painted chip of wood
      const n = snow
        ? add(SPH_LO, glowMat(0xf4f8ff, 0.55), { s: 0.11 }, R)
        : add(PETAL, mat(0xffb6d0, "paint"), { s: 0.16 }, R);
      this.drift.push({
        n,
        x0: (rnd() - 0.5) * 20,
        z0: -11 + rnd() * 14,
        ph: rnd() * 20,
        sp: 0.45 + rnd() * 0.5,
        top: 11,
      });
    }

    // the Hush: a violet glow that rises out of the dark behind the Wayfarer; its mist curls in over the floor
    // and round the cloth as particles (TableFx.ambient)
    this.hazeLight = light({ x: 0, y: 2, z: -15, color: L.hush, radius: 14, intensity: 0, priority: 2 });

    // ---------- overhead lantern (key light) ----------
    // hung on a long chain that runs up into the dark
    this.overheadRig = group({}, R);
    this.overhead = add(
      LANTERN,
      glowMat(0xffc870, 2.2),
      { x: 0, y: 8.3, z: -1.4, sx: 1.5, sy: 2.6, sz: 1.5 },
      this.overheadRig,
    );
    const frame = shop.toy();
    carveLantern(frame);
    shop.dress(frame, this.overheadRig);
    shop.finish();
    // the key light burns inside this lantern, so its own frame throws no shadow onto the cloth or the storybook
    this.overheadRig.traverse((n) => {
      if (n.material) n.castShadow = false;
    });
    this.keyLight = light({
      x: 0,
      y: 8.4,
      z: -0.8,
      color: 0xffcf8a,
      radius: 11,
      intensity: KEY,
      flicker: 0.03,
      priority: 3,
    });
    this.kindled = 1;
    this.kindleTarget = 1;

    // everything that never moves is baked into a few meshes (one per look), so a phone draws the room cheaply
    mergeStaticNodes(
      R,
      new Set([...this.drift.map((d) => d.n), this.overheadRig, ...this.far.map((f) => f.rig.parent), this.starMat]),
    );
  }

  /** The Keeper's lantern goes down to an ember (0) or burns up again (1); kindling takes a breath or two. */
  kindle(on, instant = false) {
    this.kindleTarget = on ? 1 : 0.18;
    if (instant) this.kindled = this.kindleTarget;
  }

  /**
   * night: 0 the duel's day .. 1 its night (the pool draws in, the stars come out); reading: bent over the map;
   * dawn: 0 .. 1 the dark lifting to morning (the dawn ending).
   */
  update(t, dt, scene, night = 0, reading = 0, dawn = 0) {
    for (const d of this.drift) {
      const fall = ((t * d.sp + d.ph) % 16) / 16;
      d.n.position.set(d.x0 + Math.sin(t * 0.7 + d.ph) * 0.8, d.top - fall * 16, d.z0 + Math.cos(t * 0.5 + d.ph) * 0.5);
      d.n.rotation.set(t * 1.3 + d.ph, t * 0.8, 0);
    }
    this.hush += (this.hushTarget - this.hush) * (1 - Math.exp(-dt * 0.8));
    this.kindled += (this.kindleTarget - this.kindled) * (1 - Math.exp(-dt * 2.2));
    const h = this.hush;
    const lamp = this.kindled;
    // the page wants a whiter light than the lantern's amber, so its painted land keeps its own colours
    scene.sunColor.copy(this.sunCol).lerp(PAGE_LIGHT, reading * 0.6);
    scene.sunIntensity = this.baseSun * (1 - night * 0.3) * (1 - h * 0.45) * (1 - reading * 0.55) * lamp;
    scene.hemiIntensity = this.baseHemi * (1 - night * 0.3) + dawn * 0.16;
    // the pool: tighter at night and in the Hush, wide open at dawn when the whole room is light
    const pool = scene.pool;
    if (pool) {
      pool.radius = POOL.radius * (1 - night * 0.1) * (1 - h * 0.08) * (0.55 + lamp * 0.45) + dawn * 5;
      pool.floor = dawn * 0.25;
    }
    // bent over the storybook map, the lantern sits right above the pale page: soften it and the bloom so the
    // painted land and the ink keep their colour instead of washing out
    if (this.keyLight) this.keyLight.target = (KEY - night * 0.35) * (1 - h * 0.35) * (1 - reading * 0.45) * lamp;
    scene.bloomStrength = BLOOM * (1 - reading * 0.7);
    // the dark itself: a violet tinge in the Hush, a soft morning glow at dawn
    _c.copy(this.clear)
      .lerp(this.hushCol, h * 0.06)
      .lerp(this.dawnCol, dawn);
    scene.clearColor.copy(_c);
    _c.copy(this.fog)
      .lerp(this.hushCol, h * 0.08)
      .lerp(this.dawnCol, dawn);
    scene.fogColor.copy(_c);
    // over the pale storybook page the warm grade eases off, so the painted land keeps its own colours
    const G = this.look.grade,
      g = scene.grade;
    const ease = Math.max(reading * 0.85, dawn * 0.5);
    for (let i = 0; i < 3; i++) {
      g.shadow[i] = G.shadow[i] + (1 - G.shadow[i]) * ease;
      g.high[i] = G.high[i] + (1 - G.high[i]) * ease;
    }
    g.con = G.con + (1 - G.con) * ease;
    g.vignette = G.vignette * (1 - ease * 0.4);
    // the far lanterns sway on their chains; the Hush makes them gutter, morning puts them out
    for (const f of this.far) {
      f.rig.rotation.z = Math.sin(t * f.sp + f.ph) * 0.06;
      f.rig.rotation.x = Math.sin(t * f.sp * 0.7 + f.ph * 2) * 0.04;
      const gutter = 1 - h * (0.55 + 0.25 * Math.sin(t * 3.1 + f.ph * 5));
      f.glass.emissiveIntensity = f.base * gutter * (1 - dawn * 0.85) * (0.92 + 0.08 * Math.sin(t * 2.3 + f.ph));
    }
    const stars = Math.max(0, Math.min(1, (night - 0.4) / 0.5)) * (1 - dawn);
    if (this.starMat) this.starMat.opacity = stars * (0.8 + 0.2 * Math.sin(t * 1.7));
    if (this.hazeLight) this.hazeLight.target = h * 1.3;
  }
}
