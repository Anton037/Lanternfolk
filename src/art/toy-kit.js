// The whittler's bench: building blocks for Lanternfolk's carved and painted wooden toys (the folk on the cards,
// the Guardians, the table and its lantern). Shapes are turned on a lathe, cut flat from a board, or rounded like a
// whittled knob; faces and folk patterns are painted onto a small canvas (a paint sheet) that the parts map into.
//
// A Toy collects parts by finish:
//   paint  painted wood (vertex colour = the paint, the sheet's alpha paints details over it)
//   bare   unpainted wood (vertex colour = the wood)
//   base   the round wooden stand (kept apart: it never hops, and shadow puppets leave it out)
//   brass  wire, bells, rings
//   glow   lantern light, glowing beads
// Coordinates: the toy stands on y = 0 and faces +x.
import { Geometry, mergeGeometries } from "../engine/mesh.js";
import { Mat4, Vec3, Quat, Euler } from "../engine/math.js";
import { tube } from "../engine/sculpt.js";

const TAU = Math.PI * 2;
const _m = new Mat4(),
  _p = new Vec3(),
  _q = new Quat(),
  _e = new Euler(),
  _s = new Vec3();

// ---------- the paint sheet ----------
const BLANK = 3; // the sheet's left 8 px column is never painted: uv (3/size, 3/size) reads as "no paint"

/** A small canvas that a toy's painted parts share. Regions are packed in shelves. */
export class PaintSheet {
  constructor(size = 256) {
    this.size = size;
    this.canvas = typeof document !== "undefined" ? document.createElement("canvas") : null;
    if (this.canvas) {
      this.canvas.width = this.canvas.height = size;
      this.ctx = this.canvas.getContext("2d");
    }
    this.x = 8;
    this.y = 2;
    this.row = 0;
    this.used = false;
  }
  get blankUv() {
    return BLANK / this.size;
  }
  /** Reserve a w x h pixel rectangle (2 px gutter); falls back to a squeezed rectangle when the sheet is full. */
  region(w, h) {
    w = Math.min(w, this.size - 10);
    h = Math.min(h, this.size - 4);
    if (this.x + w + 2 > this.size) {
      this.x = 8;
      this.y += this.row + 3;
      this.row = 0;
    }
    if (this.y + h + 2 > this.size) {
      // out of room: share the last row (rare; the painter keeps sheets roomy)
      this.y = Math.max(2, this.size - h - 2);
    }
    const r = { x: this.x, y: this.y, w, h };
    this.x += w + 3;
    this.row = Math.max(this.row, h);
    this.used = true;
    return r;
  }
  /** Run draw(ctx) clipped to a region, with the region's origin at its top-left corner. */
  paint(r, draw) {
    const g = this.ctx;
    if (!g) return;
    g.save();
    g.beginPath();
    g.rect(r.x, r.y, r.w, r.h);
    g.clip();
    g.translate(r.x, r.y);
    g.lineCap = "round";
    g.lineJoin = "round";
    draw(g);
    g.restore();
  }
}

// ---------- shape helpers ----------
/** Catmull-Rom smoothing of a lathe profile [[r, y], ...] (bottom to top). */
export function smoothProfile(ctrl, steps = 6) {
  const out = [];
  const m = ctrl.length;
  for (let i = 0; i < m - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)],
      p1 = ctrl[i],
      p2 = ctrl[i + 1],
      p3 = ctrl[Math.min(m - 1, i + 2)];
    for (let s = 0; s < steps; s++) {
      const t = s / steps,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * p1[k] +
              (-p0[k] + p2[k]) * t +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
              (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3),
        ),
      );
    }
  }
  out.push(ctrl[m - 1]);
  return out.map(([r, y]) => [Math.max(0, r), y]);
}

/** Catmull-Rom smoothing of a closed 2D outline. */
export function smoothOutline(ctrl, steps = 5) {
  const out = [];
  const m = ctrl.length;
  for (let i = 0; i < m; i++) {
    const p0 = ctrl[(i - 1 + m) % m],
      p1 = ctrl[i],
      p2 = ctrl[(i + 1) % m],
      p3 = ctrl[(i + 2) % m];
    for (let s = 0; s < steps; s++) {
      const t = s / steps,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * p1[k] +
              (-p0[k] + p2[k]) * t +
              (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
              (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3),
        ),
      );
    }
  }
  return out;
}

/**
 * A turned (lathe) solid around Y from a profile [[r, y], ...] bottom to top, closed at both ends. The seam sits
 * at the back (-x), so u = 0.5 is the front (+x). uv: u around, v = 0 at the top, 1 at the bottom (canvas order).
 * Every vertex carries u, v in `turnUv` so a paint sheet region can be mapped in later.
 */
export function turned(profile, segs = 32) {
  const pos = [],
    uv = [],
    idx = [];
  const m = profile.length;
  const y0 = profile[0][1],
    y1 = profile[m - 1][1];
  const row = segs + 1;
  for (let j = 0; j < m; j++) {
    const [r, y] = profile[j];
    const v = 1 - (y - y0) / (y1 - y0 || 1);
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = Math.PI + u * TAU; // u = 0 at -x (back), 0.5 at +x (front)
      pos.push(Math.cos(a) * r, y, -Math.sin(a) * r);
      uv.push(u, v);
    }
  }
  for (let j = 0; j < m - 1; j++)
    for (let i = 0; i < segs; i++) {
      const a = j * row + i,
        b = a + 1,
        c = a + row,
        d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  // caps
  for (const [j, top] of [
    [0, false],
    [m - 1, true],
  ]) {
    if (profile[j][0] < 1e-4) continue;
    const ci = pos.length / 3;
    pos.push(0, profile[j][1], 0);
    uv.push(0.5, top ? 0 : 1);
    for (let i = 0; i < segs; i++) {
      const a = j * row + i;
      if (top) idx.push(a, ci, a + 1);
      else idx.push(a + 1, ci, a);
    }
  }
  const g = new Geometry(pos, new Float32Array(pos.length), uv, idx);
  g.computeNormals();
  g.turnUv = Float32Array.from(uv);
  return g;
}

/**
 * A whittled ellipsoid (heads, knobs, paws), radii rx, ry, rz, centred on the origin. Without segment counts the
 * detail follows the size, so a bead stays cheap and a head stays round.
 */
export function knob(rx, ry = rx, rz = rx, wSegs, hSegs) {
  const big = Math.max(rx, ry, rz);
  wSegs ??= Math.max(10, Math.min(28, Math.round(big * 130)));
  hSegs ??= Math.max(6, Math.round(wSegs * 0.62));
  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  for (let j = 0; j <= hSegs; j++) {
    const v = j / hSegs;
    const th = v * Math.PI;
    for (let i = 0; i <= wSegs; i++) {
      const u = i / wSegs;
      const ph = Math.PI + u * TAU;
      const x = Math.sin(th) * Math.cos(ph),
        y = Math.cos(th),
        z = -Math.sin(th) * Math.sin(ph);
      pos.push(x * rx, y * ry, z * rz);
      const n = [x / rx, y / ry, z / rz];
      const l = Math.hypot(...n) || 1;
      nor.push(n[0] / l, n[1] / l, n[2] / l);
      uv.push(u, v);
    }
  }
  const row = wSegs + 1;
  for (let j = 0; j < hSegs; j++)
    for (let i = 0; i < wSegs; i++) {
      const a = j * row + i,
        b = a + 1,
        c = a + row,
        d = c + 1;
      if (j > 0) idx.push(a, c, b);
      if (j < hSegs - 1) idx.push(b, c, d);
    }
  return new Geometry(pos, nor, uv, idx);
}

/**
 * A shape cut from a board: outline [[x, y], ...] (any winding, no repeat), thickness along z, a rounded
 * chamfer on both faces. uv on the faces is the outline's bounding box (u right, v down), the edge gets none.
 */
export function flatCut(outline, depth, { bevel = 0.012, steps = 2 } = {}) {
  let shape = outline;
  const area = shape.reduce(
    (s, p, i) => s + p[0] * shape[(i + 1) % shape.length][1] - shape[(i + 1) % shape.length][0] * p[1],
    0,
  );
  if (area < 0) shape = [...shape].reverse();
  const m = shape.length;
  bevel = Math.min(bevel, depth * 0.45);
  const n2 = shape.map((p, i) => {
    const a = shape[(i - 1 + m) % m],
      b = shape[(i + 1) % m];
    const tx = b[0] - a[0],
      ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    return [ty / l, -tx / l];
  });
  const xs = shape.map((p) => p[0]),
    ys = shape.map((p) => p[1]);
  const minx = Math.min(...xs),
    maxx = Math.max(...xs),
    miny = Math.min(...ys),
    maxy = Math.max(...ys);
  const U = (x, y) => [(x - minx) / (maxx - minx || 1), 1 - (y - miny) / (maxy - miny || 1)];
  const pos = [],
    nor = [],
    uv = [],
    face = [],
    idx = [];
  const half = depth / 2;
  const rings = [];
  for (let s = 0; s <= steps; s++) {
    const a = (s / steps) * (Math.PI / 2);
    rings.push({
      inset: bevel * (1 - Math.sin(a)),
      z: half - bevel + Math.cos(a) * bevel,
      nz: Math.cos(a),
      nr: Math.sin(a),
    });
  }
  for (let s = steps; s >= 0; s--) {
    const a = (s / steps) * (Math.PI / 2);
    rings.push({
      inset: bevel * (1 - Math.sin(a)),
      z: -half + bevel - Math.cos(a) * bevel,
      nz: -Math.cos(a),
      nr: Math.sin(a),
    });
  }
  const start = [];
  for (const r of rings) {
    start.push(pos.length / 3);
    for (let i = 0; i < m; i++) {
      pos.push(shape[i][0] - n2[i][0] * r.inset, shape[i][1] - n2[i][1] * r.inset, r.z);
      const nx = n2[i][0] * r.nr,
        ny = n2[i][1] * r.nr;
      const l = Math.hypot(nx, ny, r.nz) || 1;
      nor.push(nx / l, ny / l, r.nz / l);
      uv.push(0, 0);
      face.push(0);
    }
  }
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < m; i++) {
      const a = start[r] + i,
        b = start[r] + ((i + 1) % m),
        c = start[r + 1] + i,
        d = start[r + 1] + ((i + 1) % m);
      idx.push(a, c, b, b, c, d);
    }
  const inner = shape.map((p, i) => [p[0] - n2[i][0] * bevel, p[1] - n2[i][1] * bevel]);
  const tri = earcut(inner);
  for (const [side, z, nz] of [
    [1, half, 1],
    [-1, -half, -1],
  ]) {
    const s0 = pos.length / 3;
    for (const [x, y] of inner) {
      pos.push(x, y, z);
      nor.push(0, 0, nz);
      const t = U(x, y);
      uv.push(side > 0 ? t[0] : 1 - t[0], t[1]);
      face.push(side);
    }
    for (const [a, b, c] of tri) side > 0 ? idx.push(s0 + a, s0 + b, s0 + c) : idx.push(s0 + a, s0 + c, s0 + b);
  }
  const g = new Geometry(pos, nor, uv, idx);
  g.cutUv = Float32Array.from(uv);
  g.cutFace = Int8Array.from(face);
  g.cutBox = [minx, miny, maxx, maxy];
  return g;
}

function earcut(pts) {
  const V = pts.map((_, i) => i);
  const out = [];
  const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  const inTri = (p, a, b, c) => cross(a, b, p) >= 0 && cross(b, c, p) >= 0 && cross(c, a, p) >= 0;
  let guard = 0;
  while (V.length > 3 && guard++ < 20000) {
    let cut = false;
    for (let i = 0; i < V.length; i++) {
      const a = V[(i - 1 + V.length) % V.length],
        b = V[i],
        c = V[(i + 1) % V.length];
      if (cross(pts[a], pts[b], pts[c]) <= 1e-12) continue;
      let ok = true;
      for (const o of V)
        if (o !== a && o !== b && o !== c && inTri(pts[o], pts[a], pts[b], pts[c])) {
          ok = false;
          break;
        }
      if (!ok) continue;
      out.push([a, b, c]);
      V.splice(i, 1);
      cut = true;
      break;
    }
    if (!cut) {
      // a sliver left: fan the rest
      for (let i = 1; i < V.length - 1; i++) out.push([V[0], V[i], V[i + 1]]);
      return out;
    }
  }
  if (V.length === 3) out.push([V[0], V[1], V[2]]);
  return out;
}

/** Move/rotate/scale a geometry in place: {x, y, z, rx, ry, rz, s | sx, sy, sz}. */
export function place(g, o = {}) {
  _p.set(o.x || 0, o.y || 0, o.z || 0);
  _e.set(o.rx || 0, o.ry || 0, o.rz || 0, "XYZ");
  _q.setFromEuler(_e);
  _s.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
  _m.compose(_p, _q, _s);
  g.applyMatrix4(_m);
  return g;
}

/** Stand a part (built along +y from the origin) at point `at`, pointing along `dir`, scaled by s. */
export function aim(g, at, dir, s = 1) {
  const Y = norm(dir);
  const ref = Math.abs(Y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const X = norm(cross(Y, ref));
  const Z = cross(X, Y);
  _m.elements.set([
    X[0] * s,
    X[1] * s,
    X[2] * s,
    0,
    Y[0] * s,
    Y[1] * s,
    Y[2] * s,
    0,
    Z[0] * s,
    Z[1] * s,
    Z[2] * s,
    0,
    at[0],
    at[1],
    at[2],
    1,
  ]);
  g.applyMatrix4(_m);
  return g;
}

function setAllUv(g, u, v) {
  const uv = g.uvs;
  for (let i = 0; i < uv.length; i += 2) {
    uv[i] = u;
    uv[i + 1] = v;
  }
  g.version++;
}

/** Keep only the triangles of g for which keep(a, b, c) holds (indices of the three corners), un-indexed. */
function splitTriangles(g, test) {
  const idx = g.indices;
  const n = idx ? idx.length : g.vertexCount;
  const P = g.positions,
    N = g.normals,
    UV = g.uvs,
    C = g.colors;
  const lists = [
    { pos: [], nor: [], uv: [], col: [] },
    { pos: [], nor: [], uv: [], col: [] },
  ];
  for (let t = 0; t < n; t += 3) {
    const tri = [0, 1, 2].map((k) => (idx ? idx[t + k] : t + k));
    const L = lists[test(...tri) ? 1 : 0];
    for (const i of tri) {
      L.pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
      L.nor.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
      L.uv.push(UV[i * 2], UV[i * 2 + 1]);
      if (C) L.col.push(C[i * 3], C[i * 3 + 1], C[i * 3 + 2]);
    }
  }
  return lists.map((L) => {
    const vc = L.pos.length / 3;
    const ind = vc > 65535 ? new Uint32Array(vc) : new Uint16Array(vc);
    for (let i = 0; i < vc; i++) ind[i] = i;
    return new Geometry(L.pos, L.nor, L.uv, ind, C ? L.col : null);
  });
}

const hexRgb = (c) => [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255];

// ---------- the toy ----------
export class Toy {
  /** sheet: a size for a paint sheet of its own, or a PaintSheet shared with other toys (a Guardian's parts). */
  constructor(sheet = 256) {
    this.sheet = typeof sheet === "number" ? new PaintSheet(sheet) : sheet;
    this.parts = { paint: [], bare: [], base: [], brass: [], glow: [] };
  }

  _blank(g) {
    const b = this.sheet.blankUv;
    setAllUv(g, b, b);
  }

  /** Add a geometry of one finish with a colour (painted parts get no sheet paint). */
  add(kind, g, color = 0xffffff) {
    if (color != null) g.setColor(color);
    if (kind === "paint" && !g._painted) this._blank(g);
    this.parts[kind].push(g);
    return g;
  }

  /**
   * Paint a turned part around its body. draw(ctx, W, H) paints a W x H region where x runs round the part
   * (0 = back, W/2 = front, +x) and y runs from its top (0) to its bottom (H). Call before place().
   */
  paintTurned(g, w, h, draw) {
    const r = this.sheet.region(w, h);
    this.sheet.paint(r, (ctx) => draw(ctx, r.w, r.h));
    const s = this.sheet.size;
    const src = g.turnUv;
    for (let i = 0; i < g.uvs.length; i += 2) {
      g.uvs[i] = (r.x + src[i] * r.w) / s;
      g.uvs[i + 1] = (r.y + src[i + 1] * r.h) / s;
    }
    g.version++;
    g._painted = true;
    return g;
  }

  /** Paint both faces of a flat-cut part: draw(ctx, W, H, box) in the outline's bounding box (y down). */
  paintCut(g, w, h, draw) {
    const r = this.sheet.region(w, h);
    this.sheet.paint(r, (ctx) => draw(ctx, r.w, r.h, g.cutBox));
    const s = this.sheet.size,
      b = this.sheet.blankUv;
    for (let i = 0, k = 0; i < g.uvs.length; i += 2, k++) {
      if (!g.cutFace[k]) {
        g.uvs[i] = g.uvs[i + 1] = b;
        continue;
      }
      g.uvs[i] = (r.x + g.cutUv[i] * r.w) / s;
      g.uvs[i + 1] = (r.y + g.cutUv[i + 1] * r.h) / s;
    }
    g.version++;
    g._painted = true;
    return g;
  }

  /**
   * Paint the side of an already placed part that faces `dir` (a unit axis such as [1, 0, 0]), projected
   * flat: a face on a head, a bib on a chest. view = [a0, b0, a1, b1]: the window on the projection plane
   * (a = right, b = up as seen looking back along dir). draw(ctx, W, H, toPx) gets toPx(a, b) -> [px, py].
   * Triangles facing away keep no paint. Returns the geometry (now un-indexed).
   */
  paintFacing(g, dir, view, pxPerUnit, draw, minFacing = 0.08) {
    const [a0, b0, a1, b1] = view;
    const w = Math.max(8, Math.round((a1 - a0) * pxPerUnit)),
      h = Math.max(8, Math.round((b1 - b0) * pxPerUnit));
    const r = this.sheet.region(w, h);
    // projection axes: right (a) and up (b) as seen from +dir looking back
    const D = dir;
    const up = Math.abs(D[1]) > 0.9 ? [0, 0, -1] : [0, 1, 0];
    const right = norm(cross(up, D));
    const upv = cross(D, right);
    const toPx = (a, b) => [((a - a0) / (a1 - a0)) * r.w, ((b1 - b) / (b1 - b0)) * r.h];
    this.sheet.paint(r, (ctx) => draw(ctx, r.w, r.h, toPx));
    const N = g.normals;
    const facing = (i) => N[i * 3] * D[0] + N[i * 3 + 1] * D[1] + N[i * 3 + 2] * D[2] > minFacing;
    const [back, front] = splitTriangles(g, (a, b, c) => facing(a) && facing(b) && facing(c));
    const s = this.sheet.size,
      bl = this.sheet.blankUv;
    setAllUv(back, bl, bl);
    const P = front.positions;
    for (let i = 0, k = 0; i < P.length; i += 3, k += 2) {
      const p = [P[i], P[i + 1], P[i + 2]];
      const a = dot(p, right),
        b = dot(p, upv);
      const [px, py] = toPx(a, b);
      front.uvs[k] = (r.x + Math.min(r.w, Math.max(0, px))) / s;
      front.uvs[k + 1] = (r.y + Math.min(r.h, Math.max(0, py))) / s;
    }
    const out = mergeGeometries([back, front]);
    out._painted = true;
    return out;
  }

  /** Brass wire along a curve. */
  wire(points, r = 0.008, color = 0xd9a441) {
    return this.add("brass", tube(points, r, { segs: 6, steps: 5 }), color);
  }

  /** The round wooden stand every folk figure is glued to. */
  stand(radius = 0.4, color = 0x8a5a36, h = 0.085) {
    const g = turned(
      smoothProfile(
        [
          [radius * 0.94, 0],
          [radius * 1.04, h * 0.18],
          [radius * 1.06, h * 0.5],
          [radius * 1.02, h * 0.85],
          [radius * 0.9, h],
          [0.001, h],
        ],
        3,
      ),
      48,
    );
    return this.add("base", g, color);
  }

  /** Merge each finish into one geometry (null when empty). */
  finish() {
    const out = { sheet: this.sheet.used ? this.sheet.canvas : null };
    for (const k of Object.keys(this.parts)) out[k] = this.parts[k].length ? mergeGeometries(this.parts[k]) : null;
    let top = 0;
    for (const k of ["paint", "bare", "brass", "glow"]) if (out[k]) top = Math.max(top, out[k].computeBounds().max.y);
    out.height = top || 0.6;
    return out;
  }
}

/** Colour a geometry per vertex: fn(x, y, z) -> 0xRRGGBB (soft blends for big painted bands). */
export function tint(g, fn) {
  const P = g.positions;
  const col = new Float32Array(P.length);
  for (let i = 0; i < P.length; i += 3) col.set(hexRgb(fn(P[i], P[i + 1], P[i + 2])), i);
  g.colors = col;
  g.version++;
  return g;
}

function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function norm(a) {
  const l = Math.hypot(...a) || 1;
  return a.map((v) => v / l);
}

// ---------- shared painting strokes ----------
/** A painted face: kind round eyes with a catch-light, a nose, a little smile and rosy cheeks. */
export function paintFace(ctx, toPx, k, o = {}) {
  const {
    eyeX = 0.09, // half distance between the eyes (plane units)
    eyeY = 0.04,
    eyeR = 0.032,
    eyeH = 1.25,
    ink = "#2a1a16",
    nose = null, // { y, r, color }
    mouth = 0.04, // smile width, 0 = none
    mouthY = -0.06,
    cheeks = "#ee9a8a",
    cheekX = 0.15,
    cheekY = -0.03,
    lids = false,
    lashes = false,
  } = o;
  const P = (a, b) => toPx(a, b);
  if (cheeks)
    for (const s of [-1, 1]) {
      const [x, y] = P(s * cheekX, cheekY);
      const g = ctx.createRadialGradient(x, y, 0, x, y, eyeR * k * 1.4);
      g.addColorStop(0, cheeks);
      g.addColorStop(1, "rgba(238,154,138,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, eyeR * k * 1.4, 0, TAU);
      ctx.fill();
    }
  for (const s of [-1, 1]) {
    const [x, y] = P(s * eyeX, eyeY);
    ctx.fillStyle = ink;
    if (lids) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.5, eyeR * k * 0.45);
      ctx.beginPath();
      ctx.arc(x, y, eyeR * k, Math.PI * 1.1, Math.PI * 1.9, false);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(x, y, eyeR * k, eyeR * k * eyeH, 0, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "#fffaf0";
      ctx.beginPath();
      ctx.arc(x + eyeR * k * 0.3, y - eyeR * k * 0.45, eyeR * k * 0.34, 0, TAU);
      ctx.fill();
    }
    if (lashes) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1, eyeR * k * 0.2);
      for (const d of [-0.6, 0, 0.6]) {
        ctx.beginPath();
        ctx.moveTo(x + Math.sin(d) * eyeR * k * 1.1 * s, y - eyeR * k * eyeH);
        ctx.lineTo(x + Math.sin(d) * eyeR * k * 1.6 * s, y - eyeR * k * eyeH * 1.45);
        ctx.stroke();
      }
    }
  }
  if (nose) {
    const [x, y] = P(0, nose.y);
    ctx.fillStyle = nose.color || "#e88a8a";
    ctx.beginPath();
    ctx.ellipse(x, y, nose.r * k, nose.r * k * 0.75, 0, 0, TAU);
    ctx.fill();
  }
  if (mouth) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = Math.max(1.4, eyeR * k * 0.32);
    const [x, y] = P(0, mouthY);
    const w = mouth * k;
    ctx.beginPath();
    ctx.moveTo(x - w, y - w * 0.15);
    ctx.quadraticCurveTo(x - w * 0.5, y + w * 0.55, x, y);
    ctx.quadraticCurveTo(x + w * 0.5, y + w * 0.55, x + w, y - w * 0.15);
    ctx.stroke();
  }
}

/** A row of painted dots between y0 and y1 of a region (folk trim). */
export function dotBand(ctx, W, y, n, r, color) {
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.arc(((i + 0.5) / n) * W, y, r, 0, TAU);
    ctx.fill();
  }
}

/** A five-petal painted flower (folk motif). */
export function flower(ctx, x, y, r, petal, heart = "#f2c040") {
  ctx.fillStyle = petal;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU - Math.PI / 2;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.42, r * 0.28, a, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = heart;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.26, 0, TAU);
  ctx.fill();
}

export { TAU };
