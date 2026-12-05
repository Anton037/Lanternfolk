// Blossom Meadow enemy models: each pushes its parts onto body (lit) and glow (emissive).
// A spring orchard cast of storybook critters: bumblebees, hedgehogs, walking snapdragons,
// acorn-flinging tree stumps and patchwork hive balloons.
import { part, G_BUG, G_TOR_SM, G_DOME, G_OCT, G_CONE6, G_SPH, G_BOX, G_POT, G_CYL8, G_BELL, CREAM } from "../kit.js";
import { TAU } from "../../../core/util.js";
import { radialStrideMode } from "../../../engine/geometry.js";
import { ENEMY_MUZZLES } from "../../../data/combat-effects.js";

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

export const MEADOW_ENEMIES = {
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
          anim: [2, 0.2, 0.22, i * Math.PI],
        }),
        part(G_SPH, BEE_DARK, {
          x: -0.22,
          y: 0.07,
          z: s * 0.22,
          sx: 0.18,
          sy: 0.14,
          sz: 0.16,
          anim: [2, 0.2, -0.22, (1 - i) * Math.PI],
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
    const muzzle = ENEMY_MUZZLES.snapdragon;
    // Walking snapdragon: leaf feet, twin green stems and two snapping pink blossom mouths
    body.push(
      part(G_OCT, LEAF, { x: 0.06, y: 0.05, z: -0.22, sx: 0.46, sy: 0.08, sz: 0.24, anim: [2, 0.3, 0.06, 0.0] }),
      part(G_OCT, LEAF, { x: 0.06, y: 0.05, z: 0.22, sx: 0.46, sy: 0.08, sz: 0.24, anim: [2, 0.3, 0.06, Math.PI] }),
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
          x: muzzle.forward - 0.62,
          y: muzzle.height - 0.02,
          z: s * muzzle.side * 0.7,
          rz: -Math.PI / 2 + 0.3,
          rx: s * 0.4,
          sx: 0.1,
          sy: 0.42,
          sz: 0.1,
        }),
        // Blossom head: a pink bell opening forward with a darker lip
        part(G_BELL, PETAL, {
          x: muzzle.forward - 0.34,
          y: muzzle.height,
          z: s * muzzle.side,
          rz: -Math.PI / 2,
          sx: 0.4,
          sy: 0.4,
          sz: 0.4,
          anim: [4, muzzle.height, muzzle.forward - 0.34, 0.0],
        }),
        part(G_TOR_SM, 0xe0508a, {
          x: muzzle.forward - 0.06,
          y: muzzle.height,
          z: s * muzzle.side,
          ry: Math.PI / 2,
          sx: 0.4,
          sy: 0.4,
          sz: 0.4,
          anim: [4, muzzle.height, muzzle.forward - 0.06, 0.0],
        }),
      ]),
    );
    glow.push(
      ...[-1, 1].map((s) =>
        part(G_SPH, 0xffffff, {
          x: muzzle.forward - 0.12,
          y: muzzle.height,
          z: s * muzzle.side,
          sx: 0.16,
          sy: 0.16,
          sz: 0.16,
          anim: [4, muzzle.height, muzzle.forward - 0.12, 0.0],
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
          anim: [radialStrideMode(a), 0.34, 0.4, (i % 2) * Math.PI],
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
        anim: [4, 0.96, 0.04, 0.0],
      }),
      part(G_OCT, LEAF, { x: 0.12, y: 1.4, z: 0.16, ry: -0.6, sx: 0.3, sy: 0.05, sz: 0.16, anim: [4, 1.4, 0.12, 0.0] }),
      part(G_POT, ACORN_CAP, { x: 0.3, y: 1.52, sx: 0.36, sy: 0.16, sz: 0.36, anim: [4, 1.56, 0.3, 0.0] }),
      part(G_SPH, ACORN, { x: 0.3, y: 1.7, sx: 0.3, sy: 0.36, sz: 0.3, anim: [4, 1.7, 0.3, 0.0] }),
      part(G_DOME, ACORN_CAP, { x: 0.3, y: 1.8, sx: 0.32, sy: 0.16, sz: 0.32, anim: [4, 1.8, 0.3, 0.0] }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.5, y: 0.66, z: -0.18, sx: 0.12, sy: 0.14, sz: 0.1 }),
      part(G_SPH, 0xffffff, { x: 0.5, y: 0.66, z: 0.18, sx: 0.12, sy: 0.14, sz: 0.1 }),
      part(G_OCT, 0xffffff, { x: 0.3, y: 1.96, sx: 0.12, sy: 0.16, sz: 0.12, anim: [4, 1.96, 0.3, 0.0] }),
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
      part(G_BELL, STRAW, { y: 0.24, rx: Math.PI, sx: 0.86, sy: 0.5, sz: 0.86, anim: [4, 0.5, 0.0, -1.5] }),
      part(G_TOR_SM, 0xc8963e, { y: 0.32, rx: Math.PI / 2, sx: 0.7, sy: 0.7, sz: 0.7, anim: [4, 0.5, 0.0, -1.5] }),
      part(G_TOR_SM, 0xc8963e, { y: 0.5, rx: Math.PI / 2, sx: 0.56, sy: 0.56, sz: 0.56, anim: [4, 0.5, 0.0, -1.5] }),
      part(G_TOR_SM, 0xc8963e, { y: 0.66, rx: Math.PI / 2, sx: 0.38, sy: 0.38, sz: 0.38, anim: [4, 0.5, 0.0, -1.5] }),
      part(G_BOX, BARK, { y: 0.7, sx: 0.7, sy: 0.05, sz: 0.06 }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.36, y: 0.2, sx: 0.12, sy: 0.16, sz: 0.24, anim: [4, 0.2, 0.36, -1.5] }),
      part(G_BUG, 0xffffff, { x: 0.0, y: -0.06, rx: Math.PI, sx: 0.12, sy: 0.18, sz: 0.12 }),
      part(G_OCT, 0xffffff, { y: 2.84, sx: 0.18, sy: 0.18, sz: 0.18, anim: [3, 2.84, 0.0, 1.2] }),
    );
  },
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
        anim: [1, 0.82, -0.14, 0.0],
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
        anim: [1, 0.82, 0.14, 0.0],
      }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.42, y: 0.62, z: -0.12, sx: 0.08, sy: 0.08, sz: 0.08 }),
      part(G_SPH, 0xffffff, { x: 0.42, y: 0.62, z: 0.12, sx: 0.08, sy: 0.08, sz: 0.08 }),
      part(G_SPH, 0xffffff, { x: -0.02, y: 0.3, sx: 0.18, sy: 0.14, sz: 0.18 }),
      part(G_OCT, 0xffffff, { x: 0.46, y: 0.98, sx: 0.06, sy: 0.06, sz: 0.06 }),
    );
  },
};
