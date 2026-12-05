// Little portraits of the cards' figures for faces painted away from the table (the card reader, the peddler,
// Old Moth's sewing stool, the pond, the deck list, the flames). Each model is rendered once, in the tent's warm
// light, on a small offscreen WebGL canvas with a transparent background, and kept as an image.
import { WebGL2Engine } from "../engine/webgl2.js";
import { Scene, Node, Texture2D, MeshNode } from "../engine/scene.js";
import { Camera, Vec3, Color } from "../engine/math.js";
import { worldMaterial, emissiveMaterial } from "../art/materials.js";
import { figureGeometry } from "./figures.js";

const SIZE = 320;
let studio = null,
  noStudio = false;
const portraits = new Map();

function openStudio(base) {
  const canvas = document.createElement("canvas");
  const engine = new WebGL2Engine(canvas, { post: false, alpha: true, adaptiveScale: false });
  engine.setPixelRatio(1);
  engine.setSize(SIZE, SIZE, false);
  engine.setClearColor(0x000000, 0);
  engine.shadowMap.enabled = false;
  const scene = new Scene();
  scene.sunDir = new Vec3(0.55, 0.8, 0.45).normalize();
  scene.sunColor = new Color(0xffd8a8);
  scene.sunIntensity = 1.1;
  scene.hemiSky = new Color(0xb8a8c8);
  scene.hemiGround = new Color(0x4a3428);
  scene.hemiIntensity = 0.55;
  scene.fillColor = new Color(0x8a98d8);
  scene.fillIntensity = 0.3;
  scene.rimColor = new Color(0xffc890);
  scene.fogNear = 100;
  scene.fogFar = 200;
  const holder = new Node();
  scene.add(holder);
  const camera = new Camera(30, 1, 0.1, 50);
  // the surface brushwork: a texture of this context's own (GPU objects can't be shared between contexts)
  const surface = new Texture2D({ wrap: "repeat", filter: "linear" });
  const img = new Image();
  img.onload = () => surface.setImage(img);
  img.src = `${base}textures/surface-atlas.webp`;
  engine.textures.surface = surface;
  studio = { engine, scene, holder, camera, surface };
}

function render(model) {
  const { engine, scene, holder, camera } = studio;
  const g = figureGeometry(model);
  holder.clear();
  // copies: a geometry keeps its GPU buffers for one context, and the table's context owns the originals
  if (g.body) holder.add(new MeshNode(g.body.clone(), worldMaterial({ surface: "organic", vertexColors: true })));
  if (g.glow)
    holder.add(new MeshNode(g.glow.clone(), emissiveMaterial({ vertexColors: true, emissiveIntensity: 1.2 })));
  holder.rotation.y = -Math.PI / 2 + 0.6; // three-quarters towards the viewer
  const h = Math.max(0.5, g.height || 1);
  const cy = h * 0.5;
  const dist = 1.25 + h * 2.15;
  camera.position.set(0.15, cy + dist * 0.28, dist);
  camera.lookAt(0, cy * 0.95, 0);
  camera.updateMatrixWorld();
  engine.render(scene, camera);
  const out = document.createElement("canvas");
  out.width = out.height = SIZE;
  out.getContext("2d").drawImage(engine.canvas, 0, 0);
  for (const n of [...holder.children]) n.geometry?.releaseGpu?.();
  return out;
}

/** The portrait of a figure model (a canvas), or null while the studio's textures are still loading. */
export function figurePortrait(model, base = "") {
  if (portraits.has(model)) return portraits.get(model);
  if (noStudio) return null;
  try {
    if (!studio) openStudio(base);
  } catch {
    noStudio = true; // no second WebGL context on this device: faces simply keep their painted backdrop
    return null;
  }
  if (!studio.surface.ready) return null;
  const img = render(model);
  portraits.set(model, img);
  return img;
}
