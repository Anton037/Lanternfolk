// Storm Court enemy models: each pushes its parts onto body (lit) and glow (emissive).
import {
  part,
  G_BUG,
  G_TOR_SM,
  G_DOME,
  G_OCT,
  G_CONE6,
  G_SPH,
  G_ROBE,
  IRON,
  G_BOX,
  G_POT,
  G_CYL8,
  COPPER,
  G_HOOD,
  NAVY_ROBE,
} from "../kit.js";
import { TAU } from "../../../core/util.js";
import { radialStrideMode } from "../../../engine/geometry.js";
import { ENEMY_MUZZLES } from "../../../data/combat-effects.js";

export const STORMCOURT_ENEMIES = {
  coilWalker(accent, body, glow) {
    // Storm Court armored coil-walker with dark storm-slate chassis, hammered copper induction rings & arc gauntlets
    body.push(
      part(G_DOME, IRON, { x: 0.04, y: 0.0, z: -0.22, sx: 0.34, sy: 0.28, sz: 0.26, anim: [2, 0.34, 0.04, 0.0] }),
      part(G_DOME, IRON, { x: 0.04, y: 0.0, z: 0.22, sx: 0.34, sy: 0.28, sz: 0.26, anim: [2, 0.34, 0.04, Math.PI] }),
      part(G_ROBE, NAVY_ROBE, { y: 0.26, sx: 0.7, sy: 0.64, sz: 0.96 }),
      part(G_DOME, 0x26384d, { x: 0.06, y: 0.57, sx: 0.73, sy: 0.54, sz: 0.8 }),
      part(G_TOR_SM, COPPER, { x: 0.04, y: 0.6, rx: Math.PI / 2, sx: 0.76, sy: 0.76, sz: 0.76 }),
      part(G_TOR_SM, COPPER, { x: 0.04, y: 0.76, rx: Math.PI / 2, sx: 0.68, sy: 0.68, sz: 0.68 }),
      part(G_DOME, 0x26384d, { x: 0.02, y: 0.78, z: -0.44, rx: 0.28, sx: 0.4, sy: 0.28, sz: 0.34 }),
      part(G_DOME, 0x26384d, { x: 0.02, y: 0.78, z: 0.44, rx: -0.28, sx: 0.4, sy: 0.28, sz: 0.34 }),
      part(G_OCT, COPPER, {
        x: 0.22,
        y: 0.56,
        z: -0.46,
        sx: 0.44,
        sy: 0.39,
        sz: 0.27,
        anim: [2, 0.78, 0.02, Math.PI],
      }),
      part(G_OCT, COPPER, { x: 0.22, y: 0.56, z: 0.46, sx: 0.44, sy: 0.39, sz: 0.27, anim: [2, 0.78, 0.02, 0.0] }),
      part(G_DOME, NAVY_ROBE, { x: 0.08, y: 1.0, sx: 0.48, sy: 0.34, sz: 0.46 }),
      part(G_CONE6, COPPER, { x: 0.04, y: 1.32, sx: 0.14, sy: 0.36, sz: 0.14 }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: 0.32, y: 1.08, sx: 0.12, sy: 0.1, sz: 0.34 }),
      part(G_OCT, 0xffffff, { x: 0.04, y: 1.52, sx: 0.12, sy: 0.16, sz: 0.12 }),
      part(G_OCT, 0xffffff, { x: -0.34, y: 0.78, sx: 0.16, sy: 0.2, sz: 0.2 }),
    );
  },
  voltGunner(accent, body, glow) {
    const muzzle = ENEMY_MUZZLES.voltGunner;
    // Storm Court volt-gunner in dark storm-slate cowl with copper capacitor pack & twin coil-ringed rail barrels
    body.push(
      part(G_DOME, IRON, { x: 0.04, y: 0.0, z: -0.2, sx: 0.28, sy: 0.22, sz: 0.22, anim: [2, 0.28, 0.04, 0.0] }),
      part(G_DOME, IRON, { x: 0.04, y: 0.0, z: 0.2, sx: 0.28, sy: 0.22, sz: 0.22, anim: [2, 0.28, 0.04, Math.PI] }),
      part(G_ROBE, NAVY_ROBE, { y: 0.06, sx: 0.78, sy: 0.94, sz: 0.84 }),
      part(G_HOOD, 0x26384d, { x: -0.06, y: 0.96, rz: 0.38, sx: 0.54, sy: 0.56, sz: 0.54 }),
      part(G_POT, COPPER, { x: -0.34, y: 0.68, sx: 0.34, sy: 0.44, sz: 0.44 }),
      // Left & right storm-coated arms + iron gauntlets bracing twin volt-rail barrels
      part(G_CYL8, NAVY_ROBE, { x: 0.12, y: 0.78, z: -0.36, rz: Math.PI / 2, sx: 0.16, sy: 0.36, sz: 0.16 }),
      part(G_CYL8, NAVY_ROBE, { x: 0.12, y: 0.78, z: 0.36, rz: Math.PI / 2, sx: 0.16, sy: 0.36, sz: 0.16 }),
      part(G_SPH, IRON, { x: 0.28, y: 0.76, z: -0.38, sx: 0.16, sy: 0.15, sz: 0.16 }),
      part(G_SPH, IRON, { x: 0.28, y: 0.76, z: 0.38, sx: 0.16, sy: 0.15, sz: 0.16 }),
      ...[-1, 1].flatMap((s) => [
        part(G_CYL8, 0x2a3f56, {
          x: muzzle.forward - 0.34,
          y: muzzle.height,
          z: s * muzzle.side,
          rz: -Math.PI / 2,
          sx: 0.15,
          sy: 0.64,
          sz: 0.15,
          anim: [4, 0.76, 0.28, 0.0],
        }),
        part(G_TOR_SM, COPPER, {
          x: muzzle.forward - 0.18,
          y: muzzle.height,
          z: s * muzzle.side,
          ry: Math.PI / 2,
          sx: 0.28,
          sy: 0.28,
          sz: 0.28,
          anim: [4, 0.76, 0.28, 0.0],
        }),
        part(G_TOR_SM, COPPER, {
          x: muzzle.forward - 0.42,
          y: muzzle.height,
          z: s * muzzle.side,
          ry: Math.PI / 2,
          sx: 0.3,
          sy: 0.3,
          sz: 0.3,
          anim: [4, 0.76, 0.28, 0.0],
        }),
      ]),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.24, y: 1.14, sx: 0.14, sy: 0.22, sz: 0.18 }),
      part(G_OCT, 0xffffff, {
        x: muzzle.forward,
        y: muzzle.height,
        z: -muzzle.side,
        sx: 0.16,
        sy: 0.16,
        sz: 0.16,
        anim: [4, 0.76, 0.28, 0.0],
      }),
      part(G_OCT, 0xffffff, {
        x: muzzle.forward,
        y: muzzle.height,
        z: muzzle.side,
        sx: 0.16,
        sy: 0.16,
        sz: 0.16,
        anim: [4, 0.76, 0.28, 0.0],
      }),
    );
  },
  thunderMortar(accent, body, glow) {
    // Storm Court spider-mortar with 4 GPU-striding iron legs & recoiling copper-coiled Tesla barrel
    body.push(
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4 + Math.PI / 4;
        return part(G_CONE6, IRON, {
          x: Math.cos(a) * 0.62,
          y: 0.22,
          z: Math.sin(a) * 0.62,
          ry: -a,
          rz: -0.48,
          sx: 0.22,
          sy: 0.5,
          sz: 0.22,
          anim: [radialStrideMode(a), 0.36, 0.4, (i % 2) * Math.PI],
        });
      }),
      part(G_POT, NAVY_ROBE, { y: 0.24, sx: 1.08, sy: 0.58, sz: 1.08 }),
      part(G_CYL8, 0x26384d, {
        x: 0.16,
        y: 1.02,
        rz: -0.44,
        sx: 0.38,
        sy: 0.92,
        sz: 0.38,
        anim: [4, 0.72, 0.08, 0.0],
      }),
      part(G_TOR_SM, COPPER, {
        x: 0.18,
        y: 1.06,
        rz: -0.44,
        rx: Math.PI / 2,
        sx: 0.62,
        sy: 0.62,
        sz: 0.62,
        anim: [4, 1.06, 0.18, 0.0],
      }),
      part(G_TOR_SM, COPPER, {
        x: 0.36,
        y: 1.46,
        rz: -0.44,
        rx: Math.PI / 2,
        sx: 0.66,
        sy: 0.66,
        sz: 0.66,
        anim: [4, 1.46, 0.36, 0.0],
      }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { x: 0.42, y: 1.56, sx: 0.36, sy: 0.34, sz: 0.36, anim: [4, 1.56, 0.42, 0.0] }),
      part(G_BOX, 0xffffff, { x: 0.48, y: 0.64, sx: 0.1, sy: 0.14, sz: 0.38 }),
    );
  },
  stormCarrier(accent, body, glow) {
    // Storm Court armored slate-and-copper dynamo sky-carrier with 4-blade copper airscrews & plasma hangar bay
    body.push(
      part(G_DOME, 0x24364a, { y: 0.76, rx: Math.PI, sx: 1.24, sy: 0.42, sz: 1.32 }),
      part(G_CYL8, NAVY_ROBE, { x: 0.04, y: 1.06, sx: 0.56, sy: 0.52, sz: 0.56, anim: [4, 0.95, 0.04, -1.5] }),
      part(G_TOR_SM, COPPER, {
        x: 0.04,
        y: 1.08,
        rx: Math.PI / 2,
        sx: 0.86,
        sy: 0.86,
        sz: 0.86,
        anim: [4, 0.95, 0.04, -1.5],
      }),
      part(G_DOME, COPPER, { x: -0.06, y: 1.48, sx: 0.78, sy: 0.38, sz: 0.77 }),
      part(G_CONE6, COPPER, { x: 0.78, y: 0.78, rz: -1.35, sx: 0.12, sy: 0.54, sz: 0.12 }),
      part(G_BUG, NAVY_ROBE, { x: -0.56, y: 0.84, z: -0.82, rz: -Math.PI / 2, sx: 0.32, sy: 1.36, sz: 0.34 }),
      part(G_BUG, NAVY_ROBE, { x: -0.56, y: 0.84, z: 0.82, rz: -Math.PI / 2, sx: 0.32, sy: 1.36, sz: 0.34 }),
      part(G_BOX, COPPER, { x: 0.08, y: 0.84, sx: 0.12, sy: 0.08, sz: 1.62 }),
      // Spinning 4-blade copper propellers on both pontoons
      part(G_BOX, COPPER, {
        x: -0.58,
        y: 0.84,
        z: -0.82,
        sx: 0.06,
        sy: 0.52,
        sz: 0.09,
        anim: [5, 0.84, -0.82, 13.0],
      }),
      part(G_BOX, COPPER, {
        x: -0.58,
        y: 0.84,
        z: -0.82,
        sx: 0.06,
        sy: 0.09,
        sz: 0.52,
        anim: [5, 0.84, -0.82, 13.0],
      }),
      part(G_BOX, COPPER, { x: -0.58, y: 0.84, z: 0.82, sx: 0.06, sy: 0.52, sz: 0.09, anim: [5, 0.84, 0.82, -13.0] }),
      part(G_BOX, COPPER, { x: -0.58, y: 0.84, z: 0.82, sx: 0.06, sy: 0.09, sz: 0.52, anim: [5, 0.84, 0.82, -13.0] }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: 0.62, y: 0.88, sx: 0.12, sy: 0.2, sz: 0.88, anim: [4, 0.88, 0.62, -1.5] }),
      part(G_OCT, 0xffffff, { x: -0.06, y: 1.76, sx: 0.3, sy: 0.28, sz: 0.3, anim: [3, 1.76, -0.06, 1.6] }),
    );
  },
  sparkMoth(accent, body, glow) {
    // Storm Court spark-moth with dark storm-slate thorax, copper induction collar, electric-blue wing vanes & plasma tail
    body.push(
      part(G_CYL8, 0x24364a, { x: -0.26, y: 0.54, rz: Math.PI / 2, sx: 0.24, sy: 0.48, sz: 0.24 }),
      part(G_TOR_SM, COPPER, { x: 0.14, y: 0.56, ry: Math.PI / 2, sx: 0.44, sy: 0.44, sz: 0.44 }),
      part(G_DOME, NAVY_ROBE, { x: 0.32, y: 0.48, sx: 0.32, sy: 0.28, sz: 0.34 }),
      part(G_OCT, 0x62d4ff, {
        x: -0.02,
        y: 0.68,
        z: -0.52,
        ry: 0.46,
        rx: -0.18,
        sx: 0.78,
        sy: 0.065,
        sz: 0.52,
        anim: [1, 0.64, -0.18, 0.0],
      }),
      part(G_OCT, 0x62d4ff, {
        x: -0.02,
        y: 0.68,
        z: 0.52,
        ry: -0.46,
        rx: 0.18,
        sx: 0.78,
        sy: 0.065,
        sz: 0.52,
        anim: [1, 0.64, 0.18, 0.0],
      }),
      part(G_OCT, COPPER, { x: -0.22, y: 0.58, z: -0.34, ry: 0.7, sx: 0.44, sy: 0.06, sz: 0.28 }),
      part(G_OCT, COPPER, { x: -0.22, y: 0.58, z: 0.34, ry: -0.7, sx: 0.44, sy: 0.06, sz: 0.28 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: -0.3, y: 0.54, sx: 0.28, sy: 0.28, sz: 0.28 }),
      part(G_OCT, 0xffffff, { x: 0.44, y: 0.56, sx: 0.14, sy: 0.14, sz: 0.16 }),
    );
  },
};
