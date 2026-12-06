// The duel pieces on the table, carved and painted like the folk (src/art/toy-kit.js): the Keeper's four lamps
// (turned walnut bases, brass cages, painted roofs), the Wick's candle saucer, the sun-and-moon dial, the deck box,
// the brass Glow dish, the clay hearth brazier, the Keeper's own lantern and the frame of the puppet screen.
// Pieces that never move are carved into one toy for the whole board; the parts that turn, rise or change colour
// (a lamp's cage, the dial's disc, the screen) get toys of their own.
import { torus } from "../engine/geometry.js";
import { turned, knob, flatCut, smoothProfile, place, tint, dotBand, TAU } from "../art/toy-kit.js";

const WALNUT = 0x5e3c26,
  BRASS = 0xd9a24a,
  CREAM = "#f3e6c8";

/** A rounded rectangle outline (w by h, corner radius r) for flat-cut boards and lids. */
export function roundRect(w, h, r) {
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

/** A painted band of dots round a turned part (a rim, a lip). */
function dotted(toy, g, base, dot, n, y = 0.5) {
  g.setColor(0xffffff);
  return toy.paintTurned(g, 256, 32, (ctx, W, H) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, W, H);
    dotBand(ctx, W, H * y, n, H * 0.09, dot);
  });
}

// ---------- the Keeper's lamps ----------
/** The glass chimney of a lamp (an open turned tube; drawn with the lamp's own see-through glass). */
export function lampGlass() {
  return turned(
    smoothProfile(
      [
        [0.24, 0.17],
        [0.33, 0.3],
        [0.37, 0.6],
        [0.32, 0.92],
        [0.26, 1.02],
      ],
      3,
    ),
    22,
  );
}

/** The still parts of a lamp at (x, z), scale s: turned walnut base, the wick holder, the painted roof. */
export function carveLampBody(toy, x, z, s, roof) {
  const at = { x, z, s };
  const base = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.46, 0],
        [0.49, 0.05],
        [0.44, 0.1],
        [0.38, 0.13],
        [0.33, 0.18],
        [0.001, 0.18],
      ],
      2,
    ),
    24,
  );
  toy.add("bare", place(base, at), WALNUT);
  toy.add(
    "bare",
    place(
      turned(
        [
          [0.045, 0.18],
          [0.04, 0.36],
        ],
        8,
      ),
      at,
    ),
    0x2e2a26,
  );
  const cap = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.47, 0],
        [0.5, 0.04],
        [0.38, 0.15],
        [0.2, 0.28],
        [0.07, 0.4],
        [0.001, 0.44],
      ],
      2,
    ),
    24,
  );
  dotted(toy, cap, roof, CREAM, 14, 0.78);
  toy.add("paint", place(place(cap, { y: 1.02 }), at), null);
  toy.add("bare", place(knob(0.075, 0.09, 0.075), { x, y: (1.5 + 0.02) * s, z, s }), WALNUT);
}

/** The brass of a lamp (its own toy: a dark lamp's brass goes tarnished and grey). Lamp-local coordinates. */
export function carveLampCage(toy) {
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + Math.PI / 4;
    toy.add(
      "brass",
      place(
        turned(
          [
            [0.028, 0.16],
            [0.028, 1.04],
          ],
          6,
        ),
        { x: Math.cos(a) * 0.38, z: Math.sin(a) * 0.38 },
      ),
      BRASS,
    );
  }
  toy.add("brass", place(torus(0.5, 0.06, 6, 28), { y: 0.2, rx: Math.PI / 2, s: 0.8 }), BRASS);
  toy.add("brass", place(torus(0.5, 0.06, 6, 28), { y: 1.0, rx: Math.PI / 2, s: 0.8 }), BRASS);
  toy.add("brass", place(torus(0.5, 0.16, 8, 20), { y: 1.62, s: 0.3 }), BRASS);
}

// ---------- the Wick's candle saucer ----------
export function carveCandleSaucer(toy, x, z) {
  const dish = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.86, 0],
        [0.97, 0.06],
        [0.95, 0.14],
        [0.88, 0.16],
        [0.001, 0.16],
      ],
      2,
    ),
    28,
  );
  dotted(toy, dish, "#7a5232", CREAM, 18, 0.4);
  toy.add("paint", place(dish, { x, z }), null);
  // a carved finger loop on the side
  toy.add("bare", place(torus(0.5, 0.2, 8, 18), { x: x + 1.08, y: 0.1, z, rx: Math.PI / 2, s: 0.38 }), 0x7a5232);
}

// ---------- the sun-and-moon dial ----------
/** The dial's still plinth with brass studs and the pointer fixed towards the Keeper. */
export function carveDialBase(toy, x, z) {
  const plinth = turned(
    smoothProfile(
      [
        [0.001, 0],
        [1.26, 0],
        [1.3, 0.06],
        [1.24, 0.22],
        [1.16, 0.29],
        [0.001, 0.29],
      ],
      2,
    ),
    36,
  );
  toy.add("bare", place(plinth, { x, z }), 0x6a4630);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + Math.PI / 6;
    toy.add(
      "brass",
      place(knob(0.08, 0.05, 0.08, 10, 6), { x: x + Math.cos(a) * 1.18, y: 0.3, z: z + Math.sin(a) * 1.18 }),
      BRASS,
    );
  }
  const hand = flatCut(
    [
      [-0.2, 0],
      [0.2, 0],
      [0.06, 0.62],
      [0, 0.72],
      [-0.06, 0.62],
    ],
    0.05,
    { bevel: 0.015 },
  );
  toy.add("brass", place(hand, { x, y: 0.4, z: z + 0.42, rx: Math.PI / 2 }), BRASS);
  toy.add("brass", place(knob(0.16, 0.08, 0.16, 14, 8), { x, y: 0.42, z }), BRASS);
}

/** The turning disc, painted half day (gold with rays) and half night (indigo with stars); disc-local coordinates. */
export function carveDialDisc(toy) {
  const disc = turned(
    smoothProfile(
      [
        [0.001, 0],
        [1.04, 0],
        [1.06, 0.03],
        [1.02, 0.07],
        [0.001, 0.07],
      ],
      2,
    ),
    40,
  );
  disc.setColor(0x6a4630);
  toy.add(
    "paint",
    toy.paintFacing(disc, [0, 1, 0], [-1.08, -1.08, 1.08, 1.08], 120, (ctx, W, H, toPx) => {
      // toPx(a, b): a along +x, b along -z (looking down)
      const [cx, cy] = toPx(0, 0);
      const r = W / 2;
      ctx.fillStyle = "#f0c060";
      ctx.beginPath();
      const [sx, sy] = toPx(0, -0.62);
      // the day half is the half round the sun
      const ang = Math.atan2(sy - cy, sx - cx);
      ctx.arc(cx, cy, r, ang - Math.PI / 2, ang + Math.PI / 2);
      ctx.fill();
      ctx.fillStyle = "#2b2f5e";
      ctx.beginPath();
      ctx.arc(cx, cy, r, ang + Math.PI / 2, ang + Math.PI * 1.5);
      ctx.fill();
      // sun rays and stars
      ctx.strokeStyle = "#e0903a";
      ctx.lineWidth = 3;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * TAU;
        ctx.beginPath();
        ctx.moveTo(sx + Math.cos(a) * r * 0.36, sy + Math.sin(a) * r * 0.36);
        ctx.lineTo(sx + Math.cos(a) * r * 0.5, sy + Math.sin(a) * r * 0.5);
        ctx.stroke();
      }
      ctx.fillStyle = "#f3e6c8";
      for (let k = 0; k < 9; k++) {
        const a = ang + Math.PI * (0.62 + (k / 9) * 0.76),
          d = r * (0.3 + ((k * 37) % 5) * 0.12);
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, k % 3 ? 2 : 3.5, 0, TAU);
        ctx.fill();
      }
      // a cream ring and the six notches of the turn
      ctx.strokeStyle = CREAM;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.94, 0, TAU);
      ctx.stroke();
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + ang + Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82);
        ctx.lineTo(cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
        ctx.stroke();
      }
    }),
    null,
  );
  // a carved sun that glows, and a pale moon with an indigo bite out of it
  toy.add("glow", place(knob(0.24, 0.08, 0.24, 18, 8), { y: 0.08, z: 0.62 }), 0xffc860);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    toy.add(
      "glow",
      place(knob(0.06, 0.04, 0.1, 8, 5), { x: Math.cos(a) * 0.34, y: 0.08, z: 0.62 + Math.sin(a) * 0.34, ry: -a }),
      0xffb850,
    );
  }
  toy.add("paint", place(knob(0.24, 0.08, 0.24, 18, 8), { y: 0.08, z: -0.62 }), 0xe8ecff);
  toy.add("paint", place(knob(0.2, 0.09, 0.2, 16, 8), { x: 0.13, y: 0.1, z: -0.68 }), 0x2b2f5e);
}

// ---------- the deck box, the Glow dish, the hearth brazier ----------
/** The deck box's carcass (deck-local coordinates): a walnut box with a painted border and a brass latch. */
export function carveDeckBox(toy, w, d) {
  const box = flatCut(roundRect(w, d, 0.18), 0.6, { bevel: 0.05 });
  box.setColor(0x7a5232);
  toy.paintCut(box, 128, 160, (ctx, W, H) => {
    ctx.fillStyle = "#7a5232";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#d9a24a";
    ctx.lineWidth = 3;
    ctx.strokeRect(9, 9, W - 18, H - 18);
    ctx.fillStyle = "#e9c66a";
    for (const [x, y] of [
      [14, 14],
      [W - 14, 14],
      [14, H - 14],
      [W - 14, H - 14],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, TAU);
      ctx.fill();
    }
  });
  toy.add("paint", place(box, { rx: -Math.PI / 2 }), null);
  // the hollow where the cards lie
  toy.add("bare", place(flatCut(roundRect(w - 0.24, d - 0.24, 0.1), 0.04), { rx: -Math.PI / 2, y: 0.57 }), 0x3e2616);
  toy.add("brass", place(flatCut(roundRect(0.4, 0.26, 0.06), 0.05), { y: 0.36, z: d / 2 + 0.01 }), BRASS);
}

/** The deck: 24 card backs stacked a little askew (unit: the full deck; scale y by count / 24). */
export function carveDeckPile(toy, w, d, n = 24) {
  for (let k = 0; k < n; k++) {
    const c = flatCut(roundRect(w, d, 0.1), 0.032, { bevel: 0.008, steps: 1 });
    tint(c, () => (k % 2 ? 0x4a2a52 : 0x5a3462));
    toy.add("paint", place(c, { rx: -Math.PI / 2, y: k * 0.035, ry: Math.sin(k * 2.3) * 0.03 }), null);
  }
}

export function carveDish(toy, x, z) {
  const bowl = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.5, 0],
        [0.72, 0.06],
        [0.84, 0.18],
        [0.86, 0.24],
        [0.78, 0.22],
        [0.6, 0.13],
        [0.001, 0.12],
      ],
      3,
    ),
    32,
  );
  toy.add("brass", place(bowl, { x, z }), 0xc8913f);
  for (let k = 0; k < 2; k++)
    toy.add(
      "brass",
      place(torus(0.5, 0.18, 8, 16), { x: x + (k ? 0.92 : -0.92), y: 0.2, z, ry: Math.PI / 2, s: 0.32 }),
      0xc8913f,
    );
}

export function carveHearth(toy, x, z) {
  const pot = turned(
    smoothProfile(
      [
        [0.001, 0.08],
        [0.5, 0.08],
        [0.7, 0.24],
        [0.78, 0.42],
        [0.76, 0.52],
        [0.66, 0.54],
      ],
      3,
    ),
    30,
  );
  pot.setColor(0xffffff);
  toy.paintTurned(pot, 192, 48, (ctx, W, H) => {
    ctx.fillStyle = "#9a5236";
    ctx.fillRect(0, 0, W, H);
    // a cream band and a painted zigzag
    ctx.fillStyle = "#e9d2a8";
    ctx.fillRect(0, H * 0.16, W, H * 0.06);
    ctx.strokeStyle = "#e9d2a8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i <= 24; i++) ctx.lineTo((i / 24) * W, H * (i % 2 ? 0.34 : 0.52));
    ctx.stroke();
  });
  toy.add("paint", place(pot, { x, z }), null);
  // the bed of ash the coals lie on
  toy.add("bare", place(knob(0.64, 0.05, 0.64, 22, 6), { x, y: 0.535, z }), 0x2e2420);
  for (let k = 0; k < 3; k++)
    toy.add(
      "bare",
      place(knob(0.16, 0.1, 0.16, 10, 6), { x: x + Math.cos(k * 2.1) * 0.5, y: 0.06, z: z + Math.sin(k * 2.1) * 0.5 }),
      0x5a2a1c,
    );
}

// ---------- the Keeper's lantern and the puppet screen ----------
/** The Keeper's own lantern (lantern-local coordinates): turned base, brass frame, painted roof, carry ring. */
export function carveKeeperLantern(toy) {
  toy.add(
    "bare",
    turned(
      smoothProfile(
        [
          [0.001, 0],
          [0.6, 0],
          [0.62, 0.06],
          [0.54, 0.12],
          [0.5, 0.18],
          [0.001, 0.18],
        ],
        2,
      ),
      24,
    ),
    WALNUT,
  );
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + Math.PI / 4;
    toy.add(
      "brass",
      place(
        turned(
          [
            [0.045, 0.16],
            [0.045, 1.5],
          ],
          8,
        ),
        { x: Math.cos(a) * 0.46, z: Math.sin(a) * 0.46 },
      ),
      0x8a6a3a,
    );
  }
  const roof = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.66, 0],
        [0.7, 0.05],
        [0.5, 0.2],
        [0.26, 0.38],
        [0.1, 0.52],
        [0.001, 0.56],
      ],
      2,
    ),
    24,
  );
  dotted(toy, roof, "#3a3036", "#d9a24a", 16, 0.8);
  toy.add("paint", place(roof, { y: 1.48 }), null);
  toy.add("brass", place(torus(0.5, 0.14, 8, 20), { y: 2.2, s: 0.42 }), BRASS);
  toy.add("brass", place(knob(0.08), { y: 2.05 }), BRASS);
}

export function lanternGlass() {
  return turned(
    smoothProfile(
      [
        [0.34, 0.17],
        [0.42, 0.4],
        [0.44, 0.85],
        [0.4, 1.3],
        [0.34, 1.48],
      ],
      3,
    ),
    22,
  );
}

/** The puppet screen's carved frame (screen-local): turned posts with finials, rails with painted lanterns. */
export function carveScreenFrame(toy, laneX) {
  for (let k = 0; k < 5; k++) {
    const x = laneX[0] - 1.15 + k * 2.3;
    const post = turned(
      smoothProfile(
        [
          [0.1, 0],
          [0.08, 0.1],
          [0.065, 0.3],
          [0.065, 1.5],
          [0.09, 1.62],
          [0.065, 1.72],
        ],
        2,
      ),
      12,
    );
    toy.add("bare", place(post, { x, z: 0.06 }), 0x4a2e1c);
    toy.add("bare", place(knob(0.11, 0.13, 0.11, 12, 8), { x, y: 1.84, z: 0.06 }), 0x4a2e1c);
  }
  for (const x of laneX) {
    for (const [y, h] of [
      [1.62, 0.12],
      [0.08, 0.1],
    ]) {
      const rail = flatCut(roundRect(2.24, h, 0.03), 0.1, { bevel: 0.02 });
      rail.setColor(0x5a3a24);
      if (y > 1)
        toy.paintCut(rail, 128, 8, (ctx, W, H) => {
          ctx.fillStyle = "#5a3a24";
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "#d9a24a";
          for (let i = 0; i < 5; i++) ctx.fillRect(((i + 0.5) / 5) * W - 2, 1, 4, H - 2);
        });
      toy.add("paint", place(rail, { x, y, z: 0.0 }), null);
    }
  }
}
