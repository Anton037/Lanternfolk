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
    part(G_OCT, IVORY, { y: 0.62, sx: 0.76, sy: 0.12, sz: 0.34 }),
    part(G_BEV, BRASS, { x: -0.18, y: 0.62, sx: 0.32, sy: 0.14, sz: 0.18 }),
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
  return octahedron(0.32).scale(0.85, 1.45, 0.85);
}

export function healCrossGeometry() {
  return mergeGeometries([
    part(G_BEV, 0x72ffbe, { sx: 0.56, sy: 0.18, sz: 0.18 }),
    part(G_BEV, 0x72ffbe, { sx: 0.18, sy: 0.56, sz: 0.18 }),
    part(G_BEV, 0x72ffbe, { sx: 0.18, sy: 0.18, sz: 0.56 }),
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
