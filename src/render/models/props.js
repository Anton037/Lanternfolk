import { mergeGeometries, torus, cylinder, octahedron, Geometry } from "../../engine/geometry.js";
import { part, G_LANTERN, IVORY, G_OCT, BRASS, G_BEV, G_POT, G_CONE6, IRON } from "./kit.js";
import { FINISH } from "../palette.js";

export function wingDroneGeometry() {
  return mergeGeometries([
    part(G_LANTERN, IVORY, { y: 0.64, sx: 0.44, sy: 0.46, sz: 0.44 }),
    part(G_OCT, BRASS, { x: -0.06, y: 0.86, z: -0.3, ry: 0.35, sx: 0.42, sy: 0.08, sz: 0.26 }),
    part(G_OCT, BRASS, { x: -0.06, y: 0.86, z: 0.3, ry: -0.35, sx: 0.42, sy: 0.08, sz: 0.26 }),
  ]);
}

export function orbitBladeGeometry() {
  return mergeGeometries([
    // Forged twin-edged ivory crystal crescent blade with central brass hub & glowing wing bevels
    part(G_OCT, IVORY, { x: 0.14, y: 0.62, sx: 0.86, sy: 0.1, sz: 0.32 }),
    part(G_OCT, 0xe8f6ff, { x: -0.06, y: 0.62, z: -0.22, ry: 0.42, sx: 0.48, sy: 0.08, sz: 0.16 }),
    part(G_OCT, 0xe8f6ff, { x: -0.06, y: 0.62, z: 0.22, ry: -0.42, sx: 0.48, sy: 0.08, sz: 0.16 }),
    part(torus(0.18, 0.036, 5, 10), BRASS, { x: -0.14, y: 0.62, rx: Math.PI / 2 }),
  ]);
}

export function rocketProjectileGeometry() {
  return mergeGeometries([
    part(G_POT, BRASS, { x: -0.3, rz: -Math.PI / 2, sx: 0.26, sy: 0.66, sz: 0.26 }),
    part(G_CONE6, FINISH.vermilion, { x: 0.44, rz: -Math.PI / 2, sx: 0.24, sy: 0.26, sz: 0.24 }),
    part(G_BEV, IRON, { x: -0.26, sx: 0.2, sy: 0.06, sz: 0.44 }),
    part(G_BEV, IRON, { x: -0.26, sx: 0.2, sy: 0.44, sz: 0.06 }),
  ]);
}

export function discGeometry() {
  return mergeGeometries([
    part(torus(0.75, 0.13, 5, 16), IVORY, { rx: Math.PI / 2 }),
    part(cylinder(0.42, 0.42, 0.12, 8), BRASS, {}),
  ]);
}

export function shardGeometry() {
  // Multi-faceted 3-crystal gem cluster with metallic girdle collar & bright gleaming crown facets
  return mergeGeometries([
    part(octahedron(0.32), 0xffffff, { sx: 0.82, sy: 1.52, sz: 0.82 }),
    part(octahedron(0.2), 0xd2e4ec, { x: 0.22, y: -0.06, z: 0.06, rz: -0.38, sx: 0.72, sy: 1.38, sz: 0.72 }),
    part(octahedron(0.17), 0xc2d8e4, { x: -0.2, y: -0.1, z: -0.12, rz: 0.44, rx: -0.22, sx: 0.68, sy: 1.24, sz: 0.68 }),
    part(torus(0.27, 0.038, 5, 10), 0xead2a4, { y: -0.05, rx: Math.PI / 2, rz: 0.3 }),
  ]);
}

export function healCrossGeometry() {
  // Handcrafted apothecary medkit: faceted emerald crystal cross framed inside a gleaming brass halo & gold core jewel
  return mergeGeometries([
    part(G_BEV, 0x6cffb8, { sx: 0.58, sy: 0.17, sz: 0.17 }),
    part(G_BEV, 0x6cffb8, { sx: 0.17, sy: 0.58, sz: 0.17 }),
    part(G_BEV, 0x6cffb8, { sx: 0.17, sy: 0.17, sz: 0.58 }),
    part(octahedron(0.18), 0xf6fff8, { sx: 1.0, sy: 1.0, sz: 1.0 }),
    part(torus(0.4, 0.042, 5, 14), 0xf2c672, { rx: Math.PI / 2 }),
    part(torus(0.38, 0.032, 5, 12), 0xffe4a0, { ry: Math.PI / 4 }),
  ]);
}

export function shieldArcGeometry() {
  // Seamless curved energy buckler with brighter top/bottom energy rims (zero overlapping seams)
  const segs = 16;
  const rows = 4;
  const r = 1.24;
  const y0 = 0.24;
  const h = 1.24;
  const pos = [];
  const norm = [];
  const uv = [];
  const col = [];
  const idx = [];
  for (let ry = 0; ry <= rows; ry++) {
    const v = ry / rows;
    const y = y0 + v * h;
    const bulge = 1 + Math.sin(v * Math.PI) * 0.06;
    const edgeGlow = ry === 0 || ry === rows ? 1.0 : 0.72;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = -0.84 + u * 1.68;
      const ca = Math.cos(a),
        sa = Math.sin(a);
      pos.push(ca * r * bulge, y, sa * r * bulge);
      norm.push(ca, 0, sa);
      uv.push(u, v);
      const sideGlow = i === 0 || i === segs ? 1.0 : edgeGlow;
      col.push(sideGlow * 0.86, sideGlow * 0.96, sideGlow);
    }
  }
  const stride = segs + 1;
  for (let ry = 0; ry < rows; ry++) {
    for (let i = 0; i < segs; i++) {
      const a = ry * stride + i;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  return new Geometry(pos, norm, uv, idx, col);
}

export function debrisGeometry() {
  return octahedron(0.5);
}
