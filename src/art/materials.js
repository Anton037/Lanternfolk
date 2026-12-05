// Material helpers for the table renderer: a painted cel surface (worldMaterial) and a glowing piece
// (emissiveMaterial). surface picks the painted finish (wood, cloth, metal, organic, crystal...): see SURFACE_SPEC
// in src/engine/webgl2.js.
import { Material } from "../engine/scene.js";

export function worldMaterial({
  color = 0xffffff,
  surface = "stone",
  emissive = 0x000000,
  emissiveIntensity = 1,
  opacity = 1,
  transparent = false,
  depthWrite,
  doubleSide = false,
  vertexColors = false,
  rimStrength = null,
  inkStrength = null,
  fog = true,
  map = null,
} = {}) {
  return new Material({
    shader: "stylized",
    map,
    color,
    surface,
    emissive,
    emissiveIntensity,
    opacity,
    transparent,
    depthWrite: depthWrite ?? !transparent,
    doubleSide,
    vertexColors,
    rimStrength,
    inkStrength,
    fog,
  });
}

export function emissiveMaterial({
  color = 0xffffff,
  emissiveIntensity = 1.25,
  opacity = 1,
  transparent = false,
  additive = false,
  depthWrite,
  doubleSide = false,
  vertexColors = false,
  fog = true,
} = {}) {
  return new Material({
    shader: "emissive",
    color,
    emissiveIntensity,
    opacity,
    transparent: transparent || additive,
    additive,
    depthWrite: depthWrite ?? !(transparent || additive),
    doubleSide,
    vertexColors,
    fog,
  });
}
