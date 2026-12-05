// Shared primitives and colours for the hand-built folk (creatures.js) and the Guardians (guardians.js).
import {
  box,
  beveledBox,
  octahedron,
  cylinder,
  cone,
  icosahedron,
  torus,
  closedLathe,
  meshPart,
} from "../engine/geometry.js";
import { MeshNode } from "../engine/scene.js";

// storybook colour families: glazed porcelain, burnished metals, dyed cloth
const IVORY = 0xeadcc2; // warm glazed porcelain
const CREAM = 0xf4ead6; // bright ceramic highlight
const BRASS = 0xe2ab56; // burnished brass
const COPPER = 0xd87848; // warm hammered copper
const IRON = 0x2c2936; // dark wrought iron (warm plum-charcoal)
const BRONZE = 0x4b746a; // patinated verdigris bronze
const NAVY_ROBE = 0x243854; // twilight-indigo cloth

// Cached primitive & sculpted storybook lathe geometries reused by kit builders
const G_BOX = box(1, 1, 1);
const G_BEV = beveledBox(1, 1, 1, 0.16);
const G_OCT = octahedron(0.5);
const G_CYL8 = cylinder(0.5, 0.5, 1, 8);
const G_CYL6 = cylinder(0.5, 0.5, 1, 6);
const G_CONE6 = cone(0.5, 1, 6);
const G_SPH = icosahedron(0.5, 1);
const G_TOR_SM = torus(0.5, 0.12, 4, 10);

// Curved storybook lathe silhouettes (all closed outward-wound solids)
const G_HOOD = closedLathe(
  [
    [0.48, 0.0],
    [0.46, 0.24],
    [0.36, 0.58],
    [0.2, 0.84],
    [0.02, 1.0],
  ],
  8,
);
const G_POT = closedLathe(
  [
    [0.3, 0.0],
    [0.49, 0.26],
    [0.52, 0.58],
    [0.38, 0.86],
    [0.26, 1.0],
  ],
  10,
);
const G_BELL = closedLathe(
  [
    [0.22, 0.0],
    [0.24, 0.52],
    [0.36, 0.82],
    [0.5, 1.0],
  ],
  8,
);
const G_ROBE = closedLathe(
  [
    [0.5, 0.0],
    [0.44, 0.34],
    [0.35, 0.72],
    [0.26, 1.0],
  ],
  8,
);
const G_BUG = closedLathe(
  [
    [0.14, 0.0],
    [0.44, 0.26],
    [0.5, 0.56],
    [0.36, 0.84],
    [0.1, 1.0],
  ],
  8,
);
const G_DRILL = closedLathe(
  [
    [0.48, 0.0],
    [0.35, 0.28],
    [0.4, 0.34],
    [0.25, 0.64],
    [0.3, 0.68],
    [0.02, 1.0],
  ],
  8,
);
const G_DOME = closedLathe(
  [
    [0.5, 0.0],
    [0.48, 0.36],
    [0.36, 0.74],
    [0.16, 0.96],
    [0.02, 1.0],
  ],
  8,
);

const part = (geo, color, p) => meshPart(geo, color, p);

function addMesh(parent, geo, mat, p = {}) {
  const m = new MeshNode(geo, mat);
  if (p.x || p.y || p.z) m.position.set(p.x || 0, p.y || 0, p.z || 0);
  if (p.rx || p.ry || p.rz) m.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0);
  if (p.sx != null || p.sy != null || p.sz != null) m.scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
  parent.add(m);
  return m;
}

export {
  IVORY,
  CREAM,
  BRASS,
  COPPER,
  IRON,
  BRONZE,
  NAVY_ROBE,
  G_BOX,
  G_BEV,
  G_OCT,
  G_CYL8,
  G_CYL6,
  G_CONE6,
  G_SPH,
  G_TOR_SM,
  G_HOOD,
  G_POT,
  G_BELL,
  G_ROBE,
  G_BUG,
  G_DRILL,
  G_DOME,
  part,
  addMesh,
};
