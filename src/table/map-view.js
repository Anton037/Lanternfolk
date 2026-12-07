// The storybook map: Old Moth's book lies open on the table and the land's road is inked across both
// pages. Stops are little painted signs; the Keeper's piece (a tiny brass lantern) walks between them.
import { Node, Texture2D } from "../engine/scene.js";
import { SPH, FLAT, add, group, ownMat, ownGlow, lerp, ease } from "./kit.js";
import { torus } from "../engine/geometry.js";
import { workshop } from "../art/toy-dress.js";
import { turned, knob, flatCut, smoothProfile, place, tint } from "../art/toy-kit.js";
import { anim } from "./tween.js";
import { LAND_NAMES, STOP_INFO } from "../journey/run.js";

const W = 1600,
  H = 1100;
const BOOK = { x: 0, z: -0.4, w: 12.4, d: 8.6, y: 0.42 };

/** A rounded rectangle outline (w by h, corner radius r) for flat-cut boards. */
function roundRect(w, h, r) {
  const out = [];
  for (const [cx, cy, a0] of [
    [w / 2 - r, h / 2 - r, 0],
    [-w / 2 + r, h / 2 - r, Math.PI / 2],
    [-w / 2 + r, -h / 2 + r, Math.PI],
    [w / 2 - r, -h / 2 + r, Math.PI * 1.5],
  ])
    for (let i = 0; i <= 4; i++) {
      const a = a0 + (i / 4) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  return out;
}

function seeded(seed) {
  let s = seed % 2147483647 || 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
// the road runs from the bottom of the page (y 0.9) to the top (y 0.1) and uses the page's whole height, so each
// step's names clear the stops of the step above
const toPx = (n) => ({ x: 110 + n.x * (W - 220), y: 70 + ((n.y - 0.1) / 0.8) * 890 });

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

/** Is (x, y) clear of every stop (and its label) on the page? */
const clear = (stops, x, y, r = 105) => stops.every((p) => Math.hypot(p.x - x, (p.y + 30 - y) * 1.3) > r);

function wash(g, x, y, rx, ry, color, rot = 0) {
  const grd = g.createRadialGradient(x, y, 0, x, y, Math.max(rx, ry));
  grd.addColorStop(0, color);
  grd.addColorStop(1, color.replace(/[\d.]+\)$/, "0)"));
  g.fillStyle = grd;
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fill();
}

/** Ink and watercolour of the land behind the road (cosmetic; seeded so the page never changes on a repaint). */
function paintLand(g, land, rnd, stops) {
  const snow = land === "snowRidge";
  // big soft washes first: meadow greens and blossom pinks, or cold blues and white
  const washes = snow
    ? ["rgba(150,180,225,0.20)", "rgba(255,255,255,0.45)", "rgba(190,205,235,0.18)"]
    : ["rgba(150,200,110,0.20)", "rgba(255,170,200,0.17)", "rgba(240,215,120,0.14)"];
  for (let i = 0; i < 22; i++)
    wash(g, rnd() * W, rnd() * H, 90 + rnd() * 200, 50 + rnd() * 110, washes[i % 3], rnd() * 3);
  // a stream that winds down the page
  g.save();
  g.lineCap = "round";
  const sx = W * (0.15 + rnd() * 0.15);
  const path = [];
  for (let y = -20; y <= H + 20; y += 60) path.push([sx + Math.sin(y / 170 + rnd()) * 120 + y * 0.35, y]);
  for (const [w, c] of [
    [26, snow ? "rgba(170,200,235,0.35)" : "rgba(130,190,220,0.30)"],
    [2.5, "rgba(60,80,110,0.35)"],
  ]) {
    g.strokeStyle = c;
    g.lineWidth = w;
    g.beginPath();
    path.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  g.restore();
  // rolling hills (meadow) or a range of peaks (ridge) drawn along the top and bottom edges, with hatching
  g.strokeStyle = "rgba(70,50,40,0.42)";
  g.lineWidth = 2.2;
  for (const base of [H * 0.22, H * 0.62, H * 0.95]) {
    let x = -40;
    while (x < W + 40) {
      const w = (snow ? 120 : 220) + rnd() * 160,
        h = snow ? 90 + rnd() * 110 : 40 + rnd() * 50;
      const cx = x + w / 2,
        by = base + rnd() * 30;
      if (clear(stops, cx, by - h / 2, snow ? 130 : 110)) {
        g.fillStyle = snow ? "rgba(235,242,252,0.42)" : "rgba(170,205,130,0.22)";
        g.beginPath();
        g.moveTo(x, by);
        if (snow) {
          g.lineTo(cx - w * 0.06, by - h);
          g.lineTo(cx + w * 0.05, by - h * 0.92);
          g.lineTo(x + w, by);
        } else g.quadraticCurveTo(cx, by - h * 2, x + w, by);
        g.fill();
        g.stroke();
        // hatching on the shaded side
        g.save();
        g.lineWidth = 1.2;
        g.strokeStyle = "rgba(70,50,40,0.25)";
        for (let k = 0; k < 6; k++) {
          const t = 0.55 + k * 0.07;
          const hx = x + w * t,
            hy = by - (snow ? h * (1 - Math.abs(t - 0.5) * 2) : h * 0.9 * Math.sin(Math.PI * t)) * 0.9;
          g.beginPath();
          g.moveTo(hx, hy + 6);
          g.lineTo(hx - 10, by - 4);
          g.stroke();
        }
        if (snow) {
          // a snow cap
          g.fillStyle = "rgba(255,255,255,0.85)";
          g.beginPath();
          g.moveTo(cx - w * 0.06, by - h);
          g.lineTo(cx - w * 0.17, by - h * 0.7);
          g.lineTo(cx - w * 0.06, by - h * 0.78);
          g.lineTo(cx + w * 0.04, by - h * 0.68);
          g.lineTo(cx + w * 0.05, by - h * 0.92);
          g.closePath();
          g.fill();
        }
        g.restore();
      }
      x += w * 0.8;
    }
  }
  // trees scattered wherever the road leaves room: blossom trees or snowy pines, each with a soft shadow
  for (let i = 0; i < 70; i++) {
    const x = 30 + rnd() * (W - 60),
      y = 140 + rnd() * (H - 180);
    if (!clear(stops, x, y)) continue;
    const s = 0.7 + rnd() * 0.6;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.fillStyle = "rgba(60,40,30,0.12)";
    g.beginPath();
    g.ellipse(6, 16, 18, 5, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = "rgba(60,40,30,0.55)";
    g.lineWidth = 2;
    if (snow) {
      g.fillStyle = "rgba(70,120,105,0.45)";
      g.beginPath();
      g.moveTo(0, -30);
      g.lineTo(13, -4);
      g.lineTo(6, -6);
      g.lineTo(17, 12);
      g.lineTo(-17, 12);
      g.lineTo(-6, -6);
      g.lineTo(-13, -4);
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.9)";
      g.beginPath();
      g.moveTo(0, -30);
      g.lineTo(7, -17);
      g.lineTo(-7, -17);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(0, 12);
      g.lineTo(0, 18);
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(0, 16);
      g.lineTo(0, -2);
      g.stroke();
      const pink = rnd() < 0.6;
      g.fillStyle = pink ? "rgba(245,160,190,0.55)" : "rgba(140,190,100,0.5)";
      for (const [bx, by, br] of [
        [0, -12, 13],
        [-9, -6, 9],
        [9, -6, 9],
      ]) {
        g.beginPath();
        g.arc(bx, by, br, 0, Math.PI * 2);
        g.fill();
      }
      g.beginPath();
      g.arc(0, -10, 15, Math.PI * 1.05, Math.PI * 1.95);
      g.stroke();
      if (pink) {
        g.fillStyle = "rgba(255,255,255,0.8)";
        for (let k = 0; k < 4; k++) g.fillRect(-10 + rnd() * 20, -20 + rnd() * 16, 3, 3);
      }
    }
    g.restore();
  }
  // little flowers or snowflakes in the margins
  g.strokeStyle = "rgba(70,50,40,0.4)";
  g.lineWidth = 1.5;
  for (let i = 0; i < 40; i++) {
    const x = rnd() * W,
      y = 130 + rnd() * (H - 150);
    if (!clear(stops, x, y, 70)) continue;
    g.save();
    g.translate(x, y);
    if (snow) {
      for (let k = 0; k < 3; k++) {
        g.rotate(Math.PI / 3);
        g.beginPath();
        g.moveTo(-6, 0);
        g.lineTo(6, 0);
        g.stroke();
      }
    } else {
      g.fillStyle = ["rgba(240,120,150,0.7)", "rgba(250,220,90,0.75)", "rgba(255,255,255,0.85)"][i % 3];
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.arc(Math.cos((k / 5) * Math.PI * 2) * 4, Math.sin((k / 5) * Math.PI * 2) * 4, 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }
  // a compass rose in the bottom corner of the right page
  g.save();
  g.translate(W - 120, H - 120);
  g.strokeStyle = "rgba(70,50,40,0.6)";
  g.fillStyle = "rgba(150,60,50,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.arc(0, 0, 46, 0, Math.PI * 2);
  g.stroke();
  for (let k = 0; k < 4; k++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(0, -58);
    g.lineTo(9, 0);
    g.lineTo(-9, 0);
    g.closePath();
    if (k === 3) g.fill();
    g.stroke();
  }
  g.font = "italic 26px 'IM Fell English', serif";
  g.fillStyle = "rgba(70,50,40,0.75)";
  g.textAlign = "center";
  g.fillText("N", 0, -66);
  g.restore();
  // a ruled border round each page, with corner knots
  g.strokeStyle = "rgba(90,60,40,0.55)";
  for (const [x0, x1] of [
    [18, W / 2 - 22],
    [W / 2 + 22, W - 18],
  ]) {
    g.lineWidth = 3;
    g.strokeRect(x0, 18, x1 - x0, H - 36);
    g.lineWidth = 1;
    g.strokeRect(x0 + 8, 26, x1 - x0 - 16, H - 52);
  }
}

export class MapView {
  constructor(ts, audio = null) {
    this.ts = ts;
    this.audio = audio;
    this.root = new Node();
    this.root.visible = false;
    ts.scene.add(this.root);
    this.canvas = document.createElement("canvas");
    this.canvas.width = W;
    this.canvas.height = H;
    this.tex = new Texture2D({ image: this.canvas, wrap: "clamp" });
    const R = this.root;
    // the open book, carved and painted like everything on the table: two tooled leather boards with stitched
    // edges and brass corners, a block of page edges each side of the gutter, a turned spine with gilt bands,
    // a ribbon bookmark and the painted spread on top
    const shop = workshop(512, { glow: 2.6 });
    const bk = shop.toy();
    const boards = flatCut(roundRect(BOOK.w + 0.6, BOOK.d + 0.5, 0.35), 0.16, { bevel: 0.05 });
    boards.setColor(0x6a2f2a);
    bk.paintCut(boards, 256, 180, (ctx, w, h) => {
      ctx.fillStyle = "#6a2f2a";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#e0b860";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.setLineDash([]);
    });
    bk.add("paint", place(boards, { rx: -Math.PI / 2, x: BOOK.x, y: 0.0, z: BOOK.z }), null);
    for (const sx of [-1, 1]) {
      // a block of pages, rising softly towards the gutter
      const pages = flatCut(roundRect(BOOK.w / 2 - 0.15, BOOK.d, 0.12), 0.26, { bevel: 0.06 });
      tint(pages, () => 0xefe2c4);
      bk.add(
        "paint",
        place(pages, { rx: -Math.PI / 2, x: BOOK.x + sx * (BOOK.w / 4 - 0.02), y: 0.14, z: BOOK.z }),
        null,
      );
      for (const sz of [-1, 1])
        bk.add(
          "brass",
          place(knob(0.22, 0.06, 0.22, 12, 6), {
            x: BOOK.x + sx * (BOOK.w / 2 + 0.15),
            y: 0.16,
            z: BOOK.z + sz * (BOOK.d / 2 + 0.1),
          }),
          0xc8913f,
        );
    }
    const spine = turned(
      smoothProfile(
        [
          [0.32, -BOOK.d / 2 - 0.2],
          [0.34, 0],
          [0.32, BOOK.d / 2 + 0.2],
        ],
        2,
      ),
      16,
    );
    tint(spine, (x, y) => (Math.abs(Math.abs(y) - BOOK.d * 0.32) < 0.12 || Math.abs(y) < 0.08 ? 0xd9a441 : 0x5a2420));
    bk.add("paint", place(spine, { rx: Math.PI / 2, x: BOOK.x, y: 0.12, z: BOOK.z, sy: 1, sz: 0.7 }), null);
    // a ribbon bookmark trailing off the bottom, cut with a swallowtail
    const ribbon = flatCut(
      [
        [-0.15, 0],
        [0.15, 0],
        [0.15, -1.7],
        [0, -1.5],
        [-0.15, -1.7],
      ],
      0.025,
      { bevel: 0.008 },
    );
    tint(ribbon, () => 0xc8503a);
    bk.add(
      "paint",
      place(ribbon, { rx: -Math.PI / 2, ry: 0.15, x: 1.2, y: BOOK.y + 0.01, z: BOOK.z + BOOK.d / 2 - 0.1 }),
      null,
    );
    shop.dress(bk, R, { turn: 0 });
    add(
      FLAT,
      ownMat(0xe6dccb, "paper", { map: this.tex, inkStrength: 0 }),
      { x: BOOK.x, y: BOOK.y, z: BOOK.z, sx: BOOK.w - 0.1, sz: BOOK.d - 0.1 },
      R,
    );
    // the Keeper's piece: a little turned wooden lantern pawn with a brass cap and a warm flame behind glass
    this.pawn = group({}, R);
    const pw = shop.toy();
    pw.add(
      "bare",
      turned(
        smoothProfile(
          [
            [0.001, 0],
            [0.34, 0],
            [0.37, 0.06],
            [0.3, 0.14],
            [0.26, 0.2],
            [0.001, 0.2],
          ],
          2,
        ),
        20,
      ),
      0x8a5a36,
    );
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      pw.add(
        "brass",
        place(
          turned(
            [
              [0.03, 0.2],
              [0.03, 0.78],
            ],
            6,
          ),
          { x: Math.cos(a) * 0.24, z: Math.sin(a) * 0.24 },
        ),
        0xc8913f,
      );
    }
    pw.add(
      "glow",
      turned(
        smoothProfile(
          [
            [0.18, 0.22],
            [0.22, 0.48],
            [0.18, 0.76],
          ],
          2,
        ),
        14,
      ),
      0xffd890,
    );
    pw.add(
      "paint",
      place(
        turned(
          smoothProfile(
            [
              [0.001, 0],
              [0.3, 0],
              [0.2, 0.14],
              [0.05, 0.26],
              [0.001, 0.27],
            ],
            2,
          ),
          16,
        ),
        { y: 0.78 },
      ),
      0x7a2e26,
    );
    pw.add("brass", place(torus(0.5, 0.2, 8, 16), { y: 1.18, rx: Math.PI / 2, s: 0.22 }), 0xc8913f);
    shop.dress(pw, this.pawn, { turn: 0 });
    this.pawnFlame = add(SPH, ownGlow(0xffc060, 2.6), { y: 0.48, sx: 0.12, sy: 0.2, sz: 0.12 }, this.pawn);
    shop.finish();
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
    this.pawnLight.target = 0.7;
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
    // the land itself, inked and washed in faintly behind the road: hills or peaks, trees, a stream, a
    // compass in the corner and a ruled border round each page
    const stops = map.steps.flat().map(toPx);
    paintLand(g, map.land, rnd, stops);
    // title
    g.fillStyle = "#3a2a22";
    g.font = "64px 'IM Fell English', serif";
    g.textAlign = "left";
    g.textBaseline = "top";
    g.fillText(LAND_NAMES[map.land], 50, 40);
    g.font = "italic 30px 'IM Fell English', serif";
    g.fillText(`Page ${run.landIndex + 1} of the Keeper's journey`, 54, 112);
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
          g.arc(0, 0, 56, 0, Math.PI * 2);
          g.fill();
          g.strokeStyle = "#c8782a";
          g.lineWidth = 3;
          g.setLineDash([8, 6]);
          g.beginPath();
          g.arc(0, 0, 56, 0, Math.PI * 2);
          g.stroke();
          g.setLineDash([]);
        }
        g.fillStyle = seen ? "#d9c8a4" : "#f3e6c8";
        g.strokeStyle = "#3a2a22";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(0, 0, n.kind === "guardian" ? 50 : 40, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.globalAlpha = seen ? 0.45 : 1;
        g.lineWidth = 2.5;
        g.scale(1.35, 1.35);
        (ICON[n.kind] || ICON.duel)(g, map.land);
        g.globalAlpha = 1;
        g.restore();
        // the name in dark ink on a little wash of clean page, so trees and roads never muddle it
        const label = STOP_INFO[n.kind].name;
        const ly = p.y + (n.kind === "guardian" ? 54 : 44);
        g.font = "48px 'IM Fell English', serif";
        g.textAlign = "center";
        g.textBaseline = "top";
        g.lineJoin = "round";
        g.strokeStyle = "rgba(246, 234, 208, 0.9)";
        g.lineWidth = 10;
        g.strokeText(label, p.x, ly);
        g.fillStyle = seen ? "#6a5848" : "#2a1c14";
        g.fillText(label, p.x, ly);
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
    const r = this.ts.rect();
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
    let hops = 0;
    await anim(
      0.9,
      (t) => {
        // a soft tap each time the pawn lands on the page
        if (Math.floor(t * 3 + 0.02) > hops) {
          hops++;
          this.audio?.play("walk", { pan: this.pawn.position.x / 8 });
        }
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
    this.pawnFlame.scale.set(0.12, 0.2 * (1 + Math.sin(t * 7) * 0.08), 0.12);
  }
}
