// The Guardians who take the Wayfarer's seat for the last duel of each land: big carved and painted wooden
// figures, whittled on the same bench as the folk (./toy-kit.js). They sit at the far side of the table as
// guests: local y = 0 is the table top, the model faces +z (the Keeper) and its chest rises above the puppet
// screen. buildGuardian(type) returns { group, update(t, dt, state) } with state = { phase, flinch }.
// Parts are carved facing +x like the folk and turned to face the Keeper when dressed.
// Only the Guardians of the built lands live here; a new land adds its Guardian.
import { Node, MeshNode } from "../engine/scene.js";
import { sphere, torus } from "../engine/geometry.js";
import { tube } from "../engine/sculpt.js";
import { emissiveMaterial } from "./materials.js";
import { workshop } from "./toy-dress.js";
import {
  turned,
  knob,
  flatCut,
  smoothProfile,
  smoothOutline,
  place,
  aim,
  tint,
  flower,
  dotBand,
  TAU,
} from "./toy-kit.js";

const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
const node = (x, y, z, parent) => {
  const n = new Node();
  n.position.set(x, y, z);
  parent.add(n);
  return n;
};

/** A flat-cut five-petal blossom (facing +x), painted with a blush and a seed heart. */
function blossom(toy, at, r, petal = "#ff9ec4", blush = "#ffd8e6", kind = "paint", turn = {}) {
  const out = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    const k = 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5));
    out.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
  }
  const g = flatCut(out, r * 0.22, { bevel: r * 0.07 });
  if (kind === "paint") {
    g.setColor(0xffffff);
    toy.paintCut(g, 40, 40, (ctx, W, H) => {
      const gr = ctx.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, W / 2);
      gr.addColorStop(0, blush);
      gr.addColorStop(1, petal);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(160,60,100,0.45)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU + Math.PI / 2;
        ctx.beginPath();
        ctx.moveTo(W / 2, H / 2);
        ctx.lineTo(W / 2 + Math.cos(a) * W * 0.4, H / 2 - Math.sin(a) * H * 0.4);
        ctx.stroke();
      }
    });
  }
  place(g, { ry: Math.PI / 2, ...turn });
  place(g, { x: at[0], y: at[1], z: at[2] });
  toy.add(kind, g, kind === "paint" ? null : 0xffffff);
  toy.add(
    kind === "glow" ? "glow" : "paint",
    place(knob(r * 0.28, r * 0.28, r * 0.2), { x: at[0] + r * 0.12, y: at[1], z: at[2] }),
    0xf2c040,
  );
  return g;
}

/** A flat-cut leaf with a painted midrib. */
function leaf(toy, at, len, turn, color = 0x7ab04e) {
  const g = flatCut(
    smoothOutline(
      [
        [0, 0],
        [len * 0.45, len * 0.24],
        [len, 0],
        [len * 0.45, -len * 0.2],
      ],
      5,
    ),
    len * 0.08,
    { bevel: len * 0.025 },
  );
  g.setColor(color);
  toy.paintCut(g, 40, 20, (ctx, W, H) => {
    ctx.strokeStyle = "#4f7a34";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();
  });
  place(g, turn);
  place(g, { x: at[0], y: at[1], z: at[2] });
  return toy.add("paint", g, null);
}

/** A six-sided ice prism from `at` along dir (turned with six facets, frosted at the tip). */
function prism(toy, at, h, r, color, tip, dir = [0, 1, 0], kind = "paint") {
  const g = turned(
    [
      [r * 0.7, 0],
      [r, h * 0.12],
      [r, h * 0.72],
      [0.001, h],
    ],
    6,
  );
  tint(g, (x, y) => (y > h * 0.8 ? tip : color));
  aim(g, at, dir);
  return toy.add(kind, g, null);
}

/** A band of carving round a limb: a torus turned to sit across the direction dir at `at`. */
function band(at, dir, radius, thick) {
  const g = place(torus(0.5, thick, 8, 26), { rx: Math.PI / 2, s: radius * 2 });
  return aim(g, at, dir);
}

export function buildGuardian(type) {
  if (type === "blossomStag") return blossomStag();
  if (type === "iceCrystal") return iceCrystal();
  throw new Error(`No Guardian model for "${type}"`);
}

// BLOSSOM MEADOW: the Blossom Stag, a great carved stag toy, sits on the bench like an old friend: forehooves on
// the cloth, a painted coat dappled like a fawn's, a moss mantle starred with flowers, a garland at its throat
// and a bluebell lantern on its breast. Its antlers are carved apple boughs heavy with painted blossom.
function blossomStag() {
  const COAT = 0x9a6a42,
    COAT_LIGHT = 0xc89868,
    CREAM = 0xf3e4cc,
    BARK = 0x6a4a30,
    MOSS = 0x6aa04a,
    HOOF = 0x3a2a20;
  const shop = workshop(1024, { glow: 1.5, turn: -Math.PI / 2 });
  const group = new Node();
  const pose = {};

  // torso, sitting upright: haunches on the bench below the table edge, chest high above the cloth
  const torso = node(0, 0, 0, group);
  const t = shop.toy();
  const body = turned(
    smoothProfile(
      [
        [1.45, -2.1],
        [1.72, -1.2],
        [1.78, 0.0],
        [1.62, 1.2],
        [1.38, 2.2],
        [1.04, 3.0],
        [0.78, 3.5],
      ],
      6,
    ),
    44,
  );
  body.setColor(COAT);
  t.paintTurned(body, 512, 256, (ctx, W, H) => {
    const Y = (y) => (1 - (y + 2.1) / 5.6) * H;
    // a cream chest bib, dappled flanks and a painted border of meadow flowers above the cloth line
    ctx.fillStyle = "#f3e4cc";
    ctx.beginPath();
    ctx.ellipse(W / 2, Y(1.7), W * 0.09, H * 0.3, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#fff4e2";
    for (let i = 0; i < 26; i++) {
      const x = (((i * 0.377) % 1) * 0.36 + (i % 2 ? 0.07 : 0.57)) * W;
      const y = Y(1.2 + ((i * 0.618) % 1) * 1.8);
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "#7a4e2e";
    ctx.fillRect(0, Y(0.55), W, Y(0.25) - Y(0.55));
    for (let i = 0; i < 18; i++) flower(ctx, ((i + 0.5) / 18) * W, Y(0.4), 9, i % 2 ? "#ff9ec4" : "#fff4c8");
    dotBand(ctx, W, Y(0.62), 48, 2, "#f2c040");
  });
  place(body, { sx: 0.82 });
  t.add("paint", body, null);
  // the moss mantle over the shoulders, painted with flowers and a scalloped hem
  const mantle = turned(
    smoothProfile(
      [
        [1.48, 2.05],
        [1.5, 2.45],
        [1.3, 2.95],
        [1.0, 3.3],
        [0.82, 3.42],
      ],
      4,
    ),
    44,
  );
  mantle.setColor(MOSS);
  t.paintTurned(mantle, 512, 96, (ctx, W, H) => {
    ctx.fillStyle = "#4f8a3a";
    for (let i = 0; i < 28; i++) {
      ctx.beginPath();
      ctx.arc(((i + 0.5) / 28) * W, H, W / 60, Math.PI, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++)
      flower(ctx, ((i + 0.25) / 14) * W, H * (0.35 + (i % 2) * 0.25), 8, i % 2 ? "#ffd8e6" : "#fff4c8");
  });
  place(mantle, { sx: 0.86 });
  t.add("paint", mantle, null);
  // forelegs come down from the shoulders and rest their hooves on the table edge
  for (const s of [-1, 1]) {
    const sh = [0.55, 2.2, s * 1.2],
      kn = [1.7, 0.95, s * 1.35],
      ft = [2.65, 0.32, s * 1.25];
    t.add(
      "paint",
      tube([sh, [1.2, 1.7, s * 1.3], kn], (u) => 0.36 - u * 0.06, { segs: 18, steps: 6 }),
      COAT,
    );
    t.add(
      "paint",
      tube([kn, ft], (u) => 0.28 - u * 0.05, { segs: 16, steps: 4 }),
      COAT_LIGHT,
    );
    t.add("paint", place(knob(0.32), { x: kn[0], y: kn[1], z: kn[2] }), COAT);
    t.add("paint", band([2.2, 0.62, s * 1.3], [0.95, -0.6, -s * 0.1], 0.28, 0.2), MOSS);
    t.add("paint", place(knob(0.34, 0.18, 0.28), { x: 2.85, y: 0.17, z: s * 1.25 }), HOOF);
  }
  // the garland of blossoms round the throat
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.95 + (i / 10) * Math.PI * 0.9;
    const at = [0.65 - Math.sin(a) * 0.75 + 0.1, 3.55 + Math.sin(a) * 0.35, -Math.cos(a) * 1.05];
    blossom(t, at, 0.24, i % 2 ? "#ff9ec4" : "#ffd8e6", "#fff4f8", "paint", { ry: Math.PI / 2 + Math.cos(a) * 0.9 });
  }
  shop.dress(t, torso);

  // the bluebell lantern hanging from the garland
  const lamp = node(0, 2.95, 1.55, torso);
  const l = shop.toy();
  l.add(
    "bare",
    tube(
      [
        [0, 0, 0],
        [0.02, -0.25, 0],
        [0, -0.45, 0],
      ],
      0.04,
      { segs: 8, steps: 3 },
    ),
    BARK,
  );
  l.add("paint", place(knob(0.3, 0.08, 0.3), { y: -0.45 }), 0x4f8a3a);
  const bell = turned(
    smoothProfile(
      [
        [0.5, -1.3],
        [0.44, -1.12],
        [0.38, -0.8],
        [0.26, -0.55],
        [0.001, -0.47],
      ],
      4,
    ),
    24,
  );
  bell.setColor(0x7a8ee8);
  l.paintTurned(bell, 192, 64, (ctx, W, H) => {
    ctx.fillStyle = "#5a6ad0";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(((i + 0.5) / 6) * W, 0);
      ctx.lineTo(((i + 0.5) / 6) * W, H);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#5a6ad0";
      ctx.stroke();
    }
    ctx.fillStyle = "#c8d2ff";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(((i + 0.5) / 6) * W, H, W / 14, Math.PI, TAU);
      ctx.fill();
    }
  });
  l.add("paint", bell, null);
  l.add("glow", place(knob(0.3, 0.2, 0.3), { y: -1.3 }), 0xb8c8ff);
  l.add("glow", place(knob(0.12), { y: -1.48 }), 0xe8eeff);
  shop.dress(l, lamp);
  pose.lamp = lamp;

  // neck and head: a long-muzzled deer face turned a little down towards the Keeper
  const neck = node(0, 3.2, 0.2, torso);
  const n = shop.toy();
  n.add(
    "paint",
    tube(
      [
        [0, -0.2, 0],
        [0.25, 0.5, 0],
        [0.5, 1.05, 0],
      ],
      0.62,
      { segs: 22, steps: 5 },
    ),
    COAT,
  );
  n.add("paint", place(knob(0.3, 0.55, 0.42), { x: 0.42, y: 0.45 }), CREAM);
  shop.dress(n, neck);
  const head = node(0, 1.2, 0.65, neck);
  head.rotation.x = 0.05;
  const h = shop.toy();
  const skull = place(knob(0.68, 0.62, 0.72, 40, 26), {});
  skull.setColor(COAT);
  h.add(
    "paint",
    h.paintFacing(skull, [1, 0, 0], [-0.76, -0.66, 0.76, 0.66], 300, (ctx, W, H, toPx) => {
      // a pale blaze down the brow and big glossy eyes with soft lids
      ctx.fillStyle = "#f3e4cc";
      let [x, y] = toPx(0, 0.38);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.1 * 300, 0.3 * 300, 0, 0, TAU);
      ctx.fill();
      for (const s of [-1, 1]) {
        [x, y] = toPx(s * 0.42, 0.12);
        ctx.fillStyle = "#1c120e";
        ctx.beginPath();
        ctx.ellipse(x, y, 0.13 * 300, 0.16 * 300, s * 0.15, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#4a3022";
        ctx.beginPath();
        ctx.ellipse(x, y + 0.03 * 300, 0.09 * 300, 0.1 * 300, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath();
        ctx.arc(x + s * 0.03 * 300, y - 0.06 * 300, 0.04 * 300, 0, TAU);
        ctx.fill();
        // the lid and three lashes
        ctx.strokeStyle = "#2a1a12";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(x, y, 0.14 * 300, 0.17 * 300, s * 0.15, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        ctx.lineWidth = 3;
        for (const d of [-0.5, 0, 0.5]) {
          ctx.beginPath();
          ctx.moveTo(x + (s * 0.08 + d * 0.06) * 300, y - 0.15 * 300);
          ctx.lineTo(x + (s * 0.12 + d * 0.08) * 300, y - 0.21 * 300);
          ctx.stroke();
        }
        // a rosy cheek under each eye
        const g = ctx.createRadialGradient(x, y + 0.24 * 300, 0, x, y + 0.24 * 300, 0.12 * 300);
        g.addColorStop(0, "rgba(240,140,140,0.8)");
        g.addColorStop(1, "rgba(240,140,140,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y + 0.24 * 300, 0.12 * 300, 0, TAU);
        ctx.fill();
      }
    }),
    null,
  );
  // the muzzle runs forward and down, cream at the chin, with a soft dark nose and a painted smile
  const muzzle = aim(
    turned(
      smoothProfile(
        [
          [0.44, 0],
          [0.42, 0.3],
          [0.36, 0.62],
          [0.3, 0.82],
        ],
        3,
      ),
      28,
    ),
    [0.3, -0.18, 0],
    [1, -0.42, 0],
  );
  tint(muzzle, (x, y) => (y < -0.42 + (x - 0.3) * -0.3 ? CREAM : COAT));
  h.add("paint", muzzle, null);
  h.add("paint", place(knob(0.24, 0.17, 0.27), { x: 1.08, y: -0.5 }), 0x2a1a16);
  h.add(
    "paint",
    tube(
      [
        [1.0, -0.72, -0.14],
        [1.06, -0.78, 0],
        [1.0, -0.72, 0.14],
      ],
      0.025,
      { segs: 6, steps: 4 },
    ),
    0x2a1a16,
  );
  // long leaf ears, pink inside
  const ear = smoothOutline(
    [
      [-0.18, 0],
      [0.18, 0],
      [0.2, 0.45],
      [0.0, 0.95],
      [-0.2, 0.45],
    ],
    5,
  );
  for (const s of [-1, 1]) {
    const e = flatCut(ear, 0.1, { bevel: 0.03 });
    e.setColor(COAT);
    h.paintCut(e, 48, 96, (ctx, W, H) => {
      ctx.fillStyle = "#ffd8e6";
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.55, W * 0.28, H * 0.36, 0, 0, TAU);
      ctx.fill();
    });
    place(e, { ry: Math.PI / 2, rx: s * 1.1 });
    place(e, { x: -0.2, y: 0.3, z: s * 0.6 });
    h.add("paint", e, null);
  }
  shop.dress(h, head);
  pose.head = head;

  // antlers: carved apple boughs rooted in the brow, forking up and out, heavy with painted blossom
  const blooms = [];
  const makeAntler = (s) => {
    const a = node(s * 0.42, 0.55, -0.05, head);
    const b = shop.toy();
    // world-space offsets (x across, y up, z towards the Keeper) carved in the +x-forward frame
    const P = (x, y, z) => [z, y, -s * x];
    const branches = [
      [P(0, 0, 0), P(0.35, 0.9, -0.15), 0.2],
      [P(0.35, 0.9, -0.15), P(0.95, 1.8, -0.3), 0.16],
      [P(0.95, 1.8, -0.3), P(1.25, 2.75, -0.2), 0.12],
      [P(0.35, 0.9, -0.15), P(0.15, 1.75, 0.35), 0.11],
      [P(0.95, 1.8, -0.3), P(1.85, 2.3, -0.1), 0.1],
      [P(0.95, 1.8, -0.3), P(0.75, 2.6, 0.25), 0.09],
      [P(1.25, 2.75, -0.2), P(1.6, 3.3, 0.1), 0.07],
      [P(1.85, 2.3, -0.1), P(2.4, 2.55, 0.15), 0.07],
    ];
    for (const [from, to, r] of branches)
      b.add(
        "bare",
        tube([from, to], (u) => r * (1 - u * 0.25), { segs: 10, steps: 2 }),
        BARK,
      );
    b.add("paint", place(knob(0.24), {}), MOSS);
    const tips = [
      [0.15, 1.75, 0.35, 0.36],
      [1.25, 2.75, -0.2, 0.4],
      [0.75, 2.6, 0.25, 0.34],
      [1.6, 3.3, 0.1, 0.32],
      [2.4, 2.55, 0.15, 0.34],
      [1.85, 2.3, -0.1, 0.28],
      [0.6, 1.35, -0.25, 0.26],
    ];
    tips.forEach(([x, y, z, r], i) => {
      const at = P(x, y, z + 0.06);
      blossom(b, at, r * 0.55, i % 2 ? "#ff9ec4" : "#ffc4dc", "#fff4f8", "paint", { rx: i * 0.7 });
      blossom(b, P(x + 0.22, y + 0.16, z - 0.06), r * 0.38, "#ffd8e6", "#ffffff", "paint", { rx: i * 1.3 });
      leaf(b, P(x - 0.2, y - 0.18, z - 0.05), r * 0.9, { rx: s * 0.6, ry: 0.3 + i * 0.5 });
      blooms.push([...at, r, s]);
    });
    shop.dress(b, a);
    a.scale.setScalar(0.82);
    // second phase: the bough's blossoms burst into glowing bloom
    const bud = node(0, 0, 0, a);
    const g = shop.toy();
    for (const [x, y, z, r, side] of blooms)
      if (side === s) blossom(g, [x + 0.1, y, z], r * 1.05, null, null, "glow", { rx: r * 9 });
    shop.dress(g, bud);
    pose["bud" + (s > 0 ? 1 : 0)] = bud;
    return a;
  };
  pose.antlers = [makeAntler(-1), makeAntler(1)];

  // a crown of light opens between the antlers in the second phase
  const phase2 = node(0, 0, 0, head);
  const c = shop.toy();
  for (let i = 0; i < 7; i++) {
    const q = (i / 7) * TAU;
    const p = flatCut(
      smoothOutline(
        [
          [0, 0],
          [0.16, 0.12],
          [0.0, 0.42],
          [-0.16, 0.12],
        ],
        4,
      ),
      0.06,
      { bevel: 0.02 },
    );
    place(p, { rz: q - Math.PI / 2 });
    place(p, { ry: Math.PI / 2 });
    place(p, { x: -0.2, y: 1.75 });
    c.add("glow", p, 0xfff4f8);
  }
  c.add("glow", place(knob(0.2), { x: -0.15, y: 1.75 }), 0xfff0a0);
  shop.dress(c, phase2);
  pose.phase2 = phase2;

  shop.finish();

  // petals drift from the antlers onto the cloth (more of them once it blooms): little carved petals
  const petalGeo = place(
    flatCut(
      smoothOutline(
        [
          [0, -0.5],
          [0.4, 0],
          [0, 0.5],
          [-0.4, 0],
        ],
        4,
      ),
      0.18,
      { bevel: 0.06 },
    ),
    { rx: Math.PI / 2 },
  );
  const petalMat = emissiveMaterial({ color: 0xffc4dc, emissiveIntensity: 0.55 });
  pose.petals = Array.from({ length: 14 }, (_, i) => {
    const m = new MeshNode(petalGeo, petalMat);
    m.scale.set(0.4, 0.4, 0.3);
    group.add(m);
    return { m, seed: i * 1.37, speed: 0.7 + (i % 5) * 0.12, spread: i % 2 ? 1 : -1 };
  });

  const states = { grown: 0 };
  return {
    group,
    update(time, dt, { phase = 1, flinch = 0 } = {}) {
      const k = damp(6, dt);
      states.grown += ((phase >= 2 ? 1 : 0) - states.grown) * damp(2.5, dt);
      const gr = states.grown;
      phase2.visible = gr > 0.02;
      phase2.scale.setScalar(Math.max(0.001, gr * (1 + Math.sin(time * 2.6) * 0.04)));
      for (const i of [0, 1]) {
        pose["bud" + i].visible = phase2.visible;
        pose["bud" + i].scale.setScalar(Math.max(0.001, gr));
      }
      const breath = Math.sin(time * 1.1);
      torso.position.y = breath * 0.05;
      torso.rotation.x = -flinch * 0.12;
      // it looks around the table, tilts its head, and tosses its antlers back when struck
      head.rotation.y += (Math.sin(time * 0.37) * 0.22 - head.rotation.y) * k;
      head.rotation.z += (Math.sin(time * 0.23) * 0.08 - head.rotation.z) * k;
      head.rotation.x += (0.05 - flinch * 0.45 + Math.sin(time * 0.6) * 0.04 - head.rotation.x) * k;
      for (const [i, a] of pose.antlers.entries()) {
        const s = i ? 1 : -1;
        a.rotation.z += (s * (Math.sin(time * 1.3 + i) * 0.03 - flinch * 0.12) - a.rotation.z) * k;
      }
      lamp.rotation.x = Math.sin(time * 1.6) * (0.08 + flinch * 0.3);
      lamp.rotation.z = Math.sin(time * 1.1) * 0.05;
      // falling petals, in group space: from antler height down to the cloth, tumbling side to side
      const count = 6 + Math.round(gr * 8);
      pose.petals.forEach((q, i) => {
        q.m.visible = i < count;
        if (!q.m.visible) return;
        const life = (time * q.speed * 0.22 + q.seed) % 1;
        q.m.position.set(
          q.spread * (1.2 + (q.seed % 1.6)) + Math.sin(time * 1.7 + q.seed * 3) * 0.4,
          8.6 - life * 8.4,
          1.0 + (q.seed % 1) * 2.2 + life * 1.4,
        );
        q.m.rotation.set(time * 2 + q.seed, q.seed, Math.sin(time * 3 + q.seed) * 0.8);
      });
    },
  };
}

// SNOW RIDGE: the Ice Crystal is a person carved in midnight-blue painted wood, whittled in crisp facets: a robe
// painted with big snowflakes and frosted facet edges, a shawl of pale ice prisms, long crystal fingers spread round
// a little lantern of ice on the table, a frost-white porcelain face under a crown of glowing icicles, and a cold
// heart shining in a silver cage on its chest.
function iceCrystal() {
  const DEEP = 0x173a66,
    MID = 0x2e6fa8,
    ICE = 0x4aa6dc,
    PALE = 0x9fd6f2,
    FROST = 0xeaf8ff,
    SILVER = 0xa9c8e0;
  const shop = workshop(1024, { glow: 1.5, turn: -Math.PI / 2 });
  const group = new Node();
  const pose = {};

  const torso = node(0, 0, 0, group);
  const t = shop.toy();
  // the robe: an eight-faceted turned body, deep blue at the hem fading to pale at the shoulders
  const robe = turned(
    [
      [1.6, -2.2],
      [1.55, -1.2],
      [1.3, -0.1],
      [1.08, 0.9],
      [1.18, 1.9],
      [1.62, 2.75],
      [1.5, 3.1],
      [1.0, 3.45],
      [0.5, 3.7],
    ],
    8,
  );
  robe.setColor(ICE);
  t.paintTurned(robe, 512, 256, (ctx, W, H) => {
    const gr = ctx.createLinearGradient(0, H, 0, 0);
    gr.addColorStop(0, "#102a52");
    gr.addColorStop(0.5, "#24609c");
    gr.addColorStop(1, "#8cc6ec");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
    const Y = (y) => (1 - (y + 2.2) / 5.9) * H;
    // frost along every carved facet edge, so the robe reads as cut ice
    ctx.strokeStyle = "rgba(214, 238, 255, 0.45)";
    ctx.lineWidth = 3;
    for (let k = 0; k < 8; k++) {
      ctx.beginPath();
      ctx.moveTo((k / 8) * W, Y(-2.2));
      ctx.lineTo((k / 8) * W, Y(2.9));
      ctx.stroke();
    }
    // big painted six-armed snowflakes, each arm with two little branches
    ctx.strokeStyle = "#f2faff";
    ctx.lineCap = "round";
    for (let i = 0; i < 14; i++) {
      const x = (((i * 0.377) % 1) + 0.5 / 8) * W,
        y = Y(-1.6 + ((i * 0.618) % 1) * 3.8),
        r = 11 + (i % 3) * 4;
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU,
          c = Math.cos(a),
          sn = Math.sin(a);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + c * r, y + sn * r);
        for (const b of [-1, 1]) {
          ctx.moveTo(x + c * r * 0.6, y + sn * r * 0.6);
          ctx.lineTo(
            x + c * r * 0.6 + Math.cos(a + b * 0.8) * r * 0.32,
            y + sn * r * 0.6 + Math.sin(a + b * 0.8) * r * 0.32,
          );
        }
        ctx.stroke();
      }
    }
    ctx.fillStyle = "#d0e2ec";
    ctx.fillRect(0, Y(-1.95), W, Y(-2.2) - Y(-1.95));
    dotBand(ctx, W, Y(-2.07), 40, 2.5, "#102a52");
    ctx.fillStyle = "#a6d6f4";
    ctx.fillRect(0, 0, W, Y(2.9));
    dotBand(ctx, W, Y(2.9), 40, 3, "#ffffff");
  });
  place(robe, { sx: 0.78 });
  t.add("paint", robe, null);
  // a silver clasp at the throat
  t.add("brass", place(torus(0.5, 0.16, 8, 26), { x: 0.75, y: 3.55, ry: Math.PI / 2, rx: 0.4, s: 0.5 }), SILVER);
  // arms of faceted ice, hands of long crystal fingers laid flat on the table
  for (const s of [-1, 1]) {
    const sh = [0.2, 3.0, s * 1.75],
      el = [1.0, 1.3, s * 2.15],
      wr = [2.3, 0.3, s * 1.75];
    t.add("paint", tube([sh, el], 0.38, { segs: 6, steps: 3 }), DEEP);
    t.add("paint", tube([el, wr], 0.3, { segs: 6, steps: 3 }), MID);
    t.add("paint", place(knob(0.36, 0.36, 0.36, 8, 6), { x: el[0], y: el[1], z: el[2] }), DEEP);
    t.add("brass", band([1.95, 0.55, s * 1.83], [1.3, -1, s * 0.4], 0.3, 0.14), FROST);
    t.add("paint", place(knob(0.38, 0.16, 0.42, 8, 6), { x: 2.55, y: 0.2, z: s * 1.7 }), PALE);
  }
  shop.dress(t, torso);
  // the shawl of frost prisms and the crystal fingers, in clear ice
  const ice = shop.toy();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 0.8;
    const at = [0.2 - Math.sin(a) * 0.9, 3.0, -Math.cos(a) * 1.6];
    prism(ice, at, 1.0 - Math.abs(i - 4) * 0.05, 0.17, i % 2 ? ICE : PALE, 0xffffff, [
      -Math.sin(a) * 0.7,
      1,
      -Math.cos(a) * 1.4,
    ]);
  }
  for (const s of [-1, 1])
    for (let f = 0; f < 4; f++)
      prism(
        ice,
        [2.75, 0.1, s * (1.4 + f * 0.2)],
        0.9 - Math.abs(f - 1.5) * 0.12,
        0.08,
        f % 2 ? PALE : FROST,
        0xffffff,
        [1, -0.05, s * (f - 1.5) * 0.12],
      );
  // a little lantern of ice stands on the cloth between its hands: a silver foot and cap round a glowing crystal
  ice.add(
    "brass",
    place(
      turned(
        [
          [0.001, 0],
          [0.42, 0],
          [0.36, 0.1],
          [0.22, 0.16],
        ],
        12,
      ),
      { x: 2.85, y: 0, z: 0 },
    ),
    SILVER,
  );
  prism(ice, [2.85, 0.12, 0], 1.0, 0.24, 0xc8ecff, 0xffffff, [0, 1, 0], "glow");
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * TAU + 0.4;
    prism(
      ice,
      [2.85 + Math.cos(a) * 0.2, 0.12, Math.sin(a) * 0.2],
      0.55,
      0.11,
      0xa8dcff,
      0xffffff,
      [Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4],
      "glow",
    );
  }
  ice.add("brass", place(torus(0.5, 0.12, 8, 20), { x: 2.85, y: 0.16, rx: Math.PI / 2, s: 0.62 }), SILVER);
  shop.dress(ice, torso);
  // the cold heart, held in a silver cage of wire
  const heart = node(0, 1.9, 1.05, torso);
  const hz = shop.toy();
  prism(hz, [0, -0.45, 0], 0.9, 0.28, 0xd8f2ff, 0xffffff, [0, 1, 0], "glow");
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    hz.add(
      "brass",
      tube(
        [
          [0, -0.55, 0],
          [Math.cos(a) * 0.4, -0.1, Math.sin(a) * 0.4],
          [Math.cos(a) * 0.32, 0.3, Math.sin(a) * 0.32],
          [0, 0.55, 0],
        ],
        0.03,
        { segs: 6, steps: 4 },
      ),
      SILVER,
    );
  }
  shop.dress(hz, heart);
  pose.heart = heart;

  // the face: a frost-white oval of porcelain-smooth painted wood, wide deep-blue eyes with lashes and glints,
  // lilac cheeks, frost curls for brows and a small calm smile
  const head = node(0, 4.6, 0.35, torso);
  const h = shop.toy();
  const face = place(knob(0.72, 0.96, 0.78, 40, 28), {});
  face.setColor(0xb4d8f8);
  h.add(
    "paint",
    h.paintFacing(face, [1, 0, 0], [-0.8, -0.98, 0.8, 0.98], 320, (ctx, W, H, toPx) => {
      const k = 320;
      let x, y;
      // cool frost-white ground, a little bluer at the edges so the face keeps its chill under the warm lamps
      const bg = ctx.createRadialGradient(W / 2, H * 0.45, 0, W / 2, H * 0.45, W * 0.6);
      bg.addColorStop(0, "#cfe6ff");
      bg.addColorStop(1, "#8ec0ec");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      for (const s of [-1, 1]) {
        // a frost curl above each eye
        [x, y] = toPx(s * 0.36, 0.4);
        ctx.strokeStyle = "#6aaee0";
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x - s * 0.2 * k, y + 0.03 * k);
        ctx.quadraticCurveTo(x, y - 0.08 * k, x + s * 0.16 * k, y - 0.01 * k);
        ctx.arc(x + s * 0.16 * k, y + 0.04 * k, 0.05 * k, -Math.PI / 2, s > 0 ? Math.PI / 2 : -Math.PI * 1.5, s < 0);
        ctx.stroke();
        // the eye: deep blue almond, a bright iris, a dark pupil and two glints, lashes above
        [x, y] = toPx(s * 0.34, 0.12);
        ctx.fillStyle = "#0e2a50";
        ctx.beginPath();
        ctx.moveTo(x - 0.2 * k, y);
        ctx.quadraticCurveTo(x, y - 0.2 * k, x + 0.2 * k, y);
        ctx.quadraticCurveTo(x, y + 0.16 * k, x - 0.2 * k, y);
        ctx.fill();
        ctx.fillStyle = "#3f94e0";
        ctx.beginPath();
        ctx.arc(x, y - 0.005 * k, 0.085 * k, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#0a1a34";
        ctx.beginPath();
        ctx.arc(x, y, 0.04 * k, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(x + 0.035 * k, y - 0.04 * k, 0.026 * k, 0, TAU);
        ctx.arc(x - 0.03 * k, y + 0.03 * k, 0.012 * k, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = "#0e2a50";
        ctx.lineWidth = 4;
        for (let l = 0; l < 3; l++) {
          const lx = x + s * (0.08 + l * 0.06) * k;
          ctx.beginPath();
          ctx.moveTo(lx, y - (0.1 - l * 0.025) * k);
          ctx.lineTo(lx + s * 0.05 * k, y - (0.17 - l * 0.03) * k);
          ctx.stroke();
        }
        // a lilac blush
        const g = ctx.createRadialGradient(x + s * 0.02 * k, y + 0.27 * k, 0, x + s * 0.02 * k, y + 0.27 * k, 0.15 * k);
        g.addColorStop(0, "rgba(190,160,240,0.75)");
        g.addColorStop(1, "rgba(190,160,240,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + s * 0.02 * k, y + 0.27 * k, 0.15 * k, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = "#4a6aa8";
      ctx.lineWidth = 5;
      [x, y] = toPx(0, -0.46);
      ctx.beginPath();
      ctx.moveTo(x - 0.13 * k, y - 0.01 * k);
      ctx.quadraticCurveTo(x, y + 0.07 * k, x + 0.13 * k, y - 0.01 * k);
      ctx.stroke();
    }),
    null,
  );
  h.add(
    "paint",
    place(
      turned(
        [
          [0.06, 0],
          [0.09, 0.08],
          [0.001, 0.34],
        ],
        6,
      ),
      { x: 0.72, y: -0.28, rz: 0.25 },
    ),
    0xd8ecfa,
  );
  // a carved hood of deep blue framing the face, its rim painted with frost
  const hood = place(knob(0.86, 1.18, 1.04, 10, 12), { x: -0.3, y: 0.02 });
  tint(hood, (x, y, z) => (x > 0.3 ? FROST : Math.abs(z) > 0.8 && y < -0.3 ? ICE : DEEP));
  h.add("paint", hood, null);
  h.add("brass", place(torus(0.5, 0.1, 8, 30), { y: -1.0, rx: Math.PI / 2, sx: 1.6, sy: 1.6, sz: 1.0 }), SILVER);
  shop.dress(h, head);
  // a crown of icicles that glow faintly from within, the tallest over the brow
  const crown = shop.toy();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    const front = Math.cos(a);
    prism(
      crown,
      [Math.cos(a) * 0.52, 0.74, Math.sin(a) * 0.64],
      0.55 + Math.max(0, front) * 0.6 + (i % 2) * 0.25,
      0.13,
      i % 2 ? 0xbfe6ff : 0x8fd0ff,
      0xffffff,
      [Math.cos(a) * 0.3, 1, Math.sin(a) * 0.35],
      "glow",
    );
  }
  shop.dress(crown, head);
  pose.head = head;

  // second phase: a halo of frost lances rises behind it and the crown grows tall and bright
  const phase2 = node(0, 4.6, -0.6, torso);
  const halo = shop.toy();
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7;
    const at = [0, -Math.sin(a) * 2.4 - 0.4, -Math.cos(a) * 2.4];
    prism(halo, at, 2.2 - Math.abs(i - 4) * 0.2, 0.22, 0xffffff, 0xffffff, [0, -Math.sin(a), -Math.cos(a)], "glow");
  }
  for (let i = 0; i < 5; i++)
    prism(
      halo,
      [0.6, 1.0, -(i - 2) * 0.32],
      1.4 + (i === 2 ? 0.6 : 0),
      0.14,
      0xffffff,
      0xffffff,
      [0, 1, (i - 2) * 0.2],
      "glow",
    );
  shop.dress(halo, phase2);
  pose.phase2 = phase2;

  shop.finish();

  // frost spreads across the cloth in front of it
  const frostMat = emissiveMaterial({ color: 0xcfeeff, emissiveIntensity: 0.35, transparent: true, opacity: 0.35 });
  const frost = new MeshNode(sphere(0.5, 20, 6), frostMat);
  frost.position.set(0, 0.02, 2.4);
  frost.scale.set(6.4, 0.02, 2.6);
  group.add(frost);

  // a few slow snow motes circle it
  const moteMat = emissiveMaterial({ color: 0xeaf8ff, emissiveIntensity: 0.8 });
  const mote = knob(0.06, 0.06, 0.06, 8, 6);
  pose.motes = Array.from({ length: 10 }, (_, i) => {
    const m = new MeshNode(mote, moteMat);
    group.add(m);
    return { m, seed: i * 0.91 };
  });

  const states = { grown: 0 };
  return {
    group,
    update(time, dt, { phase = 1, flinch = 0 } = {}) {
      const k = damp(6, dt);
      states.grown += ((phase >= 2 ? 1 : 0) - states.grown) * damp(2.5, dt);
      const gr = states.grown;
      phase2.visible = gr > 0.02;
      phase2.scale.setScalar(Math.max(0.001, gr));
      phase2.rotation.z = Math.sin(time * 0.4) * 0.05;
      torso.position.y = Math.sin(time * 0.9) * 0.04;
      torso.rotation.x = -flinch * 0.1;
      head.rotation.y += (Math.sin(time * 0.29) * 0.18 - head.rotation.y) * k;
      head.rotation.x += (0.12 - flinch * 0.3 - head.rotation.x) * k;
      const beat = 1 + Math.max(0, Math.sin(time * (1.8 + gr * 1.2))) * (0.12 + gr * 0.12) + flinch * 0.3;
      heart.scale.setScalar(beat);
      frost.scale.set(6.4 + gr * 1.6, 0.02, 2.6 + gr * 0.8);
      pose.motes.forEach((q, i) => {
        const a = time * (0.25 + (i % 3) * 0.05) + q.seed * 4;
        const life = (time * 0.12 + q.seed) % 1;
        q.m.position.set(Math.cos(a) * (3.0 + (i % 2)), 8 - life * 8, Math.sin(a) * 1.6 + 1.2);
      });
    },
  };
}
