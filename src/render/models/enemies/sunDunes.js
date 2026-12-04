// Sun Dunes enemy models: each pushes its parts onto body (lit) and glow (emissive).
import {
  part,
  G_TOR_SM,
  BRASS,
  G_DOME,
  CHITIN_DARK,
  G_OCT,
  G_CONE6,
  G_CYL6,
  G_ROBE,
  IRON,
  BRONZE,
  IVORY,
  G_BEV,
  G_BOX,
  G_POT,
  G_CYL8,
  G_BELL,
  COPPER,
  G_DRILL,
  NAVY_ROBE,
  VERMILION,
  G_LANTERN,
} from "../kit.js";

export const SUNDUNES_ENEMIES = {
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
        anim: [6, 0.26, 0.16, 9.5],
      }),
      part(G_BOX, BRASS, { x: 0.16, y: 0.26, z: -0.66, sx: 0.44, sy: 0.08, sz: 0.05, anim: [6, 0.26, 0.16, 9.5] }),
      part(G_CYL8, IRON, {
        x: 0.16,
        y: 0.26,
        z: 0.58,
        rx: Math.PI / 2,
        sx: 0.52,
        sy: 0.16,
        sz: 0.52,
        anim: [6, 0.26, 0.16, 9.5],
      }),
      part(G_BOX, BRASS, { x: 0.16, y: 0.26, z: 0.66, sx: 0.44, sy: 0.08, sz: 0.05, anim: [6, 0.26, 0.16, 9.5] }),
      part(G_CYL8, BRASS, {
        x: -0.38,
        y: 0.24,
        z: -0.58,
        rx: Math.PI / 2,
        sx: 0.48,
        sy: 0.16,
        sz: 0.48,
        anim: [6, 0.24, -0.38, 10.5],
      }),
      part(G_BOX, IRON, { x: -0.38, y: 0.24, z: -0.66, sx: 0.4, sy: 0.08, sz: 0.05, anim: [6, 0.24, -0.38, 10.5] }),
      part(G_CYL8, BRASS, {
        x: -0.38,
        y: 0.24,
        z: 0.58,
        rx: Math.PI / 2,
        sx: 0.48,
        sy: 0.16,
        sz: 0.48,
        anim: [6, 0.24, -0.38, 10.5],
      }),
      part(G_BOX, IRON, { x: -0.38, y: 0.24, z: 0.66, sx: 0.4, sy: 0.08, sz: 0.05, anim: [6, 0.24, -0.38, 10.5] }),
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
        anim: [4, 0.52, -0.58, 0.0],
      }),
      part(G_BELL, COPPER, {
        x: -0.58,
        y: 0.52,
        z: 0.26,
        rz: Math.PI / 2,
        sx: 0.28,
        sy: 0.28,
        sz: 0.28,
        anim: [4, 0.52, -0.58, 0.0],
      }),
    );
    glow.push(
      part(G_BOX, 0xffffff, { x: -0.78, y: 0.52, sx: 0.12, sy: 0.24, sz: 0.62, anim: [4, 0.52, -0.78, 0.0] }),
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
        anim: [5, 0.56, 0.0, 12.0],
      }),
      part(G_TOR_SM, COPPER, {
        x: 0.2,
        y: 0.56,
        ry: Math.PI / 2,
        sx: 0.94,
        sy: 0.94,
        sz: 0.94,
        anim: [5, 0.56, 0.0, -7.5],
      }),
      part(G_OCT, BRASS, { x: 0.34, y: 0.92, sx: 0.16, sy: 0.12, sz: 0.12, anim: [5, 0.56, 0.0, 12.0] }),
      part(G_OCT, BRASS, { x: 0.34, y: 0.2, sx: 0.16, sy: 0.12, sz: 0.12, anim: [5, 0.56, 0.0, 12.0] }),
    );
    glow.push(
      part(G_TOR_SM, 0xffffff, {
        x: 0.52,
        y: 0.56,
        ry: Math.PI / 2,
        sx: 0.62,
        sy: 0.62,
        sz: 0.62,
        anim: [5, 0.56, 0.0, 12.0],
      }),
      part(G_OCT, 0xffffff, { x: -0.18, y: 1.16, sx: 0.24, sy: 0.18, sz: 0.28 }),
    );
  },
  healingStone(accent, body, glow) {
    // Stacked stone dolmen arch (twin standing rune-monoliths + wide stone lintel) with swinging hanging censer
    body.push(
      part(G_BEV, NAVY_ROBE, { y: 0.16, sx: 0.72, sy: 0.26, sz: 1.48 }),
      part(G_BEV, IVORY, { y: 0.84, z: -0.56, sx: 0.34, sy: 1.14, sz: 0.32 }),
      part(G_BEV, IVORY, { y: 0.84, z: 0.56, sx: 0.34, sy: 1.14, sz: 0.32 }),
      part(G_BEV, BRASS, { y: 0.84, z: -0.56, sx: 0.38, sy: 0.12, sz: 0.36 }),
      part(G_BEV, BRASS, { y: 0.84, z: 0.56, sx: 0.38, sy: 0.12, sz: 0.36 }),
      // Wide carved dolmen lintel slab spanning the arch
      part(G_BEV, NAVY_ROBE, { y: 1.5, sx: 0.56, sy: 0.3, sz: 1.68 }),
      part(G_BEV, BRASS, { y: 1.66, sx: 0.42, sy: 0.1, sz: 1.4 }),
      // Swinging hanging brass censer suspended beneath the center of the stone arch (Mode 7 pendulum)
      part(G_CYL6, BRASS, { y: 1.18, sx: 0.06, sy: 0.42, sz: 0.06, anim: [7, 1.38, 0, 2.8] }),
      part(G_POT, COPPER, { y: 0.68, sx: 0.36, sy: 0.34, sz: 0.36, anim: [7, 1.38, 0, 2.8] }),
    );
    glow.push(
      part(G_LANTERN, 0xffffff, { y: 0.78, sx: 0.32, sy: 0.4, sz: 0.32, anim: [7, 1.38, 0, 2.8] }),
      part(G_OCT, 0xffffff, { y: 1.96, sx: 0.32, sy: 0.44, sz: 0.32, anim: [3, 1.96, 0, -2.1] }),
    );
  },
  sandScarab(accent, body, glow) {
    // Sun Dunes armored bronze-and-sunglass scarab with rhinoceros horn, dorsal ridge & hip-pivoted tripod legs
    body.push(
      part(G_DOME, CHITIN_DARK, { x: -0.04, y: 0.3, sx: 0.92, sy: 0.44, sz: 0.78, anim: [4, 0.3, 0, -0.8] }),
      part(G_DOME, accent, { x: -0.08, y: 0.46, sx: 0.8, sy: 0.48, sz: 0.68, anim: [4, 0.46, 0, -0.8] }),
      part(G_BEV, BRASS, { x: -0.1, y: 0.72, sx: 0.68, sy: 0.14, sz: 0.16 }),
      part(G_DOME, BRONZE, { x: 0.48, y: 0.36, sx: 0.44, sy: 0.36, sz: 0.48 }),
      part(G_CONE6, BRONZE, { x: 0.78, y: 0.52, rz: -0.58, sx: 0.16, sy: 0.48, sz: 0.16 }),
      part(G_CONE6, IVORY, { x: 0.74, y: 0.3, z: -0.22, rz: -Math.PI / 2 + 0.26, sx: 0.14, sy: 0.4, sz: 0.14 }),
      part(G_CONE6, IVORY, { x: 0.74, y: 0.3, z: 0.22, rz: -Math.PI / 2 - 0.26, sx: 0.14, sy: 0.4, sz: 0.14 }),
      ...Array.from({ length: 6 }, (_, i) => {
        const side = i < 3 ? -1 : 1;
        const idx = i % 3;
        const lx = 0.28 - idx * 0.3;
        return part(G_CYL6, BRONZE, {
          x: lx,
          y: 0.22,
          z: side * 0.56,
          rx: side * 0.62,
          sx: 0.13,
          sy: 0.44,
          sz: 0.13,
          anim: [2, 0.32, lx, ((idx + (side > 0 ? 1 : 0)) % 2) * Math.PI],
        });
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.56, y: 0.46, sx: 0.16, sy: 0.16, sz: 0.26 }),
      part(G_OCT, 0xffffff, { x: -0.16, y: 0.8, sx: 0.24, sy: 0.14, sz: 0.22 }),
    );
  },
  sunLancer(accent, body, glow) {
    // Sun Dunes desert-indigo prism-knight with brass sun-disc halo, bronze pauldrons & twin solar lances
    body.push(
      part(G_ROBE, NAVY_ROBE, { x: 0, y: 0.62, sx: 0.66, sy: 0.9, sz: 0.66, anim: [4, 0.62, 0, -0.7] }),
      part(G_TOR_SM, VERMILION, { x: 0, y: 0.72, rx: Math.PI / 2, sx: 0.64, sy: 0.64, sz: 0.64 }),
      part(G_OCT, BRONZE, { x: 0, y: 1.08, sx: 0.58, sy: 0.46, sz: 0.66 }),
      part(G_DOME, BRASS, { x: -0.02, y: 1.14, z: -0.44, rx: -0.35, sx: 0.32, sy: 0.24, sz: 0.32 }),
      part(G_DOME, BRASS, { x: -0.02, y: 1.14, z: 0.44, rx: 0.35, sx: 0.32, sy: 0.24, sz: 0.32 }),
      part(G_TOR_SM, BRASS, { x: -0.18, y: 1.46, ry: Math.PI / 2, sx: 0.74, sy: 0.74, sz: 0.74 }),
      part(G_CONE6, accent, { x: 0.04, y: 1.48, sx: 0.4, sy: 0.48, sz: 0.4 }),
      part(G_CONE6, BRASS, {
        x: 0.64,
        y: 0.94,
        z: -0.46,
        rz: -Math.PI / 2,
        sx: 0.17,
        sy: 0.98,
        sz: 0.17,
        anim: [4, 0.94, 0, 0.0],
      }),
      part(G_CONE6, BRASS, {
        x: 0.64,
        y: 0.94,
        z: 0.46,
        rz: -Math.PI / 2,
        sx: 0.17,
        sy: 0.98,
        sz: 0.17,
        anim: [4, 0.94, 0, 0.0],
      }),
    );
    glow.push(
      part(G_OCT, 0xffffff, { x: 0.3, y: 1.28, sx: 0.18, sy: 0.18, sz: 0.22 }),
      part(G_OCT, 0xffffff, { x: 1.12, y: 0.94, z: -0.46, sx: 0.17, sy: 0.17, sz: 0.17, anim: [4, 0.94, 0, 0.0] }),
      part(G_OCT, 0xffffff, { x: 1.12, y: 0.94, z: 0.46, sx: 0.17, sy: 0.17, sz: 0.17, anim: [4, 0.94, 0, 0.0] }),
    );
  },
};
