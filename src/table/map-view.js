// The storybook map: Old Moth's book lies open on the table and the land's road is inked across both
// pages. Stops are little painted signs; the Keeper's piece (a tiny brass lantern) walks between them.
import { Node, Texture2D } from "../engine/scene.js";
import { BEV, CYL, SPH, CONE, LANTERN, TOR, FLAT, add, group, mat, ownMat, ownGlow, lerp, ease } from "./kit.js";
import { anim } from "./tween.js";
import { LAND_NAMES, STOP_INFO } from "../journey/run.js";

const W = 1600,
  H = 1100;
const BOOK = { x: 0, z: -0.4, w: 12.4, d: 8.6, y: 0.42 };

function seeded(seed) {
  let s = seed % 2147483647 || 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
// the page's full height is used so each step's labels clear the stops of the step above
const toPx = (n) => ({ x: 110 + n.x * (W - 220), y: 50 + n.y * (H - 100) });

const ICON = {
  duel(g) {
    g.rotate(-0.2);
    g.fillStyle = "#f6ead0";
    g.fillRect(-16, -22, 26, 36);
    g.strokeRect(-16, -22, 26, 36);
    g.rotate(0.4);
    g.fillRect(-8, -20, 26, 36);
    g.strokeRect(-8, -20, 26, 36);
  },
  elite(g) {
    g.fillStyle = "#3a2a4a";
    g.fillRect(-14, -20, 28, 38);
    g.strokeRect(-14, -20, 28, 38);
    g.fillStyle = "#b8a0ff";
    g.beginPath();
    g.arc(0, -2, 7, 0, Math.PI * 2);
    g.fill();
  },
  visitor(g) {
    g.fillStyle = "#e8b850";
    g.beginPath();
    g.arc(0, 0, 15, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#7a5020";
    g.font = "bold 20px serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("✦", 0, 1);
  },
  hearth(g) {
    g.fillStyle = "#ff9a3a";
    g.beginPath();
    g.moveTo(0, -22);
    g.quadraticCurveTo(16, -4, 10, 12);
    g.quadraticCurveTo(0, 18, -10, 12);
    g.quadraticCurveTo(-16, -4, 0, -22);
    g.fill();
    g.stroke();
    g.fillStyle = "#ffe08a";
    g.beginPath();
    g.ellipse(0, 6, 5, 9, 0, 0, Math.PI * 2);
    g.fill();
  },
  sewing(g) {
    g.beginPath();
    g.moveTo(-16, 16);
    g.lineTo(16, -16);
    g.stroke();
    g.beginPath();
    g.ellipse(13, -13, 3, 5, -0.8, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = "#d8506a";
    g.beginPath();
    g.moveTo(14, -12);
    g.bezierCurveTo(30, 0, -20, 4, -6, 20);
    g.stroke();
  },
  pond(g) {
    g.fillStyle = "#8ac8e0";
    g.beginPath();
    g.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.beginPath();
    g.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    g.stroke();
  },
  tale(g) {
    g.fillStyle = "#f6ead0";
    g.beginPath();
    g.moveTo(0, -12);
    g.quadraticCurveTo(-12, -18, -22, -12);
    g.lineTo(-22, 14);
    g.quadraticCurveTo(-12, 8, 0, 14);
    g.quadraticCurveTo(12, 8, 22, 14);
    g.lineTo(22, -12);
    g.quadraticCurveTo(12, -18, 0, -12);
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, -12);
    g.lineTo(0, 14);
    g.stroke();
  },
  guardian(g, land) {
    if (land === "snowRidge") {
      g.fillStyle = "#9ad8ff";
      g.beginPath();
      g.moveTo(0, -30);
      g.lineTo(14, -4);
      g.lineTo(8, 22);
      g.lineTo(-8, 22);
      g.lineTo(-14, -4);
      g.closePath();
      g.fill();
      g.stroke();
    } else {
      g.fillStyle = "#c8945a";
      g.beginPath();
      g.ellipse(0, 6, 12, 15, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.lineWidth = 4;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(s * 6, -6);
        g.quadraticCurveTo(s * 14, -22, s * 26, -26);
        g.moveTo(s * 13, -16);
        g.lineTo(s * 22, -12);
        g.stroke();
      }
      g.fillStyle = "#ff9ec4";
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(s * 24, -26, 5, 0, Math.PI * 2);
        g.fill();
      }
    }
  },
};

export class MapView {
  constructor(ts) {
    this.ts = ts;
    this.root = new Node();
    this.root.visible = false;
    ts.scene.add(this.root);
    this.canvas = document.createElement("canvas");
    this.canvas.width = W;
    this.canvas.height = H;
    this.tex = new Texture2D({ image: this.canvas, wrap: "clamp" });
    const R = this.root;
    // the open book: two leather boards, a stack of page edges, the painted spread
    add(
      BEV,
      mat(0x6a2f2a, "cloth"),
      { x: BOOK.x, y: 0.08, z: BOOK.z, sx: BOOK.w + 0.6, sy: 0.16, sz: BOOK.d + 0.5 },
      R,
    );
    add(BEV, mat(0xe9dcc0, "cloth"), { x: BOOK.x, y: 0.26, z: BOOK.z, sx: BOOK.w, sy: 0.3, sz: BOOK.d }, R);
    add(
      FLAT,
      ownMat(0xe6dccb, "paper", { map: this.tex, inkStrength: 0 }),
      { x: BOOK.x, y: BOOK.y, z: BOOK.z, sx: BOOK.w - 0.1, sz: BOOK.d - 0.1 },
      R,
    );
    add(
      CYL,
      mat(0x5a2420, "cloth"),
      { x: BOOK.x, y: 0.2, z: BOOK.z, rx: Math.PI / 2, sx: 0.5, sy: BOOK.d + 0.4, sz: 0.3 },
      R,
    );
    // a ribbon bookmark trailing off the bottom
    add(
      BEV,
      mat(0xc8a04a, "cloth"),
      { x: 1.2, y: BOOK.y + 0.01, z: BOOK.z + BOOK.d / 2 + 0.6, sx: 0.3, sy: 0.02, sz: 1.6, ry: 0.15 },
      R,
    );
    // the Keeper's piece: a brass lantern pawn with a warm flame
    this.pawn = group({}, R);
    add(CYL, mat(0xc8913f, "metal"), { y: 0.08, sx: 0.55, sy: 0.16, sz: 0.55 }, this.pawn);
    add(
      LANTERN,
      mat(0xfff0d0, "crystal", { transparent: true, opacity: 0.35 }),
      { y: 0.16, sx: 0.4, sy: 0.6, sz: 0.4 },
      this.pawn,
    );
    this.pawnFlame = add(SPH, ownGlow(0xffc060, 2.6), { y: 0.42, sx: 0.16, sy: 0.26, sz: 0.16 }, this.pawn);
    add(CONE, mat(0xc8913f, "metal"), { y: 0.86, sx: 0.5, sy: 0.25, sz: 0.5 }, this.pawn);
    add(TOR, mat(0xc8913f, "metal"), { y: 1.05, rx: Math.PI / 2, sx: 0.16, sy: 0.16, sz: 0.4 }, this.pawn);
    this.pawnLight = ts.lights.add({ x: 0, y: 1.2, z: 0, color: 0xffb860, radius: 2.6, intensity: 0, priority: 3 });
    this.t = 0;
    this.choices = [];
  }

  show(run) {
    this.run = run;
    this.paint();
    this.root.visible = true;
    this.ts.board.root.visible = false;
    this.ts.view = "map";
    const at = run.at ? run.map.nodes[run.at] : null;
    const p = at ? this.toTable(at) : { x: 0, z: BOOK.z + BOOK.d / 2 + 0.2 };
    this.pawn.position.set(p.x, BOOK.y, p.z);
    this.pawnLight.target = 1.1;
    this.ts.updaters.add((this._upd = (t, dt) => this.update(t, dt)));
  }
  hide() {
    this.tag(null);
    this.root.visible = false;
    this.ts.board.root.visible = true;
    this.ts.view = "table";
    this.pawnLight.target = 0;
    if (this._upd) this.ts.updaters.delete(this._upd);
  }

  toTable(n) {
    const p = toPx(n);
    return { x: BOOK.x + (p.x / W - 0.5) * (BOOK.w - 0.1), z: BOOK.z + (p.y / H - 0.5) * (BOOK.d - 0.1) };
  }

  paint(reach = []) {
    const run = this.run;
    const map = run.map;
    const g = this.canvas.getContext("2d");
    const rnd = seeded(run.seed + run.landIndex * 97);
    // two warm pages with a soft gutter shadow
    const grd = g.createLinearGradient(0, 0, W, 0);
    grd.addColorStop(0, "#ead9b4");
    grd.addColorStop(0.47, "#f6ead0");
    grd.addColorStop(0.5, "#c9b48a");
    grd.addColorStop(0.53, "#f6ead0");
    grd.addColorStop(1, "#ead9b4");
    g.fillStyle = grd;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() < 0.5 ? "rgba(120,90,50,0.05)" : "rgba(255,255,255,0.07)";
      g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 3, 1 + rnd() * 2);
    }
    // land wash: soft watercolour blobs in the land's colours
    const wash =
      map.land === "snowRidge"
        ? ["rgba(160,190,230,0.18)", "rgba(255,255,255,0.35)"]
        : ["rgba(255,170,200,0.16)", "rgba(150,200,110,0.16)"];
    for (let i = 0; i < 26; i++) {
      g.fillStyle = wash[i % 2];
      g.beginPath();
      g.ellipse(rnd() * W, rnd() * H, 60 + rnd() * 160, 40 + rnd() * 90, rnd() * 3, 0, Math.PI * 2);
      g.fill();
    }
    // little doodles of the land in the margins
    g.strokeStyle = "rgba(70,50,40,0.35)";
    g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const x = rnd() < 0.5 ? 30 + rnd() * 70 : W - 100 + rnd() * 70;
      const y = 80 + rnd() * (H - 160);
      g.save();
      g.translate(x, y);
      if (map.land === "snowRidge") {
        g.beginPath();
        g.moveTo(-14, 12);
        g.lineTo(0, -14);
        g.lineTo(14, 12);
        g.closePath();
        g.stroke();
      } else {
        g.beginPath();
        g.arc(0, -6, 9, 0, Math.PI * 2);
        g.moveTo(0, 3);
        g.lineTo(0, 16);
        g.stroke();
      }
      g.restore();
    }
    // title
    g.fillStyle = "#3a2a22";
    g.font = "64px 'IM Fell English', serif";
    g.textAlign = "left";
    g.textBaseline = "top";
    g.fillText(LAND_NAMES[map.land], 40, 26);
    g.font = "italic 30px 'IM Fell English', serif";
    g.fillText(`Page ${run.landIndex + 1} of the Keeper's journey`, 44, 98);
    // paths: dotted ink, solid where walked
    for (const row of map.steps)
      for (const n of row)
        for (const id of n.next) {
          const m = map.nodes[id];
          const a = toPx(n),
            b = toPx(m);
          const walked = run.visited.includes(n.id) && run.visited.includes(m.id);
          g.strokeStyle = walked ? "#8a4a2a" : "rgba(60,40,30,0.55)";
          g.lineWidth = walked ? 5 : 3;
          g.setLineDash(walked ? [] : [4, 10]);
          g.beginPath();
          g.moveTo(a.x, a.y);
          const mx = (a.x + b.x) / 2 + (rnd() - 0.5) * 40;
          g.quadraticCurveTo(mx, (a.y + b.y) / 2, b.x, b.y);
          g.stroke();
        }
    g.setLineDash([]);
    // stops
    for (const row of map.steps)
      for (const n of row) {
        const p = toPx(n);
        const can = reach.includes(n.id);
        const seen = run.visited.includes(n.id);
        g.save();
        g.translate(p.x, p.y);
        if (can) {
          g.fillStyle = "rgba(255,200,90,0.35)";
          g.beginPath();
          g.arc(0, 0, 52, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "#c8782a";
          g.lineWidth = 3;
          g.setLineDash([8, 6]);
          g.beginPath();
          g.arc(0, 0, 52, 0, Math.PI * 2);
          g.stroke();
          g.setLineDash([]);
        }
        g.fillStyle = seen ? "#d9c8a4" : "#f3e6c8";
        g.strokeStyle = "#3a2a22";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, n.kind === "guardian" ? 46 : 36, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.globalAlpha = seen ? 0.45 : 1;
        g.lineWidth = 2.5;
        g.scale(1.1, 1.1);
        (ICON[n.kind] || ICON.duel)(g, map.land);
        g.globalAlpha = 1;
        g.restore();
        g.fillStyle = "#3a2a22";
        g.font = "38px 'IM Fell English', serif";
        g.textAlign = "center";
        g.textBaseline = "top";
        g.fillText(STOP_INFO[n.kind].name, p.x, p.y + (n.kind === "guardian" ? 50 : 40));
      }
    this.tex.setImage(this.canvas);
  }

  /** The paper tag that names a stop and says what happens there (hover with a mouse, first tap on touch). */
  tag(n, e) {
    if (!this.tagEl) {
      this.tagEl = document.createElement("div");
      this.tagEl.className = "map-tag";
      document.body.appendChild(this.tagEl);
    }
    const el = this.tagEl;
    if (!n || !e) {
      el.classList.remove("on");
      return;
    }
    const info = STOP_INFO[n.kind];
    const open = this.choices?.includes(n.id);
    const seen = this.run.visited.includes(n.id);
    const note = seen
      ? "Already visited."
      : open
        ? e.pointerType === "mouse"
          ? "Click to walk there."
          : "Tap again to walk there."
        : "Further along the road.";
    el.innerHTML = `<b>${info.name}</b><span>${info.text}</span><i>${note}</i>`;
    const r = this.ts.canvas.getBoundingClientRect();
    const right = e.clientX > r.left + r.width * 0.62;
    el.style.left = `${Math.round(e.clientX + (right ? -16 : 16))}px`;
    el.style.top = `${Math.round(e.clientY - 12)}px`;
    el.classList.toggle("flip", right);
    el.classList.add("on");
  }

  stopAt(e) {
    const p = this.ts.onTable(this.ts.ray(e.clientX, e.clientY), BOOK.y);
    if (!p) return null;
    let best = null,
      bd = 1.0;
    for (const row of this.run.map.steps)
      for (const n of row) {
        const q = this.toTable(n);
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < bd) {
          bd = d;
          best = n;
        }
      }
    return best;
  }

  /** Ask the Keeper to pick one of the reachable stops; resolves with its id. With a mouse a click walks; on
   * touch the first tap shows the stop's tag and a second tap on the same stop walks. */
  choose(reach) {
    this.paint(reach);
    this.choices = reach;
    return new Promise((resolve) => {
      const c = this.ts.canvas;
      let armed = null;
      const down = (e) => {
        const n = this.stopAt(e);
        const touch = e.pointerType !== "mouse";
        if (!n || !reach.includes(n.id)) {
          armed = null;
          this.tag(touch ? n : null, e);
          return;
        }
        if (touch && armed !== n.id) {
          armed = n.id;
          this.tag(n, e);
          return;
        }
        c.removeEventListener("pointerdown", down);
        c.removeEventListener("pointermove", move);
        this.tag(null);
        this.choices = [];
        resolve(n.id);
      };
      const move = (e) => {
        if (e.pointerType !== "mouse") return;
        const n = this.stopAt(e);
        c.style.cursor = n && reach.includes(n.id) ? "pointer" : "";
        this.tag(n, e);
      };
      c.addEventListener("pointerdown", down);
      c.addEventListener("pointermove", move);
    });
  }

  async walk(id) {
    const n = this.run.map.nodes[id];
    const to = this.toTable(n);
    const from = { x: this.pawn.position.x, z: this.pawn.position.z };
    await anim(
      0.9,
      (t) => {
        this.pawn.position.set(
          lerp(from.x, to.x, t),
          BOOK.y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.25,
          lerp(from.z, to.z, t),
        );
      },
      ease.inOut,
    );
  }

  update(t) {
    const p = this.pawn.position;
    this.pawnLight.x = p.x;
    this.pawnLight.y = p.y + 1.0;
    this.pawnLight.z = p.z;
    this.pawnFlame.scale.set(0.16, 0.26 * (1 + Math.sin(t * 7) * 0.08), 0.16);
  }
}
