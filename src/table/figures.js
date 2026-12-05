// The little 3D figures that stand on the cards. Each is built once from smooth primitives into two merged
// meshes: body (lit, vertex-coloured) and glow (emissive bits: eyes of light, lanterns, frost).
// Every figure stands on y = 0, is about 1.1 units tall and faces +x.
import { sphere, cylinder, cone, closedLathe, mergeGeometries, meshPart, torus } from "../engine/geometry.js";

const SPH = sphere(0.5, 18, 12);
const CYL = cylinder(0.5, 0.5, 1, 16);
const CONE = cone(0.5, 1, 14);
const TOR = torus(0.5, 0.12, 8, 20);
const EGG = closedLathe(
  [
    [0.02, 0.0],
    [0.34, 0.08],
    [0.5, 0.36],
    [0.46, 0.7],
    [0.28, 0.94],
    [0.02, 1.0],
  ],
  18,
);
const LANTERN = closedLathe(
  [
    [0.24, 0.0],
    [0.46, 0.22],
    [0.48, 0.74],
    [0.26, 1.0],
  ],
  12,
);
const p = (geo, color, o = {}) =>
  meshPart(geo, color, {
    x: o.x || 0,
    y: o.y || 0,
    z: o.z || 0,
    sx: o.sx ?? o.s ?? 1,
    sy: o.sy ?? o.s ?? 1,
    sz: o.sz ?? o.s ?? 1,
    rx: o.rx || 0,
    ry: o.ry || 0,
    rz: o.rz || 0,
  });
const EYE = 0x1e1418,
  SHINE = 0xffffff,
  NOSE = 0x2a1a1a,
  CREAM = 0xf6ead6;

// a pair of glossy eyes with a white catch-light, mirrored across z
function eyes(body, x, y, z, r = 0.07, glow = null, col = EYE) {
  for (const s of [-1, 1]) {
    (glow || body).push(p(SPH, col, { x, y, z: z * s, s: r * 2 }));
    body.push(p(SPH, SHINE, { x: x + r * 0.55, y: y + r * 0.45, z: z * s + r * 0.2 * s, s: r * 0.7 }));
  }
}

// ---------- mammals ----------
// A round storybook four-legged creature: soft body, big head, ears, snout, tail, little legs.
function critter(o) {
  const body = [],
    glow = [];
  const c = o.color,
    belly = o.belly ?? CREAM;
  const L = o.len ?? 0.62,
    H = o.height ?? 0.42,
    leg = o.leg ?? 0.16;
  const by = leg + H * 0.5;
  body.push(p(SPH, c, { y: by, sx: L, sy: H, sz: H * 0.92 }));
  body.push(p(SPH, belly, { y: by - H * 0.12, x: 0.04, sx: L * 0.78, sy: H * 0.7, sz: H * 0.74 }));
  // legs: rounded stubs with darker paws
  for (const [lx, lz] of [
    [L * 0.28, 0.12],
    [L * 0.28, -0.12],
    [-L * 0.28, 0.12],
    [-L * 0.28, -0.12],
  ]) {
    body.push(p(CYL, o.legColor ?? c, { x: lx, y: leg * 0.5, z: lz * (H / 0.42), sx: 0.1, sy: leg + 0.04, sz: 0.1 }));
    body.push(p(SPH, o.paw ?? 0x4a3428, { x: lx + 0.02, y: 0.03, z: lz * (H / 0.42), sx: 0.12, sy: 0.07, sz: 0.11 }));
  }
  // head
  const hr = o.head ?? 0.3;
  const hx = L * 0.46,
    hy = by + H * 0.42 + (o.headLift ?? 0.08);
  body.push(p(SPH, c, { x: hx, y: hy, s: hr * 2 }));
  if (o.face)
    body.push(p(SPH, o.face, { x: hx + hr * 0.4, y: hy - hr * 0.2, sx: hr * 1.2, sy: hr * 1.0, sz: hr * 1.3 }));
  // snout
  const sn = o.snout ?? 0.14;
  body.push(
    p(SPH, o.snoutColor ?? belly, { x: hx + hr * 0.78, y: hy - hr * 0.22, sx: sn * 2.2, sy: sn * 1.5, sz: sn * 1.8 }),
  );
  body.push(p(SPH, o.nose ?? NOSE, { x: hx + hr * 0.78 + sn * 1.1, y: hy - hr * 0.12, s: 0.07 }));
  eyes(body, hx + hr * 0.62, hy + hr * 0.18, hr * 0.42, o.eye ?? 0.065, o.glowEyes ? glow : null, o.eyeColor ?? EYE);
  // cheeks
  if (o.blush !== false)
    for (const s of [-1, 1])
      body.push(
        p(SPH, 0xf2a0a8, { x: hx + hr * 0.6, y: hy - hr * 0.25, z: s * hr * 0.62, sx: 0.08, sy: 0.05, sz: 0.04 }),
      );
  // ears
  const ears = o.ears ?? "round";
  for (const s of [-1, 1]) {
    if (ears === "round") {
      body.push(p(SPH, c, { x: hx - 0.04, y: hy + hr * 0.82, z: s * hr * 0.62, sx: 0.08, sy: 0.2, sz: 0.2 }));
      body.push(p(SPH, 0xf2b0b8, { x: hx - 0.01, y: hy + hr * 0.82, z: s * hr * 0.62, sx: 0.04, sy: 0.14, sz: 0.14 }));
    } else if (ears === "pointy") {
      body.push(
        p(CONE, c, { x: hx - 0.04, y: hy + hr * 0.7, z: s * hr * 0.52, sx: 0.16, sy: 0.28, sz: 0.12, rx: s * 0.25 }),
      );
      body.push(
        p(CONE, o.earTip ?? 0x3a2a24, {
          x: hx - 0.03,
          y: hy + hr * 0.7 + 0.2,
          z: s * hr * 0.52 + s * 0.05,
          sx: 0.07,
          sy: 0.1,
          sz: 0.06,
          rx: s * 0.25,
        }),
      );
    } else if (ears === "long") {
      body.push(
        p(SPH, c, {
          x: hx - 0.08,
          y: hy + hr + 0.18,
          z: s * hr * 0.38,
          sx: 0.1,
          sy: 0.42,
          sz: 0.14,
          rz: 0.2,
          rx: s * 0.18,
        }),
      );
      body.push(
        p(SPH, 0xf2b0b8, {
          x: hx - 0.05,
          y: hy + hr + 0.18,
          z: s * hr * 0.38,
          sx: 0.05,
          sy: 0.32,
          sz: 0.08,
          rz: 0.2,
          rx: s * 0.18,
        }),
      );
    } else if (ears === "small") {
      body.push(p(SPH, c, { x: hx - 0.06, y: hy + hr * 0.78, z: s * hr * 0.55, s: 0.12 }));
    }
  }
  if (o.antlers) {
    for (const s of [-1, 1]) {
      const ax = hx - 0.06,
        az = s * 0.12;
      body.push(
        p(CYL, o.antlerColor ?? 0xc8a070, {
          x: ax,
          y: hy + hr + 0.14,
          z: az,
          sx: 0.035,
          sy: 0.32,
          sz: 0.035,
          rx: s * 0.3,
          rz: 0.2,
        }),
      );
      body.push(
        p(CYL, o.antlerColor ?? 0xc8a070, {
          x: ax + 0.07,
          y: hy + hr + 0.28,
          z: az + s * 0.1,
          sx: 0.03,
          sy: 0.18,
          sz: 0.03,
          rx: s * 0.9,
        }),
      );
      body.push(
        p(CYL, o.antlerColor ?? 0xc8a070, {
          x: ax - 0.05,
          y: hy + hr + 0.34,
          z: az + s * 0.05,
          sx: 0.03,
          sy: 0.16,
          sz: 0.03,
          rz: 0.7,
        }),
      );
      if (o.antlerBloom)
        for (let k = 0; k < 3; k++)
          body.push(
            p(SPH, o.antlerBloom, {
              x: ax + (k - 1) * 0.06,
              y: hy + hr + 0.36 + k * 0.03,
              z: az + s * (0.08 + k * 0.03),
              s: 0.07,
            }),
          );
      if (o.antlerLights)
        for (let k = 0; k < 2; k++)
          glow.push(p(SPH, 0xffd27a, { x: ax + k * 0.06, y: hy + hr + 0.3 + k * 0.06, z: az + s * 0.12, s: 0.05 }));
    }
  }
  // tail
  const tail = o.tail ?? "puff";
  if (tail === "puff") body.push(p(SPH, o.tailColor ?? belly, { x: -L * 0.5, y: by + 0.06, s: 0.18 }));
  else if (tail === "bushy") {
    body.push(p(EGG, c, { x: -L * 0.5 - 0.1, y: by - 0.06, sx: 0.3, sy: 0.55, sz: 0.3, rz: 1.0 }));
    body.push(p(SPH, o.tailTip ?? CREAM, { x: -L * 0.5 - 0.42, y: by + 0.2, s: 0.16 }));
  } else if (tail === "thin") {
    body.push(p(CYL, c, { x: -L * 0.5 - 0.14, y: by + 0.12, sx: 0.04, sy: 0.4, sz: 0.04, rz: 0.9 }));
    body.push(p(SPH, o.tailTip ?? c, { x: -L * 0.5 - 0.3, y: by + 0.3, s: 0.08 }));
  } else if (tail === "stripe") {
    for (let k = 0; k < 4; k++)
      body.push(
        p(SPH, k % 2 ? (o.tailTip ?? 0x3a2a24) : c, {
          x: -L * 0.5 - k * 0.08,
          y: by + 0.05 + k * 0.08,
          s: 0.16 - k * 0.015,
        }),
      );
  }
  if (o.stripe)
    body.push(p(SPH, o.stripe, { x: hx + 0.02, y: hy + hr * 0.5, sx: hr * 1.1, sy: hr * 0.4, sz: hr * 0.4 }));
  if (o.scarf) {
    body.push(p(TOR, o.scarf, { x: hx - 0.08, y: hy - hr * 0.72, sx: hr * 1.6, sy: hr * 1.2, sz: hr * 1.6, rz: 0.3 }));
    body.push(p(SPH, o.scarf, { x: hx - 0.18, y: hy - hr * 1.0, z: 0.1, sx: 0.08, sy: 0.2, sz: 0.06, rz: 0.4 }));
  }
  if (o.lantern) {
    body.push(p(CYL, 0x4a3a2a, { x: hx + 0.1, y: hy - 0.3, z: 0.24, sx: 0.02, sy: 0.24, sz: 0.02 }));
    glow.push(p(LANTERN, 0xffc56a, { x: hx + 0.1, y: hy - 0.62, z: 0.24, sx: 0.16, sy: 0.2, sz: 0.16 }));
  }
  return { body, glow };
}

// A round bird: plump body, head, beak, wings, tail feathers, little legs.
function bird(o) {
  const body = [],
    glow = [];
  const c = o.color;
  const tall = o.tall ?? 1;
  const by = 0.16 * tall + 0.28;
  body.push(p(EGG, c, { y: 0.14 * tall, sx: 0.56, sy: 0.6 * tall, sz: 0.5 }));
  body.push(p(EGG, o.belly ?? CREAM, { x: 0.12, y: 0.16 * tall, sx: 0.38, sy: 0.48 * tall, sz: 0.38 }));
  const hy = 0.14 * tall + 0.6 * tall + (o.neck ?? 0);
  if (o.neck) body.push(p(CYL, c, { x: 0.12, y: hy - o.neck * 0.5, sx: 0.1, sy: o.neck + 0.1, sz: 0.1 }));
  body.push(p(SPH, o.head ?? c, { x: 0.12, y: hy, s: o.headSize ?? 0.42 }));
  if (o.disc) body.push(p(SPH, o.disc, { x: 0.24, y: hy, sx: 0.12, sy: 0.32, sz: 0.36 }));
  body.push(
    p(CONE, o.beak ?? 0xe8a23a, {
      x: 0.36 + (o.beakLen ?? 0.1) * 0.5,
      y: hy - 0.04,
      sx: 0.08,
      sy: o.beakLen ?? 0.14,
      sz: 0.08,
      rz: -Math.PI / 2,
    }),
  );
  eyes(body, 0.3, hy + 0.05, 0.1, o.eye ?? 0.06, o.glowEyes ? glow : null, o.eyeColor ?? EYE);
  if (o.tufts)
    for (const s of [-1, 1])
      body.push(p(CONE, c, { x: 0.08, y: hy + 0.2, z: s * 0.12, sx: 0.08, sy: 0.16, sz: 0.06, rx: s * 0.3 }));
  for (const s of [-1, 1]) {
    body.push(
      p(SPH, o.wing ?? c, { x: -0.04, y: by, z: s * 0.25, sx: 0.4, sy: 0.32 * tall, sz: 0.1, rx: s * 0.15, rz: 0.3 }),
    );
    body.push(
      p(CYL, o.legs ?? 0xd89a3a, { x: 0.04, y: 0.06, z: s * 0.1, sx: 0.04, sy: 0.14 + (o.legLen ?? 0), sz: 0.04 }),
    );
  }
  body.push(p(CONE, o.tail ?? c, { x: -0.32, y: 0.2 * tall, sx: 0.16, sy: 0.26, sz: 0.2, rz: 1.9 }));
  if (o.scarf) body.push(p(TOR, o.scarf, { x: 0.1, y: hy - 0.18, sx: 0.32, sy: 0.24, sz: 0.32 }));
  if (o.lantern) {
    body.push(p(CYL, 0x4a3a2a, { x: 0.3, y: by + 0.02, z: 0.26, sx: 0.02, sy: 0.2, sz: 0.02 }));
    glow.push(p(LANTERN, 0xffc56a, { x: 0.3, y: by - 0.26, z: 0.26, sx: 0.15, sy: 0.18, sz: 0.15 }));
  }
  return { body, glow };
}

// Insects and small fliers: a segmented body, wings and antennae.
function flier(o) {
  const body = [],
    glow = [];
  const y = o.hover ?? 0.5;
  body.push(p(EGG, o.color, { x: -0.12, y: y - 0.16, sx: 0.34, sy: 0.5, sz: 0.34, rz: Math.PI / 2 + 0.25 }));
  body.push(p(SPH, o.head ?? o.color, { x: 0.18, y: y + 0.02, s: 0.28 }));
  eyes(body, 0.29, y + 0.06, 0.07, 0.05, o.glowEyes ? glow : null, o.eyeColor ?? EYE);
  for (const s of [-1, 1]) {
    body.push(
      p(CYL, 0x3a2a2a, { x: 0.26, y: y + 0.2, z: s * 0.06, sx: 0.015, sy: 0.24, sz: 0.015, rx: s * 0.4, rz: -0.4 }),
    );
    body.push(p(SPH, o.antennaTip ?? 0x3a2a2a, { x: 0.33, y: y + 0.32, z: s * 0.13, s: 0.06 }));
    body.push(
      p(SPH, o.wing, {
        x: -0.06,
        y: y + 0.14,
        z: s * 0.32,
        sx: o.wingLen ?? 0.46,
        sy: 0.04,
        sz: o.wingW ?? 0.5,
        rx: s * 0.45,
        ry: s * 0.25,
      }),
    );
    if (o.wing2)
      body.push(
        p(SPH, o.wing2, {
          x: -0.2,
          y: y + 0.06,
          z: s * 0.26,
          sx: 0.32,
          sy: 0.035,
          sz: 0.36,
          rx: s * 0.35,
          ry: -s * 0.4,
        }),
      );
    if (o.wingSpot)
      glow.push(p(SPH, o.wingSpot, { x: -0.04, y: y + 0.2, z: s * 0.4, sx: 0.12, sy: 0.05, sz: 0.12, rx: s * 0.45 }));
  }
  if (o.stripes)
    for (let k = 0; k < 2; k++)
      body.push(
        p(TOR, o.stripes, { x: -0.16 - k * 0.12, y: y - 0.12, sx: 0.24, sy: 0.18, sz: 0.28, rz: Math.PI / 2 + 0.25 }),
      );
  if (o.glowTail) glow.push(p(SPH, o.glowTail, { x: -0.36, y: y - 0.2, s: 0.22 }));
  // a thin stalk of light under hovering fliers so they read as standing on the card
  glow.push(
    p(CYL, o.stalk ?? 0xffe9a8, { x: -0.05, y: (y - 0.3) / 2, sx: 0.01, sy: Math.max(0.05, y - 0.3), sz: 0.01 }),
  );
  return { body, glow };
}

// ---------- bees, hedgehogs and moles ----------
// A fuzzy round bee: striped body, head with antennae, two glassy wings, a soft stinger and a happy face.
function bee({ scale = 1, color = 0xf2c23a, wing = 0xdff0ff }) {
  const body = [],
    glow = [];
  const y = 0.5;
  body.push(p(SPH, color, { x: -0.08, y, sx: 0.66, sy: 0.54, sz: 0.56 }));
  for (let k = 0; k < 2; k++)
    body.push(p(TOR, 0x2a1e18, { x: -0.06 - k * 0.17, y, sx: 0.5, sy: 0.46, sz: 0.5, rz: Math.PI / 2 }));
  body.push(p(CONE, 0x2a1e18, { x: -0.43, y, sx: 0.08, sy: 0.12, sz: 0.08, rz: Math.PI / 2 }));
  body.push(p(SPH, 0x3a2a20, { x: 0.28, y: y + 0.04, s: 0.36 }));
  body.push(p(SPH, 0xf6d86a, { x: 0.38, y: y - 0.02, sx: 0.16, sy: 0.12, sz: 0.2 }));
  eyes(body, 0.4, y + 0.1, 0.08, 0.055, null, EYE);
  for (const s of [-1, 1]) {
    body.push(
      p(CYL, 0x2a1e18, { x: 0.32, y: y + 0.28, z: s * 0.08, sx: 0.015, sy: 0.22, sz: 0.015, rx: s * 0.4, rz: -0.3 }),
    );
    body.push(p(SPH, 0x2a1e18, { x: 0.37, y: y + 0.38, z: s * 0.14, s: 0.05 }));
    body.push(
      p(SPH, wing, { x: -0.1, y: y + 0.3, z: s * 0.22, sx: 0.36, sy: 0.04, sz: 0.3, rx: s * 0.6, ry: s * 0.3 }),
    );
    body.push(p(SPH, 0xf2a0a8, { x: 0.42, y: y - 0.04, z: s * 0.12, sx: 0.04, sy: 0.03, sz: 0.03 }));
    for (let k = 0; k < 2; k++)
      body.push(
        p(CYL, 0x2a1e18, { x: 0.06 - k * 0.14, y: y - 0.28, z: s * 0.12, sx: 0.025, sy: 0.16, sz: 0.025, rx: s * 0.3 }),
      );
  }
  glow.push(p(CYL, 0xffe9a8, { x: -0.05, y: 0.1, sx: 0.01, sy: 0.2, sz: 0.01 }));
  if (scale !== 1) {
    for (const g of body) g.scale(scale);
    for (const g of glow) g.scale(scale);
  }
  return { body, glow };
}

// A round hedgehog: quills in rings over the back, a pointed pale face and a shiny nose.
function hedgehog({ scale = 1, color = 0xd8b890, quill = 0x6a4a32, quillTip = 0xe8d8c0 }) {
  const body = [],
    glow = [];
  body.push(p(SPH, color, { x: 0.12, y: 0.26, sx: 0.5, sy: 0.4, sz: 0.44 }));
  for (let r = 0; r < 4; r++)
    for (let k = 0; k < 9; k++) {
      const a = -1.2 + (k / 8) * 2.4;
      const x = -0.22 + r * 0.12;
      const yy = 0.36 + Math.cos(a) * 0.22 - r * 0.02,
        z = Math.sin(a) * 0.3;
      const tilt = -0.9 + r * 0.15;
      body.push(p(CONE, quill, { x, y: yy, z, sx: 0.09, sy: 0.3, sz: 0.09, rz: tilt, rx: -a * 0.8 }));
      body.push(p(SPH, quillTip, { x: x + Math.sin(-tilt) * -0.13, y: yy + 0.12, z: z + Math.sin(a) * 0.1, s: 0.04 }));
    }
  body.push(p(EGG, color, { x: 0.42, y: 0.22, sx: 0.26, sy: 0.38, sz: 0.26, rz: -Math.PI / 2 + 0.25 }));
  body.push(p(SPH, NOSE, { x: 0.62, y: 0.2, s: 0.08 }));
  eyes(body, 0.44, 0.3, 0.1, 0.05);
  for (const s of [-1, 1]) {
    body.push(p(SPH, color, { x: 0.3, y: 0.44, z: s * 0.14, s: 0.08 }));
    body.push(p(SPH, 0x4a3428, { x: 0.22, y: 0.04, z: s * 0.16, sx: 0.12, sy: 0.07, sz: 0.1 }));
  }
  if (scale !== 1) for (const g of body) g.scale(scale);
  return { body, glow };
}

// A plump mole with a star nose and big digging paws: the meadow's gardens a sun hat and a trowel, the ridge's
// earmuffs and a glitter of frost from the tunnels.
function mole({ color, hat = null, tool = null, muffs = null, glitter = false }) {
  const body = [],
    glow = [];
  body.push(p(SPH, color, { x: 0, y: 0.32, sx: 0.62, sy: 0.56, sz: 0.52 }));
  body.push(p(SPH, color, { x: 0.28, y: 0.48, s: 0.38 }));
  body.push(p(SPH, 0xf2a0b0, { x: 0.48, y: 0.44, s: 0.1 }));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    body.push(p(SPH, 0xf2a0b0, { x: 0.52, y: 0.44 + Math.cos(a) * 0.06, z: Math.sin(a) * 0.06, s: 0.045 }));
  }
  for (const s of [-1, 1]) body.push(p(SPH, EYE, { x: 0.43, y: 0.56, z: s * 0.08, s: 0.03 }));
  for (const s of [-1, 1]) {
    body.push(p(SPH, 0xf0b0b8, { x: 0.32, y: 0.12, z: s * 0.24, sx: 0.2, sy: 0.08, sz: 0.18 }));
    for (let k = 0; k < 4; k++)
      body.push(
        p(CONE, 0xf6e6d6, {
          x: 0.43,
          y: 0.12,
          z: s * (0.18 + k * 0.04),
          sx: 0.03,
          sy: 0.08,
          sz: 0.03,
          rz: -Math.PI / 2,
        }),
      );
  }
  if (hat) {
    body.push(p(CYL, hat, { x: 0.18, y: 0.78, sx: 0.62, sy: 0.03, sz: 0.62 }));
    body.push(p(SPH, hat, { x: 0.18, y: 0.8, sx: 0.32, sy: 0.22, sz: 0.32 }));
    body.push(p(TOR, 0xd84a5a, { x: 0.18, y: 0.82, s: 0.3, sy: 0.4 }));
  }
  if (tool) {
    body.push(p(CYL, 0x8a5a32, { x: 0.36, y: 0.3, z: -0.32, sx: 0.035, sy: 0.3, sz: 0.035, rz: -0.5 }));
    body.push(p(SPH, tool, { x: 0.5, y: 0.46, z: -0.32, sx: 0.1, sy: 0.16, sz: 0.04, rz: -0.5 }));
  }
  if (muffs)
    for (const s of [-1, 1]) body.push(p(SPH, muffs, { x: 0.22, y: 0.58, z: s * 0.3, sx: 0.1, sy: 0.16, sz: 0.1 }));
  if (muffs) body.push(p(TOR, 0x8a8a8a, { x: 0.22, y: 0.62, s: 0.3, rx: Math.PI / 2, sz: 0.4 }));
  if (glitter)
    for (let k = 0; k < 5; k++)
      glow.push(p(SPH, 0xd8f4ff, { x: -0.3 + k * 0.12, y: 0.62 + (k % 2) * 0.1, z: (k % 3) * 0.12 - 0.12, s: 0.035 }));
  return { body, glow };
}

const BUILDERS = {
  // ---------- the meadow's and the ridge's own folk (sculpted for Lanternfolk) ----------
  bumbleBee: () => bee({}),
  hiveMother: () => {
    const b = bee({ scale: 1.2, color: 0xf2b830 });
    // a little honey-pot apron and a wax-comb cap: she keeps the hive
    b.body.push(p(CYL, 0xe8a030, { x: -0.02, y: 0.36, sx: 0.36, sy: 0.18, sz: 0.5 }));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      b.body.push(
        p(CYL, 0xf6c84a, {
          x: 0.24 + Math.cos(a) * 0.07,
          y: 0.98,
          z: Math.sin(a) * 0.07,
          sx: 0.08,
          sy: 0.05,
          sz: 0.08,
        }),
      );
    }
    b.glow.push(p(SPH, 0xffd84a, { x: 0.24, y: 1.02, s: 0.07 }));
    return b;
  },
  queenBee: () => {
    const b = bee({ scale: 1.32, color: 0xf6c23a, wing: 0xe8f4ff });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      b.body.push(
        p(CONE, 0xf2c23a, { x: 0.3 + Math.cos(a) * 0.1, y: 1.02, z: Math.sin(a) * 0.1, sx: 0.06, sy: 0.14, sz: 0.06 }),
      );
    }
    b.glow.push(p(SPH, 0xff9ac8, { x: 0.3, y: 1.0, s: 0.08 }));
    // a petal cape over the back
    b.body.push(p(SPH, 0xd84a7a, { x: -0.22, y: 0.62, sx: 0.5, sy: 0.08, sz: 0.62, rz: 0.4 }));
    return b;
  },
  hedgehog: () => hedgehog({}),
  hedgehogElder: () => {
    const h = hedgehog({ scale: 1.2, quill: 0x9a8e80, quillTip: 0xd8d0c4, color: 0xc8b49a });
    // spectacles and a walking stick
    for (const s of [-1, 1]) h.body.push(p(TOR, 0xc8a040, { x: 0.6, y: 0.5, z: s * 0.1, s: 0.12, rz: Math.PI / 2 }));
    h.body.push(p(CYL, 0x6a4a2a, { x: 0.62, y: 0.32, z: 0.32, sx: 0.035, sy: 0.66, sz: 0.035, rx: -0.15 }));
    h.body.push(p(SPH, 0x6a4a2a, { x: 0.62, y: 0.66, z: 0.27, s: 0.08 }));
    return h;
  },
  snapdragon: () => {
    const body = [],
      glow = [];
    // stem, two leaves and a two-lipped blossom head that snaps; pollen dust glows in its throat
    body.push(p(CYL, 0x5a9a3a, { y: 0.3, sx: 0.08, sy: 0.6, sz: 0.08, rz: 0.08 }));
    for (const s of [-1, 1])
      body.push(p(EGG, 0x6aae4a, { x: 0.04, y: 0.1, z: s * 0.16, sx: 0.16, sy: 0.42, sz: 0.08, rx: s * 1.1 }));
    body.push(p(SPH, 0xe84a6a, { x: 0.12, y: 0.82, sx: 0.5, sy: 0.3, sz: 0.4, rz: 0.25 }));
    body.push(p(SPH, 0xf27a9a, { x: 0.18, y: 0.62, sx: 0.44, sy: 0.18, sz: 0.36, rz: -0.2 }));
    body.push(p(SPH, 0xffd84a, { x: 0.3, y: 0.7, sx: 0.12, sy: 0.08, sz: 0.2 }));
    for (const s of [-1, 1])
      body.push(p(SPH, 0xd8325a, { x: -0.06, y: 0.88, z: s * 0.18, sx: 0.2, sy: 0.24, sz: 0.12, rx: s * 0.5 }));
    eyes(body, 0.26, 0.96, 0.1, 0.05);
    glow.push(p(SPH, 0xfff07a, { x: 0.34, y: 0.72, s: 0.07 }));
    return { body, glow };
  },
  acornLobber: () => {
    const body = [],
      glow = [];
    // an old stump with a mossy top, bark eyes, one branch arm wound back with an acorn in its twigs
    body.push(p(CYL, 0x7a5232, { y: 0.32, sx: 0.62, sy: 0.64, sz: 0.62 }));
    body.push(p(CYL, 0xd8b088, { y: 0.65, sx: 0.58, sy: 0.04, sz: 0.58 }));
    body.push(p(TOR, 0xc89a6a, { y: 0.67, s: 0.34, rx: Math.PI / 2 }));
    for (let k = 0; k < 4; k++) {
      const a = k * 1.7 + 0.3;
      body.push(
        p(SPH, 0x6a4628, {
          x: Math.cos(a) * 0.32,
          y: 0.06,
          z: Math.sin(a) * 0.32,
          sx: 0.22,
          sy: 0.12,
          sz: 0.14,
          ry: -a,
        }),
      );
    }
    body.push(p(SPH, 0x6a9a4a, { x: -0.12, y: 0.7, z: 0.1, sx: 0.32, sy: 0.08, sz: 0.24 }));
    eyes(body, 0.31, 0.44, 0.1, 0.055);
    body.push(p(SPH, 0x4a2e1a, { x: 0.32, y: 0.32, sx: 0.04, sy: 0.04, sz: 0.12 }));
    body.push(p(CYL, 0x6a4628, { x: -0.18, y: 0.78, z: -0.28, sx: 0.07, sy: 0.6, sz: 0.07, rz: 0.7, rx: 0.3 }));
    body.push(p(EGG, 0xb07a3a, { x: -0.44, y: 1.04, z: -0.38, sx: 0.16, sy: 0.2, sz: 0.16 }));
    body.push(p(SPH, 0x6a4a2a, { x: -0.44, y: 1.15, z: -0.38, sx: 0.19, sy: 0.08, sz: 0.19 }));
    return { body, glow };
  },
  mole: () => mole({ color: 0x4a3a40, hat: 0xe8c878, tool: 0xa0a8b0 }),
  snowMole: () => mole({ color: 0xb8bcc8, hat: null, muffs: 0xc84a4a, glitter: true }),
  wildBoar: () => {
    const c = critter({
      color: 0x7a5238,
      belly: 0xa07858,
      len: 0.74,
      height: 0.46,
      head: 0.31,
      ears: "pointy",
      earTip: 0x5a3a28,
      tail: "thin",
      snout: 0.15,
      snoutColor: 0xe0a090,
      nose: 0x8a4a4a,
      legColor: 0x4a3224,
      blush: false,
    });
    // a bristly mane along the back and two curled tusks
    for (let k = 0; k < 6; k++)
      c.body.push(
        p(CONE, 0x3e2a1c, {
          x: 0.18 - k * 0.11,
          y: 0.88 - Math.abs(k - 1.5) * 0.02,
          sx: 0.08,
          sy: 0.18,
          sz: 0.06,
          rz: 0.5,
        }),
      );
    for (const s of [-1, 1])
      c.body.push(p(CONE, 0xfff4dc, { x: 0.58, y: 0.6, z: s * 0.11, sx: 0.05, sy: 0.14, sz: 0.05, rz: -0.6 }));
    return c;
  },
  hiveBalloon: () => {
    const body = [],
      glow = [];
    // a straw skep hive hanging under a patched cloth balloon, two bees peeking out of the door
    for (let k = 0; k < 5; k++)
      body.push(p(TOR, k % 2 ? 0xd8a84a : 0xc8963a, { y: 0.1 + k * 0.1, s: 0.62 - k * 0.09 }));
    body.push(p(SPH, 0xc8963a, { y: 0.56, s: 0.2 }));
    body.push(p(SPH, 0x3a2414, { x: 0.27, y: 0.14, sx: 0.06, sy: 0.12, sz: 0.12 }));
    for (const z of [-0.06, 0.06]) {
      body.push(p(SPH, 0xf2c23a, { x: 0.32, y: 0.15, z, s: 0.08 }));
      body.push(p(SPH, EYE, { x: 0.36, y: 0.17, z, s: 0.03 }));
    }
    for (const [x, z] of [
      [0.16, 0.16],
      [-0.16, 0.16],
      [0.16, -0.16],
      [-0.16, -0.16],
    ])
      body.push(p(CYL, 0x8a6a4a, { x: x * 1.2, y: 0.84, z: z * 1.2, sx: 0.012, sy: 0.46, sz: 0.012 }));
    body.push(p(SPH, 0xf2e6c8, { y: 1.3, sx: 0.66, sy: 0.6, sz: 0.66 }));
    for (let k = 0; k < 4; k++)
      body.push(p(SPH, k % 2 ? 0xe8a0b8 : 0xa8c878, { y: 1.3, sx: 0.67, sy: 0.6, sz: 0.2, ry: (k / 4) * Math.PI }));
    glow.push(p(SPH, 0xffd27a, { y: 1.0, s: 0.12 }));
    return { body, glow };
  },
  frostSkater: () => {
    const c = critter({
      color: 0x8a6a52,
      belly: 0xe8dccc,
      len: 0.62,
      height: 0.3,
      head: 0.25,
      ears: "small",
      tail: "thin",
      snout: 0.11,
      leg: 0.2,
      scarf: 0x4a8ac8,
    });
    // an otter on little skates, leaning into a long loop; frost trails from the blades
    for (const z of [-0.12, 0.12]) {
      c.body.push(p(CYL, 0xd8e0ea, { x: 0.02, y: 0.02, z, sx: 0.62, sy: 0.03, sz: 0.03, rz: Math.PI / 2 }));
      c.glow.push(p(SPH, 0xbfe8ff, { x: -0.34, y: 0.03, z, sx: 0.18, sy: 0.02, sz: 0.04 }));
    }
    return c;
  },
  crystalTower: () => {
    const body = [],
      glow = [];
    // a cairn of river stones holding up a cluster of ice prisms; a cold light lives in the middle
    for (let k = 0; k < 3; k++)
      body.push(
        p(SPH, [0x8a8e98, 0x9aa0aa, 0x7a7e88][k], {
          y: 0.1 + k * 0.17,
          sx: 0.62 - k * 0.12,
          sy: 0.22,
          sz: 0.56 - k * 0.1,
        }),
      );
    const prism = [
      [0, 0, 0.9, 0.2],
      [0.12, 0.1, 0.62, 0.14],
      [-0.12, 0.08, 0.66, 0.14],
      [0.04, -0.14, 0.56, 0.12],
    ];
    for (const [x, z, h, w] of prism)
      body.push(p(CONE, 0xbfe4f8, { x, y: 0.5 + h / 2, z, sx: w, sy: h, sz: w, rz: x * 0.8, rx: -z * 0.8 }));
    glow.push(p(SPH, 0x9fe8ff, { y: 0.72, s: 0.18 }));
    eyes(body, 0.12, 0.84, 0.06, 0.04);
    return { body, glow };
  },
  shieldGuard: () => {
    const c = critter({
      color: 0x5a4a3e,
      belly: 0x7a6a5a,
      len: 0.7,
      height: 0.5,
      head: 0.3,
      ears: "small",
      tail: "puff",
      tailColor: 0x5a4a3e,
      snout: 0.15,
      snoutColor: 0x8a7a6a,
      legColor: 0x3e3228,
      blush: false,
    });
    // a musk-ox calf: a shaggy fringe, curled horns, and a round wooden shield with a painted lantern
    for (let k = 0; k < 7; k++)
      c.body.push(
        p(EGG, 0x4a3c32, {
          x: 0.26 - k * 0.09,
          y: 0.32,
          z: (k % 2 ? 1 : -1) * 0.2,
          sx: 0.14,
          sy: 0.32,
          sz: 0.1,
          rz: Math.PI,
        }),
      );
    for (const s of [-1, 1]) {
      c.body.push(p(TOR, 0xe8dcc0, { x: 0.44, y: 1.02, z: s * 0.2, s: 0.22, rx: Math.PI / 2, rz: s * 0.4 }));
    }
    c.body.push(p(CYL, 0x8a5a32, { x: 0.36, y: 0.48, z: 0.34, sx: 0.5, sy: 0.06, sz: 0.5, rx: Math.PI / 2 }));
    c.body.push(p(TOR, 0xc8913f, { x: 0.36, y: 0.48, z: 0.37, s: 0.48 }));
    c.glow.push(p(SPH, 0xffc870, { x: 0.36, y: 0.48, z: 0.4, sx: 0.1, sy: 0.14, sz: 0.04 }));
    return c;
  },
  watchTower: () => {
    const body = [],
      glow = [];
    // a little round wooden tower with a snow-capped roof; a mouse with a lantern looks out of the top window
    body.push(p(CYL, 0x8a6a4a, { y: 0.4, sx: 0.5, sy: 0.8, sz: 0.5 }));
    for (let k = 0; k < 4; k++) body.push(p(TOR, 0x6a4a2a, { y: 0.1 + k * 0.22, s: 0.5 }));
    body.push(p(CYL, 0x5a3e28, { x: 0.25, y: 0.14, sx: 0.04, sy: 0.24, sz: 0.18 }));
    body.push(p(CYL, 0x9a7a5a, { y: 0.88, sx: 0.62, sy: 0.12, sz: 0.62 }));
    body.push(p(CONE, 0x7a3a2a, { y: 1.18, sx: 0.66, sy: 0.48, sz: 0.66 }));
    body.push(p(CONE, 0xf4f8ff, { y: 1.3, sx: 0.4, sy: 0.26, sz: 0.4 }));
    body.push(p(SPH, 0xb8a490, { x: 0.24, y: 1.0, s: 0.18 }));
    for (const s of [-1, 1]) body.push(p(SPH, 0xb8a490, { x: 0.2, y: 1.1, z: s * 0.08, s: 0.09 }));
    body.push(p(SPH, EYE, { x: 0.32, y: 1.02, z: 0.04, s: 0.035 }));
    body.push(p(SPH, EYE, { x: 0.32, y: 1.02, z: -0.04, s: 0.035 }));
    glow.push(p(LANTERN, 0xffc56a, { x: 0.34, y: 0.9, z: 0.16, sx: 0.08, sy: 0.1, sz: 0.08 }));
    glow.push(p(SPH, 0xffd27a, { x: 0.25, y: 0.55, sx: 0.04, sy: 0.12, sz: 0.1 }));
    return { body, glow };
  },
  moth: () =>
    flier({
      color: 0xcbb8d8,
      head: 0xe8dcef,
      wing: 0xb79ad0,
      wing2: 0x9c80bc,
      wingSpot: 0xffe28a,
      antennaTip: 0x8a6a5a,
      hover: 0.6,
    }),
  glowWorm: () => {
    const body = [],
      glow = [];
    for (let k = 0; k < 5; k++)
      body.push(p(SPH, 0x9ab86a, { x: 0.3 - k * 0.15, y: 0.12 + Math.sin(k * 1.2) * 0.04, s: 0.22 - k * 0.012 }));
    glow.push(p(SPH, 0xd8ff7a, { x: -0.32, y: 0.14, s: 0.24 }));
    eyes(body, 0.38, 0.18, 0.05, 0.04);
    return { body, glow };
  },
  mouse: () =>
    critter({
      color: 0xb8a490,
      belly: 0xf2e6d6,
      len: 0.5,
      height: 0.34,
      head: 0.26,
      ears: "round",
      tail: "thin",
      tailTip: 0xe8b8b0,
      snout: 0.1,
      nose: 0xe88a9a,
    }),
  cat: () =>
    critter({
      color: 0xd88a4a,
      belly: 0xf6e2c8,
      len: 0.62,
      height: 0.38,
      head: 0.3,
      ears: "pointy",
      earTip: 0xd88a4a,
      tail: "stripe",
      tailTip: 0xb86a2a,
      snout: 0.1,
      nose: 0xe88a9a,
      stripe: 0xb86a2a,
    }),
  fox: () =>
    critter({
      color: 0xe0773a,
      belly: CREAM,
      len: 0.62,
      height: 0.38,
      head: 0.28,
      ears: "pointy",
      tail: "bushy",
      snout: 0.16,
      legColor: 0x3a2a24,
    }),
  frostFox: () =>
    critter({
      color: 0xf2f6fa,
      belly: 0xffffff,
      len: 0.62,
      height: 0.38,
      head: 0.28,
      ears: "pointy",
      earTip: 0x9ab8d8,
      tail: "bushy",
      tailTip: 0xcfe2f2,
      snout: 0.16,
      legColor: 0xd8e4f0,
      glowEyes: true,
      eyeColor: 0x7ac8ff,
      blush: false,
    }),
  rabbit: () =>
    critter({
      color: 0xc8a884,
      belly: 0xf6ecdc,
      len: 0.46,
      height: 0.4,
      head: 0.28,
      ears: "long",
      tail: "puff",
      tailColor: 0xffffff,
      snout: 0.09,
      nose: 0xe88a9a,
      leg: 0.1,
    }),
  hare: () =>
    critter({
      color: 0xf4f6fa,
      belly: 0xffffff,
      len: 0.5,
      height: 0.4,
      head: 0.28,
      ears: "long",
      tail: "puff",
      snout: 0.09,
      nose: 0xe88a9a,
      leg: 0.12,
      scarf: 0x6a8ac8,
    }),
  badger: () =>
    critter({
      color: 0x5a5a62,
      belly: 0xd8d4cc,
      len: 0.66,
      height: 0.42,
      head: 0.3,
      ears: "small",
      face: 0xf4f0e8,
      stripe: 0x2a2a30,
      tail: "puff",
      tailColor: 0x5a5a62,
      snout: 0.15,
      scarf: 0xc8503a,
    }),
  bear: () =>
    critter({
      color: 0x8a5a3a,
      belly: 0xd8b08a,
      len: 0.72,
      height: 0.56,
      head: 0.38,
      ears: "round",
      tail: "puff",
      tailColor: 0x8a5a3a,
      snout: 0.16,
      leg: 0.18,
      scarf: 0x3a6a8a,
      lantern: true,
    }),
  doe: () =>
    critter({
      color: 0xc8864e,
      belly: 0xf2dcc0,
      len: 0.6,
      height: 0.36,
      head: 0.26,
      ears: "pointy",
      earTip: 0xc8864e,
      tail: "puff",
      snout: 0.12,
      leg: 0.3,
      headLift: 0.22,
      antlers: false,
    }),
  fawn: () => {
    const f = critter({
      color: 0xd0925a,
      belly: 0xf2dcc0,
      len: 0.5,
      height: 0.32,
      head: 0.26,
      ears: "pointy",
      earTip: 0xd0925a,
      tail: "puff",
      snout: 0.1,
      leg: 0.26,
      headLift: 0.16,
    });
    for (let k = 0; k < 6; k++)
      f.body.push(
        p(SPH, 0xfff2e0, {
          x: -0.18 + (k % 3) * 0.14,
          y: 0.58 + Math.floor(k / 3) * 0.06,
          z: (k % 2 ? 1 : -1) * 0.14,
          s: 0.06,
        }),
      );
    return f;
  },
  hart: () =>
    critter({
      color: 0x8a5e3a,
      belly: 0xc8986a,
      len: 0.66,
      height: 0.4,
      head: 0.28,
      ears: "pointy",
      earTip: 0x8a5e3a,
      tail: "puff",
      snout: 0.13,
      leg: 0.32,
      headLift: 0.24,
      antlers: true,
      antlerColor: 0x6a4a30,
      antlerBloom: 0xff9ec4,
    }),
  reindeer: () =>
    critter({
      color: 0x9a6a44,
      belly: 0xf2e2cc,
      len: 0.66,
      height: 0.42,
      head: 0.28,
      ears: "pointy",
      earTip: 0x9a6a44,
      tail: "puff",
      snout: 0.13,
      leg: 0.3,
      headLift: 0.22,
      antlers: true,
      antlerLights: true,
      nose: 0xd8404a,
      scarf: 0xc83a3a,
    }),
  goat: () => {
    const f = critter({
      color: 0xf2ece2,
      belly: 0xffffff,
      len: 0.58,
      height: 0.42,
      head: 0.26,
      ears: "small",
      tail: "puff",
      snout: 0.12,
      leg: 0.24,
      blush: false,
    });
    for (const s of [-1, 1])
      f.body.push(p(TOR, 0xa89070, { x: 0.32, y: 0.98, z: s * 0.1, s: 0.22, rx: Math.PI / 2, rz: 0.6 }));
    f.body.push(p(CONE, 0xe8e2d8, { x: 0.46, y: 0.62, sx: 0.08, sy: 0.16, sz: 0.08, rz: Math.PI }));
    return f;
  },
  ermine: () =>
    critter({
      color: 0xffffff,
      belly: 0xffffff,
      len: 0.6,
      height: 0.3,
      head: 0.22,
      ears: "small",
      tail: "thin",
      tailTip: 0x2a2a2a,
      snout: 0.08,
      nose: 0x2a2a2a,
      leg: 0.08,
      blush: false,
    }),
  pebbleGolem: () => {
    const body = [],
      glow = [];
    const stones = [
      [0, 0.2, 0, 0.5],
      [0.02, 0.56, 0, 0.42],
      [0.06, 0.88, 0, 0.32],
      [0.04, 0.42, 0.3, 0.2],
      [0.04, 0.42, -0.3, 0.2],
    ];
    stones.forEach(([x, y, z, r], i) =>
      body.push(
        p(SPH, [0x9a948a, 0x8a8478, 0xa8a094, 0x7a746a, 0x868076][i], { x, y, z, sx: r * 1.1, sy: r * 0.9, sz: r }),
      ),
    );
    body.push(p(SPH, 0x6a9a4a, { x: -0.02, y: 1.04, sx: 0.24, sy: 0.08, sz: 0.2 }));
    eyes(body, 0.2, 0.92, 0.08, 0.05, glow, 0x9adfff);
    return { body, glow };
  },
  crane: () =>
    bird({
      color: 0xf6f0e4,
      belly: 0xffffff,
      head: 0xf6f0e4,
      beak: 0x8a7a6a,
      beakLen: 0.24,
      neck: 0.3,
      legLen: 0.12,
      tall: 1.1,
      wing: 0xe8e0d0,
      tail: 0xd8d0c0,
      scarf: 0xd8404a,
    }),
  owl: () =>
    bird({
      color: 0x9a7a5a,
      belly: 0xe8d8bc,
      disc: 0xf2e6d0,
      beak: 0xe0a040,
      tufts: true,
      wing: 0x7a5a40,
      headSize: 0.5,
      eye: 0.08,
      lantern: true,
    }),
  owlet: () =>
    bird({
      color: 0xf6f4f0,
      belly: 0xffffff,
      disc: 0xffffff,
      beak: 0x6a6a6a,
      wing: 0xdcd8d0,
      headSize: 0.46,
      eye: 0.08,
      tall: 0.8,
    }),
  heron: () =>
    bird({
      color: 0x4a5a7a,
      belly: 0xb8c4d8,
      head: 0x4a5a7a,
      beak: 0xe8c040,
      beakLen: 0.26,
      neck: 0.36,
      legLen: 0.2,
      tall: 1.05,
      wing: 0x3a4a6a,
      glowEyes: true,
      eyeColor: 0xffd27a,
    }),
  penguin: () =>
    bird({
      color: 0x2a2e3a,
      belly: 0xffffff,
      head: 0x2a2e3a,
      beak: 0xf2a03a,
      wing: 0x2a2e3a,
      tall: 0.95,
      scarf: 0x3a8ac8,
    }),
  spider: () => {
    const body = [],
      glow = [];
    body.push(p(SPH, 0x6a4a6a, { x: -0.12, y: 0.3, sx: 0.46, sy: 0.38, sz: 0.42 }));
    body.push(p(SPH, 0x8a6a8a, { x: 0.18, y: 0.28, s: 0.28 }));
    for (let k = 0; k < 4; k++)
      for (const s of [-1, 1]) {
        const x = 0.12 - k * 0.1;
        body.push(p(CYL, 0x4a3a4a, { x, y: 0.26, z: s * 0.26, sx: 0.035, sy: 0.32, sz: 0.035, rx: s * 1.1 }));
        body.push(p(CYL, 0x4a3a4a, { x, y: 0.12, z: s * 0.42, sx: 0.03, sy: 0.24, sz: 0.03, rx: -s * 0.5 }));
      }
    for (let k = 0; k < 3; k++)
      glow.push(p(SPH, 0xd8f0ff, { x: 0.3, y: 0.34 + (k % 2) * 0.04, z: (k - 1) * 0.07, s: 0.05 }));
    body.push(p(TOR, 0xf2e8d8, { x: -0.14, y: 0.5, s: 0.2, rz: 0.4 }));
    return { body, glow };
  },
  inkSprite: () => {
    const body = [],
      glow = [];
    body.push(p(EGG, 0x2a2a44, { y: 0, sx: 0.5, sy: 0.7, sz: 0.5 }));
    for (let k = 0; k < 5; k++)
      body.push(p(SPH, 0x2a2a44, { x: Math.cos(k * 1.3) * 0.24, y: 0.04, z: Math.sin(k * 1.3) * 0.24, s: 0.16 }));
    eyes(body, 0.22, 0.46, 0.08, 0.07, glow, 0xfff2c8);
    body.push(p(CYL, 0xc8a040, { x: -0.1, y: 0.8, sx: 0.03, sy: 0.3, sz: 0.03, rz: 0.4 }));
    return { body, glow };
  },
  dandelion: () => {
    const body = [],
      glow = [];
    body.push(p(CYL, 0x5f9a3a, { y: 0.4, sx: 0.04, sy: 0.8, sz: 0.04 }));
    for (const s of [-1, 1])
      body.push(p(SPH, 0x6aae4a, { x: 0.08 * s, y: 0.16, sx: 0.3, sy: 0.05, sz: 0.1, ry: s * 0.4 }));
    for (let k = 0; k < 40; k++) {
      const a = k * 2.399,
        yy = 1 - (k / 39) * 2,
        r = Math.sqrt(1 - yy * yy);
      body.push(
        p(SPH, 0xffffff, { x: Math.cos(a) * r * 0.26, y: 0.92 + yy * 0.26, z: Math.sin(a) * r * 0.26, s: 0.08 }),
      );
    }
    eyes(body, 0.26, 0.94, 0.07, 0.04);
    return { body, glow };
  },
  ladybird: () => {
    const body = [],
      glow = [];
    body.push(p(SPH, 0xd8323a, { y: 0.22, sx: 0.62, sy: 0.4, sz: 0.56 }));
    body.push(p(SPH, 0x1e1a1e, { x: 0.3, y: 0.2, s: 0.28 }));
    for (const [x, z] of [
      [0.08, 0.15],
      [0.08, -0.15],
      [-0.14, 0.12],
      [-0.14, -0.12],
      [-0.02, 0],
    ])
      body.push(p(SPH, 0x1e1a1e, { x, y: 0.38, z, sx: 0.1, sy: 0.05, sz: 0.1 }));
    eyes(body, 0.4, 0.26, 0.07, 0.04, null, 0xffffff);
    return { body, glow };
  },
  snail: () => {
    const body = [],
      glow = [];
    body.push(p(EGG, 0xc8b89a, { x: 0.1, y: 0.06, sx: 0.8, sy: 0.18, sz: 0.3, rz: -Math.PI / 2 }));
    body.push(p(TOR, 0xd89a5a, { x: -0.06, y: 0.38, s: 0.46, rx: Math.PI / 2 }));
    body.push(p(SPH, 0xe8b070, { x: -0.06, y: 0.38, sx: 0.36, sy: 0.36, sz: 0.24 }));
    body.push(p(TOR, 0xc8804a, { x: -0.06, y: 0.38, s: 0.22, rx: Math.PI / 2 }));
    for (const s of [-1, 1]) {
      body.push(p(CYL, 0xc8b89a, { x: 0.42, y: 0.28, z: s * 0.06, sx: 0.03, sy: 0.24, sz: 0.03, rx: s * 0.3 }));
      body.push(p(SPH, EYE, { x: 0.42, y: 0.4, z: s * 0.1, s: 0.07 }));
    }
    glow.push(p(SPH, 0xff9ab0, { x: -0.06, y: 0.68, s: 0.1 }));
    return { body, glow };
  },
  butterfly: () =>
    flier({
      color: 0x3a2a3a,
      head: 0x3a2a3a,
      wing: 0xffa8d0,
      wing2: 0xffd27a,
      wingSpot: 0xffffff,
      wingLen: 0.5,
      wingW: 0.6,
      hover: 0.62,
    }),
  sunflower: () => {
    const body = [],
      glow = [];
    body.push(p(CYL, 0x4f8a3a, { y: 0.4, sx: 0.06, sy: 0.8, sz: 0.06 }));
    for (const s of [-1, 1])
      body.push(p(SPH, 0x5fa04a, { x: 0.12 * s, y: 0.4, sx: 0.34, sy: 0.05, sz: 0.16, ry: s * 0.6, rz: s * 0.3 }));
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      body.push(
        p(SPH, 0xf6c23a, {
          x: 0.08,
          y: 0.92 + Math.sin(a) * 0.28,
          z: Math.cos(a) * 0.28,
          sx: 0.05,
          sy: 0.22,
          sz: 0.12,
          rx: -a,
        }),
      );
    }
    body.push(p(SPH, 0x6a4a2a, { x: 0.1, y: 0.92, sx: 0.1, sy: 0.34, sz: 0.34 }));
    eyes(body, 0.16, 0.98, 0.07, 0.04, null, 0xfff2c8);
    glow.push(p(SPH, 0xffe08a, { x: 0.12, y: 0.92, sx: 0.04, sy: 0.12, sz: 0.12 }));
    return { body, glow };
  },
  thistleKnight: () => {
    const body = [],
      glow = [];
    body.push(p(EGG, 0x6a8a4a, { y: 0.0, sx: 0.46, sy: 0.7, sz: 0.42 }));
    body.push(p(SPH, 0x8a6aa8, { y: 0.84, s: 0.42 }));
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      body.push(
        p(CONE, 0xb08ad0, {
          x: Math.cos(a) * 0.12,
          y: 1.04,
          z: Math.sin(a) * 0.12,
          sx: 0.05,
          sy: 0.24,
          sz: 0.05,
          rx: Math.sin(a) * 0.5,
          rz: -Math.cos(a) * 0.5,
        }),
      );
    }
    eyes(body, 0.2, 0.86, 0.08, 0.05);
    body.push(p(CYL, 0xd8c8a0, { x: 0.3, y: 0.6, z: 0.22, sx: 0.03, sy: 0.9, sz: 0.03, rz: -0.2 }));
    body.push(p(CONE, 0xc8c8d0, { x: 0.38, y: 1.08, z: 0.22, sx: 0.06, sy: 0.16, sz: 0.06 }));
    body.push(p(SPH, 0x7a9a5a, { x: 0.1, y: 0.4, z: -0.26, sx: 0.08, sy: 0.32, sz: 0.28 }));
    return { body, glow };
  },
  tortoise: () => {
    const body = [],
      glow = [];
    body.push(p(SPH, 0x7a8a9a, { y: 0.3, sx: 0.8, sy: 0.5, sz: 0.66 }));
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      body.push(p(SPH, 0x9aaabb, { x: Math.cos(a) * 0.2, y: 0.5, z: Math.sin(a) * 0.17, sx: 0.2, sy: 0.08, sz: 0.18 }));
    }
    body.push(p(SPH, 0xffffff, { y: 0.56, sx: 0.6, sy: 0.12, sz: 0.5 }));
    body.push(p(SPH, 0x9aa890, { x: 0.46, y: 0.26, s: 0.28 }));
    eyes(body, 0.56, 0.3, 0.07, 0.04);
    for (const [x, z] of [
      [0.24, 0.24],
      [0.24, -0.24],
      [-0.24, 0.24],
      [-0.24, -0.24],
    ])
      body.push(p(CYL, 0x9aa890, { x, y: 0.08, z, sx: 0.14, sy: 0.18, sz: 0.14 }));
    glow.push(p(SPH, 0xbfe6ff, { x: -0.1, y: 0.66, s: 0.08 }));
    return { body, glow };
  },
  iceWisp: () => {
    const body = [],
      glow = [];
    glow.push(p(SPH, 0xbfe6ff, { y: 0.6, s: 0.4 }));
    for (let k = 0; k < 6; k++)
      glow.push(
        p(CONE, 0xe8f6ff, {
          x: Math.cos(k) * 0.16,
          y: 0.36 - k * 0.04,
          z: Math.sin(k) * 0.16,
          sx: 0.08,
          sy: 0.3,
          sz: 0.08,
          rz: Math.PI,
        }),
      );
    eyes(body, 0.17, 0.66, 0.07, 0.04, null, 0x2a4a6a);
    return { body, glow };
  },
  yeti: () => {
    const body = [],
      glow = [];
    body.push(p(EGG, 0xf4f6f8, { y: 0.06, sx: 0.66, sy: 0.82, sz: 0.6 }));
    body.push(p(SPH, 0xf4f6f8, { x: 0.04, y: 0.86, s: 0.48 }));
    body.push(p(SPH, 0x9ab8d0, { x: 0.2, y: 0.82, sx: 0.12, sy: 0.3, sz: 0.34 }));
    eyes(body, 0.27, 0.88, 0.08, 0.05);
    for (const s of [-1, 1]) {
      body.push(p(EGG, 0xf4f6f8, { x: 0.1, y: 0.2, z: s * 0.34, sx: 0.18, sy: 0.46, sz: 0.18, rx: s * 0.2 }));
      body.push(p(SPH, 0x9ab8d0, { x: 0.12, y: 0.06, z: s * 0.17, sx: 0.2, sy: 0.08, sz: 0.14 }));
      body.push(p(CONE, 0xe0e8f0, { x: 0.0, y: 1.1, z: s * 0.18, sx: 0.06, sy: 0.14, sz: 0.06, rx: s * 0.4 }));
    }
    body.push(p(TOR, 0x3a8ac8, { x: 0.04, y: 0.62, s: 0.46 }));
    return { body, glow };
  },
  snowLantern: () => {
    const body = [],
      glow = [];
    body.push(p(CYL, 0xf2f6fa, { y: 0.14, sx: 0.5, sy: 0.28, sz: 0.5 }));
    body.push(p(CYL, 0xe8f0f6, { y: 0.4, sx: 0.36, sy: 0.24, sz: 0.36 }));
    body.push(p(CONE, 0xf2f6fa, { y: 0.66, sx: 0.5, sy: 0.24, sz: 0.5 }));
    glow.push(p(SPH, 0xffc870, { y: 0.42, s: 0.22 }));
    eyes(body, 0.17, 0.46, 0.06, 0.035);
    return { body, glow };
  },
  bat: () => {
    const body = [],
      glow = [];
    body.push(p(CYL, 0x8aa8c8, { y: 0.88, sx: 0.06, sy: 0.24, sz: 0.06 }));
    body.push(p(EGG, 0x4a4a6a, { y: 0.36, sx: 0.32, sy: 0.46, sz: 0.3 }));
    body.push(p(SPH, 0x4a4a6a, { x: 0.04, y: 0.36, s: 0.3 }));
    for (const s of [-1, 1]) {
      body.push(p(SPH, 0x3a3a5a, { y: 0.46, z: s * 0.3, sx: 0.12, sy: 0.4, sz: 0.36, rx: s * 0.3 }));
      body.push(p(CONE, 0x4a4a6a, { x: 0.02, y: 0.28, z: s * 0.1, sx: 0.08, sy: 0.14, sz: 0.06, rz: Math.PI }));
    }
    glow.push(p(SPH, 0xbfe6ff, { x: 0.18, y: 0.38, z: 0.07, s: 0.06 }));
    glow.push(p(SPH, 0xbfe6ff, { x: 0.18, y: 0.38, z: -0.07, s: 0.06 }));
    return { body, glow };
  },
  sprout: () => {
    const body = [],
      glow = [];
    body.push(p(SPH, 0x6a4a30, { y: 0.04, sx: 0.4, sy: 0.12, sz: 0.4 }));
    body.push(p(CYL, 0x6cc05a, { y: 0.22, sx: 0.04, sy: 0.34, sz: 0.04 }));
    for (const s of [-1, 1])
      body.push(p(SPH, 0x7ad06a, { x: s * 0.1, y: 0.42, sx: 0.22, sy: 0.04, sz: 0.12, rz: s * 0.5 }));
    return { body, glow };
  },
  echo: () => {
    const body = [],
      glow = [];
    glow.push(p(EGG, 0xb0a0ff, { y: 0, sx: 0.4, sy: 0.7, sz: 0.4 }));
    return { body, glow };
  },
  root: () => {
    const body = [],
      glow = [];
    for (let k = 0; k < 4; k++)
      body.push(
        p(CYL, 0x5a3a24, {
          x: Math.cos(k * 1.6) * 0.18,
          y: 0.24,
          z: Math.sin(k * 1.6) * 0.18,
          sx: 0.08,
          sy: 0.6,
          sz: 0.08,
          rx: Math.sin(k) * 0.4,
          rz: Math.cos(k) * 0.4,
        }),
      );
    for (let k = 0; k < 5; k++)
      body.push(
        p(CONE, 0x7a5a3a, {
          x: Math.cos(k) * 0.24,
          y: 0.4,
          z: Math.sin(k) * 0.24,
          sx: 0.04,
          sy: 0.12,
          sz: 0.04,
          rz: 1.2,
        }),
      );
    return { body, glow };
  },
};

const cache = new Map();
/** The figure for a card's model id: { body: Geometry, glow: Geometry|null, height }. */
export function figureGeometry(model) {
  let g = cache.get(model);
  if (g) return g;
  if (BUILDERS[model]) {
    const built = BUILDERS[model]();
    g = {
      body: built.body.length ? mergeGeometries(built.body) : null,
      glow: built.glow.length ? mergeGeometries(built.glow) : null,
    };
  } else {
    g = figureGeometry("sprout");
  }
  g.height = g.body ? g.body.computeBounds().max.y : 0.6;
  cache.set(model, g);
  return g;
}
