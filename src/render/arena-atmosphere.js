import { Node, Material, MeshNode } from "../engine/scene.js";
import { Color } from "../engine/math.js";
import { Geometry, mergeGeometries } from "../engine/geometry.js";
import { emissiveMaterial, hexColor } from "./materials.js";
import { octahedron, RL_BIOME_TINT } from "./arena-kit.js";
import { biomeAtmosphere, atmosphereDensity } from "../data/atmosphere.js";

const LIGHT_SHAFT_LOOK = {
  stormCourt: { color: 0x8cd8ff, opacity: 0.14, height: 18, width: 2.35 },
  snowRidge: { color: 0xbce8ff, opacity: 0.135, height: 17, width: 2.25 },
  mossBog: { color: 0x9ef6be, opacity: 0.155, height: 15.5, width: 2.2 },
  starHall: { color: 0xd0a0ff, opacity: 0.145, height: 18, width: 2.25 },
  emberHill: { color: 0xffad5c, opacity: 0.145, height: 16.5, width: 2.35 },
  sunDunes: { color: 0xffd98a, opacity: 0.165, height: 17.5, width: 2.55 },
};

/** Single-draw-call sun-synced volumetric light shafts with drifting dust motes for every biome. */
export function createLightShafts(biomeId, W, H) {
  const look = LIGHT_SHAFT_LOOK[biomeId] || LIGHT_SHAFT_LOOK.stormCourt;
  const mat = new Material({
    shader: "lightShaft",
    uniforms: {
      uColor: { value: new Color().setHex(look.color) },
      uOpacity: { value: look.opacity },
    },
    transparent: true,
    additive: true,
    depthWrite: false,
    doubleSide: true,
    fog: false,
  });
  // Six staggered shafts framing the mid-field & perimeter so 2-3 gentle diagonal rays always grace the diorama.
  const anchors = [
    [-W * 0.42, -H * 0.26, 0.96, 0.11, 1.38],
    [W * 0.38, -H * 0.2, 0.9, 0.29, 1.42],
    [-W * 0.64, H * 0.28, 1.06, 0.47, 1.34],
    [W * 0.62, H * 0.26, 0.94, 0.63, 1.4],
    [-W * 0.18, -H * 0.72, 1.12, 0.79, 1.46],
    [W * 0.24, H * 0.66, 1.02, 0.93, 1.36],
  ];
  const pos = [],
    norm = [],
    uv = [],
    idx = [];
  for (let i = 0; i < anchors.length; i++) {
    const [ax, az, wMul, seed, spread] = anchors[i];
    const h = look.height * (0.9 + (i % 3) * 0.09);
    const hw = look.width * wMul;
    const base = i * 4;
    // aPos = (anchorX, beamHeight, anchorZ); aNorm = (halfWidth, seed, topSpread)
    pos.push(ax, h, az, ax, h, az, ax, h, az, ax, h, az);
    norm.push(hw, seed, spread, hw, seed, spread, hw, seed, spread, hw, seed, spread);
    uv.push(0, 0, 1, 0, 0, 1, 1, 1);
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const mesh = new MeshNode(new Geometry(pos, norm, uv, idx), mat);
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  mesh.freezeStatic();
  return mesh;
}

export function createAurora(W, H) {
  const group = new Node();
  const mat = new Material({
    shader: "aurora",
    transparent: true,
    additive: true,
    depthWrite: false,
    doubleSide: true,
    fog: false,
  });
  const ribbons = [
    { z: -H - 10.8, y: 6.2, span: W * 2.65, height: 9.4, curve: 3.0 },
    { z: -H - 15.0, y: 8.2, span: W * 3.05, height: 11.4, curve: -3.5 },
    { z: -H - 19.4, y: 10.2, span: W * 3.45, height: 12.2, curve: 2.9 },
    { z: -H - 23.8, y: 12.0, span: W * 3.85, height: 11.0, curve: -2.4 },
  ];
  for (const r of ribbons) {
    const segs = 36;
    const pos = [],
      norm = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = (u - 0.5) * r.span;
      const zOff = Math.sin(u * Math.PI * 2) * r.curve + Math.cos(u * Math.PI * 3) * (r.curve * 0.28);
      pos.push(x, r.y, r.z + zOff);
      norm.push(0, 0, 1);
      uv.push(u, 0);
      pos.push(x, r.y + r.height, r.z + zOff - 1.2);
      norm.push(0, 0, 1);
      uv.push(u, 1);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2,
        b = a + 1,
        c = a + 2,
        d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
    const mesh = new MeshNode(new Geometry(pos, norm, uv, idx), mat);
    mesh.renderOrder = 3;
    group.add(mesh);
  }
  const starMat = emissiveMaterial({
    color: 0xe6f8ff,
    emissiveIntensity: 1.32,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const starParts = [];
  for (let i = 0; i < 28; i++) {
    const sx = (i / 27 - 0.5) * W * 3.2 + Math.sin(i * 2.3) * 1.4;
    const sy = 7.2 + (i % 7) * 1.65 + Math.cos(i * 1.7) * 0.45;
    const sz = -H - 12.5 - (i % 5) * 2.6;
    starParts.push(octahedron(0.11 + (i % 3) * 0.04).translate(sx, sy, sz));
  }
  const starMesh = new MeshNode(mergeGeometries(starParts), starMat);
  starMesh.renderOrder = 2;
  group.add(starMesh);
  group.userData.material = mat;
  return group;
}

/** 4 distinct sculpted cover archetypes per biome (24 total), strictly bounded inside each obstacle's collision footprint. */
/** Biome-specific ambient atmospheric particles (rain, snow, glowing spores, rift motes, embers, desert dust). */
export function rlAmbient(renderer, dt, world, opts = {}) {
  const biome = renderer.biome;
  if (!biome || !(dt > 0) || dt > 0.25) return;
  const atm = biomeAtmosphere[biome.id];
  if (!atm) return;
  const density = atmosphereDensity(renderer.maxParticles, renderer.P.n);
  if (density <= 0) return;
  const rate = (opts.menu ? 14 : 22) * density * dt;
  const count = Math.floor(rate) + (Math.random() < rate - Math.floor(rate) ? 1 : 0);
  const W = world?.arena?.W || biome.W || 18;
  const H = world?.arena?.H || biome.H || 18;
  const cx = opts.menu ? 0 : renderer.camX;
  const cz = opts.menu ? 0 : renderer.camZ;

  for (let i = 0; i < count; i++) {
    const x = Math.max(-W - 8, Math.min(W + 8, cx + (Math.random() * 2 - 1) * 20));
    const z = Math.max(-H - 10, Math.min(H + 8, cz + (Math.random() * 2 - 1) * 16));
    switch (biome.id) {
      case "stormCourt":
        renderer.emit(
          x,
          0.5 + Math.random() * 3.1,
          z,
          1.45 + Math.random() * 0.9,
          0.22 + (Math.random() - 0.5) * 0.35,
          0.45,
          1.85,
          0.14,
          hexColor(Math.random() < 0.68 ? 0x6ae4ff : 0xf4c474),
          {
            ambient: true,
            spark: true,
            drag: 0.45,
          },
        );
        break;
      case "snowRidge":
        renderer.emit(
          x,
          3.2 + Math.random() * 4.5,
          z,
          1.8 + Math.random(),
          -1.1 - Math.random() * 0.6,
          0.6,
          2.6,
          0.22,
          hexColor(0xe6f8ff),
          {
            ambient: true,
            drag: 0.2,
          },
        );
        break;
      case "mossBog":
        renderer.emit(
          x,
          0.3 + Math.random() * 2.6,
          z,
          (Math.random() - 0.5) * 0.7,
          0.35 + Math.random() * 0.4,
          (Math.random() - 0.5) * 0.7,
          2.8,
          0.2,
          hexColor(Math.random() < 0.7 ? 0x66ffbe : 0xffe088),
          {
            ambient: true,
            drag: 0.6,
          },
        );
        break;
      case "starHall":
        renderer.emit(
          x,
          0.2 + Math.random() * 2.5,
          z,
          (Math.random() - 0.5) * 0.8,
          0.9 + Math.random() * 0.8,
          (Math.random() - 0.5) * 0.8,
          1.9,
          0.18,
          hexColor(Math.random() < 0.5 ? 0xc27cff : 0xff62b8),
          {
            ambient: true,
            spark: true,
            drag: 0.5,
          },
        );
        break;
      case "emberHill":
        renderer.emit(
          x,
          0.15 + Math.random() * 1.6,
          z,
          (Math.random() - 0.5) * 1.2,
          1.8 + Math.random() * 1.6,
          (Math.random() - 0.5) * 1.2,
          1.8,
          0.19,
          hexColor(Math.random() < 0.6 ? 0xff8a2a : 0xffe078),
          {
            ambient: true,
            spark: true,
            drag: 0.4,
          },
        );
        break;
      default:
        renderer.emit(
          x,
          0.3 + Math.random() * 2.6,
          z,
          2.2 + Math.random() * 1.4,
          0.15,
          (Math.random() - 0.5) * 0.8,
          2.1,
          0.2,
          hexColor(0xf6d896),
          {
            ambient: true,
            drag: 0.3,
          },
        );
    }
  }
}

export function rlSkinParticles(renderer, dt, world) {
  if (!world?.enemies || !(dt > 0) || !renderer.biome) return;
  const col = RL_BIOME_TINT[renderer.biome.id];
  if (!col) return;
  for (const e of world.enemies) {
    if (e.elite && Math.random() < dt * 2.2) {
      renderer.emit(
        e.x + (Math.random() - 0.5) * e.r,
        0.6,
        e.y + (Math.random() - 0.5) * e.r,
        0,
        1.1,
        0,
        0.5,
        0.14,
        col,
        {
          ambient: true,
          spark: true,
          drag: 1.5,
        },
      );
    }
  }
}
