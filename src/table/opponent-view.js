// Who sits across the table. The Wayfarer: a hooded traveller whose face is never seen, its cloak
// patched with cloth from every land, a lantern hanging at its side. It works the shadow puppets and
// lays the land creatures' cards. For a Guardian duel the Guardian itself sits down at the table and
// the Wayfarer steps back into the dark beside the table with its lantern raised.
import { Node } from "../engine/scene.js";
import { lathe, torus } from "../engine/geometry.js";
import { buildGuardian } from "../art/guardians.js";
import { SPH, add, group, mat, ownGlow, lerp, ease, limb } from "./kit.js";
import { workshop, releaseCarving } from "../art/toy-dress.js";
import { turned, knob, flatCut, smoothProfile, place, aim, tint, dotBand } from "../art/toy-kit.js";
import { anim } from "./tween.js";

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
const PATCHES = ["#e58fb0", "#8fb0d8", "#6a9a5a", "#d8743a", "#d8b86a", "#7a6ab8"];
const CLOAK_COL = 0x3a3446,
  MANTLE_COL = 0x4a4258,
  GLOVE = 0x7a5436;
// where the patches sit on the cloak's paint: [u round the cloak (0.5 = front), height, width (of W), height, tilt]
const PATCH_SPOTS = [
  [0.36, 0.9, 0.06, 0.9, 0.4],
  [0.64, 0.6, 0.055, 0.85, -0.35],
  [0.46, -0.3, 0.05, 0.75, -0.1],
  [0.18, 1.4, 0.05, 0.8, 0.2],
  [0.82, 0.2, 0.05, 0.8, 0.15],
  [0.58, 2.2, 0.045, 0.7, 0.3],
];
/** A patch sewn on with four big cream cross stitches, painted at (x, y), w x h, tilted by rot. */
function patch(ctx, x, y, w, h, rot, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  ctx.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
  ctx.strokeStyle = "#e9d9b6";
  ctx.lineWidth = 2.5;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const cx = (sx * w) / 2,
      cy = (sy * h) / 2;
    ctx.beginPath();
    ctx.moveTo(cx - 5, cy - 5);
    ctx.lineTo(cx + 5, cy + 5);
    ctx.moveTo(cx + 5, cy - 5);
    ctx.lineTo(cx - 5, cy + 5);
    ctx.stroke();
  }
  ctx.restore();
}
// a Guardian sits a little nearer than the Wayfarer did, so its chest and face rise above the puppet screen
const GUARDIAN_Z = -8.4;

export class OpponentView {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    this.wayfarer = this.buildWayfarer();
    this.root.add(this.wayfarer.root);
    this.seatPos = { x: 0, y: 0, z: -10.4 };
    this.asidePos = { x: -7.4, y: -0.4, z: -15.0 };
    this.guardian = null;
    this.mode = "seat";
    this.placeWayfarer("seat", true);
    this.flinch = 0;
    this.reach = 0;
    this.reachLane = 0;
  }

  buildWayfarer() {
    // local space: y = 0 is the table top, the Wayfarer faces +z (the Keeper). It is carved like the folk: a
    // great wooden figure in a painted cloak (toys are carved facing +x and turned to the Keeper when dressed)
    const shop = workshop(1024, { glow: 2.6, turn: -Math.PI / 2 });
    const root = new Node();
    const body = group({}, root);
    const b = shop.toy();
    // the cloak falls from narrow shoulders to a wide hem below the table, painted with folds, patches and a hem
    const cloak = turned(
      smoothProfile(
        [
          [2.5, -4.2],
          [2.38, -2.1],
          [1.95, 0.84],
          [1.55, 2.94],
          [1.05, 4.03],
          [0.12, 4.2],
        ],
        6,
      ),
      40,
    );
    cloak.setColor(CLOAK_COL);
    b.paintTurned(cloak, 512, 320, (ctx, W, H) => {
      const Y = (y) => (1 - (y + 4.2) / 8.4) * H;
      ctx.strokeStyle = "rgba(20,14,28,0.45)";
      ctx.lineWidth = 5;
      for (let i = 0; i < 16; i++) {
        const x = ((i + 0.5) / 16) * W;
        ctx.beginPath();
        ctx.moveTo(x + 4, Y(2.6));
        ctx.quadraticCurveTo(x - 6, Y(0), x + 2, H);
        ctx.stroke();
      }
      // patches from every land, sewn on with big cream cross stitches
      PATCH_SPOTS.forEach(([u, y, w, h, rot], i) =>
        patch(ctx, u * W, Y(y), w * W, h * H * 0.1, rot, PATCHES[i % PATCHES.length]),
      );
      ctx.fillStyle = "#2c2638";
      ctx.fillRect(0, Y(-1.6), W, Y(-2.0) - Y(-1.6));
      dotBand(ctx, W, Y(-1.8), 40, 3, "#e9d9b6");
    });
    place(cloak, { sx: 0.8 });
    b.add("paint", cloak, null);
    // a short mantle over the shoulders with a stitched hem
    const mantle = turned(
      smoothProfile(
        [
          [2.2, 2.3],
          [2.09, 2.85],
          [1.72, 3.62],
          [1.36, 4.17],
          [0.92, 4.46],
          [0.11, 4.5],
        ],
        4,
      ),
      40,
    );
    mantle.setColor(MANTLE_COL);
    b.paintTurned(mantle, 512, 96, (ctx, W, H) => {
      ctx.strokeStyle = "#e9d9b6";
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, H - 8);
      ctx.lineTo(W, H - 8);
      ctx.stroke();
      ctx.setLineDash([]);
      patch(ctx, W * 0.4, H * 0.55, W * 0.07, H * 0.32, 0.25, PATCHES[0]);
      patch(ctx, W * 0.63, H * 0.6, W * 0.06, H * 0.3, -0.2, PATCHES[1]);
      patch(ctx, W * 0.5, H * 0.22, W * 0.05, H * 0.22, 0.05, PATCHES[4]);
    });
    place(mantle, { sx: 0.84 });
    b.add("paint", mantle, null);
    // wooden toggles down the front of the cloak
    for (let k = 0; k < 4; k++)
      b.add(
        "bare",
        aim(
          turned(
            smoothProfile(
              [
                [0.07, 0],
                [0.09, 0.15],
                [0.07, 0.3],
              ],
              2,
            ),
            10,
          ),
          [1.5 + k * 0.07, 2.0 - k * 0.75, 0.15],
          [0, 0, -1],
        ),
        0xc9a274,
      );
    // a knitted scarf wound twice round the neck, one striped end hanging down
    for (const [y, d, w, c1, c2] of [
      [4.0, 1.5, 1.7, 0x8a6a3a, 0xe9d9b6],
      [4.35, 1.35, 1.5, 0x9a7a46, 0xc8503a],
    ]) {
      const ring = place(torus(0.5, 0.17, 10, 36), { y, rx: Math.PI / 2, sx: d, sy: w, sz: 1.2 });
      tint(ring, (x, yy, z) => (Math.floor((Math.atan2(z, x) + Math.PI) * 3) % 2 ? c1 : c2));
      b.add("paint", ring, null);
    }
    const tail = flatCut(
      [
        [-0.24, 0],
        [0.24, 0],
        [0.22, -1.8],
        [-0.22, -1.8],
      ],
      0.12,
      { bevel: 0.04 },
    );
    tail.setColor(0x8a6a3a);
    b.paintCut(tail, 48, 160, (ctx, W, H) => {
      // knitted stripes with little ribs, the same wool as the rings round the neck
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = ["#8a6a3a", "#e9d9b6", "#9a7a46", "#c8503a"][i % 4];
        ctx.fillRect(0, (i / 8) * H, W, H / 8 + 1);
      }
      ctx.strokeStyle = "rgba(40,24,12,0.25)";
      ctx.lineWidth = 1;
      for (let x = 4; x < W; x += 6) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, H);
        ctx.stroke();
      }
    });
    place(tail, { ry: Math.PI / 2, rz: 0.12 });
    place(tail, { x: 1.72, y: 3.95, z: -0.6 });
    b.add("paint", tail, null);
    for (let k = 0; k < 5; k++)
      b.add(
        "paint",
        place(
          turned(
            [
              [0.03, 0],
              [0.025, 0.22],
            ],
            6,
          ),
          { x: 1.82, y: 2.15, z: -0.42 - k * 0.1, rx: Math.PI },
        ),
        0xe9d9b6,
      );
    shop.dress(b, body);
    // the hood: a deep cowl with a stitched rim; inside it there is only darkness, never a face
    const head = group({ y: 5.0, z: 0.75 }, body);
    const cowl = group({ rx: -Math.PI / 2 + 0.22 }, head);
    add(HOOD, mat(MANTLE_COL, "carved", { doubleSide: true }), { sx: 1.75, sy: 1.55, sz: 1.9 }, cowl);
    add(SPH, mat(0x0d0912, "cloth", { rimStrength: 0, inkStrength: 0 }), { y: 0.62, sx: 1.7, sy: 1.0, sz: 1.9 }, cowl);
    const hr = shop.toy();
    const rim = place(torus(0.5, 0.09, 10, 40), { rx: Math.PI / 2, sx: 1.75, sy: 1.9, sz: 1.2 });
    tint(rim, (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) * 6) % 2 ? MANTLE_COL : 0xe9d9b6));
    hr.add("paint", place(rim, { y: -0.04 }), null);
    // a soft fold where the hood meets the cloak, and the hood's tail falling down the back
    hr.add("paint", place(knob(1.1, 0.5, 0.8), { y: 0.9, z: -0.5 }), MANTLE_COL);
    hr.add(
      "paint",
      aim(
        turned(
          smoothProfile(
            [
              [0.34, 0],
              [0.3, 0.6],
              [0.16, 1.2],
              [0.001, 1.5],
            ],
            3,
          ),
          16,
        ),
        [0, 1.3, -0.55],
        [0, -0.5, -1],
      ),
      MANTLE_COL,
    );
    shop.dress(hr, cowl, { turn: 0 });
    // arms: wide travelling sleeves bent at the elbow, and carved gloved hands that work the puppet rods over
    // the screen, lay the cards, and hold up its lantern when it stands aside
    const arms = [];
    for (const side of [-1, 1]) {
      const upper = group({}, root),
        fore = group({}, root),
        elbow = group({}, root),
        cuff = group({}, root),
        hand = group({}, root);
      for (const [n, flare] of [
        [upper, 0.5],
        [fore, 0.54],
      ]) {
        const t = shop.toy();
        const g = turned(
          smoothProfile(
            [
              [0.3, -0.5],
              [0.36, -0.15],
              [0.46, 0.25],
              [flare, 0.5],
            ],
            3,
          ),
          20,
        );
        g.setColor(MANTLE_COL);
        t.paintTurned(g, 96, 48, (ctx, W, H) => {
          // a stitched band at the wide end and soft painted folds
          ctx.fillStyle = "#5a5070";
          ctx.fillRect(0, 0, W, H * 0.16);
          ctx.strokeStyle = "#e9d9b6";
          ctx.setLineDash([4, 4]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(0, H * 0.2);
          ctx.lineTo(W, H * 0.2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.strokeStyle = "rgba(20,14,28,0.45)";
          ctx.lineWidth = 3;
          for (let i = 0; i < 5; i++) {
            ctx.beginPath();
            ctx.moveTo((i / 5) * W + 4, 0);
            ctx.quadraticCurveTo((i / 5) * W - 4, H / 2, (i / 5) * W + 6, H);
            ctx.stroke();
          }
        });
        t.add("paint", g, null);
        shop.dress(t, n, { turn: 0 });
      }
      const e = shop.toy();
      e.add("paint", knob(0.39), CLOAK_COL);
      shop.dress(e, elbow, { turn: 0 });
      const c = shop.toy();
      const band = turned(
        smoothProfile(
          [
            [0.001, -0.5],
            [0.5, -0.5],
            [0.56, -0.2],
            [0.56, 0.2],
            [0.5, 0.5],
            [0.001, 0.5],
          ],
          2,
        ),
        20,
      );
      tint(band, (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) * 4) % 2 ? 0x2e2838 : 0x403850));
      c.add("paint", band, null);
      shop.dress(c, cuff, { turn: 0 });
      // the gloved hand: a carved palm, four curled finger pegs round a rod and a thumb across them
      const h = shop.toy();
      h.add("paint", knob(0.4, 0.3, 0.42), GLOVE);
      for (let f = 0; f < 4; f++)
        h.add(
          "paint",
          aim(
            turned(
              smoothProfile(
                [
                  [0.1, 0],
                  [0.105, 0.17],
                  [0.075, 0.32],
                ],
                2,
              ),
              10,
            ),
            [(f - 1.5) * 0.19, -0.05, 0.3],
            [0, -0.75, 0.6],
          ),
          GLOVE,
        );
      h.add(
        "paint",
        aim(
          turned(
            smoothProfile(
              [
                [0.1, 0],
                [0.095, 0.24],
                [0.07, 0.38],
              ],
              2,
            ),
            10,
          ),
          [-side * 0.26, 0.0, 0.2],
          [side * 1, -0.2, 0.5],
        ),
        GLOVE,
      );
      // a closed knitted wristlet where the glove meets the sleeve
      const wristlet = turned(
        smoothProfile(
          [
            [0.001, 0],
            [0.36, 0],
            [0.4, 0.08],
            [0.4, 0.26],
            [0.34, 0.34],
            [0.001, 0.34],
          ],
          2,
        ),
        18,
      );
      tint(wristlet, (x, y, z) => (Math.floor((Math.atan2(z, x) + Math.PI) * 5) % 2 ? 0x5a4434 : 0x6a5240));
      h.add("paint", place(wristlet, { y: 0.16 }), null);
      shop.dress(h, hand, { turn: 0 });
      // a puppet rod held in the fist, dipping down behind the paper screen
      const rod = group({ y: -0.9, z: 0.35, rx: 0.32 }, hand);
      const r = shop.toy();
      r.add(
        "bare",
        turned(
          smoothProfile(
            [
              [0.04, -0.9],
              [0.035, 0.85],
              [0.06, 0.9],
              [0.001, 0.96],
            ],
            2,
          ),
          8,
        ),
        0x5a3a24,
      );
      shop.dress(r, rod, { turn: 0 });
      arms.push({ upper, fore, elbow, cuff, hand, rod, side, rest: { x: side * 2.4, y: 2.15, z: 5.35 } });
    }
    // its own lantern on a hook at its side: a cold, pale flame behind a brass frame
    const lantern = group({ x: 2.6, y: 2.2, z: 0.9 }, root);
    const lt = shop.toy();
    lt.add(
      "brass",
      turned(
        [
          [0.06, 1.15],
          [0.05, 2.1],
        ],
        8,
      ),
      0x2a2630,
    );
    lt.add(
      "brass",
      turned(
        smoothProfile(
          [
            [0.36, 0],
            [0.4, 0.06],
            [0.36, 0.12],
          ],
          2,
        ),
        16,
      ),
      0x5a5262,
    );
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      lt.add(
        "brass",
        place(
          turned(
            [
              [0.035, 0.1],
              [0.035, 0.95],
            ],
            6,
          ),
          { x: Math.cos(a) * 0.3, z: Math.sin(a) * 0.3 },
        ),
        0x5a5262,
      );
    }
    lt.add(
      "brass",
      place(
        turned(
          smoothProfile(
            [
              [0.001, 0.0],
              [0.45, 0.0],
              [0.3, 0.22],
              [0.08, 0.4],
              [0.001, 0.42],
            ],
            2,
          ),
          16,
        ),
        { y: 0.95 },
      ),
      0x2a2630,
    );
    lt.add(
      "glow",
      place(
        turned(
          smoothProfile(
            [
              [0.26, 0.1],
              [0.3, 0.45],
              [0.26, 0.9],
            ],
            3,
          ),
          16,
        ),
        {},
      ),
      0x6a88b8,
    );
    shop.dress(lt, lantern, { turn: 0 });
    const lflame = add(SPH, ownGlow(0xb8d8ff, 2.6), { y: 0.5, sx: 0.22, sy: 0.4, sz: 0.22 }, lantern);
    shop.finish();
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
    const to = mode === "seat" ? this.seatPos : this.asidePos;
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
      releaseCarving(this.guardian.group);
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
      const p = this.placeWayfarer("aside");
      await anim(1.4, (t) => g.group.scale.set(s * t, s * t, s * t), ease.back);
      await p;
    } else this.placeWayfarer("aside", true);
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
    // a puppet or lay a card in a lane; standing aside one hand hangs by its side and the other holds up the lantern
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
    if (this.mode === "aside") w.lantern.position.set(1.7, 4.45 + Math.sin(t) * 0.05, 1.0);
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
