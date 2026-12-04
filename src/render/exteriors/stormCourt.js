import { stormLandmarks } from "../../data/storm-landmarks.js";
import { box } from "../../engine/geometry.js";
import { Node } from "../../engine/scene.js";
import { FINISH } from "../palette.js";
import { beveledBox, cone, cylinder, octahedron, place, torus } from "../arena-kit.js";

const ringCoil = torus(0.54, 0.055, 6, 18);
const gyroRing = torus(1.05, 0.065, 6, 20);

export function buildStormCourt(view, W, H, mat, glow, look) {
  const scenery = view.sceneryGroup;
  const slateDark = mat("basalt", 0x1b2636);
  const slateMid = mat("stone", 0x2d3f56);
  const slateTrim = mat("stone", 0x455e7a);
  const iron = mat("metal", 0x2a3342);
  const copper = mat("metal", FINISH.copper);
  const brass = mat("metal", FINISH.brass);
  const patina = mat("metal", 0x488284);
  const arcGlow = glow(look.accent, 1.32);
  const lampGlow = glow(look.light, 1.2);

  // Storm-slate parapet curb with copper grounding strips and glowing electric cyan conduit rails.
  for (const side of [-1, 1]) {
    const zCurb = side * (H + 0.62);
    place(scenery, beveledBox(W - 2.9, 0.44, 0.94, 0.1), slateDark, -(W + 2.9) / 2, 0.22, zCurb);
    place(scenery, beveledBox(W - 2.9, 0.44, 0.94, 0.1), slateDark, (W + 2.9) / 2, 0.22, zCurb);
    place(scenery, beveledBox(W - 3.0, 0.14, 0.62, 0.04), slateTrim, -(W + 2.9) / 2, 0.48, zCurb);
    place(scenery, beveledBox(W - 3.0, 0.14, 0.62, 0.04), slateTrim, (W + 2.9) / 2, 0.48, zCurb);
    place(scenery, box(W - 3.1, 0.06, 0.12), arcGlow, -(W + 2.9) / 2, 0.56, side * (H + 0.36));
    place(scenery, box(W - 3.1, 0.06, 0.12), arcGlow, (W + 2.9) / 2, 0.56, side * (H + 0.36));

    const xCurb = side * (W + 0.62);
    place(scenery, beveledBox(0.94, 0.44, H - 2.9, 0.1), slateDark, xCurb, 0.22, -(H + 2.9) / 2);
    place(scenery, beveledBox(0.94, 0.44, H - 2.9, 0.1), slateDark, xCurb, 0.22, (H + 2.9) / 2);
    place(scenery, beveledBox(0.62, 0.14, H - 3.0, 0.04), slateTrim, xCurb, 0.48, -(H + 2.9) / 2);
    place(scenery, beveledBox(0.62, 0.14, H - 3.0, 0.04), slateTrim, xCurb, 0.48, (H + 2.9) / 2);
    place(scenery, box(0.12, 0.06, H - 3.1), arcGlow, side * (W + 0.36), 0.56, -(H + 2.9) / 2);
    place(scenery, box(0.12, 0.06, H - 3.1), arcGlow, side * (W + 0.36), 0.56, (H + 2.9) / 2);

    // Copper lightning-conductor bollards along north/south and east/west walls
    for (const along of [-W + 2.4, -3.1, 3.1, W - 2.4]) {
      place(scenery, cylinder(0.28, 0.38, 0.78, 8), slateMid, along, 0.39, side * (H + 0.76));
      place(scenery, cylinder(0.32, 0.32, 0.08, 8), copper, along, 0.62, side * (H + 0.76));
      place(scenery, octahedron(0.2), lampGlow, along, 0.96, side * (H + 0.76), 0, 0.9, 1.3, 0.9);
      place(scenery, cylinder(0.05, 0.09, 0.36, 6), brass, along, 1.24, side * (H + 0.76));
    }
    for (const along of [-H + 2.4, -3.1, 3.1, H - 2.4]) {
      place(scenery, cylinder(0.28, 0.38, 0.78, 8), slateMid, side * (W + 0.76), 0.39, along);
      place(scenery, cylinder(0.32, 0.32, 0.08, 8), copper, side * (W + 0.76), 0.62, along);
      place(scenery, octahedron(0.2), lampGlow, side * (W + 0.76), 0.96, along, 0, 0.9, 1.3, 0.9);
      place(scenery, cylinder(0.05, 0.09, 0.36, 6), brass, side * (W + 0.76), 1.24, along);
    }
  }

  // 4 Corner Lightning-Rod Insulator Spires framing the storm terrace
  for (const sz of [-1, 1]) {
    for (const sx of [-1, 1]) {
      const cx = sx * (W + 2.05);
      const cz = sz * (H + 2.05);
      place(scenery, cylinder(1.22, 1.48, 0.56, 8), slateDark, cx, 0.28, cz);
      place(scenery, cylinder(0.84, 1.05, 0.42, 8), slateMid, cx, 0.74, cz);
      place(scenery, cylinder(0.34, 0.48, 2.35, 8), slateTrim, cx, 2.1, cz);
      for (const ry of [1.45, 2.05, 2.65]) {
        place(scenery, cylinder(0.56, 0.56, 0.12, 10), patina, cx, ry, cz);
        place(scenery, cylinder(0.46, 0.46, 0.06, 10), copper, cx, ry + 0.1, cz);
      }
      place(scenery, cone(0.42, 0.55, 6), brass, cx, 3.55, cz);
      const orb = new Node();
      orb.position.set(cx, 4.18, cz);
      scenery.add(orb);
      place(orb, octahedron(0.34), arcGlow, 0, 0, 0, 0, 0.95, 1.35, 0.95);
      view.rlAnim.push({ o: orb, k: "spinbob", s: 1.5, b: 4.18, a: 0.14, ph: sx * 1.3 + sz * 2.1 });
    }
  }

  const spots = stormLandmarks(W, H);
  const station = ({ x, z }, angle = 0) => {
    const node = new Node();
    node.position.set(x, 0, z);
    node.rotation.y = angle;
    scenery.add(node);
    return node;
  };

  // 1. North Landmark — Grand Lightning-Arc Gantry with counter-rotating copper gyroscope & suspended storm heart
  const gantry = station(spots.lightningGantry);
  place(gantry, beveledBox(10.6, 0.36, 5.4, 0.14), slateDark, 0, 0.18, 0);
  place(gantry, beveledBox(9.8, 0.16, 4.6, 0.08), slateMid, 0, 0.44, 0);
  for (const side of [-1, 1]) {
    const x = side * 4.25;
    place(gantry, beveledBox(1.25, 0.62, 3.8, 0.1), slateTrim, x, 0.72, 0);
    place(gantry, cylinder(0.34, 0.48, 4.95, 8), iron, x, 3.25, 0);
    for (const ry of [1.8, 2.7, 3.6, 4.5]) {
      place(gantry, ringCoil, copper, x, ry, 0, 0, 1.15, 1.15, 1.15, Math.PI / 2);
    }
    place(gantry, cone(0.46, 0.85, 6), brass, x, 6.1, 0);
    place(gantry, octahedron(0.28), arcGlow, x, 6.72, 0, 0, 0.9, 1.35, 0.9);
  }
  place(gantry, beveledBox(9.6, 0.46, 0.72, 0.1), slateTrim, 0, 5.25, 0);
  place(gantry, box(8.8, 0.14, 0.22), arcGlow, 0, 5.55, 0);
  // Suspended spinning conductor ring & glowing storm crystal at gantry center
  const corePivot = new Node();
  corePivot.position.set(0, 3.35, 0);
  gantry.add(corePivot);
  place(corePivot, gyroRing, brass, 0, 0, 0, 0, 1, 1, 1, Math.PI / 2);
  place(corePivot, gyroRing, copper, 0, 0, 0, 0, 0.82, 0.82, 0.82, 0);
  place(corePivot, octahedron(0.62), arcGlow, 0, 0, 0, 0, 0.95, 1.45, 0.95);
  view.rlAnim.push({ o: corePivot, k: "spinbob", s: 1.1, b: 3.35, a: 0.18, ph: 0.4 });
  place(gantry, cylinder(1.75, 2.15, 0.26, 12), iron, 0, 0.62, 0);
  place(gantry, torus(1.55, 0.08, 6, 20), arcGlow, 0, 0.78, 0, 0, 1, 1, 1, Math.PI / 2);

  // 2. East Landmark — Storm Wind-Chime & Copper Resonator Rack
  const rack = station(spots.chimeRack, Math.PI / 2);
  place(rack, beveledBox(8.6, 0.3, 3.2, 0.1), slateDark, 0, 0.15, 0);
  for (const x of [-3.75, 3.75]) {
    place(rack, beveledBox(0.85, 0.52, 1.7, 0.08), slateMid, x, 0.44, 0);
    place(rack, cylinder(0.22, 0.28, 3.65, 8), iron, x, 2.38, 0);
    place(rack, octahedron(0.24), lampGlow, x, 4.45, 0);
  }
  place(rack, beveledBox(8.2, 0.34, 0.56, 0.08), slateTrim, 0, 4.02, 0);
  place(rack, box(7.4, 0.08, 0.14), copper, 0, 4.22, 0);
  for (const [i, len] of [2.2, 1.85, 1.55, 1.3, 1.05].entries()) {
    const rod = new Node();
    rod.position.set(2.55 - i * 1.28, 3.85, 0);
    rack.add(rod);
    place(rod, cylinder(0.035, 0.035, 0.28, 6), iron, 0, -0.14, 0);
    place(rod, cylinder(0.14, 0.18, len, 8), i % 2 ? patina : copper, 0, -0.28 - len * 0.5, 0);
    place(rod, cylinder(0.2, 0.2, 0.08, 8), brass, 0, -0.28 - len * 0.85, 0);
    place(rod, octahedron(0.14), arcGlow, 0, -0.36 - len, 0);
    view.rlAnim.push({ o: rod, k: "swing", s: 1.05 + i * 0.18, a: 0.075 + i * 0.015, ph: i * 1.1 });
  }

  // 3. West Landmark — Twin Storm Dynamo & Copper Grounding Coils
  const dynamo = station(spots.stormDynamo, Math.PI / 2);
  place(dynamo, beveledBox(7.2, 0.34, 5.2, 0.14), slateDark, 0, 0.17, 0);
  for (const [x, scale] of [
    [-1.75, 1.15],
    [1.75, 0.92],
  ]) {
    place(dynamo, cylinder(1.02, 1.22, 0.65, 10), slateMid, x, 0.56, 0, 0, scale, scale, scale);
    place(dynamo, cylinder(0.54, 0.62, 2.4, 10), iron, x, 1.95 * scale, 0, 0, scale, scale, scale);
    for (const ry of [1.15, 1.65, 2.15, 2.65]) {
      place(dynamo, ringCoil, copper, x, ry * scale, 0, 0, 1.35 * scale, 1.35 * scale, 1.35 * scale, Math.PI / 2);
    }
    place(dynamo, torus(0.74, 0.11, 6, 16), patina, x, 3.2 * scale, 0, 0, scale, scale, scale, Math.PI / 2);
    place(dynamo, octahedron(0.42), arcGlow, x, 3.65 * scale, 0, 0, scale, scale * 1.25, scale);
    // Spinning brass flywheel on front face
    const wheel = new Node();
    wheel.position.set(x, 1.25 * scale, 0.92 * scale);
    dynamo.add(wheel);
    place(wheel, torus(0.48 * scale, 0.06, 6, 16), brass, 0, 0, 0);
    place(wheel, box(0.88 * scale, 0.07, 0.07), copper, 0, 0, 0);
    place(wheel, box(0.07, 0.88 * scale, 0.07), copper, 0, 0, 0);
    view.rlAnim.push({ o: wheel, k: "wheel", s: 1.45 / scale });
  }

  // 4. South Landmark — Weather-Vane & Storm-Glass Observation Terrace
  const terrace = station(spots.vaneTerrace, Math.PI);
  place(terrace, beveledBox(7.8, 0.28, 3.5, 0.1), slateDark, 0, 0.14, 0);
  place(terrace, beveledBox(6.8, 0.16, 2.6, 0.06), slateMid, 0, 0.34, 0);
  place(terrace, cylinder(0.2, 0.34, 3.4, 8), iron, 0, 2.08, 0);
  place(terrace, cylinder(0.46, 0.46, 0.1, 8), copper, 0, 1.2, 0);
  const vane = new Node();
  vane.position.set(0, 3.88, 0);
  terrace.add(vane);
  place(vane, box(2.35, 0.08, 0.08), brass, 0, 0, 0);
  place(vane, cone(0.24, 0.55, 4), copper, 1.25, 0, 0, 0, 1, 1, 1, 0, -Math.PI / 2);
  place(vane, box(0.55, 0.36, 0.05), patina, -1.02, 0.04, 0);
  place(vane, octahedron(0.2), arcGlow, 0, 0.34, 0);
  view.rlAnim.push({ o: vane, k: "spin", s: 0.42 });
  for (const gx of [-2.4, 2.4]) {
    place(terrace, cylinder(0.26, 0.36, 0.95, 8), slateTrim, gx, 0.84, 0.35);
    place(terrace, octahedron(0.28), lampGlow, gx, 1.52, 0.35, 0, 0.95, 1.25, 0.95);
  }

  // Distant storm-cliff buttress piers rising out of the cloud sea around the outer perimeter
  for (const [px, pz, ph] of [
    [-W - 9.5, -H - 6.5, 4.8],
    [W + 9.2, -H - 7.0, 5.4],
    [-W - 10.2, H + 5.8, 4.2],
    [W + 9.8, H + 6.2, 4.6],
    [0, -H - 13.5, 6.2],
  ]) {
    place(scenery, cylinder(1.1, 1.75, ph, 6).toFlatShaded(), slateDark, px, ph * 0.5, pz);
    place(scenery, cylinder(0.14, 0.22, 2.4, 6), copper, px, ph + 1.15, pz);
    place(scenery, octahedron(0.28), arcGlow, px, ph + 2.48, pz, 0, 0.9, 1.4, 0.9);
  }

  return lampGlow;
}
