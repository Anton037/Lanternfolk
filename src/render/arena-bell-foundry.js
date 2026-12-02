import { yardLandmarks } from "../data/yard-landmarks.js";
import { box } from "../engine/geometry.js";
import { Node } from "../engine/scene.js";
import { G_CAST_BELL } from "./models/kit.js";
import { beveledBox, cylinder, octahedron, place, torus } from "./arena-kit.js";

const bellLip = torus(0.565, 0.034, 5, 16);

export function buildBellFoundry(view, W, H, mat, glow, look) {
  const scenery = view.sceneryGroup;
  const clay = mat("stone", 0x96554b);
  const chalk = mat("stone", 0xa97f67);
  const soot = mat("stone", 0x39303a);
  const timber = mat("wood", 0x694330);
  const iron = mat("metal", 0x3e3139);
  const bronze = mat("metal", 0xbb784a);
  const brass = mat("metal", 0xe7b566);
  const patina = mat("metal", 0x637c6c);
  const porcelain = mat("stone", 0xc98d72);
  const light = glow(look.light, 1.18);

  // The casting court has a low, interrupted curb with broad loading gaps.
  for (const side of [-1, 1]) {
    place(scenery, beveledBox(W - 3.1, 0.34, 0.85, 0.09), chalk, -(W + 3.1) / 2, 0.17, side * (H + 0.52));
    place(scenery, beveledBox(W - 3.1, 0.34, 0.85, 0.09), chalk, (W + 3.1) / 2, 0.17, side * (H + 0.52));
    place(scenery, beveledBox(0.85, 0.34, H - 3.1, 0.09), chalk, side * (W + 0.52), 0.17, -(H + 3.1) / 2);
    place(scenery, beveledBox(0.85, 0.34, H - 3.1, 0.09), chalk, side * (W + 0.52), 0.17, (H + 3.1) / 2);
    for (const along of [-W + 2.2, -3.1, 3.1, W - 2.2]) {
      place(scenery, cylinder(0.32, 0.42, 0.66, 8), clay, along, 0.33, side * (H + 0.75));
      place(scenery, octahedron(0.23), light, along, 0.76, side * (H + 0.75), 0, 1, 0.55, 1);
    }
  }

  const spots = yardLandmarks(W, H);
  const station = ({ x, z }, angle = 0) => {
    const node = new Node();
    node.position.set(x, 0, z);
    node.rotation.y = angle;
    scenery.add(node);
    return node;
  };
  const hang = (frame, x, height, size, metal, phase) => {
    const pivot = new Node();
    pivot.position.set(x, height, 0);
    frame.add(pivot);
    place(pivot, cylinder(0.037, 0.037, 0.4, 6), iron, 0, -0.2, 0);
    const rimY = -0.38 - size * 0.94;
    place(pivot, G_CAST_BELL, metal, 0, rimY, 0, 0, size, size, size);
    place(pivot, bellLip, brass, 0, rimY + size * 0.05, 0, 0, size, size, size, Math.PI / 2);
    place(pivot, cylinder(0.035, 0.035, size * 0.67, 6), iron, 0, rimY + size * 0.23, 0);
    place(pivot, octahedron(size * 0.13), iron, 0, rimY - size * 0.11, 0);
    view.rlAnim.push({ o: pivot, k: "swing", s: 0.85 + phase * 0.2, a: 0.04 + phase * 0.024, ph: phase });
  };

  const gantry = station(spots.castingGantries);
  place(gantry, beveledBox(10.2, 0.32, 5.5, 0.14), clay, 0, 0.16, 0);
  for (const side of [-1, 1]) {
    const x = side * 4.35;
    place(gantry, beveledBox(1.05, 0.5, 4.1, 0.1), chalk, x, 0.46, 0);
    place(gantry, box(0.38, 5.35, 0.41), timber, x, 3.03, 0.98, 0, 1, 1, 1, -0.24);
    place(gantry, box(0.38, 5.35, 0.41), timber, x, 3.03, -0.98, 0, 1, 1, 1, 0.24);
    place(gantry, box(0.5, 0.35, 2.6), iron, x, 2.05, 0);
    place(gantry, box(0.28, 1.6, 0.34), timber, side * 3.82, 4.68, 0, 0, 1, 1, 1, 0, -side * 0.65);
    place(gantry, cylinder(0.22, 0.26, 0.12, 8), brass, x, 5.17, 0.34, 0, 1, 1, 1, Math.PI / 2);
  }
  place(gantry, beveledBox(9.9, 0.57, 0.78, 0.12), timber, 0, 5.46, 0);
  place(gantry, box(9.7, 0.11, 0.8), patina, 0, 5.77, 0);
  place(gantry, beveledBox(6.6, 0.21, 2.95, 0.08), soot, 0, 0.43, 0);
  place(gantry, bellLip, chalk, 0, 0.55, 0, 0, 2.85, 2.85, 2.85, Math.PI / 2);
  hang(gantry, -0.42, 5.19, 3.05, bronze, 1);
  hang(gantry, 2.54, 5.18, 1.39, patina, 2.7);

  const rack = station(spots.tuningRack, Math.PI / 2);
  place(rack, beveledBox(8.7, 0.26, 3.3, 0.1), chalk, 0, 0.13, 0);
  for (const x of [-3.9, 3.9]) {
    place(rack, beveledBox(0.8, 0.5, 1.75, 0.08), clay, x, 0.38, 0);
    place(rack, box(0.32, 3.35, 0.34), timber, x, 2.18, 0);
    place(rack, octahedron(0.24), light, x, 4.1, 0);
  }
  place(rack, beveledBox(8.35, 0.37, 0.61, 0.08), timber, 0, 3.83, 0);
  for (const [i, size] of [1.32, 1.05, 0.84, 0.68, 0.55].entries()) {
    hang(rack, 2.75 - i * 1.42, 3.65, size, i % 2 ? patina : bronze, 1.3 + i * 0.85);
  }

  const kiln = station(spots.kiln, Math.PI / 2);
  place(kiln, beveledBox(6.7, 0.32, 5.5, 0.14), chalk, 0, 0.16, 0);
  for (const [x, size] of [
    [-1.6, 1.2],
    [1.68, 0.91],
  ]) {
    place(kiln, cylinder(1.05, 1.26, 1.75, 12), clay, x, 1.18 * size, 0, 0, size, size, size);
    place(kiln, cylinder(0.37, 1.05, 0.8, 12), clay, x, 2.45 * size, 0, 0, size, size, size);
    place(kiln, cylinder(0.35, 0.42, 1.0, 10), soot, x, 3.25 * size, 0, 0, size, size, size);
    place(kiln, cylinder(0.49, 0.49, 0.14, 10), clay, x, 3.73 * size, 0, 0, size, size, size);
    place(kiln, beveledBox(0.98, 0.76, 0.25, 0.12), soot, x, 0.86 * size, 1.18 * size, 0, size, size, size);
    place(kiln, beveledBox(0.72, 0.23, 0.13, 0.065), light, x, 0.69 * size, 1.31 * size, 0, size, 1, 1);
    place(kiln, cylinder(0.55, 0.66, 0.13, 10), soot, x, 0.22, 1.57 * size);
  }

  const bench = station(spots.moldBench, Math.PI);
  place(bench, beveledBox(7.7, 0.25, 3.4, 0.1), clay, 0, 0.125, 0);
  for (const x of [-2.7, 2.7]) place(bench, beveledBox(0.4, 0.72, 1.2, 0.04), timber, x, 0.58, 0);
  place(bench, beveledBox(6.8, 0.16, 1.72, 0.06), timber, 0, 1.02, 0);
  for (const [i, size] of [1.02, 0.79, 0.66, 0.48].entries()) {
    const x = -2.55 + i * 1.44;
    place(bench, G_CAST_BELL, i % 2 ? chalk : porcelain, x, 1.1, 0, 0, size, size, size);
    place(bench, cylinder(0.13, 0.17, 0.14, 8), iron, x, 1.13 + size * 0.94, 0);
  }
  place(bench, box(0.78, 0.07, 0.08), timber, 2.6, 1.14, 0.42, -0.43);
  place(bench, box(0.28, 0.16, 0.24), iron, 2.93, 1.17, 0.57, -0.43);
  return light;
}
