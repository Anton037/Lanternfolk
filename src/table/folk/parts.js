// Shared parts for the carved folk: the stand with its land's painted ring, painted knob heads, flat-cut ears and
// the archetype bodies most folk are whittled from. Every figure stands on y = 0, is about 1.1 units tall, faces +x.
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
  TAU,
} from "../../art/toy-kit.js";
import { CARDS } from "../../content/cards.js";

export const INK = "#2a1a16";
export const CREAM = 0xf4e4c6;
export const PINK = "#e98e8e";

// every land paints the ring round its folks' stands in its own colour; the stand's wood differs too
const STAND = {
  neutral: { wood: 0x7c5232, ring: 0xd9a441 },
  blossomMeadow: { wood: 0xb68a5a, ring: 0x7fae5a },
  snowRidge: { wood: 0xc9b9a6, ring: 0x6f9ccf },
};
const landOf = new Map();
for (const c of Object.values(CARDS)) if (!landOf.has(c.model)) landOf.set(c.model, c.land);

export function standFor(toy, model, radius = 0.4) {
  const look = STAND[landOf.get(model)] || STAND.neutral;
  toy.stand(radius, look.wood);
  // a painted ring round the stand's rim
  const ring = turned(
    smoothProfile(
      [
        [radius * 1.055, 0.028],
        [radius * 1.09, 0.05],
        [radius * 1.055, 0.072],
      ],
      2,
    ),
    48,
  );
  toy.add("paint", ring, look.ring);
}

/** paint a face on a knob head already placed at centre c (figure space), facing +x */
export function face(toy, g, c, r, o = {}, extra = null) {
  const k = Math.min(140 / (2 * r[2]), 140 / (2 * r[1]));
  return toy.paintFacing(
    g,
    [1, 0, 0],
    [-r[2] + c[2] * -1, c[1] - r[1], r[2] + c[2] * -1, c[1] + r[1]],
    k,
    (ctx, W, H, toPx) => {
      const P = (a, b) => toPx(a - c[2], b + c[1]);
      if (o.under) o.under(ctx, P, k);
      paintFace(ctx, P, k, o);
      if (extra) extra(ctx, P, k);
    },
  );
}

export const head = (toy, c, r, color, faceOpts, extra) => {
  const g = place(knob(r[0], r[1], r[2], 32, 22), { x: c[0], y: c[1], z: c[2] });
  g.setColor(color);
  const painted = face(toy, g, c, r, faceOpts, extra);
  return toy.add("paint", painted, null);
};

export function earCut(toy, shape, inner, color, innerColor, o) {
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
export function sitter(toy, o) {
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
  if (o.ears)
    for (const s of [-1, 1])
      earCut(toy, o.ears.shape, o.ears.inner, o.color, o.ears.innerColor ?? PINK, {
        x: o.ears.at[0],
        y: hy + o.ears.at[1],
        z: s * o.ears.at[2],
        ry: Math.PI / 2,
        rx: s * -(o.ears.tilt ?? 0.28),
      });
  // front paws
  for (const s of [-1, 1])
    toy.add("paint", place(knob(0.075, 0.045, 0.055, 16, 10), { x: 0.24, y: 0.125, z: s * 0.1 }), o.paw ?? CREAM);
  if (o.tail) o.tail(toy);
  if (o.extras) o.extras(toy, hy);
  return hy;
}

// ---------- small carved pieces ----------
/** A turned cone (snouts, beaks, horns) from `at` along dir: r0 at the root, r1 at the tip, length len. */
export function cone(at, dir, len, r0, r1 = 0.004, segs = 20) {
  const prof = smoothProfile(
    [
      [r0, 0],
      [r0 * 0.9 + r1 * 0.1, len * 0.45],
      [r0 * 0.45 + r1 * 0.55, len * 0.85],
      [Math.max(r1, 0.001), len],
    ],
    3,
  );
  return aim(turned(prof, segs), at, dir);
}

/** A peg leg turned from a dowel, from the stand up to y1, with a painted sock/hoof band at the foot. */
export function peg(toy, x, z, y1, r, color, sock = null, sockH = 0.05) {
  const y0 = 0.08;
  const g = turned(
    smoothProfile(
      [
        [r * 1.12, 0],
        [r * 1.05, 0.02],
        [r * 0.92, (y1 - y0) * 0.45],
        [r, y1 - y0],
      ],
      3,
    ),
    14,
  );
  place(g, { x, y: y0, z });
  if (sock) tint(g, (px, py) => (py < y0 + sockH ? sock : color));
  return toy.add("paint", g, sock ? null : color);
}

/** A knitted scarf: a ring round the neck at `at` (tilted by rz) and a hanging end; stripes painted on. */
export function scarf(toy, at, radius, color, stripe, { rz = 0, end = [-1, 0], thick = 0.42 } = {}) {
  const ring = place(torus(0.5, thick * 0.22, 10, 36), {
    x: at[0],
    y: at[1],
    z: at[2],
    rx: Math.PI / 2,
    rz,
    s: radius * 2,
  });
  tint(ring, (x, y, z) => (Math.floor((Math.atan2(z - at[2], x - at[0]) + Math.PI) * 4) % 2 ? color : stripe));
  toy.add("paint", ring, null);
  const tail = flatCut(
    smoothOutline(
      [
        [-0.035, 0],
        [0.035, 0],
        [0.04, -0.14],
        [0.0, -0.17],
        [-0.04, -0.14],
      ],
      3,
    ),
    0.025,
    { bevel: 0.008 },
  );
  tint(tail, (x, y) => (Math.floor(-y * 28) % 2 ? color : stripe));
  place(tail, {
    x: at[0] + end[0] * radius * 0.7,
    y: at[1] - 0.01,
    z: at[2] + end[1] * radius * 0.7 + radius * 0.35,
    ry: Math.PI / 2,
    rz: -0.25,
  });
  return toy.add("paint", tail, null);
}

/** A carved branch of antler from root along a path, with tines; returns the tip points for blossoms or lights. */
export function antler(toy, side, root, color = 0xe8d2a8, scale = 1) {
  const s = side,
    k = scale;
  const P = (x, y, z) => [root[0] + x * k, root[1] + y * k, root[2] + s * z * k];
  const main = [P(0, 0, 0), P(-0.03, 0.1, 0.06), P(-0.06, 0.22, 0.1), P(-0.04, 0.34, 0.14)];
  toy.add(
    "bare",
    tube(main, (u) => (0.026 - u * 0.012) * k, { segs: 8, steps: 6 }),
    color,
  );
  const tips = [main[3]];
  for (const [i, d] of [
    [1, [0.08, 0.1, 0.02]],
    [2, [0.07, 0.09, -0.04]],
  ]) {
    const a = main[i];
    const b = [a[0] + d[0] * k, a[1] + d[1] * k, a[2] + s * d[2] * k];
    toy.add(
      "bare",
      tube([a, b], (u) => (0.018 - u * 0.008) * k, { segs: 6, steps: 3 }),
      color,
    );
    tips.push(b);
  }
  return tips;
}

// ---------- the four-legged pull toys: a turned barrel of a body on peg legs, a neck, a knob head ----------
/**
 * o: { color, belly, len, bodyR, legH, legR, sock, headR, headLift, headFwd, neckR, snout: {len, r0, r1, color, tilt},
 *      nose: {r, color}, face, faceExtra, ears: {shape, inner, innerColor, at:[dx,dy,dz], tilt, lean}, tail: {kind,...},
 *      bodyPaint(ctx, W, H), extras(toy, P) } -> P: { bx, by, L, R, hx, hy, hr }
 */
export function quad(toy, model, o) {
  const L = o.len ?? 0.6,
    R = o.bodyR ?? 0.16,
    legH = o.legH ?? 0.22,
    y0 = 0.085;
  standFor(toy, model, o.standR ?? 0.42);
  const by = y0 + legH + R * 0.8,
    bx = o.bodyX ?? -0.06;
  const body = turned(
    smoothProfile(
      [
        [R * 0.5, 0],
        [R * 0.86, L * 0.08],
        [R, L * 0.3],
        [R * (o.chest ?? 1.02), L * 0.66],
        [R * 0.9, L * 0.88],
        [R * 0.62, L],
      ],
      5,
    ),
    36,
  );
  body.setColor(o.color);
  toy.paintTurned(body, 192, 84, (ctx, W, H) => {
    if (o.belly) {
      ctx.fillStyle = o.belly;
      ctx.beginPath();
      ctx.ellipse(W / 2, H * 0.48, W * 0.16, H * 0.42, 0, 0, TAU);
      ctx.fill();
      // the chest bib runs up the front
      ctx.beginPath();
      ctx.ellipse(W / 2, 0, W * 0.2, H * 0.3, 0, 0, TAU);
      ctx.fill();
    }
    o.bodyPaint?.(ctx, W, H);
  });
  place(body, { x: bx - L / 2, y: by, rz: -Math.PI / 2, sz: o.depth ?? 0.92 });
  toy.add("paint", body, null);
  // legs
  const lr = o.legR ?? 0.045;
  for (const fx of [-1, 1])
    for (const s of [-1, 1])
      peg(
        toy,
        bx + fx * L * 0.3,
        s * R * 0.52,
        by - R * 0.3,
        lr,
        o.legColor ?? o.color,
        o.sock ?? null,
        o.sockH ?? 0.06,
      );
  // neck and head
  const hr = o.headR ?? [0.14, 0.13, 0.125];
  const hx = bx + L / 2 + (o.headFwd ?? 0.04),
    hy = by + R + (o.headLift ?? 0.16);
  if ((o.headLift ?? 0.16) > 0.02)
    toy.add(
      "paint",
      tube(
        [
          [bx + L * 0.32, by + R * 0.2, 0],
          [hx - 0.03, (by + hy) / 2 + 0.02, 0],
          [hx - 0.02, hy - hr[1] * 0.3, 0],
        ],
        o.neckR ?? 0.075,
        { segs: 14, steps: 5 },
      ),
      o.neckColor ?? o.color,
    );
  head(toy, [hx, hy, 0], hr, o.headColor ?? o.color, o.face, o.faceExtra);
  const P = { bx, by, L, R, hx, hy, hr };
  if (o.snout) {
    const sn = o.snout;
    const dir = [1, -(sn.tilt ?? 0.25), 0];
    const g = cone([hx + hr[0] * 0.55, hy - hr[1] * 0.18, 0], dir, sn.len, sn.r0, sn.r1 ?? sn.r0 * 0.55);
    toy.add("paint", g, sn.color ?? o.headColor ?? o.color);
    const l = Math.hypot(dir[0], dir[1]);
    P.noseAt = [hx + hr[0] * 0.55 + (sn.len * dir[0]) / l, hy - hr[1] * 0.18 + (sn.len * dir[1]) / l, 0];
    if (o.nose)
      toy.add(
        "paint",
        place(knob(o.nose.r, o.nose.r * 0.8, o.nose.r * 1.1, 14, 10), { x: P.noseAt[0], y: P.noseAt[1], z: 0 }),
        o.nose.color,
      );
  }
  if (o.ears) {
    const e = o.ears;
    for (const s of [-1, 1])
      earCut(toy, e.shape, e.inner, o.earColor ?? o.headColor ?? o.color, e.innerColor ?? PINK, {
        x: hx + e.at[0],
        y: hy + e.at[1],
        z: s * e.at[2],
        ry: Math.PI / 2 + s * (e.turn ?? 0),
        rx: s * -(e.tilt ?? 0.3),
        rz: e.lean ?? 0,
        depth: e.depth,
      });
  }
  if (o.tail) tail(toy, [bx - L / 2 + 0.02, by + R * 0.35, 0], o.tail, o.color);
  o.extras?.(toy, P);
  return P;
}

/** Tails: bushy (a turned plume with a painted tip), puff (a knob), thin (a dowel), curl (a corkscrew). */
export function tail(toy, at, t, color) {
  const c = t.color ?? color;
  if (t.kind === "puff")
    return toy.add(
      "paint",
      place(knob(t.r ?? 0.07, t.r ?? 0.07, t.r ?? 0.07, 16, 12), { x: at[0] - 0.02, y: at[1], z: at[2] }),
      c,
    );
  if (t.kind === "thin") {
    const d = t.dir ?? [-1, 0.2, 0.4];
    const L = t.len ?? 0.3;
    return toy.add(
      "paint",
      tube(
        [
          at,
          [at[0] + d[0] * L * 0.5, at[1] + d[1] * L * 0.5 - 0.03, at[2] + d[2] * L * 0.4],
          [at[0] + d[0] * L, at[1] + d[1] * L, at[2] + d[2] * L],
        ],
        (u) => (t.r ?? 0.022) * (1 - u * 0.5),
        { segs: 8, steps: 6 },
      ),
      c,
    );
  }
  if (t.kind === "curl") {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const a = i * 0.6;
      pts.push([
        at[0] - 0.02 - i * 0.008 - Math.sin(a) * 0.04,
        at[1] + 0.02 + Math.cos(a) * 0.04 - 0.04,
        at[2] + Math.sin(a * 0.5) * 0.01,
      ]);
    }
    return toy.add("paint", tube(pts, 0.014, { segs: 8, steps: 3 }), c);
  }
  // bushy plume
  const len = t.len ?? 0.36,
    r = t.r ?? 0.085;
  const g = turned(
    smoothProfile(
      [
        [r * 0.35, 0],
        [r * 0.85, len * 0.25],
        [r, len * 0.5],
        [r * 0.75, len * 0.8],
        [0.001, len],
      ],
      4,
    ),
    20,
  );
  g.setColor(c);
  if (t.tip)
    toy.paintTurned(g, 64, 48, (ctx, W, H) => {
      ctx.fillStyle = t.tip;
      ctx.beginPath();
      ctx.moveTo(0, H * 0.34);
      for (let i = 0; i <= 8; i++) ctx.lineTo((i / 8) * W, H * (0.3 + (i % 2) * 0.08));
      ctx.lineTo(W, 0);
      ctx.lineTo(0, 0);
      ctx.fill();
    });
  aim(g, at, t.dir ?? [-0.8, 0.75, 0]);
  return toy.add("paint", g, null);
}

// ---------- the long-legged waders: an egg of a body on dowel legs, a long neck, a beak ----------
/** o: { color, belly, wing, head, beak, legColor, neck: [pts], tall, face, crest(toy, hc), extras(toy, P) } */
export function wader(toy, model, o) {
  standFor(toy, model, o.standR ?? 0.38);
  const by = o.bodyY ?? 0.5;
  const body = place(knob(0.2, 0.13, 0.13, 28, 18), { x: -0.04, y: by, rz: 0.25 });
  if (o.belly) tint(body, (x, y) => (y < by - 0.04 ? o.belly : o.color));
  else body.setColor(o.color);
  toy.add("paint", body, null);
  // tail feathers: a flat-cut fan
  const tl = flatCut(
    smoothOutline(
      [
        [0, -0.04],
        [-0.16, -0.05],
        [-0.2, 0.0],
        [-0.15, 0.05],
        [0, 0.04],
      ],
      3,
    ),
    0.04,
    { bevel: 0.01 },
  );
  toy.add("paint", place(tl, { x: -0.18, y: by + 0.03, rz: 0.35 }), o.tail ?? o.wing ?? o.color);
  // legs: thin dowels with knees and painted feet
  for (const s of [-1, 1]) {
    toy.add(
      "bare",
      tube(
        [
          [0.0, 0.085, s * 0.06],
          [0.02, by * 0.5, s * 0.06],
          [-0.02, by - 0.06, s * 0.05],
        ],
        0.016,
        { segs: 6, steps: 4 },
      ),
      o.legColor ?? 0xd9a14a,
    );
    toy.add("paint", place(knob(0.06, 0.016, 0.03, 10, 6), { x: 0.03, y: 0.095, z: s * 0.06 }), o.legColor ?? 0xd9a14a);
  }
  // wings: flat-cut, painted with layered feathers
  const wing = smoothOutline(
    [
      [0.12, 0.02],
      [0.02, 0.07],
      [-0.16, 0.05],
      [-0.26, -0.02],
      [-0.1, -0.06],
      [0.08, -0.04],
    ],
    4,
  );
  for (const s of [-1, 1]) {
    const w = flatCut(wing, 0.03, { bevel: 0.008 });
    w.setColor(o.wing ?? o.color);
    toy.paintCut(w, 80, 32, (ctx, W, H) => {
      if (o.wingPaint) return o.wingPaint(ctx, W, H);
      ctx.fillStyle = o.wingTip ?? "rgba(40,30,40,0.55)";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(W * (0.12 + i * 0.07), H * (0.45 + i * 0.06), W * 0.12, H * 0.2, 0.3, 0, TAU);
        ctx.fill();
      }
      ctx.strokeStyle = o.wingLine ?? "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(W * (0.95 - i * 0.12), H * 0.2);
        ctx.quadraticCurveTo(W * (0.7 - i * 0.12), H * 0.7, W * (0.55 - i * 0.12), H * 0.8);
        ctx.stroke();
      }
    });
    toy.add("paint", place(w, { x: -0.02, y: by + 0.03, z: s * 0.125, rx: s * -0.12, rz: 0.2 }), null);
  }
  // neck and head
  const neck = o.neck ?? [
    [0.12, by + 0.04, 0],
    [0.2, by + 0.18, 0],
    [0.14, by + 0.34, 0],
    [0.17, by + 0.46, 0],
  ];
  toy.add(
    "paint",
    tube(neck, (u) => 0.05 - u * 0.015, { segs: 12, steps: 6 }),
    o.neckColor ?? o.color,
  );
  const hc = [neck[neck.length - 1][0] + 0.02, neck[neck.length - 1][1] + 0.05, 0];
  head(
    toy,
    hc,
    o.headR ?? [0.085, 0.075, 0.07],
    o.head ?? o.color,
    o.face ?? { eyeX: 0.035, eyeY: 0.015, eyeR: 0.016, mouth: 0, cheeks: null },
  );
  toy.add(
    "paint",
    cone([hc[0] + 0.06, hc[1] - 0.01, 0], [1, -0.18, 0], o.beakLen ?? 0.22, 0.026, 0.004, 14),
    o.beak ?? 0xe0b040,
  );
  const P = { by, hc };
  o.crest?.(toy, hc);
  o.extras?.(toy, P);
  return P;
}

/** Remember how many parts a toy has, so the parts added after can be scaled together (smaller kin). */
export const marks = (toy) => Object.fromEntries(Object.entries(toy.parts).map(([k, v]) => [k, v.length]));
export function scaleSince(toy, mark, s) {
  if (s === 1) return;
  for (const [k, list] of Object.entries(toy.parts)) for (let i = mark[k]; i < list.length; i++) place(list[i], { s });
}
