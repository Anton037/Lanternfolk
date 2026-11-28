import { Node, Material, MeshNode } from "../engine/scene.js";
import { Geometry, mergeGeometries } from "../engine/geometry.js";
import { emissiveMaterial, hexColor } from "./materials.js";
import { octahedron, RL_BIOME_TINT } from "./arena-kit.js";
import { biomeAtmosphere, atmosphereDensity } from "../data/atmosphere.js";
import { FINISH } from "./palette.js";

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
      case "lanternYard":
        if (Math.random() < 0.72) {
          renderer.emit(x, 4 + Math.random() * 4, z, -1.2, -10, 0.8, 0.55, 0.14, hexColor(0x88dce8), {
            ambient: true,
            spark: true,
            drag: 0,
          });
        } else {
          renderer.emit(x, 0.4 + Math.random() * 2.2, z, 0.2, 0.4, 0.1, 2.2, 0.18, hexColor(FINISH.brass), {
            ambient: true,
            drag: 1,
          });
        }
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
