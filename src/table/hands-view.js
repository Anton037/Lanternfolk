// The Keeper's own hands at the near edge of the table, carved like the folk: wooden hands in painted knitted
// fingerless gloves (moss wool with a cream rib cuff), ink on the bare wooden fingertips from writing in the
// storybook, and a brass ring with a tiny lantern charm that glows. The right hand reaches out to lay cards,
// relight lamps and tap the lantern; both hands warm up (a rosy glow on the fingertips) near lit lamps.
import { Node } from "../engine/scene.js";
import { group, lerp, ease } from "./kit.js";
import { anim } from "./tween.js";
import { workshop } from "../art/toy-dress.js";
import { turned, knob, smoothProfile, place, aim, tint } from "../art/toy-kit.js";

const WOOL_DARK = "#48603a",
  RIB = "#e9dcc0",
  WOOD = 0xe2bc92,
  INK = 0x2a2c4a,
  SLEEVE = 0x8a4c3a;

/** A turned peg lying along -z from the origin: a finger segment (r0 at the knuckle, r1 at the end). */
function pegZ(len, r0, r1, segs = 14) {
  const g = turned(
    smoothProfile(
      [
        [r0, 0],
        [(r0 + r1) / 2 + 0.01, len * 0.5],
        [r1, len * 0.92],
        [r1 * 0.55, len],
      ],
      2,
    ),
    segs,
  );
  return aim(g, [0, 0, 0], [0, 0, -1]);
}

function buildHand(shop, side) {
  const root = new Node();
  const wrist = group({}, root);
  // the sleeve: a tapered turned sleeve (unit length along y, stretched by setLayout) with a stitched patch,
  // lying back towards the Keeper; a rolled knitted cuff at the wrist end
  const sleeve = group({ y: 0.1, z: 1.4, rx: Math.PI / 2, sx: 0.86, sy: 2.0, sz: 0.8 }, wrist);
  const sv = shop.toy();
  const sg = turned(
    smoothProfile(
      [
        [0.4, -0.5],
        [0.44, -0.2],
        [0.48, 0.2],
        [0.5, 0.5],
      ],
      2,
    ),
    24,
  );
  sg.setColor(SLEEVE);
  sv.paintTurned(sg, 192, 96, (ctx, W, H) => {
    // a hand-knitted jumper: knit ribs, three cable twists down the top, two cream stripes near the wrist
    // and a darned patch with big cross stitches
    ctx.strokeStyle = "rgba(60,24,18,0.35)";
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 48; i++) {
      const x = (i / 48) * W;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (const cx of [0.67, 0.75, 0.83]) {
      ctx.strokeStyle = "#a8624a";
      ctx.lineWidth = 4;
      for (let k = 0; k < 7; k++) {
        const y = (k / 7) * H * 0.78;
        ctx.beginPath();
        ctx.moveTo(W * cx - 5, y);
        ctx.bezierCurveTo(W * cx + 6, y + 3, W * cx + 6, y + 8, W * cx - 5, y + H * 0.11);
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#e9dcc0";
    ctx.fillRect(0, H * 0.8, W, H * 0.045);
    ctx.fillRect(0, H * 0.88, W, H * 0.045);
    ctx.fillStyle = "#4a5a6a";
    ctx.fillRect(W * 0.44, H * 0.3, W * 0.12, H * 0.28);
    ctx.strokeStyle = "#e9d9b6";
    ctx.lineWidth = 1.6;
    for (const [x, y] of [
      [0.44, 0.3],
      [0.56, 0.3],
      [0.44, 0.58],
      [0.56, 0.58],
    ]) {
      ctx.beginPath();
      ctx.moveTo(W * x - 3, H * y - 3);
      ctx.lineTo(W * x + 3, H * y + 3);
      ctx.moveTo(W * x + 3, H * y - 3);
      ctx.lineTo(W * x - 3, H * y + 3);
      ctx.stroke();
    }
  });
  sv.add("paint", sg, null);
  shop.dress(sv, sleeve);
  // the knitted cuff of the glove and the rolled cuff of the sleeve
  const cuff = shop.toy();
  const rib = turned(
    smoothProfile(
      [
        [0.4, 0],
        [0.43, 0.08],
        [0.43, 0.3],
        [0.4, 0.38],
      ],
      2,
    ),
    24,
  );
  rib.setColor(0xe9dcc0);
  cuff.paintTurned(rib, 96, 16, (ctx, W, H) => {
    ctx.strokeStyle = "#c8b896";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.moveTo((i / 24) * W, 0);
      ctx.lineTo((i / 24) * W, H);
      ctx.stroke();
    }
  });
  cuff.add("paint", aim(rib, [0, 0.08, 0.32], [0, 0, -1]), null);
  const roll = turned(
    smoothProfile(
      [
        [0.46, 0],
        [0.52, 0.1],
        [0.52, 0.22],
        [0.46, 0.3],
      ],
      2,
    ),
    24,
  );
  cuff.add("paint", aim(roll, [0, 0.1, 0.65], [0, 0, -1]), 0x9a5a46);
  shop.dress(cuff, wrist);
  // the palm: a carved block of a hand in its painted glove, knit stitches over the back
  const palm = group({ z: -0.55 }, wrist);
  const pt = shop.toy();
  const back = place(knob(0.52, 0.21, 0.52, 28, 14), {});
  back.setColor(0x5f7a4a);
  pt.add(
    "paint",
    pt.paintFacing(
      back,
      [0, 1, 0],
      [-0.55, -0.55, 0.55, 0.55],
      120,
      (ctx, W, H) => {
        ctx.strokeStyle = WOOL_DARK;
        ctx.lineWidth = 2;
        for (let r = 0; r < 7; r++)
          for (let c = 0; c < 8; c++) {
            const x = ((c + 0.5) / 8) * W,
              y = ((r + 0.5) / 7) * H;
            ctx.beginPath();
            ctx.moveTo(x - 4, y - 3);
            ctx.lineTo(x, y + 3);
            ctx.lineTo(x + 4, y - 3);
            ctx.stroke();
          }
        ctx.fillStyle = RIB;
        ctx.fillRect(0, H * 0.04, W, 4);
      },
      0.3,
    ),
    null,
  );
  shop.dress(pt, palm);
  const fingers = [];
  const xs = [-0.33, -0.11, 0.11, 0.33];
  const lens = [0.46, 0.54, 0.5, 0.4];
  xs.forEach((x, i) => {
    const base = group({ x: x * side, y: 0.0, z: -0.45 }, palm);
    const ft = shop.toy();
    // the glove's finger stub with a cream rib edge
    const stub = pegZ(0.26, 0.1, 0.095);
    tint(stub, (px, py, pz) => (pz < -0.2 ? 0xe9dcc0 : 0x5f7a4a));
    ft.add("paint", stub, null);
    shop.dress(ft, base);
    const tip = group({ z: -0.25 }, base);
    const tt = shop.toy();
    const bare = pegZ(lens[i], 0.085, 0.08);
    tint(bare, (px, py, pz) => (pz < -lens[i] * 0.86 ? INK : WOOD));
    tt.add("bare", bare, null);
    let charm = null;
    if (side > 0 && i === 2) {
      // a brass ring with a lantern charm the size of a seed
      tt.add(
        "brass",
        place(
          turned(
            [
              [0.1, 0],
              [0.105, 0.03],
              [0.1, 0.06],
            ],
            16,
          ),
          { z: -0.08, rx: Math.PI / 2 },
        ),
        0xd9a24a,
      );
      tt.add(
        "brass",
        place(
          turned(
            smoothProfile(
              [
                [0.035, 0],
                [0.045, 0.02],
                [0.04, 0.07],
                [0.012, 0.1],
              ],
              2,
            ),
            10,
          ),
          { y: 0.1, z: -0.08 },
        ),
        0xd9a24a,
      );
      charm = tt;
    }
    shop.dress(tt, tip);
    fingers.push({ base, tip, charm });
  });
  // the thumb
  const thumb = group({ x: -0.5 * side, y: -0.04, z: -0.15, ry: 0.7 * side }, palm);
  const th = shop.toy();
  const tstub = pegZ(0.3, 0.12, 0.11);
  tstub.setColor(0x5f7a4a);
  th.add("paint", tstub, null);
  const tb = place(pegZ(0.32, 0.1, 0.09), { z: -0.28 });
  tint(tb, (px, py, pz) => (pz < -0.54 ? INK : WOOD));
  th.add("bare", tb, null);
  shop.dress(th, thumb);
  return { root, wrist, palm, fingers, thumb, sleeve };
}

export class HandsView {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    const shop = workshop(512, { glow: 2.6 });
    this.left = buildHand(shop, -1);
    this.right = buildHand(shop, 1);
    // the charm's flame: lit glass on the right hand's ring finger
    const ring = this.right.fingers[2];
    const ft = shop.toy();
    ft.add("glow", place(knob(0.028, 0.034, 0.028, 10, 8), { y: 0.14, z: -0.08 }), 0xffc860);
    shop.dress(ft, ring.tip);
    const { mats } = shop.finish();
    // the bare wood warms with lamplight (a rosy glow on the fingertips); the charm breathes
    this.skin = mats.bare;
    this.skin.emissive?.setHex?.(0xff7a5a);
    this.charm = mats.glow;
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
    const len = portrait ? 1.5 : 2.1;
    for (const h of [this.left, this.right]) {
      h.sleeve.scale.y = len;
      h.sleeve.position.z = 0.5 + len / 2;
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
    this.skin.emissiveIntensity = this.warm * 0.1;
    this._apply(this.left, this.posL, t, 0);
    this._apply(this.right, this.posR, t, 1);
    for (const h of [this.left, this.right]) {
      h.fingers.forEach((f, i) => {
        const c = h === this.right ? this.curl : 0;
        f.base.rotation.x = -(0.25 + c * 0.5 + Math.sin(t * 0.9 + i) * 0.03);
        f.tip.rotation.x = -(0.25 + c * 0.6);
      });
    }
    {
      this.charm.emissiveIntensity = 2.2 + Math.sin(t * 2.4) * 0.6;
      this.charmLight.x = this.posR.x;
      this.charmLight.y = this.posR.y + 0.4;
      this.charmLight.z = this.posR.z - 0.9;
    }
  }
}
