// Soft, organic shapes for the room and its people: tubes swept along a curve (fingers, branches, sleeves,
// scarves, rope), cloth hung from a grid (tent canvas, curtains), lathes that fall in folds (cloaks, hoods)
// and lumpy blobs (tree crowns, snow drifts, hills). Every shape gets smooth normals, so the painterly cel
// shading reads them as cloth, bark and snow instead of as boxes and balls.
import { Geometry } from "./mesh.js";

const TAU = Math.PI * 2;

function hash3(x, y, z, seed) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 144665) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Smooth 3D value noise in 0..1 (cosmetic shapes only: build-time, seeded). */
export function noise3(x, y, z, seed = 1) {
  const ix = Math.floor(x),
    iy = Math.floor(y),
    iz = Math.floor(z);
  const fx = x - ix,
    fy = y - iy,
    fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx),
    sy = fy * fy * (3 - 2 * fy),
    sz = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(ix + dx, iy + dy, iz + dz, seed);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), sx), L(c(0, 1, 0), c(1, 1, 0), sx), sy),
    L(L(c(0, 0, 1), c(1, 0, 1), sx), L(c(0, 1, 1), c(1, 1, 1), sx), sy),
    sz,
  );
}

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t,
    t3 = t2 * t;
  const out = [];
  for (let k = 0; k < 3; k++)
    out.push(
      0.5 *
        (2 * p1[k] +
          (-p0[k] + p2[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
          (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3),
    );
  return out;
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/**
 * A tube swept along a smooth curve through `points` ([[x,y,z], ...]). radius is a number or r(t) for t in 0..1
 * along the curve. Round caps close both ends (a finger tip, a branch tip). flat (0..1) squashes the section
 * (a scarf, a ribbon). The section never twists: frames are carried along the curve.
 */
export function tube(points, radius = 0.1, { segs = 10, steps = 5, capStart = true, capEnd = true, flat = 0 } = {}) {
  const R = typeof radius === "function" ? radius : () => radius;
  // smooth path
  const path = [];
  const n = points.length;
  if (n === 2) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      path.push(points[0].map((v, k) => v + (points[1][k] - v) * t));
    }
  } else {
    for (let i = 0; i < n - 1; i++) {
      const p0 = points[Math.max(0, i - 1)],
        p1 = points[i],
        p2 = points[i + 1],
        p3 = points[Math.min(n - 1, i + 2)];
      for (let s = 0; s < steps; s++) path.push(catmull(p0, p1, p2, p3, s / steps));
    }
    path.push(points[n - 1]);
  }
  const m = path.length;
  // arc length for t
  const len = [0];
  for (let i = 1; i < m; i++) len.push(len[i - 1] + Math.hypot(...sub(path[i], path[i - 1])));
  const total = len[m - 1] || 1;
  // tangents and parallel-transported frames
  const T = path.map((p, i) => norm(sub(path[Math.min(m - 1, i + 1)], path[Math.max(0, i - 1)])));
  let up = Math.abs(T[0][1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let N0 = norm(cross(cross(T[0], up), T[0]));
  const frames = [];
  for (let i = 0; i < m; i++) {
    if (i > 0) {
      const t = T[i];
      N0 = norm(
        sub(
          N0,
          t.map((v) => v * dot(N0, t)),
        ),
      );
    }
    frames.push([N0, norm(cross(T[i], N0))]);
  }
  const pos = [],
    uv = [],
    idx = [];
  const ring = (c, nrm, bin, r, v) => {
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * TAU;
      const ca = Math.cos(a),
        sa = Math.sin(a) * (1 - flat);
      pos.push(
        c[0] + (nrm[0] * ca + bin[0] * sa) * r,
        c[1] + (nrm[1] * ca + bin[1] * sa) * r,
        c[2] + (nrm[2] * ca + bin[2] * sa) * r,
      );
      uv.push(s / segs, v);
    }
  };
  const rings = [];
  const capRings = 3;
  if (capStart) {
    for (let k = capRings; k >= 1; k--) {
      const a = (k / (capRings + 1)) * (Math.PI / 2);
      const r0 = R(0);
      const c = path[0].map((v, j) => v - T[0][j] * Math.sin(a) * r0);
      rings.push(pos.length / segs / 3);
      ring(c, frames[0][0], frames[0][1], r0 * Math.cos(a), 0);
    }
  }
  for (let i = 0; i < m; i++) {
    rings.push(pos.length / segs / 3);
    ring(path[i], frames[i][0], frames[i][1], Math.max(1e-4, R(len[i] / total)), len[i] / total);
  }
  if (capEnd) {
    for (let k = 1; k <= capRings; k++) {
      const a = (k / (capRings + 1)) * (Math.PI / 2);
      const r1 = R(1);
      const c = path[m - 1].map((v, j) => v + T[m - 1][j] * Math.sin(a) * r1);
      rings.push(pos.length / segs / 3);
      ring(c, frames[m - 1][0], frames[m - 1][1], r1 * Math.cos(a), 1);
    }
  }
  const nr = pos.length / 3 / segs;
  for (let j = 0; j < nr - 1; j++)
    for (let s = 0; s < segs; s++) {
      const a = j * segs + s,
        b = j * segs + ((s + 1) % segs),
        c = a + segs,
        d = b + segs;
      idx.push(a, b, c, b, d, c);
    }
  const tipCap = (ringIdx, p, out) => {
    const ci = pos.length / 3;
    pos.push(...p);
    uv.push(0.5, out ? 1 : 0);
    for (let s = 0; s < segs; s++) {
      const a = ringIdx * segs + s,
        b = ringIdx * segs + ((s + 1) % segs);
      if (out) idx.push(a, b, ci);
      else idx.push(b, a, ci);
    }
  };
  tipCap(0, capStart ? path[0].map((v, j) => v - T[0][j] * R(0)) : path[0], false);
  tipCap(nr - 1, capEnd ? path[m - 1].map((v, j) => v + T[m - 1][j] * R(1)) : path[m - 1], true);
  const g = new Geometry(pos, new Float32Array(pos.length), uv, idx);
  g.computeNormals();
  return g;
}

/**
 * A hanging sheet: a w x h grid in XY (facing +z, top edge at y = h/2) bent by offset(u, v) -> [dx, dy, dz],
 * u across 0..1 and v down 0..1. Draw it double-sided.
 */
export function drape(w, h, offset, sx = 24, sy = 16) {
  const pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= sy; j++) {
    const v = j / sy;
    for (let i = 0; i <= sx; i++) {
      const u = i / sx;
      const d = offset ? offset(u, v) : [0, 0, 0];
      pos.push((u - 0.5) * w + d[0], (0.5 - v) * h + d[1], d[2]);
      uv.push(u, 1 - v);
    }
  }
  const row = sx + 1;
  for (let j = 0; j < sy; j++)
    for (let i = 0; i < sx; i++) {
      const a = j * row + i;
      idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
    }
  const g = new Geometry(pos, new Float32Array(pos.length), uv, idx);
  g.computeNormals();
  return g;
}

/**
 * A lathe that falls in soft folds: profile [[radius, y], ...] bottom to top; the folds deepen by depth(v)
 * (v = 0 at the bottom). arc < TAU leaves the front open (a hood's opening faces +z) and makes an open,
 * double-sided sheet; a full turn is closed top and bottom.
 */
export function foldedLathe(points, { segs = 48, folds = 9, depth = () => 0.08, arc = TAU, seed = 3 } = {}) {
  const open = arc < TAU - 1e-3;
  const cols = open ? segs + 1 : segs;
  const a0 = Math.PI / 2 - arc / 2; // the cloth is centred on -z, so the gap faces +z
  const m = points.length;
  const pos = [],
    uv = [],
    idx = [];
  const phase = [];
  for (let k = 0; k < folds + 1; k++) phase.push(hash3(k, 1, 2, seed) * 0.8);
  for (let j = 0; j < m; j++) {
    const [r, y] = points[j];
    const v = j / Math.max(1, m - 1);
    const d = depth(v);
    for (let i = 0; i < cols; i++) {
      const u = i / segs;
      const a = a0 + u * arc;
      // rounded folds with a little irregularity, so the cloth never looks machined
      const f = folds * u + phase[Math.floor(folds * u) % phase.length] * (1 - v);
      const wave = 0.5 - 0.5 * Math.cos(f * TAU);
      const rr = r * (1 + d * (wave - 0.5) * 2 + (noise3(u * 7, v * 3, 0, seed) - 0.5) * d * 0.6);
      pos.push(Math.cos(a) * rr, y, -Math.sin(a) * rr);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < (open ? segs : cols); i++) {
      const a = j * cols + i,
        b = j * cols + ((i + 1) % cols),
        c = a + cols,
        dd = b + cols;
      idx.push(a, b, c, b, dd, c);
    }
  if (!open) {
    for (const [j, top] of [
      [0, false],
      [m - 1, true],
    ]) {
      if (points[j][0] < 1e-4) continue;
      const ci = pos.length / 3;
      pos.push(0, points[j][1], 0);
      uv.push(0.5, top ? 1 : 0);
      for (let i = 0; i < cols; i++) {
        const a = j * cols + i,
          b = j * cols + ((i + 1) % cols);
        if (top) idx.push(a, b, ci);
        else idx.push(b, a, ci);
      }
    }
  }
  const g = new Geometry(pos, new Float32Array(pos.length), uv, idx);
  g.computeNormals();
  return g;
}

/** A lumpy ball of radius ~r: tree crowns, snow drifts, hills, moss. lumps is the relative bump height. */
export function blob(
  r = 1,
  { seed = 1, lumps = 0.22, freq = 1.8, w = 20, h = 14, squash = 1, flatBottom = false } = {},
) {
  const pos = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= h; j++) {
    const v = j / h;
    const th = v * Math.PI;
    for (let i = 0; i < w; i++) {
      const u = i / w;
      const ph = u * TAU;
      let x = Math.sin(th) * Math.cos(ph),
        y = Math.cos(th),
        z = Math.sin(th) * Math.sin(ph);
      const n =
        noise3(x * freq + 5, y * freq + 7, z * freq + 11, seed) * 0.65 +
        noise3(x * freq * 2.3, y * freq * 2.3, z * freq * 2.3, seed + 9) * 0.35;
      const k = r * (1 + (n - 0.5) * 2 * lumps);
      y *= squash;
      if (flatBottom && y < -0.15) y = -0.15 - (y + 0.15) * 0.15;
      pos.push(x * k, y * k, z * k);
      uv.push(u, 1 - v);
    }
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const a = j * w + i,
        b = j * w + ((i + 1) % w),
        c = a + w,
        d = b + w;
      idx.push(a, b, c, b, d, c);
    }
  const g = new Geometry(pos, new Float32Array(pos.length), uv, idx);
  g.computeNormals();
  return g;
}
