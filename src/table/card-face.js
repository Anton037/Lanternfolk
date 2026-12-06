// Paints a card's face onto a canvas: paper, ink frame, hand-lettered name, cost badge, a painted land
// backdrop behind the little 3D figure that stands on the card, embroidered charm patches, rules or verse,
// and the strike and heart badges. The canvas becomes the texture of the card's top face (src/table/card-view.js).
import { CARDS } from "../content/cards.js";
import { CHARMS } from "../content/charms.js";
import { figurePortrait } from "./figure-portraits.js";

export const FACE_W = 512,
  FACE_H = 712;
// The painted art window, in face pixels; the figure stands on its lower third (card-view.js uses this)
const ART = { x: 34, y: 112, w: 444, h: 300 };

const FONT_NAME = '"IM Fell English", "Baskervville", Georgia, serif';
const FONT_TEXT = '"Baskervville", Georgia, serif';
const FONT_NUM = '"Fredoka", system-ui, sans-serif';
const INK = "#3b2a20";

const LAND_LOOK = {
  blossomMeadow: {
    sky: ["#cfe8f4", "#fbefd8"],
    hills: ["#9cc96c", "#7fb257", "#6a9e48"],
    seal: "#e88aa8",
    banner: "#f6dce3",
    accent: "#e6739a",
  },
  snowRidge: {
    sky: ["#b9d2ea", "#eef4fa"],
    hills: ["#e9f1f8", "#d3e2ef", "#bcd0e4"],
    seal: "#7fa8d4",
    banner: "#dde9f4",
    accent: "#5f8fc4",
  },
  // the Keeper's own folk: a lamplit lane at golden dusk, cottage windows warm on the far hills
  neutral: {
    sky: ["#b9a6cf", "#ffd9a0"],
    hills: ["#a8946e", "#8f7c58", "#7a6a4a"],
    seal: "#d9a24a",
    banner: "#f1dfbb",
    accent: "#c98a3a",
  },
};
const RARITY_INK = { common: "#6b4a32", uncommon: "#5f7f9e", rare: "#b8862a" };

let fontsAsked = false;
/** Start loading the card fonts; resolves when they are usable (or after a short wait). */
export function loadCardFonts(base = "fonts/") {
  if (fontsAsked || typeof FontFace === "undefined" || typeof document === "undefined") return Promise.resolve();
  fontsAsked = true;
  const faces = [
    new FontFace("IM Fell English", `url(${base}im-fell-english-latin-400-normal.woff2)`),
    new FontFace("IM Fell English", `url(${base}im-fell-english-latin-400-italic.woff2)`, { style: "italic" }),
    new FontFace("Fredoka", `url(${base}fredoka-latin-600-normal.woff2)`, { weight: "600" }),
    new FontFace("Baskervville", `url(${base}baskervville-latin-400-normal.woff2)`),
  ];
  return Promise.race([
    Promise.all(faces.map((f) => f.load().then((ff) => document.fonts.add(ff)))).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
}

// seeded noise so every card's paper is its own but never flickers between repaints
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const hashStr = (str) => [...str].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function paper(g, rand, tint) {
  const grd = g.createRadialGradient(FACE_W / 2, FACE_H * 0.45, 80, FACE_W / 2, FACE_H / 2, FACE_W * 0.85);
  grd.addColorStop(0, tint || "#f6ead0");
  grd.addColorStop(1, "#dcc59c");
  g.fillStyle = grd;
  g.fillRect(0, 0, FACE_W, FACE_H);
  // fibres and specks
  for (let i = 0; i < 900; i++) {
    const x = rand() * FACE_W,
      y = rand() * FACE_H;
    g.fillStyle = rand() < 0.5 ? "rgba(120,90,50,0.07)" : "rgba(255,250,235,0.18)";
    g.fillRect(x, y, 1 + rand() * 2.5, 1);
  }
  for (let i = 0; i < 40; i++) {
    g.strokeStyle = "rgba(110,80,40,0.06)";
    g.lineWidth = 1;
    g.beginPath();
    const x = rand() * FACE_W,
      y = rand() * FACE_H;
    g.moveTo(x, y);
    g.quadraticCurveTo(x + rand() * 30 - 15, y + rand() * 20, x + rand() * 60 - 30, y + rand() * 30);
    g.stroke();
  }
}

function frame(g, ink, rare) {
  g.strokeStyle = ink;
  g.lineWidth = 4;
  roundRect(g, 14, 14, FACE_W - 28, FACE_H - 28, 22);
  g.stroke();
  g.lineWidth = 1.5;
  roundRect(g, 22, 22, FACE_W - 44, FACE_H - 44, 16);
  g.stroke();
  // little corner flourishes
  for (const [cx, cy, sx, sy] of [
    [22, 22, 1, 1],
    [FACE_W - 22, 22, -1, 1],
    [22, FACE_H - 22, 1, -1],
    [FACE_W - 22, FACE_H - 22, -1, -1],
  ]) {
    g.beginPath();
    g.moveTo(cx + sx * 6, cy + sy * 30);
    g.bezierCurveTo(cx + sx * 8, cy + sy * 12, cx + sx * 12, cy + sy * 8, cx + sx * 30, cy + sy * 6);
    g.lineWidth = 2;
    g.stroke();
    g.beginPath();
    g.arc(cx + sx * 14, cy + sy * 14, rare ? 4 : 2.5, 0, Math.PI * 2);
    g.fillStyle = ink;
    g.fill();
  }
}

function landBackdrop(g, look, land, rand, night) {
  const { x, y, w, h } = ART;
  g.save();
  roundRect(g, x, y, w, h, 14);
  g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, night ? "#2a2d52" : look.sky[0]);
  sky.addColorStop(1, night ? "#6a5a7a" : look.sky[1]);
  g.fillStyle = sky;
  g.fillRect(x, y, w, h);
  if (land === "blossomMeadow") {
    g.fillStyle = "rgba(255,236,170,0.9)";
    g.beginPath();
    g.arc(x + w * 0.78, y + h * 0.22, 26, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 4; i++) {
      // soft clouds
      const cx = x + rand() * w,
        cy = y + 20 + rand() * 60;
      g.fillStyle = "rgba(255,255,255,0.65)";
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.ellipse(cx + k * 16, cy + Math.sin(k) * 4, 22, 12, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else if (land === "snowRidge") {
    // jagged peaks with snowy caps
    for (let layer = 0; layer < 2; layer++) {
      g.fillStyle = layer ? "#a9c2dc" : "#c8d9ea";
      g.beginPath();
      g.moveTo(x, y + h * 0.62);
      for (let i = 0; i <= 6; i++)
        g.lineTo(x + (i / 6) * w + (rand() - 0.5) * 20, y + h * (0.22 + layer * 0.12) + rand() * 70);
      g.lineTo(x + w, y + h);
      g.lineTo(x, y + h);
      g.fill();
    }
    g.fillStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 40; i++) {
      g.beginPath();
      g.arc(x + rand() * w, y + rand() * h, 1 + rand() * 2.4, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    // the Keeper's own folk: a low evening sun, the first stars, and lit cottage windows along the far hills
    const sun = g.createRadialGradient(x + w * 0.3, y + h * 0.6, 6, x + w * 0.3, y + h * 0.6, w * 0.55);
    sun.addColorStop(0, "rgba(255,236,170,0.95)");
    sun.addColorStop(0.25, "rgba(255,200,120,0.55)");
    sun.addColorStop(1, "rgba(255,190,120,0)");
    g.fillStyle = sun;
    g.fillRect(x, y, w, h);
    g.fillStyle = "rgba(255,248,225,0.9)";
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.arc(x + rand() * w, y + 8 + rand() * h * 0.3, 0.8 + rand() * 1.6, 0, Math.PI * 2);
      g.fill();
    }
    // a far ridge of rooftops with warm windows
    g.fillStyle = "#9a8aa8";
    g.beginPath();
    g.moveTo(x, y + h * 0.6);
    let cx = x;
    while (cx < x + w) {
      const bw = 26 + rand() * 30,
        bh = 14 + rand() * 18;
      g.lineTo(cx, y + h * 0.6 - bh);
      g.lineTo(cx + bw / 2, y + h * 0.6 - bh - 12);
      g.lineTo(cx + bw, y + h * 0.6 - bh);
      cx += bw + rand() * 24;
      g.lineTo(cx, y + h * 0.6 - 4);
    }
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.fill();
    for (let i = 0; i < 9; i++) {
      const wx = x + rand() * w,
        wy = y + h * 0.6 - 6 - rand() * 18;
      const lit = g.createRadialGradient(wx, wy, 0, wx, wy, 9);
      lit.addColorStop(0, "rgba(255,214,120,0.95)");
      lit.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = lit;
      g.fillRect(wx - 9, wy - 9, 18, 18);
      g.fillStyle = "#ffe6a0";
      g.fillRect(wx - 2, wy - 2.5, 4, 5);
    }
  }
  // rolling hills in three layers
  look.hills.forEach((col, i) => {
    g.fillStyle = col;
    g.beginPath();
    const base = y + h * (0.6 + i * 0.12);
    g.moveTo(x, base);
    for (let k = 0; k <= 8; k++)
      g.quadraticCurveTo(x + (k - 0.5) * (w / 8), base - 26 - rand() * 18, x + k * (w / 8), base - rand() * 8);
    g.lineTo(x + w, y + h);
    g.lineTo(x, y + h);
    g.fill();
  });
  if (land === "neutral" || !LAND_LOOK[land]) {
    // a lane winding home, lit by little lanterns on posts
    g.strokeStyle = "rgba(240,215,160,0.75)";
    g.lineWidth = 16;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x + w * 0.62, y + h * 0.64);
    g.quadraticCurveTo(x + w * 0.35, y + h * 0.78, x + w * 0.55, y + h + 10);
    g.stroke();
    for (const [lx, ly, s] of [
      [0.7, 0.66, 0.6],
      [0.3, 0.76, 0.8],
      [0.8, 0.86, 1],
    ]) {
      const px = x + w * lx,
        py = y + h * ly;
      g.fillStyle = "#5a4430";
      g.fillRect(px - 1.5 * s, py - 22 * s, 3 * s, 22 * s);
      const halo = g.createRadialGradient(px, py - 24 * s, 0, px, py - 24 * s, 16 * s);
      halo.addColorStop(0, "rgba(255,220,130,0.95)");
      halo.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = halo;
      g.fillRect(px - 16 * s, py - 40 * s, 32 * s, 32 * s);
    }
  }
  if (land === "blossomMeadow") {
    for (let i = 0; i < 60; i++) {
      g.fillStyle = ["#ffb6cf", "#fff2c0", "#ffffff", "#f78fb3"][i % 4];
      g.beginPath();
      g.arc(x + rand() * w, y + h * 0.66 + rand() * h * 0.34, 1.5 + rand() * 2.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  // a soft ground shadow where the figure stands
  g.fillStyle = "rgba(40,25,20,0.25)";
  g.beginPath();
  g.ellipse(x + w / 2, y + h * 0.86, w * 0.22, 16, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.strokeStyle = "rgba(59,42,32,0.85)";
  g.lineWidth = 3;
  roundRect(g, x, y, w, h, 14);
  g.stroke();
}

function banner(g, name, look, ink) {
  const y = 34,
    h = 66;
  g.fillStyle = look.banner;
  g.beginPath();
  g.moveTo(96, y);
  g.lineTo(FACE_W - 40, y);
  g.lineTo(FACE_W - 54, y + h / 2);
  g.lineTo(FACE_W - 40, y + h);
  g.lineTo(96, y + h);
  g.closePath();
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 2;
  g.stroke();
  g.fillStyle = INK;
  let size = 46;
  g.font = `${size}px ${FONT_NAME}`;
  while (g.measureText(name).width > FACE_W - 180 && size > 26) g.font = `${--size}px ${FONT_NAME}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(name, (96 + FACE_W - 54) / 2 + 6, y + h / 2 + 3);
}

function flame(g, x, y, s, fill, smoke) {
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x, y - s);
  g.bezierCurveTo(x + s * 0.7, y - s * 0.3, x + s * 0.6, y + s * 0.6, x, y + s * 0.62);
  g.bezierCurveTo(x - s * 0.6, y + s * 0.6, x - s * 0.7, y - s * 0.2, x, y - s);
  g.fill();
  if (smoke) {
    g.strokeStyle = "rgba(90,80,90,0.9)";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(x, y - s);
    g.bezierCurveTo(x + 10, y - s - 10, x - 8, y - s - 16, x + 4, y - s - 26);
    g.stroke();
  }
}

function costBadge(g, cost) {
  const cx = 62,
    cy = 66,
    r = 42;
  const kind = cost.glow != null ? "glow" : cost.snuff != null ? "snuff" : "page";
  const n = cost[kind];
  g.fillStyle = kind === "glow" ? "#fff0c4" : kind === "snuff" ? "#d8d0d8" : "#f4ead8";
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.stroke();
  if (kind === "glow") flame(g, cx - 14, cy + 2, 22, "#f5a23a");
  else if (kind === "snuff") flame(g, cx - 14, cy + 6, 20, "#5a4a5a", true);
  else {
    g.fillStyle = "#fffaf0";
    g.beginPath();
    g.moveTo(cx - 30, cy - 20);
    g.lineTo(cx - 4, cy - 20);
    g.lineTo(cx - 8, cy - 8);
    g.lineTo(cx - 2, cy + 4);
    g.lineTo(cx - 6, cy + 20);
    g.lineTo(cx - 30, cy + 20);
    g.closePath();
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    g.stroke();
  }
  g.fillStyle = INK;
  g.font = `600 44px ${FONT_NUM}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(String(n), cx + 16, cy + 3);
}

// tiny vector glyphs for the embroidered charm patches
const GLYPH = {
  lamplighter(g) {
    g.fillRect(-6, -10, 12, 16);
    g.fillRect(-9, -14, 18, 4);
    g.fillRect(-2, -20, 4, 6);
  },
  glowing(g) {
    star(g, 0, 0, 14, 5, 4);
  },
  sunlit(g) {
    g.beginPath();
    g.arc(0, 0, 8, 0, Math.PI * 2);
    g.fill();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.fillRect(Math.cos(a) * 12 - 2, Math.sin(a) * 12 - 2, 4, 4);
    }
  },
  moonlit(g) {
    g.beginPath();
    g.arc(0, 0, 12, 0.6, Math.PI * 2 - 0.6);
    g.arc(5, 0, 9, Math.PI * 2 - 0.9, 0.9, true);
    g.fill();
  },
  swarm(g) {
    for (const [x, y] of [
      [-7, -5],
      [7, -5],
      [0, 7],
    ]) {
      g.beginPath();
      g.arc(x, y, 5, 0, Math.PI * 2);
      g.fill();
    }
  },
  pollen(g) {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9;
      g.beginPath();
      g.arc(Math.cos(a) * (i * 1.8), Math.sin(a) * (i * 1.8), 3, 0, Math.PI * 2);
      g.fill();
    }
  },
  thorny(g) {
    g.fillRect(-12, -1.5, 24, 3);
    for (const x of [-8, 0, 8]) {
      g.beginPath();
      g.moveTo(x - 3, -1);
      g.lineTo(x, -10);
      g.lineTo(x + 3, -1);
      g.fill();
    }
  },
  frostbite(g) {
    for (let i = 0; i < 3; i++) {
      g.save();
      g.rotate((i * Math.PI) / 3);
      g.fillRect(-13, -1.5, 26, 3);
      g.restore();
    }
  },
  snowcoat(g) {
    g.beginPath();
    g.moveTo(0, -13);
    g.lineTo(11, -7);
    g.lineTo(9, 6);
    g.lineTo(0, 13);
    g.lineTo(-9, 6);
    g.lineTo(-11, -7);
    g.closePath();
    g.fill();
  },
  glide(g) {
    g.lineWidth = 3.5;
    g.beginPath();
    g.moveTo(-12, 4);
    g.bezierCurveTo(-6, -8, 2, 12, 12, -2);
    g.stroke();
    g.beginPath();
    g.moveTo(12, -2);
    g.lineTo(4, -4);
    g.lineTo(9, 5);
    g.fill();
  },
  shyLight(g) {
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, -2, 11, 0.2, Math.PI - 0.2);
    g.stroke();
  },
  sprouting(g) {
    g.fillRect(-1.5, -4, 3, 14);
    g.beginPath();
    g.ellipse(-6, -6, 7, 4, -0.5, 0, Math.PI * 2);
    g.ellipse(6, -8, 7, 4, 0.5, 0, Math.PI * 2);
    g.fill();
  },
  mend(g) {
    g.fillRect(-3, -11, 6, 22);
    g.fillRect(-11, -3, 22, 6);
  },
  kindled(g) {
    flame(g, 0, 2, 13, g.fillStyle);
  },
  smoulder(g) {
    for (const [x, y, r] of [
      [-5, 4, 5],
      [5, 2, 4],
      [0, -6, 3],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  },
  emberHeart(g) {
    heartPath(g, 0, 2, 11);
    g.fill();
  },
  buried(g) {
    g.beginPath();
    g.ellipse(0, 6, 13, 7, 0, Math.PI, 0);
    g.fill();
  },
  mirage(g) {
    g.lineWidth = 2.5;
    for (const y of [-6, 0, 6]) {
      g.beginPath();
      g.moveTo(-12, y);
      g.bezierCurveTo(-6, y - 5, 0, y + 5, 12, y);
      g.stroke();
    }
  },
  stargazer(g) {
    star(g, 0, 0, 13, 5, 5);
  },
  echo(g) {
    g.lineWidth = 2.5;
    g.beginPath();
    g.arc(-3, 0, 8, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(4, 0, 8, 0, Math.PI * 2);
    g.stroke();
  },
};
function star(g, x, y, r, r2, n) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r2 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fill();
}
function heartPath(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.7, y - s * 1.2, x, y - s * 0.45);
  g.bezierCurveTo(x + s * 0.7, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
  g.closePath();
}

function charmPatch(g, x, y, id) {
  const ch = CHARMS[id];
  const col = "#" + ch.thread.toString(16).padStart(6, "0");
  g.fillStyle = "#4a3428";
  g.beginPath();
  g.arc(x, y, 27, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = col;
  g.setLineDash([5, 4]);
  g.lineWidth = 2.5;
  g.beginPath();
  g.arc(x, y, 23, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.save();
  g.translate(x, y);
  g.fillStyle = col;
  g.strokeStyle = col;
  (GLYPH[id] || GLYPH.glowing)(g);
  g.restore();
}

function wrapText(g, text, x, y, maxW, lineH, maxLines) {
  const words = text.split(" ");
  let line = "",
    n = 0;
  for (const w of words) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width > maxW && line) {
      g.fillText(line, x, y + n * lineH);
      line = w;
      if (++n >= maxLines) return;
    } else line = t;
  }
  if (line) g.fillText(line, x, y + n * lineH);
}

// The strike star and the heart, big enough to read from the seat. A number above the printed one turns
// green, one below it (a wounded heart, a chilled strike) turns red, so a changed card reads at a glance.
function statBadge(g, x, y, value, kind, printed) {
  if (kind === "heart") {
    g.fillStyle = "#c8404f";
    heartPath(g, x, y + 6, 47);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
  } else {
    g.fillStyle = "#e8a93a";
    star(g, x, y, 60, 38, 7);
    g.strokeStyle = INK;
    g.lineWidth = 4;
    g.stroke();
  }
  g.fillStyle = value > printed ? "#c4ff94" : value < printed ? "#ffb2a2" : "#fffaf0";
  g.font = `600 64px ${FONT_NUM}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = 8;
  g.strokeStyle = INK;
  g.strokeText(String(value), x, y + 5);
  g.fillText(String(value), x, y + 5);
}

/**
 * Paint a card face. card: a duel instance or { id }. opts: { night, strike, heart } (live numbers), portrait
 * (draw the figure's portrait in the art window).
 * Returns the canvas (created once per target and repainted in place).
 */
export function paintCardFace(canvas, card, opts = {}) {
  const def = CARDS[card.id];
  const g = canvas.getContext("2d");
  const rand = rng(hashStr(def.id) + (card.uid || 0) * 13);
  const look = LAND_LOOK[def.land] || LAND_LOOK.neutral;
  const ink = RARITY_INK[def.rarity] || RARITY_INK.common;
  g.clearRect(0, 0, FACE_W, FACE_H);
  paper(g, rand, card.told ? "#fbefd2" : null);
  frame(g, ink, def.rarity === "rare");
  landBackdrop(g, look, def.land, rand, !!opts.night);
  // away from the table (reader, shops, deck lists) the face carries a portrait of its figure; on the table the
  // little 3D figure stands in the art window instead
  const portrait = opts.portrait && figurePortrait(def.model);
  if (portrait) {
    const { x, y, w, h } = ART;
    const s = h * 1.12;
    g.save();
    roundRect(g, x, y, w, h, 14);
    g.clip();
    g.drawImage(portrait, x + w / 2 - s / 2, y + h * 1.1 - s, s, s);
    g.restore();
  }
  banner(g, def.name, look, ink);
  costBadge(g, card.cost || def.cost);
  // charms row
  const charms = card.charms || def.charms;
  let cy = 452;
  g.textAlign = "left";
  g.textBaseline = "middle";
  charms.slice(0, 2).forEach((id, i) => {
    const x = 70 + i * 214;
    charmPatch(g, x, cy, id);
    g.fillStyle = INK;
    g.font = `30px ${FONT_NAME}`;
    g.fillText(CHARMS[id].name, x + 36, cy + 2);
  });
  // rules text (one charm card: show its rule; otherwise the card's own line in italics)
  const textY = charms.length ? 512 : 470;
  g.fillStyle = INK;
  g.textAlign = "center";
  g.textBaseline = "top";
  const rule = def.special ? def.text : charms.length === 1 ? CHARMS[charms[0]].text : def.text;
  g.font = def.special || charms.length === 1 ? `27px ${FONT_TEXT}` : `italic 27px ${FONT_NAME}`;
  wrapText(g, rule || "", FACE_W / 2, textY, FACE_W - 180, 31, 3);
  // land seal between the stats
  g.fillStyle = look.seal;
  g.beginPath();
  g.arc(FACE_W / 2, FACE_H - 70, 16, 0, Math.PI * 2);
  g.fill();
  g.save();
  g.translate(FACE_W / 2, FACE_H - 70);
  g.scale(0.75, 0.75);
  g.fillStyle = g.strokeStyle = "#fffaf0";
  (def.land === "snowRidge" ? GLYPH.frostbite : def.land === "blossomMeadow" ? GLYPH.pollen : GLYPH.lamplighter)(g);
  g.restore();
  // stats
  const strike = opts.strike ?? card.strike ?? def.strike;
  const heart = opts.heart ?? card.heart ?? def.heart;
  statBadge(g, 84, FACE_H - 80, strike, "strike", def.strike);
  statBadge(g, FACE_W - 84, FACE_H - 86, heart, "heart", def.heart);
  return canvas;
}

/** The back of every card: deep plum cloth with a gold-stitched lantern. */
export function paintCardBack(canvas) {
  const g = canvas.getContext("2d");
  const grd = g.createLinearGradient(0, 0, 0, FACE_H);
  grd.addColorStop(0, "#4a2a52");
  grd.addColorStop(1, "#2e1a36");
  g.fillStyle = grd;
  g.fillRect(0, 0, FACE_W, FACE_H);
  const rand = rng(77);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = rand() < 0.5 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.06)";
    g.fillRect(rand() * FACE_W, rand() * FACE_H, 2, 2);
  }
  g.strokeStyle = "#d9a24a";
  g.setLineDash([10, 7]);
  g.lineWidth = 4;
  roundRect(g, 30, 30, FACE_W - 60, FACE_H - 60, 24);
  g.stroke();
  g.setLineDash([]);
  g.save();
  g.translate(FACE_W / 2, FACE_H / 2);
  g.fillStyle = "#e9b85a";
  g.fillRect(-46, -70, 92, 130);
  g.fillStyle = "#4a2a52";
  g.fillRect(-34, -56, 68, 102);
  flame(g, 0, 0, 34, "#ffcf6a");
  g.fillStyle = "#e9b85a";
  g.fillRect(-60, -86, 120, 18);
  g.fillRect(-56, 60, 112, 16);
  g.beginPath();
  g.arc(0, -110, 22, Math.PI, 0);
  g.lineWidth = 8;
  g.strokeStyle = "#e9b85a";
  g.stroke();
  g.restore();
  return canvas;
}
