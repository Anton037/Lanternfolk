import { WebGL2Engine } from "../../src/engine/webgl2.js";
import { Camera } from "../../src/engine/math.js";
import { Scene, Material, MeshNode } from "../../src/engine/scene.js";
import { box } from "../../src/engine/geometry.js";
import { createLightShafts } from "../../src/render/arena-atmosphere.js";

export function probeLightShaft(post) {
  const size = 161;
  const canvas = document.createElement("canvas");
  const engine = new WebGL2Engine(canvas, { adaptiveScale: false, post, isMobile: false, shadowSize: 64 });
  engine.setSize(size, size);
  engine.shadowMap.enabled = false;
  const scene = new Scene();
  engine.clearColor.setHex(0);
  scene.bloomStrength = 0;
  scene.sunDir.set(0, 1, 0);
  const x = -34,
    y = 9.77,
    z = -34;
  const shaftMesh = createLightShafts("blossomMeadow", 100, 100);
  const blocker = new MeshNode(box(2, 2, 0.1), new Material({ shader: "emissive", color: 0, fog: false }));
  scene.add(shaftMesh, blocker);
  const camera = new Camera(44, 1, 0.5, 45);
  camera.lookAt(x, y, z);
  const rgba = new Uint8Array(4 * 25);
  function centre() {
    engine.render(scene, camera);
    engine.gl.readPixels(
      (canvas.width >> 1) - 2,
      (canvas.height >> 1) - 2,
      5,
      5,
      engine.gl.RGBA,
      engine.gl.UNSIGNED_BYTE,
      rgba,
    );
    return Array.from(rgba.filter((_, i) => i % 4 === 2)).sort((a, b) => a - b)[12];
  }
  blocker.visible = false;
  const orbit = [];
  for (let i = 0; i < 16; i++) {
    const theta = (i * Math.PI) / 8;
    camera.position.set(x + Math.sin(theta) * 15, y, z + Math.cos(theta) * 15);
    orbit.push(centre());
  }
  camera.position.set(x, y, z + 15);
  blocker.visible = true;
  const depth = [];
  for (const offset of [6, 0, -6]) {
    blocker.position.set(x, y, z + offset);
    depth.push(centre());
  }
  blocker.visible = false;
  camera.position.set(x, y, z + 1);
  const inside = centre();
  const glError = engine.gl.getError();
  engine.dispose();
  shaftMesh.geometry.dispose();
  blocker.geometry.dispose();
  return { orbit, depth, inside, glError };
}

export function probeDirectionalShadows() {
  const size = 257;
  const canvas = document.createElement("canvas");
  const engine = new WebGL2Engine(canvas, { adaptiveScale: false, post: false, isMobile: false, shadowSize: 512 });
  engine.setSize(size, size);
  const scene = new Scene();
  scene.sunDir.set(0.7, 0.65, 0.15).normalize();
  const floor = new MeshNode(box(48, 0.2, 48), new Material({ color: 0xbbbbbb, fog: false }));
  floor.position.set(33, -0.1, 0);
  floor.castShadow = false;

  const big = new MeshNode(box(2.4, 3, 2.4), new Material({ color: 0x888888, fog: false }));
  const small = new MeshNode(box(0.45, 0.45, 0.45), big.material);
  const sampleX = 36;
  const sampleZ = 1;
  big.position.set(sampleX + scene.sunDir.x * 5, scene.sunDir.y * 5, sampleZ + scene.sunDir.z * 5);
  small.position.set(sampleX + scene.sunDir.x * 2, scene.sunDir.y * 2, sampleZ + scene.sunDir.z * 2);
  scene.add(floor, big, small);

  const camera = new Camera(50, 1, 0.5, 120);
  camera.position.set(30, 13, 14);
  camera.lookAt(34, 0, 3);
  const pixels = new Uint8Array(4 * 9);
  function probe() {
    engine.render(scene, camera);
    const ndc = camera.projectNDC(sampleX, 0, sampleZ, {});
    const px = Math.floor((ndc.x * 0.5 + 0.5) * size);
    const py = Math.floor((ndc.y * 0.5 + 0.5) * size);
    const gl = engine.gl;
    gl.readPixels(px - 1, py - 1, 3, 3, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    return Array.from(pixels.filter((_, i) => i % 4 === 1)).sort((a, b) => a - b)[4];
  }
  engine.shadowMap.enabled = false;
  big.visible = small.visible = false;
  const clear = probe();
  engine.shadowMap.enabled = true;
  big.visible = true;
  const bigOnly = probe();
  small.visible = true;
  const overlap = probe();
  big.visible = false;
  const smallOnly = probe();
  small.position.x += 3;
  const moved = probe();
  const glError = engine.gl.getError();
  engine.dispose();
  for (const mesh of [floor, big, small]) mesh.geometry.dispose();
  return { clear, bigOnly, overlap, smallOnly, moved, glError };
}
