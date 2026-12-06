// The folk of the Snow Ridge: frost-white kin of the Keeper's folk, ice wisps, yetis and the ridge's watch.
import { torus } from "../../engine/geometry.js";
import { tube } from "../../engine/sculpt.js";
import {
  turned,
  knob,
  flatCut,
  smoothProfile,
  smoothOutline,
  place,
  tint,
  paintFace,
  dotBand,
  TAU,
} from "../../art/toy-kit.js";
import { standFor, head, earCut, sitter, quad, cone, scarf, antler, tail } from "./parts.js";
import { rabbit, fox, owl, lantern } from "./keeper.js";
import { deer, moleBase } from "./meadow.js";

const ICE = 0x5fb0e6,
  FROST = 0xc4e8fc,
  SNOW = 0xf6f8fb;

/** A six-sided ice prism (turned with six facets), pale with a frosted tip. */
function prism(toy, at, h, r, color = ICE, dir = null) {
  const g = turned(
    [
      [r * 0.7, 0],
      [r, h * 0.12],
      [r, h * 0.72],
      [0.001, h],
    ],
    6,
  );
  tint(g, (x, y) => (y > h * 0.8 ? FROST : color));
  if (dir) {
    const l = Math.hypot(...dir);
    const Y = dir.map((v) => v / l);
    const ref = Math.abs(Y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
    const X = [Y[1] * ref[2] - Y[2] * ref[1], Y[2] * ref[0] - Y[0] * ref[2], Y[0] * ref[1] - Y[1] * ref[0]];
    const xl = Math.hypot(...X);
    const Xn = X.map((v) => v / xl);
    const Z = [Xn[1] * Y[2] - Xn[2] * Y[1], Xn[2] * Y[0] - Xn[0] * Y[2], Xn[0] * Y[1] - Xn[1] * Y[0]];
    const P = g.positions,
      N = g.normals;
    for (let i = 0; i < P.length; i += 3) {
      const [x, y, z] = [P[i], P[i + 1], P[i + 2]];
      P[i] = at[0] + x * Xn[0] + y * Y[0] + z * Z[0];
      P[i + 1] = at[1] + x * Xn[1] + y * Y[1] + z * Z[1];
      P[i + 2] = at[2] + x * Xn[2] + y * Y[2] + z * Z[2];
      const [nx, ny, nz] = [N[i], N[i + 1], N[i + 2]];
      N[i] = nx * Xn[0] + ny * Y[0] + nz * Z[0];
      N[i + 1] = nx * Xn[1] + ny * Y[1] + nz * Z[1];
      N[i + 2] = nx * Xn[2] + ny * Y[2] + nz * Z[2];
    }
    g.version++;
  } else place(g, { x: at[0], y: at[1], z: at[2] });
  return toy.add("paint", g, null);
}

// ---------- the Snow Hare: white with a knitted blue scarf ----------
function hare(toy) {
  rabbit(toy, {
    model: "hare",
    color: SNOW,
    belly: "#ffffff",
    tailColor: 0xffffff,
    earTilt: 0.1,
    extras(toy) {
      scarf(toy, [0.0, 0.58, 0], 0.17, 0x6a8ac8, 0xf2e6cf, { end: [0.9, 0.7] });
    },
  });
}

// ---------- the Frost Fox: white, ice-blue tips, a frosty stare ----------
function frostFox(toy) {
  fox(toy, {
    model: "frostFox",
    color: 0xf2f6fa,
    belly: "#ffffff",
    sock: 0xb8d0e6,
    earColor: 0xf2f6fa,
    ears: {
      shape: [
        [-0.07, 0],
        [0.07, 0],
        [0.025, 0.14],
        [0.0, 0.17],
        [-0.025, 0.14],
      ],
      inner: [
        [-0.04, 0.02],
        [0.04, 0.02],
        [0.0, 0.12],
      ],
      innerColor: "#9ab8d8",
      at: [-0.03, 0.09, 0.075],
      tilt: 0.22,
    },
    face: {
      eyeX: 0.075,
      eyeY: 0.035,
      eyeR: 0.022,
      eyeH: 1.4,
      ink: "#2a5a8a",
      mouth: 0,
      cheeks: "#cfe2f2",
      cheekX: 0.1,
      cheekY: -0.01,
    },
    tail: { kind: "bushy", tip: "#9fc8e8", len: 0.4, r: 0.095, dir: [-0.75, 0.6, 0.25] },
    extras(toy, P) {
      // a frost crystal pinned at its brow
      prism(toy, [P.hx - 0.02, P.hy + 0.1, 0], 0.08, 0.025, ICE);
      toy.add("glow", place(knob(0.014), { x: P.hx + 0.04, y: P.hy + 0.1 }), 0xbfe6ff);
    },
  });
}

// ---------- the Ermine: standing tall in winter white, a black tip to its tail ----------
function ermine(toy) {
  standFor(toy, "ermine", 0.34);
  const hy = sitter(toy, {
    color: SNOW,
    bodyH: 0.56,
    bodyR: 0.2,
    depth: 0.92,
    headR: [0.15, 0.14, 0.15],
    headY: 0.83,
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = "#c8403a";
      ctx.fillRect(0, Y(0.6), W, Y(0.56) - Y(0.6));
      ctx.fillStyle = "#e8eef4";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.35), W * 0.08, H * 0.3, 0, 0, TAU);
      ctx.fill();
    },
    ears: {
      shape: [
        [-0.04, 0],
        [0.04, 0],
        [0.04, 0.04],
        [0.0, 0.06],
        [-0.04, 0.04],
      ],
      inner: null,
      at: [-0.02, 0.1, 0.09],
      tilt: 0.5,
    },
    face: {
      eyeX: 0.06,
      eyeY: 0.03,
      eyeR: 0.022,
      nose: { y: -0.02, r: 0.018, color: "#2a2a2a" },
      mouth: 0.016,
      mouthY: -0.045,
      cheekX: 0.09,
    },
    tail(toy) {
      const t = tube(
        [
          [-0.18, 0.15, 0.0],
          [-0.3, 0.2, 0.1],
          [-0.3, 0.34, 0.2],
          [-0.22, 0.44, 0.24],
        ],
        (u) => 0.035 - u * 0.01,
        { segs: 8, steps: 6 },
      );
      tint(t, (x, y) => (y > 0.38 ? 0x2a2a2a : SNOW));
      toy.add("paint", t, null);
    },
  });
  // a red bow under the chin
  for (const s of [-1, 1])
    toy.add(
      "paint",
      place(knob(0.04, 0.028, 0.02, 10, 6), { x: 0.13, y: hy - 0.15, z: s * 0.04, ry: Math.PI / 2, rz: s * 0.4 }),
      0xc8403a,
    );
}

// ---------- the Glacier Tortoise: a domed shell of painted plates crowned with ice ----------
function tortoise(toy) {
  standFor(toy, "tortoise", 0.42);
  const by = 0.26;
  const shell = place(knob(0.32, 0.2, 0.28, 32, 18), { x: -0.04, y: by });
  shell.setColor(0x5a8a8a);
  toy.add(
    "paint",
    toy.paintFacing(
      shell,
      [0, 1, 0],
      [-0.38, -0.3, 0.3, 0.3],
      180,
      (ctx, W, H, toPx) => {
        ctx.strokeStyle = "#e6f2f6";
        ctx.lineWidth = 3;
        const hex = (cx, cy, r) => {
          ctx.beginPath();
          for (let i = 0; i <= 6; i++) {
            const a = (i / 6) * TAU;
            const [x, y] = toPx(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.stroke();
        };
        hex(-0.04, 0, 0.09);
        for (let i = 0; i < 6; i++) hex(-0.04 + Math.cos((i / 6) * TAU) * 0.17, Math.sin((i / 6) * TAU) * 0.15, 0.08);
      },
      0.2,
    ),
    null,
  );
  toy.add("paint", place(knob(0.33, 0.04, 0.29, 28, 6), { x: -0.04, y: by - 0.08 }), FROST);
  // icicles hanging from the rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    if (Math.cos(a) > 0.75) continue;
    toy.add(
      "paint",
      cone([-0.04 + Math.cos(a) * 0.31, by - 0.08, Math.sin(a) * 0.27], [0, -1, 0], 0.07, 0.018, 0.002, 6),
      FROST,
    );
  }
  // the ice crowning the shell
  prism(toy, [-0.06, by + 0.16, 0], 0.26, 0.05);
  prism(toy, [-0.14, by + 0.13, 0.08], 0.17, 0.04, 0x8ccaf0, [-0.4, 1, 0.4]);
  prism(toy, [0.02, by + 0.14, -0.08], 0.15, 0.035, 0x8ccaf0, [0.3, 1, -0.4]);
  // stubby legs, a neck and a wise old face
  for (const fx of [-1, 1])
    for (const s of [-1, 1])
      toy.add("paint", place(knob(0.08, 0.08, 0.08, 14, 10), { x: -0.04 + fx * 0.2, y: 0.12, z: s * 0.2 }), 0x8aa08a);
  toy.add(
    "paint",
    tube(
      [
        [0.18, by - 0.05, 0],
        [0.28, by + 0.03, 0],
        [0.32, by + 0.1, 0],
      ],
      0.07,
      { segs: 12, steps: 4 },
    ),
    0x8aa08a,
  );
  head(toy, [0.35, by + 0.15, 0], [0.12, 0.1, 0.11], 0x9ab09a, {
    eyeX: 0.045,
    eyeY: 0.015,
    eyeR: 0.02,
    lids: true,
    mouth: 0.022,
    mouthY: -0.04,
    cheeks: "#d9a09a",
    cheekX: 0.07,
  });
}

// ---------- the Ice Wisp: a little frost spirit on a rod, ringed with prisms ----------
function iceWisp(toy) {
  standFor(toy, "iceWisp", 0.32);
  const Y = 0.6;
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.013, 0],
          [0.011, Y - 0.16],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xb8d0e0,
  );
  // a flame-like tail curling down to the rod
  const flame = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.06, 0.08],
        [0.12, 0.2],
        [0.14, 0.3],
        [0.001, 0.31],
      ],
      5,
    ),
    24,
  );
  tint(flame, (x, y) => (y < 0.12 ? FROST : 0xbfe6fa));
  toy.add("paint", place(flame, { y: Y - 0.2 }), null);
  head(toy, [0, Y + 0.06, 0], [0.15, 0.15, 0.15], 0xd8f0fc, {
    eyeX: 0.055,
    eyeY: 0.01,
    eyeR: 0.026,
    ink: "#1f5a8e",
    mouth: 0.02,
    mouthY: -0.05,
    cheeks: "#a8d8f4",
    cheekX: 0.09,
  });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    prism(
      toy,
      [Math.cos(a) * 0.12, Y + 0.15, Math.sin(a) * 0.12],
      0.14 + (i % 2) * 0.06,
      0.026,
      i % 2 ? ICE : 0x8ccaf0,
      [Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6],
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.6;
    toy.add(
      "glow",
      place(knob(0.018), { x: Math.cos(a) * 0.24, y: Y + 0.02 + (i % 2) * 0.1, z: Math.sin(a) * 0.24 }),
      0xbfe6ff,
    );
  }
}

// ---------- the Yeti: a shaggy white sitter with a blue face and little horns ----------
function yeti(toy) {
  standFor(toy, "yeti", 0.44);
  const hy = sitter(toy, {
    color: SNOW,
    bodyH: 0.58,
    bodyR: 0.36,
    headR: [0.24, 0.21, 0.25],
    headY: 0.84,
    paw: 0x8aa8c8,
    bodyPaint(ctx, W, H, Y) {
      ctx.strokeStyle = "#b8cce0";
      ctx.lineWidth = 2;
      for (let r = 0; r < 7; r++)
        for (let c = 0; c < 16; c++) {
          const x = (c + (r % 2) * 0.5) * (W / 16),
            y = Y(0.6 - r * 0.075);
          ctx.beginPath();
          ctx.moveTo(x - 4, y);
          ctx.quadraticCurveTo(x, y + 9, x + 3, y + 4);
          ctx.stroke();
        }
      ctx.fillStyle = "#6f98c8";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.3), W * 0.1, H * 0.25, 0, 0, TAU);
      ctx.fill();
    },
    face: {
      eyeX: 0.08,
      eyeY: 0.03,
      eyeR: 0.026,
      mouth: 0.04,
      mouthY: -0.07,
      cheeks: "#e2a8c0",
      cheekX: 0.13,
      cheekY: -0.04,
      under(ctx, P, k) {
        ctx.fillStyle = "#6f98c8";
        const [x, y] = P(0, -0.02);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.17 * k, 0.13 * k, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = SNOW_CSS;
        for (let i = 0; i < 5; i++) {
          const [fx, fy] = P(-0.12 + i * 0.06, 0.13);
          ctx.beginPath();
          ctx.moveTo(fx - 0.035 * k, fy - 0.02 * k);
          ctx.lineTo(fx + 0.035 * k, fy - 0.02 * k);
          ctx.lineTo(fx, fy + 0.04 * k);
          ctx.fill();
        }
      },
    },
  });
  for (const s of [-1, 1])
    toy.add("paint", cone([0.0, hy + 0.15, s * 0.14], [0.1, 1, s * 0.6], 0.12, 0.035, 0.006, 10), 0xe8d8b8);
  // big flat feet
  for (const s of [-1, 1])
    toy.add("paint", place(knob(0.11, 0.05, 0.08, 14, 8), { x: 0.24, y: 0.11, z: s * 0.17 }), 0x8aa8c8);
}
const SNOW_CSS = "#f6f8fb";

// ---------- the Snow Lantern: a carved lantern of snow with a lit window and a kind face ----------
function snowLantern(toy) {
  standFor(toy, "snowLantern", 0.36);
  const body = turned(
    smoothProfile(
      [
        [0.2, 0],
        [0.22, 0.04],
        [0.2, 0.12],
        [0.17, 0.3],
        [0.19, 0.4],
        [0.2, 0.44],
      ],
      4,
    ),
    28,
  );
  body.setColor(0xeef4f8);
  toy.add("paint", place(body, { y: 0.085 }), null);
  const fc = [0, 0.33, 0];
  toy.add(
    "paint",
    toy.paintFacing(body, [1, 0, 0], [-0.22, 0.085, 0.22, 0.53], 200, (ctx, W, H, toPx) => {
      paintFace(ctx, (a, b) => toPx(a, b + fc[1]), 200, {
        eyeX: 0.06,
        eyeY: 0.02,
        eyeR: 0.024,
        ink: "#2a3a5a",
        mouth: 0.026,
        mouthY: -0.045,
        cheeks: "#f0a8b8",
        cheekX: 0.1,
      });
      ctx.fillStyle = "#6a8ac8";
      dotBand(ctx, W, toPx(0, 0.15)[1], 7, 3, "#6a8ac8");
    }),
    null,
  );
  // the window: a lit arch in the lantern's top, under a snow-capped roof
  const win = turned(
    [
      [0.13, 0],
      [0.13, 0.14],
    ],
    20,
  );
  toy.add("glow", place(win, { y: 0.53 }), 0xffd27a);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    toy.add(
      "paint",
      place(
        turned(
          [
            [0.022, 0],
            [0.022, 0.15],
          ],
          8,
        ),
        { x: Math.cos(a) * 0.14, y: 0.52, z: Math.sin(a) * 0.14 },
      ),
      0xd8e6f0,
    );
  }
  const roof = turned(
    smoothProfile(
      [
        [0.001, 0.02],
        [0.18, 0.02],
        [0.27, 0.0],
        [0.26, 0.05],
        [0.14, 0.14],
        [0.03, 0.2],
        [0.001, 0.21],
      ],
      4,
    ),
    28,
  );
  tint(roof, (x, y) => (y > 0.03 ? 0xffffff : 0x7a5a40));
  toy.add("paint", place(roof, { y: 0.67 }), null);
  toy.add("paint", place(knob(0.045), { y: 0.9 }), 0xffffff);
}

// ---------- the Sledding Penguin: a red scarf and a little wooden sled ----------
function penguin(toy) {
  standFor(toy, "penguin", 0.4);
  // the sled: two brass runners and wooden slats
  for (const s of [-1, 1])
    toy.add(
      "brass",
      tube(
        [
          [-0.28, 0.1, s * 0.15],
          [0.22, 0.1, s * 0.15],
          [0.3, 0.14, s * 0.15],
          [0.3, 0.2, s * 0.15],
          [0.24, 0.22, s * 0.15],
        ],
        0.012,
        { segs: 6, steps: 4 },
      ),
      0xb8c0c6,
    );
  for (let i = 0; i < 5; i++)
    toy.add(
      "bare",
      place(
        flatCut(
          [
            [-0.04, -0.18],
            [0.04, -0.18],
            [0.04, 0.18],
            [-0.04, 0.18],
          ],
          0.025,
          { bevel: 0.006 },
        ),
        { x: -0.22 + i * 0.1, y: 0.15, rx: Math.PI / 2 },
      ),
      i % 2 ? 0xc9a274 : 0xb68a5a,
    );
  const y0 = 0.16;
  const body = turned(
    smoothProfile(
      [
        [0.18, 0],
        [0.24, 0.08],
        [0.25, 0.25],
        [0.2, 0.44],
        [0.12, 0.58],
        [0.001, 0.62],
      ],
      5,
    ),
    32,
  );
  place(body, { y: y0, sz: 0.88 });
  body.setColor(0x2a2e3a);
  const fy = y0 + 0.46;
  toy.add(
    "paint",
    toy.paintFacing(body, [1, 0, 0], [-0.26, y0, 0.26, y0 + 0.62], 180, (ctx, W, H, toPx) => {
      ctx.fillStyle = "#f6f4ee";
      let [x, y] = toPx(0, y0 + 0.2);
      ctx.beginPath();
      ctx.ellipse(x, y, 0.17 * 180, 0.2 * 180, 0, 0, TAU);
      ctx.fill();
      for (const s of [-1, 1]) {
        [x, y] = toPx(s * 0.06, fy);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.065 * 180, 0.07 * 180, 0, 0, TAU);
        ctx.fill();
      }
      paintFace(ctx, (a, b) => toPx(a, b + fy), 180, {
        eyeX: 0.06,
        eyeY: 0.01,
        eyeR: 0.022,
        mouth: 0,
        cheeks: "#f0a0a0",
        cheekX: 0.1,
        cheekY: -0.03,
      });
    }),
    null,
  );
  toy.add("paint", cone([0.2, fy - 0.04, 0], [1, -0.2, 0], 0.09, 0.035, 0.006, 12), 0xf2a23a);
  for (const s of [-1, 1]) {
    const f = flatCut(
      smoothOutline(
        [
          [0, 0.0],
          [0.05, -0.04],
          [0.04, -0.24],
          [-0.02, -0.28],
          [-0.05, -0.1],
        ],
        4,
      ),
      0.03,
      { bevel: 0.008 },
    );
    toy.add("paint", place(f, { x: 0.0, y: y0 + 0.42, z: s * 0.22, rx: s * 0.25 }), 0x2a2e3a);
    toy.add("paint", place(knob(0.07, 0.025, 0.05, 12, 6), { x: 0.16, y: y0 + 0.02, z: s * 0.08 }), 0xf2a23a);
  }
  scarf(toy, [0.0, y0 + 0.4, 0], 0.2, 0xc8403a, 0xf2e6cf, { end: [-0.4, 1] });
  // a bobble hat
  const hat = turned(
    smoothProfile(
      [
        [0.13, 0],
        [0.12, 0.06],
        [0.08, 0.12],
        [0.001, 0.14],
      ],
      3,
    ),
    24,
  );
  tint(hat, (x, y) => (y < 0.03 ? 0xf2e6cf : 0xc8403a));
  toy.add("paint", place(hat, { y: y0 + 0.55 }), null);
  toy.add("paint", place(knob(0.04), { y: y0 + 0.7 }), 0xf2e6cf);
}

// ---------- the Crystal Tower: a cairn of river stones with ice prisms and a cold light on top ----------
function crystalTower(toy) {
  standFor(toy, "crystalTower", 0.42);
  const stones = [
    [0, 0.16, 0, 0.3, 0.085, 0.25, 0x7f8c9c],
    [0.03, 0.31, -0.02, 0.23, 0.08, 0.2, 0x95a2b0],
    [-0.02, 0.45, 0.02, 0.18, 0.07, 0.16, 0x7a8696],
  ];
  stones.forEach(([x, y, z, rx, ry, rz, c], i) =>
    toy.add("paint", place(knob(rx, ry, rz, 9, 6), { x, y, z, ry: i * 0.7, rz: (i - 1) * 0.06 }), c),
  );
  head(toy, [0.0, 0.6, 0], [0.15, 0.1, 0.14], 0x9aa6b4, {
    eyeX: 0.055,
    eyeY: 0.01,
    eyeR: 0.022,
    ink: "#2a3a5a",
    mouth: 0.02,
    mouthY: -0.04,
    cheeks: "#c8b0c0",
    cheekX: 0.09,
  });
  prism(toy, [0.0, 0.7, 0], 0.32, 0.055);
  prism(toy, [-0.06, 0.68, 0.07], 0.22, 0.04, 0x8ccaf0, [-0.4, 1, 0.3]);
  prism(toy, [-0.04, 0.68, -0.08], 0.2, 0.04, 0x8ccaf0, [-0.2, 1, -0.5]);
  for (const [x, z, d] of [
    [0.2, 0.18, [0.6, 1, 0.6]],
    [-0.22, -0.14, [-0.6, 1, -0.4]],
  ])
    prism(toy, [x, 0.12, z], 0.16, 0.035, ICE, d);
  toy.add("glow", place(knob(0.04, 0.05, 0.04, 12, 8), { y: 1.06 }), 0xbfe6ff);
}

// ---------- the Mountain Goat: curled horns, a beard and a brass bell ----------
function goat(toy) {
  quad(toy, "goat", {
    color: 0xf2ece2,
    belly: "#ffffff",
    len: 0.54,
    bodyR: 0.16,
    legH: 0.24,
    sock: 0x8a7a6a,
    sockH: 0.03,
    headR: [0.12, 0.12, 0.11],
    headLift: 0.16,
    snout: { len: 0.1, r0: 0.07, r1: 0.05, tilt: 0.4 },
    nose: { r: 0.022, color: 0x8a6a6a },
    ears: {
      shape: [
        [-0.04, 0],
        [0.04, 0],
        [0.03, 0.09],
        [-0.01, 0.1],
      ],
      inner: null,
      at: [-0.03, 0.03, 0.1],
      tilt: 1.3,
      lean: 0.4,
    },
    face: {
      eyeX: 0.065,
      eyeY: 0.04,
      eyeR: 0.02,
      ink: "#5a3a22",
      mouth: 0,
      cheeks: "#e9b0a8",
      cheekX: 0.09,
      cheekY: 0.0,
    },
    tail: { kind: "puff", r: 0.04 },
    bodyPaint(ctx, W, H) {
      ctx.strokeStyle = "#d8d0c4";
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        const x = ((i * 0.37) % 1) * W,
          y = ((i * 0.61) % 1) * H;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 3, y + 5, x, y + 9);
        ctx.stroke();
      }
    },
    extras(toy, P) {
      for (const s of [-1, 1]) {
        const pts = [];
        for (let i = 0; i <= 10; i++) {
          const a = i * 0.48;
          pts.push([P.hx - 0.02 - Math.sin(a) * 0.08, P.hy + 0.08 + Math.cos(a) * 0.06 - 0.0, s * (0.06 + i * 0.008)]);
        }
        toy.add(
          "bare",
          tube(pts, (u) => 0.03 - u * 0.018, { segs: 8, steps: 3 }),
          0xb8a078,
        );
      }
      toy.add(
        "paint",
        cone([P.noseAt[0] - 0.08, P.noseAt[1] - 0.05, 0], [0.1, -1, 0], 0.09, 0.03, 0.004, 10),
        0xe8e2d8,
      );
      toy.add(
        "paint",
        place(torus(0.5, 0.09, 6, 24), { x: P.hx - 0.08, y: P.by + P.R + 0.06, rx: Math.PI / 2, rz: -0.6, s: 0.16 }),
        0xc8403a,
      );
      toy.add(
        "brass",
        place(
          turned(
            smoothProfile(
              [
                [0.001, 0],
                [0.035, 0.005],
                [0.03, 0.04],
                [0.012, 0.06],
              ],
              3,
            ),
            12,
          ),
          { x: P.hx, y: P.by + P.R - 0.03 },
        ),
        0xe0ab4a,
      );
    },
  });
}

// ---------- the Snowy Owlet: a small white owl with grey speckles and a knitted cap ----------
function owlet(toy) {
  owl(toy, {
    model: "owlet",
    body: 0xf2f2f0,
    breast: "#ffffff",
    scallop: "#a8aeb8",
    disc: "#ffffff",
    brow: "#9aa2ae",
    beak: 0x6a6a6a,
    wing: 0xdcd8d0,
    wingLine: "#8a929e",
    lantern: false,
    scale: 0.85,
    extras(toy) {
      const cap = turned(
        smoothProfile(
          [
            [0.17, 0],
            [0.16, 0.06],
            [0.1, 0.13],
            [0.001, 0.16],
          ],
          3,
        ),
        24,
      );
      tint(cap, (x, y) => (y < 0.03 ? 0xf2e6cf : 0x6a8ac8));
      toy.add("paint", place(cap, { x: -0.02, y: 0.88, rz: 0.15 }), null);
      toy.add("paint", place(knob(0.045), { x: -0.05, y: 1.05 }), 0xf2e6cf);
    },
  });
}

// ---------- the Shield Guard: a shaggy musk-ox calf with a painted lantern shield on its flank ----------
function shieldGuard(toy) {
  quad(toy, "shieldGuard", {
    color: 0x6a4a36,
    belly: "#8a6a50",
    len: 0.6,
    bodyR: 0.2,
    chest: 1.1,
    legH: 0.16,
    legR: 0.05,
    sock: 0xd8c8b0,
    sockH: 0.05,
    headR: [0.15, 0.14, 0.15],
    headLift: 0.02,
    snout: { len: 0.07, r0: 0.08, r1: 0.07, tilt: 0.4, color: 0xd8c8b0 },
    nose: { r: 0.03, color: 0x3a2a22 },
    face: { eyeX: 0.075, eyeY: 0.05, eyeR: 0.02, mouth: 0, cheeks: "#d98a7a", cheekX: 0.1, cheekY: 0.0 },
    tail: { kind: "puff", r: 0.05 },
    bodyPaint(ctx, W, H) {
      ctx.strokeStyle = "#4a3426";
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 18; i++) {
        const x = (i / 18) * W;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.bezierCurveTo(x + 6, H * 0.4, x - 6, H * 0.7, x + 2, H);
        ctx.stroke();
      }
    },
    extras(toy, P) {
      // swept horns over the brow
      for (const s of [-1, 1])
        toy.add(
          "bare",
          tube(
            [
              [P.hx - 0.04, P.hy + 0.1, s * 0.02],
              [P.hx - 0.02, P.hy + 0.1, s * 0.15],
              [P.hx + 0.04, P.hy - 0.02, s * 0.18],
              [P.hx + 0.1, P.hy + 0.02, s * 0.17],
            ],
            (u) => 0.04 - u * 0.025,
            { segs: 8, steps: 4 },
          ),
          0xe8d8b8,
        );
      // a woolly cap of fur over the head
      toy.add("paint", place(knob(0.12, 0.06, 0.13, 16, 8), { x: P.hx - 0.03, y: P.hy + 0.1 }), 0x8a6a50);
      // the shield: a round board painted with the Keeper's lantern
      const sh = flatCut(
        smoothOutline(
          Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU) * 0.15, Math.sin((i / 16) * TAU) * 0.15]),
          2,
        ),
        0.035,
        { bevel: 0.01 },
      );
      sh.setColor(0x3a5a8a);
      toy.paintCut(sh, 64, 64, (ctx, W, H) => {
        ctx.strokeStyle = "#d9a441";
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, W / 2 - 4, 0, TAU);
        ctx.stroke();
        ctx.fillStyle = "#f2c94a";
        ctx.beginPath();
        ctx.moveTo(W * 0.38, H * 0.3);
        ctx.lineTo(W * 0.62, H * 0.3);
        ctx.lineTo(W * 0.66, H * 0.68);
        ctx.lineTo(W * 0.34, H * 0.68);
        ctx.fill();
        ctx.fillStyle = "#fff3c4";
        ctx.beginPath();
        ctx.arc(W / 2, H * 0.5, 6, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#d9a441";
        ctx.fillRect(W * 0.32, H * 0.68, W * 0.36, 5);
        ctx.fillRect(W * 0.42, H * 0.22, W * 0.16, 5);
      });
      toy.add("paint", place(sh, { x: P.bx, y: P.by, z: P.R * 0.95 + 0.02 }), null);
    },
  });
}

// ---------- the Icicle Bat: scalloped wings edged with icicles, on a rod ----------
function bat(toy) {
  standFor(toy, "bat", 0.32);
  const Y = 0.6;
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.013, 0],
          [0.011, Y - 0.12],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xb8d0e0,
  );
  toy.add("paint", place(knob(0.12, 0.14, 0.11, 22, 14), { y: Y - 0.04 }), 0x4a4a6a);
  head(toy, [0.04, Y + 0.13, 0], [0.12, 0.11, 0.12], 0x5a5a7a, {
    eyeX: 0.045,
    eyeY: 0.015,
    eyeR: 0.022,
    ink: "#1e1e30",
    mouth: 0.02,
    mouthY: -0.04,
    cheeks: "#c8a0d0",
    cheekX: 0.075,
    under(ctx, P, k) {
      ctx.fillStyle = "#fffaf0";
      for (const s of [-1, 1]) {
        const [x, y] = P(s * 0.012, -0.055);
        ctx.beginPath();
        ctx.moveTo(x - 0.008 * k, y);
        ctx.lineTo(x + 0.008 * k, y);
        ctx.lineTo(x, y + 0.02 * k);
        ctx.fill();
      }
    },
  });
  for (const s of [-1, 1])
    earCut(
      toy,
      [
        [-0.05, 0],
        [0.05, 0],
        [0.01, 0.14],
      ],
      [
        [-0.025, 0.02],
        [0.025, 0.02],
        [0.005, 0.1],
      ],
      0x5a5a7a,
      "#c8a0d0",
      { x: 0.02, y: Y + 0.2, z: s * 0.07, ry: Math.PI / 2, rx: s * -0.35 },
    );
  const wing = [
    [0, 0.06],
    [0.12, 0.16],
    [0.3, 0.16],
    [0.42, 0.06],
    [0.36, -0.02],
    [0.28, 0.03],
    [0.2, -0.04],
    [0.12, 0.02],
    [0.04, -0.04],
  ];
  for (const s of [-1, 1]) {
    const w = flatCut(wing, 0.02, { bevel: 0.006 });
    w.setColor(0x3e3e5c);
    toy.paintCut(w, 96, 48, (ctx, W, H) => {
      ctx.strokeStyle = "rgba(200,220,255,0.55)";
      ctx.lineWidth = 1.5;
      for (const x of [0.3, 0.55, 0.8]) {
        ctx.beginPath();
        ctx.moveTo(0, H * 0.3);
        ctx.lineTo(W * x, H * 0.85);
        ctx.stroke();
      }
      ctx.fillStyle = "#dff2fb";
      ctx.fillRect(0, 0, W, 4);
    });
    toy.add(
      "paint",
      place(w, { x: 0.0, y: Y + 0.0, z: s * 0.06, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, rz: 0, rx: 0 }),
      null,
    );
    for (const t of [0.14, 0.26, 0.38])
      toy.add("paint", cone([0.0, Y - 0.0, s * (0.06 + t)], [0, -1, 0], 0.06, 0.012, 0.002, 6), FROST);
  }
}

// ---------- the Reindeer: lights strung in its antlers, a red nose, a scarf ----------
function reindeer(toy) {
  deer(toy, "reindeer", {
    color: 0x9a6a44,
    belly: "#f2e2cc",
    len: 0.6,
    bodyR: 0.155,
    legH: 0.3,
    headLift: 0.2,
    nose: { r: 0.032, color: 0xd8404a },
    extras(toy, P) {
      const lights = [0xffd27a, 0xff8a8a, 0x9fe8ff];
      let n = 0;
      for (const s of [-1, 1])
        for (const t of antler(toy, s, [P.hx - 0.02, P.hy + 0.09, s * 0.05], 0xe8d2a8, 1))
          toy.add("glow", place(knob(0.024), { x: t[0], y: t[1], z: t[2] }), lights[n++ % 3]);
      scarf(toy, [P.hx - 0.08, P.by + P.R + 0.05, 0], 0.085, 0xc83a3a, 0xf2e6cf, { rz: -0.6, end: [0.4, 1] });
    },
  });
}

// ---------- the Snow Mole: frost-grey with red earmuffs and glittering frost ----------
function snowMole(toy) {
  moleBase(toy, {
    model: "snowMole",
    color: 0xb8bcc8,
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 26; i++) {
        const x = ((i * 0.37) % 1) * W,
          y = Y(0.15 + ((i * 0.61) % 1) * 0.45);
        ctx.beginPath();
        ctx.moveTo(x, y - 3);
        ctx.lineTo(x + 1, y);
        ctx.lineTo(x, y + 3);
        ctx.lineTo(x - 1, y);
        ctx.fill();
      }
    },
    extras(toy, hy) {
      toy.add(
        "paint",
        place(torus(0.5, 0.06, 6, 28), { x: -0.0, y: hy + 0.0, ry: Math.PI / 2, s: 0.42, sz: 0.3 }),
        0x8a2a2a,
      );
      for (const s of [-1, 1])
        toy.add("paint", place(knob(0.07, 0.07, 0.05, 14, 10), { x: 0.0, y: hy, z: s * 0.2 }), 0xc84a4a);
    },
  });
}

// ---------- the Watch Tower: a little lookout of planks with a mouse on watch and a lit lantern ----------
function watchTower(toy) {
  standFor(toy, "watchTower", 0.4);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    toy.add(
      "bare",
      tube(
        [
          [Math.cos(a) * 0.24, 0.085, Math.sin(a) * 0.24],
          [Math.cos(a) * 0.15, 0.62, Math.sin(a) * 0.15],
        ],
        0.025,
        { segs: 8, steps: 2 },
      ),
      0x7a5a40,
    );
  }
  // cross braces and a ladder
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4,
      b = a + TAU / 4;
    toy.add(
      "bare",
      tube(
        [
          [Math.cos(a) * 0.22, 0.2, Math.sin(a) * 0.22],
          [Math.cos(b) * 0.18, 0.45, Math.sin(b) * 0.18],
        ],
        0.012,
        { segs: 6, steps: 2 },
      ),
      0x9a7454,
    );
  }
  for (const s of [-1, 1])
    toy.add(
      "bare",
      tube(
        [
          [0.3, 0.085, s * 0.06],
          [0.2, 0.62, s * 0.06],
        ],
        0.012,
        { segs: 6, steps: 2 },
      ),
      0xc9a274,
    );
  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    toy.add(
      "bare",
      tube(
        [
          [0.3 - t * 0.1, 0.085 + t * 0.53, -0.06],
          [0.3 - t * 0.1, 0.085 + t * 0.53, 0.06],
        ],
        0.008,
        { segs: 5, steps: 1 },
      ),
      0xc9a274,
    );
  }
  // the lookout: a planked box with a snowy pointed roof
  const box = turned(
    [
      [0.2, 0],
      [0.2, 0.14],
    ],
    8,
  );
  box.setColor(0xa87a54);
  toy.paintTurned(box, 128, 24, (ctx, W, H) => {
    ctx.strokeStyle = "#6a4a30";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, H * (0.33 + i * 0.33));
      ctx.lineTo(W, H * (0.33 + i * 0.33));
      ctx.stroke();
    }
  });
  toy.add("paint", place(box, { y: 0.6, ry: Math.PI / 8 }), null);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    toy.add(
      "bare",
      tube(
        [
          [Math.cos(a) * 0.17, 0.74, Math.sin(a) * 0.17],
          [Math.cos(a) * 0.17, 0.92, Math.sin(a) * 0.17],
        ],
        0.014,
        { segs: 6, steps: 1 },
      ),
      0x7a5a40,
    );
  }
  const roof = turned(
    [
      [0.001, 0],
      [0.27, 0],
      [0.001, 0.2],
    ],
    8,
  );
  tint(roof, (x, y) => (y < 0.05 ? 0xffffff : 0x7a2a2a));
  toy.add("paint", place(roof, { y: 0.92, ry: Math.PI / 8 }), null);
  // the mouse on watch, peering over the rail, its lantern lit
  head(toy, [0.08, 0.83, 0], [0.09, 0.08, 0.09], 0xb59a82, {
    eyeX: 0.035,
    eyeY: 0.015,
    eyeR: 0.016,
    mouth: 0,
    cheeks: "#ee9a8a",
    cheekX: 0.055,
  });
  for (const s of [-1, 1])
    toy.add("paint", place(knob(0.04, 0.045, 0.015, 12, 8), { x: 0.05, y: 0.9, z: s * 0.07, ry: s * 0.3 }), 0xe2a4a0);
  toy.add("paint", place(knob(0.015), { x: 0.17, y: 0.82 }), 0xd9707a);
  lantern(toy, [-0.08, 0.74, 0.1], 0.8);
}

// ---------- the Frost Skater: a red squirrel on brass skates, in a striped hat ----------
function frostSkater(toy) {
  standFor(toy, "frostSkater", 0.38);
  const RED = 0xc8703a;
  const hy = sitter(toy, {
    color: RED,
    bodyH: 0.44,
    bodyR: 0.22,
    headR: [0.16, 0.15, 0.17],
    headY: 0.78,
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = "#f4e4c6";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.3), W * 0.1, H * 0.34, 0, 0, TAU);
      ctx.fill();
    },
    ears: {
      shape: [
        [-0.04, 0],
        [0.04, 0],
        [0.02, 0.1],
        [0.0, 0.14],
        [-0.02, 0.1],
      ],
      inner: null,
      at: [-0.03, 0.11, 0.08],
      tilt: 0.2,
    },
    face: {
      eyeX: 0.065,
      eyeY: 0.03,
      eyeR: 0.024,
      nose: { y: -0.025, r: 0.018, color: "#3a2a22" },
      mouth: 0.02,
      mouthY: -0.055,
      cheekX: 0.1,
    },
    tail(toy) {
      tail(toy, [-0.2, 0.2, 0], { kind: "bushy", len: 0.5, r: 0.11, dir: [-0.4, 1, 0], tip: "#e8a070" }, RED);
    },
  });
  // brass skate blades under the boots
  for (const s of [-1, 1]) {
    toy.add("paint", place(knob(0.08, 0.045, 0.05, 12, 8), { x: 0.12, y: 0.14, z: s * 0.1 }), 0x5a3a2a);
    toy.add(
      "brass",
      place(
        flatCut(
          smoothOutline(
            [
              [-0.09, 0],
              [0.09, 0],
              [0.12, 0.03],
              [0.1, 0.045],
              [-0.08, 0.02],
            ],
            2,
          ),
          0.01,
          { bevel: 0.003 },
        ),
        { x: 0.12, y: 0.085, z: s * 0.1 },
      ),
      0xc9d0d6,
    );
  }
  scarf(toy, [0.0, hy - 0.16, 0], 0.14, 0x4a8a8a, 0xf2e6cf, { end: [-0.6, 1] });
  const hat = turned(
    smoothProfile(
      [
        [0.15, 0],
        [0.14, 0.06],
        [0.09, 0.14],
        [0.03, 0.2],
        [0.001, 0.21],
      ],
      3,
    ),
    24,
  );
  tint(hat, (x, y) => (Math.floor(y * 30) % 2 ? 0x4a8a8a : 0xf2e6cf));
  toy.add("paint", place(hat, { x: -0.02, y: hy + 0.1, rz: 0.3 }), null);
  toy.add("paint", place(knob(0.04), { x: -0.09, y: hy + 0.29 }), 0xf2e6cf);
}

export const RIDGE_FOLK = {
  hare,
  frostFox,
  ermine,
  tortoise,
  iceWisp,
  yeti,
  snowLantern,
  penguin,
  crystalTower,
  goat,
  owlet,
  shieldGuard,
  bat,
  reindeer,
  snowMole,
  watchTower,
  frostSkater,
};
