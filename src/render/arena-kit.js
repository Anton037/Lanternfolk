// Cached sculpted parts and placement shared by the diorama builders.
import {
  beveledBox as rawBeveledBox,
  cylinder as rawCylinder,
  cone as rawCone,
  octahedron as rawOctahedron,
  torus as rawTorus,
  sculptedRock as rawSculptedRock,
  sculptedCrystal as rawSculptedCrystal,
  sculptedCap as rawSculptedCap,
  snowCoat as rawSnowCoat,
} from "../engine/geometry.js";
import { TAU } from "../core/util.js";
import { GLAZES } from "./palette.js";
import { hexColor } from "./materials.js";
import { MeshNode } from "../engine/scene.js";

const GEO_CACHE = new Map();
function cachedGeo(key, build) {
  let g = GEO_CACHE.get(key);
  if (!g) {
    g = build();
    g.shared = true;
    g._cacheKey = key;
    g.computeBounds();
    GEO_CACHE.set(key, g);
  }
  return g;
}
const qk = (n) => Math.round(n * 10000);
const beveledBox = (w = 1, h = 1, d = 1, b = 0.08) =>
  cachedGeo(`bb:${qk(w)}:${qk(h)}:${qk(d)}:${qk(b)}`, () => rawBeveledBox(w, h, d, b));
const cylinder = (rt = 0.5, rb = 0.5, h = 1, segs = 12, open = false) =>
  cachedGeo(`cyl:${qk(rt)}:${qk(rb)}:${qk(h)}:${segs}:${open ? 1 : 0}`, () => rawCylinder(rt, rb, h, segs, open));
const cone = (r = 0.5, h = 1, segs = 10) => cachedGeo(`cone:${qk(r)}:${qk(h)}:${segs}`, () => rawCone(r, h, segs));
const octahedron = (r = 1) => cachedGeo(`oct:${qk(r)}`, () => rawOctahedron(r));
const torus = (r = 0.5, tube = 0.12, radSegs = 6, tubSegs = 16, arc = TAU) =>
  cachedGeo(`tor:${qk(r)}:${qk(tube)}:${radSegs}:${tubSegs}:${qk(arc)}`, () =>
    rawTorus(r, tube, radSegs, tubSegs, arc),
  );
const sculptedRock = (w = 1, h = 1, d = 1, seed = 1, round = false) => {
  const s = (Math.abs(Math.round(seed)) & 15) + 1;
  return cachedGeo(`rk:${qk(w)}:${qk(h)}:${qk(d)}:${s}:${round ? 1 : 0}`, () => rawSculptedRock(w, h, d, s, round));
};
const sculptedCrystal = (w = 1, h = 1, d = 1, seed = 1) => {
  const s = (Math.abs(Math.round(seed)) & 15) + 1;
  return cachedGeo(`cr:${qk(w)}:${qk(h)}:${qk(d)}:${s}`, () => rawSculptedCrystal(w, h, d, s));
};
const sculptedCap = (r = 1, h = 0.5, seed = 1) => {
  const s = (Math.abs(Math.round(seed)) & 15) + 1;
  return cachedGeo(`cap:${qk(r)}:${qk(h)}:${s}`, () => rawSculptedCap(r, h, s));
};
const snowCoat = (sourceGeo, lift = 0.025, minNy = 0.45) =>
  sourceGeo?._cacheKey
    ? cachedGeo(`sc:${sourceGeo._cacheKey}:${qk(lift)}:${qk(minNy)}`, () => rawSnowCoat(sourceGeo, lift, minNy))
    : rawSnowCoat(sourceGeo, lift, minNy);

export const RL_BIOME_LOOK = GLAZES;
export const RL_BIOME_TINT = Object.fromEntries(Object.entries(GLAZES).map(([id, look]) => [id, hexColor(look.trim)]));

function place(parent, geometry, material, x = 0, y = 0, z = 0, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) {
  const m = new MeshNode(geometry, material);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  parent.add(m);
  return m;
}

/** True when a circle of radius `r` centered at `(x, z)` lies strictly outside the walkable `[-W, W] x [-H, H]` box. */
function safeExterior(x, z, r, W, H, pad = 0.35) {
  return Math.abs(x) - r >= W + pad || Math.abs(z) - r >= H + pad;
}

/** Multi-curtain stylized aurora ribbons & polar starfield strictly outside the Snow Ridge arena bounds. */

export {
  GEO_CACHE,
  beveledBox,
  cylinder,
  cone,
  octahedron,
  torus,
  sculptedRock,
  sculptedCrystal,
  sculptedCap,
  snowCoat,
  place,
  safeExterior,
};
