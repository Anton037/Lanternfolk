// Scene state and static mesh batching.
import { Node, Material, MeshNode } from "./scene-nodes.js";
import { Color, Vec3, Mat4 } from "./math.js";
import { Geometry } from "./geometry.js";

export class Scene extends Node {
  constructor() {
    super();
    this.clearColor = new Color(0x0b111c);
    this.fogColor = new Color(0x0b111c);
    this.fogNear = 28;
    this.fogFar = 72;
    this.sunDir = new Vec3(0.45, 0.82, 0.35).normalize();
    this.sunColor = new Color(0xffe6c4);
    this.sunIntensity = 1.42;
    this.hemiSky = new Color(0x88c4d8);
    this.hemiGround = new Color(0x3a2b36);
    this.hemiIntensity = 0.85;
    this.fillDir = new Vec3(-0.6, 0.45, -0.65).normalize();
    this.fillColor = new Color(0x6ec8d8);
    this.fillIntensity = 0.52;
    this.shadowTint = new Color(0x1f2342);
    this.rimColor = new Color(0x9be2e8);
    this.biomeIndex = 0;
    this.darkness = 0;
    this.time = 0;
    this.particleClearTime = -1;
    this.wakeHalf = { x: 22, y: 18 };
    this.wakeStrength = 1;
    this.wakeEnabled = 1;
    this.bloomStrength = 0.26;
    this.bloomThreshold = 1.28;
    // Up to four occlusion-fade targets (x, y, z, radius) for cover flagged with occlusionFade; radius 0 is unused.
    this.fadeTargets = new Float32Array(16);
    this.pointLights = Array.from({ length: 16 }, () => ({
      x: 0,
      y: 1.5,
      z: 0,
      r: 1,
      g: 1,
      b: 1,
      radius: 4,
      intensity: 0,
    }));
  }
}

/** Merge static opaque meshes inside `root` by shader/surface/material signature (+ exterior quadrant for frustum culling). */
export function mergeStaticNodes(root, keep = new Set()) {
  root.updateWorldMatrix(true);
  const rootInv = root.worldMatrix.clone().invert();
  const buckets = new Map();
  const toRemove = [];
  const collect = (node) => {
    if (keep.has(node) || (node.material && keep.has(node.material))) return;
    if (
      node !== root &&
      !node.children.length &&
      node.isMesh &&
      !node.isInstancedMesh &&
      node.geometry &&
      node.material &&
      !node.material.transparent &&
      !node.material.additive &&
      !node.geometry.partMeta &&
      !Object.keys(node.material.uniforms).length &&
      (node.material.shader === "stylized" || node.material.shader === "emissive") &&
      !node.material.reedWind &&
      !node.material.map
    ) {
      const mat = node.material;
      const we = node.worldMatrix.elements;
      const wx = we[12];
      const wz = we[14];
      const sector = Math.max(Math.abs(wx), Math.abs(wz)) > 12 ? `${wx >= 0 ? 1 : 0}${wz >= 0 ? 1 : 0}` : "in";
      const key = [
        mat.shader,
        mat.surface,
        mat.doubleSide ? 1 : 0,
        mat.biomeSkin ? 1 : 0,
        mat.wakeReact || 0,
        mat.emissiveIntensity,
        mat.emissive.getHex(),
        mat.opacity,
        mat.fog,
        mat.rimStrength,
        mat.inkStrength,
        mat.occlusionFade ? 1 : 0,
        mat.depthWrite,
        mat.depthTest,
        node.castShadow ?? "auto",
        node.receiveShadow ? 1 : 0,
        node.renderOrder,
        sector,
      ].join("|");
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          sample: mat,
          castShadow: node.castShadow,
          receiveShadow: node.receiveShadow,
          renderOrder: node.renderOrder,
          geos: [],
          nodes: [],
        };
        buckets.set(key, bucket);
      }
      bucket.nodes.push(node);
      return;
    }
    for (const c of [...node.children]) collect(c);
  };
  collect(root);
  const rel = new Mat4();
  for (const bucket of buckets.values()) {
    if (bucket.nodes.length < 2) continue;
    let totalV = 0;
    let totalI = 0;
    for (const node of bucket.nodes) {
      const g = node.geometry;
      const v = g.vertexCount;
      totalV += v;
      totalI += g.indices ? g.indices.length : v;
    }
    const outP = new Float32Array(totalV * 3);
    const outN = new Float32Array(totalV * 3);
    const outU = new Float32Array(totalV * 2);
    const outC = new Float32Array(totalV * 3);
    const outI = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);
    let vOff = 0;
    let iOff = 0;
    for (const node of bucket.nodes) {
      const g = node.geometry;
      const p = g.positions;
      const nrm = g.normals;
      const uv = g.uvs;
      const srcC = node.material.vertexColors ? g.colors : null;
      const idx = g.indices;
      const vCount = g.vertexCount;
      rel.multiplyMatrices(rootInv, node.worldMatrix);
      const e = rel.elements;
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
      const det = a00 * b01 + a01 * b11 + a02 * b21 || 1;
      const id = 1 / det;
      const n00 = b01 * id,
        n01 = b11 * id,
        n02 = b21 * id;
      const n10 = (-a22 * a01 + a02 * a21) * id,
        n11 = (a22 * a00 - a02 * a20) * id,
        n12 = (-a21 * a00 + a01 * a20) * id;
      const n20 = (a12 * a01 - a02 * a11) * id,
        n21 = (-a12 * a00 + a02 * a10) * id,
        n22 = (a11 * a00 - a01 * a10) * id;
      const col = node.material.color;
      const cr = col.r,
        cg = col.g,
        cb = col.b;
      for (let i = 0; i < vCount; i++) {
        const s3 = i * 3;
        const d3 = (vOff + i) * 3;
        const x = p[s3],
          y = p[s3 + 1],
          z = p[s3 + 2];
        outP[d3] = a00 * x + a01 * y + a02 * z + e[12];
        outP[d3 + 1] = a10 * x + a11 * y + a12 * z + e[13];
        outP[d3 + 2] = a20 * x + a21 * y + a22 * z + e[14];
        const nx = nrm[s3],
          ny = nrm[s3 + 1],
          nz = nrm[s3 + 2];
        const rx = n00 * nx + n01 * ny + n02 * nz;
        const ry = n10 * nx + n11 * ny + n12 * nz;
        const rz = n20 * nx + n21 * ny + n22 * nz;
        const l = Math.hypot(rx, ry, rz) || 1;
        outN[d3] = rx / l;
        outN[d3 + 1] = ry / l;
        outN[d3 + 2] = rz / l;
        const s2 = i * 2;
        const d2 = (vOff + i) * 2;
        outU[d2] = uv[s2];
        outU[d2 + 1] = uv[s2 + 1];
        if (srcC) {
          outC[d3] = srcC[s3] * cr;
          outC[d3 + 1] = srcC[s3 + 1] * cg;
          outC[d3 + 2] = srcC[s3 + 2] * cb;
        } else {
          outC[d3] = cr;
          outC[d3 + 1] = cg;
          outC[d3 + 2] = cb;
        }
      }
      const count = idx ? idx.length : vCount;
      if (det < 0) {
        for (let i = 0; i < count; i += 3) {
          outI[iOff + i] = vOff + (idx ? idx[i] : i);
          outI[iOff + i + 1] = vOff + (idx ? idx[i + 2] : i + 2);
          outI[iOff + i + 2] = vOff + (idx ? idx[i + 1] : i + 1);
        }
      } else {
        for (let i = 0; i < count; i++) outI[iOff + i] = vOff + (idx ? idx[i] : i);
      }
      iOff += count;
      vOff += vCount;
      toRemove.push(node);
    }
    const mergedGeo = new Geometry(outP, outN, outU, outI, outC);
    const mergedMat = new Material({
      shader: bucket.sample.shader,
      color: 0xffffff,
      emissive: bucket.sample.emissive,
      emissiveIntensity: bucket.sample.emissiveIntensity,
      doubleSide: bucket.sample.doubleSide,
      surface: bucket.sample.surface,
      biomeSkin: bucket.sample.biomeSkin,
      wakeReact: bucket.sample.wakeReact,
      vertexColors: true,
      rimStrength: bucket.sample.rimStrength,
      inkStrength: bucket.sample.inkStrength,
      fog: bucket.sample.fog,
      opacity: bucket.sample.opacity,
      depthWrite: bucket.sample.depthWrite,
      depthTest: bucket.sample.depthTest,
      occlusionFade: bucket.sample.occlusionFade,
    });
    const mesh = new MeshNode(mergedGeo, mergedMat);
    mesh.castShadow = bucket.castShadow;
    mesh.receiveShadow = bucket.receiveShadow;
    mesh.renderOrder = bucket.renderOrder;
    root.add(mesh);
  }
  const replaced = new Set();
  for (const node of toRemove) {
    node.parent?.remove(node);
    if (!node.geometry.shared) replaced.add(node.geometry);
  }
  root.traverse((node) => replaced.delete(node.geometry));
  // A geometry may also be owned by a mesh outside this subtree. It can be uploaded again.
  for (const geometry of replaced) geometry.releaseGpu();
}

export { Texture2D, Material, Node, MeshNode } from "./scene-nodes.js";
export {
  InstancedNode,
  InstancePool,
  CompactInstancedNode,
  CompactInstancePool,
  GpuParticleRing,
  GpuDebrisRing,
} from "./instancing.js";
