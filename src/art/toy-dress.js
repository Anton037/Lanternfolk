// Dressing carved toys for the scene: the materials of the whittler's finishes (painted wood with its paint
// sheet, bare carved wood, brass, lit glass) and MeshNodes for a finished Toy. Everything carved in the game
// (folk, Guardians, the Wayfarer, the Keeper's hands, the table and its lantern) is dressed here.
import { MeshNode, Texture2D } from "../engine/scene.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import { place, PaintSheet, Toy } from "./toy-kit.js";

/** The four finishes for toys painted on one sheet (a canvas, or null for toys with no painting). */
export function toyMaterials(sheet, { glow = 1.4, doubleSide = false } = {}) {
  const map = sheet ? new Texture2D({ image: sheet, wrap: "clamp" }) : null;
  if (map) map.carved = true;
  return {
    paint: worldMaterial({ surface: "paint", vertexColors: true, map, doubleSide }),
    bare: worldMaterial({ surface: "carved", vertexColors: true, doubleSide }),
    brass: worldMaterial({ color: 0xffffff, surface: "metal", vertexColors: true }),
    glow: emissiveMaterial({ vertexColors: true, emissiveIntensity: glow }),
  };
}

const KINDS = ["paint", "bare", "base", "brass", "glow"];

/**
 * Put a finished toy's parts on parent as MeshNodes (base goes with bare wood). turn: a y rotation baked into
 * the geometry first (toys are carved facing +x; -PI/2 turns them to face the Keeper at +z).
 * Returns { meshes: {kind: MeshNode}, height }.
 */
function dressToy(toy, parent, mats, { turn = 0, finished = null } = {}) {
  const f = finished ?? toy.finish();
  const meshes = {};
  for (const kind of KINDS) {
    const g = f[kind];
    if (!g) continue;
    if (turn) place(g, { ry: turn });
    g.carved = true;
    const m = new MeshNode(g, mats[kind === "base" ? "bare" : kind]);
    parent.add(m);
    meshes[kind] = m;
  }
  return { meshes, height: f.height };
}

/**
 * A bench for a carving of many moving parts that share one paint sheet: toy() starts a part, dress(toy, parent)
 * queues it for a node, finish() makes the materials once every part is painted and dresses them all.
 */
export function workshop(sheetSize = 512, { glow = 1.4, turn = 0 } = {}) {
  const sheet = new PaintSheet(sheetSize);
  const jobs = [];
  return {
    sheet,
    toy: () => new Toy(sheet),
    dress(toy, parent, opts = {}) {
      jobs.push([toy, parent, opts]);
    },
    finish() {
      const mats = toyMaterials(sheet.used ? sheet.canvas : null, { glow });
      const out = jobs.map(([toy, parent, opts]) => dressToy(toy, parent, mats, { turn, ...opts }));
      return { mats, parts: out };
    },
  };
}

/**
 * Give back the GPU buffers and paint sheets of everything carved under root (and of merged meshes, which their
 * root owns) before it is thrown away: a rebuilt room or board, a Guardian leaving the table.
 */
export function releaseCarving(root) {
  root.traverse((n) => {
    if (n.geometry?.carved || n.geometry?.merged) n.geometry.releaseGpu();
    if (n.material?.map?.carved) n.material.map.dispose();
  });
}
