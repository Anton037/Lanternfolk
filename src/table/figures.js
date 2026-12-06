// The folk on the cards: carved and painted wooden toys on round stands, whittled in src/table/folk/ with the
// bench in src/art/toy-kit.js. Each figure stands on y = 0, is about 1.1 units tall and faces +x. figureModel(model)
// returns the merged parts by finish plus the paint sheet; figureNode(model) dresses them in materials.
import { Node, MeshNode, Texture2D } from "../engine/scene.js";
import { worldMaterial, emissiveMaterial } from "../art/materials.js";
import { Toy } from "../art/toy-kit.js";
import { legacyFigure } from "./figures-legacy.js";
import { KEEPER_FOLK } from "./folk/keeper.js";
import { MEADOW_FOLK } from "./folk/meadow.js";
import { RIDGE_FOLK } from "./folk/ridge.js";

const BUILDERS = { ...KEEPER_FOLK, ...MEADOW_FOLK, ...RIDGE_FOLK };


/** Models that hang on a brass rod above their stand (they sway on it instead of hopping). */
export const ON_ROD = new Set(["moth", "bumbleBee", "hiveMother", "queenBee", "butterfly", "bat", "iceWisp", "inkSprite", "echo", "hiveBalloon", "dandelion"]);

const cache = new Map();
/** A figure's merged parts by finish: { paint, bare, base, brass, glow, sheet (canvas|null), height }. */
export function figureModel(model) {
  let f = cache.get(model);
  if (f) return f;
  if (BUILDERS[model]) {
    const toy = new Toy(256);
    BUILDERS[model](toy);
    f = toy.finish();
  } else {
    // not carved yet: the old figure, kept until every model is whittled
    const g = legacyFigure(model);
    f = { paint: null, bare: null, base: null, brass: null, glow: g.glow, sheet: null, height: g.height, legacy: g.body };
  }
  cache.set(model, f);
  return f;
}

const matCache = new Map();
function materialsFor(model, f, fresh) {
  if (!fresh && matCache.has(model)) return matCache.get(model);
  const map = f.sheet ? new Texture2D({ image: f.sheet, wrap: "clamp" }) : null;
  const m = {
    paint: worldMaterial({ surface: "paint", vertexColors: true, map }),
    bare: worldMaterial({ surface: "carved", vertexColors: true }),
    brass: worldMaterial({ color: 0xffffff, surface: "metal", vertexColors: true }),
    glow: emissiveMaterial({ vertexColors: true, emissiveIntensity: 1.35 }),
    legacy: worldMaterial({ surface: "organic", vertexColors: true }),
  };
  if (!fresh) matCache.set(model, m);
  return m;
}

/**
 * A figure ready for a scene: { root, body, base, height }. body holds everything that hops and sways; base is
 * the stand. fresh: copies of the geometry and a texture of its own (for another WebGL context).
 */
export function figureNode(model, { fresh = false } = {}) {
  const f = figureModel(model);
  const m = materialsFor(model, f, fresh);
  const root = new Node(),
    body = new Node(),
    base = new Node();
  root.add(base, body);
  const put = (g, mat, parent) => g && parent.add(new MeshNode(fresh ? g.clone() : g, mat));
  put(f.base, m.bare, base);
  put(f.paint, m.paint, body);
  put(f.bare, m.bare, body);
  put(f.brass, m.brass, body);
  put(f.glow, m.glow, body);
  put(f.legacy, m.legacy, body);
  return { root, body, base, height: f.height };
}
