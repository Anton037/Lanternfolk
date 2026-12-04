// Star Hall enemy models: each pushes its parts onto body (lit) and glow (emissive).
import {
  part,
  G_BUG,
  G_TOR_SM,
  BRASS,
  G_OCT,
  PARCHMENT,
  G_CONE6,
  G_SPH,
  G_CYL6,
  G_ROBE,
  IRON,
  IVORY,
  G_BOX,
  COPPER,
  G_HOOD,
  PLUM_ROBE,
  NAVY_ROBE,
  G_TOR,
} from "../kit.js";
import { TAU } from "../../../core/util.js";

export const STARHALL_ENEMIES = {
  blinkBlade(accent, body, glow) {
    // Swept-wing porcelain-and-indigo crescent duelist with GPU-fluttering razor V-scythes, dorsal crest & tail fin
    body.push(
      part(G_BUG, IRON, { x: -0.63, y: 0.78, rz: -Math.PI / 2, sx: 0.48, sy: 1.14, sz: 0.52 }),
      part(G_HOOD, IVORY, { x: 0.04, y: 0.92, rz: 0.65, sx: 0.44, sy: 0.5, sz: 0.4 }),
      part(G_CONE6, BRASS, { x: -0.18, y: 1.18, rz: 0.85, sx: 0.14, sy: 0.54, sz: 0.12 }),
      part(G_OCT, COPPER, { x: -0.58, y: 0.84, sx: 0.36, sy: 0.28, sz: 0.08 }),
      part(G_OCT, IVORY, {
        x: 0.14,
        y: 0.82,
        z: -0.62,
        ry: 0.58,
        sx: 1.18,
        sy: 0.09,
        sz: 0.34,
        anim: [1, 0.82, -0.22, 0.0],
      }),
      part(G_OCT, IVORY, {
        x: 0.14,
        y: 0.82,
        z: 0.62,
        ry: -0.58,
        sx: 1.18,
        sy: 0.09,
        sz: 0.34,
        anim: [1, 0.82, 0.22, 0.0],
      }),
      part(G_BOX, BRASS, {
        x: 0.24,
        y: 0.86,
        z: -0.54,
        ry: 0.58,
        sx: 0.76,
        sy: 0.05,
        sz: 0.08,
        anim: [1, 0.82, -0.22, 0.0],
      }),
      part(G_BOX, BRASS, {
        x: 0.24,
        y: 0.86,
        z: 0.54,
        ry: -0.58,
        sx: 0.76,
        sy: 0.05,
        sz: 0.08,
        anim: [1, 0.82, 0.22, 0.0],
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.54, y: 0.84, sx: 0.3, sy: 0.2, sz: 0.26 }),
      part(G_BOX, 0xffffff, { x: -0.5, y: 0.82, sx: 0.16, sy: 0.1, sz: 0.26 }),
    );
  },
  starGhost(accent, body, glow) {
    // Crescent moon-sickle wings & multi-ribbon tattered veil wraith
    body.push(
      part(G_HOOD, NAVY_ROBE, { x: -0.06, y: 1.06, rz: 0.38, sx: 0.56, sy: 0.68, sz: 0.54 }),
      // Tattered hanging veil strips fluttering below cowl
      part(G_CONE6, PLUM_ROBE, { x: -0.02, y: 0.62, rx: Math.PI, sx: 0.54, sy: 0.82, sz: 0.54 }),
      part(G_CONE6, PLUM_ROBE, {
        x: -0.18,
        y: 0.54,
        z: -0.24,
        rx: Math.PI + 0.18,
        sx: 0.22,
        sy: 0.72,
        sz: 0.22,
        anim: [1, 1.0, -0.22, 0.4],
      }),
      part(G_CONE6, PLUM_ROBE, {
        x: -0.18,
        y: 0.54,
        z: 0.24,
        rx: Math.PI - 0.18,
        sx: 0.22,
        sy: 0.72,
        sz: 0.22,
        anim: [1, 1.0, 0.22, 0.4],
      }),
      // Sweeping twin crescent moon-sickle wings arching wide on both flanks
      part(G_OCT, IVORY, {
        x: -0.12,
        y: 1.16,
        z: -0.66,
        rx: 0.36,
        ry: 0.42,
        sx: 0.56,
        sy: 0.1,
        sz: 0.78,
        anim: [1, 1.14, -0.26, 0.0],
      }),
      part(G_CONE6, PARCHMENT, {
        x: 0.16,
        y: 1.24,
        z: -0.96,
        rx: -0.35,
        rz: -1.32,
        sx: 0.14,
        sy: 0.66,
        sz: 0.14,
        anim: [1, 1.14, -0.26, 0.0],
      }),
      part(G_OCT, IVORY, {
        x: -0.12,
        y: 1.16,
        z: 0.66,
        rx: -0.36,
        ry: -0.42,
        sx: 0.56,
        sy: 0.1,
        sz: 0.78,
        anim: [1, 1.14, 0.26, 0.0],
      }),
      part(G_CONE6, PARCHMENT, {
        x: 0.16,
        y: 1.24,
        z: 0.96,
        rx: 0.35,
        rz: -1.32,
        sx: 0.14,
        sy: 0.66,
        sz: 0.14,
        anim: [1, 1.14, 0.26, 0.0],
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.24, y: 1.26, z: -0.1, sx: 0.12, sy: 0.13, sz: 0.12 }),
      part(G_OCT, 0xffffff, { x: 0.24, y: 1.26, z: 0.1, sx: 0.12, sy: 0.13, sz: 0.12 }),
      part(G_OCT, 0xffffff, {
        x: 0.08,
        y: 1.22,
        z: -0.78,
        ry: 0.42,
        sx: 0.42,
        sy: 0.06,
        sz: 0.28,
        anim: [1, 1.14, -0.26, 0.0],
      }),
      part(G_OCT, 0xffffff, {
        x: 0.08,
        y: 1.22,
        z: 0.78,
        ry: -0.42,
        sx: 0.42,
        sy: 0.06,
        sz: 0.28,
        anim: [1, 1.14, 0.26, 0.0],
      }),
      part(G_TOR_SM, 0xffffff, { y: 0.48, rx: 0.32, sx: 0.9, sy: 0.9, sz: 0.9, anim: [3, 0.48, 0, 2.2] }),
    );
  },
  dartSprite(accent, body, glow) {
    // A folded rift shard with a narrow arrowhead and a trailing pair of violet splinters.
    body.push(
      part(G_OCT, 0x9a78bd, { x: 0.08, y: 0.86, sx: 1.15, sy: 0.52, sz: 0.44 }),
      ...[-1, 1].flatMap((side) => [
        part(G_OCT, 0x513f86, {
          x: -0.22,
          y: 0.91,
          z: side * 0.24,
          ry: side * 0.5,
          rx: side * 0.32,
          sx: 0.93,
          sy: 0.11,
          sz: 0.45,
          anim: [1, 0.91, side * 0.1, 0.6],
        }),
        part(G_OCT, 0xc98de2, {
          x: -0.49,
          y: 0.79,
          z: side * 0.29,
          ry: side * 0.28,
          sx: 0.58,
          sy: 0.13,
          sz: 0.17,
          anim: [1, 0.87, side * 0.24, 1.9],
        }),
      ]),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.27, y: 0.98, sx: 0.61, sy: 0.18, sz: 0.19 }),
      part(G_OCT, 0xffffff, { x: -0.74, y: 0.8, sx: 0.21, sy: 0.12, sz: 0.13, anim: [4, 0.86, -0.6, -0.9] }),
    );
  },
  starSpider(accent, body, glow) {
    // 6-armed spinning celestial loom wheel framing a slender indigo weaver core on 4 splayed brass-jointed spider legs
    body.push(
      part(G_ROBE, PLUM_ROBE, { x: 0.12, y: 0.38, sx: 0.66, sy: 0.92, sz: 0.68 }),
      part(G_HOOD, NAVY_ROBE, { x: 0.12, y: 1.24, rz: 0.3, sx: 0.42, sy: 0.44, sz: 0.42 }),
      ...[-1, 1].flatMap((side) =>
        [-0.22, 0.36].flatMap((ox, idx) => {
          const zKnee = side * (idx ? 0.62 : 0.68);
          const zFoot = side * (idx ? 0.92 : 1.02);
          return [
            part(G_CYL6, NAVY_ROBE, {
              x: ox + 0.05,
              y: 0.62,
              z: side * 0.36,
              rx: side * 0.95,
              sx: 0.09,
              sy: 0.62,
              sz: 0.09,
            }),
            part(G_OCT, BRASS, { x: ox + 0.08, y: 0.72, z: zKnee, sx: 0.16, sy: 0.16, sz: 0.16 }),
            part(G_CYL6, COPPER, {
              x: ox + 0.1,
              y: 0.36,
              z: (zKnee + zFoot) * 0.5,
              rx: -side * 0.42,
              sx: 0.075,
              sy: 0.72,
              sz: 0.075,
            }),
          ];
        }),
      ),
      // Giant vertical 6-armed brass loom wheel behind the weaver spinning continuously around X-axis (Mode 5)
      part(G_TOR, BRASS, {
        x: -0.24,
        y: 1.04,
        ry: Math.PI / 2,
        sx: 1.56,
        sy: 1.56,
        sz: 1.56,
        anim: [5, 1.04, 0, 2.8],
      }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i * TAU) / 6;
        return part(G_CYL6, COPPER, {
          x: -0.24,
          y: 1.04 + Math.cos(a) * 0.46,
          z: Math.sin(a) * 0.46,
          rx: a,
          sx: 0.075,
          sy: 0.92,
          sz: 0.075,
          anim: [5, 1.04, 0, 2.8],
        });
      }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i * TAU) / 6;
        return part(G_OCT, IVORY, {
          x: -0.24,
          y: 1.04 + Math.cos(a) * 0.88,
          z: Math.sin(a) * 0.88,
          sx: 0.15,
          sy: 0.18,
          sz: 0.15,
          anim: [5, 1.04, 0, 2.8],
        });
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.34, y: 1.26, sx: 0.22, sy: 0.22, sz: 0.24 }),
      part(G_TOR_SM, 0xffffff, {
        x: -0.24,
        y: 1.04,
        ry: Math.PI / 2,
        sx: 0.92,
        sy: 0.92,
        sz: 0.92,
        anim: [5, 1.04, 0, -4.2],
      }),
      ...Array.from({ length: 3 }, (_, i) => {
        const a = (i * TAU) / 3;
        return part(G_OCT, 0xffffff, {
          x: -0.24,
          y: 1.04 + Math.cos(a) * 0.78,
          z: Math.sin(a) * 0.78,
          sx: 0.13,
          sy: 0.13,
          sz: 0.13,
          anim: [5, 1.04, 0, 2.8],
        });
      }),
    );
  },
  astralOrb(accent, body, glow) {
    // Star Hall floating astrolabe sphere encircled by counter-rotating starlight rings & gilded orbital pips
    body.push(
      part(G_SPH, PLUM_ROBE, { x: 0, y: 1.08, sx: 0.64, sy: 0.64, sz: 0.64 }),
      part(G_TOR, BRASS, { x: 0, y: 1.08, rx: 0.45, sx: 1.02, sy: 1.02, sz: 1.02, anim: [5, 1.08, 0, 2.4] }),
      part(G_TOR, IVORY, {
        x: 0,
        y: 1.08,
        rz: Math.PI / 2,
        rx: -0.45,
        sx: 0.88,
        sy: 0.88,
        sz: 0.88,
        anim: [5, 1.08, 0, -3.1],
      }),
      part(G_OCT, BRASS, { x: 0, y: 1.08, z: 0.98, sx: 0.18, sy: 0.18, sz: 0.18, anim: [5, 1.08, 0, 2.4] }),
      part(G_OCT, BRASS, { x: 0, y: 1.08, z: -0.98, sx: 0.18, sy: 0.18, sz: 0.18, anim: [5, 1.08, 0, 2.4] }),
      part(G_CONE6, NAVY_ROBE, { x: 0, y: 0.42, rx: Math.PI, sx: 0.3, sy: 0.44, sz: 0.3 }),
      part(G_CONE6, NAVY_ROBE, { x: 0, y: 1.74, sx: 0.3, sy: 0.44, sz: 0.3 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0, y: 1.08, sx: 0.44, sy: 0.44, sz: 0.44 }),
      part(G_TOR_SM, 0xffffff, {
        x: 0,
        y: 1.08,
        rx: Math.PI / 2,
        sx: 1.08,
        sy: 1.08,
        sz: 1.08,
        anim: [5, 1.08, 0, 4.0],
      }),
      part(G_OCT, 0xffffff, { x: 0, y: 1.88, sx: 0.15, sy: 0.15, sz: 0.15 }),
    );
  },
};
