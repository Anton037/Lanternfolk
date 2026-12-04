// Snow Ridge enemy models: each pushes its parts onto body (lit) and glow (emissive).
import {
  part,
  G_TOR_SM,
  BRASS,
  G_DOME,
  G_OCT,
  G_CONE6,
  G_SPH,
  LEATHER,
  G_CYL6,
  G_ROBE,
  IRON,
  BRONZE,
  IVORY,
  G_BEV,
  G_BOX,
  G_CYL8,
  G_BELL,
  COPPER,
  G_HOOD,
  PLUM_ROBE,
  NAVY_ROBE,
} from "../kit.js";
import { TAU } from "../../../core/util.js";
import { sculptedCrystal, radialStrideMode } from "../../../engine/geometry.js";
import { ENEMY_MUZZLES } from "../../../data/combat-effects.js";

export const SNOWRIDGE_ENEMIES = {
  shieldGuard(accent, body, glow) {
    // Wide crescent-tower-shield paladin golem with marching greaves & riveted 3-panel porcelain-and-brass tower shield
    body.push(
      part(G_DOME, IRON, { x: -0.1, y: 0.0, z: -0.34, sx: 0.46, sy: 0.34, sz: 0.34, anim: [2, 0.38, -0.1, 0.0] }),
      part(G_DOME, IRON, { x: -0.1, y: 0.0, z: 0.34, sx: 0.46, sy: 0.34, sz: 0.34, anim: [2, 0.38, -0.1, Math.PI] }),
      part(G_ROBE, BRONZE, { x: -0.1, y: 0.3, sx: 0.92, sy: 1.04, sz: 1.04 }),
      part(G_DOME, IVORY, { x: -0.06, y: 1.32, sx: 0.56, sy: 0.34, sz: 0.58 }),
      part(G_BEV, BRASS, { x: -0.06, y: 1.64, sx: 0.38, sy: 0.16, sz: 0.12 }),
      part(G_BEV, IVORY, { x: 0.6, y: 0.78, sx: 0.22, sy: 1.34, sz: 0.88, anim: [4, 0.78, 0.6, 0.0] }),
      part(G_BEV, BRONZE, {
        x: 0.46,
        y: 0.78,
        z: -0.62,
        ry: 0.42,
        sx: 0.2,
        sy: 1.24,
        sz: 0.56,
        anim: [4, 0.78, 0.46, 0.0],
      }),
      part(G_BEV, BRONZE, {
        x: 0.46,
        y: 0.78,
        z: 0.62,
        ry: -0.42,
        sx: 0.2,
        sy: 1.24,
        sz: 0.56,
        anim: [4, 0.78, 0.46, 0.0],
      }),
      part(G_OCT, BRASS, { x: 0.74, y: 0.78, sx: 0.2, sy: 0.62, sz: 0.48, anim: [4, 0.78, 0.74, 0.0] }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: 0.78, y: 0.78, sx: 0.08, sy: 1.04, sz: 0.14, anim: [4, 0.78, 0.78, 0.0] }),
      part(G_BOX, 0xffffff, { x: 0.22, y: 1.44, sx: 0.14, sy: 0.12, sz: 0.44 }),
    );
  },
  longshot(accent, body, glow) {
    const muzzle = ENEMY_MUZZLES.longshot;
    // Tall peaked-cowl mystic marksman on GPU-striding brass tripod stilts with braced arms & recoiling telescope sun-lance
    body.push(
      ...[-1, 0, 1].map((i) => {
        const a = i * 2.1;
        return part(G_CYL6, BRASS, {
          x: Math.cos(a) * 0.3,
          y: 0.18,
          z: Math.sin(a) * 0.3,
          ry: -a,
          rz: -0.4,
          sx: 0.11,
          sy: 0.42,
          sz: 0.11,
          anim: [radialStrideMode(a), 0.36, 0.18, (i + 1) * 2.09],
        });
      }),
      part(G_ROBE, NAVY_ROBE, { y: 0.3, sx: 0.56, sy: 1.06, sz: 0.56 }),
      part(G_HOOD, PLUM_ROBE, { x: -0.08, y: 1.28, rz: 0.44, sx: 0.48, sy: 0.62, sz: 0.46 }),
      // Braced mystic arms gripping the long sun-lance stock & forend
      part(G_CYL8, NAVY_ROBE, { x: 0.14, y: 1.06, z: 0.22, ry: 0.4, rz: Math.PI / 2, sx: 0.13, sy: 0.4, sz: 0.13 }),
      part(G_CYL8, NAVY_ROBE, {
        x: 0.28,
        y: 1.08,
        z: -0.18,
        ry: -0.45,
        rz: Math.PI / 2,
        sx: 0.13,
        sy: 0.46,
        sz: 0.13,
      }),
      part(G_SPH, LEATHER, { x: 0.44, y: 1.1, z: -0.04, sx: 0.14, sy: 0.13, sz: 0.14 }),
      part(G_CYL6, IVORY, {
        x: 0.86,
        y: 1.12,
        rz: Math.PI / 2,
        sx: 0.12,
        sy: 1.54,
        sz: 0.12,
        anim: [4, 1.12, 0.4, 0.0],
      }),
      part(G_BELL, BRASS, {
        x: muzzle.forward - 0.28,
        y: muzzle.height,
        rz: -Math.PI / 2,
        sx: 0.22,
        sy: 0.28,
        sz: 0.22,
        anim: [4, 1.12, 0.4, 0.0],
      }),
      part(G_CYL6, COPPER, {
        x: 0.52,
        y: 1.28,
        rz: Math.PI / 2,
        sx: 0.11,
        sy: 0.48,
        sz: 0.11,
        anim: [4, 1.28, 0.4, 0.0],
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.26, y: 1.46, sx: 0.2, sy: 0.18, sz: 0.22 }),
      part(G_BOX, 0xffffff, { x: 0.96, y: 1.18, sx: 0.9, sy: 0.05, sz: 0.05, anim: [4, 1.18, 0.4, 0.0] }),
      part(G_OCT, 0xffffff, { x: 0.78, y: 1.28, sx: 0.11, sy: 0.11, sz: 0.11, anim: [4, 1.28, 0.4, 0.0] }),
    );
  },
  watchTower(accent, body, glow) {
    const muzzle = ENEMY_MUZZLES.watchTower;
    // Carved stone-and-brass clockwork watchtower with spinning gear-ring & GPU-recoiling twin long cannons
    body.push(
      part(G_ROBE, NAVY_ROBE, { y: 0.0, sx: 1.26, sy: 0.64, sz: 1.26 }),
      part(G_TOR_SM, BRASS, { y: 0.64, rx: Math.PI / 2, sx: 1.06, sy: 1.06, sz: 1.06, anim: [3, 0.64, 0, 1.8] }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4;
        return part(G_OCT, COPPER, {
          x: Math.cos(a) * 0.56,
          y: 0.64,
          z: Math.sin(a) * 0.56,
          sx: 0.14,
          sy: 0.12,
          sz: 0.14,
          anim: [3, 0.64, 0, 1.8],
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
        anim: [4, 0.88, 0.4, 0.0],
      }),
      part(G_CYL6, IRON, {
        x: 0.64,
        y: 0.88,
        z: 0.24,
        rz: Math.PI / 2,
        sx: 0.17,
        sy: 0.96,
        sz: 0.17,
        anim: [4, 0.88, 0.4, 0.0],
      }),
      part(G_BELL, BRASS, {
        x: muzzle.forward - 0.24,
        y: muzzle.height,
        z: -muzzle.side,
        rz: -Math.PI / 2,
        sx: 0.28,
        sy: 0.24,
        sz: 0.28,
        anim: [4, 0.88, 0.4, 0.0],
      }),
      part(G_BELL, BRASS, {
        x: muzzle.forward - 0.24,
        y: muzzle.height,
        z: muzzle.side,
        rz: -Math.PI / 2,
        sx: 0.28,
        sy: 0.24,
        sz: 0.28,
        anim: [4, 0.88, 0.4, 0.0],
      }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: 0.44, y: 0.98, sx: 0.12, sy: 0.14, sz: 0.52 }),
      part(G_OCT, 0xffffff, { y: 1.44, sx: 0.24, sy: 0.28, sz: 0.24, anim: [3, 1.44, 0, -2.0] }),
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
          anim: [3, 1.12, 0, 1.1],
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
          anim: [3, 1.98, 0, 1.1],
        });
      }),
      part(G_TOR_SM, BRASS, { y: 0.68, rx: Math.PI / 2, sx: 1.04, sy: 1.04, sz: 1.04, anim: [3, 0.68, 0, -1.8] }),
      part(G_BEV, 0x70547f, { x: 0.28, y: 1.26, rz: -0.22, sx: 0.19, sy: 0.82, sz: 0.57 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.41, y: 1.15, rz: -0.22, sx: 0.21, sy: 0.36, sz: 0.28 }),
      part(G_OCT, 0xffffff, { x: 0.48, y: 1.48, rz: -0.22, sx: 0.22, sy: 0.42, sz: 0.28 }),
      part(G_OCT, 0xffffff, { y: 2.48, sx: 0.22, sy: 0.34, sz: 0.31, anim: [3, 2.48, 0, 2.4] }),
    );
  },
  frostSkater(accent, body, glow) {
    // Snow Ridge crystalline blade-skater with twin cobalt glacier runners, ice cowl & frost-plume cape
    body.push(
      part(G_BEV, 0x244970, { x: 0.02, y: 0.12, z: -0.36, sx: 1.18, sy: 0.12, sz: 0.15 }),
      part(G_BEV, 0x244970, { x: 0.02, y: 0.12, z: 0.36, sx: 1.18, sy: 0.12, sz: 0.15 }),
      part(G_CONE6, 0x244970, { x: 0.64, y: 0.2, z: -0.36, rz: -0.95, sx: 0.13, sy: 0.28, sz: 0.13 }),
      part(G_CONE6, 0x244970, { x: 0.64, y: 0.2, z: 0.36, rz: -0.95, sx: 0.13, sy: 0.28, sz: 0.13 }),
      part(G_ROBE, NAVY_ROBE, { x: -0.04, y: 0.62, sx: 0.68, sy: 0.78, sz: 0.64, anim: [4, 0.58, 0, -0.7] }),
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
};
