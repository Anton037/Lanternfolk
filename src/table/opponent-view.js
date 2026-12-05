// Who sits across the table. The Wayfarer: a hooded traveller whose face is never seen, its cloak
// patched with cloth from every land, a lantern hanging at its side. It works the shadow puppets and
// lays the land creatures' cards. For a Guardian duel the Guardian itself sits down at the table and
// the Wayfarer steps back to stand at the tent flap with its lantern raised.
import { Node } from "../engine/scene.js";
import { closedLathe, lathe } from "../engine/geometry.js";
import { buildGuardian } from "../art/guardians.js";
import {
  BEV,
  BOX as BOX_,
  CYL,
  CYL8,
  CONE,
  SPH,
  SPH_LO,
  TOR,
  TOR_FAT,
  LANTERN,
  add,
  group,
  mat,
  ownGlow,
  lerp,
  ease,
  limb,
} from "./kit.js";
import { anim } from "./tween.js";

const CLOAK = closedLathe(
  [
    [0.05, 0],
    [1.0, 0.0],
    [0.95, 0.25],
    [0.78, 0.6],
    [0.62, 0.85],
    [0.42, 0.98],
    [0.05, 1.0],
  ],
  22,
);
const HOOD = lathe(
  [
    [0.5, -0.06],
    [0.66, 0.12],
    [0.74, 0.4],
    [0.7, 0.7],
    [0.55, 1.0],
    [0.3, 1.28],
    [0.0, 1.5],
  ],
  24,
);
// a sleeve segment for limb(): centred on y, wider at the lower end
const SLEEVE = closedLathe(
  [
    [0.02, -0.5],
    [0.36, -0.5],
    [0.42, -0.1],
    [0.5, 0.3],
    [0.54, 0.5],
    [0.02, 0.5],
  ],
  16,
);
const PATCHES = [0xe58fb0, 0x8fb0d8, 0x6a9a5a, 0xd8743a, 0xd8b86a, 0x7a6ab8];
const CLOAK_COL = 0x3a3446;
// a Guardian sits a little nearer than the Wayfarer did, so its chest and face rise above the puppet screen
const GUARDIAN_Z = -8.4;

export class OpponentView {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    this.wayfarer = this.buildWayfarer();
    this.root.add(this.wayfarer.root);
    this.seatPos = { x: 0, y: 0, z: -10.4 };
    this.flapPos = { x: -7.4, y: -0.4, z: -15.0 };
    this.guardian = null;
    this.mode = "seat";
    this.placeWayfarer("seat", true);
    this.flinch = 0;
    this.reach = 0;
    this.reachLane = 0;
  }

  buildWayfarer() {
    // local space: y = 0 is the table top, the Wayfarer faces +z (the Keeper)
    const root = new Node();
    const body = group({}, root);
    const cloakMat = mat(CLOAK_COL, "cloth");
    const mantleMat = mat(0x4a4258, "cloth");
    // the cloak: falls from narrow shoulders to a wide hem below the table
    add(CLOAK, cloakMat, { y: -4.2, sx: 2.5, sy: 8.4, sz: 2.0 }, body);
    // soft fold lines down the front
    for (let k = -2; k <= 2; k++)
      add(
        SPH_LO,
        mat(0x302a3a, "cloth"),
        { x: k * 0.55, y: 0.9, z: 1.25 - Math.abs(k) * 0.18, sx: 0.16, sy: 3.4, sz: 0.2, rz: k * 0.06 },
        body,
      );
    // short mantle over the shoulders
    add(CLOAK, mantleMat, { y: 2.3, sx: 2.2, sy: 2.2, sz: 1.85 }, body);
    // patches sewn on the mantle and cloak, one from each land, with big cross stitches
    const patchSpots = [
      [-1.05, 3.0, 1.35, 0.3, 0.0],
      [1.0, 2.75, 1.4, -0.25, 0.0],
      [-1.6, 0.9, 1.25, 0.5, 0.4],
      [1.55, 0.6, 1.3, -0.4, -0.4],
      [0.15, 3.5, 1.55, 0.1, 0.0],
      [-0.4, -0.3, 1.75, -0.1, 0.0],
    ];
    patchSpots.forEach(([x, y, z, r, ry], i) => {
      add(BEV, mat(PATCHES[i], "cloth"), { x, y, z, rz: r, ry, sx: 0.62, sy: 0.55, sz: 0.06 }, body);
      for (let k = 0; k < 4; k++)
        add(
          BOX_,
          mat(0xe9d9b6, "cloth"),
          {
            x: x + (k % 2 ? 0.27 : -0.27),
            y: y + (k < 2 ? 0.22 : -0.22),
            z: z + 0.05,
            rz: r + (k % 3 ? 0.78 : -0.78),
            ry,
            sx: 0.16,
            sy: 0.035,
            sz: 0.03,
          },
          body,
        );
    });
    // a knitted scarf wound twice round the neck, one end hanging down
    add(TOR_FAT, mat(0x8a6a3a, "cloth"), { y: 4.0, sx: 1.7, sy: 1.2, sz: 1.5 }, body);
    add(TOR_FAT, mat(0x9a7a46, "cloth"), { y: 4.35, sx: 1.5, sy: 1.0, sz: 1.35, rz: 0.08 }, body);
    add(
      BEV,
      mat(0x8a6a3a, "cloth"),
      { x: 0.6, y: 2.9, z: 1.42, rz: 0.12, rx: -0.12, sx: 0.48, sy: 1.8, sz: 0.12 },
      body,
    );
    for (let k = 0; k < 3; k++)
      add(
        BOX_,
        mat(0xe9d9b6, "cloth"),
        { x: 0.58 + 0.06 * k, y: 2.3 + k * 0.5, z: 1.52 - k * 0.05, rz: 0.12, sx: 0.5, sy: 0.08, sz: 0.04 },
        body,
      );
    // the hood: a deep cowl; inside it there is only darkness, never a face
    const head = group({ y: 5.0, z: 0.75 }, body);
    const cowl = group({ rx: -Math.PI / 2 + 0.22 }, head);
    add(HOOD, mat(0x4a4258, "cloth", { doubleSide: true }), { sx: 1.75, sy: 1.55, sz: 1.9 }, cowl);
    add(SPH, mat(0x0d0912, "cloth", { rimStrength: 0, inkStrength: 0 }), { y: 0.62, sx: 1.7, sy: 1.0, sz: 1.9 }, cowl);
    // a soft fold where the hood meets the cloak
    add(SPH, mat(0x4a4258, "cloth"), { y: 0.9, z: -0.5, sx: 2.2, sy: 1.0, sz: 1.6 }, cowl);
    // the hood's tail falls down the back
    add(CONE, mantleMat, { y: 1.5, z: -0.55, rx: Math.PI - 0.5, sx: 0.7, sy: 1.6, sz: 0.5 }, cowl);
    // arms: wide travelling sleeves bent at the elbow, and gloved hands that work the puppet rods over
    // the screen, lay the cards, and hold up its lantern at the flap
    const arms = [];
    const glove = mat(0x4a3428, "organic");
    const stitch = mat(0x6a5440, "cloth");
    for (const side of [-1, 1]) {
      const upper = add(SLEEVE, cloakMat, {}, root);
      const fore = add(SLEEVE, cloakMat, {}, root);
      const elbow = add(SPH, cloakMat, { s: 0.78 }, root);
      const cuff = add(TOR_FAT, mat(0x2e2838, "cloth"), {}, root);
      const hand = group({}, root);
      // palm and back of the hand, knuckles curled round a rod, a thumb across them
      add(SPH, glove, { sx: 0.62, sy: 0.5, sz: 0.7 }, hand);
      for (let f = 0; f < 4; f++)
        add(SPH, glove, { x: (f - 1.5) * 0.15, y: -0.12, z: 0.3, sx: 0.17, sy: 0.3, sz: 0.2, rx: 0.5 }, hand);
      add(CYL, glove, { x: -side * 0.3, y: -0.02, z: 0.22, rz: side * 1.2, sx: 0.15, sy: 0.36, sz: 0.15 }, hand);
      add(TOR, stitch, { y: 0.24, rx: Math.PI / 2, sx: 0.66, sy: 0.74, sz: 0.5 }, hand);
      // a puppet rod held in the fist, dipping down behind the paper screen
      const rod = add(CYL8, mat(0x5a3a24, "wood"), { y: -0.9, z: 0.35, rx: 0.32, sx: 0.07, sy: 1.8, sz: 0.07 }, hand);
      arms.push({ upper, fore, elbow, cuff, hand, rod, side, rest: { x: side * 2.4, y: 2.15, z: 5.35 } });
    }
    // its own lantern on a hook at its side: a cold, pale flame
    const lantern = group({ x: 2.6, y: 2.2, z: 0.9 }, root);
    add(CYL8, mat(0x2a2630, "metal"), { y: 1.6, sx: 0.06, sy: 1.0, sz: 0.06 }, lantern);
    add(
      LANTERN,
      mat(0xe8f0ff, "crystal", { transparent: true, opacity: 0.35 }),
      { sx: 0.7, sy: 1.0, sz: 0.7 },
      lantern,
    );
    const lflame = add(SPH, ownGlow(0xb8d8ff, 2.6), { y: 0.5, sx: 0.22, sy: 0.4, sz: 0.22 }, lantern);
    add(CONE, mat(0x2a2630, "metal"), { y: 1.15, sx: 0.75, sy: 0.35, sz: 0.75 }, lantern);
    const light = this.lights.add({
      x: 2,
      y: 0,
      z: -9,
      color: 0xa8c8ff,
      radius: 5.5,
      intensity: 0.9,
      flicker: 0.05,
      priority: 2,
    });
    // no face: only the faint warm light of its own lantern caught under the hood, on the chin of the scarf
    const chin = this.lights.add({ x: 0, y: 4.6, z: -9, color: 0xffa860, radius: 1.8, intensity: 0.45, priority: 1 });
    return { root, body, head, arms, lantern, lflame, light, chin };
  }

  placeWayfarer(mode, instant = false) {
    const w = this.wayfarer;
    const to = mode === "seat" ? this.seatPos : this.flapPos;
    this.mode = mode;
    if (instant) {
      w.root.position.set(to.x, to.y, to.z);
      w.root.rotation.y = mode === "seat" ? 0 : 0.55;
      return Promise.resolve();
    }
    const from = { x: w.root.position.x, y: w.root.position.y, z: w.root.position.z, r: w.root.rotation.y };
    return anim(
      1.6,
      (t) => {
        w.root.position.set(
          lerp(from.x, to.x, t),
          lerp(from.y, to.y, t) + Math.sin(t * Math.PI) * 0.4,
          lerp(from.z, to.z, t),
        );
        w.root.rotation.y = lerp(from.r, mode === "seat" ? 0 : 0.55, t);
      },
      ease.inOut,
    );
  }

  /** Seat a Guardian at the table (or nobody: null puts the Wayfarer back in its chair). */
  async setGuardian(type, instant = false) {
    if (this.guardian) {
      this.root.remove(this.guardian.group);
      this.guardian = null;
    }
    if (!type) {
      await this.placeWayfarer("seat", instant);
      return;
    }
    const g = buildGuardian(type);
    this.guardian = g;
    this.guardianType = type;
    g.group.position.set(0, 0, GUARDIAN_Z);
    const s = 1;
    this.gScale = s;
    g.group.scale.set(s, s, s);
    this.root.add(g.group);
    this.phase = 1;
    if (!instant) {
      g.group.scale.set(0.01, 0.01, 0.01);
      const p = this.placeWayfarer("flap");
      await anim(1.4, (t) => g.group.scale.set(s * t, s * t, s * t), ease.back);
      await p;
    } else this.placeWayfarer("flap", true);
  }

  setPhase(n) {
    this.phase = n;
  }

  hurt() {
    this.flinch = 1;
  }

  /** The Wayfarer reaches over the screen to move a puppet or lay a card in a lane. */
  async reachTo(lane) {
    this.reachLane = lane;
    await anim(0.35, (t) => (this.reach = t), ease.out);
    await anim(0.35, (t) => (this.reach = 1 - t), ease.inOut);
  }

  update(t, dt) {
    const w = this.wayfarer;
    this.flinch = Math.max(0, this.flinch - dt * 2.2);
    const breath = Math.sin(t * 1.1);
    w.body.position.y = breath * 0.06;
    w.body.rotation.x = -this.flinch * 0.12;
    w.head.rotation.y = Math.sin(t * 0.31) * 0.18;
    w.head.rotation.x = 0.12 + Math.sin(t * 0.53) * 0.05 + (this.mode === "seat" ? 0.1 : 0);
    // arms: at the table its hands hold the puppet rods above the screen, one reaching out over it to raise
    // a puppet or lay a card in a lane; at the flap one hand hangs by its side and the other holds up the lantern
    const seated = this.mode === "seat";
    for (const a of w.arms) {
      const reaching = this.reach > 0 && a.side > 0 === this.reachLane >= 2;
      const r = reaching ? this.reach : 0;
      const lx = [-3.45, -1.15, 1.15, 3.45][this.reachLane] || 0;
      const sh = { x: a.side * 1.5, y: 3.5 + w.body.position.y, z: 0.35 };
      let hx = a.rest.x + Math.sin(t * 0.7 + a.side) * 0.08,
        hy = a.rest.y + Math.sin(t * 1.3 + a.side * 2) * 0.1,
        hz = a.rest.z;
      if (!seated) {
        const lifts = a.side > 0;
        hx = lifts ? 1.7 : -1.85;
        hy = lifts ? 6.6 + Math.sin(t) * 0.05 : 0.9;
        hz = lifts ? 1.0 : 1.0;
      }
      hx = lerp(hx, lx * 0.85, r);
      hy = lerp(hy, 2.7, r) + Math.sin(r * Math.PI) * 0.6;
      hz = lerp(hz, 6.4, r);
      // the elbow bends outwards and down, so the arm never reads as a straight pole
      const lift = !seated && a.side > 0;
      const el = {
        x: lerp(sh.x, hx, 0.45) + a.side * (lift ? 0.5 : 0.9),
        y: lift ? lerp(sh.y, hy, 0.4) : Math.min(sh.y, hy) - 0.55,
        z: lerp(sh.z, hz, 0.45) - (lift ? 0.1 : 0.5),
      };
      const wr = { x: hx, y: hy + 0.25, z: hz - 0.35 };
      limb(a.upper, sh, el, 0.95);
      limb(a.fore, el, wr, 0.85);
      a.elbow.position.set(el.x, el.y, el.z);
      limb(a.cuff, { x: lerp(el.x, wr.x, 0.92), y: lerp(el.y, wr.y, 0.92), z: lerp(el.z, wr.z, 0.92) }, wr, 1.05);
      a.hand.position.set(hx, hy, hz);
      a.hand.rotation.set(seated ? 0.15 - r * 0.6 : lift ? -0.4 : 0.6, -a.side * 0.25, 0);
      a.rod.visible = seated;
    }
    // the warm light under the hood breathes with its lantern
    const hp = w.root.position;
    w.chin.x = hp.x;
    w.chin.y = hp.y + 4.35 + w.body.position.y;
    w.chin.z = hp.z + 1.7;
    w.chin.target = 0.4 + Math.sin(t * 2.3) * 0.08;
    w.lflame.scale.set(0.22, 0.4 * (1 + Math.sin(t * 6) * 0.06), 0.22);
    // its lantern light follows it
    const lp = w.root.position;
    const rotY = w.root.rotation.y;
    w.light.x = lp.x + Math.cos(rotY) * 2.4;
    w.light.y = lp.y + w.lantern.position.y + 0.5;
    w.light.z = lp.z + 0.6 - Math.sin(rotY) * 2.4;
    w.lantern.rotation.z = Math.sin(t * 0.8) * 0.05;
    if (this.mode === "flap") w.lantern.position.set(1.7, 4.45 + Math.sin(t) * 0.05, 1.0);
    else w.lantern.position.set(2.7, 1.9, 1.0);
    // the Guardian breathes, flinches, and grows into its later phase
    if (this.guardian) {
      const g = this.guardian;
      g.update(t, dt, { phase: this.phase, flinch: this.flinch });
      const s = this.gScale * (1 + Math.sin(t * 1.3) * 0.012) * (1 - this.flinch * 0.05);
      if (g.group.scale.x > this.gScale * 0.9) g.group.scale.set(s, s, s);
      g.group.position.z = GUARDIAN_Z - this.flinch * 0.6;
    }
  }
}
