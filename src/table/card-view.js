// One paper card on the table: a thin card stock slab, the painted face (canvas texture), the painted
// back, an optional glow rim for highlights, and the little 3D figure that stands on the art window.
import { Node, MeshNode, Texture2D } from "../engine/scene.js";
import { worldMaterial, emissiveMaterial } from "../art/materials.js";
import { BEV_THIN, FLAT, add, group, mat } from "./kit.js";
import { paintCardFace, paintCardBack, FACE_W, FACE_H } from "./card-face.js";
import { figureNode, ON_ROD } from "./figures.js";
import { CARDS } from "../content/cards.js";

export const CARD_W = 1.62,
  CARD_D = 2.25,
  CARD_T = 0.045;

let backTex = null;
function sharedBack() {
  if (backTex) return backTex;
  const c = document.createElement("canvas");
  c.width = FACE_W >> 1;
  c.height = FACE_H >> 1;
  const full = document.createElement("canvas");
  full.width = FACE_W;
  full.height = FACE_H;
  paintCardBack(full);
  c.getContext("2d").drawImage(full, 0, 0, c.width, c.height);
  backTex = new Texture2D({ image: c, wrap: "clamp" });
  return backTex;
}
export class CardView {
  constructor(inst, { side = "you", night = false, figure = true, faceRes = 1 } = {}) {
    this.inst = inst;
    this.def = CARDS[inst.id];
    this.side = side;
    this.night = night;
    this.root = new Node();
    this.root.userData.card = this;
    // the tilt node lets the card lift its corner / flip without fighting the root's position tweens
    this.tilt = group({}, this.root);
    this.body = add(BEV_THIN, mat(0xe9d9b6, "cloth"), { sx: CARD_W, sy: CARD_T, sz: CARD_D }, this.tilt);
    this.canvas = document.createElement("canvas");
    this.canvas.width = Math.round(FACE_W * faceRes);
    this.canvas.height = Math.round(FACE_H * faceRes);
    this._full = faceRes === 1 ? this.canvas : document.createElement("canvas");
    if (faceRes !== 1) {
      this._full.width = FACE_W;
      this._full.height = FACE_H;
    }
    this.tex = new Texture2D({ image: this.canvas, wrap: "clamp" });
    this.faceMat = worldMaterial({
      color: 0xffffff,
      surface: "paper",
      map: this.tex,
      rimStrength: 0.05,
      inkStrength: 0,
    });
    this.face = add(FLAT, this.faceMat, { y: CARD_T / 2 + 0.004, sx: CARD_W - 0.04, sz: CARD_D - 0.04 }, this.tilt);
    this.back = add(
      FLAT,
      worldMaterial({ color: 0xffffff, surface: "cloth", map: sharedBack() }),
      { y: -CARD_T / 2 - 0.004, rz: Math.PI, sx: CARD_W - 0.04, sz: CARD_D - 0.04 },
      this.tilt,
    );
    // highlight rim: a soft glowing sheet just under the card, a bit larger
    this.rimMat = emissiveMaterial({
      color: 0xffd27a,
      emissiveIntensity: 1.6,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rim = add(FLAT, this.rimMat, { y: -0.03, sx: CARD_W + 0.22, sz: CARD_D + 0.22 }, this.tilt);
    this.rim.visible = false;
    this.figNode = null;
    this.onRod = ON_ROD.has(this.def.model);
    this.seed = (inst.uid || 1) * 1.7;
    this.idle = 1;
    if (figure) this.addFigure();
    this.repaint();
  }

  addFigure() {
    const f = figureNode(this.def.model);
    this.figNode = group({ z: 0.02, y: CARD_T / 2 }, this.tilt);
    this.figSpin = group({}, this.figNode);
    this.figBob = group({}, this.figSpin);
    // the stand stays put; everything above it rocks, sways on its rod, or turns its head
    this.figSway = group({}, this.figBob);
    const s = 1.08 / Math.max(0.6, Math.min(1.5, f.height || 1)) ** 0.35;
    this.figScale = s;
    this.figBob.scale.set(s, s, s);
    this.figBob.add(f.base);
    this.figSway.add(f.body);
    this.faceDir();
  }

  /** Knock the figure so it rocks on its stand: power ~ the blow, dir +1 rocks it back, -1 forwards. */
  knock(power = 1, dir = 1) {
    this.kT = 0;
    this.kA = Math.min(0.42, 0.12 + power * 0.07) * dir;
  }

  /** Point the figure: foes look at the Keeper, the Keeper's folk turn three-quarters towards the seat. */
  faceDir(angle) {
    if (!this.figSpin) return;
    const base = angle ?? (this.side === "foe" ? -Math.PI / 2 : -Math.PI / 2 + 0.55);
    this.figSpin.rotation.y = base;
    this.baseYaw = base;
  }

  repaint(opts = {}) {
    if (opts.night != null) this.night = opts.night;
    if (opts.strike !== undefined) this.liveStrike = opts.strike;
    if (opts.heart !== undefined) this.liveHeart = opts.heart;
    paintCardFace(this._full, this.inst, {
      night: this.night,
      strike: this.liveStrike ?? undefined,
      heart: this.liveHeart ?? undefined,
    });
    if (this._full !== this.canvas) {
      const g = this.canvas.getContext("2d");
      g.clearRect(0, 0, this.canvas.width, this.canvas.height);
      g.drawImage(this._full, 0, 0, this.canvas.width, this.canvas.height);
    }
    this.tex.setImage(this.canvas);
  }

  setHighlight(kind) {
    this.highlight = kind;
    const colors = { play: 0xffd27a, select: 0xfff2b0, target: 0x9ae0ff, danger: 0xff7a6a, dim: 0x000000 };
    if (!kind || kind === "dim") {
      this.rim.visible = false;
      return;
    }
    this.rimMat.color.setHex(colors[kind] || 0xffd27a);
    this.rim.visible = true;
  }

  /** Glide towards the resting spot (hand slot, lane) unless an animation or a drag owns the card. */
  settle(dt) {
    const T = this.target;
    if (!T || this.anim || this.dragging) return;
    const k = 1 - Math.exp(-dt * 12);
    const p = this.root.position,
      r = this.root.rotation,
      s = this.root.scale;
    p.set(p.x + (T.x - p.x) * k, p.y + (T.y - p.y) * k, p.z + (T.z - p.z) * k);
    r.set(r.x + ((T.rx || 0) - r.x) * k, r.y + ((T.ry || 0) - r.y) * k, r.z + ((T.rz || 0) - r.z) * k);
    const ts = T.s ?? 1;
    s.set(s.x + (ts - s.x) * k, s.y + (ts - s.y) * k, s.z + (ts - s.z) * k);
  }
  snap() {
    const T = this.target;
    if (!T) return;
    this.root.position.set(T.x, T.y, T.z);
    this.root.rotation.set(T.rx || 0, T.ry || 0, T.rz || 0);
    const s = T.s ?? 1;
    this.root.scale.set(s, s, s);
  }

  update(t, dt) {
    this.settle(dt);
    if (this.rim.visible) this.rimMat.opacity = 0.35 + 0.25 * Math.sin(t * 4 + this.seed);
    if (!this.figBob) return;
    const k = this.idle;
    const sw = this.figSway;
    if (this.onRod) {
      // a carved flier on its springy brass rod: a lazy sway and the odd flutter
      sw.rotation.z = Math.sin(t * 2.1 + this.seed) * 0.055 * k;
      sw.rotation.x = Math.sin(t * 1.6 + this.seed * 1.7) * 0.04 * k;
      this.figBob.position.y = 0;
    } else {
      // a wooden toy at rest: a slow rock on its stand, now and then a nudge-hop, and the odd turn to look about
      sw.rotation.z = Math.sin(t * 1.1 + this.seed) * 0.03 * k;
      sw.rotation.x = Math.sin(t * 0.8 + this.seed * 1.3) * 0.015 * k;
      const hop = Math.sin(t * 0.53 + this.seed * 2);
      const h = hop > 0.95 ? Math.sin(((hop - 0.95) / 0.05) * Math.PI) : 0;
      this.figBob.position.y = h * 0.09 * k;
      this.figBob.rotation.x = h * 0.08 * k;
    }
    if (this.kA) {
      // a knock: the rigid toy rocks on the rim of its stand and settles, wood never squashes
      this.kT += dt;
      const d = Math.exp(-this.kT * 4.5);
      sw.rotation.z += Math.sin(this.kT * 17) * d * this.kA;
      sw.rotation.x += Math.sin(this.kT * 13 + 1) * d * this.kA * 0.3;
      if (d < 0.02) this.kA = 0;
    }
    const glance = Math.sin(t * 0.37 + this.seed * 3);
    this.figSpin.rotation.y = this.baseYaw + (glance > 0.8 ? (glance - 0.8) * 2.2 : 0) * k;
  }

  dispose() {
    this.tex.dispose();
    if (this.root.parent) this.root.parent.remove(this.root);
  }
}

export { MeshNode };
