// Everything that sits on the table for a duel: the land's cloth and stitched board, the Keeper's four
// lamps (real point lights), the opponent's Wick candle, the sun-and-moon dial, the shadow-puppet
// screen, the deck box, the Glow dish, the hearth brazier and the Keeper's own lantern (ends the turn).
import { Node, mergeStaticNodes } from "../engine/scene.js";
import {
  BEV,
  BOX,
  CYL,
  CYL8,
  SPH,
  SPH_LO,
  TOR,
  FLAT,
  add,
  group,
  mat,
  glowMat,
  ownGlow,
  ownMat,
  seeded,
  lerp,
} from "./kit.js";
import { CARD_W, CARD_D } from "./card-view.js";
import { workshop } from "../art/toy-dress.js";
import { worldMaterial } from "../art/materials.js";
import {
  carveLampBody,
  carveLampCage,
  lampGlass,
  carveCandleSaucer,
  carveDialBase,
  carveDialDisc,
  carveDeckBox,
  carveDeckPile,
  carveDish,
  carveHearth,
  carveKeeperLantern,
  lanternGlass,
  carveScreenFrame,
} from "./board-props.js";
import { emissiveMaterial } from "../art/materials.js";
import { Texture2D } from "../engine/scene.js";
import { figureModel } from "./figures.js";
import { CARDS } from "../content/cards.js";
import { anim } from "./tween.js";

export const LANE_X = [-3.45, -1.15, 1.15, 3.45];
export const FOE_Z = -1.6,
  YOU_Z = 1.35,
  LAMP_Z = 3.55,
  PUPPET_Z = -4.35;
export const WICK_POS = { x: 6.5, z: -3.3 };
const DIAL_POS = { x: -6.5, z: -3.2 };
export const DECK_POS = { x: -6.3, z: 3.6 };
export const LANTERN_POS = { x: 6.4, z: 3.3 };
export const DISH_POS = { x: 6.6, z: 0.9 };
export const HEARTH_POS = { x: -6.6, z: 0.7 };

const LAND_CLOTH = {
  blossomMeadow: {
    cloth: 0xf0e2cc,
    stitch: 0xe58fb0,
    felt: 0x4f7a48,
    slotYou: 0x456c40,
    slotFoe: 0x5a4a5a,
    trim: 0xd7a64a,
    flower: 0xf2a6c2,
    lampRoof: "#a8433a",
  },
  snowRidge: {
    cloth: 0x8fa3b8,
    stitch: 0xf4f8ff,
    felt: 0x3e5872,
    slotYou: 0x37506a,
    slotFoe: 0x4a4560,
    trim: 0xc9d6e6,
    flower: 0xffffff,
    lampRoof: "#3d5f8f",
  },
  neutral: {
    cloth: 0xd8c4a0,
    stitch: 0xe9c873,
    felt: 0x3f5a48,
    slotYou: 0x37503f,
    slotFoe: 0x4a3f50,
    trim: 0xd7a64a,
    flower: 0xf6d26a,
    lampRoof: "#7a4a6a",
  },
};

// one cloth per land, painted once and kept: the board is rebuilt for every duel
const CLOTHS = new Map();
function clothTexture(look, land) {
  if (!CLOTHS.has(land)) CLOTHS.set(land, paintCloth(look, land));
  return CLOTHS.get(land);
}
function paintCloth(look, land) {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const hex = (n) => "#" + n.toString(16).padStart(6, "0");
  g.fillStyle = hex(look.cloth);
  g.fillRect(0, 0, 512, 512);
  const rand = seeded(land.length * 31);
  // woven threads
  for (let i = 0; i < 512; i += 4) {
    g.fillStyle = `rgba(0,0,0,${0.025 + rand() * 0.03})`;
    g.fillRect(0, i, 512, 1);
    g.fillStyle = `rgba(255,255,255,${0.02 + rand() * 0.03})`;
    g.fillRect(i, 0, 1, 512);
  }
  // land pattern: blossom sprigs or snowflake stitches on a repeating grid
  g.strokeStyle = hex(look.stitch);
  g.fillStyle = hex(look.stitch);
  g.lineWidth = 3;
  for (let y = 32; y < 512; y += 128)
    for (let x = 32 + ((y / 128) % 2) * 64; x < 512; x += 128) {
      g.save();
      g.translate(x, y);
      g.globalAlpha = 0.55;
      if (land === "snowRidge") {
        for (let k = 0; k < 6; k++) {
          g.rotate(Math.PI / 3);
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(0, 18);
          g.moveTo(0, 11);
          g.lineTo(5, 15);
          g.moveTo(0, 11);
          g.lineTo(-5, 15);
          g.stroke();
        }
      } else {
        for (let k = 0; k < 5; k++) {
          g.rotate((Math.PI * 2) / 5);
          g.beginPath();
          g.ellipse(0, 8, 5, 8, 0, 0, Math.PI * 2);
          g.fill();
        }
        g.fillStyle = "#f6d26a";
        g.beginPath();
        g.arc(0, 0, 4, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = hex(look.stitch);
      }
      g.restore();
    }
  return new Texture2D({ image: c, wrap: "repeat" });
}

export class BoardView {
  constructor(lights) {
    this.root = new Node();
    this.lights = lights;
    this.lamps = [];
    this.slots = { you: [], foe: [] };
    this.land = null;
    this.t = 0;
    this.smokes = [];
    this.wickNow = 1;
    this.wickTarget = 1;
    this.dialNow = 0;
    this.dialTarget = 0;
    this.drips = [];
    this.puppets = [];
  }

  build(land = "blossomMeadow") {
    // the carved pieces of the board before are never drawn again: give their GPU buffers and paint back
    for (const g of this.owned || []) g.releaseGpu();
    this.ownedPaint?.dispose();
    this.root.traverse((n) => n.geometry?.merged && n.geometry.releaseGpu());
    this.root.clear();
    this.lamps = [];
    this.slots = { you: [], foe: [] };
    this.land = land;
    this.puppets = [];
    this.smokes = [];
    for (const l of this._lights || []) this.lights.remove(l);
    this._lights = [];
    const look = LAND_CLOTH[land] || LAND_CLOTH.neutral;
    this.look = look;
    const R = this.root;
    const rnd = seeded(land.length * 7 + 3);
    // the land's table cloth, draped over the table top
    const tex = clothTexture(look, land);
    add(FLAT, ownMat(0xffffff, "cloth", { map: tex }), { y: 0.012, z: -0.2, sx: 15.6, sz: 11.2 }, R);
    // the stitched board: felt mat, brass trim, slots
    add(BEV, mat(look.trim, "metal"), { y: 0.03, z: -0.15, sx: 10.9, sy: 0.05, sz: 7.6 }, R);
    add(BEV, mat(look.felt, "cloth"), { y: 0.05, z: -0.15, sx: 10.6, sy: 0.06, sz: 7.3 }, R);
    const stitch = mat(look.stitch, "cloth");
    for (const [side, z] of [
      ["foe", FOE_Z],
      ["you", YOU_Z],
    ]) {
      LANE_X.forEach((x, i) => {
        const slot = add(
          BEV,
          mat(side === "you" ? look.slotYou : look.slotFoe, "cloth"),
          { x, y: 0.085, z, sx: CARD_W + 0.3, sy: 0.03, sz: CARD_D + 0.3 },
          R,
        );
        slot.userData.slot = { side, lane: i };
        this.slots[side].push(slot);
        for (let k = 0; k < 7; k++) {
          add(BOX, stitch, { x: x - 0.84 + k * 0.28, y: 0.105, z: z - 1.24, sx: 0.15, sy: 0.015, sz: 0.035 }, R);
          add(BOX, stitch, { x: x - 0.84 + k * 0.28, y: 0.105, z: z + 1.24, sx: 0.15, sy: 0.015, sz: 0.035 }, R);
        }
        for (let k = 0; k < 9; k++) {
          add(BOX, stitch, { x: x - 0.96, y: 0.105, z: z - 1.12 + k * 0.28, sx: 0.035, sy: 0.015, sz: 0.15 }, R);
          add(BOX, stitch, { x: x + 0.96, y: 0.105, z: z + -1.12 + k * 0.28, sx: 0.035, sy: 0.015, sz: 0.15 }, R);
        }
      });
    }
    // embroidered flowers / flakes along the middle seam
    for (let k = 0; k < 7; k++) {
      const x = -4.6 + k * 1.53,
        z = -0.13;
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        add(
          SPH_LO,
          mat(look.flower, "cloth"),
          { x: x + Math.cos(a) * 0.1, y: 0.09, z: z + Math.sin(a) * 0.1, sx: 0.12, sy: 0.03, sz: 0.12 },
          R,
        );
      }
      add(SPH_LO, mat(0xf6d26a, "cloth"), { x, y: 0.1, z, sx: 0.09, sy: 0.04, sz: 0.09 }, R);
    }
    // the carved pieces share one paint sheet; everything that never moves is carved into one toy
    const shop = (this.shop = workshop(1024, { glow: 1.8 }));
    let jobs = 0;
    // queue a toy for a node; returns its index in the finished parts
    this.dress = (toy, parent, opts) => (shop.dress(toy, parent, opts), jobs++);
    this.still = shop.toy();
    this.buildLamps(R);
    this.buildWick(R, rnd);
    this.buildDial(R);
    this.buildScreen(R);
    this.buildDeck(R);
    this.buildDish(R);
    this.buildHearth(R);
    this.buildLantern(R);
    this.dress(this.still, R);
    const { parts, mats } = shop.finish();
    this.owned = [
      ...parts.flatMap((p) => Object.values(p.meshes).map((m) => m.geometry)),
      ...this.lamps.map((L) => L.glass.geometry),
      this.lanternGlass.geometry,
    ];
    this.ownedPaint = mats.paint.map;
    // each lamp's brass gets its own finish, so a dark lamp's cage can tarnish while its neighbours shine
    for (const L of this.lamps) {
      const m = parts[L.cagePart].meshes.brass;
      L.brass = m.material = worldMaterial({ color: 0xffffff, surface: "metal", vertexColors: true });
    }
    // the stitches, embroidery and fixed pieces are baked into a few meshes, so a phone draws the board cheaply
    mergeStaticNodes(
      R,
      new Set([
        ...this.slots.you,
        ...this.slots.foe,
        ...this.lamps.flatMap((L) => [L.flame, L.core, L.cage]),
        this.wickStick,
        this.wickDrips,
        this.dialDisc,
        this.screen,
        this.deckStack,
        ...this.pebbles,
        ...this.coals,
        this.lanternFlame,
      ]),
    );
  }

  buildLamps(R) {
    LANE_X.forEach((x, i) => {
      const z = LAMP_Z;
      const n = group({ x, z, s: 0.78 }, R);
      // a carved lamp: walnut base and painted roof (still), its own brass cage, and see-through glass that
      // goes cold and smoky when the lamp is dark
      carveLampBody(this.still, x, z, 0.78, this.look.lampRoof);
      const cage = group({}, n);
      const ct = this.shop.toy();
      carveLampCage(ct);
      const cagePart = this.dress(ct, cage);
      const glassMat = ownMat(0xffe2a0, "crystal", { transparent: true, opacity: 0.5 });
      const glass = add(lampGlass(), glassMat, {}, n);
      // the warm pool a lit lamp throws across its own lane
      const poolMat = ownGlow(0xffa848, 0.55, { transparent: true, opacity: 0.32, depthWrite: false });
      const pool = add(CYL, poolMat, { x, y: 0.025, z: z - 1.45, sx: 2.0, sy: 0.01, sz: 2.6 }, R);
      const flameMat = ownGlow(0xffb84a, 2.4);
      const flame = add(SPH, flameMat, { y: 0.55, sx: 0.2, sy: 0.36, sz: 0.2 }, n);
      const core = add(SPH, ownGlow(0xfff4c8, 3.4), { y: 0.52, sx: 0.09, sy: 0.18, sz: 0.09 }, n);
      const light = this.lights.add({
        x,
        y: 1.0,
        z: z - 0.4,
        color: 0xffb35a,
        radius: 4.8,
        intensity: 1.3,
        flicker: 0.12,
        priority: 2,
      });
      this._lights.push(light);
      // a thin grey wisp keeps curling up from a dark lamp
      const wisp = [0, 1, 2].map(() =>
        add(
          SPH_LO,
          ownGlow(0xb8b4c4, 0.5, { transparent: true, opacity: 0, depthWrite: false }),
          { y: 1.6, s: 0.12 },
          n,
        ),
      );
      this.lamps.push({
        node: n,
        glass,
        glassMat,
        brass: null,
        cage,
        cagePart,
        pool,
        poolMat,
        wisp,
        flame,
        core,
        light,
        lit: true,
        lane: i,
        pulse: 0,
      });
    });
  }

  buildWick(R, rnd) {
    const { x, z } = WICK_POS;
    const n = group({ x, z }, R);
    this.wickNode = n;
    carveCandleSaucer(this.still, x, z);
    this.wickStick = group({ y: 0.14 }, n);
    this.wickWax = add(CYL, mat(0xf4e6c8, "organic"), { y: 0.5, sx: 0.95, sy: 1, sz: 0.95 }, this.wickStick);
    this.wickTop = group({ y: 1 }, this.wickStick);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.4;
      add(
        SPH,
        mat(0xf4e6c8, "organic"),
        { x: Math.cos(a) * 0.46, y: -0.2 - rnd() * 0.3, z: Math.sin(a) * 0.46, sx: 0.14, sy: 0.5, sz: 0.14 },
        this.wickTop,
      );
    }
    add(CYL, mat(0x2a2020, "metal"), { y: 0.12, sx: 0.05, sy: 0.25, sz: 0.05 }, this.wickTop);
    this.wickFlame = add(SPH, ownGlow(0xffa648, 2.4), { y: 0.45, sx: 0.3, sy: 0.58, sz: 0.3 }, this.wickTop);
    add(SPH, glowMat(0xfff4c8, 3.4), { y: 0.38, sx: 0.13, sy: 0.28, sz: 0.13 }, this.wickTop);
    this.wickLight = this.lights.add({
      x,
      y: 3,
      z,
      color: 0xffa858,
      radius: 6.5,
      intensity: 1.3,
      flicker: 0.15,
      priority: 2,
    });
    this._lights.push(this.wickLight);
    this.wickDrips = group({}, n);
  }

  buildDial(R) {
    const { x, z } = DIAL_POS;
    const n = group({ x, z }, R);
    carveDialBase(this.still, x, z);
    // the disc turns a notch each turn: half day (gold, a glowing sun), half night (indigo, a moon and stars)
    this.dialDisc = group({ y: 0.29 }, n);
    const disc = this.shop.toy();
    carveDialDisc(disc);
    this.dress(disc, this.dialDisc);
  }

  buildScreen(R) {
    // a folding paper screen, lit warm from behind: next turn's arrivals show on it as shadow puppets
    const n = group({ z: PUPPET_Z }, R);
    this.screen = n;
    // the screen folds down out of sight between duels and rises when the Wayfarer deals (screenUp 0..1)
    this.screenNow = this.screenUp = this.screenUp ?? 0;
    n.position.y = -2.6 * (1 - this.screenNow);
    n.visible = this.screenNow > 0.02;
    const paperMat = ownGlow(0xe8b878, 0.42);
    this.screenPaper = paperMat;
    for (const x of LANE_X) add(BOX, paperMat, { x, y: 0.85, z: 0.06, sx: 2.18, sy: 1.48, sz: 0.02 }, n);
    // a carved frame: turned posts with finials, rails with little painted lanterns along the top
    const frame = this.shop.toy();
    carveScreenFrame(frame, LANE_X);
    this.dress(frame, n);
    this.puppetRoot = group({ z: 0.13 }, n);
    const backLight = (this.screenLight = this.lights.add({
      x: 0,
      y: 1.0,
      z: PUPPET_Z - 0.8,
      color: 0xffb86a,
      radius: 4,
      intensity: 0.6,
      priority: 1,
    }));
    this._lights.push(backLight);
  }

  buildDeck(R) {
    const { x, z } = DECK_POS;
    const n = group({ x, z, ry: 0.12 }, R);
    this.deckNode = n;
    const box = this.shop.toy();
    carveDeckBox(box, 2.1, 2.7);
    this.dress(box, n);
    // the deck itself: one pile of purple-backed cards that grows and shrinks with the count
    this.deckStack = group({ y: 0.6 }, n);
    this.deckPile = group({}, this.deckStack);
    const pile = this.shop.toy();
    carveDeckPile(pile, CARD_W, CARD_D);
    this.dress(pile, this.deckPile);
    this.deckTop = add(TOR, glowMat(0xe9b85a, 1.1), { y: 0, sx: 0.7, sy: 0.4, sz: 0.7 }, this.deckStack);
  }

  buildDish(R) {
    // the Glow dish: a shallow brass bowl where each Glow you hold sits as a warm pebble of light
    const { x, z } = DISH_POS;
    const n = group({ x, z }, R);
    carveDish(this.still, x, z);
    this.pebbles = [];
    for (let k = 0; k < 9; k++) {
      const a = k * 2.4,
        r = k === 0 ? 0 : 0.22 + (k % 3) * 0.14;
      const p = add(
        SPH,
        ownGlow(0xffc860, 2.0),
        { x: Math.cos(a) * r, y: 0.2, z: Math.sin(a) * r, sx: 0.24, sy: 0.16, sz: 0.24 },
        n,
      );
      p.visible = false;
      this.pebbles.push(p);
    }
    this.dishLight = this.lights.add({ x, y: 0.8, z, color: 0xffc060, radius: 2.6, intensity: 0, priority: 1 });
    this._lights.push(this.dishLight);
  }

  buildHearth(R) {
    // the Hearth: a little clay brazier; its coals show how much warmth the Keeper has left
    const { x, z } = HEARTH_POS;
    const n = group({ x, z }, R);
    this.hearthNode = n;
    carveHearth(this.still, x, z);
    this.coals = [];
    for (let k = 0; k < 10; k++) {
      const a = k * 2.1,
        r = 0.12 + (k % 4) * 0.12;
      const c = add(
        SPH_LO,
        ownGlow(0xff5a26, 1.8),
        { x: Math.cos(a) * r, y: 0.56 + (k % 2) * 0.03, z: Math.sin(a) * r, sx: 0.2, sy: 0.12, sz: 0.18, ry: a },
        n,
      );
      this.coals.push(c);
    }
    this.hearthLight = this.lights.add({
      x,
      y: 1.0,
      z,
      color: 0xff7a3a,
      radius: 3.2,
      intensity: 0.8,
      flicker: 0.2,
      priority: 1,
    });
    this._lights.push(this.hearthLight);
  }

  buildLantern(R) {
    // the Keeper's lantern: tap it to end the turn (and its Glow is part of every dawn)
    const { x, z } = LANTERN_POS;
    const n = group({ x, z }, R);
    this.lanternNode = n;
    const lt = this.shop.toy();
    carveKeeperLantern(lt);
    this.dress(lt, n);
    this.lanternGlass = add(lanternGlass(), mat(0xfff0d0, "crystal", { transparent: true, opacity: 0.3 }), {}, n);
    this.lanternFlame = add(SPH, ownGlow(0xffc060, 2.6), { y: 0.75, sx: 0.32, sy: 0.55, sz: 0.32 }, n);
    this.lanternLight = this.lights.add({
      x,
      y: 1.3,
      z,
      color: 0xffc070,
      radius: 4.2,
      intensity: 1.1,
      flicker: 0.08,
      priority: 2,
    });
    this._lights.push(this.lanternLight);
  }

  /** Shadow puppets on the paper screen: next turn's arrivals, in profile, without their charms. */
  setPuppets(queue, animate = true) {
    const keep = [];
    for (const p of this.puppets) {
      const q = queue[p.lane];
      if (q && q.uid === p.uid) {
        keep.push(p);
        continue;
      }
      const n = p.node;
      if (!animate) this.puppetRoot.remove(n);
      else anim(0.35, (t) => (n.position.y = p.y - t * 1.6)).then(() => this.puppetRoot.remove(n));
    }
    this.puppets = keep;
    const ink = mat(0x1a1218, "cloth", { rimStrength: 0, inkStrength: 0 });
    queue.forEach((card, lane) => {
      if (!card || this.puppets.some((p) => p.lane === lane)) return;
      const def = CARDS[card.id];
      const g = figureModel(def.model);
      const n = group({ x: LANE_X[lane], y: 0.2 }, this.puppetRoot);
      const h = g.height || 1;
      const s = Math.min(1.15, 0.95 / Math.max(0.5, h));
      const f = group({ sx: s, sy: s, sz: 0.04 }, n);
      // the shadow is the figure's silhouette without its stand
      for (const part of [g.paint, g.bare, g.brass, g.glow]) if (part) add(part, ink, {}, f);
      // the stick the Wayfarer holds the puppet up by
      add(CYL8, ink, { y: -0.2, sx: 0.04, sy: 0.6, sz: 0.04 }, n);
      const rec = { node: n, lane, y: 0.2, uid: card.uid, id: card.id };
      this.puppets.push(rec);
      if (animate) {
        n.position.y = -1.2;
        anim(
          0.45,
          (t) => (n.position.y = -1.2 + 1.4 * t),
          (t) => 1 - (1 - t) ** 3,
        );
      }
    });
  }
  /** Frost over one of the Keeper's lanes (Ice Crystal), or the Stag's mark on a lane. */
  laneSign(kind, lane, on) {
    this.signs = this.signs || {};
    const key = kind + lane;
    if (this.signs[key]) {
      this.root.remove(this.signs[key]);
      delete this.signs[key];
    }
    if (!on) return;
    const m =
      kind === "frost"
        ? add(
            BEV,
            mat(0xcfe8ff, "ice", { transparent: true, opacity: 0.45 }),
            { x: LANE_X[lane], y: 0.13, z: YOU_Z, sx: CARD_W + 0.4, sy: 0.08, sz: CARD_D + 0.4 },
            this.root,
          )
        : add(TOR, ownGlow(0xff6a6a, 1.8), { x: LANE_X[lane], y: 0.16, z: YOU_Z, sx: 2.2, sy: 1, sz: 2.8 }, this.root);
    this.signs[key] = m;
  }

  // ---------- state sync ----------
  sync(state, instant = false) {
    state.you.lamps.forEach((lit, i) => this.setLamp(i, lit, instant));
    const foe = state.foe;
    this.wickTarget = Math.max(0, foe.wick / Math.max(1, foe.wickMax || 1));
    this.dialTarget = state.dial;
    if (instant) {
      this.wickNow = this.wickTarget;
      this.dialNow = this.dialTarget;
    }
    this.setGlow(state.you.glow);
    this.setDeck(state.you.deck.length);
    this.setHearth(state.you.hearth);
  }
  setLamp(i, lit, instant = false) {
    const L = this.lamps[i];
    if (!L) return;
    if (L.lit !== lit && !instant && !lit) this.smoke(i);
    L.lit = lit;
    L.flame.visible = lit;
    L.core.visible = lit;
    L.pool.visible = lit;
    // lit: warm amber glass glowing from inside; dark: cold smoky glass and tarnished brass
    L.glassMat.color.setHex(lit ? 0xffe2a0 : 0x6e7480);
    L.glassMat.emissive.setHex(lit ? 0xff9a3a : 0x000000);
    L.glassMat.emissiveIntensity = lit ? 0.55 : 0;
    L.glassMat.opacity = lit ? 0.5 : 0.7;
    L.brass.color.setHex(lit ? 0xffffff : 0x7a7470);
    for (const w of L.wisp) w.visible = !lit;
    L.light.target = lit ? 1.3 : 0;
    if (instant) L.light.now = L.light.target;
    if (lit && !instant) L.pulse = 1;
  }
  setGlow(n) {
    this.glow = n;
    this.pebbles.forEach((p, k) => (p.visible = k < n));
    this.dishLight.target = Math.min(1.2, n * 0.25);
  }
  setDeck(n) {
    const h = Math.max(0, n) * 0.035;
    this.deckPile.visible = n > 0;
    this.deckPile.scale.y = Math.max(0.001, n / 24);
    this.deckTop.position.y = h + 0.02;
  }
  setHearth(n) {
    this.coals.forEach((c, k) => (c.visible = k < n));
    this.hearthLight.target = 0.25 + Math.min(10, n) * 0.08;
  }
  smoke(i) {
    const puffs = [];
    for (let k = 0; k < 8; k++) {
      const m = emissiveMaterial({
        color: 0xcfc4d4,
        emissiveIntensity: 0.6,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      puffs.push(add(SPH_LO, m, { x: LANE_X[i], y: 1.2, z: LAMP_Z, s: 0.1 }, this.root));
    }
    this.smokes.push({ puffs, t: 0, x: LANE_X[i] });
  }
  /** A drop of wax runs down and stays on the table: the candle remembers every burn. */
  drip() {
    const a = Math.random() * Math.PI * 2;
    const r = 0.5 + Math.random() * 0.35;
    add(
      SPH,
      mat(0xf4e6c8, "organic"),
      { x: Math.cos(a) * r, y: 0.17, z: Math.sin(a) * r, sx: 0.28, sy: 0.06, sz: 0.22, ry: a },
      this.wickDrips,
    );
  }

  update(t, dt) {
    this.t = t;
    // a Hushed duel darkens the puppet screen to a cold violet dusk
    this.hush = (this.hush || 0) + ((this.hushTarget || 0) - (this.hush || 0)) * (1 - Math.exp(-dt * 0.8));
    if (this.screenPaper) {
      this.screenPaper.emissiveIntensity = 0.42 * (1 - this.hush * 0.6);
      const c = this.screenPaper.color,
        h = this.hush;
      c.r = (0xe8 + (0x8a - 0xe8) * h) / 255;
      c.g = (0xb8 + (0x74 - 0xb8) * h) / 255;
      c.b = (0x78 + (0xb0 - 0x78) * h) / 255;
    }
    // the puppet screen unfolds from behind the table's far edge, with a little overshoot
    if (this.screen) {
      this.screenNow = lerp(this.screenNow, this.screenUp, 1 - Math.exp(-dt * 4.5));
      const k = this.screenNow;
      this.screen.position.y = -2.6 * (1 - k) + Math.sin(k * Math.PI) * 0.12 * (this.screenUp > 0.5 ? 1 : 0);
      this.screen.rotation.x = (1 - k) * 0.5;
      this.screen.visible = k > 0.02;
      this.screenLight.target = k > 0.5 ? 0.6 : 0;
    }
    // lamps: flame flicker and the relight pulse
    for (const L of this.lamps) {
      if (L.lit) {
        const f = 1 + Math.sin(t * 9 + L.lane * 2) * 0.06 + Math.sin(t * 17 + L.lane) * 0.04;
        L.pulse = Math.max(0, L.pulse - dt * 1.5);
        const s = 1 + L.pulse * 0.6;
        L.flame.scale.set(0.2 * s, 0.36 * f * s, 0.2 * s);
        L.flame.position.x = Math.sin(t * 3 + L.lane) * 0.015;
        L.poolMat.opacity = 0.28 + (f - 1) * 0.6;
      } else
        L.wisp.forEach((w, k) => {
          const life = (t * 0.35 + k / 3 + L.lane * 0.17) % 1;
          w.position.set(Math.sin(t * 1.3 + k * 2) * 0.12 * life, 1.55 + life * 1.5, -life * 0.2);
          const s = 0.1 + life * 0.28;
          w.scale.set(s, s, s);
          w.material.opacity = 0.3 * Math.sin(life * Math.PI);
        });
    }
    // smoke curls rise, drift and thin out
    for (const sm of [...this.smokes]) {
      sm.t += dt;
      sm.puffs.forEach((p, k) => {
        const tt = sm.t - k * 0.12;
        if (tt < 0) return;
        const life = tt / 2.6;
        p.position.y = 1.2 + tt * 1.1;
        p.position.x = sm.x + Math.sin(tt * 2 + k) * 0.25 * life;
        p.position.z = LAMP_Z - tt * 0.5;
        p.scale.setScalar
          ? p.scale.setScalar(0.12 + life * 0.5)
          : p.scale.set(0.12 + life * 0.5, 0.12 + life * 0.5, 0.12 + life * 0.5);
        p.material.opacity = Math.max(0, 0.3 * (1 - life));
      });
      if (sm.t > 3.6) {
        sm.puffs.forEach((p) => this.root.remove(p));
        this.smokes.splice(this.smokes.indexOf(sm), 1);
      }
    }
    // the wick candle melts down smoothly
    this.wickNow = lerp(this.wickNow, this.wickTarget, 1 - Math.exp(-dt * 3));
    const h = 0.25 + this.wickNow * 2.3;
    this.wickWax.scale.y = h;
    this.wickWax.position.y = h / 2;
    this.wickTop.position.y = h;
    const wf = 1 + Math.sin(t * 8.3) * 0.07 + Math.sin(t * 13.7) * 0.05;
    this.wickFlame.scale.set(0.3, 0.58 * wf * (this.wickTarget > 0 ? 1 : 0.01), 0.3);
    this.wickLight.y = 0.14 + h + 0.6;
    this.wickLight.target = this.wickTarget > 0 ? 1.3 : 0;
    // the dial turns a notch each turn (dial 0..5: 3 day + 3 night); the sun faces the Keeper at dawn
    this.dialNow = lerp(this.dialNow, this.dialTarget, 1 - Math.exp(-dt * 3));
    this.dialDisc.rotation.y = -(this.dialNow / 6) * Math.PI * 2 - Math.PI / 6;
    // the Glow pebbles bob gently, the coals breathe
    this.pebbles.forEach((p, k) => {
      if (p.visible) p.position.y = 0.2 + Math.sin(t * 2 + k) * 0.03;
    });
    this.coals.forEach((c, k) => {
      if (c.visible) c.material.emissiveIntensity = 1.4 + Math.sin(t * 2.3 + k * 1.7) * 0.5;
    });
    // the Keeper's lantern: brighter when the turn can end, and it flares up for an ending (lanternBoost)
    const boost = (this.boostNow = lerp(this.boostNow || 0, this.lanternBoost || 0, 1 - Math.exp(-dt * 1.5)));
    const lf = (1 + Math.sin(t * 7) * 0.05) * (1 + boost * 0.9);
    this.lanternFlame.scale.set(0.32 * lf, 0.55 * lf * (this.lanternLean ? 0.85 : 1), 0.32 * lf);
    this.lanternFlame.rotation.z = this.lanternLean ? -0.35 * this.lanternLean : 0;
    if (this.lanternLean) this.lanternLean = Math.max(0, this.lanternLean - dt * 1.6);
    this.lanternFlame.material.emissiveIntensity = (this.lanternReady ? 3.2 + Math.sin(t * 4) * 0.5 : 2.4) + boost;
    this.lanternLight.target = (this.lanternReady ? 1.5 : 1.0) + boost * 1.6;
  }
}
