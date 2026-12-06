// The folk of the Blossom Meadow: bees and blossoms, deer, garden creatures and the Thistle Knight.
import { torus } from "../../engine/geometry.js";
import { tube } from "../../engine/sculpt.js";
import {
  turned,
  knob,
  flatCut,
  smoothProfile,
  smoothOutline,
  place,
  aim,
  tint,
  paintFace,
  dotBand,
  flower,
  TAU,
} from "../../art/toy-kit.js";
import { standFor, head, sitter, quad, cone, antler } from "./parts.js";

// ---------- the Hedgehog ----------
function hedgehog(toy, elder = false) {
  standFor(toy, elder ? "hedgehogElder" : "hedgehog", 0.4);
  const BODY = 0xc9a27a,
    QUILL = 0x6a4a32;
  const body = place(knob(0.3, 0.2, 0.22, 32, 20), { x: -0.02, y: 0.27 });
  tint(body, (x, y) => (y > 0.25 && x < 0.16 ? 0x8a6444 : BODY));
  toy.add("paint", body, null);
  // the face cone with a painted face and a black nose knob
  const snout = turned(
    smoothProfile(
      [
        [0.17, 0],
        [0.15, 0.06],
        [0.1, 0.14],
        [0.05, 0.2],
        [0.02, 0.22],
      ],
      4,
    ),
    28,
  );
  snout.setColor(0xe9d2b0);
  place(snout, { x: 0.18, y: 0.25, rz: -Math.PI / 2 });
  toy.add(
    "paint",
    toy.paintFacing(snout, [1, 0, 0], [-0.17, 0.08, 0.17, 0.42], 200, (ctx, W, H, toPx) =>
      paintFace(ctx, (a, b) => toPx(a, b + 0.3), 200, {
        eyeX: 0.065,
        eyeY: -0.0,
        eyeR: 0.022,
        mouth: 0,
        cheeks: "#ee9a8a",
        cheekX: 0.1,
        cheekY: -0.04,
      }),
    ),
    null,
  );
  toy.add("paint", place(knob(0.03), { x: 0.4, y: 0.25 }), 0x2a1a16);
  // quills: little turned pegs set in rows over the back, swept towards the tail, dark wood with pale tips
  const C = [-0.02, 0.27, 0],
    R = [0.3, 0.2, 0.22];
  for (let r = 0; r < 8; r++) {
    const ang = -1.3 + (r / 7) * 2.6; // round the back, from one flank over the top to the other
    const n = 7 - Math.round(Math.abs(r - 3.5) * 0.6);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5 + (r % 2) * 0.5) / (n + 0.5);
      const x = C[0] + 0.12 - t * 0.38;
      const ex = (x - C[0]) / R[0];
      const ring = Math.sqrt(Math.max(0, 1 - ex * ex));
      const y = C[1] + Math.cos(ang) * R[1] * ring,
        z = Math.sin(ang) * R[2] * ring;
      const nrm = [ex / R[0], (Math.cos(ang) * ring) / R[1], (Math.sin(ang) * ring) / R[2]];
      const q = turned(
        smoothProfile(
          [
            [0.034, 0],
            [0.028, 0.05],
            [0.01, 0.11],
            [0.002, 0.125],
          ],
          3,
        ),
        8,
      );
      tint(q, (qx, qy) => (qy > 0.075 ? (elder ? 0xf4f2ee : 0xf0e2c4) : QUILL));
      const l = Math.hypot(...nrm);
      aim(q, [x - 0.01, y - 0.015 * Math.cos(ang), z * 0.92], [nrm[0] / l - 1.1, nrm[1] / l, nrm[2] / l]);
      toy.add("paint", q, null);
    }
  }
  for (const s of [-1, 1])
    toy.add("paint", place(knob(0.06, 0.04, 0.05, 12, 8), { x: 0.16, y: 0.1, z: s * 0.12 }), 0xe9d2b0);
  if (elder) {
    // a little pair of brass spectacles and a walking stick
    for (const s of [-1, 1])
      toy.add(
        "brass",
        place(torus(0.5, 0.1, 6, 20), { x: 0.335, y: 0.3, z: s * 0.065, s: 0.06, ry: Math.PI / 2 }),
        0xd9a441,
      );
    toy.wire(
      [
        [0.33, 0.3, -0.035],
        [0.33, 0.3, 0.035],
      ],
      0.004,
    );
    toy.add(
      "bare",
      place(
        turned(
          smoothProfile(
            [
              [0.016, 0],
              [0.016, 0.5],
              [0.03, 0.54],
            ],
            2,
          ),
          8,
        ),
        { x: 0.28, y: 0.08, z: -0.2, rz: -0.12 },
      ),
      0x7a5234,
    );
  }
}

// ---------- bees: a striped turned body on a brass rod, a fuzzy thorax, clear painted wings ----------
function bee(toy, model, o = {}) {
  const k = o.scale ?? 1;
  standFor(toy, model, 0.34);
  const Y = o.y ?? 0.56;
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
        [0.1, 0.05],
        [0.13, 0.15],
        [0.125, 0.24],
        [0.09, 0.31],
        [0.03, 0.34],
      ],
      5,
    ),
    32,
  );
  abd.setColor(o.color ?? 0xf2c23a);
  toy.paintTurned(abd, 128, 48, (ctx, W, H) => {
    ctx.fillStyle = o.stripe ?? "#3a2a22";
    for (let i = 0; i < 3; i++) ctx.fillRect(0, H * (0.3 + i * 0.22), W, H * 0.11);
    ctx.fillRect(0, H * 0.92, W, H * 0.08);
    o.abdPaint?.(ctx, W, H);
  });
  toy.add("paint", place(abd, { x: -0.36 * k, y: Y, rz: -Math.PI / 2 + 0.25, s: k }), null);
  toy.add("paint", place(knob(0.13, 0.12, 0.12, 24, 16), { x: 0.0, y: Y + 0.04, s: k }), o.thorax ?? 0x4a3428);
  const hc = [0.15 * k, Y + 0.08 * k, 0];
  head(toy, hc, [0.1 * k, 0.1 * k, 0.105 * k], o.headColor ?? 0x3a2a22, {
    eyeX: 0.045 * k,
    eyeY: 0.01 * k,
    eyeR: 0.026 * k,
    ink: "#fff3d6",
    mouth: 0.02 * k,
    mouthY: -0.045 * k,
    cheeks: "#f08a7a",
    cheekX: 0.07 * k,
    cheekY: -0.03 * k,
    under: o.faceUnder,
  });
  // the eyes: dark buttons with a catch-light, painted over the cream ground
  const wing = smoothOutline(
    [
      [0.0, 0.0],
      [0.08, 0.06],
      [0.12, 0.2],
      [0.06, 0.28],
      [-0.04, 0.24],
      [-0.06, 0.1],
    ],
    6,
  );
  for (const s of [-1, 1])
    for (const [w, a] of [
      [1, 0.0],
      [0.72, 0.5],
    ]) {
      const g = flatCut(wing, 0.016, { bevel: 0.005 });
      g.setColor(0xe4f0f8);
      toy.paintCut(g, 40, 56, (ctx, W, H) => {
        ctx.strokeStyle = "rgba(110,140,170,0.7)";
        ctx.lineWidth = 1.3;
        ctx.strokeRect(2, 2, W - 4, H - 4);
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.moveTo(W * 0.4, H);
          ctx.lineTo(W * (0.15 + i * 0.35), 0);
          ctx.stroke();
        }
      });
      toy.add(
        "paint",
        place(g, {
          x: -0.04 * k - a * 0.08,
          y: Y + 0.12 * k,
          z: s * 0.05 * k,
          rx: s * (Math.PI / 2 - 0.5 - a * 0.3),
          ry: s * (0.25 + a * 0.4),
          s: k * w,
        }),
        null,
      );
    }
  for (const s of [-1, 1]) {
    toy.wire(
      [
        [hc[0] + 0.04 * k, hc[1] + 0.07 * k, s * 0.03 * k],
        [hc[0] + 0.09 * k, hc[1] + 0.16 * k, s * 0.07 * k],
        [hc[0] + 0.14 * k, hc[1] + 0.19 * k, s * 0.1 * k],
      ],
      0.006,
      0x3a2a22,
    );
    toy.add("paint", place(knob(0.02 * k), { x: hc[0] + 0.14 * k, y: hc[1] + 0.19 * k, z: s * 0.1 * k }), 0x3a2a22);
    for (const d of [-0.06, 0.04])
      toy.add(
        "paint",
        tube(
          [
            [d * k, Y - 0.06 * k, s * 0.05 * k],
            [d * k + 0.02, Y - 0.15 * k, s * 0.08 * k],
          ],
          0.012,
          { segs: 6, steps: 2 },
        ),
        0x3a2a22,
      );
  }
  return { Y, hc, k };
}

function bumbleBee(toy) {
  bee(toy, "bumbleBee");
}

// the Hive Mother: a plump bee in a honey-gold apron with a wooden honey dipper
function hiveMother(toy) {
  const B = bee(toy, "hiveMother", {
    scale: 1.2,
    y: 0.6,
    color: 0xe8b030,
    abdPaint(ctx, W, H) {
      ctx.fillStyle = "#f6ecd4";
      ctx.fillRect(W * 0.35, H * 0.05, W * 0.3, H * 0.55);
      flower(ctx, W * 0.5, H * 0.3, 7, "#e98e8e");
    },
  });
  const d = [0.22, B.Y - 0.18, 0.16];
  toy.add("bare", tube([d, [d[0] + 0.02, d[1] + 0.22, d[2] - 0.02]], 0.012, { segs: 6, steps: 2 }), 0xb68a5a);
  const dip = turned(
    smoothProfile(
      [
        [0.02, 0],
        [0.04, 0.01],
        [0.045, 0.05],
        [0.04, 0.08],
        [0.02, 0.09],
      ],
      3,
    ),
    14,
  );
  tint(dip, (x, y) => (y < 0.035 ? 0xf2b33a : 0xc9a274));
  toy.add("bare", place(dip, { x: d[0], y: d[1] - 0.06, z: d[2] }), null);
  toy.add("glow", place(knob(0.022, 0.03, 0.022, 10, 8), { x: d[0], y: d[1] - 0.085, z: d[2] }), 0xf2a830);
}

// the Queen Bee: violet stripes, a brass crown, a little cape
function queenBee(toy) {
  const B = bee(toy, "queenBee", { scale: 1.12, y: 0.6, color: 0xf0c64a, stripe: "#6a3a7a", thorax: 0x5a2f6a });
  const [x, y] = [B.hc[0] - 0.01, B.hc[1] + 0.1 * B.k];
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.06, 0],
          [0.065, 0.03],
          [0.06, 0.035],
        ],
        18,
      ),
      { x, y },
    ),
    0xe0ab4a,
  );
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU;
    toy.add(
      "brass",
      cone([x + Math.cos(a) * 0.055, y + 0.03, Math.sin(a) * 0.055], [0, 1, 0], 0.05, 0.016, 0.002, 8),
      0xe0ab4a,
    );
    toy.add("glow", place(knob(0.008), { x: x + Math.cos(a) * 0.055, y: y + 0.085, z: Math.sin(a) * 0.055 }), 0xff9ec4);
  }
  const cape = flatCut(
    smoothOutline(
      [
        [-0.12, 0],
        [0.12, 0],
        [0.16, -0.18],
        [0.0, -0.22],
        [-0.16, -0.18],
      ],
      4,
    ),
    0.02,
    { bevel: 0.006 },
  );
  cape.setColor(0x7a3a8a);
  toy.paintCut(cape, 56, 44, (ctx, W, H) => {
    ctx.fillStyle = "#f6ecd4";
    ctx.fillRect(0, 0, W, 5);
    dotBand(ctx, W, H * 0.75, 6, 2, "#e0ab4a");
  });
  toy.add("paint", place(cape, { x: -0.1, y: B.Y + 0.14, ry: Math.PI / 2, rz: 0.35 }), null);
}

// ---------- the Butterfly: four painted wings on a brass rod ----------
function butterfly(toy) {
  standFor(toy, "butterfly", 0.34);
  const Y = 0.6;
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.014, 0],
          [0.011, Y - 0.08],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xd9a441,
  );
  toy.add(
    "paint",
    place(
      turned(
        smoothProfile(
          [
            [0.02, 0],
            [0.04, 0.06],
            [0.04, 0.26],
            [0.01, 0.34],
          ],
          4,
        ),
        14,
      ),
      { x: -0.2, y: Y, rz: -Math.PI / 2 },
    ),
    0x3a2a3a,
  );
  head(toy, [0.17, Y + 0.02, 0], [0.065, 0.065, 0.065], 0x3a2a3a, {
    eyeX: 0.028,
    eyeY: 0.01,
    eyeR: 0.017,
    ink: "#fff3d6",
    mouth: 0.012,
    mouthY: -0.03,
    cheeks: "#f08a7a",
    cheekX: 0.045,
  });
  const fore = smoothOutline(
    [
      [0.02, 0.0],
      [0.2, 0.12],
      [0.2, 0.34],
      [0.04, 0.42],
      [-0.1, 0.32],
      [-0.06, 0.1],
    ],
    6,
  );
  const hind = smoothOutline(
    [
      [0.0, 0.0],
      [0.06, 0.12],
      [-0.02, 0.26],
      [-0.16, 0.26],
      [-0.2, 0.12],
      [-0.1, 0.0],
    ],
    6,
  );
  const paintWing = (base, edge, spot) => (ctx, W, H) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 9;
    ctx.strokeRect(0, 0, W, H);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = "#fff6e0";
      ctx.beginPath();
      ctx.arc(W * (0.12 + i * 0.19), H * 0.08, 3, 0, TAU);
      ctx.fill();
    }
    flower(ctx, W * 0.5, H * 0.5, Math.min(W, H) * spot, "#fff3dc", "#e0ab4a");
    ctx.strokeStyle = "rgba(60,30,40,0.5)";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.4, H);
      ctx.lineTo(W * (0.05 + i * 0.3), 0);
      ctx.stroke();
    }
  };
  for (const s of [-1, 1]) {
    const f = flatCut(fore, 0.02, { bevel: 0.006 });
    f.setColor(0xf08a4a);
    toy.paintCut(f, 72, 84, paintWing("#f08a4a", "#5a2f3a", 0.3));
    toy.add("paint", place(f, { x: 0.04, y: Y + 0.03, z: s * 0.03, rx: s * (Math.PI / 2 - 0.42), ry: s * 0.1 }), null);
    const h = flatCut(hind, 0.02, { bevel: 0.006 });
    h.setColor(0xe9739a);
    toy.paintCut(h, 64, 52, paintWing("#e9739a", "#5a2f3a", 0.3));
    toy.add("paint", place(h, { x: -0.04, y: Y, z: s * 0.03, rx: s * (Math.PI / 2 - 0.3), ry: s * -0.12 }), null);
    toy.wire(
      [
        [0.2, Y + 0.06, s * 0.02],
        [0.26, Y + 0.18, s * 0.08],
      ],
      0.005,
      0x3a2a3a,
    );
    toy.add("paint", place(knob(0.016), { x: 0.26, y: Y + 0.18, z: s * 0.08 }), 0x3a2a3a);
  }
}

// ---------- the Dandelion Puff: a seed head of brass-wire spokes on a stem ----------
function dandelion(toy) {
  standFor(toy, "dandelion", 0.32);
  const Y = 0.66;
  toy.add(
    "paint",
    tube(
      [
        [0, 0.08, 0],
        [0.03, 0.3, 0],
        [-0.01, 0.5, 0],
        [0.0, Y - 0.08, 0],
      ],
      0.02,
      { segs: 8, steps: 5 },
    ),
    0x6f9a3e,
  );
  for (const s of [-1, 1]) {
    const l = flatCut(
      smoothOutline(
        [
          [0, 0],
          [0.05, 0.05],
          [0.04, 0.1],
          [0.08, 0.15],
          [0.05, 0.22],
          [0.0, 0.26],
          [-0.02, 0.12],
        ],
        3,
      ),
      0.016,
      { bevel: 0.005 },
    );
    toy.add("paint", place(l, { x: 0.0, y: 0.1, z: s * 0.02, rx: s * -0.6 }), 0x7fae5a);
  }
  // the seed head: a pale knob with a face, ringed by spokes, each tipped with a fluffy seed
  head(toy, [0.0, Y, 0], [0.1, 0.1, 0.1], 0xf6efe0, {
    eyeX: 0.04,
    eyeY: 0.01,
    eyeR: 0.02,
    mouth: 0.016,
    mouthY: -0.035,
    cheekX: 0.065,
  });
  let n = 0;
  for (let i = 0; i < 9; i++) {
    const lat = -1.2 + (i / 8) * 2.4;
    const m = Math.max(4, Math.round(10 * Math.cos(lat)));
    for (let j = 0; j < m; j++) {
      const lon = (j / m) * TAU + i * 0.3;
      const d = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
      if (d[0] > 0.55 && Math.abs(d[1]) < 0.6) continue; // keep the face clear
      const a = [d[0] * 0.09, Y + d[1] * 0.09, d[2] * 0.09],
        b = [d[0] * 0.27, Y + d[1] * 0.27, d[2] * 0.27];
      toy.add("brass", tube([a, b], 0.004, { segs: 4, steps: 1 }), 0xe8e0cc);
      toy.add(
        "paint",
        place(knob(0.028, 0.028, 0.028, 8, 6), { x: b[0], y: b[1], z: b[2] }),
        n++ % 3 ? 0xfffaf0 : 0xf2ead8,
      );
    }
  }
}

// ---------- the Snapdragon: a blossom with a dragon's snapping lips on a leafy stem ----------
function snapdragon(toy) {
  standFor(toy, "snapdragon", 0.36);
  const stem = turned(
    smoothProfile(
      [
        [0.09, 0],
        [0.07, 0.15],
        [0.055, 0.35],
        [0.05, 0.48],
      ],
      4,
    ),
    18,
  );
  toy.add("paint", place(stem, { y: 0.085 }), 0x5f8a3a);
  for (let i = 0; i < 4; i++) {
    const l = flatCut(
      smoothOutline(
        [
          [0, 0],
          [0.06, 0.035],
          [0.15, 0.0],
          [0.06, -0.03],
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
    toy.add("paint", place(l, { y: 0.16 + i * 0.09, ry: i * 1.9 + 0.4, rz: 0.45 }), null);
  }
  // the bloom: an upper lip with the eyes, a lower lip, and a blush throat between
  const hy = 0.66;
  const up = place(knob(0.15, 0.1, 0.14, 26, 16), { x: 0.02, y: hy + 0.04, rz: -0.25 });
  up.setColor(0xe9739a);
  toy.add(
    "paint",
    toy.paintFacing(up, [1, 0, 0], [-0.15, hy - 0.06, 0.15, hy + 0.16], 220, (ctx, W, H, toPx) => {
      paintFace(ctx, (a, b) => toPx(a, b + hy + 0.08), 220, {
        eyeX: 0.055,
        eyeY: 0.0,
        eyeR: 0.022,
        mouth: 0,
        cheeks: "#c84a6a",
        cheekX: 0.095,
        cheekY: -0.02,
      });
    }),
    null,
  );
  toy.add("paint", place(knob(0.13, 0.065, 0.12, 22, 12), { x: 0.06, y: hy - 0.07, rz: 0.3 }), 0xf2a6be);
  toy.add("paint", place(knob(0.07, 0.05, 0.09, 14, 10), { x: 0.12, y: hy - 0.02 }), 0xf2c040);
  for (const s of [-1, 1])
    toy.add("paint", cone([0.0, hy + 0.12, s * 0.06], [-0.6, 0.8, s * 0.4], 0.09, 0.03, 0.004, 10), 0xc84a6a);
  // a curling leaf tail behind
  toy.add(
    "paint",
    tube(
      [
        [-0.05, 0.3, 0],
        [-0.2, 0.28, 0],
        [-0.26, 0.4, 0],
        [-0.18, 0.46, 0],
      ],
      (u) => 0.03 - u * 0.02,
      { segs: 8, steps: 5 },
    ),
    0x7fae5a,
  );
}

// ---------- the Sunflower: a painted face in a ring of carved petals ----------
function sunflower(toy) {
  standFor(toy, "sunflower", 0.36);
  toy.add(
    "paint",
    tube(
      [
        [0, 0.08, 0],
        [0.02, 0.3, 0],
        [-0.01, 0.55, 0],
        [0.02, 0.7, 0],
      ],
      0.03,
      { segs: 10, steps: 5 },
    ),
    0x6f9a3e,
  );
  for (const s of [-1, 1]) {
    const l = flatCut(
      smoothOutline(
        [
          [0, 0],
          [0.09, 0.06],
          [0.18, 0.0],
          [0.09, -0.05],
        ],
        5,
      ),
      0.018,
      { bevel: 0.006 },
    );
    toy.add("paint", place(l, { y: 0.3 + (s > 0 ? 0 : 0.12), ry: s > 0 ? 0.6 : Math.PI + 0.6, rz: 0.4 }), 0x7fae5a);
  }
  const hy = 0.78;
  const petals = [];
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * TAU,
      r = i % 2 ? 0.13 : 0.24;
    petals.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const ring = flatCut(petals, 0.035, { bevel: 0.01 });
  ring.setColor(0xf6c234);
  toy.paintCut(ring, 96, 96, (ctx, W, H) => {
    ctx.strokeStyle = "#e09a1a";
    ctx.lineWidth = 2;
    for (let i = 0; i < 16; i++) {
      const a = ((i + 0.5) / 16) * TAU;
      ctx.beginPath();
      ctx.moveTo(W / 2 + Math.cos(a) * W * 0.25, H / 2 + Math.sin(a) * H * 0.25);
      ctx.lineTo(W / 2 + Math.cos(a) * W * 0.42, H / 2 + Math.sin(a) * H * 0.42);
      ctx.stroke();
    }
  });
  toy.add("paint", place(ring, { x: 0.04, y: hy, ry: Math.PI / 2, rx: 0, rz: 0.25 }), null);
  const disc = place(knob(0.06, 0.15, 0.15, 24, 18), { x: 0.07, y: hy, rz: 0.25 });
  disc.setColor(0x6a4426);
  toy.add(
    "paint",
    toy.paintFacing(disc, [1, 0, 0], [-0.15, hy - 0.15, 0.15, hy + 0.15], 200, (ctx, W, H, toPx) => {
      ctx.fillStyle = "#8a5a32";
      for (let i = 0; i < 60; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 60) * W * 0.46;
        ctx.beginPath();
        ctx.arc(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r, 2, 0, TAU);
        ctx.fill();
      }
      paintFace(ctx, (a, b) => toPx(a, b + hy), 200, {
        eyeX: 0.05,
        eyeY: 0.02,
        eyeR: 0.022,
        ink: "#1e140e",
        mouth: 0.03,
        mouthY: -0.045,
        cheeks: "#e9734a",
        cheekX: 0.085,
      });
    }),
    null,
  );
}

// ---------- deer: long-legged pull toys with painted spots; the Hart wears blossoming antlers ----------
const DEER_EAR = [
  [-0.05, 0],
  [0.05, 0],
  [0.06, 0.08],
  [0.0, 0.15],
  [-0.06, 0.08],
];
const DEER_IN = [
  [-0.025, 0.02],
  [0.025, 0.02],
  [0.0, 0.11],
];
const spots =
  (n, scale = 1) =>
  (ctx, W, H) => {
    ctx.fillStyle = "#fff4e2";
    for (let i = 0; i < n; i++) {
      const x = (((i * 0.37) % 1) * 0.5 + 0.0 + (i % 2) * 0.5) * W;
      const y = H * (0.22 + ((i * 0.61) % 1) * 0.6);
      if (Math.abs(x - W / 2) < W * 0.2) continue;
      ctx.beginPath();
      ctx.arc(x, y, 3.2 * scale, 0, TAU);
      ctx.fill();
    }
  };
export function deer(toy, model, o) {
  return quad(toy, model, {
    belly: "#f2dcc0",
    len: 0.56,
    bodyR: 0.14,
    legH: o.legH ?? 0.32,
    legR: 0.036,
    sock: 0x4a3426,
    sockH: 0.03,
    headR: [0.12, 0.115, 0.115],
    headLift: o.headLift ?? 0.2,
    neckR: 0.06,
    snout: { len: 0.1, r0: 0.07, r1: 0.045, tilt: 0.35, color: o.muzzle ?? null },
    nose: { r: 0.024, color: 0x2a1a16 },
    ears: { shape: DEER_EAR, inner: DEER_IN, at: [-0.03, 0.06, 0.09], tilt: 0.9, turn: 0.2, lean: 0.3 },
    face: {
      eyeX: 0.065,
      eyeY: 0.035,
      eyeR: 0.022,
      eyeH: 1.3,
      lashes: o.lashes,
      mouth: 0,
      cheeks: "#e9958a",
      cheekX: 0.09,
      cheekY: -0.0,
    },
    tail: { kind: "puff", r: 0.05, color: 0xfff4e2 },
    standR: 0.42,
    ...o,
  });
}
function doe(toy) {
  deer(toy, "doe", {
    color: 0xc8864e,
    lashes: true,
    bodyPaint: spots(10),
    extras(toy, P) {
      // a daisy chain round her neck
      for (let i = 0; i < 7; i++) {
        const a = -1.2 + (i / 6) * 2.4;
        toy.add(
          "paint",
          place(knob(0.022, 0.022, 0.012, 10, 6), {
            x: P.hx - 0.06 + Math.cos(a) * 0.05,
            y: P.by + P.R + 0.04 + Math.abs(Math.sin(a)) * 0.0,
            z: Math.sin(a) * 0.075,
          }),
          i % 2 ? 0xfffaf0 : 0xf2c040,
        );
      }
    },
  });
}
function fawn(toy) {
  deer(toy, "fawn", {
    color: 0xd0925a,
    len: 0.46,
    bodyR: 0.12,
    legH: 0.26,
    headR: [0.12, 0.115, 0.12],
    headLift: 0.15,
    bodyPaint: spots(16, 1.1),
    lashes: true,
  });
}
function hart(toy) {
  deer(toy, "hart", {
    color: 0x8a5e3a,
    belly: "#c8986a",
    len: 0.6,
    bodyR: 0.155,
    legH: 0.34,
    headLift: 0.22,
    extras(toy, P) {
      for (const s of [-1, 1]) {
        const tips = antler(toy, s, [P.hx - 0.02, P.hy + 0.09, s * 0.05], 0xe8d2a8, 1);
        for (const t of tips) {
          toy.add("paint", place(knob(0.03, 0.026, 0.03, 10, 8), { x: t[0], y: t[1], z: t[2] }), 0xff9ec4);
          toy.add("paint", place(knob(0.012), { x: t[0] + 0.02, y: t[1] + 0.01, z: t[2] }), 0xf2c040);
        }
      }
    },
  });
}

// ---------- the Acorn Lobber: a stump with a spoon catapult and an acorn cap ----------
function acornLobber(toy) {
  standFor(toy, "acornLobber", 0.4);
  const stump = turned(
    smoothProfile(
      [
        [0.25, 0],
        [0.21, 0.05],
        [0.2, 0.2],
        [0.21, 0.38],
        [0.22, 0.42],
      ],
      4,
    ),
    30,
  );
  stump.setColor(0x8a6446);
  toy.paintTurned(stump, 160, 64, (ctx, W, H) => {
    ctx.strokeStyle = "#5a3e2a";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      const x = (i / 16) * W;
      ctx.beginPath();
      ctx.moveTo(x, H * 0.1);
      ctx.bezierCurveTo(x + 5, H * 0.4, x - 5, H * 0.7, x + 2, H);
      ctx.stroke();
    }
  });
  toy.add("paint", place(stump, { y: 0.085 }), null);
  // the cut top shows its growth rings
  const top = place(knob(0.21, 0.025, 0.21, 28, 6), { y: 0.505 });
  top.setColor(0xe2c29a);
  toy.add(
    "paint",
    toy.paintFacing(top, [0, 1, 0], [-0.22, -0.22, 0.22, 0.22], 200, (ctx, W, H) => {
      ctx.strokeStyle = "#b08a5a";
      ctx.lineWidth = 1.6;
      for (let r = 6; r < W / 2; r += 6) {
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, r, 0, TAU);
        ctx.stroke();
      }
    }),
    null,
  );
  // the face, carved into the front of the stump
  head(toy, [0.2, 0.32, 0], [0.06, 0.13, 0.14], 0x9a7254, {
    eyeX: 0.06,
    eyeY: 0.03,
    eyeR: 0.026,
    mouth: 0.035,
    mouthY: -0.05,
    cheeks: "#d98a6a",
    cheekX: 0.1,
  });
  // an acorn-cap hat
  const cap = turned(
    smoothProfile(
      [
        [0.001, 0.07],
        [0.08, 0.06],
        [0.13, 0.02],
        [0.14, 0.0],
      ],
      4,
    ),
    24,
  );
  cap.setColor(0x7a5234);
  toy.paintTurned(cap, 96, 24, (ctx, W, H) => {
    ctx.strokeStyle = "#5a3a22";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 3; j++) {
        ctx.beginPath();
        ctx.arc((i + (j % 2) * 0.5) * (W / 12), H * (0.3 + j * 0.25), 3, 0, Math.PI);
        ctx.stroke();
      }
  });
  toy.add("paint", place(cap, { x: -0.02, y: 0.52 }), null);
  toy.add(
    "paint",
    place(
      turned(
        [
          [0.012, 0],
          [0.01, 0.05],
        ],
        8,
      ),
      { x: -0.02, y: 0.59 },
    ),
    0x5a3a22,
  );
  // the catapult: a carved spoon on a pivot, an acorn in its bowl
  toy.add(
    "bare",
    place(
      turned(
        [
          [0.025, 0],
          [0.025, 0.08],
        ],
        10,
      ),
      { x: -0.08, y: 0.48, z: 0.2, rx: Math.PI / 2 },
    ),
    0x6a4a30,
  );
  toy.add(
    "bare",
    tube(
      [
        [-0.08, 0.5, 0.25],
        [-0.16, 0.62, 0.26],
        [-0.22, 0.74, 0.27],
      ],
      0.018,
      { segs: 8, steps: 3 },
    ),
    0xc9a274,
  );
  toy.add("bare", place(knob(0.06, 0.025, 0.06, 14, 8), { x: -0.23, y: 0.76, z: 0.27, rz: 0.6 }), 0xc9a274);
  const acorn = (x, y, z) => {
    toy.add("paint", place(knob(0.04, 0.05, 0.04, 12, 10), { x, y, z }), 0xc8863e);
    toy.add("paint", place(knob(0.045, 0.025, 0.045, 12, 6), { x, y: y + 0.035, z }), 0x6a4426);
  };
  acorn(-0.23, 0.8, 0.27);
  acorn(0.24, 0.12, -0.2);
  acorn(0.3, 0.12, 0.12);
}

// ---------- the Ladybird: a lacquered dome with painted spots ----------
function ladybird(toy) {
  standFor(toy, "ladybird", 0.36);
  const by = 0.24;
  const shell = place(knob(0.27, 0.22, 0.24, 32, 20), { x: -0.04, y: by });
  shell.setColor(0xd8303a);
  const painted = toy.paintFacing(
    shell,
    [0, 1, 0],
    [-0.32, -0.26, 0.24, 0.26],
    200,
    (ctx, W, H, toPx) => {
      ctx.strokeStyle = "#1e1416";
      ctx.lineWidth = 4;
      let [x, y] = toPx(-0.3, 0);
      ctx.beginPath();
      ctx.moveTo(x, y);
      [x, y] = toPx(0.24, 0);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = "#1e1416";
      for (const [a, b, r] of [
        [0.08, 0.12, 0.05],
        [0.08, -0.12, 0.05],
        [-0.1, 0.15, 0.045],
        [-0.1, -0.15, 0.045],
        [-0.22, 0.07, 0.035],
        [-0.22, -0.07, 0.035],
      ]) {
        [x, y] = toPx(a, b);
        ctx.beginPath();
        ctx.arc(x, y, r * 200, 0, TAU);
        ctx.fill();
      }
    },
    0.2,
  );
  toy.add("paint", painted, null);
  toy.add("paint", place(knob(0.25, 0.04, 0.22, 24, 6), { x: -0.04, y: by - 0.12 }), 0x2a1e20);
  head(toy, [0.22, by - 0.02, 0], [0.11, 0.1, 0.12], 0x2a1e20, {
    eyeX: 0.05,
    eyeY: 0.015,
    eyeR: 0.024,
    ink: "#2a1e20",
    mouth: 0.02,
    mouthY: -0.045,
    cheeks: "#f08a7a",
    cheekX: 0.08,
    under(ctx, P, k) {
      ctx.fillStyle = "#fff6e6";
      for (const s of [-1, 1]) {
        const [x, y] = P(s * 0.05, 0.015);
        ctx.beginPath();
        ctx.arc(x, y, 0.036 * k, 0, TAU);
        ctx.fill();
      }
    },
  });
  for (const s of [-1, 1]) {
    toy.wire(
      [
        [0.27, by + 0.06, s * 0.03],
        [0.32, by + 0.16, s * 0.07],
        [0.3, by + 0.22, s * 0.1],
      ],
      0.006,
      0x2a1e20,
    );
    toy.add("paint", place(knob(0.02), { x: 0.3, y: by + 0.22, z: s * 0.1 }), 0x2a1e20);
    for (const x of [-0.14, 0.0, 0.12])
      toy.add(
        "paint",
        tube(
          [
            [x, by - 0.1, s * 0.17],
            [x + 0.02, by - 0.12, s * 0.27],
            [x + 0.03, 0.09, s * 0.3],
          ],
          0.012,
          { segs: 6, steps: 3 },
        ),
        0x2a1e20,
      );
  }
}

// ---------- the Meadow Snail: a wheel of a shell painted with a spiral ----------
function snail(toy) {
  standFor(toy, "snail", 0.38);
  const body = turned(
    smoothProfile(
      [
        [0.03, 0],
        [0.08, 0.06],
        [0.1, 0.2],
        [0.1, 0.4],
        [0.09, 0.5],
      ],
      4,
    ),
    24,
  );
  body.setColor(0xd9d0a0);
  place(body, { x: -0.28, y: 0.15, rz: -Math.PI / 2, sz: 1.1 });
  toy.add("paint", body, null);
  const neck = tube(
    [
      [0.16, 0.16, 0],
      [0.24, 0.24, 0],
      [0.26, 0.36, 0],
    ],
    0.085,
    { segs: 14, steps: 4 },
  );
  toy.add("paint", neck, 0xd9d0a0);
  const hc = [0.27, 0.42, 0];
  head(toy, hc, [0.1, 0.1, 0.1], 0xe2d9aa, {
    eyeX: 0.04,
    eyeY: 0.015,
    eyeR: 0.02,
    mouth: 0.018,
    mouthY: -0.035,
    cheekX: 0.065,
  });
  for (const s of [-1, 1]) {
    toy.add(
      "paint",
      tube(
        [
          [hc[0], hc[1] + 0.07, s * 0.03],
          [hc[0] + 0.03, hc[1] + 0.16, s * 0.06],
        ],
        0.012,
        { segs: 6, steps: 2 },
      ),
      0xc9c08e,
    );
    toy.add("paint", place(knob(0.022), { x: hc[0] + 0.03, y: hc[1] + 0.17, z: s * 0.06 }), 0xc9c08e);
  }
  const shell = flatCut(
    smoothOutline(
      Array.from({ length: 16 }, (_, i) => [Math.cos((i / 16) * TAU) * 0.24, Math.sin((i / 16) * TAU) * 0.24]),
      2,
    ),
    0.2,
    { bevel: 0.06, steps: 3 },
  );
  shell.setColor(0xe9a04a);
  toy.paintCut(shell, 96, 96, (ctx, W, H) => {
    ctx.fillStyle = "#e9a04a";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#a8502a";
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const a = i * 0.16,
        r = 2 + i * 0.36;
      const x = W / 2 + Math.cos(a) * r,
        y = H / 2 + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
    dotBand(ctx, W, H * 0.06, 8, 2, "#fff3dc");
  });
  toy.add("paint", place(shell, { x: -0.08, y: 0.42 }), null);
}

// ---------- the Mole Gardener: straw hat, big pink hands, a trowel ----------
function mole(toy, o = {}) {
  standFor(toy, o.model ?? "mole", 0.38);
  const hy = sitter(toy, {
    color: o.color ?? 0x4a3a40,
    bodyH: 0.48,
    bodyR: 0.3,
    headR: [0.19, 0.16, 0.2],
    paw: 0xf0a8a8,
    bodyPaint: o.bodyPaint,
    face: {
      eyeX: 0.08,
      eyeY: 0.04,
      eyeR: 0.022,
      lids: true,
      ink: "#f6ece0",
      mouth: 0,
      cheeks: "#e98e8e",
      cheekX: 0.12,
      cheekY: 0.0,
    },
    tail(toy) {
      toy.add("paint", place(knob(0.04), { x: -0.31, y: 0.14 }), 0xf0a8a8);
    },
  });
  toy.add("paint", cone([0.18, hy - 0.04, 0], [1, -0.1, 0], 0.1, 0.06, 0.03, 16), o.color ?? 0x4a3a40);
  toy.add("paint", place(knob(0.04, 0.032, 0.045, 12, 8), { x: 0.29, y: hy - 0.05 }), 0xf08aa0);
  // big digging hands, palms forward
  for (const s of [-1, 1])
    toy.add(
      "paint",
      place(knob(0.08, 0.1, 0.035, 14, 10), { x: 0.22, y: 0.32, z: s * 0.2, ry: s * 0.6, rz: -0.2 }),
      0xf0a8a8,
    );
  o.extras?.(toy, hy);
}
function moleGardener(toy) {
  mole(toy, {
    bodyPaint(ctx, W, H, Y) {
      // green dungarees with a flower on the bib
      ctx.fillStyle = "#5f8a5a";
      ctx.fillRect(0, Y(0.3), W, H - Y(0.3));
      ctx.fillRect(W * 0.4, Y(0.42), W * 0.2, Y(0.3) - Y(0.42));
      flower(ctx, W / 2, Y(0.35), 6, "#f6e2a0");
    },
    extras(toy, hy) {
      const brim = turned(
        smoothProfile(
          [
            [0.001, 0.02],
            [0.2, 0.012],
            [0.26, 0.0],
            [0.27, -0.01],
          ],
          3,
        ),
        30,
      );
      tint(brim, () => 0xe8c878);
      toy.add("paint", place(brim, { x: 0.02, y: hy + 0.13, rz: -0.15 }), null);
      const crown = turned(
        smoothProfile(
          [
            [0.13, 0],
            [0.12, 0.08],
            [0.09, 0.12],
            [0.001, 0.13],
          ],
          3,
        ),
        24,
      );
      tint(crown, (x, y) => (y < 0.04 ? 0xc8403a : 0xe8c878));
      toy.add("paint", place(crown, { x: 0.02, y: hy + 0.14, rz: -0.15 }), null);
      // a trowel: a wooden handle and a tin blade
      toy.add(
        "bare",
        place(
          turned(
            [
              [0.02, 0],
              [0.022, 0.12],
            ],
            10,
          ),
          { x: 0.27, y: 0.26, z: -0.2 },
        ),
        0xb68a5a,
      );
      toy.add(
        "brass",
        place(
          flatCut(
            smoothOutline(
              [
                [-0.04, 0],
                [0.04, 0],
                [0.03, 0.08],
                [0.0, 0.12],
                [-0.03, 0.08],
              ],
              3,
            ),
            0.012,
            { bevel: 0.004 },
          ),
          { x: 0.27, y: 0.12, z: -0.2, rz: Math.PI, ry: 0.4 },
        ),
        0xb8c0c6,
      );
    },
  });
}

// ---------- the Wild Boar: a bristly pull toy with tusks and a flower behind its ear ----------
function wildBoar(toy) {
  quad(toy, "wildBoar", {
    color: 0x7a5236,
    belly: "#a8805a",
    len: 0.62,
    bodyR: 0.19,
    chest: 1.08,
    legH: 0.17,
    legR: 0.05,
    sock: 0x3a2a22,
    sockH: 0.05,
    headR: [0.16, 0.15, 0.15],
    headLift: 0.0,
    headFwd: 0.02,
    snout: { len: 0.15, r0: 0.085, r1: 0.07, tilt: 0.3, color: 0x9a6a4a },
    nose: { r: 0.055, color: 0xc88a7a },
    ears: {
      shape: [
        [-0.05, 0],
        [0.05, 0],
        [0.02, 0.12],
        [-0.01, 0.13],
      ],
      inner: null,
      at: [-0.03, 0.1, 0.09],
      tilt: 0.5,
      lean: 0.3,
    },
    face: { eyeX: 0.075, eyeY: 0.05, eyeR: 0.02, mouth: 0, cheeks: "#d98a7a", cheekX: 0.1, cheekY: 0.0 },
    tail: { kind: "curl", color: 0x5a3a26 },
    bodyPaint(ctx, W, H) {
      // a dark bristly ridge along the spine
      ctx.strokeStyle = "#3a2a22";
      ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const y = (i / 26) * H;
        for (const x0 of [0, W]) {
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x0 + (x0 ? -1 : 1) * 12, y + 4);
          ctx.stroke();
        }
      }
    },
    extras(toy, P) {
      for (const s of [-1, 1])
        toy.add(
          "paint",
          cone([P.noseAt[0] - 0.05, P.noseAt[1] - 0.03, s * 0.06], [0.3, 1, s * 0.2], 0.08, 0.018, 0.004, 8),
          0xf6ecd8,
        );
      toy.add(
        "paint",
        place(
          flatCut(
            smoothOutline(
              Array.from({ length: 10 }, (_, i) => [
                Math.cos((i / 10) * TAU) * (i % 2 ? 0.03 : 0.055),
                Math.sin((i / 10) * TAU) * (i % 2 ? 0.03 : 0.055),
              ]),
              1,
            ),
            0.012,
            { bevel: 0.004 },
          ),
          { x: P.hx - 0.06, y: P.hy + 0.12, z: 0.12, ry: Math.PI / 2 },
        ),
        0xfffaf0,
      );
      toy.add("paint", place(knob(0.02, 0.02, 0.01, 8, 6), { x: P.hx - 0.06, y: P.hy + 0.12, z: 0.132 }), 0xf2c040);
      for (let i = 0; i < 6; i++)
        toy.add(
          "paint",
          cone([P.bx + 0.2 - i * 0.08, P.by + P.R * 0.95, 0], [-0.4, 1, 0], 0.07, 0.025, 0.004, 6),
          0x3a2a22,
        );
    },
  });
}

// ---------- the Hive Balloon: a straw skep lifted by a patched balloon, on a rod ----------
function hiveBalloon(toy) {
  standFor(toy, "hiveBalloon", 0.34);
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.014, 0],
          [0.011, 0.24],
        ],
        10,
      ),
      { y: 0.08 },
    ),
    0xd9a441,
  );
  // the skep: a domed basket with coiled straw bands
  const skep = turned(
    smoothProfile(
      [
        [0.14, 0],
        [0.16, 0.05],
        [0.15, 0.14],
        [0.11, 0.22],
        [0.05, 0.26],
        [0.001, 0.27],
      ],
      5,
    ),
    28,
  );
  tint(skep, (x, y) => (Math.floor(y * 40) % 2 ? 0xe2b860 : 0xc99a44));
  toy.add("paint", place(skep, { y: 0.32 }), null);
  toy.add("paint", place(knob(0.04, 0.035, 0.03, 12, 8), { x: 0.14, y: 0.37 }), 0x3a2a22);
  // a little bee peeking out of the door
  head(toy, [0.17, 0.4, 0], [0.04, 0.04, 0.04], 0xf2c23a, {
    eyeX: 0.016,
    eyeY: 0.004,
    eyeR: 0.009,
    mouth: 0,
    cheeks: null,
  });
  // the balloon with patched panels and ropes down to the skep
  const by = 0.98;
  const bal = turned(
    smoothProfile(
      [
        [0.04, 0],
        [0.12, 0.04],
        [0.22, 0.14],
        [0.26, 0.28],
        [0.24, 0.4],
        [0.14, 0.5],
        [0.001, 0.53],
      ],
      6,
    ),
    32,
  );
  bal.setColor(0xe2847a);
  toy.paintTurned(bal, 192, 80, (ctx, W, H) => {
    const cols = ["#e2847a", "#f2d27a", "#8fb8d8", "#f4e4c6"];
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.fillRect((i / 8) * W, 0, W / 8 + 1, H);
    }
    ctx.fillStyle = "#b8343c";
    ctx.fillRect(0, H * 0.62, W, H * 0.06);
    ctx.strokeStyle = "rgba(90,60,40,0.6)";
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(W * 0.3, H * 0.3, W * 0.12, H * 0.18);
    ctx.setLineDash([]);
  });
  toy.add("paint", place(bal, { y: by - 0.35 }), null);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    toy.wire(
      [
        [Math.cos(a) * 0.13, 0.55, Math.sin(a) * 0.13],
        [Math.cos(a) * 0.07, by - 0.34, Math.sin(a) * 0.07],
      ],
      0.004,
      0xc9a274,
    );
  }
}

// ---------- the Thistle Knight: a thistle-headed knight with a needle sword and a leaf shield ----------
function thistleKnight(toy) {
  standFor(toy, "thistleKnight", 0.38);
  const hy = sitter(toy, {
    color: 0x5f8a4a,
    bodyH: 0.44,
    bodyR: 0.26,
    headR: [0.15, 0.14, 0.16],
    headColor: 0x7fae5a,
    headY: 0.72,
    paw: 0x4f7a3a,
    bodyPaint(ctx, W, H, Y) {
      // a leaf-scale tabard with a brass belt
      ctx.strokeStyle = "#4a6e36";
      ctx.lineWidth = 2;
      for (let r = 0; r < 4; r++)
        for (let c = 0; c < 10; c++) {
          ctx.beginPath();
          ctx.arc((c + (r % 2) * 0.5) * (W / 10), Y(0.45 - r * 0.07), 7, 0.1 * Math.PI, 0.9 * Math.PI);
          ctx.stroke();
        }
      ctx.fillStyle = "#d9a441";
      ctx.fillRect(0, Y(0.25), W, Y(0.22) - Y(0.25));
    },
    face: {
      eyeX: 0.06,
      eyeY: 0.0,
      eyeR: 0.022,
      mouth: 0.02,
      mouthY: -0.05,
      cheeks: "#e98e8e",
      cheekX: 0.09,
      cheekY: -0.03,
    },
  });
  // the thistle crown: violet spikes over the green bulb
  for (let i = 0; i < 26; i++) {
    const a = i * 2.4,
      t = Math.sqrt((i + 0.5) / 26);
    const d = [Math.cos(a) * t * 0.6, 1, Math.sin(a) * t * 0.6];
    toy.add(
      "paint",
      cone([Math.cos(a) * t * 0.1, hy + 0.1, Math.sin(a) * t * 0.1], d, 0.13, 0.02, 0.003, 6),
      i % 3 ? 0x9a4ab8 : 0xb86ad0,
    );
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    toy.add(
      "paint",
      cone([Math.cos(a) * 0.12, hy + 0.06, Math.sin(a) * 0.12], [Math.cos(a), 0.3, Math.sin(a)], 0.07, 0.016, 0.002, 6),
      0x5f8a3a,
    );
  }
  // a needle sword raised and a leaf shield
  toy.add("brass", cone([0.25, 0.28, -0.2], [0.3, 1, 0], 0.42, 0.016, 0.003, 8), 0xc9d0d6);
  toy.add("brass", place(torus(0.5, 0.25, 6, 14), { x: 0.25, y: 0.3, z: -0.2, s: 0.06, rx: Math.PI / 2 }), 0xd9a441);
  const leaf = flatCut(
    smoothOutline(
      [
        [0, -0.16],
        [0.09, -0.06],
        [0.1, 0.06],
        [0.0, 0.16],
        [-0.1, 0.06],
        [-0.09, -0.06],
      ],
      4,
    ),
    0.03,
    { bevel: 0.008 },
  );
  leaf.setColor(0x6f9a3e);
  toy.paintCut(leaf, 48, 72, (ctx, W, H) => {
    ctx.strokeStyle = "#4a6e36";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    for (let i = 1; i < 5; i++) {
      ctx.moveTo(W / 2, H * (i / 5));
      ctx.lineTo(W * 0.1, H * (i / 5) - 8);
      ctx.moveTo(W / 2, H * (i / 5));
      ctx.lineTo(W * 0.9, H * (i / 5) - 8);
    }
    ctx.stroke();
    flower(ctx, W / 2, H / 2, 8, "#b86ad0", "#f2c040");
  });
  toy.add("paint", place(leaf, { x: 0.22, y: 0.34, z: 0.22, ry: Math.PI / 2 - 0.5 }), null);
}

export const MEADOW_FOLK = {
  hedgehog: (t) => hedgehog(t, false),
  hedgehogElder: (t) => hedgehog(t, true),
  bumbleBee,
  hiveMother,
  queenBee,
  butterfly,
  dandelion,
  snapdragon,
  sunflower,
  doe,
  fawn,
  hart,
  acornLobber,
  ladybird,
  snail,
  mole: moleGardener,
  wildBoar,
  hiveBalloon,
  thistleKnight,
};
export { mole as moleBase };
