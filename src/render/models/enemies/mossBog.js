// Moss Bog enemy models: each pushes its parts onto body (lit) and glow (emissive).
import {
  part,
  G_BUG,
  G_TOR_SM,
  BRASS,
  G_DOME,
  CHITIN_DARK,
  G_OCT,
  PARCHMENT,
  G_CONE6,
  CHITIN_MOSS,
  G_SPH,
  LEATHER,
  G_CYL6,
  G_ROBE,
  IVORY,
  G_BOX,
  G_POT,
  G_CYL8,
  COPPER,
} from "../kit.js";
import { TAU } from "../../../core/util.js";
import { sculptedCap } from "../../../engine/geometry.js";

export const MOSSBOG_ENEMIES = {
  smallBug(accent, body, glow) {
    // Teardrop jewel-moth / scarab dart with GPU-buzzing gossamer wings, segmented thorax & curled antennae
    body.push(
      part(G_BUG, accent, {
        x: -0.6,
        y: 0.44,
        rz: -Math.PI / 2,
        sx: 0.56,
        sy: 1.08,
        sz: 0.62,
        anim: [4, 0.44, -0.06, -1.0],
      }),
      part(G_TOR_SM, BRASS, { x: 0.18, y: 0.45, ry: Math.PI / 2, sx: 0.46, sy: 0.46, sz: 0.46 }),
      part(G_DOME, CHITIN_DARK, { x: 0.36, y: 0.34, sx: 0.35, sy: 0.31, sz: 0.39 }),
      // Mode 1 GPU-buzzing moth-scarab forewings & hindwings
      part(G_OCT, PARCHMENT, {
        x: -0.04,
        y: 0.58,
        z: -0.46,
        ry: 0.52,
        rx: -0.16,
        sx: 0.72,
        sy: 0.075,
        sz: 0.46,
        anim: [1, 0.54, -0.16, 0.0],
      }),
      part(G_OCT, PARCHMENT, {
        x: -0.04,
        y: 0.58,
        z: 0.46,
        ry: -0.52,
        rx: 0.16,
        sx: 0.72,
        sy: 0.075,
        sz: 0.46,
        anim: [1, 0.54, 0.16, 0.0],
      }),
      part(G_OCT, CHITIN_DARK, {
        x: -0.24,
        y: 0.5,
        z: -0.34,
        ry: 0.72,
        sx: 0.46,
        sy: 0.06,
        sz: 0.3,
        anim: [1, 0.5, -0.14, 0.6],
      }),
      part(G_OCT, CHITIN_DARK, {
        x: -0.24,
        y: 0.5,
        z: 0.34,
        ry: -0.72,
        sx: 0.46,
        sy: 0.06,
        sz: 0.3,
        anim: [1, 0.5, 0.14, 0.6],
      }),
      part(G_CONE6, BRASS, { x: 0.52, y: 0.52, z: -0.14, rz: -0.9, sx: 0.08, sy: 0.28, sz: 0.08 }),
      part(G_CONE6, BRASS, { x: 0.52, y: 0.52, z: 0.14, rz: -0.9, sx: 0.08, sy: 0.28, sz: 0.08 }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.46, y: 0.48, z: -0.12, sx: 0.14, sy: 0.14, sz: 0.14 }),
      part(G_OCT, 0xffffff, { x: 0.46, y: 0.48, z: 0.12, sx: 0.14, sy: 0.14, sz: 0.14 }),
      part(G_OCT, 0xffffff, { x: -0.56, y: 0.44, sx: 0.18, sy: 0.15, sz: 0.18, anim: [4, 0.44, -0.06, -1.0] }),
    );
  },
  littlePod(accent, body, glow) {
    // Plump spotted acorn-beetle with 6 GPU-skittering claws, mossy carapace cap & snapping mandibles
    body.push(
      part(G_DOME, accent, { y: 0.16, sx: 0.78, sy: 0.5, sz: 0.7 }),
      part(G_DOME, CHITIN_MOSS, { x: -0.06, y: 0.42, sx: 0.56, sy: 0.26, sz: 0.52 }),
      part(G_TOR_SM, BRASS, { x: -0.06, y: 0.42, rx: Math.PI / 2, sx: 0.56, sy: 0.56, sz: 0.56 }),
      part(G_CONE6, PARCHMENT, {
        x: 0.4,
        y: 0.28,
        z: -0.16,
        rz: -1.18,
        sx: 0.12,
        sy: 0.3,
        sz: 0.12,
        anim: [2, 0.28, 0.32, 0.0],
      }),
      part(G_CONE6, PARCHMENT, {
        x: 0.4,
        y: 0.28,
        z: 0.16,
        rz: -1.18,
        sx: 0.12,
        sy: 0.3,
        sz: 0.12,
        anim: [2, 0.28, 0.32, Math.PI],
      }),
      ...[-1, 1].flatMap((s) =>
        [-0.22, 0.0, 0.22].map((lx, idx) =>
          part(G_CONE6, CHITIN_DARK, {
            x: lx,
            y: 0.12,
            z: s * 0.38,
            rx: s * 0.65,
            sx: 0.095,
            sy: 0.26,
            sz: 0.095,
            anim: [2, 0.22, lx, ((idx + (s > 0 ? 1 : 0)) % 2) * Math.PI],
          }),
        ),
      ),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.33, y: 0.38, z: -0.12, sx: 0.14, sy: 0.13, sz: 0.13 }),
      part(G_OCT, 0xffffff, { x: 0.33, y: 0.38, z: 0.12, sx: 0.14, sy: 0.13, sz: 0.13 }),
      part(G_OCT, 0xffffff, { x: -0.08, y: 0.64, sx: 0.18, sy: 0.1, sz: 0.18 }),
    );
  },
  sporePod(accent, body, glow) {
    // Organic twin-lobed mitosis toadstool-pod with GPU-throbbing brood sac, skittering rootlets & curled sprouts
    body.push(
      part(G_BUG, CHITIN_MOSS, { y: 0.12, z: -0.32, sx: 0.68, sy: 0.84, sz: 0.58, anim: [4, 0.5, 0, -0.8] }),
      part(G_BUG, CHITIN_MOSS, { y: 0.12, z: 0.32, sx: 0.68, sy: 0.84, sz: 0.58, anim: [4, 0.5, 0, -2.4] }),
      part(G_DOME, accent, { y: 0.72, sx: 0.64, sy: 0.38, sz: 0.96, anim: [4, 0.72, 0, -1.6] }),
      part(G_CONE6, PARCHMENT, {
        x: -0.08,
        y: 1.08,
        z: -0.26,
        rx: -0.24,
        sx: 0.14,
        sy: 0.34,
        sz: 0.14,
        anim: [1, 0.95, -0.22, 0.2],
      }),
      part(G_CONE6, PARCHMENT, {
        x: -0.08,
        y: 1.08,
        z: 0.26,
        rx: 0.24,
        sx: 0.14,
        sy: 0.34,
        sz: 0.14,
        anim: [1, 0.95, 0.22, 0.2],
      }),
      ...[-1, 1].map((s) =>
        part(G_DOME, CHITIN_DARK, {
          x: 0.06,
          y: 0.0,
          z: s * 0.34,
          sx: 0.28,
          sy: 0.18,
          sz: 0.24,
          anim: [2, 0.2, 0.06, s > 0 ? Math.PI : 0],
        }),
      ),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.33, y: 0.62, z: -0.3, sx: 0.22, sy: 0.24, sz: 0.22 }),
      part(G_OCT, 0xffffff, { x: 0.33, y: 0.62, z: 0.3, sx: 0.22, sy: 0.24, sz: 0.22 }),
      part(G_SPH, 0xffffff, { y: 0.54, sx: 0.38, sy: 0.34, sz: 0.44, anim: [4, 0.54, 0, -1.6] }),
    );
  },
  bogHopper(accent, body, glow) {
    // Coiled springy rift-lynx critter with GPU-striding haunches & forepaws, brass collar, tufted ears & sweeping tail
    body.push(
      part(G_BUG, CHITIN_DARK, { x: -0.56, y: 0.48, rz: -1.35, sx: 0.54, sy: 1.12, sz: 0.58 }),
      part(G_TOR_SM, BRASS, { x: 0.22, y: 0.68, rz: 0.3, ry: Math.PI / 2, sx: 0.48, sy: 0.48, sz: 0.48 }),
      part(G_DOME, accent, { x: 0.32, y: 0.72, sx: 0.45, sy: 0.37, sz: 0.45 }),
      part(G_BUG, LEATHER, {
        x: -0.34,
        y: 0.1,
        z: -0.32,
        rz: 0.38,
        sx: 0.28,
        sy: 0.66,
        sz: 0.24,
        anim: [2, 0.48, -0.34, 0.0],
      }),
      part(G_BUG, LEATHER, {
        x: -0.34,
        y: 0.1,
        z: 0.32,
        rz: 0.38,
        sx: 0.28,
        sy: 0.66,
        sz: 0.24,
        anim: [2, 0.48, -0.34, Math.PI],
      }),
      part(G_CYL6, CHITIN_DARK, {
        x: 0.34,
        y: 0.24,
        z: -0.24,
        rz: -0.26,
        sx: 0.16,
        sy: 0.46,
        sz: 0.16,
        anim: [2, 0.48, 0.34, Math.PI],
      }),
      part(G_CYL6, CHITIN_DARK, {
        x: 0.34,
        y: 0.24,
        z: 0.24,
        rz: -0.26,
        sx: 0.16,
        sy: 0.46,
        sz: 0.16,
        anim: [2, 0.48, 0.34, 0.0],
      }),
      part(G_CONE6, PARCHMENT, { x: 0.38, y: 1.08, z: -0.18, rx: -0.2, sx: 0.14, sy: 0.32, sz: 0.14 }),
      part(G_CONE6, PARCHMENT, { x: 0.38, y: 1.08, z: 0.18, rx: 0.2, sx: 0.14, sy: 0.32, sz: 0.14 }),
      part(G_CONE6, accent, {
        x: -0.62,
        y: 0.86,
        rz: 0.85,
        sx: 0.18,
        sy: 0.48,
        sz: 0.18,
        anim: [2, 0.72, -0.45, 1.5],
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.52, y: 0.86, z: -0.11, sx: 0.14, sy: 0.12, sz: 0.12 }),
      part(G_OCT, 0xffffff, { x: 0.52, y: 0.86, z: 0.11, sx: 0.14, sy: 0.12, sz: 0.12 }),
      part(G_OCT, 0xffffff, { x: -0.78, y: 1.02, sx: 0.12, sy: 0.12, sz: 0.12, anim: [2, 0.72, -0.45, 1.5] }),
    );
  },
  mushroomNest(accent, body, glow) {
    // Tiered mossy fairy-toadstool brood-nest with gnarled roots, throbbing spore-belly & orbiting spore-crown
    body.push(
      part(G_ROBE, CHITIN_DARK, { y: 0.0, sx: 1.24, sy: 0.66, sz: 1.24, anim: [4, 0.45, 0, -1.2] }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4 + 0.4;
        return part(G_CONE6, LEATHER, {
          x: Math.cos(a) * 0.64,
          y: 0.22,
          z: Math.sin(a) * 0.64,
          ry: -a,
          rz: -0.5,
          sx: 0.26,
          sy: 0.52,
          sz: 0.26,
        });
      }),
      part(sculptedCap(0.92, 0.72, 71), CHITIN_MOSS, { y: 0.54, anim: [4, 0.68, 0, -1.2] }),
      part(sculptedCap(0.56, 0.48, 79), accent, { y: 1.12, anim: [4, 1.18, 0, -2.2] }),
    );
    glow.push(
      part(G_SPH, 0xffffff, { y: 0.88, sx: 0.54, sy: 0.36, sz: 0.54, anim: [4, 0.88, 0, -1.2] }),
      part(G_OCT, 0xffffff, { y: 1.64, sx: 0.32, sy: 0.42, sz: 0.32, anim: [3, 1.64, 0, 1.6] }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i * TAU) / 4;
        return part(G_OCT, 0xffffff, {
          x: Math.cos(a) * 0.62,
          y: 0.52,
          z: Math.sin(a) * 0.62,
          sx: 0.18,
          sy: 0.22,
          sz: 0.18,
          anim: [3, 0.52, 0, 0.9],
        });
      }),
    );
  },
  mossHealer(accent, body, glow) {
    // Wide botanical mushroom-parasol & herbal gourd apothecary spirit with spinning healing cross
    body.push(
      part(G_POT, PARCHMENT, { y: 0.34, sx: 0.72, sy: 0.72, sz: 0.72, anim: [4, 0.68, 0, -1.6] }),
      part(G_TOR_SM, LEATHER, { y: 0.68, rx: Math.PI / 2, sx: 0.74, sy: 0.74, sz: 0.74 }),
      part(G_CYL8, IVORY, { y: 1.04, sx: 0.28, sy: 0.44, sz: 0.28 }),
      part(sculptedCap(0.92, 0.44, 71), 0x8dbd65, { y: 1.18 }),
      ...[-1, 1].map((side) =>
        part(G_OCT, 0x537a45, {
          x: -0.12,
          y: 0.86,
          z: side * 0.56,
          rx: side * 0.52,
          sx: 0.42,
          sy: 0.18,
          sz: 0.84,
          anim: [1, 0.86, side * 0.32, 1.3],
        }),
      ),
      part(G_POT, COPPER, { x: -0.34, y: 0.56, z: -0.34, sx: 0.28, sy: 0.36, sz: 0.28 }),
      part(G_POT, COPPER, { x: -0.34, y: 0.56, z: 0.34, sx: 0.28, sy: 0.36, sz: 0.28 }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { y: 1.84, sx: 0.12, sy: 0.44, sz: 0.12, anim: [3, 1.84, 0, -1.9] }),
      part(G_BOX, 0xffffff, { y: 1.84, sx: 0.12, sy: 0.12, sz: 0.44, anim: [3, 1.84, 0, -1.9] }),
      part(G_OCT, 0xffffff, { x: 0.36, y: 0.68, sx: 0.22, sy: 0.24, sz: 0.22, anim: [4, 0.68, 0.36, -1.6] }),
      part(G_OCT, 0xffffff, { y: 1.14, z: -0.68, sx: 0.14, sy: 0.24, sz: 0.14, anim: [3, 1.14, 0, 1.4] }),
      part(G_OCT, 0xffffff, { y: 1.14, z: 0.68, sx: 0.14, sy: 0.24, sz: 0.14, anim: [3, 1.14, 0, 1.4] }),
    );
  },
};
