// Indexed meshes, animated part metadata and geometry transforms.
import { Color, Euler, Quat, Mat4, Vec3, Box3 } from "./math.js";

const TAU = Math.PI * 2;
const radialAxis = (mode) => (mode - 8) * TAU * 4;
export const radialStrideMode = (angle) => 8 + (((angle % TAU) + TAU) % TAU) / (4 * TAU);
const _col = new Color();
const _e = new Euler();
const _q = new Quat();
const _m = new Mat4();
const _p = new Vec3();
const _s = new Vec3();

function partRotation(x, y, z) {
  _q.setFromEuler(_e.set(x, y, z));
  return _m.compose(_p.set(0, 0, 0), _q, _s.set(1, 1, 1));
}

export class Geometry {
  constructor(positions, normals, uvs, indices, colors = null, partMeta = null) {
    this.positions = positions instanceof Float32Array ? positions : new Float32Array(positions);
    this.normals = normals instanceof Float32Array ? normals : new Float32Array(normals);
    this.uvs = uvs instanceof Float32Array ? uvs : new Float32Array(uvs);
    const vCount = this.positions.length / 3;
    if (indices) {
      if (indices instanceof Uint16Array || indices instanceof Uint32Array) this.indices = indices;
      else this.indices = vCount > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);
    } else {
      this.indices = null;
    }
    this.colors = colors ? (colors instanceof Float32Array ? colors : new Float32Array(colors)) : null;
    this.partMeta = partMeta ? (partMeta instanceof Float32Array ? partMeta : new Float32Array(partMeta)) : null;
    this.bounds = null;
    this.boundingSphere = null;
    this.version = 1;
    this._gpu = null;
    this._disposed = false;
  }
  get vertexCount() {
    return this.positions.length / 3;
  }
  get triangleCount() {
    return this.indices ? this.indices.length / 3 : this.positions.length / 9;
  }
  computeBounds() {
    if (this.bounds && this._boundsVersion === this.version) return this.bounds;
    const b = (this.bounds ||= new Box3()).makeEmpty();
    const p = this.positions;
    for (let i = 0; i < p.length; i += 3) b.expandByXYZ(p[i], p[i + 1], p[i + 2]);
    this._boundsVersion = this.version;
    return b;
  }
  computeBoundingSphere() {
    if (this.boundingSphere && this._sphereVersion === this.version) return this.boundingSphere;
    const b = this.computeBounds();
    const s = (this.boundingSphere ||= { cx: 0, cy: 0, cz: 0, r: 0 });
    if (b.isEmpty()) {
      s.cx = 0;
      s.cy = 0;
      s.cz = 0;
      s.r = 0;
      this._sphereVersion = this.version;
      return s;
    }
    const cx = (b.min.x + b.max.x) * 0.5;
    const cy = (b.min.y + b.max.y) * 0.5;
    const cz = (b.min.z + b.max.z) * 0.5;
    let maxR2 = 0;
    const p = this.positions;
    for (let i = 0; i < p.length; i += 3) {
      const dx = p[i] - cx;
      const dy = p[i + 1] - cy;
      const dz = p[i + 2] - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > maxR2) maxR2 = d2;
    }
    s.cx = cx;
    s.cy = cy;
    s.cz = cz;
    s.r = Math.sqrt(maxR2);
    this._sphereVersion = this.version;
    return s;
  }
  setPartMeta(kind, pivotY = 0, pivotAux = 0, phaseOffset = 0) {
    const n = this.vertexCount;
    const m = (this.partMeta ||= new Float32Array(n * 4));
    for (let i = 0; i < n * 4; i += 4) {
      m[i] = kind;
      m[i + 1] = pivotY;
      m[i + 2] = pivotAux;
      m[i + 3] = phaseOffset;
    }
    this.version++;
    return this;
  }
  clone() {
    return new Geometry(
      new Float32Array(this.positions),
      new Float32Array(this.normals),
      new Float32Array(this.uvs),
      this.indices
        ? this.indices instanceof Uint32Array
          ? new Uint32Array(this.indices)
          : new Uint16Array(this.indices)
        : null,
      this.colors ? new Float32Array(this.colors) : null,
      this.partMeta ? new Float32Array(this.partMeta) : null,
    );
  }
  translate(dx, dy, dz) {
    if (this.shared) return this.clone().translate(dx, dy, dz);
    const p = this.positions;
    for (let i = 0; i < p.length; i += 3) {
      p[i] += dx;
      p[i + 1] += dy;
      p[i + 2] += dz;
    }
    if (this.partMeta) {
      const m = this.partMeta;
      for (let i = 0; i < m.length; i += 4) {
        const k = m[i];
        if (k > 0.5) {
          m[i + 1] += dy;
          if (k >= 8) {
            const a = radialAxis(k);
            m[i + 2] += dx * Math.cos(a) + dz * Math.sin(a);
          } else m[i + 2] += k < 1.5 || (k > 4.5 && k < 5.5) ? dz : dx;
        }
      }
    }
    this.bounds = null;
    this.boundingSphere = null;
    this.version++;
    return this;
  }
  scale(sx, sy = sx, sz = sx) {
    if (this.shared) return this.clone().scale(sx, sy, sz);
    const p = this.positions,
      n = this.normals;
    const ix = sx ? 1 / sx : 0,
      iy = sy ? 1 / sy : 0,
      iz = sz ? 1 / sz : 0;
    for (let i = 0; i < p.length; i += 3) {
      p[i] *= sx;
      p[i + 1] *= sy;
      p[i + 2] *= sz;
      const nx = n[i] * ix,
        ny = n[i + 1] * iy,
        nz = n[i + 2] * iz;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      n[i] = nx / l;
      n[i + 1] = ny / l;
      n[i + 2] = nz / l;
    }
    if (this.partMeta) {
      const m = this.partMeta;
      for (let i = 0; i < m.length; i += 4) {
        const k = m[i];
        if (k > 0.5) {
          m[i + 1] *= sy;
          if (k >= 8) {
            const a = radialAxis(k),
              x = Math.cos(a) * sx,
              z = Math.sin(a) * sz;
            m[i] = radialStrideMode(Math.atan2(z, x));
            m[i + 2] *= Math.hypot(x, z);
          } else m[i + 2] *= k < 1.5 || (k > 4.5 && k < 5.5) ? sz : sx;
        }
      }
    }
    if (sx * sy * sz < 0) this._flipWinding();
    this.bounds = null;
    this.boundingSphere = null;
    this.version++;
    return this;
  }
  rotateX(a) {
    if (this.shared) return this.clone().rotateX(a);
    if (this.partMeta) return this.applyMatrix4(partRotation(a, 0, 0));
    const c = Math.cos(a),
      s = Math.sin(a),
      p = this.positions,
      n = this.normals;
    for (let i = 0; i < p.length; i += 3) {
      const y = p[i + 1],
        z = p[i + 2];
      p[i + 1] = y * c - z * s;
      p[i + 2] = y * s + z * c;
      const ny = n[i + 1],
        nz = n[i + 2];
      n[i + 1] = ny * c - nz * s;
      n[i + 2] = ny * s + nz * c;
    }
    this.bounds = null;
    this.boundingSphere = null;
    this.version++;
    return this;
  }
  rotateY(a) {
    if (this.shared) return this.clone().rotateY(a);
    if (this.partMeta) return this.applyMatrix4(partRotation(0, a, 0));
    const c = Math.cos(a),
      s = Math.sin(a),
      p = this.positions,
      n = this.normals;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        z = p[i + 2];
      p[i] = x * c + z * s;
      p[i + 2] = -x * s + z * c;
      const nx = n[i],
        nz = n[i + 2];
      n[i] = nx * c + nz * s;
      n[i + 2] = -nx * s + nz * c;
    }
    this.bounds = null;
    this.boundingSphere = null;
    this.version++;
    return this;
  }
  rotateZ(a) {
    if (this.shared) return this.clone().rotateZ(a);
    if (this.partMeta) return this.applyMatrix4(partRotation(0, 0, a));
    const c = Math.cos(a),
      s = Math.sin(a),
      p = this.positions,
      n = this.normals;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = p[i + 1];
      p[i] = x * c - y * s;
      p[i + 1] = x * s + y * c;
      const nx = n[i],
        ny = n[i + 1];
      n[i] = nx * c - ny * s;
      n[i + 1] = nx * s + ny * c;
    }
    this.bounds = null;
    this.boundingSphere = null;
    this.version++;
    return this;
  }
  applyMatrix4(mat) {
    if (this.shared) return this.clone().applyMatrix4(mat);
    const e = mat.elements,
      p = this.positions,
      n = this.normals;
    // Compute inverse-transpose 3x3 for normals
    const a00 = e[0],
      a01 = e[4],
      a02 = e[8];
    const a10 = e[1],
      a11 = e[5],
      a12 = e[9];
    const a20 = e[2],
      a21 = e[6],
      a22 = e[10];
    const b01 = a22 * a11 - a12 * a21;
    const b11 = -a22 * a10 + a12 * a20;
    const b21 = a21 * a10 - a11 * a20;
    const det = a00 * b01 + a01 * b11 + a02 * b21;
    const id = 1 / (det || 1);
    const n00 = b01 * id,
      n01 = b11 * id,
      n02 = b21 * id;
    const n10 = (-a22 * a01 + a02 * a21) * id,
      n11 = (a22 * a00 - a02 * a20) * id,
      n12 = (-a21 * a00 + a01 * a20) * id;
    const n20 = (a12 * a01 - a02 * a11) * id,
      n21 = (-a12 * a00 + a02 * a10) * id,
      n22 = (a11 * a00 - a01 * a10) * id;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      p[i] = a00 * x + a01 * y + a02 * z + e[12];
      p[i + 1] = a10 * x + a11 * y + a12 * z + e[13];
      p[i + 2] = a20 * x + a21 * y + a22 * z + e[14];
      const nx = n[i],
        ny = n[i + 1],
        nz = n[i + 2];
      const rx = n00 * nx + n01 * ny + n02 * nz;
      const ry = n10 * nx + n11 * ny + n12 * nz;
      const rz = n20 * nx + n21 * ny + n22 * nz;
      const l = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
      n[i] = rx / l;
      n[i + 1] = ry / l;
      n[i + 2] = rz / l;
    }
    if (this.partMeta) {
      const m = this.partMeta;
      for (let i = 0; i < m.length; i += 4) {
        const mode = m[i];
        if (!mode) continue;
        const a = mode >= 8 ? radialAxis(mode) : 0;
        const zPivot = mode === 1 || mode === 5;
        const x = zPivot ? 0 : m[i + 2] * Math.cos(a);
        const y = m[i + 1];
        const z = zPivot ? m[i + 2] : m[i + 2] * Math.sin(a);
        const px = a00 * x + a01 * y + a02 * z + e[12];
        const pz = a20 * x + a21 * y + a22 * z + e[14];
        m[i + 1] = a10 * x + a11 * y + a12 * z + e[13];
        if (mode === 2 || mode >= 8) {
          const dirX = a00 * Math.cos(a) + a02 * Math.sin(a);
          const dirZ = a20 * Math.cos(a) + a22 * Math.sin(a);
          const angle = Math.atan2(dirZ, dirX);
          m[i] = radialStrideMode(angle);
          m[i + 2] = px * Math.cos(angle) + pz * Math.sin(angle);
        } else m[i + 2] = zPivot ? pz : px;
      }
    }
    if (det < 0) this._flipWinding();
    this.bounds = null;
    this.boundingSphere = null;
    this.version++;
    return this;
  }
  _flipWinding() {
    const swap = (array, stride) => {
      if (!array) return;
      for (let i = 0; i < array.length; i += stride * 3) {
        for (let j = i + stride; j < i + stride * 2; j++) {
          const value = array[j];
          array[j] = array[j + stride];
          array[j + stride] = value;
        }
      }
    };
    if (this.indices) swap(this.indices, 1);
    else {
      swap(this.positions, 3);
      swap(this.normals, 3);
      swap(this.uvs, 2);
      swap(this.colors, 3);
      swap(this.partMeta, 4);
    }
  }
  setColor(hex) {
    if (this.shared) return this.clone().setColor(hex);
    _col.setHex(hex);
    const n = this.vertexCount;
    const c = (this.colors ||= new Float32Array(n * 3));
    for (let i = 0; i < n * 3; i += 3) {
      c[i] = _col.r;
      c[i + 1] = _col.g;
      c[i + 2] = _col.b;
    }
    this.version++;
    return this;
  }
  computeNormals() {
    const p = this.positions,
      n = this.normals,
      idx = this.indices;
    n.fill(0);
    const count = idx ? idx.length : p.length / 3;
    for (let i = 0; i < count; i += 3) {
      const ia = (idx ? idx[i] : i) * 3;
      const ib = (idx ? idx[i + 1] : i + 1) * 3;
      const ic = (idx ? idx[i + 2] : i + 2) * 3;
      const ax = p[ib] - p[ia],
        ay = p[ib + 1] - p[ia + 1],
        az = p[ib + 2] - p[ia + 2];
      const bx = p[ic] - p[ia],
        by = p[ic + 1] - p[ia + 1],
        bz = p[ic + 2] - p[ia + 2];
      const nx = ay * bz - az * by;
      const ny = az * bx - ax * bz;
      const nz = ax * by - ay * bx;
      n[ia] += nx;
      n[ia + 1] += ny;
      n[ia + 2] += nz;
      n[ib] += nx;
      n[ib + 1] += ny;
      n[ib + 2] += nz;
      n[ic] += nx;
      n[ic + 1] += ny;
      n[ic + 2] += nz;
    }
    for (let i = 0; i < n.length; i += 3) {
      const nx = n[i],
        ny = n[i + 1],
        nz = n[i + 2];
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      n[i] = nx / l;
      n[i + 1] = ny / l;
      n[i + 2] = nz / l;
    }
    this.version++;
    return this;
  }
  toFlatShaded() {
    if (this.shared && this._flatCache) return this._flatCache;
    const p = this.positions,
      uv = this.uvs,
      c = this.colors,
      pm = this.partMeta,
      idx = this.indices;
    const count = idx ? idx.length : p.length / 3;
    const outP = new Float32Array(count * 3);
    const outN = new Float32Array(count * 3);
    const outU = new Float32Array(count * 2);
    const outC = c ? new Float32Array(count * 3) : null;
    const outM = pm ? new Float32Array(count * 4) : null;
    const outI = count > 65535 ? new Uint32Array(count) : new Uint16Array(count);
    for (let i = 0; i < count; i += 3) {
      const i0 = idx ? idx[i] : i;
      const i1 = idx ? idx[i + 1] : i + 1;
      const i2 = idx ? idx[i + 2] : i + 2;
      const ax = p[i1 * 3] - p[i0 * 3],
        ay = p[i1 * 3 + 1] - p[i0 * 3 + 1],
        az = p[i1 * 3 + 2] - p[i0 * 3 + 2];
      const bx = p[i2 * 3] - p[i0 * 3],
        by = p[i2 * 3 + 1] - p[i0 * 3 + 1],
        bz = p[i2 * 3 + 2] - p[i0 * 3 + 2];
      let nx = ay * bz - az * by,
        ny = az * bx - ax * bz,
        nz = ax * by - ay * bx;
      const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      nx /= l;
      ny /= l;
      nz /= l;
      const verts = [i0, i1, i2];
      for (let k = 0; k < 3; k++) {
        const src = verts[k],
          dst = i + k;
        outI[dst] = dst;
        outP[dst * 3] = p[src * 3];
        outP[dst * 3 + 1] = p[src * 3 + 1];
        outP[dst * 3 + 2] = p[src * 3 + 2];
        outN[dst * 3] = nx;
        outN[dst * 3 + 1] = ny;
        outN[dst * 3 + 2] = nz;
        outU[dst * 2] = uv[src * 2];
        outU[dst * 2 + 1] = uv[src * 2 + 1];
        if (outC) {
          outC[dst * 3] = c[src * 3];
          outC[dst * 3 + 1] = c[src * 3 + 1];
          outC[dst * 3 + 2] = c[src * 3 + 2];
        }
        if (outM) {
          outM[dst * 4] = pm[src * 4];
          outM[dst * 4 + 1] = pm[src * 4 + 1];
          outM[dst * 4 + 2] = pm[src * 4 + 2];
          outM[dst * 4 + 3] = pm[src * 4 + 3];
        }
      }
    }
    const flat = new Geometry(outP, outN, outU, outI, outC, outM);
    if (this.shared) {
      flat.shared = true;
      flat.computeBounds();
      this._flatCache = flat;
    }
    return flat;
  }
  releaseGpu() {
    this._flatCache?.releaseGpu();
    if (this._gpu) {
      const { engine, gl, vao, vboPos, vboNorm, vboUv, vboCol, vboPart, ibo } = this._gpu;
      engine?._geometryUploads.delete(this);
      if (gl && !gl.isContextLost()) {
        if (vao) gl.deleteVertexArray(vao);
        if (vboPos) gl.deleteBuffer(vboPos);
        if (vboNorm) gl.deleteBuffer(vboNorm);
        if (vboUv) gl.deleteBuffer(vboUv);
        if (vboCol) gl.deleteBuffer(vboCol);
        if (vboPart) gl.deleteBuffer(vboPart);
        if (ibo) gl.deleteBuffer(ibo);
      }
      this._gpu = null;
    }
  }
  dispose() {
    if (this.shared) return;
    this.releaseGpu();
    this._disposed = true;
  }
}

export function mergeGeometries(list) {
  const valid = list.filter((g) => g && g.positions.length > 0);
  if (!valid.length) return new Geometry([], [], [], []);
  let totalVerts = 0,
    totalIdx = 0;
  const anyColors = valid.some((g) => g.colors);
  const anyPartMeta = valid.some((g) => g.partMeta);
  for (const g of valid) {
    totalVerts += g.vertexCount;
    totalIdx += g.indices ? g.indices.length : g.vertexCount;
  }
  const pos = new Float32Array(totalVerts * 3);
  const norm = new Float32Array(totalVerts * 3);
  const uv = new Float32Array(totalVerts * 2);
  const col = anyColors ? new Float32Array(totalVerts * 3) : null;
  const meta = anyPartMeta ? new Float32Array(totalVerts * 4) : null;
  const idx = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);
  let vOff = 0,
    iOff = 0;
  for (const g of valid) {
    const vc = g.vertexCount;
    pos.set(g.positions, vOff * 3);
    norm.set(g.normals, vOff * 3);
    uv.set(g.uvs, vOff * 2);
    if (col) {
      if (g.colors) col.set(g.colors, vOff * 3);
      else col.fill(1, vOff * 3, (vOff + vc) * 3);
    }
    if (meta && g.partMeta) {
      meta.set(g.partMeta, vOff * 4);
    }
    if (g.indices) {
      const src = g.indices;
      for (let i = 0; i < src.length; i++) idx[iOff++] = src[i] + vOff;
    } else {
      for (let i = 0; i < vc; i++) idx[iOff++] = vOff + i;
    }
    vOff += vc;
  }
  return new Geometry(pos, norm, uv, idx, col, meta);
}

/** Build a colored transformed mesh part for merging into composite actor/prop kits. */
export function meshPart(geometry, color, p = {}) {
  const g = geometry.clone();
  _p.set(p.x || 0, p.y || 0, p.z || 0);
  _e.set(p.rx || 0, p.ry || 0, p.rz || 0, "XYZ");
  _q.setFromEuler(_e);
  _s.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
  _m.compose(_p, _q, _s);
  g.applyMatrix4(_m);
  if (color != null) g.setColor(color);
  if (p.anim) {
    const a = p.anim;
    g.setPartMeta(a[0], a[1] ?? (p.y || 0), a[2] ?? 0, a[3] ?? 0);
  }
  return g;
}
