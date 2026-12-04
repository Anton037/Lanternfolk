// Ember Hill enemy models: each pushes its parts onto body (lit) and glow (emissive).
import {
  part,
  G_TOR_SM,
  BRASS,
  G_DOME,
  CHITIN_DARK,
  G_OCT,
  G_CONE6,
  G_SPH,
  G_CYL6,
  G_ROBE,
  IRON,
  G_BEV,
  G_BOX,
  G_POT,
  COPPER,
  G_HOOD,
  VERMILION,
} from "../kit.js";
import { TAU } from "../../../core/util.js";
import { radialStrideMode } from "../../../engine/geometry.js";

export const EMBERHILL_ENEMIES = {
  ironGolem(accent, body, glow) {
    // Forged dark-iron siege ram with hammered-bronze plates and a glowing furnace slit.
    body.push(
      part(G_DOME, IRON, { x: 0.04, y: 0.0, z: -0.42, sx: 0.56, sy: 0.42, sz: 0.44, anim: [2, 0.48, 0.04, 0.0] }),
      part(G_DOME, IRON, { x: 0.04, y: 0.0, z: 0.42, sx: 0.56, sy: 0.42, sz: 0.44, anim: [2, 0.48, 0.04, Math.PI] }),
      part(G_POT, 0x45403d, { x: 0.04, y: 0.36, sx: 1.24, sy: 1.02, sz: 1.44 }),
      part(G_TOR_SM, BRASS, { x: 0.04, y: 0.78, rx: Math.PI / 2, sx: 1.28, sy: 1.38, sz: 1.28 }),
      part(G_DOME, 0x8a6a44, { x: 0.12, y: 1.08, z: -0.76, rx: 0.32, sx: 0.82, sy: 0.5, sz: 0.56 }),
      part(G_DOME, 0x8a6a44, { x: 0.12, y: 1.08, z: 0.76, rx: -0.32, sx: 0.82, sy: 0.5, sz: 0.56 }),
      part(G_BEV, IRON, { x: 0.48, y: 0.64, z: -0.78, sx: 0.54, sy: 0.5, sz: 0.4, anim: [2, 1.08, 0.12, Math.PI] }),
      part(G_BEV, IRON, { x: 0.48, y: 0.64, z: 0.78, sx: 0.54, sy: 0.5, sz: 0.4, anim: [2, 1.08, 0.12, 0.0] }),
      part(G_BEV, BRASS, { x: 0.33, y: 1.4, rz: -0.25, sx: 1.12, sy: 0.38, sz: 0.85 }),
      part(G_BEV, 0x5e4c3c, { x: 0.56, y: 1.52, rz: -0.25, sx: 1.06, sy: 0.16, sz: 0.91 }),
      part(G_OCT, 0x8a6a44, { x: -0.32, y: 1.53, sx: 0.61, sy: 0.51, sz: 0.69 }),
      // Accent-coloured rivet band keeps the enemy's identity colour without painting the whole hull.
      part(G_TOR_SM, accent, { x: 0.04, y: 0.42, rx: Math.PI / 2, sx: 1.3, sy: 1.5, sz: 0.32 }),
    );
    glow.push(part(G_BEV, 0xffffff, { x: 0.7, y: 0.9, sx: 0.06, sy: 0.12, sz: 0.62 }));
  },
  firePot(accent, body, glow) {
    // Round pot-bellied copper kettle-bomb with throbbing furnace belly, GPU-spinning wind-up key & scurrying feet
    body.push(
      part(G_POT, COPPER, { y: 0.22, sx: 1.02, sy: 0.96, sz: 1.02, anim: [4, 0.68, 0, -1.4] }),
      part(G_TOR_SM, IRON, { y: 0.68, rx: Math.PI / 2, sx: 1.08, sy: 1.08, sz: 1.08 }),
      part(G_CYL6, VERMILION, { y: 1.16, sx: 0.46, sy: 0.14, sz: 0.46 }),
      part(G_DOME, IRON, { x: 0.08, y: 0.0, z: -0.36, sx: 0.32, sy: 0.24, sz: 0.26, anim: [2, 0.24, 0.08, 0.0] }),
      part(G_DOME, IRON, { x: 0.08, y: 0.0, z: 0.36, sx: 0.32, sy: 0.24, sz: 0.26, anim: [2, 0.24, 0.08, Math.PI] }),
      // Wind-up brass key on back spinning around X-axis
      part(G_CYL6, BRASS, {
        x: -0.52,
        y: 0.72,
        rz: Math.PI / 2,
        sx: 0.1,
        sy: 0.24,
        sz: 0.1,
        anim: [5, 0.72, 0.0, 9.5],
      }),
      part(G_TOR_SM, BRASS, { x: -0.66, y: 0.72, z: -0.14, sx: 0.26, sy: 0.26, sz: 0.26, anim: [5, 0.72, 0.0, 9.5] }),
      part(G_TOR_SM, BRASS, { x: -0.66, y: 0.72, z: 0.14, sx: 0.26, sy: 0.26, sz: 0.26, anim: [5, 0.72, 0.0, 9.5] }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.18, y: 0.68, sx: 0.68, sy: 0.64, sz: 0.68, anim: [4, 0.68, 0.18, -1.4] }),
      part(G_OCT, 0xffffff, { y: 1.36, sx: 0.34, sy: 0.4, sz: 0.34 }),
    );
  },
  mineCart(accent, body, glow) {
    // Round copper-and-vermilion clockwork turtle-kettle with pulsing ordnance dome, exhaust chimney & 4 crab legs
    body.push(
      part(G_DOME, VERMILION, { y: 0.18, sx: 1.06, sy: 0.56, sz: 1.06 }),
      part(G_TOR_SM, COPPER, { y: 0.48, rx: Math.PI / 2, sx: 1.0, sy: 1.0, sz: 1.0 }),
      part(G_CYL6, BRASS, { x: -0.36, y: 0.68, rz: 0.28, sx: 0.14, sy: 0.28, sz: 0.14 }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4 + Math.PI / 4;
        return [
          part(G_SPH, BRASS, {
            x: Math.cos(a) * 0.48,
            y: 0.3,
            z: Math.sin(a) * 0.48,
            sx: 0.16,
            sy: 0.16,
            sz: 0.16,
          }),
          part(G_CONE6, IRON, {
            x: Math.cos(a) * 0.58,
            y: 0.16,
            z: Math.sin(a) * 0.58,
            ry: -a,
            rz: -0.55,
            sx: 0.16,
            sy: 0.36,
            sz: 0.16,
            anim: [radialStrideMode(a), 0.28, 0.42, (i % 2) * Math.PI],
          }),
        ];
      }).flat(),
      part(G_BEV, BRASS, { x: 0.46, y: 0.42, sx: 0.2, sy: 0.18, sz: 0.36 }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { y: 0.78, sx: 0.48, sy: 0.36, sz: 0.48, anim: [4, 0.72, 0, -1.8] }),
      part(G_BOX, 0xffffff, { x: 0.56, y: 0.42, sx: 0.08, sy: 0.1, sz: 0.24 }),
    );
  },
  bombMaker(accent, body, glow) {
    // A low vermilion carrier with staggered powder kegs and a forward brass scoop.
    body.push(
      ...[-1, 1].flatMap((side) =>
        [-1, 1].map((end) =>
          part(G_BEV, IRON, {
            x: end * 0.28,
            y: 0.16,
            z: side * 0.39,
            sx: 0.32,
            sy: 0.32,
            sz: 0.22,
            anim: [2, 0.29, end * 0.28, side === end ? 0 : Math.PI],
          }),
        ),
      ),
      part(G_BEV, VERMILION, { x: -0.04, y: 0.44, sx: 1.0, sy: 0.43, sz: 0.83 }),
      part(G_BEV, BRASS, { x: 0.48, y: 0.46, rz: -0.22, sx: 0.38, sy: 0.23, sz: 0.71 }),
      part(G_POT, COPPER, { x: -0.18, y: 0.55, z: -0.24, sx: 0.49, sy: 0.56, sz: 0.48 }),
      part(G_POT, COPPER, { x: -0.25, y: 0.55, z: 0.24, sx: 0.44, sy: 0.39, sz: 0.43 }),
      part(G_TOR_SM, IRON, { x: -0.18, y: 1.09, z: -0.24, rx: Math.PI / 2, sx: 0.29, sy: 0.29, sz: 0.26 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, {
        x: -0.18,
        y: 1.18,
        z: -0.24,
        sx: 0.18,
        sy: 0.2,
        sz: 0.18,
        anim: [4, 1.1, -0.18, -1.0],
      }),
      part(G_OCT, 0xffffff, {
        x: -0.25,
        y: 0.97,
        z: 0.24,
        sx: 0.18,
        sy: 0.2,
        sz: 0.18,
        anim: [4, 0.94, -0.25, -2.5],
      }),
    );
  },
  cinderSlinger(accent, body, glow) {
    // Ember Hill soot-robed forge skirmisher with hammered copper pauldrons, brass collar & molten brazier sling
    body.push(
      part(G_ROBE, IRON, { x: 0, y: 0.52, sx: 0.72, sy: 0.9, sz: 0.72, anim: [4, 0.52, 0, -0.7] }),
      part(G_TOR_SM, BRASS, { x: 0, y: 0.98, rx: Math.PI / 2, sx: 0.7, sy: 0.7, sz: 0.7 }),
      part(G_DOME, COPPER, { x: -0.02, y: 0.96, z: -0.42, rx: -0.35, sx: 0.34, sy: 0.26, sz: 0.34 }),
      part(G_DOME, COPPER, { x: -0.02, y: 0.96, z: 0.42, rx: 0.35, sx: 0.34, sy: 0.26, sz: 0.34 }),
      part(G_HOOD, CHITIN_DARK, { x: 0.04, y: 1.26, sx: 0.5, sy: 0.52, sz: 0.5 }),
      part(G_TOR_SM, COPPER, { x: 0.16, y: 1.22, ry: Math.PI / 2, sx: 0.44, sy: 0.44, sz: 0.44 }),
      part(G_POT, COPPER, { x: 0.48, y: 0.86, z: 0.36, sx: 0.38, sy: 0.38, sz: 0.38, anim: [4, 0.86, 0, 0.0] }),
      part(G_CYL6, BRASS, {
        x: 0.64,
        y: 0.88,
        z: 0.36,
        rz: Math.PI / 2,
        sx: 0.16,
        sy: 0.48,
        sz: 0.16,
        anim: [4, 0.86, 0, 0.0],
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.28, y: 1.2, sx: 0.18, sy: 0.15, sz: 0.28 }),
      part(G_OCT, 0xffffff, { x: 0.32, y: 0.78, sx: 0.16, sy: 0.16, sz: 0.18 }),
      part(G_SPH, 0xffffff, { x: 0.82, y: 0.88, z: 0.36, sx: 0.26, sy: 0.26, sz: 0.26, anim: [4, 0.86, 0, 0.0] }),
    );
  },
};
