// Scene nodes, transforms, materials and texture handles.
import { Color, Vec3, Euler, Mat4, Quat } from "./math.js";

const _q = new Quat();

export class Texture2D {
  constructor({
    width = 1,
    height = 1,
    data = null,
    image = null,
    format = "rgba",
    wrap = "repeat",
    filter = "linear",
    flipY = false,
    maxMipLevel,
  } = {}) {
    this.width = width;
    this.height = height;
    this.data = data;
    this.image = image;
    this.format = format; // "rgba" | "r8"
    this.wrap = wrap; // "repeat" | "clamp"
    this.filter = filter; // "linear" | "nearest"
    this.flipY = flipY;
    this.maxMipLevel = maxMipLevel;
    this.ready = !!(data || image);
    this.version = 1;
    this._gpu = null;
  }
  setImage(img) {
    this.image = img;
    this.width = img.width || 1;
    this.height = img.height || 1;
    this.ready = true;
    this.version++;
  }
  dispose() {
    if (this._gpu) {
      const { engine, gl, tex } = this._gpu;
      engine?._textureUploads.delete(this);
      if (gl && !gl.isContextLost() && tex) gl.deleteTexture(tex);
      this._gpu = null;
    }
  }
}

export class Material {
  constructor(opts = {}) {
    this.shader = opts.shader || "stylized";
    this.color = opts.color instanceof Color ? opts.color.clone() : new Color(opts.color ?? 0xffffff);
    this.emissive = opts.emissive instanceof Color ? opts.emissive.clone() : new Color(opts.emissive ?? 0x000000);
    this.emissiveIntensity = opts.emissiveIntensity ?? 1;
    this.opacity = opts.opacity ?? 1;
    this.transparent = !!opts.transparent;
    this.additive = !!opts.additive;
    this.depthWrite = opts.depthWrite ?? !this.transparent;
    this.depthTest = opts.depthTest ?? true;
    this.doubleSide = !!opts.doubleSide;
    this.vertexColors = !!opts.vertexColors;
    this.fog = opts.fog ?? true;
    this.surface = opts.surface || "stone";
    this.biomeSkin = !!opts.biomeSkin;
    this.reedWind = !!opts.reedWind;
    this.occlusionFade = !!opts.occlusionFade;
    this.rimStrength = opts.rimStrength ?? null;
    this.inkStrength = opts.inkStrength ?? null;
    this.spriteTile = opts.spriteTile ?? -1; // -1 none, 0 glow, 1 spark, 2 smoke, 3 shadow
    this.map = opts.map || null; // Texture2D painted over the base colour (stylized shader only)
    this.uniforms = opts.uniforms || {};
    this.userData = opts.userData || {};
    this.wakeReact = opts.wakeReact ?? (this.reedWind ? 1 : 0);
    this._blendRank = this.additive ? 1 : 0;
  }
  dispose() {
    // Textures owned globally are disposed by their owners.
  }
}

export class Node {
  static _matrixUpdates = 0;

  constructor() {
    this.position = new Vec3();
    this.rotation = new Euler();
    this.scale = new Vec3(1, 1, 1);
    this.visible = true;
    this.parent = null;
    this.children = [];
    this.localMatrix = new Mat4();
    this.worldMatrix = new Mat4();
    this.matrixAutoUpdate = true;
    this._matrixDirty = true;
    this._subtreeStatic = false;
    this._worldVersion = 0;
    this.userData = {};
  }
  _unfreezeAncestors() {
    for (let cur = this; cur; cur = cur.parent) {
      if (!cur._subtreeStatic) break;
      cur._subtreeStatic = false;
    }
  }
  add(...nodes) {
    for (const n of nodes) {
      if (!n || n === this) continue;
      if (n.parent) n.parent.remove(n);
      n.parent = this;
      n._matrixDirty = true;
      this.children.push(n);
    }
    this._unfreezeAncestors();
    return this;
  }
  remove(node) {
    const i = this.children.indexOf(node);
    if (i >= 0) {
      this.children.splice(i, 1);
      node.parent = null;
    }
    return this;
  }
  clear() {
    for (const c of this.children) c.parent = null;
    this.children.length = 0;
    this._subtreeStatic = false;
    return this;
  }
  traverse(fn) {
    fn(this);
    for (let i = 0; i < this.children.length; i++) this.children[i].traverse(fn);
  }
  markMatrixDirty() {
    this._matrixDirty = true;
    this._unfreezeAncestors();
  }
  freezeStatic() {
    this.updateWorldMatrix(true);
    this.traverse((n) => {
      n.matrixAutoUpdate = false;
      n._matrixDirty = false;
      n._subtreeStatic = true;
      if (n.isMesh && !n.isInstancedMesh && n.geometry) {
        n.getWorldSphere(true);
      }
    });
    this._unfreezeAncestors();
    this._subtreeStatic = true;
    return this;
  }
  updateLocalMatrix() {
    Node._matrixUpdates++;
    const r = this.rotation;
    const p = this.position;
    const s = this.scale;
    if (r.x === 0 && r.y === 0 && r.z === 0) {
      const e = this.localMatrix.elements;
      e[0] = s.x;
      e[1] = 0;
      e[2] = 0;
      e[3] = 0;
      e[4] = 0;
      e[5] = s.y;
      e[6] = 0;
      e[7] = 0;
      e[8] = 0;
      e[9] = 0;
      e[10] = s.z;
      e[11] = 0;
      e[12] = p.x;
      e[13] = p.y;
      e[14] = p.z;
      e[15] = 1;
      this._isIdentity = p.x === 0 && p.y === 0 && p.z === 0 && s.x === 1 && s.y === 1 && s.z === 1;
      return;
    }
    this._isIdentity = false;
    _q.setFromEuler(r);
    this.localMatrix.compose(p, _q, s);
  }
  updateWorldMatrix(updateChildren = true, parentUpdated = false) {
    const needSelf = this.matrixAutoUpdate || this._matrixDirty || parentUpdated;
    if (needSelf) {
      if (this.matrixAutoUpdate || this._matrixDirty) {
        this.updateLocalMatrix();
        this._matrixDirty = false;
      }
      if (this.parent) {
        if (this._isIdentity) this.worldMatrix.copy(this.parent.worldMatrix);
        else if (this.parent._worldIdentity) this.worldMatrix.copy(this.localMatrix);
        else this.worldMatrix.multiplyMatrices(this.parent.worldMatrix, this.localMatrix);
        this._worldIdentity = this._isIdentity && !!this.parent._worldIdentity;
      } else {
        this.worldMatrix.copy(this.localMatrix);
        this._worldIdentity = this._isIdentity;
      }
      this._worldVersion++;
    }
    if (updateChildren && (!this._subtreeStatic || needSelf)) {
      const ch = this.children;
      for (let i = 0; i < ch.length; i++) ch[i].updateWorldMatrix(true, needSelf);
    }
  }
  getWorldPosition(out = new Vec3()) {
    // Walk up chain so calling getWorldPosition right after mutating local transform is exact.
    const chain = _worldPosChain;
    chain.length = 0;
    for (let cur = this; cur; cur = cur.parent) chain.push(cur);
    for (let i = chain.length - 1; i >= 0; i--) chain[i].updateWorldMatrix(false, i < chain.length - 1);
    chain.length = 0;
    const e = this.worldMatrix.elements;
    return out.set(e[12], e[13], e[14]);
  }
}

const _worldPosChain = [];

export class MeshNode extends Node {
  constructor(geometry, material) {
    super();
    this.isMesh = true;
    this.geometry = geometry;
    this.material = material;
    this.castShadow = null;
    this.receiveShadow = false;
    this.frustumCulled = true;
    this.renderOrder = 0;
    this._worldSphere = null;
  }
  getWorldSphere(force = false) {
    const geo = this.geometry;
    if (!geo) return null;
    const s = (this._worldSphere ||= { x: 0, y: 0, z: 0, r: 0, wv: -1, gv: -1 });
    if (!force && s.wv === this._worldVersion && s.gv === geo.version) return s;
    const ls = geo.computeBoundingSphere();
    if (this._worldIdentity) {
      s.x = ls.cx;
      s.y = ls.cy;
      s.z = ls.cz;
      s.r = ls.r;
    } else {
      const e = this.worldMatrix.elements;
      s.x = e[0] * ls.cx + e[4] * ls.cy + e[8] * ls.cz + e[12];
      s.y = e[1] * ls.cx + e[5] * ls.cy + e[9] * ls.cz + e[13];
      s.z = e[2] * ls.cx + e[6] * ls.cy + e[10] * ls.cz + e[14];
      const sx2 = e[0] * e[0] + e[1] * e[1] + e[2] * e[2];
      const sy2 = e[4] * e[4] + e[5] * e[5] + e[6] * e[6];
      const sz2 = e[8] * e[8] + e[9] * e[9] + e[10] * e[10];
      s.r = ls.r * Math.sqrt(Math.max(sx2, sy2, sz2));
    }
    if (this.material && (this.material.reedWind || this.material.wakeReact > 0)) {
      s.r += 0.45;
    }
    s.wv = this._worldVersion;
    s.gv = geo.version;
    return s;
  }
}
