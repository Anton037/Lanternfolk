import { GLAZES, FINISH } from "./palette.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import { TAU } from "../core/util.js";
import { place, cylinder, octahedron, cone, torus, sculptedRock, sculptedCap } from "./arena-kit.js";

function clearOfObstacles(obstacles, x, z, pad = 0.85) {
  for (const ob of obstacles) {
    if (ob.t === "c") {
      if (Math.hypot(x - ob.x, z - ob.y) < ob.r + pad) return false;
    } else if (Math.abs(x - ob.x) < ob.w + pad && Math.abs(z - ob.y) < ob.h + pad) {
      return false;
    }
  }
  return true;
}

function clearOfHazards(layout, x, z, pad = 0.65) {
  if (!layout) return true;
  for (const s of layout.ice || []) {
    if (Math.hypot(x - s.x, z - s.y) < (s.r || 2) + pad) return false;
  }
  for (const p of layout.acid || []) {
    if (Math.hypot(x - p.x, z - p.y) < (p.r || 2) + pad) return false;
  }
  // portals are pairs of mouths ({ ax, ay, bx, by }), not points
  for (const g of layout.portals || []) {
    const clear = (g.r || 1.2) + pad + 0.4;
    if (Math.hypot(x - g.ax, z - g.ay) < clear || Math.hypot(x - g.bx, z - g.by) < clear) return false;
  }
  return true;
}

/** 3D floor edge micro-dressing (maxY <= 0.44 strictly below 0.8) along arena perimeter & corners. */
function buildEdgeDressing(view, biome, W, H, obstacles, rng, layout = null) {
  const props = view.sceneryGroup;
  const look = GLAZES[biome.id] || GLAZES.stormCourt;
  const count = 28;
  const floraMat = worldMaterial({
    color: biome.id === "mossBog" ? 0x387c54 : biome.id === "stormCourt" ? 0x488284 : 0x568268,
    surface: "organic",
    wakeReact: 1.0,
    doubleSide: true,
  });
  const capMat = worldMaterial({ color: 0x2b6b4d, surface: "organic" });
  const stoneMat = worldMaterial({
    color:
      biome.id === "snowRidge"
        ? 0xd6eefc
        : biome.id === "emberHill"
          ? 0x362426
          : biome.id === "sunDunes"
            ? 0xbe7e4c
            : biome.id === "starHall"
              ? 0x221946
              : 0x223446,
    surface: biome.id === "sunDunes" ? "sandstone" : "stone",
  });
  const trimMat = worldMaterial({ color: FINISH.brass, surface: "metal" });
  const glowMat = emissiveMaterial({ color: look.accent, emissiveIntensity: 1.1 });
  const accents = [];

  for (let i = 0; i < count; i++) {
    const side = i % 4;
    const u = rng.range(-0.92, 0.92);
    const inset = rng.range(0.42, 1.18);
    const px = side < 2 ? u * (W - 0.8) : (side === 2 ? -1 : 1) * (W - inset);
    const pz = side >= 2 ? u * (H - 0.8) : (side === 0 ? -1 : 1) * (H - inset);
    if (
      Math.hypot(px, pz - 2) < 3.6 ||
      !clearOfObstacles(obstacles, px, pz, 0.9) ||
      !clearOfHazards(layout, px, pz, 0.65)
    )
      continue;
    if (accents.some((spot) => Math.hypot(spot.x - px, spot.z - pz) < 1.6)) continue;
    accents.push({ x: px, z: pz });
    const rot = rng.range(0, TAU);

    if (biome.id === "stormCourt") {
      // Storm Court: copper grounding medallions, slate insulator bolts & glowing cyan nodes (maxY <= 0.24)
      if (i % 3 === 0) {
        place(props, cylinder(0.32, 0.36, 0.05, 8), trimMat, px, 0.025, pz, rot);
        place(props, octahedron(0.11), glowMat, px, 0.13, pz, rot, 0.9, 1.2, 0.9);
      } else {
        place(props, cylinder(0.24, 0.28, 0.09, 6).toFlatShaded(), stoneMat, px, 0.045, pz, rot);
        if (i % 2 === 0) {
          place(props, torus(0.18, 0.03, 5, 10), trimMat, px, 0.1, pz, 0, 1, 1, 1, Math.PI / 2);
        }
      }
    } else if (biome.id === "snowRidge") {
      // Organic sculpted perimeter snowdrifts & tiny sparkling frost-crystal clusters (maxY <= 0.4)
      place(props, sculptedRock(1.12, 0.22, 0.78, i * 7 + 3, true), stoneMat, px, 0, pz, rot);
      if (i % 2 === 0) {
        place(props, octahedron(0.13), glowMat, px + 0.18, 0.2, pz - 0.1, rot, 0.75, 1.15, 0.75);
      }
    } else if (biome.id === "mossBog") {
      // Dry mossy forest floor tufts: splayed wake-parting reed/fern blades & domed woodland toadstools (maxY <= 0.42)
      if (i % 2 === 0) {
        place(props, cone(0.075, 0.35, 5), floraMat, px + 0.11, 0.16, pz, rot, 1, 1, 1, 0.18, -0.22);
        place(props, cone(0.068, 0.29, 5), floraMat, px - 0.09, 0.13, pz + 0.08, rot + 0.7, 1, 1, 1, -0.22, 0.16);
        place(props, cone(0.058, 0.23, 5), floraMat, px + 0.02, 0.11, pz - 0.1, rot + 1.5, 1, 1, 1, -0.18, -0.18);
      } else {
        place(props, cylinder(0.052, 0.072, 0.17, 6), stoneMat, px, 0.085, pz, rot, 1, 1, 1, 0.08);
        place(props, sculptedCap(0.24, 0.16, i * 11 + 5), capMat, px, 0.15, pz, rot);
        place(props, octahedron(0.075), glowMat, px + 0.18, 0.09, pz - 0.09, rot, 1.0, 0.7, 1.0);
      }
    } else if (biome.id === "starHall") {
      // Levitating obsidian & brass pebble motes hovering just above the edges (maxY <= 0.4)
      place(props, octahedron(0.14), stoneMat, px, 0.22, pz, rot, 1.1, 0.65, 1.1);
      if (i % 2 === 0) {
        place(props, octahedron(0.08), glowMat, px + 0.18, 0.3, pz - 0.12, rot);
      }
    } else if (biome.id === "emberHill") {
      // Jagged volcanic basalt outcrops, cooled hexagonal flagstones & warm ember pebbles (maxY <= 0.34)
      if (i % 2 === 0) {
        place(props, sculptedRock(0.76, 0.22, 0.64, i * 13 + 7, false), stoneMat, px, 0, pz, rot);
      } else {
        place(props, cylinder(0.32, 0.4, 0.13, 6).toFlatShaded(), stoneMat, px, 0.065, pz, rot);
      }
      if (i % 3 === 0) {
        place(props, octahedron(0.09), glowMat, px + 0.15, 0.15, pz, rot);
      }
    } else {
      // Sun Dunes: wind-carved sandstone boulders & turquoise desert-glass pebbles (maxY <= 0.36)
      place(props, sculptedRock(0.68, 0.23, 0.52, i * 9 + 5, true), stoneMat, px, 0, pz, rot);
      if (i % 2 === 0) {
        place(props, octahedron(0.11), glowMat, px - 0.18, 0.13, pz + 0.1, rot, 0.8, 1.15, 0.8);
      }
    }
  }
}

/** Richly dressed miniature Home/Workshop Home Plinth (maxY <= 0.42) under (0, 0, 0) on the Home screen. */
function buildMenuPlinth(view, biome) {
  const props = view.sceneryGroup;
  const look = GLAZES[biome.id] || GLAZES.stormCourt;
  const stoneMat = worldMaterial({ color: look.base, surface: "stone" });
  const trimMat = worldMaterial({ color: FINISH.brass, surface: "metal" });
  const copperMat = worldMaterial({ color: FINISH.copper, surface: "metal" });
  const glowMat = emissiveMaterial({ color: look.light || look.accent, emissiveIntensity: 1.26 });

  place(props, cylinder(1.92, 2.12, 0.085, 16), stoneMat, 0, 0.042, 0);
  place(props, torus(1.94, 0.036, 5, 28), trimMat, 0, 0.082, 0, 0, 1, 1, 1, Math.PI / 2);
  place(props, torus(1.32, 0.024, 5, 24), copperMat, 0, 0.086, 0, 0, 1, 1, 1, Math.PI / 2);
  for (let i = 0; i < 4; i++) {
    const a = (i * TAU) / 4 + Math.PI * 0.25;
    const lx = Math.cos(a) * 2.02;
    const lz = Math.sin(a) * 2.02;
    place(props, cylinder(0.13, 0.17, 0.16, 6), trimMat, lx, 0.08, lz);
    place(props, octahedron(0.11), glowMat, lx, 0.24, lz, a, 0.9, 1.3, 0.9);
    place(props, cone(0.15, 0.1, 4), stoneMat, lx, 0.36, lz, a);
  }
}

export { buildEdgeDressing, buildMenuPlinth };
