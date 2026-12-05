import { GLAZES } from "./palette.js";
import { buildBlossomMeadow } from "./exteriors/blossomMeadow.js";
import { buildSnowRidgeExterior } from "./exteriors/snowRidge.js";
import { buildMossBogExterior } from "./exteriors/mossBog.js";
import { buildStarHallExterior } from "./exteriors/starHall.js";
import { buildEmberHillExterior } from "./exteriors/emberHill.js";
import { buildSunDunesExterior } from "./exteriors/sunDunes.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import { Node, MeshNode, mergeStaticNodes } from "../engine/scene.js";
import { makeRng, hashString } from "../core/util.js";

const EXTERIOR_BUILDERS = {
  snowRidge: buildSnowRidgeExterior,
  mossBog: buildMossBogExterior,
  starHall: buildStarHallExterior,
  emberHill: buildEmberHillExterior,
  sunDunes: buildSunDunesExterior,
};

function buildArchitectureAndVistas(view, biome, W, H, rng) {
  const props = view.sceneryGroup;
  const look = GLAZES[biome.id] || GLAZES.blossomMeadow;
  const matCache = new Map();
  const mat = (surf, color) => {
    const k = `${surf}:${color}`;
    let m = matCache.get(k);
    if (!m) {
      m = worldMaterial({ color, surface: surf });
      matCache.set(k, m);
    }
    return m;
  };
  const glow = (color, intensity = 1.08) => {
    const k = `g:${color}:${intensity.toFixed(2)}`;
    let m = matCache.get(k);
    if (!m) {
      m = emissiveMaterial({ color, emissiveIntensity: intensity });
      matCache.set(k, m);
    }
    return m;
  };

  if (biome.id === "blossomMeadow") {
    return buildBlossomMeadow(view, W, H, mat, glow, look);
  }

  const darkMat = mat("basalt", look.base);
  const trimGlow = glow(look.trim, 0.94);
  const accentGlow = glow(look.accent, 1.1);

  const ctx = { view, biome, props, W, H, rng, look, mat, glow, darkMat, trimGlow, accentGlow };
  (EXTERIOR_BUILDERS[biome.id] || buildSunDunesExterior)(ctx);
  return null;
}

const EXTERIOR_CACHE = new Map();

function cloneExteriorNode(src, nodeMap) {
  const dst = src.isMesh ? new MeshNode(src.geometry, src.material) : new Node();
  dst.position.copy(src.position);
  dst.rotation.copy(src.rotation);
  dst.scale.copy(src.scale);
  dst.localMatrix.copy(src.localMatrix);
  dst._isIdentity = src._isIdentity;
  dst.matrixAutoUpdate = src.matrixAutoUpdate;
  dst._matrixDirty = true;
  dst.visible = src.visible;
  dst.castShadow = src.castShadow;
  dst.receiveShadow = src.receiveShadow;
  dst.renderOrder = src.renderOrder;
  dst.frustumCulled = src.frustumCulled;
  nodeMap.set(src, dst);
  for (const ch of src.children) {
    const child = cloneExteriorNode(ch, nodeMap);
    dst.add(child);
    // Sector partitioning may have baked a different local matrix when it reparented this mesh.
    child._matrixDirty = ch._matrixDirty;
  }
  return dst;
}

function getExteriorTemplate(biome, W, H) {
  const extKey = `${biome.id}:${W}:${H}`;
  let tpl = EXTERIOR_CACHE.get(extKey);
  if (tpl) return tpl;
  const root = new Node();
  const tmpView = { sceneryGroup: root, rlAnim: [] };
  const lampLens = buildArchitectureAndVistas(tmpView, biome, W, H, makeRng(hashString(`${extKey}:arch`)));
  const keep = new Set(tmpView.rlAnim.map((a) => a.o));
  if (lampLens) keep.add(lampLens);

  root.updateWorldMatrix(true);
  const sceneryInv = root.worldMatrix.clone().invert();
  const sectors = [new Node(), new Node(), new Node(), new Node(), new Node()];
  const walkPartition = (parent) => {
    const keepChildren = [];
    for (const child of parent.children) {
      if (keep.has(child)) {
        keepChildren.push(child);
        continue;
      }
      if (!child.isMesh) {
        walkPartition(child);
        if (child.children.length) keepChildren.push(child);
        continue;
      }
      if (
        child.isInstancedMesh ||
        !child.geometry ||
        child.material?.reedWind ||
        child.material?.transparent ||
        child.material?.additive
      ) {
        keepChildren.push(child);
        continue;
      }
      const b = child.geometry.computeBounds();
      const e = child.worldMatrix.elements;
      const cx = (b.min.x + b.max.x) * 0.5,
        cy = (b.min.y + b.max.y) * 0.5,
        cz = (b.min.z + b.max.z) * 0.5;
      const hx = (b.max.x - b.min.x) * 0.5,
        hy = (b.max.y - b.min.y) * 0.5,
        hz = (b.max.z - b.min.z) * 0.5;
      const wcx = e[0] * cx + e[4] * cy + e[8] * cz + e[12];
      const wcy = e[1] * cx + e[5] * cy + e[9] * cz + e[13];
      const wcz = e[2] * cx + e[6] * cy + e[10] * cz + e[14];
      const whx = Math.abs(e[0]) * hx + Math.abs(e[4]) * hy + Math.abs(e[8]) * hz;
      const why = Math.abs(e[1]) * hx + Math.abs(e[5]) * hy + Math.abs(e[9]) * hz;
      const whz = Math.abs(e[2]) * hx + Math.abs(e[6]) * hy + Math.abs(e[10]) * hz;
      let sec = -1;
      if (wcy + why <= 0.78) sec = 4;
      else if (wcz + whz <= -H + 0.001) sec = 0;
      else if (wcz - whz >= H - 0.001) sec = 1;
      else if (wcx + whx <= -W + 0.001) sec = 2;
      else if (wcx - whx >= W - 0.001) sec = 3;
      if (sec >= 0) {
        child.localMatrix.multiplyMatrices(sceneryInv, child.worldMatrix);
        child._isIdentity = false;
        child.matrixAutoUpdate = false;
        child._matrixDirty = false;
        child.parent = sectors[sec];
        sectors[sec].children.push(child);
      } else {
        keepChildren.push(child);
      }
    }
    parent.children = keepChildren;
  };
  walkPartition(root);
  for (const sNode of sectors) {
    if (sNode.children.length) {
      root.add(sNode);
      mergeStaticNodes(sNode, keep);
    }
  }
  mergeStaticNodes(root, keep);
  // A wheel or lantern can move as one piece while its parts share a draw.
  for (const { o } of tmpView.rlAnim) {
    if (o.children.length < 2) continue;
    keep.delete(o);
    mergeStaticNodes(o, keep);
    keep.add(o);
  }
  root.traverse((obj) => {
    if (obj.geometry) {
      obj.geometry.shared = true;
      obj.geometry.computeBounds();
    }
  });
  tpl = { root, anims: tmpView.rlAnim, lampLens };
  EXTERIOR_CACHE.set(extKey, tpl);
  return tpl;
}

export { getExteriorTemplate, cloneExteriorNode };
