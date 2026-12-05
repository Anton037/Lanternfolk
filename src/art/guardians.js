// The Guardians who take the Wayfarer's seat for the last duel of each land. They sit at the far side of the
// table as guests: local y = 0 is the table top, the model faces +z (the Keeper) and its chest rises above the
// puppet screen. buildGuardian(type) returns { group, update(t, dt, state) } with state = { phase, flinch }.
// Only the Guardians of the built lands live here; a new land adds its Guardian.
import { Node, MeshNode } from "../engine/scene.js";
import {
  sphere,
  cylinder,
  torus,
  closedLathe,
  sculptedCrystal,
  mergeGeometries,
  meshPart,
} from "../engine/geometry.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";

const TAU = Math.PI * 2;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

const SPH = sphere(0.5, 18, 12);
const CYL = cylinder(0.5, 0.5, 1, 14);
const TOR = torus(0.5, 0.14, 8, 22);
const PETAL = sphere(0.5, 8, 5);
const BELL = closedLathe(
  [
    [0.02, 0.0],
    [0.5, 0.06],
    [0.4, 0.3],
    [0.3, 0.72],
    [0.12, 1.0],
  ],
  14,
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
const mesh = (parts, material, parent) => {
  const m = new MeshNode(mergeGeometries(parts), material);
  parent.add(m);
  return m;
};
const node = (x, y, z, parent) => {
  const n = new Node();
  n.position.set(x, y, z);
  parent.add(n);
  return n;
};
// a branch segment from a to b (a y-axis cylinder rotated into place)
function twig(parts, color, a, b, r) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  parts.push(
    p(CYL, color, {
      x: (a[0] + b[0]) / 2,
      y: (a[1] + b[1]) / 2,
      z: (a[2] + b[2]) / 2,
      sx: r,
      sy: len,
      sz: r,
      rx: Math.atan2(dz, Math.hypot(dx, dy)),
      rz: -Math.atan2(dx, dy),
    }),
  );
}

const ACCENT = { blossomStag: 0xffb0d0, iceCrystal: 0x9fe8ff };

export function buildGuardian(type) {
  if (type === "blossomStag") return blossomStag();
  if (type === "iceCrystal") return iceCrystal();
  throw new Error(`No Guardian model for "${type}"`);
}

// BLOSSOM MEADOW: the Blossom Stag sits on the bench like an old friend, forehooves on the cloth, a garland at
// its throat and a bluebell lantern on its breast. Its antlers are flowering apple boughs that shed petals.
function blossomStag() {
  const COAT = 0x9a6a42,
    COAT_LIGHT = 0xd8ae7e,
    CREAM = 0xf3e4cc,
    BARK = 0x5e4028,
    MOSS = 0x6aa04a,
    PINK = 0xff9ec4,
    BLUSH = 0xffd8e6,
    HOOF = 0x3a2a20;
  const group = new Node();
  const body = worldMaterial({ surface: "organic", vertexColors: true });
  const bloomGlow = emissiveMaterial({ color: 0xffd6e8, emissiveIntensity: 1.7, transparent: true });
  const lampGlow = emissiveMaterial({ color: 0xa8c0ff, emissiveIntensity: 1.6 });
  const pose = {};

  // torso, sitting upright: haunches on the bench below the table edge, chest high above the cloth
  const torso = node(0, 0, 0, group);
  pose.torso = torso;
  const t = [
    p(SPH, COAT, { y: -0.6, sx: 3.4, sy: 3.0, sz: 2.8 }),
    p(SPH, COAT, { y: 1.6, z: 0.3, sx: 2.9, sy: 3.4, sz: 2.4 }),
    p(SPH, CREAM, { y: 1.5, z: 1.15, sx: 1.7, sy: 2.6, sz: 0.9 }),
    // moss mantle over the shoulders, starred with little flowers
    p(SPH, MOSS, { y: 2.85, z: -0.1, sx: 3.2, sy: 1.1, sz: 2.4 }),
    p(SPH, MOSS, { x: -1.3, y: 2.55, z: 0.2, sx: 1.2, sy: 0.9, sz: 1.6 }),
    p(SPH, MOSS, { x: 1.3, y: 2.55, z: 0.2, sx: 1.2, sy: 0.9, sz: 1.6 }),
  ];
  [
    [-1.2, 3.1, 0.5],
    [-0.5, 3.35, 0.2],
    [0.4, 3.35, 0.4],
    [1.15, 3.1, 0.3],
    [1.5, 2.8, 0.8],
    [-1.6, 2.75, 0.85],
    [0.0, 3.2, -0.8],
  ].forEach(([x, y, z], i) => {
    t.push(p(SPH, i % 2 ? BLUSH : 0xfff4c8, { x, y, z, sx: 0.28, sy: 0.16, sz: 0.28 }));
    t.push(p(SPH, 0xf2c040, { x, y: y + 0.06, z, s: 0.1 }));
  });
  // forelegs come down from the shoulders and rest their hooves on the table edge
  for (const s of [-1, 1]) {
    twig(t, COAT, [s * 1.2, 2.2, 0.6], [s * 1.35, 0.9, 1.7], 0.62);
    twig(t, COAT_LIGHT, [s * 1.35, 0.9, 1.7], [s * 1.25, 0.32, 2.7], 0.42);
    t.push(p(SPH, COAT, { x: s * 1.35, y: 0.9, z: 1.7, s: 0.62 }));
    t.push(p(TOR, MOSS, { x: s * 1.3, y: 0.55, z: 2.3, rx: 1.1, s: 0.58 }));
    t.push(p(SPH, HOOF, { x: s * 1.25, y: 0.16, z: 2.85, sx: 0.5, sy: 0.32, sz: 0.62 }));
    t.push(p(SPH, 0x2a1e18, { x: s * 1.25, y: 0.12, z: 3.12, sx: 0.08, sy: 0.24, sz: 0.1 }));
  }
  mesh(t, body, torso);

  // garland of blossoms round the throat, and the bluebell lantern hanging from it
  const g = [];
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 0.95 + (i / 10) * Math.PI * 0.9;
    g.push(
      p(SPH, i % 2 ? PINK : BLUSH, {
        x: Math.cos(a) * 1.05,
        y: 3.55 + Math.sin(a) * 0.35,
        z: 0.65 - Math.sin(a) * 0.75,
        s: 0.42,
      }),
    );
  }
  mesh(g, body, torso);
  const lamp = node(0, 2.95, 1.55, torso);
  pose.lamp = lamp;
  mesh(
    [
      p(CYL, BARK, { y: -0.25, sx: 0.06, sy: 0.5, sz: 0.06 }),
      p(BELL, 0x7a8ee8, { y: -1.15, sx: 0.9, sy: 0.75, sz: 0.9 }),
      p(SPH, 0x4f8a3a, { y: -0.45, sx: 0.55, sy: 0.14, sz: 0.55 }),
    ],
    body,
    lamp,
  );
  mesh([p(SPH, 0xffffff, { y: -1.02, s: 0.46 }), p(SPH, 0xffffff, { y: -1.34, s: 0.18 })], lampGlow, lamp);

  // neck and head: a long-muzzled deer face turned a little down towards the Keeper
  const neck = node(0, 3.2, 0.2, torso);
  pose.neck = neck;
  const n = [];
  twig(n, COAT, [0, 0, 0], [0, 0.95, 0.5], 1.2);
  n.push(p(SPH, CREAM, { y: 0.45, z: 0.6, sx: 0.8, sy: 1.0, sz: 0.4 }));
  mesh(n, body, neck);
  const head = node(0, 1.2, 0.65, neck);
  pose.head = head;
  head.rotation.x = 0.05;
  const h = [
    p(SPH, COAT, { sx: 1.45, sy: 1.25, sz: 1.35 }),
    p(SPH, COAT_LIGHT, { y: 0.3, z: 0.2, sx: 1.2, sy: 0.7, sz: 1.0 }),
    // the muzzle runs forward and down, cream at the chin, with a soft dark nose
    p(SPH, COAT, { y: -0.3, z: 0.85, rx: 0.35, sx: 0.85, sy: 0.7, sz: 1.35 }),
    p(SPH, CREAM, { y: -0.55, z: 1.15, rx: 0.35, sx: 0.66, sy: 0.4, sz: 0.85 }),
    p(SPH, 0x2a1a16, { y: -0.36, z: 1.55, sx: 0.44, sy: 0.3, sz: 0.3 }),
    p(SPH, 0x5a3a30, { y: -0.34, z: 1.66, sx: 0.12, sy: 0.08, sz: 0.06 }),
    // a pale blaze down the brow
    p(SPH, CREAM, { y: 0.35, z: 0.62, rx: 0.5, sx: 0.28, sy: 0.7, sz: 0.2 }),
  ];
  // big dark glossy eyes on the sides of the face, with soft lids and a catch-light (painted, never lit)
  for (const s of [-1, 1]) {
    h.push(p(SPH, 0x1c120e, { x: s * 0.56, y: 0.12, z: 0.42, sx: 0.3, sy: 0.36, sz: 0.3 }));
    h.push(p(SPH, COAT, { x: s * 0.58, y: 0.3, z: 0.4, sx: 0.38, sy: 0.16, sz: 0.34, rz: s * 0.2 }));
    h.push(p(SPH, 0xffffff, { x: s * 0.66, y: 0.2, z: 0.54, s: 0.09 }));
    // long leaf ears, pink inside
    h.push(p(SPH, COAT, { x: s * 1.0, y: 0.45, z: -0.25, rz: s * -1.05, sx: 0.4, sy: 1.0, sz: 0.2 }));
    h.push(p(SPH, BLUSH, { x: s * 1.02, y: 0.45, z: -0.16, rz: s * -1.05, sx: 0.26, sy: 0.76, sz: 0.08 }));
  }
  mesh(h, body, head);

  // antlers: apple boughs rooted in the brow, forking up and out, heavy with blossom
  const blooms = [];
  const makeAntler = (s) => {
    const a = node(s * 0.42, 0.55, -0.05, head);
    const b = [];
    const P = (x, y, z) => [s * x, y, z];
    const pts = [
      [P(0, 0, 0), P(0.35, 0.9, -0.15), 0.2],
      [P(0.35, 0.9, -0.15), P(0.95, 1.8, -0.3), 0.16],
      [P(0.95, 1.8, -0.3), P(1.25, 2.75, -0.2), 0.12],
      [P(0.35, 0.9, -0.15), P(0.15, 1.75, 0.35), 0.11],
      [P(0.95, 1.8, -0.3), P(1.85, 2.3, -0.1), 0.1],
      [P(0.95, 1.8, -0.3), P(0.75, 2.6, 0.25), 0.09],
      [P(1.25, 2.75, -0.2), P(1.6, 3.3, 0.1), 0.07],
      [P(1.85, 2.3, -0.1), P(2.4, 2.55, 0.15), 0.07],
    ];
    for (const [from, to, r] of pts) twig(b, BARK, from, to, r * 2);
    b.push(p(SPH, MOSS, { x: s * 0.05, y: 0.12, s: 0.42 }));
    const tips = [
      [0.15, 1.75, 0.35, 0.36],
      [1.25, 2.75, -0.2, 0.4],
      [0.75, 2.6, 0.25, 0.34],
      [1.6, 3.3, 0.1, 0.32],
      [2.4, 2.55, 0.15, 0.34],
      [1.85, 2.3, -0.1, 0.28],
      [0.6, 1.35, -0.25, 0.26],
    ];
    for (const [x, y, z, r] of tips) {
      for (let k = 0; k < 5; k++) {
        const q = (k / 5) * TAU;
        b.push(
          p(PETAL, k % 2 ? PINK : BLUSH, {
            x: s * (x + Math.cos(q) * r * 0.45),
            y: y + Math.sin(q) * r * 0.45,
            z: z + 0.05,
            sx: r * 0.7,
            sy: r * 0.7,
            sz: r * 0.35,
          }),
        );
      }
      b.push(p(SPH, 0xf2c040, { x: s * x, y, z: z + 0.12, s: r * 0.35 }));
      b.push(
        p(SPH, 0x7ab04e, {
          x: s * (x - 0.2),
          y: y - 0.2,
          z: z - 0.1,
          sx: r * 0.8,
          sy: r * 0.25,
          sz: r * 0.5,
          rz: s * 0.6,
        }),
      );
      blooms.push([s * x, y, z, r, s]);
    }
    mesh(b, body, a);
    a.scale.setScalar(0.82);
    return a;
  };
  pose.antlers = [makeAntler(-1), makeAntler(1)];

  // second phase: every bough bursts into full, glowing blossom and a crown of light opens between them
  const phase2 = node(0, 0, 0, head);
  for (const [i, a] of pose.antlers.entries()) {
    const s = i ? 1 : -1;
    const bud = node(0, 0, 0, a);
    mesh(
      blooms
        .filter((q) => q[4] === s)
        .flatMap(([x, y, z, r]) => [
          p(SPH, 0xffffff, { x: x - s * 0.42, y, z: z + 0.2, s: r * 1.5 }),
          p(SPH, 0xffffff, { x: x - s * 0.42 + s * 0.3, y: y + 0.25, z: z + 0.1, s: r * 0.9 }),
        ]),
      bloomGlow,
      bud,
    );
    pose["bud" + i] = bud;
  }
  mesh(
    Array.from({ length: 7 }, (_, i) => {
      const q = (i / 7) * TAU;
      return p(PETAL, 0xffffff, {
        x: Math.cos(q) * 0.5,
        y: 1.75 + Math.sin(q) * 0.55,
        z: -0.2,
        sx: 0.36,
        sy: 0.36,
        sz: 0.12,
      });
    }).concat([p(SPH, 0xfff0a0, { y: 1.75, z: -0.15, s: 0.32 })]),
    bloomGlow,
    phase2,
  );
  pose.phase2 = phase2;

  // petals drift from the antlers onto the cloth (more of them once it blooms)
  const petalMat = emissiveMaterial({ color: 0xffc4dc, emissiveIntensity: 0.55 });
  pose.petals = Array.from({ length: 14 }, (_, i) => {
    const m = new MeshNode(PETAL, petalMat);
    m.scale.set(0.2, 0.05, 0.14);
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
      // falling petals, in group space: from antler height down to the cloth, swaying side to side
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

// SNOW RIDGE: the Ice Crystal is a person of ice: a faceted figure on a chair, a frost-rimed shawl of prisms,
// long crystal hands spread on the table, a calm face of deep blue facets and a cold heart glowing in its chest.
function iceCrystal() {
  const DEEP = 0x1f5a8e,
    ICE = 0x5aaedc,
    PALE = 0x86c4e6,
    FROST = 0xbfe6fa,
    SILVER = 0xa2c2d0;
  const group = new Node();
  const ice = worldMaterial({ surface: "ice", vertexColors: true });
  const glow = emissiveMaterial({ color: ACCENT.iceCrystal, emissiveIntensity: 1.5 });
  const lance = emissiveMaterial({ color: 0xd8f6ff, emissiveIntensity: 1.6, transparent: true, opacity: 0.92 });
  const frostMat = emissiveMaterial({ color: 0xcfeeff, emissiveIntensity: 0.35, transparent: true, opacity: 0.35 });
  const pose = {};

  const torso = node(0, 0, 0, group);
  const b = [
    // a tall faceted body: hips below the table edge, a narrow waist, broad prism shoulders
    p(sculptedCrystal(3.0, 3.2, 2.4, 501), DEEP, { y: -1.8 }),
    p(sculptedCrystal(2.4, 3.4, 1.9, 502), ICE, { y: 0.2, z: 0.1 }),
    p(sculptedCrystal(3.6, 1.2, 2.2, 503), PALE, { y: 2.9, rz: Math.PI }),
    // a shawl of frost prisms over the shoulders
    ...Array.from({ length: 9 }, (_, i) => {
      const a = -Math.PI * 0.9 + (i / 8) * Math.PI * 0.8;
      return p(sculptedCrystal(0.5, 1.4, 0.5, 510 + i), i % 2 ? PALE : FROST, {
        x: Math.cos(a) * 1.6,
        y: 3.0,
        z: 0.2 - Math.sin(a) * 0.9,
        rz: -Math.cos(a) * 0.9,
        rx: -Math.sin(a) * 0.4,
      });
    }),
    // a silver clasp at the throat
    p(TOR, SILVER, { y: 3.55, z: 0.75, rx: 1.2, s: 0.5 }),
    // arms of stacked ice, hands of long crystal fingers laid flat on the table
    ...[-1, 1].flatMap((s) => {
      const parts = [];
      twig(parts, ICE, [s * 1.75, 3.0, 0.2], [s * 2.15, 1.3, 1.0], 0.75);
      twig(parts, PALE, [s * 2.15, 1.3, 1.0], [s * 1.75, 0.3, 2.4], 0.55);
      parts.push(p(SPH, PALE, { x: s * 2.15, y: 1.3, z: 1.0, s: 0.7 }));
      parts.push(p(SPH, ICE, { x: s * 1.7, y: 0.2, z: 2.6, sx: 0.8, sy: 0.3, sz: 0.7 }));
      for (let f = 0; f < 4; f++)
        parts.push(
          p(sculptedCrystal(0.16, 0.9, 0.14, 530 + f + (s > 0 ? 4 : 0)), f % 2 ? FROST : PALE, {
            x: s * (1.4 + f * 0.2),
            y: 0.1,
            z: 3.1 + Math.abs(f - 1.5) * -0.12,
            rx: Math.PI / 2 - 0.05,
            rz: s * (f - 1.5) * -0.12,
          }),
        );
      return parts;
    }),
  ];
  mesh(b, ice, torso);
  // the cold heart, held in a cage of clear facets
  const heart = new MeshNode(sculptedCrystal(0.55, 0.9, 0.4, 540), glow);
  heart.position.set(0, 1.9, 1.05);
  torso.add(heart);
  pose.heart = heart;

  // the face: a smooth oval of pale ice, deep blue facets for eyes and a frost brow; calm, never glowing
  const head = node(0, 4.6, 0.35, torso);
  const h = [
    p(SPH, PALE, { sx: 1.5, sy: 1.85, sz: 1.35 }),
    p(SPH, FROST, { y: -0.2, z: 0.25, sx: 1.25, sy: 1.45, sz: 1.0 }),
    p(sculptedCrystal(0.22, 0.36, 0.14, 550), 0x0e2f56, { x: -0.36, y: 0.12, z: 0.68, rz: 0.35 }),
    p(sculptedCrystal(0.22, 0.36, 0.14, 551), 0x0e2f56, { x: 0.36, y: 0.12, z: 0.68, rz: -0.35 }),
    p(SPH, 0xffffff, { x: -0.3, y: 0.22, z: 0.76, s: 0.06 }),
    p(SPH, 0xffffff, { x: 0.42, y: 0.22, z: 0.76, s: 0.06 }),
    p(SPH, FROST, { y: 0.42, z: 0.62, sx: 1.0, sy: 0.14, sz: 0.3 }),
    p(sculptedCrystal(0.12, 0.42, 0.14, 552), PALE, { y: -0.12, z: 0.74, rx: 0.3 }),
    p(SPH, 0x5a90b8, { y: -0.5, z: 0.6, sx: 0.32, sy: 0.05, sz: 0.1 }),
    p(TOR, SILVER, { y: -1.0, rx: Math.PI / 2, sx: 1.6, sy: 1.6, sz: 1.0 }),
  ];
  // a small crown of icicles
  const crown = Array.from({ length: 7 }, (_, i) => {
    const a = (i / 7) * TAU;
    return p(sculptedCrystal(0.26, 0.6 + (i % 2) * 0.4, 0.26, 560 + i), i % 2 ? FROST : ICE, {
      x: Math.sin(a) * 0.6,
      y: 0.75,
      z: Math.cos(a) * 0.5,
      rz: -Math.sin(a) * 0.35,
      rx: Math.cos(a) * 0.3,
    });
  });
  mesh(h.concat(crown), ice, head);
  pose.head = head;

  // second phase: a halo of frost lances rises behind it and the crown grows tall and bright
  const phase2 = node(0, 4.6, -0.6, torso);
  mesh(
    Array.from({ length: 9 }, (_, i) => {
      const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7;
      return p(sculptedCrystal(0.4, 2.2 - Math.abs(i - 4) * 0.2, 0.4, 570 + i), 0xffffff, {
        x: Math.cos(a) * 2.4,
        y: -Math.sin(a) * 2.4 - 0.4,
        rz: -Math.cos(a),
      });
    }).concat(
      Array.from({ length: 5 }, (_, i) =>
        p(sculptedCrystal(0.28, 1.4 + (i === 2 ? 0.6 : 0), 0.28, 580 + i), 0xffffff, {
          x: (i - 2) * 0.32,
          y: 1.2,
          z: 0.6,
          rz: (i - 2) * -0.2,
        }),
      ),
    ),
    lance,
    phase2,
  );
  pose.phase2 = phase2;

  // frost spreads across the cloth in front of it
  const frost = new MeshNode(sphere(0.5, 20, 6), frostMat);
  frost.position.set(0, 0.02, 2.4);
  frost.scale.set(6.4, 0.02, 2.6);
  group.add(frost);

  // a few slow snow motes circle it
  const moteMat = emissiveMaterial({ color: 0xeaf8ff, emissiveIntensity: 0.8 });
  pose.motes = Array.from({ length: 10 }, (_, i) => {
    const m = new MeshNode(PETAL, moteMat);
    m.scale.setScalar(0.12);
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
