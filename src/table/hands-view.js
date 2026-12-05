// The Keeper's own hands at the near edge of the table: knitted fingerless gloves (moss wool with a cream
// rib cuff), ink on the fingertips from writing in the storybook, and a brass ring with a tiny lantern
// charm that glows. The right hand reaches out to lay cards, relight lamps and tap the lantern; both
// hands warm up (a rosy glow on the fingertips) when they rest near lit lamps.
import { Node } from "../engine/scene.js";
import { CYL, SPH, SPH_LO, TOR, TOR_FAT, LANTERN, add, group, mat, ownMat, ownGlow, lerp, ease } from "./kit.js";
import { anim } from "./tween.js";

const WOOL = 0x5f7a4a,
  WOOL_DARK = 0x4a6038,
  RIB = 0xe9dcc0,
  SKIN = 0xe8b898,
  INK = 0x2a2c4a,
  SLEEVE = 0x7a4a3a;

function buildHand(side, skinMat) {
  const root = new Node();
  const wool = mat(WOOL, "cloth"),
    woolDark = mat(WOOL_DARK, "cloth"),
    rib = mat(RIB, "cloth");
  const wrist = group({}, root);
  // sleeve running back towards the Keeper, with a turned-up cuff
  const sleeve = add(
    CYL,
    mat(SLEEVE, "cloth"),
    { y: 0.1, z: 2.0, rx: Math.PI / 2, sx: 1.05, sy: 3.2, sz: 0.95 },
    wrist,
  );
  add(TOR_FAT, mat(0x8a5a48, "cloth"), { y: 0.1, z: 0.55, rx: Math.PI / 2, sx: 1.05, sy: 1.05, sz: 1.3 }, wrist);
  // glove rib cuff: little stacked rings
  for (let k = 0; k < 3; k++)
    add(TOR_FAT, rib, { y: 0.08, z: 0.25 - k * 0.13, rx: Math.PI / 2, sx: 0.8, sy: 0.7, sz: 0.9 }, wrist);
  const palm = group({ z: -0.55 }, wrist);
  add(SPH, wool, { sx: 1.05, sy: 0.42, sz: 1.05 }, palm);
  // knitted texture: rows of tiny bumps across the back of the hand
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 5; c++)
      add(
        SPH_LO,
        r % 2 ? woolDark : wool,
        { x: (c - 2) * 0.18, y: 0.17, z: -0.3 + r * 0.17, sx: 0.16, sy: 0.07, sz: 0.12 },
        palm,
      );
  const fingers = [];
  const xs = [-0.33, -0.11, 0.11, 0.33];
  const lens = [0.48, 0.56, 0.52, 0.42];
  xs.forEach((x, i) => {
    const base = group({ x: x * side, y: 0.0, z: -0.45 }, palm);
    add(CYL, wool, { z: -0.12, rx: Math.PI / 2, sx: 0.19, sy: 0.26, sz: 0.17 }, base);
    add(TOR, rib, { z: -0.25, rx: Math.PI / 2, sx: 0.2, sy: 0.2, sz: 0.5 }, base);
    const tip = group({ z: -0.25 }, base);
    add(CYL, skinMat, { z: -lens[i] / 2, rx: Math.PI / 2, sx: 0.16, sy: lens[i], sz: 0.15 }, tip);
    add(SPH, mat(INK, "organic"), { z: -lens[i], y: -0.01, sx: 0.155, sy: 0.14, sz: 0.17 }, tip);
    fingers.push({ base, tip });
  });
  // thumb
  const thumb = group({ x: -0.5 * side, y: -0.04, z: -0.15, ry: 0.7 * side }, palm);
  add(CYL, wool, { z: -0.15, rx: Math.PI / 2, sx: 0.21, sy: 0.32, sz: 0.19 }, thumb);
  add(CYL, skinMat, { z: -0.45, rx: Math.PI / 2, sx: 0.18, sy: 0.32, sz: 0.17 }, thumb);
  add(SPH, mat(INK, "organic"), { z: -0.62, sx: 0.17, sy: 0.15, sz: 0.17 }, thumb);
  let charm = null;
  if (side > 0) {
    // brass ring on the ring finger with a lantern charm the size of a seed
    const f = fingers[2].tip;
    add(TOR, mat(0xd9a24a, "metal"), { z: -0.08, rx: Math.PI / 2, sx: 0.21, sy: 0.21, sz: 0.7 }, f);
    add(LANTERN, mat(0xd9a24a, "metal"), { y: 0.11, z: -0.08, sx: 0.08, sy: 0.1, sz: 0.08 }, f);
    charm = add(SPH, ownGlow(0xffc860, 2.6), { y: 0.15, z: -0.08, s: 0.05 }, f);
  }
  return { root, wrist, palm, fingers, thumb, charm, sleeve };
}

export class HandsView {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    this.skin = ownMat(SKIN, "organic", { emissive: 0xff7a5a, emissiveIntensity: 0 });
    this.left = buildHand(-1, this.skin);
    this.right = buildHand(1, this.skin);
    this.root.add(this.left.root, this.right.root);
    this.restL = { x: -3.3, y: 0.35, z: 6.2, ry: 0.35 };
    this.restR = { x: 3.4, y: 0.35, z: 6.3, ry: -0.3 };
    this.posR = { ...this.restR };
    this.posL = { ...this.restL };
    this.curl = 0;
    this.warm = 0;
    this.charmLight = lights.add({ x: 3.4, y: 0.6, z: 6, color: 0xffb860, radius: 1.4, intensity: 0.5, priority: 1 });
  }

  /** Phones look down from higher up: hands sit wider and the sleeves stay short, so they don't fill the screen. */
  setLayout(portrait) {
    if (this.portrait === portrait) return;
    this.portrait = portrait;
    const len = portrait ? 1.6 : 3.2;
    for (const h of [this.left, this.right]) {
      h.sleeve.scale.y = len;
      h.sleeve.position.z = 0.4 + len / 2;
    }
    // portrait: either side of the fan at the near edge; landscape: out beside the fan, on the table, in view
    this.restL = portrait ? { x: -3.55, y: 0.35, z: 6.6, ry: 0.35 } : { x: -5.0, y: 0.35, z: 4.85, ry: 0.5 };
    this.restR = portrait ? { x: 3.65, y: 0.35, z: 6.7, ry: -0.3 } : { x: 5.05, y: 0.35, z: 4.95, ry: -0.45 };
    this.posL = { ...this.restL };
    if (!this.curl) this.posR = { ...this.restR };
  }

  _apply(h, p, t, idx) {
    h.root.position.set(p.x, p.y + Math.sin(t * 1.2 + idx) * 0.03, p.z);
    h.root.rotation.set(-0.08 + (p.rx || 0), p.ry || 0, (p.rz || 0) + Math.sin(t * 0.8 + idx) * 0.02);
    h.root.scale.set(1.1, 1.1, 1.1);
  }

  /** Move the right hand to a spot on the table (fingertips land there) and wait. */
  async reach(x, z, { y = 0.5, dur = 0.38, hold = 0.12, curl = 0.6 } = {}) {
    const from = { ...this.posR };
    const to = { x: x + 0.15, y, z: z + 1.55, ry: -0.1 - x * 0.02 };
    await anim(
      dur,
      (t) => {
        this.posR.x = lerp(from.x, to.x, t);
        this.posR.y = lerp(from.y, to.y, t) + Math.sin(t * Math.PI) * 0.8;
        this.posR.z = lerp(from.z, to.z, t);
        this.posR.ry = lerp(from.ry, to.ry, t);
        this.curl = curl * t;
      },
      ease.inOut,
    );
    if (hold) await anim(hold, () => {});
  }
  async rest(dur = 0.4) {
    const from = { ...this.posR };
    await anim(
      dur,
      (t) => {
        for (const k of ["x", "y", "z", "ry"]) this.posR[k] = lerp(from[k], this.restR[k], t);
        this.posR.y += Math.sin(t * Math.PI) * 0.3;
        this.curl = lerp(this.curl, 0, t);
      },
      ease.inOut,
    );
  }
  /** A quick tap with the index finger (tapping the lantern, relighting a lamp). */
  async tap(x, z, y = 1.2) {
    await this.reach(x, z, { y, dur: 0.32, hold: 0, curl: 0.2 });
    await anim(0.12, (t) => (this.posR.y = y - Math.sin(t * Math.PI) * 0.25));
    await this.rest(0.35);
  }

  /** warmth 0..1: how much lamplight the hands sit in */
  update(t, dt, warmth = 0, visible = true) {
    this.root.visible = visible;
    this.warm = lerp(this.warm, warmth, 1 - Math.exp(-dt * 1.5));
    this.skin.emissiveIntensity = this.warm * 0.12;
    this._apply(this.left, this.posL, t, 0);
    this._apply(this.right, this.posR, t, 1);
    for (const h of [this.left, this.right]) {
      h.fingers.forEach((f, i) => {
        const c = h === this.right ? this.curl : 0;
        f.base.rotation.x = -(0.25 + c * 0.5 + Math.sin(t * 0.9 + i) * 0.03);
        f.tip.rotation.x = -(0.25 + c * 0.6);
      });
    }
    if (this.right.charm) {
      this.right.charm.material.emissiveIntensity = 2.2 + Math.sin(t * 2.4) * 0.6;
      this.charmLight.x = this.posR.x;
      this.charmLight.y = this.posR.y + 0.4;
      this.charmLight.z = this.posR.z - 0.9;
    }
  }
}
