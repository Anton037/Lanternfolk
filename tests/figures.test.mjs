// The carved wooden folk and Guardians (src/table/folk/, src/art/guardians.js) are built in code: this checks that
// every card has its figure, that no figure is carved for a card that does not exist, and that each one stays
// within the size and triangle budget a phone can draw. The paint sheet needs no canvas here.
import test from "node:test";
import assert from "node:assert/strict";
import { figureModel, FIGURE_MODELS } from "../src/table/figures.js";
import { buildGuardian } from "../src/art/guardians.js";
import { CARDS } from "../src/content/cards.js";

const FINISHES = ["paint", "bare", "base", "brass", "glow"];
const triangles = (g) => (g.indices ? g.indices.length : g.positions.length / 3) / 3;

test("every card has a carved figure and every carved figure is dealt by a card", () => {
  const dealt = new Set(Object.values(CARDS).map((c) => c.model));
  for (const model of dealt) assert.ok(FIGURE_MODELS.includes(model), `no figure for ${model}`);
  for (const model of FIGURE_MODELS) assert.ok(dealt.has(model), `${model} is carved but no card deals it`);
});

test("each figure stands on its stand, about a card's height, within the triangle budget", () => {
  for (const model of FIGURE_MODELS) {
    const f = figureModel(model);
    let tris = 0,
      minY = Infinity;
    for (const k of FINISHES) {
      const g = f[k];
      if (!g) continue;
      tris += triangles(g);
      for (let i = 0; i < g.positions.length; i++) assert.ok(Number.isFinite(g.positions[i]), `${model}: NaN vertex`);
      for (let i = 1; i < g.positions.length; i += 3) minY = Math.min(minY, g.positions[i]);
    }
    assert.ok(f.base, `${model} has no stand`);
    assert.ok(minY > -0.02, `${model} sinks below its stand (${minY.toFixed(3)})`);
    assert.ok(f.height > 0.4 && f.height < 1.7, `${model} is ${f.height.toFixed(2)} tall`);
    assert.ok(tris >= 1500 && tris <= 16000, `${model} has ${Math.round(tris)} triangles`);
  }
});

test("both Guardians carve within budget and wake into their second phase", () => {
  for (const type of ["blossomStag", "iceCrystal"]) {
    const g = buildGuardian(type);
    let tris = 0,
      meshes = 0;
    const walk = (n) => {
      if (n.geometry) {
        meshes++;
        tris += triangles(n.geometry);
      }
      for (const c of n.children || []) walk(c);
    };
    walk(g.group);
    assert.ok(meshes <= 40, `${type} draws in ${meshes} meshes`);
    assert.ok(tris <= 60000, `${type} has ${Math.round(tris)} triangles`);
    for (let i = 0; i < 90; i++) g.update(i / 30, 1 / 30, { phase: 2, flinch: i < 5 ? 1 : 0 });
  }
});
