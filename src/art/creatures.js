// Hand-built folk from the Meadow and the Ridge (and two burrowers): each builder pushes its parts onto body
// (lit, vertex-coloured) and glow (emissive). They stand on y = 0 facing +x; figures.js scales them to card size.
// The other folk are built from smooth primitives in figures.js.
import { mergeGeometries, sculptedCrystal } from "../engine/geometry.js";
const TAU = Math.PI * 2;
import {
  BRASS,
  BRONZE,
  COPPER,
  CREAM,
  IRON,
  IVORY,
  NAVY_ROBE,
  G_BELL,
  G_BEV,
  G_BOX,
  G_BUG,
  G_CONE6,
  G_CYL6,
  G_CYL8,
  G_DOME,
  G_DRILL,
  G_HOOD,
  G_OCT,
  G_POT,
  G_ROBE,
  G_SPH,
  G_TOR_SM,
  part,
} from "./kit.js";
const BEE_GOLD = 0xf2b632;
const BEE_DARK = 0x3a2a1e;
const WING = 0xe8f4ff;
const QUILL = 0x6e4a2e;
const QUILL_TIP = 0xd9c09a;
const FUR = 0xc89a6a;
const STEM = 0x4f8a3a;
const LEAF = 0x6aae4a;
const PETAL = 0xff8ab4;
const PETAL_LIGHT = 0xffc2d8;
const BARK = 0x6a4a30;
const MOSS = 0x5f8e3e;
const ACORN = 0xb8783a;
const ACORN_CAP = 0x6e4a28;
const STRAW = 0xe0b45a;
const BALLOON = 0xff9ec0;
const ROPE = 0xc8a878;

// each creature's accent colour (its glow and trim)
const ACCENT = {
  bumbleBee: 0xffc94a,
  hedgehog: 0xc08a5a,
  snapdragon: 0xff86b4,
  acornLobber: 0xc98a4a,
  burrowMole: 0xff4244,
  wildBoar: 0xfecc00,
  hiveBalloon: 0xf2b64a,
  frostSkater: 0x8be4ff,
  crystalTower: 0xe8e8ff,
  shieldGuard: 0x5aa8ff,
  watchTower: 0x35f0ff,
};

const BUILDERS = {
  bumbleBee(accent, body, glow) {
    // Fuzzy bumblebee: striped golden body, dark head, buzzing glassy wings and a glowing pollen sac
    body.push(
      part(G_SPH, BEE_GOLD, { x: -0.12, y: 0.56, sx: 0.66, sy: 0.54, sz: 0.56 }),
      part(G_TOR_SM, BEE_DARK, { x: -0.04, y: 0.56, rz: Math.PI / 2, ry: Math.PI / 2, sx: 0.5, sy: 0.5, sz: 0.66 }),
      part(G_TOR_SM, BEE_DARK, { x: -0.28, y: 0.56, rz: Math.PI / 2, ry: Math.PI / 2, sx: 0.46, sy: 0.46, sz: 0.66 }),
      part(G_CONE6, BEE_DARK, { x: -0.52, y: 0.54, rz: Math.PI / 2, sx: 0.12, sy: 0.18, sz: 0.12 }),
      part(G_SPH, BEE_DARK, { x: 0.3, y: 0.58, sx: 0.32, sy: 0.3, sz: 0.32 }),
      part(G_CYL8, BEE_DARK, { x: 0.4, y: 0.82, z: -0.1, rz: -0.5, rx: -0.3, sx: 0.03, sy: 0.24, sz: 0.03 }),
      part(G_CYL8, BEE_DARK, { x: 0.4, y: 0.82, z: 0.1, rz: -0.5, rx: 0.3, sx: 0.03, sy: 0.24, sz: 0.03 }),
      part(G_OCT, WING, {
        x: -0.04,
        y: 0.86,
        z: -0.4,
        ry: 0.3,
        rx: -0.22,
        sx: 0.56,
        sy: 0.05,
        sz: 0.44,
      }),
      part(G_OCT, WING, {
        x: -0.04,
        y: 0.86,
        z: 0.4,
        ry: -0.3,
        rx: 0.22,
        sx: 0.56,
        sy: 0.05,
        sz: 0.44,
      }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.42, y: 0.62, z: -0.12, sx: 0.08, sy: 0.08, sz: 0.08 }),
      part(G_SPH, 0xffffff, { x: 0.42, y: 0.62, z: 0.12, sx: 0.08, sy: 0.08, sz: 0.08 }),
      part(G_SPH, 0xffffff, { x: -0.02, y: 0.3, sx: 0.18, sy: 0.14, sz: 0.18 }),
      part(G_OCT, 0xffffff, { x: 0.46, y: 0.98, sx: 0.06, sy: 0.06, sz: 0.06 }),
    );
  },
  hedgehog(accent, body, glow) {
    // Round hedgehog: quilled brown dome on trotting feet, cream face and button nose
    const quills = [];
    for (let row = 0; row < 3; row++) {
      const count = 7 - row;
      const tilt = 0.55 + row * 0.42;
      for (let i = 0; i < count; i++) {
        const a = Math.PI * 0.62 + ((i + (row % 2) * 0.5) / count) * Math.PI * 0.76 * 2 - Math.PI * 0.76;
        const r = 0.5 - row * 0.12;
        quills.push(
          part(G_CONE6, i % 2 ? QUILL : QUILL_TIP, {
            x: Math.cos(a) * r * 0.9 - 0.06,
            y: 0.5 + row * 0.2,
            z: Math.sin(a) * r,
            ry: -a,
            rz: tilt,
            sx: 0.12,
            sy: 0.36,
            sz: 0.12,
          }),
        );
      }
    }
    body.push(
      ...[-1, 1].flatMap((s, i) => [
        part(G_SPH, BEE_DARK, {
          x: 0.22,
          y: 0.07,
          z: s * 0.22,
          sx: 0.18,
          sy: 0.14,
          sz: 0.16,
        }),
        part(G_SPH, BEE_DARK, {
          x: -0.22,
          y: 0.07,
          z: s * 0.22,
          sx: 0.18,
          sy: 0.14,
          sz: 0.16,
        }),
      ]),
      part(G_DOME, QUILL, { x: -0.06, y: 0.12, sx: 1.02, sy: 0.82, sz: 0.92 }),
      ...quills,
      part(G_SPH, FUR, { x: 0.42, y: 0.38, sx: 0.42, sy: 0.38, sz: 0.4 }),
      part(G_CONE6, CREAM, { x: 0.66, y: 0.34, rz: -Math.PI / 2, sx: 0.2, sy: 0.3, sz: 0.2 }),
      part(G_SPH, BEE_DARK, { x: 0.8, y: 0.34, sx: 0.1, sy: 0.09, sz: 0.1 }),
      part(G_SPH, FUR, { x: 0.36, y: 0.56, z: -0.16, sx: 0.1, sy: 0.12, sz: 0.08 }),
      part(G_SPH, FUR, { x: 0.36, y: 0.56, z: 0.16, sx: 0.1, sy: 0.12, sz: 0.08 }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.58, y: 0.46, z: -0.12, sx: 0.08, sy: 0.09, sz: 0.08 }),
      part(G_SPH, 0xffffff, { x: 0.58, y: 0.46, z: 0.12, sx: 0.08, sy: 0.09, sz: 0.08 }),
      part(G_OCT, 0xffffff, { x: -0.3, y: 0.98, sx: 0.14, sy: 0.14, sz: 0.14 }),
    );
  },
  snapdragon(accent, body, glow) {
    const mouth = { forward: 0.96, side: 0.38, height: 0.76 };
    // Walking snapdragon: leaf feet, twin green stems and two snapping pink blossom mouths
    body.push(
      part(G_OCT, LEAF, { x: 0.06, y: 0.05, z: -0.22, sx: 0.46, sy: 0.08, sz: 0.24 }),
      part(G_OCT, LEAF, { x: 0.06, y: 0.05, z: 0.22, sx: 0.46, sy: 0.08, sz: 0.24 }),
      part(G_POT, 0xb86a44, { y: 0.06, sx: 0.62, sy: 0.42, sz: 0.62 }),
      part(G_TOR_SM, 0xd88a5a, { y: 0.44, rx: Math.PI / 2, sx: 0.56, sy: 0.56, sz: 0.56 }),
      part(G_SPH, 0x5a3a24, { y: 0.44, sx: 0.5, sy: 0.08, sz: 0.5 }),
      part(G_CYL8, STEM, { x: -0.02, y: 0.62, sx: 0.14, sy: 0.5, sz: 0.14 }),
      part(G_OCT, LEAF, { x: -0.16, y: 0.62, z: -0.22, ry: 0.5, rz: 0.4, sx: 0.42, sy: 0.06, sz: 0.2 }),
      part(G_OCT, LEAF, { x: -0.16, y: 0.72, z: 0.22, ry: -0.5, rz: 0.4, sx: 0.42, sy: 0.06, sz: 0.2 }),
      part(G_SPH, PETAL_LIGHT, { x: -0.1, y: 1.06, sx: 0.32, sy: 0.3, sz: 0.32 }),
      part(G_CONE6, PETAL, { x: -0.1, y: 1.32, sx: 0.14, sy: 0.24, sz: 0.14 }),
      ...[-1, 1].flatMap((s) => [
        part(G_CYL8, STEM, {
          x: mouth.forward - 0.62,
          y: mouth.height - 0.02,
          z: s * mouth.side * 0.7,
          rz: -Math.PI / 2 + 0.3,
          rx: s * 0.4,
          sx: 0.1,
          sy: 0.42,
          sz: 0.1,
        }),
        // Blossom head: a pink bell opening forward with a darker lip
        part(G_BELL, PETAL, {
          x: mouth.forward - 0.34,
          y: mouth.height,
          z: s * mouth.side,
          rz: -Math.PI / 2,
          sx: 0.4,
          sy: 0.4,
          sz: 0.4,
        }),
        part(G_TOR_SM, 0xe0508a, {
          x: mouth.forward - 0.06,
          y: mouth.height,
          z: s * mouth.side,
          ry: Math.PI / 2,
          sx: 0.4,
          sy: 0.4,
          sz: 0.4,
        }),
      ]),
    );
    glow.push(
      ...[-1, 1].map((s) =>
        part(G_SPH, 0xffffff, {
          x: mouth.forward - 0.12,
          y: mouth.height,
          z: s * mouth.side,
          sx: 0.16,
          sy: 0.16,
          sz: 0.16,
        }),
      ),
      part(G_SPH, 0xffffff, { x: -0.1, y: 1.1, sx: 0.14, sy: 0.14, sz: 0.14 }),
    );
  },
  acornLobber(accent, body, glow) {
    // Old tree stump on striding roots, mossy cap and a recoiling branch catapult loaded with an acorn
    body.push(
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4 + Math.PI / 4;
        return part(G_CONE6, BARK, {
          x: Math.cos(a) * 0.6,
          y: 0.2,
          z: Math.sin(a) * 0.6,
          ry: -a,
          rz: -0.62,
          sx: 0.24,
          sy: 0.5,
          sz: 0.24,
        });
      }),
      part(G_CYL8, BARK, { y: 0.56, sx: 1.0, sy: 0.72, sz: 1.0 }),
      part(G_CYL8, 0xd8b884, { y: 0.93, sx: 0.88, sy: 0.04, sz: 0.88 }),
      part(G_TOR_SM, 0xb8925e, { y: 0.95, rx: Math.PI / 2, sx: 0.5, sy: 0.5, sz: 0.5 }),
      part(G_DOME, MOSS, { x: -0.2, y: 0.9, z: 0.18, sx: 0.5, sy: 0.18, sz: 0.44 }),
      part(G_SPH, 0xfff0f4, { x: -0.34, y: 1.02, z: 0.3, sx: 0.08, sy: 0.06, sz: 0.08 }),
      part(G_SPH, 0xffd84a, { x: -0.1, y: 1.0, z: 0.36, sx: 0.07, sy: 0.05, sz: 0.07 }),
      // Catapult branch bent back over the stump with a leaf tuft and acorn cup
      part(G_CYL8, BARK, {
        x: 0.04,
        y: 1.26,
        rz: -0.5,
        sx: 0.16,
        sy: 0.78,
        sz: 0.16,
      }),
      part(G_OCT, LEAF, { x: 0.12, y: 1.4, z: 0.16, ry: -0.6, sx: 0.3, sy: 0.05, sz: 0.16 }),
      part(G_POT, ACORN_CAP, { x: 0.3, y: 1.52, sx: 0.36, sy: 0.16, sz: 0.36 }),
      part(G_SPH, ACORN, { x: 0.3, y: 1.7, sx: 0.3, sy: 0.36, sz: 0.3 }),
      part(G_DOME, ACORN_CAP, { x: 0.3, y: 1.8, sx: 0.32, sy: 0.16, sz: 0.32 }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.5, y: 0.66, z: -0.18, sx: 0.12, sy: 0.14, sz: 0.1 }),
      part(G_SPH, 0xffffff, { x: 0.5, y: 0.66, z: 0.18, sx: 0.12, sy: 0.14, sz: 0.1 }),
      part(G_OCT, 0xffffff, { x: 0.3, y: 1.96, sx: 0.12, sy: 0.16, sz: 0.12 }),
    );
  },
  hiveBalloon(accent, body, glow) {
    // Patchwork pink balloon carrying a straw skep beehive; honey glows from the hive mouth
    body.push(
      part(G_SPH, BALLOON, { y: 1.66, sx: 1.3, sy: 1.08, sz: 1.3 }),
      part(G_TOR_SM, CREAM, { y: 1.66, rx: Math.PI / 2, sx: 1.22, sy: 1.22, sz: 0.6 }),
      part(G_TOR_SM, CREAM, { y: 1.66, rz: Math.PI / 2, sx: 1.0, sy: 1.22, sz: 1.22 }),
      part(G_SPH, 0xffd0e0, { x: 0.3, y: 1.98, z: -0.3, sx: 0.44, sy: 0.36, sz: 0.44 }),
      part(G_CONE6, BALLOON, { y: 1.06, rx: Math.PI, sx: 0.4, sy: 0.26, sz: 0.4 }),
      ...[
        [0.22, 0.22],
        [0.22, -0.22],
        [-0.22, 0.22],
        [-0.22, -0.22],
      ].map(([x, z]) => part(G_CYL8, ROPE, { x, y: 0.88, z, sx: 0.025, sy: 0.38, sz: 0.025 })),
      // Straw skep: stacked coils
      part(G_BELL, STRAW, { y: 0.24, rx: Math.PI, sx: 0.86, sy: 0.5, sz: 0.86 }),
      part(G_TOR_SM, 0xc8963e, { y: 0.32, rx: Math.PI / 2, sx: 0.7, sy: 0.7, sz: 0.7 }),
      part(G_TOR_SM, 0xc8963e, { y: 0.5, rx: Math.PI / 2, sx: 0.56, sy: 0.56, sz: 0.56 }),
      part(G_TOR_SM, 0xc8963e, { y: 0.66, rx: Math.PI / 2, sx: 0.38, sy: 0.38, sz: 0.38 }),
      part(G_BOX, BARK, { y: 0.7, sx: 0.7, sy: 0.05, sz: 0.06 }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.36, y: 0.2, sx: 0.12, sy: 0.16, sz: 0.24 }),
      part(G_BUG, 0xffffff, { x: 0.0, y: -0.06, rx: Math.PI, sx: 0.12, sy: 0.18, sz: 0.12 }),
      part(G_OCT, 0xffffff, { y: 2.84, sx: 0.18, sy: 0.18, sz: 0.18 }),
    );
  },
  wildBoar(accent, body, glow) {
    // Low-slung forged-iron & bronze boar-ram chariot with spinning brass drive-wheels, tusks & twin exhaust bells
    body.push(
      part(G_CONE6, IVORY, { x: 0.34, y: 0.52, rz: -Math.PI / 2, sx: 0.92, sy: 1.18, sz: 1.04 }),
      part(G_DOME, BRONZE, { x: -0.22, y: 0.32, sx: 0.96, sy: 0.64, sz: 1.02 }),
      part(G_CYL8, IRON, {
        x: 0.16,
        y: 0.26,
        z: -0.58,
        rx: Math.PI / 2,
        sx: 0.52,
        sy: 0.16,
        sz: 0.52,
      }),
      part(G_BOX, BRASS, { x: 0.16, y: 0.26, z: -0.66, sx: 0.44, sy: 0.08, sz: 0.05 }),
      part(G_CYL8, IRON, {
        x: 0.16,
        y: 0.26,
        z: 0.58,
        rx: Math.PI / 2,
        sx: 0.52,
        sy: 0.16,
        sz: 0.52,
      }),
      part(G_BOX, BRASS, { x: 0.16, y: 0.26, z: 0.66, sx: 0.44, sy: 0.08, sz: 0.05 }),
      part(G_CYL8, BRASS, {
        x: -0.38,
        y: 0.24,
        z: -0.58,
        rx: Math.PI / 2,
        sx: 0.48,
        sy: 0.16,
        sz: 0.48,
      }),
      part(G_BOX, IRON, { x: -0.38, y: 0.24, z: -0.66, sx: 0.4, sy: 0.08, sz: 0.05 }),
      part(G_CYL8, BRASS, {
        x: -0.38,
        y: 0.24,
        z: 0.58,
        rx: Math.PI / 2,
        sx: 0.48,
        sy: 0.16,
        sz: 0.48,
      }),
      part(G_BOX, IRON, { x: -0.38, y: 0.24, z: 0.66, sx: 0.4, sy: 0.08, sz: 0.05 }),
      part(G_CONE6, BRASS, { x: 0.76, y: 0.46, z: -0.4, ry: -0.22, rz: -1.42, sx: 0.18, sy: 0.58, sz: 0.18 }),
      part(G_CONE6, BRASS, { x: 0.76, y: 0.46, z: 0.4, ry: 0.22, rz: -1.42, sx: 0.18, sy: 0.58, sz: 0.18 }),
      part(G_BELL, COPPER, {
        x: -0.58,
        y: 0.52,
        z: -0.26,
        rz: Math.PI / 2,
        sx: 0.28,
        sy: 0.28,
        sz: 0.28,
      }),
      part(G_BELL, COPPER, {
        x: -0.58,
        y: 0.52,
        z: 0.26,
        rz: Math.PI / 2,
        sx: 0.28,
        sy: 0.28,
        sz: 0.28,
      }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: -0.78, y: 0.52, sx: 0.12, sy: 0.24, sz: 0.62 }),
      part(G_OCT, 0xffffff, { x: 0.58, y: 0.72, sx: 0.24, sy: 0.22, sz: 0.28 }),
    );
  },
  burrowMole(accent, body, glow) {
    // Stout bronze-and-iron mole-engine with GPU-spinning spiral brass auger cone, counter-rotating collar & roller treads
    body.push(
      part(G_POT, BRONZE, { x: -0.56, y: 0.56, rz: -Math.PI / 2, sx: 0.92, sy: 0.86, sz: 0.92 }),
      part(G_BEV, IRON, { x: -0.18, y: 0.22, z: -0.5, sx: 0.88, sy: 0.24, sz: 0.22 }),
      part(G_BEV, IRON, { x: -0.18, y: 0.22, z: 0.5, sx: 0.88, sy: 0.24, sz: 0.22 }),
      // Rolling bronze tread wheels along both tracks
      ...[-0.44, -0.18, 0.08].flatMap((tx) => [
        part(G_CYL6, BRASS, { x: tx, y: 0.14, z: -0.5, rx: Math.PI / 2, sx: 0.22, sy: 0.26, sz: 0.22 }),
        part(G_CYL6, BRASS, { x: tx, y: 0.14, z: 0.5, rx: Math.PI / 2, sx: 0.22, sy: 0.26, sz: 0.22 }),
      ]),
      part(G_DOME, IVORY, { x: -0.18, y: 0.88, sx: 0.58, sy: 0.28, sz: 0.62 }),
      part(G_DRILL, BRASS, {
        x: 0.18,
        y: 0.56,
        rz: -Math.PI / 2,
        sx: 0.9,
        sy: 1.08,
        sz: 0.9,
      }),
      part(G_TOR_SM, COPPER, {
        x: 0.2,
        y: 0.56,
        ry: Math.PI / 2,
        sx: 0.94,
        sy: 0.94,
        sz: 0.94,
      }),
      part(G_OCT, BRASS, { x: 0.34, y: 0.92, sx: 0.16, sy: 0.12, sz: 0.12 }),
      part(G_OCT, BRASS, { x: 0.34, y: 0.2, sx: 0.16, sy: 0.12, sz: 0.12 }),
    );
    glow.push(
      part(G_TOR_SM, 0xffffff, {
        x: 0.52,
        y: 0.56,
        ry: Math.PI / 2,
        sx: 0.62,
        sy: 0.62,
        sz: 0.62,
      }),
      part(G_OCT, 0xffffff, { x: -0.18, y: 1.16, sx: 0.24, sy: 0.18, sz: 0.28 }),
    );
  },
  frostSkater(accent, body, glow) {
    // Snow Ridge crystalline blade-skater with twin cobalt glacier runners, ice cowl & frost-plume cape
    body.push(
      part(G_BEV, 0x244970, { x: 0.02, y: 0.12, z: -0.36, sx: 1.18, sy: 0.12, sz: 0.15 }),
      part(G_BEV, 0x244970, { x: 0.02, y: 0.12, z: 0.36, sx: 1.18, sy: 0.12, sz: 0.15 }),
      part(G_CONE6, 0x244970, { x: 0.64, y: 0.2, z: -0.36, rz: -0.95, sx: 0.13, sy: 0.28, sz: 0.13 }),
      part(G_CONE6, 0x244970, { x: 0.64, y: 0.2, z: 0.36, rz: -0.95, sx: 0.13, sy: 0.28, sz: 0.13 }),
      part(G_ROBE, NAVY_ROBE, { x: -0.04, y: 0.62, sx: 0.68, sy: 0.78, sz: 0.64 }),
      part(G_TOR_SM, accent, { x: 0.08, y: 0.96, rx: Math.PI / 2, sx: 0.62, sy: 0.62, sz: 0.62 }),
      part(G_OCT, accent, { x: 0.14, y: 0.84, sx: 0.54, sy: 0.46, sz: 0.48 }),
      part(G_HOOD, IVORY, { x: 0.2, y: 1.16, sx: 0.44, sy: 0.44, sz: 0.44 }),
      part(G_CONE6, 0x2c5c8a, { x: -0.44, y: 0.98, z: -0.14, rz: 0.72, sx: 0.22, sy: 0.72, sz: 0.22 }),
      part(G_CONE6, accent, { x: -0.44, y: 0.98, z: 0.14, rz: 0.72, sx: 0.22, sy: 0.72, sz: 0.22 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.44, y: 1.08, sx: 0.17, sy: 0.17, sz: 0.22 }),
      part(G_BEV, 0xffffff, { x: 0.14, y: 0.15, z: -0.36, sx: 0.82, sy: 0.07, sz: 0.07 }),
      part(G_BEV, 0xffffff, { x: 0.14, y: 0.15, z: 0.36, sx: 0.82, sy: 0.07, sz: 0.07 }),
    );
  },
  crystalTower(accent, body, glow) {
    // Three floating glacier shards feed a raised ice prism.
    body.push(
      part(sculptedCrystal(0.64, 1.95, 0.64, 821), 0x466481, { y: 0.26 }),
      part(G_CONE6, BRASS, { y: 2.12, sx: 0.42, sy: 0.46, sz: 0.42 }),
      part(G_CONE6, BRASS, { y: 0.24, rx: Math.PI, sx: 0.36, sy: 0.38, sz: 0.36 }),
      // Three distinct floating vertical obelisk pillars arranged around the spire
      ...Array.from({ length: 3 }, (_, i) => {
        const a = (i * TAU) / 3 + Math.PI / 6;
        return part(G_OCT, 0x9ce3ec, {
          x: Math.cos(a) * 0.54,
          y: 1.14,
          z: Math.sin(a) * 0.54,
          ry: -a,
          rx: 0.24,
          sx: 0.34,
          sy: 1.48,
          sz: 0.31,
        });
      }),
      ...Array.from({ length: 3 }, (_, i) => {
        const a = (i * TAU) / 3 + Math.PI / 6;
        return part(G_CONE6, BRASS, {
          x: Math.cos(a) * 0.54,
          y: 1.98,
          z: Math.sin(a) * 0.54,
          sx: 0.18,
          sy: 0.26,
          sz: 0.18,
        });
      }),
      part(G_TOR_SM, BRASS, { y: 0.68, rx: Math.PI / 2, sx: 1.04, sy: 1.04, sz: 1.04 }),
      part(G_BEV, 0x70547f, { x: 0.28, y: 1.26, rz: -0.22, sx: 0.19, sy: 0.82, sz: 0.57 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.41, y: 1.15, rz: -0.22, sx: 0.21, sy: 0.36, sz: 0.28 }),
      part(G_OCT, 0xffffff, { x: 0.48, y: 1.48, rz: -0.22, sx: 0.22, sy: 0.42, sz: 0.28 }),
      part(G_OCT, 0xffffff, { y: 2.48, sx: 0.22, sy: 0.34, sz: 0.31 }),
    );
  },
  shieldGuard(accent, body, glow) {
    // Wide crescent-tower-shield paladin golem with marching greaves & riveted 3-panel porcelain-and-brass tower shield
    body.push(
      part(G_DOME, IRON, { x: -0.1, y: 0.0, z: -0.34, sx: 0.46, sy: 0.34, sz: 0.34 }),
      part(G_DOME, IRON, { x: -0.1, y: 0.0, z: 0.34, sx: 0.46, sy: 0.34, sz: 0.34 }),
      part(G_ROBE, BRONZE, { x: -0.1, y: 0.3, sx: 0.92, sy: 1.04, sz: 1.04 }),
      part(G_DOME, IVORY, { x: -0.06, y: 1.32, sx: 0.56, sy: 0.34, sz: 0.58 }),
      part(G_BEV, BRASS, { x: -0.06, y: 1.64, sx: 0.38, sy: 0.16, sz: 0.12 }),
      part(G_BEV, IVORY, { x: 0.6, y: 0.78, sx: 0.22, sy: 1.34, sz: 0.88 }),
      part(G_BEV, BRONZE, {
        x: 0.46,
        y: 0.78,
        z: -0.62,
        ry: 0.42,
        sx: 0.2,
        sy: 1.24,
        sz: 0.56,
      }),
      part(G_BEV, BRONZE, {
        x: 0.46,
        y: 0.78,
        z: 0.62,
        ry: -0.42,
        sx: 0.2,
        sy: 1.24,
        sz: 0.56,
      }),
      part(G_OCT, BRASS, { x: 0.74, y: 0.78, sx: 0.2, sy: 0.62, sz: 0.48 }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: 0.78, y: 0.78, sx: 0.08, sy: 1.04, sz: 0.14 }),
      part(G_BOX, 0xffffff, { x: 0.22, y: 1.44, sx: 0.14, sy: 0.12, sz: 0.44 }),
    );
  },
  watchTower(accent, body, glow) {
    const mouth = { forward: 1.16, side: 0.24, height: 0.88 };
    // Carved stone-and-brass clockwork watchtower with spinning gear-ring & GPU-recoiling twin long cannons
    body.push(
      part(G_ROBE, NAVY_ROBE, { y: 0.0, sx: 1.26, sy: 0.64, sz: 1.26 }),
      part(G_TOR_SM, BRASS, { y: 0.64, rx: Math.PI / 2, sx: 1.06, sy: 1.06, sz: 1.06 }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4;
        return part(G_OCT, COPPER, {
          x: Math.cos(a) * 0.56,
          y: 0.64,
          z: Math.sin(a) * 0.56,
          sx: 0.14,
          sy: 0.12,
          sz: 0.14,
        });
      }),
      part(G_DOME, IVORY, { y: 0.64, sx: 0.88, sy: 0.62, sz: 0.88 }),
      part(G_CYL6, IRON, {
        x: 0.64,
        y: 0.88,
        z: -0.24,
        rz: Math.PI / 2,
        sx: 0.17,
        sy: 0.96,
        sz: 0.17,
      }),
      part(G_CYL6, IRON, {
        x: 0.64,
        y: 0.88,
        z: 0.24,
        rz: Math.PI / 2,
        sx: 0.17,
        sy: 0.96,
        sz: 0.17,
      }),
      part(G_BELL, BRASS, {
        x: mouth.forward - 0.24,
        y: mouth.height,
        z: -mouth.side,
        rz: -Math.PI / 2,
        sx: 0.28,
        sy: 0.24,
        sz: 0.28,
      }),
      part(G_BELL, BRASS, {
        x: mouth.forward - 0.24,
        y: mouth.height,
        z: mouth.side,
        rz: -Math.PI / 2,
        sx: 0.28,
        sy: 0.24,
        sz: 0.28,
      }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: 0.44, y: 0.98, sx: 0.12, sy: 0.14, sz: 0.52 }),
      part(G_OCT, 0xffffff, { y: 1.44, sx: 0.24, sy: 0.28, sz: 0.24 }),
    );
  },
};

export const CREATURE_MODELS = Object.keys(BUILDERS);

const cache = new Map();
/** { body, glow } merged geometries for one of the hand-built folk. */
export function creatureGeometry(type) {
  let g = cache.get(type);
  if (g) return g;
  const body = [],
    glow = [];
  BUILDERS[type](ACCENT[type], body, glow);
  g = { body: mergeGeometries(body), glow: mergeGeometries(glow) };
  cache.set(type, g);
  return g;
}
