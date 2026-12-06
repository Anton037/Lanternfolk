// The table's particles (src/table/particles.js) run on the CPU and write camera-facing quads into two
// dynamic meshes; this checks the bookkeeping without a browser.
import test from "node:test";
import assert from "node:assert/strict";
import { Node } from "../src/engine/scene-nodes.js";
import { Camera } from "../src/engine/math.js";
import { Particles, SHAPE } from "../src/table/particles.js";

const camera = new Camera(50, 1.6, 0.3, 100);
camera.position.set(0, 8, 10);
camera.lookAt(0, 0, 0);
camera.updateMatrixWorld();

test("particles fill the meshes while they live and leave when their time is up", () => {
  const p = new Particles(new Node(), { max: 8 });
  p.emit({ x: 0, y: 1, z: 0, life: 0.5, size: 0.3, shape: SHAPE.petal });
  p.emit({ add: true, x: 1, y: 1, z: 0, vx: 4, life: 0.5, size: 0.2, shape: SHAPE.spark, stretch: 0.5 });
  p.update(1 / 60, camera);
  assert.equal(p.blend.geo.drawCount, 6);
  assert.equal(p.add.geo.drawCount, 6);
  assert.ok(p.blend.mesh.visible && p.add.mesh.visible);
  for (const v of p.blend.geo.positions.slice(0, 12)) assert.ok(Number.isFinite(v));
  for (let i = 0; i < 40; i++) p.update(1 / 60, camera);
  assert.equal(p.blend.geo.drawCount, 0);
  assert.equal(p.add.list.length, 0);
  assert.ok(!p.add.mesh.visible);
});

test("a full pool drops its oldest particle, a delayed one waits, and a curve ends at its target", () => {
  const p = new Particles(new Node(), { max: 4 });
  for (let i = 0; i < 6; i++) p.emit({ x: i, life: 1 });
  assert.equal(p.blend.list.length, 4);
  assert.equal(p.blend.list[0].x, 2);
  p.clear();
  p.emit({ add: true, x: 0, y: 0, z: 0, life: 0.5, delay: 0.2 });
  p.update(0.1, camera);
  assert.equal(p.add.geo.drawCount, 0, "not out before its delay");
  p.clear();
  p.emit({ add: true, x: 0, y: 1, z: 0, life: 1, path: { x: 4, y: 0.5, z: 2, cx: 2, cy: 3, cz: 1 } });
  for (let i = 0; i < 99; i++) p.step(p.add.list[0], 0.01);
  const q = p.add.list[0];
  assert.ok(Math.abs(q.x - 4) < 0.01 && Math.abs(q.z - 2) < 0.01);
});

test("petals settle on the cloth and lie flat", () => {
  const p = new Particles(new Node(), { max: 4 });
  p.emit({ x: 0, y: 1, z: 0, vy: -2, grav: 9, life: 3, floor: 0.06, shape: SHAPE.petal });
  for (let i = 0; i < 60; i++) p.update(1 / 30, camera);
  const q = p.blend.list[0];
  assert.ok(q.landed);
  assert.equal(q.y, 0.06);
  const ys = [1, 4, 7, 10].map((k) => p.blend.geo.positions[k]);
  for (const y of ys) assert.ok(Math.abs(y - 0.06) < 1e-6, "all four corners on the table");
});
