// Tubes swept smoothly along a curve, for the carved toys' bendy parts: tails, wire, antlers, stems, roots and
// rope. Every tube gets smooth normals and rounded caps, so the painterly cel shading reads it as turned wood.
import { Geometry } from "./mesh.js";

const TAU = Math.PI * 2;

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
