// Shared building blocks for the 3D room: unit primitives, a material cache, a node helper,
// a small seeded random, and the light rig that feeds the engine's 16 point lights.
import { MeshNode, Node } from "../engine/scene.js";
import { Color } from "../engine/math.js";
import { beveledBox, box, cylinder, cone, sphere, torus, closedLathe, plane } from "../engine/geometry.js";
import { worldMaterial, emissiveMaterial } from "../art/materials.js";

export const BEV = beveledBox(1, 1, 1, 0.12);
export const BEV_THIN = beveledBox(1, 1, 1, 0.03);
export const BOX = box(1, 1, 1);
export const CYL = cylinder(0.5, 0.5, 1, 24);
export const CYL8 = cylinder(0.5, 0.5, 1, 8);
export const CONE = cone(0.5, 1, 16);
export const SPH = sphere(0.5, 18, 12);
export const SPH_LO = sphere(0.5, 10, 7);
export const TOR = torus(0.5, 0.06, 8, 28);
export const TOR_FAT = torus(0.5, 0.16, 10, 28);
export const LANTERN = closedLathe(
  [
    [0.3, 0.0],
    [0.46, 0.22],
    [0.48, 0.72],
    [0.3, 1.0],
  ],
  16,
);
// a flat quad lying on the table (XZ), facing up; uv (0,0) is the far-left corner, so a canvas painted
// upright reads correctly from the Keeper's seat
export const FLAT = (() => {
  const g = plane(1, 1, 1, 1);
  const p = g.positions,
    n = g.normals,
    uv = g.uvs;
  for (let i = 1; i < uv.length; i += 2) uv[i] = 1 - uv[i];
  for (let i = 0; i < p.length; i += 3) {
    const y = p[i + 1];
    p[i + 1] = 0;
    p[i + 2] = -y;
    n[i] = 0;
    n[i + 1] = 1;
    n[i + 2] = 0;
  }
  return g;
})();

const mats = new Map();
export function mat(color, surface = "wood", extra = {}) {
  const key = color + surface + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, worldMaterial({ color, surface, ...extra }));
  return mats.get(key);
}
export function glowMat(color, k = 1.4, extra = {}) {
  const key = "glow" + color + k + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, emissiveMaterial({ color, emissiveIntensity: k, ...extra }));
  return mats.get(key);
}
/** A fresh (not shared) material, for things that fade or change colour on their own. */
export const ownGlow = (color, k = 1.4, extra = {}) => emissiveMaterial({ color, emissiveIntensity: k, ...extra });
export const ownMat = (color, surface = "wood", extra = {}) => worldMaterial({ color, surface, ...extra });

export function add(geo, material, p = {}, parent) {
  const m = new MeshNode(geo, material);
  place(m, p);
  if (parent) parent.add(m);
  return m;
}
export function group(p = {}, parent) {
  const n = new Node();
  place(n, p);
  if (parent) parent.add(n);
  return n;
}
export function place(n, p) {
  n.position.set(p.x || 0, p.y || 0, p.z || 0);
  n.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
  if (p.s != null) n.scale.set(p.s, p.s, p.s);
  if (p.sx != null || p.sy != null || p.sz != null) n.scale.set(p.sx ?? p.s ?? 1, p.sy ?? p.s ?? 1, p.sz ?? p.s ?? 1);
  return n;
}

export function seeded(seed = 7) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/**
 * Every light in the room registers here; each frame the strongest 16 (by priority, then intensity)
 * go to the engine. A light can flicker on its own and fade smoothly towards a target intensity.
 */
export class LightRig {
  constructor() {
    this.lights = [];
  }
  add({ x = 0, y = 1, z = 0, color = 0xffc070, radius = 5, intensity = 1, flicker = 0, priority = 1, seed = 0 } = {}) {
    const c = new Color(color);
    const l = {
      x,
      y,
      z,
      r: c.r,
      g: c.g,
      b: c.b,
      radius,
      intensity,
      target: intensity,
      flicker,
      priority,
      seed: seed || Math.random() * 100,
      now: intensity,
      fade: 4,
    };
    this.lights.push(l);
    return l;
  }
  remove(l) {
    const i = this.lights.indexOf(l);
    if (i >= 0) this.lights.splice(i, 1);
  }
  setColor(l, hex) {
    const c = new Color(hex);
    l.r = c.r;
    l.g = c.g;
    l.b = c.b;
  }
  update(scene, t, dt, dim = 1) {
    const k = 1 - Math.exp(-dt * 4);
    for (const l of this.lights) {
      l.now += (l.target - l.now) * Math.min(1, k * (l.fade / 4));
    }
    const live = this.lights.filter((l) => l.now > 0.01).sort((a, b) => b.priority - a.priority || b.now - a.now);
    for (let i = 0; i < 16; i++) {
      const slot = scene.pointLights[i];
      const l = live[i];
      if (!l) {
        slot.intensity = 0;
        continue;
      }
      const fl = l.flicker
        ? 1 -
          l.flicker *
            (0.5 +
              0.5 * Math.sin(t * 13.1 + l.seed) * Math.sin(t * 7.3 + l.seed * 2.1) +
              0.3 * Math.sin(t * 23 + l.seed * 5))
        : 1;
      slot.x = l.x;
      slot.y = l.y;
      slot.z = l.z;
      slot.r = l.r;
      slot.g = l.g;
      slot.b = l.b;
      slot.radius = l.radius;
      slot.intensity = l.now * fl * (l.priority >= 3 ? 1 : dim);
    }
  }
}

// easing
export const ease = {
  out: (t) => 1 - (1 - t) * (1 - t),
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  in: (t) => t * t,
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/**
 * Stretch a y-axis primitive (cylinder, capsule-ish sphere) from point a to point b; the node keeps
 * that transform until the next call. r is the radius scale (x and z).
 */
export function limb(node, a, b, r = 1, rz = r) {
  if (!node._limb) {
    node._limb = true;
    node.updateLocalMatrix = function () {};
  }
  let dx = b.x - a.x,
    dy = b.y - a.y,
    dz = b.z - a.z;
  const len = Math.hypot(dx, dy, dz) || 1e-6;
  dx /= len;
  dy /= len;
  dz /= len;
  // x axis: perpendicular to the limb, as close to world x as possible
  let xx = 1 - dx * dx,
    xy = -dx * dy,
    xz = -dx * dz;
  let xl = Math.hypot(xx, xy, xz);
  if (xl < 1e-4) {
    xx = 0;
    xy = -dz;
    xz = dy;
    xl = Math.hypot(xx, xy, xz) || 1;
  }
  xx /= xl;
  xy /= xl;
  xz /= xl;
  const zx = xy * dz - xz * dy,
    zy = xz * dx - xx * dz,
    zz = xx * dy - xy * dx;
  const e = node.localMatrix.elements;
  e[0] = xx * r;
  e[1] = xy * r;
  e[2] = xz * r;
  e[3] = 0;
  e[4] = dx * len;
  e[5] = dy * len;
  e[6] = dz * len;
  e[7] = 0;
  e[8] = zx * rz;
  e[9] = zy * rz;
  e[10] = zz * rz;
  e[11] = 0;
  e[12] = (a.x + b.x) / 2;
  e[13] = (a.y + b.y) / 2;
  e[14] = (a.z + b.z) / 2;
  e[15] = 1;
  node._isIdentity = false;
  node._matrixDirty = true;
}
