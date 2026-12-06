// The whole 3D room in one place: engine, scene, seated camera, lights, tent, board, opponent, the
// Keeper's hands, and the layer that holds every card. It also answers "what is under the pointer?".
import { WebGL2Engine } from "../engine/webgl2.js";
import { Scene, Node, Texture2D } from "../engine/scene.js";
import { Camera, Vec3, Mat4 } from "../engine/math.js";
import { LightRig, lerp, clamp } from "./kit.js";
import { Room } from "./room.js";
import { BoardView } from "./board-view.js";
import { OpponentView } from "./opponent-view.js";
import { HandsView } from "./hands-view.js";
import { TableFx } from "./table-fx.js";
import { stepTweens, wait } from "./tween.js";

const _o = new Vec3(),
  _d = new Vec3(),
  _lo = new Vec3(),
  _ld = new Vec3(),
  _inv = new Mat4();

export class TableScene {
  constructor(canvas, { assets = "" } = {}) {
    this.canvas = canvas;
    // the engine tells phones from desktops itself (1024² shadows on phones, 2048² on desktop)
    this.engine = new WebGL2Engine(canvas, { post: true });
    this.scene = new Scene();
    this.lights = new LightRig();
    this.camera = new Camera(48, 1, 0.3, 120);
    this.room = new Room(this.lights);
    this.board = new BoardView(this.lights);
    this.opponent = new OpponentView(this.lights);
    this.hands = new HandsView(this.lights);
    this.cardLayer = new Node();
    this.fxLayer = new Node();
    this.scene.add(this.room.root, this.board.root, this.opponent.root, this.hands.root, this.cardLayer, this.fxLayer);
    // petals, snow, sparks and motes; phones get fewer of each
    this.fx = new TableFx(this.fxLayer, this.lights, { quality: this.engine.isMobile ? 0.6 : 1 });
    this.cards = new Set();
    this.night = 0;
    this.nightTarget = 0;
    this.time = 0;
    this.look = { x: 0, y: 0 }; // pointer parallax: the Keeper's head moves a little
    this.lookNow = { x: 0, y: 0 };
    this.lean = 0; // 0 seated, 1 leaning in over the board
    this.leanTarget = 0;
    this.view = "table"; // table | map (looking down at the storybook map)
    this.viewBlend = 0;
    this.shake = 0;
    this.showHands = true;
    this.updaters = new Set();
    this.loadTextures(assets);
    this.resize();
    // something is always on the table, even before the first page asks for a land
    this.setLand("blossomMeadow");
  }

  loadTextures(base) {
    // the painterly brushwork every cel surface samples (tools/build-art.py)
    const tex = new Texture2D({ wrap: "repeat", filter: "linear" });
    const img = new Image();
    img.onload = () => tex.setImage(img);
    img.src = `${base}textures/surface-atlas.webp`;
    this.engine.textures.surface = tex;
  }

  /** Dress the tent for a land (only when the land changes) and lay a fresh board on the table. */
  setLand(land) {
    if (this.room.land !== land) {
      this.room.build(land, this.scene);
      this.fx?.setLand(land);
    }
    this.land = land;
    this.board.build(land);
  }

  /** A Hushed duel dims the tent, darkens the puppet screen and lets a violet haze in at the flap. */
  setHushed(h) {
    this.room.hushTarget = h ? 1 : 0;
    this.board.hushTarget = h ? 1 : 0;
  }

  /**
   * The ending, played on the table before the storybook closes: the lamps light one by one (two stay dark
   * for the Long Hush), the Keeper's lantern flares, the Wayfarer rises and lifts its own lantern at the flap,
   * and the tent turns to morning, to lantern-light, or to a violet hush.
   */
  async endingMoment(id, audio) {
    const B = this.board;
    this.view = "table";
    B.root.visible = true;
    const lit = id === "hush" ? [true, true, false, false] : [true, true, true, true];
    for (let i = 0; i < 4; i++) {
      B.setLamp(i, lit[i]);
      audio?.play(lit[i] ? "light" : "snuff", { pitch: i * 2 });
      await wait(0.4);
    }
    this.nightTarget = id === "dawn" ? 0 : 1;
    this.setHushed(id === "hush");
    B.lanternBoost = id === "hush" ? 0.3 : 1;
    if (id === "dawn") audio?.play("dawn");
    this.opponent.placeWayfarer("flap");
    await wait(3.4);
  }
  /** Back to an ordinary evening at the table after an ending. */
  endingDone() {
    this.nightTarget = 0;
    this.setHushed(false);
    this.board.lanternBoost = 0;
    this.opponent.placeWayfarer("seat", true);
  }

  resize() {
    this._rect = null;
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.width = w;
    this.height = h;
    this.portrait = h > w * 1.1;
    this.engine.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.portrait ? 2 : 1.75));
    this.engine.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = this.portrait ? 64 : 58;
    this.room.setHoist(this.portrait ? 9.5 : 0);
    this.hands.setLayout(this.portrait);
    this.camera.updateProjectionMatrix();
  }

  /** Where the seated Keeper's eyes are for the current layout. */
  seat() {
    const a = this.camera.aspect;
    if (this.portrait) {
      // tall phone: higher and further back so the four lanes fit the width
      const k = clamp((0.62 - a) / 0.2, 0, 1);
      return { px: 0, py: 15.2 + k * 2.4, pz: 11.6 + k * 1.6, tx: 0, ty: 0.2, tz: -0.4 };
    }
    // landscape: look a little further down than straight across, so the near edge of the table (the hand, the
    // Keeper's hands, the lamps) is in view while the Wayfarer's hood still clears the top
    const k = clamp((1.6 - a) / 0.6, 0, 1);
    return { px: 0, py: 7.6 + k * 2.0, pz: 10.6 + k * 1.8, tx: 0, ty: 0.9, tz: -2.0 };
  }

  updateCamera(dt) {
    const s = this.seat();
    const kk = 1 - Math.exp(-dt * 3);
    this.lookNow.x = lerp(this.lookNow.x, this.look.x, kk);
    this.lookNow.y = lerp(this.lookNow.y, this.look.y, kk);
    this.lean = lerp(this.lean, this.leanTarget, kk);
    this.viewBlend = lerp(this.viewBlend, this.view === "map" ? 1 : 0, 1 - Math.exp(-dt * 2.4));
    const t = this.time;
    // seated sway: slow breathing and the odd shift of weight
    const swayX = Math.sin(t * 0.23) * 0.12 + Math.sin(t * 0.61) * 0.05;
    const swayY = Math.sin(t * 0.35) * 0.08;
    let px = s.px + swayX + this.lookNow.x * 1.4,
      py = s.py + swayY - this.lean * 2.6 - this.lookNow.y * 0.6,
      pz = s.pz - this.lean * 3.2;
    let tx = s.tx + this.lookNow.x * 2.2,
      ty = s.ty + this.lookNow.y * 1.2,
      tz = s.tz - this.lean * 0.6;
    // map view: bend over the table and look straight down at the open storybook
    const m = this.viewBlend;
    if (m > 0.001) {
      const mp = this.portrait
        ? { px: 0, py: 15.5, pz: 6.6, tx: 0, ty: 0, tz: -0.6 }
        : { px: 0, py: 12.5, pz: 6.8, tx: 0, ty: 0, tz: -1.0 };
      px = lerp(px, mp.px, m);
      py = lerp(py, mp.py, m);
      pz = lerp(pz, mp.pz, m);
      tx = lerp(tx, mp.tx, m);
      ty = lerp(ty, mp.ty, m);
      tz = lerp(tz, mp.tz, m);
    }
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.5);
      const a = this.shake * this.shake * 0.25;
      px += Math.sin(t * 61) * a;
      py += Math.sin(t * 47) * a;
    }
    this.camera.position.set(px, py, pz);
    this.camera.lookAt(tx, ty, tz);
    this.camera.updateMatrixWorld();
  }

  /**
   * The canvas's box on the page, read once per frame: the HUD writes tag positions every frame, and reading the
   * box after those writes would force the browser to lay the page out again for every tag.
   */
  rect() {
    return (this._rect ||= this.canvas.getBoundingClientRect());
  }

  frame(dt) {
    this._rect = null;
    this.rect();
    this.time += dt;
    const t = this.time;
    stepTweens(dt);
    this.night = lerp(this.night, this.nightTarget, 1 - Math.exp(-dt * 1.2));
    this.room.update(t, dt, this.scene, this.night, this.viewBlend);
    this.board.update(t, dt);
    this.opponent.update(t, dt);
    const warm = this.board.lamps.filter((l) => l.lit).length / 4;
    this.hands.update(t, dt, warm, this.showHands && this.viewBlend < 0.5);
    for (const c of this.cards) c.update(t, dt);
    for (const fn of this.updaters) fn(t, dt);
    this.updateCamera(dt);
    if (this.view === "table" && this.viewBlend < 0.5)
      this.fx.ambient(dt, {
        lamps: this.board.lamps.map((l) => ({ lit: l.lit, x: l.node.position.x, z: l.node.position.z })),
        night: this.night,
        hush: this.room.hush,
      });
    this.fx.update(dt, this.camera);
    this.lights.update(this.scene, t, dt, (1 - this.night * 0.35) * (1 - this.room.hush * 0.3));
    this.scene.time = t;
    this.engine.render(this.scene, this.camera);
  }

  /**
   * Where the n cards of the Keeper's hand are held: a fan just above the table's near edge, each card
   * tilted to face the eyes. Returns {x, y, z, rx, ry, rz, s} per card.
   */
  handLayout(n, raised = -1) {
    const s = this.seat();
    const pitch = Math.atan2(s.py - s.ty, s.pz - s.tz);
    const out = [];
    // landscape: the fan sits low along the near edge, below the lamp row, showing the top of each card (name,
    // cost, art); the card under the pointer rises into full view
    const span = this.portrait ? 5.6 : 7.0;
    const step = n > 1 ? Math.min(this.portrait ? 1.3 : 1.25, span / (n - 1)) : 0;
    for (let i = 0; i < n; i++) {
      const t = i - (n - 1) / 2;
      const up = i === raised ? 1 : 0;
      out.push({
        x: t * step,
        y: (this.portrait ? 2.85 : 2.9) - Math.abs(t) * 0.06 + up * (this.portrait ? 1.25 : 1.55) + i * 0.012,
        z: (this.portrait ? 8.9 : 7.45) + Math.abs(t) * 0.05 - up * (this.portrait ? 0.2 : 0.55),
        rx: Math.PI / 2 - pitch - 0.25,
        ry: 0,
        rz: -t * 0.04,
        s: (this.portrait ? 1.0 : 0.62) * (up ? (this.portrait ? 1.12 : 1.2) : 1),
      });
    }
    return out;
  }

  addCard(cv) {
    this.cards.add(cv);
    this.cardLayer.add(cv.root);
    return cv;
  }
  removeCard(cv) {
    this.cards.delete(cv);
    cv.dispose();
  }

  // ---------- picking ----------
  ray(clientX, clientY) {
    const r = this.rect();
    const nx = ((clientX - r.left) / r.width) * 2 - 1;
    const ny = -(((clientY - r.top) / r.height) * 2 - 1);
    this.camera.unprojectRay(nx, ny, _o, _d);
    return { o: _o.clone(), d: _d.clone() };
  }
  /** Distance along the ray to a node's local box [-hx..hx, -hy..hy, -hz..hz], or Infinity. */
  hitBox(ray, node, hx, hy, hz) {
    node.updateWorldMatrix(false);
    let n = node;
    const chain = [];
    while (n) {
      chain.unshift(n);
      n = n.parent;
    }
    for (const c of chain) c.updateWorldMatrix(false);
    _inv.copy(node.worldMatrix).invert();
    _lo.copy(ray.o).applyMatrix4(_inv);
    _ld.copy(ray.o).add(ray.d).applyMatrix4(_inv).sub(_lo);
    let tmin = -Infinity,
      tmax = Infinity;
    for (const [o, d, h] of [
      [_lo.x, _ld.x, hx],
      [_lo.y, _ld.y, hy],
      [_lo.z, _ld.z, hz],
    ]) {
      if (Math.abs(d) < 1e-8) {
        if (o < -h || o > h) return Infinity;
        continue;
      }
      let t1 = (-h - o) / d,
        t2 = (h - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
    return tmax < 0 ? Infinity : Math.max(0, tmin);
  }
  /** Where the ray meets the table top (y = h). */
  onTable(ray, h = 0.1) {
    if (Math.abs(ray.d.y) < 1e-6) return null;
    const t = (h - ray.o.y) / ray.d.y;
    if (t < 0) return null;
    return { x: ray.o.x + ray.d.x * t, z: ray.o.z + ray.d.z * t };
  }
  /** Screen position (CSS px) of a world point. */
  toScreen(x, y, z) {
    const out = {};
    this.camera.projectNDC(x, y, z, out);
    const r = this.rect();
    return { x: r.left + ((out.x + 1) / 2) * r.width, y: r.top + ((1 - out.y) / 2) * r.height, behind: out.w < 0 };
  }
}
