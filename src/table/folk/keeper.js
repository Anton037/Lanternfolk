// The Keeper's own folk (the neutral cards every land can deal).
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
  flower,
  TAU,
} from "../../art/toy-kit.js";
import { INK, PINK, standFor, head, earCut, sitter, quad, wader, cone, scarf, marks, scaleSince } from "./parts.js";

// ---------- the Hearth Cat ----------
function cat(toy) {
  const GINGER = 0xd98a3c,
    RUST = "#a24e22";
  standFor(toy, "cat");
  sitter(toy, {
    color: GINGER,
    bodyPaint(ctx, W, H, Y) {
      // cream bib at the front, rust stripes round the back, a plum hem with white dots
      ctx.fillStyle = "#f4e4c6";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.4), W * 0.1, H * 0.32, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = RUST;
      ctx.lineWidth = 5;
      for (let k = 0; k < 4; k++) {
        const y = Y(0.24 + k * 0.085);
        for (const [a, b] of [
          [0, W * 0.3],
          [W * 0.7, W],
        ]) {
          ctx.beginPath();
          ctx.moveTo(a, y);
          ctx.quadraticCurveTo((a + b) / 2, y - 4, b, y + 1);
          ctx.stroke();
        }
      }
      ctx.fillStyle = "#6e3552";
      ctx.fillRect(0, Y(0.135), W, Y(0.1) - Y(0.135));
      dotBand(ctx, W, (Y(0.135) + Y(0.1)) / 2, 16, 1.8, "#fff3dc");
    },
    ears: {
      shape: [
        [-0.085, 0],
        [0.085, 0],
        [0.03, 0.15],
        [0.0, 0.185],
        [-0.03, 0.15],
      ],
      inner: [
        [-0.05, 0.02],
        [0.05, 0.02],
        [0.0, 0.14],
      ],
      at: [0.0, 0.13, 0.12],
    },
    face: {
      eyeX: 0.085,
      eyeY: 0.03,
      eyeR: 0.03,
      nose: { y: -0.035, r: 0.022, color: PINK },
      mouth: 0.03,
      mouthY: -0.06,
      under(ctx, P, k) {
        ctx.fillStyle = "#f4e4c6";
        const [x, y] = P(0, -0.06);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.085 * k, 0.06 * k, 0, 0, TAU);
        ctx.fill();
        // crown stripes
        ctx.fillStyle = RUST;
        for (const a of [-0.06, 0, 0.06]) {
          const [sx, sy] = P(a, 0.19);
          ctx.beginPath();
          ctx.moveTo(sx - 0.016 * k, sy);
          ctx.lineTo(sx + 0.016 * k, sy);
          ctx.lineTo(sx, sy + 0.07 * k);
          ctx.fill();
        }
      },
    },
    tail(toy) {
      const t = tube(
        [
          [-0.27, 0.16, -0.05],
          [-0.3, 0.14, 0.14],
          [-0.12, 0.13, 0.3],
          [0.08, 0.13, 0.3],
        ],
        (u) => 0.058 - u * 0.012,
        { segs: 14, steps: 8, capEnd: false },
      );
      toy.add("paint", t, GINGER);
      toy.add("paint", place(knob(0.05, 0.048, 0.06, 14, 10), { x: 0.12, y: 0.135, z: 0.29 }), 0xa24e22);
    },
    extras(toy, hy) {
      const collar = place(torus(0.5, 0.11, 10, 40), {
        y: 0.615,
        x: -0.02,
        sx: 0.31,
        sy: 0.27,
        sz: 0.27,
        rx: Math.PI / 2,
      });
      toy.add("paint", collar, 0xb8343c);
      toy.add("brass", place(knob(0.032), { x: 0.15, y: 0.58 }), 0xe0ab4a);
      for (const s of [-1, 1]) {
        toy.wire(
          [
            [0.24, hy - 0.04, s * 0.06],
            [0.29, hy - 0.025, s * 0.16],
            [0.3, hy - 0.01, s * 0.24],
          ],
          0.005,
        );
        toy.wire(
          [
            [0.24, hy - 0.055, s * 0.06],
            [0.29, hy - 0.065, s * 0.16],
            [0.29, hy - 0.075, s * 0.23],
          ],
          0.005,
        );
      }
    },
  });
}

// ---------- the Field Mouse ----------
function mouse(toy) {
  const FUR = 0xb59a82;
  standFor(toy, "mouse", 0.36);
  sitter(toy, {
    color: FUR,
    bodyH: 0.44,
    bodyR: 0.27,
    headR: [0.2, 0.17, 0.2],
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = "#f2e2c8";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.3), W * 0.11, H * 0.36, 0, 0, TAU);
      ctx.fill();
      // a red neckerchief
      ctx.fillStyle = "#c0443c";
      ctx.fillRect(0, Y(0.53), W, Y(0.47) - Y(0.53));
      ctx.beginPath();
      ctx.moveTo(W / 2 - 14, Y(0.48));
      ctx.lineTo(W / 2 + 14, Y(0.48));
      ctx.lineTo(W / 2, Y(0.38));
      ctx.fill();
      dotBand(ctx, W, Y(0.5), 14, 1.5, "#fff3dc");
    },
    ears: {
      shape: [
        [0.0, 0.0],
        [0.1, 0.05],
        [0.12, 0.15],
        [0.05, 0.22],
        [-0.05, 0.22],
        [-0.12, 0.15],
        [-0.1, 0.05],
      ],
      inner: [
        [0.0, 0.04],
        [0.07, 0.08],
        [0.07, 0.16],
        [0.0, 0.19],
        [-0.07, 0.16],
        [-0.07, 0.08],
      ],
      at: [-0.02, 0.1, 0.13],
      tilt: 0.42,
    },
    face: {
      eyeX: 0.07,
      eyeY: 0.035,
      eyeR: 0.028,
      nose: null,
      mouth: 0,
      cheeks: "#ee9a8a",
      cheekX: 0.12,
      cheekY: -0.02,
    },
    tail(toy) {
      const t = tube(
        [
          [-0.25, 0.1, 0.0],
          [-0.36, 0.08, 0.15],
          [-0.28, 0.12, 0.3],
          [-0.12, 0.2, 0.34],
          [-0.02, 0.3, 0.3],
        ],
        (u) => 0.022 - u * 0.012,
        { segs: 8, steps: 6 },
      );
      toy.add("paint", t, 0xe2a4a0);
    },
    extras(toy, hy) {
      // a pointed snout with a pink nose and brass whiskers
      const sn = place(
        turned(
          smoothProfile(
            [
              [0.09, 0],
              [0.075, 0.05],
              [0.045, 0.1],
              [0.012, 0.13],
            ],
            4,
          ),
          20,
        ),
        { x: 0.19, y: hy - 0.03, rz: -Math.PI / 2 },
      );
      toy.add("paint", sn, FUR);
      toy.add("paint", place(knob(0.026), { x: 0.32, y: hy - 0.03 }), 0xd9707a);
      for (const s of [-1, 1])
        for (const d of [-1, 1])
          toy.wire(
            [
              [0.27, hy - 0.03, s * 0.03],
              [0.31, hy - 0.03 + d * 0.02, s * 0.12],
              [0.32, hy - 0.03 + d * 0.035, s * 0.19],
            ],
            0.004,
          );
    },
  });
}

// ---------- the Lamplighter Owl ----------
export function owl(toy, o = {}) {
  const BROWN = o.body ?? 0x8f6440;
  standFor(toy, o.model ?? "owl", 0.38);
  const mark = marks(toy);
  const y0 = 0.085;
  const body = turned(
    smoothProfile(
      [
        [0.24, y0],
        [0.3, y0 + 0.1],
        [0.32, y0 + 0.3],
        [0.3, y0 + 0.5],
        [0.25, y0 + 0.68],
        [0.17, y0 + 0.8],
        [0.06, y0 + 0.86],
        [0.001, y0 + 0.87],
      ],
      6,
    ),
    40,
  );
  place(body, { sz: 0.9 });
  body.setColor(BROWN);
  const fc = [0, y0 + 0.56, 0];
  const painted = toy.paintFacing(body, [1, 0, 0], [-0.3, y0 + 0.02, 0.3, y0 + 0.86], 150, (ctx, W, H, toPx) => {
    const P = (a, b) => toPx(a, b);
    const k = 150;
    // pale breast with painted feather scallops
    ctx.fillStyle = o.breast ?? "#ecd8b4";
    let [x, y] = P(0, y0 + 0.26);
    ctx.beginPath();
    ctx.ellipse(x, y, 0.19 * k, 0.21 * k, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = o.scallop ?? "#a07850";
    ctx.lineWidth = 2;
    for (let r = 0; r < 4; r++)
      for (let c = -2; c <= 2; c++) {
        const [sx, sy] = P(c * 0.06 + (r % 2) * 0.03, y0 + 0.36 - r * 0.07);
        if (Math.abs(c * 0.06) > 0.16 - r * 0.01) continue;
        ctx.beginPath();
        ctx.arc(sx, sy, 0.024 * k, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    // the heart-shaped face disc and big amber-ringed eyes
    ctx.fillStyle = o.disc ?? "#f1e2c6";
    for (const s of [-1, 1]) {
      [x, y] = P(s * 0.085, fc[1]);
      ctx.beginPath();
      ctx.arc(x, y, 0.105 * k, 0, TAU);
      ctx.fill();
    }
    for (const s of [-1, 1]) {
      [x, y] = P(s * 0.085, fc[1]);
      ctx.fillStyle = "#e0a238";
      ctx.beginPath();
      ctx.arc(x, y, 0.06 * k, 0, TAU);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(x, y, 0.04 * k, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(x + 0.014 * k, y - 0.016 * k, 0.014 * k, 0, TAU);
      ctx.fill();
    }
    // brows
    ctx.strokeStyle = o.brow ?? "#5a3a22";
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      [x, y] = P(s * 0.085, fc[1] + 0.085);
      ctx.beginPath();
      ctx.moveTo(x - s * 0.06 * k, y + 0.012 * k);
      ctx.quadraticCurveTo(x, y - 0.012 * k, x + s * 0.06 * k, y + 0.02 * k);
      ctx.stroke();
    }
  });
  toy.add("paint", painted, null);
  // beak
  toy.add(
    "paint",
    place(
      turned(
        smoothProfile(
          [
            [0.04, 0],
            [0.03, 0.04],
            [0.004, 0.08],
          ],
          3,
        ),
        16,
      ),
      { x: 0.29, y: fc[1] - 0.04, rz: -Math.PI / 2 - 0.5 },
    ),
    o.beak ?? 0xe8a23a,
  );
  // ear tufts
  for (const s of [-1, 1])
    earCut(
      toy,
      [
        [-0.05, 0],
        [0.05, 0],
        [0.02, 0.12],
      ],
      null,
      BROWN,
      null,
      { x: 0.04, y: y0 + 0.75, z: s * 0.14, ry: Math.PI / 2, rx: s * -0.35, depth: 0.04 },
    );
  // wings: flat-cut, painted with rows of feathers
  const wing = smoothOutline(
    [
      [0.0, 0.0],
      [0.12, 0.08],
      [0.16, 0.3],
      [0.1, 0.46],
      [-0.02, 0.4],
      [-0.08, 0.18],
    ],
    5,
  );
  for (const s of [-1, 1]) {
    const g = flatCut(wing, 0.04, { bevel: 0.012 });
    g.setColor(o.wing ?? 0x7a5234);
    toy.paintCut(g, 48, 96, (ctx, W, H) => {
      ctx.strokeStyle = o.wingLine ?? "#e9d2a8";
      ctx.lineWidth = 2;
      for (let r = 0; r < 6; r++)
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          ctx.arc(W * (0.25 + c * 0.25 + (r % 2) * 0.12), H * (0.18 + r * 0.13), W * 0.1, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.stroke();
        }
    });
    place(g, { x: -0.06, y: y0 + 0.15, z: s * 0.27, rx: s * 0.18, rz: -0.12, ry: s * 0.15 });
    toy.add("paint", g, null);
  }
  // feet
  for (const s of [-1, 1])
    toy.add("paint", place(knob(0.06, 0.03, 0.045, 14, 8), { x: 0.2, y: y0 + 0.02, z: s * 0.1 }), o.beak ?? 0xe8a23a);
  o.extras?.(toy, fc);
  if (o.lantern === false) return scaleSince(toy, mark, o.scale ?? 1);
  // the lamplighter's little brass lantern, hung from one wing
  toy.wire(
    [
      [0.16, y0 + 0.36, -0.28],
      [0.3, y0 + 0.34, -0.3],
      [0.33, y0 + 0.28, -0.3],
    ],
    0.006,
  );
  toy.add(
    "brass",
    place(
      turned(
        smoothProfile(
          [
            [0.045, 0],
            [0.055, 0.02],
            [0.05, 0.09],
            [0.03, 0.12],
            [0.012, 0.14],
          ],
          3,
        ),
        14,
      ),
      { x: 0.33, y: y0 + 0.1, z: -0.3 },
    ),
    0xd9a441,
  );
  toy.add("glow", place(knob(0.036, 0.04, 0.036, 12, 8), { x: 0.33, y: y0 + 0.16, z: -0.3 }), 0xffc260);
  scaleSince(toy, mark, o.scale ?? 1);
}

// ---------- the Lantern Moth ----------
function moth(toy) {
  standFor(toy, "moth", 0.34);
  const Y = 0.62;
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.014, 0],
          [0.011, Y - 0.12],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xd9a441,
  );
  const abd = turned(
    smoothProfile(
      [
        [0.02, 0],
        [0.085, 0.05],
        [0.11, 0.14],
        [0.112, 0.22],
        [0.098, 0.3],
        [0.07, 0.34],
      ],
      5,
    ),
    32,
  );
  abd.setColor(0xf2e6cf);
  toy.paintTurned(abd, 128, 48, (ctx, W, H) => {
    ctx.fillStyle = "#9a6e4c";
    for (let i = 0; i < 4; i++) ctx.fillRect(0, H * (0.18 + i * 0.2), W, H * 0.08);
  });
  toy.add("paint", place(abd, { x: -0.38, y: Y, rz: -Math.PI / 2 }), null);
  toy.add("paint", place(knob(0.13, 0.12, 0.12, 24, 16), { x: 0.04, y: Y }), 0xf7efe2);
  head(toy, [0.18, Y + 0.02, 0], [0.095, 0.095, 0.1], 0xf7efe2, {
    eyeX: 0.045,
    eyeY: 0.01,
    eyeR: 0.03,
    eyeH: 1.15,
    mouth: 0.02,
    mouthY: -0.045,
    cheeks: "#f0a08a",
    cheekX: 0.07,
    cheekY: -0.03,
  });
  const glowTip = place(knob(0.05, 0.05, 0.05, 14, 10), { x: -0.4, y: Y });
  toy.add("glow", glowTip, 0xffc260);
  const fore = smoothOutline(
    [
      [0.06, 0.0],
      [0.2, 0.1],
      [0.16, 0.36],
      [0.0, 0.44],
      [-0.12, 0.36],
      [-0.07, 0.1],
    ],
    6,
  );
  const hind = smoothOutline(
    [
      [0.02, 0.0],
      [0.06, 0.12],
      [-0.04, 0.28],
      [-0.2, 0.28],
      [-0.22, 0.12],
      [-0.1, 0.0],
    ],
    6,
  );
  const wingPaint = (base, wash, spot) => (ctx, W, H) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    const g = ctx.createRadialGradient(W * 0.35, H, 4, W * 0.35, H, W);
    g.addColorStop(0, wash);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(90,50,80,0.45)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.4, H);
      ctx.quadraticCurveTo(W * (0.2 + i * 0.12), H * 0.5, W * (0.05 + i * 0.22), 0);
      ctx.stroke();
    }
    const cx = W * 0.48,
      cy = H * 0.4,
      R = Math.min(W, H) * spot;
    for (const [r, c] of [
      [1, "#e2a23c"],
      [0.72, "#5b2e4e"],
      [0.28, "#fff6e0"],
    ]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(cx, cy, R * r, 0, TAU);
      ctx.fill();
    }
    ctx.strokeStyle = "#6e3552";
    ctx.lineWidth = 8;
    ctx.strokeRect(0, 0, W, H);
  };
  for (const s of [-1, 1]) {
    const f = flatCut(fore, 0.022, { bevel: 0.007 });
    f.setColor(0xe7d3ee);
    toy.paintCut(f, 72, 88, wingPaint("#e7d3ee", "rgba(176,128,190,0.6)", 0.2));
    toy.add("paint", place(f, { x: 0.06, y: Y + 0.05, z: s * 0.05, rx: s * (Math.PI / 2 - 0.62), ry: s * 0.12 }), null);
    const h = flatCut(hind, 0.022, { bevel: 0.007 });
    h.setColor(0xf1e2c8);
    toy.paintCut(h, 64, 56, wingPaint("#f1e2c8", "rgba(214,160,96,0.55)", 0.18));
    toy.add(
      "paint",
      place(h, { x: -0.03, y: Y + 0.01, z: s * 0.05, rx: s * (Math.PI / 2 - 0.45), ry: s * -0.14 }),
      null,
    );
    toy.wire(
      [
        [0.24, Y + 0.07, s * 0.035],
        [0.3, Y + 0.2, s * 0.1],
        [0.27, Y + 0.3, s * 0.17],
      ],
      0.006,
    );
    toy.add("brass", place(knob(0.022), { x: 0.27, y: Y + 0.3, z: s * 0.17 }), 0xd9a441);
  }
}

// ---------- the Pebble Golem ----------
function pebbleGolem(toy) {
  standFor(toy, "pebbleGolem", 0.4);
  const STONE = 0x9d958a,
    STONE2 = 0x8a8278,
    MOSS = "#6f9a4a";
  const pebble = (rx, ry, rz, at, color, moss = false) => {
    const g = place(knob(rx, ry, rz, 28, 16), at);
    g.setColor(color);
    if (moss) {
      const top = toy.paintFacing(
        g,
        [0, 1, 0],
        [at.x - rx, -(at.z || 0) - rz, at.x + rx, -(at.z || 0) + rz],
        120,
        (ctx, W, H) => {
          ctx.fillStyle = MOSS;
          ctx.beginPath();
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * TAU;
            const r = 0.36 + 0.06 * Math.sin(a * 5) + 0.04 * Math.sin(a * 3 + 1);
            const x = W / 2 + Math.cos(a) * W * r,
              y = H / 2 + Math.sin(a) * H * r;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
          ctx.fill();
        },
        0.55,
      );
      return toy.add("paint", top, null);
    }
    return toy.add("paint", g, null);
  };
  pebble(0.3, 0.16, 0.26, { x: 0, y: 0.23 }, STONE2);
  pebble(0.26, 0.15, 0.23, { x: 0.01, y: 0.5, ry: 0.4 }, STONE, true);
  // head pebble with a painted face and lantern-lit eyes
  const hc = [0.04, 0.76, 0];
  head(toy, hc, [0.2, 0.15, 0.2], 0xaaa296, {
    eyeX: 0.07,
    eyeY: 0.01,
    eyeR: 0.026,
    ink: "#3a2e28",
    mouth: 0.028,
    mouthY: -0.055,
    cheeks: "#d99a8a",
    cheekX: 0.12,
  });
  for (const s of [-1, 1]) toy.add("glow", place(knob(0.012), { x: 0.24, y: hc[1] + 0.012, z: s * 0.07 }), 0xffd27a);
  // arms
  for (const s of [-1, 1]) {
    pebble(0.09, 0.08, 0.08, { x: 0.05, y: 0.52, z: s * 0.3 }, STONE);
    pebble(0.08, 0.075, 0.075, { x: 0.12, y: 0.36, z: s * 0.32 }, STONE2);
  }
  // a sprout on top: two flat-cut leaves
  toy.add(
    "paint",
    place(
      turned(
        smoothProfile(
          [
            [0.012, 0],
            [0.01, 0.1],
          ],
          2,
        ),
        8,
      ),
      { x: 0.03, y: hc[1] + 0.13 },
    ),
    0x5f8a3a,
  );
  const leaf = smoothOutline(
    [
      [0, 0],
      [0.06, 0.03],
      [0.1, 0.0],
      [0.06, -0.03],
    ],
    5,
  );
  for (const s of [-1, 1]) {
    const l = flatCut(leaf, 0.016, { bevel: 0.005 });
    toy.add(
      "paint",
      place(l, { x: 0.03, y: hc[1] + 0.22, rx: Math.PI / 2, ry: s > 0 ? 0.3 : Math.PI + 0.3, rz: 0.4 }),
      0x7fae5a,
    );
  }
}

// ---------- the Wandering Fox: a pull-toy fox with a traveller's satchel ----------
const POINTY = [
  [-0.07, 0],
  [0.07, 0],
  [0.025, 0.14],
  [0.0, 0.17],
  [-0.025, 0.14],
];
const POINTY_IN = [
  [-0.04, 0.02],
  [0.04, 0.02],
  [0.0, 0.12],
];
export function fox(toy, o = {}) {
  quad(toy, o.model ?? "fox", {
    color: 0xe0773a,
    belly: "#f4e4c6",
    len: 0.58,
    bodyR: 0.15,
    sock: 0x3a2a24,
    sockH: 0.075,
    headR: [0.13, 0.12, 0.13],
    headLift: 0.12,
    snout: { len: 0.15, r0: 0.075, r1: 0.025, tilt: 0.15 },
    nose: { r: 0.024, color: 0x2a1a16 },
    ears: { shape: POINTY, inner: POINTY_IN, innerColor: "#3a2a24", at: [-0.03, 0.09, 0.075], tilt: 0.22 },
    face: {
      eyeX: 0.075,
      eyeY: 0.035,
      eyeR: 0.022,
      eyeH: 1.4,
      mouth: 0,
      cheeks: null,
      under(ctx, P, k) {
        ctx.fillStyle = "#f4e4c6";
        const [x, y] = P(0, -0.06);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.11 * k, 0.06 * k, 0, 0, TAU);
        ctx.fill();
      },
    },
    tail: { kind: "bushy", tip: "#f4e4c6", len: 0.38, r: 0.09, dir: [-0.75, 0.6, 0.25] },
    extras(toy, P) {
      // a traveller's satchel on a strap, with a painted patch
      const bag = flatCut(
        smoothOutline(
          [
            [-0.08, 0.05],
            [0.08, 0.05],
            [0.09, -0.05],
            [0.0, -0.08],
            [-0.09, -0.05],
          ],
          3,
        ),
        0.05,
        { bevel: 0.012 },
      );
      bag.setColor(0x7a5a8a);
      toy.paintCut(bag, 40, 28, (ctx, W, H) => {
        ctx.fillStyle = "#5e4470";
        ctx.fillRect(0, 0, W, H * 0.42);
        ctx.fillStyle = "#d9a441";
        ctx.beginPath();
        ctx.arc(W / 2, H * 0.42, 3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#e7b25a";
        ctx.fillRect(W * 0.62, H * 0.6, W * 0.22, H * 0.24);
      });
      toy.add("paint", place(bag, { x: P.bx - 0.04, y: P.by - 0.02, z: P.R * 0.98 + 0.02 }), null);
      toy.add(
        "paint",
        place(torus(0.5, 0.05, 6, 32), {
          x: P.bx + 0.04,
          y: P.by + 0.02,
          rx: Math.PI / 2,
          ry: 0.5,
          sx: 0.37,
          sy: 0.37,
          sz: 0.37,
        }),
        0x5e4470,
      );
    },
    ...o,
  });
}

// ---------- the Burrow Rabbit ----------
const LONG_EAR = [
  [-0.05, 0],
  [0.05, 0],
  [0.065, 0.14],
  [0.045, 0.28],
  [0.0, 0.31],
  [-0.045, 0.28],
  [-0.065, 0.14],
];
const LONG_IN = [
  [-0.025, 0.03],
  [0.025, 0.03],
  [0.035, 0.15],
  [0.0, 0.26],
  [-0.035, 0.15],
];
export function rabbit(toy, o = {}) {
  standFor(toy, o.model ?? "rabbit", 0.38);
  sitter(toy, {
    color: o.color ?? 0xc8a884,
    bodyH: 0.46,
    bodyR: 0.28,
    headR: [0.19, 0.18, 0.2],
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = o.belly ?? "#f6ecdc";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.3), W * 0.12, H * 0.38, 0, 0, TAU);
      ctx.fill();
      o.bodyPaint?.(ctx, W, H, Y);
    },
    ears: { shape: LONG_EAR, inner: LONG_IN, at: [-0.04, 0.12, 0.08], tilt: o.earTilt ?? 0.18 },
    face: {
      eyeX: 0.085,
      eyeY: 0.045,
      eyeR: 0.032,
      nose: { y: -0.025, r: 0.02, color: PINK },
      mouth: 0.022,
      mouthY: -0.055,
      cheekX: 0.12,
    },
    paw: o.paw,
    tail(toy) {
      toy.add("paint", place(knob(0.075, 0.075, 0.075, 16, 12), { x: -0.31, y: 0.18 }), o.tailColor ?? 0xfffaf2);
    },
    extras: o.extras,
  });
}
function burrowRabbit(toy) {
  rabbit(toy, {
    extras(toy) {
      // a carrot from the burrow garden, held in both paws
      toy.add("paint", cone([0.26, 0.2, 0.0], [0.25, -0.12, 1], 0.2, 0.035, 0.006, 14), 0xe8782a);
      for (const a of [-0.5, 0, 0.5])
        toy.add("paint", cone([0.26, 0.2, -0.0], [0.1 + a * 0.3, 0.6, -0.8], 0.11, 0.012, 0.004, 8), 0x6f9a3e);
    },
  });
}

// ---------- the Tinker Badger: brass goggles pushed up, a wrench in hand ----------
function badger(toy) {
  standFor(toy, "badger", 0.4);
  const hy = sitter(toy, {
    color: 0x5f5f68,
    bodyH: 0.5,
    bodyR: 0.31,
    headR: [0.2, 0.17, 0.2],
    paw: 0x3a3a40,
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = "#d8d4cc";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.32), W * 0.1, H * 0.34, 0, 0, TAU);
      ctx.fill();
      // a leather tool apron with a pocket and brass rivets
      ctx.fillStyle = "#8a5a3a";
      ctx.fillRect(W * 0.36, Y(0.42), W * 0.28, Y(0.12) - Y(0.42));
      ctx.fillStyle = "#6e4630";
      ctx.fillRect(W * 0.42, Y(0.3), W * 0.16, Y(0.18) - Y(0.3));
      ctx.fillStyle = "#e0ab4a";
      for (const x of [0.38, 0.62]) {
        ctx.beginPath();
        ctx.arc(W * x, Y(0.4), 2.2, 0, TAU);
        ctx.fill();
      }
    },
    ears: {
      shape: [
        [-0.05, 0],
        [0.05, 0],
        [0.045, 0.05],
        [0.0, 0.07],
        [-0.045, 0.05],
      ],
      inner: null,
      at: [-0.04, 0.12, 0.13],
      tilt: 0.5,
    },
    face: {
      eyeX: 0.075,
      eyeY: 0.025,
      eyeR: 0.022,
      nose: { y: -0.05, r: 0.03, color: "#1e1a1c" },
      mouth: 0.022,
      mouthY: -0.085,
      cheeks: null,
      under(ctx, P, k) {
        // the white face with its two dark stripes over the eyes
        ctx.fillStyle = "#f4f0e8";
        let [x, y] = P(0, -0.02);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.2 * k, 0.18 * k, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#26262c";
        for (const s of [-1, 1]) {
          [x, y] = P(s * 0.075, 0.06);
          ctx.beginPath();
          ctx.ellipse(x, y, 0.04 * k, 0.16 * k, s * 0.18, 0, TAU);
          ctx.fill();
        }
      },
    },
    tail(toy) {
      toy.add("paint", place(knob(0.06, 0.05, 0.06, 12, 10), { x: -0.33, y: 0.16 }), 0x5f5f68);
    },
  });
  // brass goggles pushed up on the brow
  for (const s of [-1, 1]) {
    toy.add(
      "brass",
      place(torus(0.5, 0.16, 8, 22), { x: 0.13, y: hy + 0.12, z: s * 0.065, ry: Math.PI / 2, rz: 0.6, s: 0.085 }),
      0xd9a441,
    );
    toy.add(
      "glow",
      place(knob(0.03, 0.03, 0.012, 12, 8), { x: 0.14, y: hy + 0.125, z: s * 0.065, rz: 0.6, ry: Math.PI / 2 }),
      0xbfe6ff,
    );
  }
  // a brass wrench held up in the right paw
  const wrench = flatCut(
    [
      [-0.015, -0.16],
      [0.015, -0.16],
      [0.015, 0.06],
      [0.04, 0.08],
      [0.04, 0.13],
      [0.012, 0.11],
      [-0.012, 0.11],
      [-0.04, 0.13],
      [-0.04, 0.08],
      [-0.015, 0.06],
    ],
    0.022,
    { bevel: 0.006 },
  );
  toy.add("brass", place(wrench, { x: 0.27, y: 0.3, z: 0.17, rz: -0.35, ry: 0.2 }), 0xc9d0d6);
}

// ---------- the Story Bear: an open storybook in its paws ----------
function bear(toy) {
  standFor(toy, "bear", 0.44);
  const BROWN = 0x8a5a3a;
  const hy = sitter(toy, {
    color: BROWN,
    bodyH: 0.56,
    bodyR: 0.35,
    headR: [0.23, 0.205, 0.25],
    headY: 0.83,
    paw: 0x6e4630,
    bodyPaint(ctx, W, H, Y) {
      ctx.fillStyle = "#d8b08a";
      ctx.beginPath();
      ctx.ellipse(W / 2, Y(0.3), W * 0.13, H * 0.36, 0, 0, TAU);
      ctx.fill();
    },
    ears: {
      shape: [
        [-0.06, 0],
        [0.06, 0],
        [0.065, 0.06],
        [0.0, 0.1],
        [-0.065, 0.06],
      ],
      inner: [
        [-0.03, 0.015],
        [0.03, 0.015],
        [0.0, 0.065],
      ],
      innerColor: "#d8b08a",
      at: [-0.03, 0.15, 0.15],
      tilt: 0.45,
      depth: 0.05,
    },
    face: { eyeX: 0.085, eyeY: 0.06, eyeR: 0.026, mouth: 0, cheeks: "#e9958a", cheekX: 0.15, cheekY: 0.0 },
  });
  // a cream muzzle with a dark nose and a smile painted on it
  const mz = place(knob(0.1, 0.075, 0.11, 20, 12), { x: 0.2, y: hy - 0.05 });
  mz.setColor(0xe2c29a);
  const painted = toy.paintFacing(mz, [1, 0, 0], [-0.11, hy - 0.13, 0.11, hy + 0.03], 260, (ctx, W, H, toPx) => {
    ctx.fillStyle = INK;
    let [x, y] = toPx(0, hy - 0.02);
    ctx.beginPath();
    ctx.ellipse(x, y, 0.035 * 260, 0.024 * 260, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    [x, y] = toPx(0, hy - 0.08);
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 2);
    ctx.quadraticCurveTo(x - 6, y + 7, x, y);
    ctx.quadraticCurveTo(x + 6, y + 7, x + 12, y - 2);
    ctx.stroke();
  });
  toy.add("paint", painted, null);
  scarf(toy, [0.0, hy - 0.2, 0], 0.2, 0x3a6a8a, 0xf2e6cf, { end: [0.9, 0.6] });
  // the open storybook held up in both paws: a painted spread on a red cover, tilted towards the reader
  const spread = flatCut(
    [
      [-0.15, -0.09],
      [0.15, -0.09],
      [0.15, 0.09],
      [0.0, 0.075],
      [-0.15, 0.09],
    ],
    0.02,
    { bevel: 0.005 },
  );
  spread.setColor(0xfaf1dc);
  toy.paintCut(spread, 96, 60, (ctx, W, H) => {
    ctx.strokeStyle = "rgba(60,40,30,0.7)";
    ctx.lineWidth = 1.5;
    for (const x0 of [0.08, 0.56])
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(W * x0, H * (0.28 + i * 0.11));
        ctx.lineTo(W * (x0 + 0.34 - (i % 3) * 0.06), H * (0.28 + i * 0.11));
        ctx.stroke();
      }
    ctx.strokeStyle = "rgba(120,80,50,0.6)";
    ctx.beginPath();
    ctx.moveTo(W / 2, H * 0.2);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    flower(ctx, W * 0.3, H * 0.3, 7, "#e98e8e");
  });
  toy.add("paint", place(spread, { x: 0.36, y: 0.36, ry: Math.PI / 2, rx: 0, rz: 0 }), null);
  const cover = flatCut(
    [
      [-0.165, -0.1],
      [0.165, -0.1],
      [0.165, 0.1],
      [-0.165, 0.1],
    ],
    0.014,
    { bevel: 0.004 },
  );
  toy.add("paint", place(cover, { x: 0.345, y: 0.355, ry: Math.PI / 2 }), 0xb8343c);
}

// ---------- the Paper Crane: a white crane toy painted like folded paper, a red crown and scarf ----------
function crane(toy) {
  const PAPER = 0xf6f0e4;
  wader(toy, "crane", {
    color: PAPER,
    belly: 0xfffaf0,
    wing: PAPER,
    head: PAPER,
    beak: 0x8a7a6a,
    legColor: 0x5a4a44,
    neckColor: PAPER,
    tail: 0x3a3a44,
    wingPaint(ctx, W, H) {
      // crisp fold lines and a black wing edge, like a folded sheet
      ctx.fillStyle = "#3a3a44";
      ctx.beginPath();
      ctx.moveTo(0, H * 0.3);
      ctx.lineTo(W * 0.28, H * 0.2);
      ctx.lineTo(W * 0.2, H);
      ctx.lineTo(0, H);
      ctx.fill();
      ctx.strokeStyle = "rgba(140,120,100,0.7)";
      ctx.lineWidth = 1.4;
      for (const [x0, y0, x1, y1] of [
        [W * 0.3, H, W, 0],
        [W * 0.55, H, W * 0.85, H * 0.1],
        [W * 0.28, H * 0.2, W, H * 0.6],
      ]) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    },
    crest(toy, hc) {
      toy.add("paint", place(knob(0.04, 0.02, 0.035, 12, 6), { x: hc[0] - 0.01, y: hc[1] + 0.07 }), 0xd8404a);
    },
    extras(toy, P) {
      scarf(toy, [0.15, P.by + 0.16, 0], 0.06, 0xd8404a, 0xf2c040, { end: [0.6, 1], rz: -0.3, thick: 0.6 });
    },
  });
}

// ---------- the Night Heron: a lantern hanging from its beak ----------
function heron(toy) {
  const P = wader(toy, "heron", {
    color: 0x4a5a7a,
    belly: 0xb8c4d8,
    wing: 0x3a4a6a,
    head: 0x3b4866,
    beak: 0xe8c040,
    legColor: 0xe8c040,
    face: {
      eyeX: 0.04,
      eyeY: 0.02,
      eyeR: 0.022,
      mouth: 0,
      cheeks: null,
      ink: "#f2b23a",
      under(ctx, P, k) {
        ctx.fillStyle = "#e9eef6";
        const [x, y] = P(0, -0.035);
        ctx.beginPath();
        ctx.ellipse(x, y, 0.07 * k, 0.03 * k, 0, 0, TAU);
        ctx.fill();
      },
    },
    crest(toy, hc) {
      for (const d of [0, 0.04])
        toy.add(
          "paint",
          tube(
            [
              [hc[0] - 0.05, hc[1] + 0.03, 0],
              [hc[0] - 0.16, hc[1] + 0.0 - d, 0],
              [hc[0] - 0.24, hc[1] - 0.06 - d, 0],
            ],
            0.009,
            { segs: 6, steps: 4 },
          ),
          0xf2f4f8,
        );
    },
  });
  const tip = [P.hc[0] + 0.24, P.hc[1] - 0.05, 0];
  toy.wire([tip, [tip[0] + 0.01, tip[1] - 0.08, 0], [tip[0] + 0.01, tip[1] - 0.14, 0]], 0.005);
  lantern(toy, [tip[0] + 0.01, tip[1] - 0.27, 0], 0.8);
}

/** A little brass lantern with a lit flame, its base at `at`. */
export function lantern(toy, at, s = 1) {
  toy.add(
    "brass",
    place(
      turned(
        smoothProfile(
          [
            [0.05, 0],
            [0.055, 0.015],
            [0.05, 0.02],
            [0.05, 0.1],
            [0.055, 0.105],
            [0.03, 0.13],
            [0.012, 0.15],
          ],
          2,
        ),
        12,
      ),
      { x: at[0], y: at[1], z: at[2], s },
    ),
    0xd9a441,
  );
  toy.add("glow", place(knob(0.042, 0.045, 0.042, 12, 8), { x: at[0], y: at[1] + 0.06 * s, z: at[2], s }), 0xffc260);
}

// ---------- the Weaver Spider, sitting on its spool of yarn ----------
function spider(toy) {
  standFor(toy, "spider", 0.38);
  // the spool: bare-wood flanges round a painted wind of yarn
  const spool = turned(
    smoothProfile(
      [
        [0.2, 0],
        [0.2, 0.04],
        [0.12, 0.05],
        [0.13, 0.15],
        [0.12, 0.25],
        [0.2, 0.26],
        [0.2, 0.3],
      ],
      2,
    ),
    32,
  );
  tint(spool, (x, y) => (y < 0.135 || y > 0.335 ? 0xc9a274 : 0xc8503a));
  toy.add("bare", place(spool, { y: 0.085 }), null);
  for (let i = 0; i < 7; i++) {
    const y = 0.15 + i * 0.026;
    toy.add(
      "paint",
      place(torus(0.5, 0.06, 6, 28), { y, rx: Math.PI / 2, rz: i % 2 ? 0.06 : -0.06, s: 0.27 }),
      i % 2 ? 0xd8644a : 0xb8433a,
    );
  }
  const by = 0.47;
  // abdomen: a round knob with a painted folk diamond on its back
  const abd = place(knob(0.15, 0.13, 0.14, 26, 16), { x: -0.08, y: by + 0.05 });
  abd.setColor(0x6a3f7a);
  toy.add(
    "paint",
    toy.paintFacing(abd, [0, 1, 0], [-0.24, -0.15, 0.08, 0.15], 200, (ctx, W, H, toPx) => {
      const [x, y] = toPx(-0.09, 0);
      ctx.fillStyle = "#f2d27a";
      ctx.beginPath();
      ctx.moveTo(x - 22, y);
      ctx.lineTo(x, y - 14);
      ctx.lineTo(x + 22, y);
      ctx.lineTo(x, y + 14);
      ctx.fill();
      ctx.fillStyle = "#e98e8e";
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, TAU);
      ctx.fill();
      dotBand(ctx, W, y - 22, 9, 2, "#f6e9d0");
      dotBand(ctx, W, y + 22, 9, 2, "#f6e9d0");
    }),
    null,
  );
  head(toy, [0.1, by + 0.03, 0], [0.11, 0.1, 0.11], 0x7a4a8a, {
    eyeX: 0.04,
    eyeY: 0.02,
    eyeR: 0.022,
    mouth: 0.018,
    mouthY: -0.04,
    cheeks: "#e98e9e",
    cheekX: 0.07,
    under(ctx, P, k) {
      ctx.fillStyle = INK;
      for (const s of [-1, 1])
        for (const [a, b] of [
          [0.08, 0.05],
          [0.025, 0.065],
        ]) {
          const [x, y] = P(s * a, b);
          ctx.beginPath();
          ctx.arc(x, y, 0.009 * k, 0, TAU);
          ctx.fill();
        }
    },
  });
  // eight jointed legs reaching down over the spool's rim
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = -0.6 + i * 0.45;
      const ox = Math.cos(a) * 0.08,
        oz = s * (0.07 + Math.sin(Math.abs(a)) * 0.01);
      const knee = [ox * 2.4 - 0.02, by + 0.13, s * 0.2];
      const foot = [ox * 3.0 - 0.02, by - 0.1, s * 0.24];
      toy.add("paint", tube([[ox, by, oz], knee, foot], 0.016, { segs: 6, steps: 4 }), 0x4a2a56);
    }
  // the working thread runs from the spinnerets to the spool
  toy.wire(
    [
      [-0.22, by + 0.02, 0],
      [-0.26, by - 0.06, 0.02],
      [-0.2, 0.3, 0.12],
    ],
    0.004,
    0xf2e6f6,
  );
}

// ---------- the Glow-worm: an inchworm arch of beads with a lit tail ----------
function glowWorm(toy) {
  standFor(toy, "glowWorm", 0.36);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const a = Math.PI * (1 - t);
    const x = Math.cos(a) * 0.22,
      y = 0.13 + Math.sin(a) * 0.3,
      r = 0.085 - Math.abs(t - 0.5) * 0.03;
    const bead = place(knob(r, r, r * 0.95, 18, 12), { x, y });
    if (i === 0) toy.add("glow", bead, 0xd8ff7a);
    else toy.add("paint", bead, i % 2 ? 0x9ab86a : 0x86a85a);
  }
  // the head at the front end, a leaf for a cap
  const hc = [0.3, 0.2, 0];
  head(toy, hc, [0.1, 0.095, 0.1], 0xa8c478, {
    eyeX: 0.04,
    eyeY: 0.015,
    eyeR: 0.02,
    mouth: 0.018,
    mouthY: -0.035,
    cheekX: 0.065,
  });
  toy.add(
    "paint",
    place(
      flatCut(
        smoothOutline(
          [
            [0, 0],
            [0.06, 0.03],
            [0.12, 0],
            [0.06, -0.03],
          ],
          4,
        ),
        0.016,
        { bevel: 0.005 },
      ),
      { x: 0.26, y: 0.3, rx: Math.PI / 2, rz: 0.5 },
    ),
    0x5f8a3a,
  );
  for (const s of [-1, 1])
    toy.wire(
      [
        [0.3, 0.28, s * 0.03],
        [0.33, 0.36, s * 0.06],
      ],
      0.004,
    );
}

// ---------- the Ink Sprite: a drop of ink on a rod, a quill for a sword ----------
function inkSprite(toy) {
  standFor(toy, "inkSprite", 0.32);
  const Y = 0.5;
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.013, 0],
          [0.011, Y - 0.08],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xd9a441,
  );
  const drop = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.12, 0.05],
        [0.15, 0.14],
        [0.12, 0.24],
        [0.06, 0.32],
        [0.001, 0.4],
      ],
      5,
    ),
    32,
  );
  place(drop, { y: Y - 0.05 });
  drop.setColor(0x283058);
  toy.add(
    "paint",
    toy.paintFacing(drop, [1, 0, 0], [-0.16, Y - 0.06, 0.16, Y + 0.36], 220, (ctx, W, H, toPx) => {
      // a glossy highlight and kind painted eyes
      ctx.fillStyle = "rgba(170,190,255,0.55)";
      let [x, y] = toPx(-0.07, Y + 0.18);
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 15, 0.4, 0, TAU);
      ctx.fill();
      paintFace(ctx, (a, b) => toPx(a, b + Y + 0.1), 220, {
        eyeX: 0.05,
        eyeY: 0.0,
        eyeR: 0.026,
        ink: "#ffe9a8",
        mouth: 0.02,
        mouthY: -0.045,
        cheeks: "#7a6ab0",
        cheekX: 0.085,
      });
    }),
    null,
  );
  // little ink splashes round the rod's foot
  for (const [x, z, r] of [
    [0.12, 0.08, 0.03],
    [-0.1, 0.12, 0.022],
    [0.05, -0.14, 0.026],
  ])
    toy.add("paint", place(knob(r, r * 0.35, r, 12, 6), { x, y: 0.09, z }), 0x283058);
  // the quill: a flat-cut feather with an inked tip
  const q = flatCut(
    smoothOutline(
      [
        [0, 0],
        [0.035, 0.1],
        [0.03, 0.3],
        [0.0, 0.38],
        [-0.02, 0.24],
        [-0.015, 0.08],
      ],
      4,
    ),
    0.016,
    { bevel: 0.005 },
  );
  q.setColor(0xf6f2ea);
  toy.paintCut(q, 24, 72, (ctx, W, H) => {
    ctx.strokeStyle = "rgba(120,110,140,0.6)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(W * 0.4, H);
    ctx.lineTo(W * 0.5, 0);
    ctx.stroke();
    ctx.fillStyle = "#283058";
    ctx.fillRect(0, H * 0.86, W, H * 0.14);
  });
  toy.add("paint", place(q, { x: 0.06, y: Y - 0.04, z: 0.16, rz: -0.35 }), null);
}

// ---------- the Sprout token: a seedling in a painted pot ----------
function sprout(toy) {
  standFor(toy, "sprout", 0.3);
  const pot = turned(
    smoothProfile(
      [
        [0.12, 0],
        [0.13, 0.02],
        [0.16, 0.2],
        [0.18, 0.21],
        [0.18, 0.25],
        [0.15, 0.25],
      ],
      2,
    ),
    28,
  );
  pot.setColor(0xc8673e);
  toy.paintTurned(pot, 128, 40, (ctx, W, H) => {
    ctx.fillStyle = "#e9d2b0";
    ctx.fillRect(0, H * 0.32, W, H * 0.1);
    dotBand(ctx, W, H * 0.62, 12, 2, "#f2e2c8");
  });
  toy.add("paint", place(pot, { y: 0.085 }), null);
  toy.add("paint", place(knob(0.15, 0.03, 0.15, 20, 6), { y: 0.33 }), 0x5a3a26);
  // the seedling: a stem, a seed face and two leaves
  toy.add(
    "paint",
    tube(
      [
        [0, 0.33, 0],
        [0.02, 0.45, 0],
        [0.0, 0.56, 0],
      ],
      0.018,
      { segs: 8, steps: 4 },
    ),
    0x6f9a3e,
  );
  head(toy, [0.01, 0.5, 0], [0.075, 0.08, 0.075], 0xd9b47a, {
    eyeX: 0.028,
    eyeY: 0.01,
    eyeR: 0.014,
    mouth: 0.012,
    mouthY: -0.025,
    cheekX: 0.045,
    cheekY: -0.015,
  });
  for (const s of [-1, 1]) {
    const l = flatCut(
      smoothOutline(
        [
          [0, 0],
          [0.07, 0.04],
          [0.14, 0],
          [0.07, -0.035],
        ],
        5,
      ),
      0.016,
      { bevel: 0.005 },
    );
    l.setColor(0x7fae5a);
    toy.paintCut(l, 40, 20, (ctx, W, H) => {
      ctx.strokeStyle = "#5f8a3a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, H / 2);
      ctx.lineTo(W, H / 2);
      ctx.stroke();
    });
    toy.add("paint", place(l, { x: 0.0, y: 0.58, rx: Math.PI / 2, ry: s > 0 ? -0.4 : Math.PI + 0.4, rz: 0.5 }), null);
  }
}

// ---------- the Faded Echo: a pale bell of a ghost on a rod, painted in fading strokes ----------
function echo(toy) {
  standFor(toy, "echo", 0.32);
  const Y = 0.36;
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.013, 0],
          [0.011, Y - 0.04],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xb8a8c8,
  );
  const g = turned(
    smoothProfile(
      [
        [0.2, 0],
        [0.19, 0.06],
        [0.17, 0.2],
        [0.15, 0.33],
        [0.1, 0.43],
        [0.001, 0.47],
      ],
      5,
    ),
    32,
  );
  place(g, { y: Y });
  g.setColor(0xc9bdf0);
  toy.paintTurned(g, 192, 64, (ctx, W, H) => {
    // a scalloped hem and faint drifting dots
    ctx.fillStyle = "#9d8fcf";
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(((i + 0.5) / 12) * W, H, W / 26, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(185,174,219,0.5)";
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc((((i * 37) % 100) / 100) * W, H * (0.4 + ((i * 13) % 30) / 100), 2, 0, TAU);
      ctx.fill();
    }
  });
  const fc = [0, Y + 0.26, 0];
  toy.add(
    "paint",
    toy.paintFacing(g, [1, 0, 0], [-0.2, Y, 0.2, Y + 0.47], 200, (ctx, W, H, toPx) =>
      paintFace(ctx, (a, b) => toPx(a, b + fc[1]), 200, {
        eyeX: 0.055,
        eyeY: 0.0,
        eyeR: 0.022,
        ink: "#5b4e80",
        lids: true,
        mouth: 0.016,
        mouthY: -0.05,
        cheeks: "#d9b8e0",
        cheekX: 0.09,
      }),
    ),
    null,
  );
  for (const s of [-1, 1])
    toy.add(
      "paint",
      place(knob(0.05, 0.035, 0.035, 12, 8), { x: 0.06, y: Y + 0.17, z: s * 0.17, rx: s * 0.5 }),
      0xc9bdf0,
    );
  // two little sparks of what it once was
  for (const [x, y, z] of [
    [-0.12, Y + 0.52, 0.1],
    [0.08, Y + 0.56, -0.12],
  ])
    toy.add("glow", place(knob(0.018), { x, y, z }), 0xd9c8ff);
}

// ---------- the Bramble Root: a knot of twisted roots with a face in the burl ----------
function root(toy) {
  standFor(toy, "root", 0.4);
  const BARK = 0x6a4a34;
  // a gnarled stump, its bark carved in grooves, flaring into roots over the stand
  const trunk = turned(
    smoothProfile(
      [
        [0.2, 0],
        [0.15, 0.06],
        [0.13, 0.2],
        [0.14, 0.38],
        [0.16, 0.5],
        [0.13, 0.56],
      ],
      4,
    ),
    28,
  );
  trunk.setColor(0x7a5a40);
  toy.paintTurned(trunk, 160, 72, (ctx, W, H) => {
    ctx.strokeStyle = "#5a3e2a";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) {
      const x = (i / 14) * W;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 6, H * 0.3, x - 6, H * 0.6, x + 3, H);
      ctx.stroke();
    }
  });
  toy.add("paint", place(trunk, { y: 0.085 }), null);
  toy.add("paint", place(knob(0.13, 0.03, 0.13, 20, 6), { y: 0.64 }), 0xd9b98a);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    toy.add(
      "bare",
      tube(
        [
          [Math.cos(a) * 0.12, 0.2, Math.sin(a) * 0.12],
          [Math.cos(a) * 0.24, 0.12, Math.sin(a) * 0.24],
          [Math.cos(a + 0.2) * 0.33, 0.09, Math.sin(a + 0.2) * 0.33],
        ],
        (u) => 0.05 - u * 0.03,
        { segs: 8, steps: 4 },
      ),
      BARK,
    );
  }
  // the face carved in a burl on the front
  head(toy, [0.12, 0.42, 0], [0.09, 0.11, 0.12], 0x8a6446, {
    eyeX: 0.05,
    eyeY: 0.02,
    eyeR: 0.022,
    ink: "#2a1a10",
    mouth: 0.026,
    mouthY: -0.05,
    cheeks: "#c9786a",
    cheekX: 0.085,
  });
  // a bramble vine winds round it, with thorns, leaves and ripe berries
  const vine = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16,
      a = t * TAU * 1.3 + 2.2;
    vine.push([Math.cos(a) * 0.17, 0.12 + t * 0.62, Math.sin(a) * 0.17]);
  }
  vine.push([0.02, 0.86, -0.04]);
  toy.add("paint", tube(vine, 0.018, { segs: 6, steps: 3 }), 0x4f6f34);
  for (let i = 1; i < vine.length - 1; i += 2) {
    const [x, y, z] = vine[i];
    toy.add("paint", cone([x, y, z], [x, 0.4, z], 0.05, 0.014, 0.002, 6), 0xe8d2a8);
  }
  for (const [i, ry] of [
    [5, 0.6],
    [11, 2.4],
    [16, 4.0],
  ]) {
    const [x, y, z] = vine[i];
    toy.add(
      "paint",
      place(
        flatCut(
          smoothOutline(
            [
              [0, 0],
              [0.05, 0.03],
              [0.11, 0],
              [0.05, -0.025],
            ],
            5,
          ),
          0.014,
          { bevel: 0.004 },
        ),
        { x, y, z, ry, rz: 0.4 },
      ),
      0x6f9a3e,
    );
  }
  for (const [x, y, z] of [
    [0.02, 0.88, -0.04],
    [-0.02, 0.84, 0.02],
    [0.05, 0.83, 0.02],
  ])
    toy.add("paint", place(knob(0.032), { x, y, z }), 0xc8303a);
}

export const KEEPER_FOLK = {
  cat,
  mouse,
  owl,
  moth,
  pebbleGolem,
  fox,
  rabbit: burrowRabbit,
  badger,
  bear,
  crane,
  heron,
  spider,
  glowWorm,
  inkSprite,
  sprout,
  echo,
  root,
};
