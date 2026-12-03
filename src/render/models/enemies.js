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
  G_HOOD,
  PLUM_ROBE,
  NAVY_ROBE,
  VERMILION,
  G_LANTERN,
  G_TOR,
} from "./kit.js";
import { TAU } from "../../core/util.js";
import { sculptedCap, sculptedCrystal, radialStrideMode, mergeGeometries } from "../../engine/geometry.js";
import { ENEMY_MUZZLES } from "../../data/combat-effects.js";
import { enemyDefs } from "../../data/enemies.js";

export const RL_MESH_TYPES = [
  "sparkMoth",
  "smallBug",
  "coilWalker",
  "voltGunner",
  "firePot",
  "sporePod",
  "littlePod",
  "ironGolem",
  "longshot",
  "mushroomNest",
  "shieldGuard",
  "blinkBlade",
  "thunderMortar",
  "mossHealer",
  "bogHopper",
  "watchTower",
  "wildBoar",
  "mineCart",
  "bombMaker",
  "starGhost",
  "crystalTower",
  "stormCarrier",
  "dartSprite",
  "burrowMole",
  "healingStone",
  "starSpider",
  "frostSkater",
  "cinderSlinger",
  "sandScarab",
  "sunLancer",
  "astralOrb",
];

const enemyGeoCache = new Map();

function buildEnemyParts(type, accent) {
  const body = [];
  const glow = [];

  switch (type) {
    // ------------------------------------------------------------------------
    // FAMILY A — WILD RIFT CRITTERS (Organic rounded shells, fluttering wings, antennae, skittering claws)
    // ------------------------------------------------------------------------
    case "smallBug":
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
      break;
    case "littlePod":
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
      break;
    case "sporePod":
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
      break;
    case "bogHopper":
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
      break;
    case "mushroomNest":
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
      break;

    // ------------------------------------------------------------------------
    // FAMILY B — PORCELAIN & FORGED VANGUARD (Warm porcelain, patinated bronze, wrought iron, marching sabatons)
    // ------------------------------------------------------------------------
    case "coilWalker":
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
      break;
    case "ironGolem":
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
      break;
    case "shieldGuard":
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
      break;
    case "wildBoar":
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
      break;
    case "burrowMole":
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
      break;
    case "blinkBlade":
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
      break;

    // ------------------------------------------------------------------------
    // FAMILY C — HOODED MARKSMEN & ARTILLERY (Tall cowls, brass optics, recoiling barrels & spider tripods)
    // ------------------------------------------------------------------------
    case "voltGunner": {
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
      break;
    }
    case "longshot": {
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
      break;
    }
    case "thunderMortar":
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
      break;
    case "watchTower": {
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
      break;
    }
    case "crystalTower":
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
      break;

    // ------------------------------------------------------------------------
    // FAMILY D — VOLATILE COPPER KETTLE-KIN (Pot-bellied vessels, spinning wind-up keys, scurrying feet)
    // ------------------------------------------------------------------------
    case "firePot":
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
      break;
    case "mineCart":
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
      break;
    case "bombMaker":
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
      break;

    // ------------------------------------------------------------------------
    // FAMILY E — ARCANE LANTERN-SPIRITS & RELAYS (Floating shrines, spinning astrolabe rings & rotors)
    // ------------------------------------------------------------------------
    case "mossHealer":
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
      break;
    case "starGhost":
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
      break;
    case "stormCarrier":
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
      break;
    case "dartSprite":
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
      break;
    case "healingStone":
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
      break;
    case "starSpider":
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
      break;
    case "sparkMoth":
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
      break;
    case "frostSkater":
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
      break;
    case "cinderSlinger":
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
      break;
    case "sandScarab":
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
      break;
    case "sunLancer":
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
      break;
    case "astralOrb":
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
      break;
    default:
      body.push(part(G_DOME, IVORY, { y: 0.1, sx: 0.8, sy: 0.8, sz: 0.8, anim: [4, 0.4, 0, -1.0] }));
      glow.push(part(G_OCT, 0xffffff, { x: 0.42, y: 0.6, sx: 0.22, sy: 0.22, sz: 0.22 }));
  }
  return { body: mergeGeometries(body), glow: mergeGeometries(glow) };
}

export function enemyGeometry(type) {
  let cached = enemyGeoCache.get(type);
  if (cached) return cached;
  const def = enemyDefs[type] || { r: 0.6, color: 0xffffff };
  const built = buildEnemyParts(type, def.color);
  // Scale geometry proportionally to enemy's authored base radius so silhouette matches collision feel
  const s = Math.max(0.55, def.r * 1.18);
  built.body.scale(s, s, s);
  built.glow.scale(s, s, s);
  built.gearY = built.body.computeBounds().max.y;
  enemyGeoCache.set(type, built);
  return built;
}

// ============================================================================
// VISIBLE 3D BIOME-VARIANT & ELITE AFFIX ATTACHMENT KITS
// ============================================================================

export function variantAttachmentGeometry(id) {
  const body = [];
  const glow = [];
  if (id === "shorted") {
    // Storm Court Sparked: compact copper-and-slate Tesla arc spire crowned by a spinning cyan plasma core
    body.push(
      part(G_CYL6, 0x24364a, { x: -0.14, y: 1.18, sx: 0.2, sy: 0.22, sz: 0.2 }),
      part(G_TOR_SM, COPPER, { x: -0.14, y: 1.24, rx: Math.PI / 2, sx: 0.42, sy: 0.42, sz: 0.42 }),
      part(G_TOR_SM, COPPER, { x: -0.14, y: 1.38, rx: Math.PI / 2, sx: 0.34, sy: 0.34, sz: 0.34 }),
      part(G_CONE6, COPPER, { x: -0.14, y: 1.56, sx: 0.14, sy: 0.24, sz: 0.14 }),
    );
    glow.push(part(G_OCT, 0x66ecff, { x: -0.14, y: 1.48, sx: 0.22, sy: 0.32, sz: 0.22, anim: [3, 1.48, -0.14, 3.2] }));
  } else if (id === "frost") {
    // Shelf Frost: crystalline sapphire ice-horn crown & rime shoulder shards
    body.push(
      part(G_CONE6, 0x5cc4f2, { x: 0.04, y: 1.32, z: -0.28, rx: -0.35, sx: 0.2, sy: 0.52, sz: 0.2 }),
      part(G_CONE6, 0x5cc4f2, { x: 0.04, y: 1.32, z: 0.28, rx: 0.35, sx: 0.2, sy: 0.52, sz: 0.2 }),
    );
    glow.push(part(G_OCT, 0xd8f8ff, { x: 0.06, y: 1.48, sx: 0.2, sy: 0.38, sz: 0.2 }));
  } else if (id === "phase") {
    // Core Phase: orbiting violet rift-glyph astrolabe halo
    body.push(part(G_TOR_SM, BRASS, { y: 1.38, rx: 0.38, sx: 0.82, sy: 0.82, sz: 0.82, anim: [3, 1.38, 0, 2.8] }));
    glow.push(
      part(G_OCT, 0xdc9cff, { y: 1.38, z: -0.42, sx: 0.18, sy: 0.28, sz: 0.18, anim: [3, 1.38, 0, 2.8] }),
      part(G_OCT, 0xdc9cff, { y: 1.38, z: 0.42, sx: 0.18, sy: 0.28, sz: 0.18, anim: [3, 1.38, 0, 2.8] }),
    );
  } else if (id === "bloomed") {
    // Marsh Bloomed: miniature glowing marsh toadstools sprouting on shoulders/back!
    body.push(
      part(G_CYL6, PARCHMENT, { x: -0.12, y: 1.08, z: -0.26, rx: -0.22, sx: 0.09, sy: 0.28, sz: 0.09 }),
      part(sculptedCap(0.22, 0.16, 43), 0x2ea472, { x: -0.12, y: 1.2, z: -0.3 }),
      part(G_CYL6, PARCHMENT, { x: -0.16, y: 1.04, z: 0.24, rx: 0.2, sx: 0.08, sy: 0.24, sz: 0.08 }),
      part(sculptedCap(0.18, 0.13, 51), 0xd4964a, { x: -0.16, y: 1.14, z: 0.27 }),
    );
    glow.push(
      part(G_OCT, 0x98ffd0, { x: -0.12, y: 1.34, z: -0.3, sx: 0.14, sy: 0.08, sz: 0.14 }),
      part(G_OCT, 0xffe494, { x: -0.16, y: 1.25, z: 0.27, sx: 0.12, sy: 0.07, sz: 0.12 }),
    );
  } else if (id === "sunstruck") {
    // Sun Dunes Sunstruck: radiant burnished-brass sun-crest halo behind shoulders
    body.push(part(G_TOR_SM, BRASS, { x: -0.14, y: 1.36, ry: Math.PI / 2, sx: 0.76, sy: 0.76, sz: 0.76 }));
    for (let i = 0; i < 5; i++) {
      const a = -1.1 + (i / 4) * 2.2;
      glow.push(
        part(G_CONE6, 0xffe28a, {
          x: -0.14,
          y: 1.36 + Math.cos(a) * 0.44,
          z: Math.sin(a) * 0.44,
          rx: a,
          sx: 0.1,
          sy: 0.24,
          sz: 0.1,
        }),
      );
    }
  } else {
    // Ember Hill Flareheart: molten magma core vents & bronze furnace pipes on shoulders
    body.push(
      part(G_BELL, COPPER, { x: -0.16, y: 1.12, z: -0.28, rx: -0.28, sx: 0.22, sy: 0.34, sz: 0.22 }),
      part(G_BELL, COPPER, { x: -0.16, y: 1.12, z: 0.28, rx: 0.28, sx: 0.22, sy: 0.34, sz: 0.22 }),
    );
    glow.push(
      part(G_OCT, 0xff9438, { x: -0.16, y: 1.44, z: -0.34, sx: 0.18, sy: 0.24, sz: 0.18, anim: [4, 1.4, -0.16, -1.6] }),
      part(G_OCT, 0xff9438, { x: -0.16, y: 1.44, z: 0.34, sx: 0.18, sy: 0.24, sz: 0.18, anim: [4, 1.4, -0.16, -2.8] }),
    );
  }
  return { body: mergeGeometries(body), glow: mergeGeometries(glow) };
}

export function affixAttachmentGeometry(id) {
  const body = [];
  const glow = [];
  if (id === "shielded") {
    // Shielded Elite: 3 orbiting porcelain-and-cyan hexagonal aegis-plates
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3;
      body.push(
        part(G_BEV, IVORY, {
          x: Math.cos(a) * 0.88,
          y: 0.78,
          z: Math.sin(a) * 0.88,
          ry: -a,
          sx: 0.1,
          sy: 0.44,
          sz: 0.34,
          anim: [3, 0.78, 0, 2.2],
        }),
      );
      glow.push(
        part(G_OCT, 0x8ef2ff, {
          x: Math.cos(a) * 0.92,
          y: 0.78,
          z: Math.sin(a) * 0.92,
          ry: -a,
          sx: 0.08,
          sy: 0.28,
          sz: 0.2,
          anim: [3, 0.78, 0, 2.2],
        }),
      );
    }
  } else if (id === "hasted") {
    // Hasted Elite: swept burnished-brass Hermes speed-chevrons / wing-fins
    body.push(
      part(G_OCT, BRASS, {
        x: -0.22,
        y: 0.92,
        z: -0.52,
        ry: 0.55,
        sx: 0.62,
        sy: 0.08,
        sz: 0.24,
        anim: [1, 0.9, -0.32, 0.0],
      }),
      part(G_OCT, BRASS, {
        x: -0.22,
        y: 0.92,
        z: 0.52,
        ry: -0.55,
        sx: 0.62,
        sy: 0.08,
        sz: 0.24,
        anim: [1, 0.9, 0.32, 0.0],
      }),
    );
    glow.push(
      part(G_BOX, 0xffe484, {
        x: -0.32,
        y: 0.94,
        z: -0.54,
        ry: 0.55,
        sx: 0.46,
        sy: 0.05,
        sz: 0.08,
        anim: [1, 0.9, -0.32, 0.0],
      }),
      part(G_BOX, 0xffe484, {
        x: -0.32,
        y: 0.94,
        z: 0.54,
        ry: -0.55,
        sx: 0.46,
        sy: 0.05,
        sz: 0.08,
        anim: [1, 0.9, 0.32, 0.0],
      }),
    );
  } else {
    // Volatile Elite: pulsing copper-and-vermilion hazard-kettle crown
    body.push(
      part(G_POT, VERMILION, { y: 1.42, sx: 0.38, sy: 0.36, sz: 0.38, anim: [4, 1.56, 0, -2.0] }),
      part(G_TOR_SM, COPPER, { y: 1.58, rx: Math.PI / 2, sx: 0.4, sy: 0.4, sz: 0.4, anim: [4, 1.56, 0, -2.0] }),
    );
    glow.push(part(G_OCT, 0xff9244, { y: 1.82, sx: 0.24, sy: 0.3, sz: 0.24, anim: [4, 1.56, 0, -2.0] }));
  }
  return { body: mergeGeometries(body), glow: mergeGeometries(glow) };
}
