// The folk on the cards: carved and painted wooden toys on round stands, built from the whittler's bench
// (src/art/toy-kit.js). Each figure stands on y = 0, is about 1.1 units tall and faces +x. figureModel(model)
// returns the merged parts by finish plus the paint sheet; figureNode(model) dresses them in materials.
import { Node, MeshNode, Texture2D } from "../engine/scene.js";
import { torus } from "../engine/geometry.js";
import { tube } from "../engine/sculpt.js";
import { worldMaterial, emissiveMaterial } from "../art/materials.js";
import {
  Toy,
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
} from "../art/toy-kit.js";
import { legacyFigure } from "./figures-legacy.js";
import { CARDS } from "../content/cards.js";

const INK = "#2a1a16";
const CREAM = 0xf4e4c6;
const PINK = "#e98e8e";

// every land paints the ring round its folks' stands in its own colour; the stand's wood differs too
const STAND = {
  neutral: { wood: 0x7c5232, ring: 0xd9a441 },
  blossomMeadow: { wood: 0xb68a5a, ring: 0x7fae5a },
  snowRidge: { wood: 0xc9b9a6, ring: 0x6f9ccf },
};
const landOf = new Map();
for (const c of Object.values(CARDS)) if (!landOf.has(c.model)) landOf.set(c.model, c.land);

function standFor(toy, model, radius = 0.4) {
  const look = STAND[landOf.get(model)] || STAND.neutral;
  toy.stand(radius, look.wood);
  // a painted ring round the stand's rim
  const ring = turned(
    smoothProfile(
      [
        [radius * 1.07, 0.036],
        [radius * 1.08, 0.05],
        [radius * 1.07, 0.064],
      ],
      2,
    ),
    48,
  );
  toy.add("paint", ring, look.ring);
}

/** paint a face on a knob head already placed at centre c (figure space), facing +x */
function face(toy, g, c, r, o = {}, extra = null) {
  const k = Math.min(140 / (2 * r[2]), 140 / (2 * r[1]));
  return toy.paintFacing(g, [1, 0, 0], [-r[2] + c[2] * -1, c[1] - r[1], r[2] + c[2] * -1, c[1] + r[1]], k, (ctx, W, H, toPx) => {
    const P = (a, b) => toPx(a - c[2], b + c[1]);
    if (o.under) o.under(ctx, P, k);
    paintFace(ctx, P, k, o);
    if (extra) extra(ctx, P, k);
  });
}

const head = (toy, c, r, color, faceOpts, extra) => {
  const g = place(knob(r[0], r[1], r[2], 32, 22), { x: c[0], y: c[1], z: c[2] });
  g.setColor(color);
  const painted = face(toy, g, c, r, faceOpts, extra);
  return toy.add("paint", painted, null);
};

function earCut(toy, shape, inner, color, innerColor, o) {
  const g = flatCut(smoothOutline(shape, 5), o.depth ?? 0.045, { bevel: 0.012 });
  g.setColor(color);
  if (inner)
    toy.paintCut(g, 40, 48, (ctx, W, H, box) => {
      const [x0, y0, x1, y1] = box;
      const P = ([x, y]) => [((x - x0) / (x1 - x0)) * W, (1 - (y - y0) / (y1 - y0)) * H];
      ctx.fillStyle = innerColor;
      ctx.beginPath();
      inner.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p))));
      ctx.closePath();
      ctx.fill();
    });
  place(g, o);
  return toy.add("paint", g, null);
}

// ---------- the sitting folk: a turned bell of a body, a knob head, flat-cut ears ----------
/**
 * o: { color, belly, bodyH, bodyR, headR:[rx,ry,rz], headY, ears: {shape, inner, at:[x,y,z], tilt}, face,
 *      bodyPaint(ctx, W, H, Y), tail(toy), extras(toy) }
 */
function sitter(toy, o) {
  const y0 = 0.085,
    H = o.bodyH ?? 0.55,
    R = o.bodyR ?? 0.31;
  const prof = smoothProfile(
    [
      [R * 0.86, y0],
      [R * 1.0, y0 + H * 0.09],
      [R * 1.03, y0 + H * 0.22],
      [R * 0.97, y0 + H * 0.42],
      [R * 0.84, y0 + H * 0.6],
      [R * 0.64, y0 + H * 0.8],
      [R * 0.47, y0 + H * 0.94],
      [R * 0.4, y0 + H],
    ],
    6,
  );
  const body = turned(prof, 40);
  body.setColor(o.color);
  if (o.bodyPaint) {
    const Y = (y) => (1 - (y - y0) / H) * 96;
    toy.paintTurned(body, 192, 96, (ctx, W, Hh) => o.bodyPaint(ctx, W, Hh, Y));
  }
  place(body, { x: -0.03, sz: o.depth ?? 0.86 });
  toy.add("paint", body, null);
  const hy = o.headY ?? y0 + H + 0.16;
  head(toy, [0.04, hy, 0], o.headR ?? [0.22, 0.195, 0.24], o.headColor ?? o.color, o.face, o.faceExtra);
  if (o.ears) for (const s of [-1, 1]) earCut(toy, o.ears.shape, o.ears.inner, o.color, o.ears.innerColor ?? PINK, { x: o.ears.at[0], y: hy + o.ears.at[1], z: s * o.ears.at[2], ry: Math.PI / 2, rx: s * -(o.ears.tilt ?? 0.28) });
  // front paws
  for (const s of [-1, 1]) toy.add("paint", place(knob(0.075, 0.045, 0.055, 16, 10), { x: 0.24, y: 0.125, z: s * 0.1 }), o.paw ?? CREAM);
  if (o.tail) o.tail(toy);
  if (o.extras) o.extras(toy, hy);
  return hy;
}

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
      const collar = place(torus(0.5, 0.11, 10, 40), { y: 0.615, x: -0.02, sx: 0.31, sy: 0.27, sz: 0.27, rx: Math.PI / 2 });
      toy.add("paint", collar, 0xb8343c);
      toy.add("brass", place(knob(0.032), { x: 0.15, y: 0.58 }), 0xe0ab4a);
      for (const s of [-1, 1]) {
        toy.wire([
          [0.24, hy - 0.04, s * 0.06],
          [0.29, hy - 0.025, s * 0.16],
          [0.3, hy - 0.01, s * 0.24],
        ], 0.005);
        toy.wire([
          [0.24, hy - 0.055, s * 0.06],
          [0.29, hy - 0.065, s * 0.16],
          [0.29, hy - 0.075, s * 0.23],
        ], 0.005);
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
    face: { eyeX: 0.07, eyeY: 0.035, eyeR: 0.028, nose: null, mouth: 0, cheeks: "#ee9a8a", cheekX: 0.12, cheekY: -0.02 },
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
      const sn = place(turned(smoothProfile([[0.09, 0], [0.075, 0.05], [0.045, 0.1], [0.012, 0.13]], 4), 20), { x: 0.19, y: hy - 0.03, rz: -Math.PI / 2 });
      toy.add("paint", sn, FUR);
      toy.add("paint", place(knob(0.026), { x: 0.32, y: hy - 0.03 }), 0xd9707a);
      for (const s of [-1, 1])
        for (const d of [-1, 1])
          toy.wire([
            [0.27, hy - 0.03, s * 0.03],
            [0.31, hy - 0.03 + d * 0.02, s * 0.12],
            [0.32, hy - 0.03 + d * 0.035, s * 0.19],
          ], 0.004);
    },
  });
}

// ---------- the Lamplighter Owl ----------
function owl(toy) {
  const BROWN = 0x8f6440;
  standFor(toy, "owl", 0.38);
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
    ctx.fillStyle = "#ecd8b4";
    let [x, y] = P(0, y0 + 0.26);
    ctx.beginPath();
    ctx.ellipse(x, y, 0.19 * k, 0.21 * k, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = "#a07850";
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
    ctx.fillStyle = "#f1e2c6";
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
    ctx.strokeStyle = "#5a3a22";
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
  toy.add("paint", place(turned(smoothProfile([[0.04, 0], [0.03, 0.04], [0.004, 0.08]], 3), 16), { x: 0.29, y: fc[1] - 0.04, rz: -Math.PI / 2 - 0.5 }), 0xe8a23a);
  // ear tufts
  for (const s of [-1, 1])
    earCut(toy, [[-0.05, 0], [0.05, 0], [0.02, 0.12]], null, BROWN, null, { x: 0.04, y: y0 + 0.75, z: s * 0.14, ry: Math.PI / 2, rx: s * -0.35, depth: 0.04 });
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
    g.setColor(0x7a5234);
    toy.paintCut(g, 48, 96, (ctx, W, H) => {
      ctx.strokeStyle = "#e9d2a8";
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
  for (const s of [-1, 1]) toy.add("paint", place(knob(0.06, 0.03, 0.045, 14, 8), { x: 0.2, y: y0 + 0.02, z: s * 0.1 }), 0xe8a23a);
  // the lamplighter's little brass lantern, hung from one wing
  toy.wire([
    [0.16, y0 + 0.36, -0.28],
    [0.3, y0 + 0.34, -0.3],
    [0.33, y0 + 0.28, -0.3],
  ], 0.006);
  toy.add("brass", place(turned(smoothProfile([[0.045, 0], [0.055, 0.02], [0.05, 0.09], [0.03, 0.12], [0.012, 0.14]], 3), 14), { x: 0.33, y: y0 + 0.1, z: -0.3 }), 0xd9a441);
  toy.add("glow", place(knob(0.036, 0.04, 0.036, 12, 8), { x: 0.33, y: y0 + 0.16, z: -0.3 }), 0xffc260);
}

// ---------- the Lantern Moth ----------
function moth(toy) {
  standFor(toy, "moth", 0.34);
  const Y = 0.62;
  toy.add("brass", place(turned([[0.014, 0], [0.011, Y - 0.12]], 10), { y: 0.08 }), 0xd9a441);
  const abd = turned(smoothProfile([[0.02, 0], [0.085, 0.05], [0.11, 0.14], [0.112, 0.22], [0.098, 0.3], [0.07, 0.34]], 5), 32);
  abd.setColor(0xf2e6cf);
  toy.paintTurned(abd, 128, 48, (ctx, W, H) => {
    ctx.fillStyle = "#9a6e4c";
    for (let i = 0; i < 4; i++) ctx.fillRect(0, H * (0.18 + i * 0.2), W, H * 0.08);
  });
  toy.add("paint", place(abd, { x: -0.38, y: Y, rz: -Math.PI / 2 }), null);
  toy.add("paint", place(knob(0.13, 0.12, 0.12, 24, 16), { x: 0.04, y: Y }), 0xf7efe2);
  head(toy, [0.18, Y + 0.02, 0], [0.095, 0.095, 0.1], 0xf7efe2, { eyeX: 0.045, eyeY: 0.01, eyeR: 0.03, eyeH: 1.15, mouth: 0.02, mouthY: -0.045, cheeks: "#f0a08a", cheekX: 0.07, cheekY: -0.03 });
  const glowTip = place(knob(0.05, 0.05, 0.05, 14, 10), { x: -0.4, y: Y });
  toy.add("glow", glowTip, 0xffc260);
  const fore = smoothOutline([[0.06, 0.0], [0.2, 0.1], [0.16, 0.36], [0.0, 0.44], [-0.12, 0.36], [-0.07, 0.1]], 6);
  const hind = smoothOutline([[0.02, 0.0], [0.06, 0.12], [-0.04, 0.28], [-0.2, 0.28], [-0.22, 0.12], [-0.1, 0.0]], 6);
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
    toy.add("paint", place(h, { x: -0.03, y: Y + 0.01, z: s * 0.05, rx: s * (Math.PI / 2 - 0.45), ry: s * -0.14 }), null);
    toy.wire([
      [0.24, Y + 0.07, s * 0.035],
      [0.3, Y + 0.2, s * 0.1],
      [0.27, Y + 0.3, s * 0.17],
    ], 0.006);
    toy.add("brass", place(knob(0.022), { x: 0.27, y: Y + 0.3, z: s * 0.17 }), 0xd9a441);
  }
}

// ---------- the Hedgehog ----------
function hedgehog(toy, elder = false) {
  standFor(toy, elder ? "hedgehogElder" : "hedgehog", 0.4);
  const BODY = 0xc9a27a,
    QUILL = 0x6a4a32;
  const body = place(knob(0.3, 0.2, 0.22, 32, 20), { x: -0.02, y: 0.27 });
  tint(body, (x, y) => (y > 0.25 && x < 0.16 ? 0x8a6444 : BODY));
  toy.add("paint", body, null);
  // the face cone with a painted face and a black nose knob
  const snout = turned(smoothProfile([[0.17, 0], [0.15, 0.06], [0.1, 0.14], [0.05, 0.2], [0.02, 0.22]], 4), 28);
  snout.setColor(0xe9d2b0);
  place(snout, { x: 0.18, y: 0.25, rz: -Math.PI / 2 });
  toy.add("paint", toy.paintFacing(snout, [1, 0, 0], [-0.17, 0.08, 0.17, 0.42], 200, (ctx, W, H, toPx) => paintFace(ctx, (a, b) => toPx(a, b + 0.3), 200, { eyeX: 0.065, eyeY: -0.0, eyeR: 0.022, mouth: 0, cheeks: "#ee9a8a", cheekX: 0.1, cheekY: -0.04 })), null);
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
      const nrm = [ex / R[0], Math.cos(ang) * ring / R[1], Math.sin(ang) * ring / R[2]];
      const q = turned(smoothProfile([[0.034, 0], [0.028, 0.05], [0.01, 0.11], [0.002, 0.125]], 3), 8);
      tint(q, (qx, qy) => (qy > 0.075 ? (elder ? 0xf4f2ee : 0xf0e2c4) : QUILL));
      const l = Math.hypot(...nrm);
      aim(q, [x - 0.01, y - 0.015 * Math.cos(ang), z * 0.92], [nrm[0] / l - 1.1, nrm[1] / l, nrm[2] / l]);
      toy.add("paint", q, null);
    }
  }
  for (const s of [-1, 1]) toy.add("paint", place(knob(0.06, 0.04, 0.05, 12, 8), { x: 0.16, y: 0.1, z: s * 0.12 }), 0xe9d2b0);
  if (elder) {
    // a little pair of brass spectacles and a walking stick
    for (const s of [-1, 1]) toy.add("brass", place(torus(0.5, 0.1, 6, 20), { x: 0.335, y: 0.3, z: s * 0.065, s: 0.06, ry: Math.PI / 2 }), 0xd9a441);
    toy.wire([[0.33, 0.3, -0.035], [0.33, 0.3, 0.035]], 0.004);
    toy.add("bare", place(turned(smoothProfile([[0.016, 0], [0.016, 0.5], [0.03, 0.54]], 2), 8), { x: 0.28, y: 0.08, z: -0.2, rz: -0.12 }), 0x7a5234);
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
      const top = toy.paintFacing(g, [0, 1, 0], [at.x - rx, -(at.z || 0) - rz, at.x + rx, -(at.z || 0) + rz], 120, (ctx, W, H) => {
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
      }, 0.55);
      return toy.add("paint", top, null);
    }
    return toy.add("paint", g, null);
  };
  pebble(0.3, 0.16, 0.26, { x: 0, y: 0.23 }, STONE2);
  pebble(0.26, 0.15, 0.23, { x: 0.01, y: 0.5, ry: 0.4 }, STONE, true);
  // head pebble with a painted face and lantern-lit eyes
  const hc = [0.04, 0.76, 0];
  head(toy, hc, [0.2, 0.15, 0.2], 0xaaa296, { eyeX: 0.07, eyeY: 0.01, eyeR: 0.026, ink: "#3a2e28", mouth: 0.028, mouthY: -0.055, cheeks: "#d99a8a", cheekX: 0.12 });
  for (const s of [-1, 1]) toy.add("glow", place(knob(0.012), { x: 0.24, y: hc[1] + 0.012, z: s * 0.07 }), 0xffd27a);
  // arms
  for (const s of [-1, 1]) {
    pebble(0.09, 0.08, 0.08, { x: 0.05, y: 0.52, z: s * 0.3 }, STONE);
    pebble(0.08, 0.075, 0.075, { x: 0.12, y: 0.36, z: s * 0.32 }, STONE2);
  }
  // a sprout on top: two flat-cut leaves
  toy.add("paint", place(turned(smoothProfile([[0.012, 0], [0.01, 0.1]], 2), 8), { x: 0.03, y: hc[1] + 0.13 }), 0x5f8a3a);
  const leaf = smoothOutline([[0, 0], [0.06, 0.03], [0.1, 0.0], [0.06, -0.03]], 5);
  for (const s of [-1, 1]) {
    const l = flatCut(leaf, 0.016, { bevel: 0.005 });
    toy.add("paint", place(l, { x: 0.03, y: hc[1] + 0.22, rx: Math.PI / 2, ry: s > 0 ? 0.3 : Math.PI + 0.3, rz: 0.4 }), 0x7fae5a);
  }
}

const BUILDERS = {
  cat,
  mouse,
  owl,
  moth,
  hedgehog: (t) => hedgehog(t, false),
  hedgehogElder: (t) => hedgehog(t, true),
  pebbleGolem,
};

/** Models that hang on a brass rod above their stand (they sway on it instead of hopping). */
export const ON_ROD = new Set(["moth", "bumbleBee", "hiveMother", "queenBee", "butterfly", "bat", "iceWisp", "inkSprite", "echo", "hiveBalloon", "dandelion"]);

const cache = new Map();
/** A figure's merged parts by finish: { paint, bare, base, brass, glow, sheet (canvas|null), height }. */
export function figureModel(model) {
  let f = cache.get(model);
  if (f) return f;
  if (BUILDERS[model]) {
    const toy = new Toy(256);
    BUILDERS[model](toy);
    f = toy.finish();
  } else {
    // not carved yet: the old figure, kept until every model is whittled
    const g = legacyFigure(model);
    f = { paint: null, bare: null, base: null, brass: null, glow: g.glow, sheet: null, height: g.height, legacy: g.body };
  }
  cache.set(model, f);
  return f;
}

const matCache = new Map();
function materialsFor(model, f, fresh) {
  if (!fresh && matCache.has(model)) return matCache.get(model);
  const map = f.sheet ? new Texture2D({ image: f.sheet, wrap: "clamp" }) : null;
  const m = {
    paint: worldMaterial({ surface: "paint", vertexColors: true, map }),
    bare: worldMaterial({ surface: "carved", vertexColors: true }),
    brass: worldMaterial({ color: 0xffffff, surface: "metal", vertexColors: true }),
    glow: emissiveMaterial({ vertexColors: true, emissiveIntensity: 1.35 }),
    legacy: worldMaterial({ surface: "organic", vertexColors: true }),
  };
  if (!fresh) matCache.set(model, m);
  return m;
}

/**
 * A figure ready for a scene: { root, body, base, height }. body holds everything that hops and sways; base is
 * the stand. fresh: copies of the geometry and a texture of its own (for another WebGL context).
 */
export function figureNode(model, { fresh = false } = {}) {
  const f = figureModel(model);
  const m = materialsFor(model, f, fresh);
  const root = new Node(),
    body = new Node(),
    base = new Node();
  root.add(base, body);
  const put = (g, mat, parent) => g && parent.add(new MeshNode(fresh ? g.clone() : g, mat));
  put(f.base, m.bare, base);
  put(f.paint, m.paint, body);
  put(f.bare, m.bare, body);
  put(f.brass, m.brass, body);
  put(f.glow, m.glow, body);
  put(f.legacy, m.legacy, body);
  return { root, body, base, height: f.height };
}
