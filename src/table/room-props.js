// The tent's furniture and props, carved and painted like the folk (src/art/toy-kit.js): turned tent posts and
// table legs, shelves on scroll brackets with firefly jars, painted books and little wooden toys, the hanging
// lantern, the land's own dressing inside, and a toy-theatre landscape outside the flap (lollipop orchard trees
// and painted hills, or tiered pines and a cut-out mountain). Everything here is static and is carved into one
// toy per room, so a phone draws the whole tent's props in a handful of meshes.
import { tube } from "../engine/sculpt.js";
import { torus } from "../engine/geometry.js";
import { turned, knob, flatCut, smoothProfile, smoothOutline, place, tint, flower, TAU } from "../art/toy-kit.js";

const WOOD_DARK = 0x5a3a24;

/** A turned post: a plinth, a shaft with carved bead rings, and a round finial. */
function post(toy, x, z, y0, y1, r, color = WOOD_DARK) {
  const H = y1 - y0;
  const prof = [
    [r * 1.5, 0],
    [r * 1.5, H * 0.03],
    [r * 1.15, H * 0.05],
    [r, H * 0.08],
  ];
  for (const t of [0.3, 0.62]) prof.push([r, H * t - 0.1], [r * 1.28, H * t], [r, H * t + 0.1]);
  prof.push([r * 0.92, H * 0.94], [r * 1.25, H * 0.96], [r * 0.7, H * 0.98], [r * 0.95, H], [0.001, H + r * 0.9]);
  toy.add("bare", place(turned(prof, 12), { x, y: y0, z }), color);
}

/** A board on two carved scroll brackets. */
function shelf(toy, x, y, z, w) {
  toy.add(
    "bare",
    place(
      flatCut(
        [
          [-w / 2, -0.15],
          [w / 2, -0.15],
          [w / 2, 0.15],
          [-w / 2, 0.15],
        ],
        1.2,
        { bevel: 0.06 },
      ),
      { x, y, z, rx: 0 },
    ),
    0x6a4630,
  );
  const scroll = smoothOutline(
    [
      [0, 0],
      [0.9, 0],
      [0.75, -0.2],
      [0.35, -0.35],
      [0.12, -0.75],
      [0, -0.9],
    ],
    4,
  );
  for (const s of [-1, 1])
    toy.add(
      "bare",
      place(flatCut(scroll, 0.18, { bevel: 0.04 }), {
        x: x + s * (w / 2 - 0.6),
        y: y - 0.15,
        z: z - 0.6,
        ry: -Math.PI / 2,
      }),
      0x5e3e28,
    );
}

/** A firefly jar: a lit body under a brass lid, with a painted paper label tied round it. */
function jar(toy, x, y, z, glowCol, label, rnd) {
  const h = 0.8 + rnd() * 0.25,
    r = 0.28 + rnd() * 0.04;
  toy.add(
    "glow",
    place(
      turned(
        smoothProfile(
          [
            [r * 0.9, 0],
            [r, 0.08],
            [r, h * 0.8],
            [r * 0.7, h * 0.92],
            [r * 0.6, h],
          ],
          2,
        ),
        16,
      ),
      { x, y, z },
    ),
    glowCol,
  );
  toy.add(
    "brass",
    place(
      turned(
        smoothProfile(
          [
            [r * 0.68, 0],
            [r * 0.72, 0.05],
            [r * 0.66, 0.12],
            [0.001, 0.14],
          ],
          2,
        ),
        16,
      ),
      { x, y: y + h, z },
    ),
    0xb8863a,
  );
  const band = turned(
    [
      [r * 1.04, 0],
      [r * 1.04, h * 0.3],
    ],
    16,
  );
  band.setColor(label);
  toy.add("paint", place(band, { x, y: y + h * 0.3, z }), null);
}

/** A row of painted books leaning together. */
function book(toy, x, y, z, color, tall, lean) {
  const g = flatCut(
    [
      [-0.17, 0],
      [0.17, 0],
      [0.17, tall],
      [-0.17, tall],
    ],
    0.85,
    { bevel: 0.04 },
  );
  g.setColor(color);
  toy.paintCut(g, 12, 40, (ctx, W, H) => {
    ctx.fillStyle = "#e0ab4a";
    ctx.fillRect(0, H * 0.12, W, 2);
    ctx.fillRect(0, H * 0.84, W, 2);
    ctx.fillStyle = "rgba(255,240,210,0.7)";
    ctx.fillRect(W * 0.25, H * 0.35, W * 0.5, H * 0.25);
  });
  place(g, { ry: Math.PI / 2, rz: lean });
  toy.add("paint", place(g, { x, y, z }), null);
}

/** A little spinning top and a toy boat, the Keeper's keepsakes on a shelf. */
function keepsakes(toy, x, y, z) {
  const top = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.2, 0.15],
        [0.28, 0.28],
        [0.18, 0.38],
        [0.05, 0.42],
        [0.04, 0.6],
        [0.001, 0.62],
      ],
      3,
    ),
    20,
  );
  tint(top, (px, py) => (py < 0.22 ? 0xc8403a : py < 0.34 ? 0xf2e6cf : 0x3a6a8a));
  toy.add("paint", place(top, { x, y, z }), null);
  const hull = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.14, 0.1],
        [0.18, 0.5],
        [0.1, 0.8],
        [0.001, 0.9],
      ],
      3,
    ),
    12,
  );
  place(hull, { rz: -Math.PI / 2, sy: 1, sz: 0.6 });
  tint(hull, (px, py) => (py > 0.08 ? 0xc89a5a : 0x3a6a8a));
  toy.add("paint", place(hull, { x: x + 0.6, y: y + 0.14, z }), null);
  toy.add(
    "bare",
    place(
      turned(
        [
          [0.02, 0],
          [0.02, 0.6],
        ],
        6,
      ),
      { x: x + 1.05, y: y + 0.2, z },
    ),
    0x7a5234,
  );
  toy.add(
    "paint",
    place(
      flatCut(
        [
          [0, 0],
          [0.3, 0.05],
          [0.0, 0.45],
        ],
        0.02,
        { bevel: 0.006 },
      ),
      { x: x + 1.07, y: y + 0.32, z },
    ),
    0xf6ecd8,
  );
}

/** The carved props of one room, in tent space (the table top is y = 0, the Keeper sits at +z). */
export function carveRoom(toy, land, rnd, FLAP) {
  // tent posts and the table's turned legs
  for (const side of [-1, 1]) {
    post(toy, side * 12.6, -15.6, -4.4, 9, 0.35);
    post(toy, side * 12.6, 8, -4.4, 9, 0.35);
  }
  for (const [x, z] of [
    [-7.6, -5.8],
    [7.6, -5.8],
    [-7.6, 5.4],
    [7.6, 5.4],
  ]) {
    const leg = turned(
      smoothProfile(
        [
          [0.42, 0],
          [0.38, 0.3],
          [0.3, 0.8],
          [0.48, 1.4],
          [0.32, 2.0],
          [0.36, 3.2],
          [0.5, 3.5],
          [0.5, 3.9],
        ],
        3,
      ),
      14,
    );
    toy.add("bare", place(leg, { x, y: -4.4, z }), 0x5e3a22);
  }
  // shelves with firefly jars, painted books and keepsakes
  const GLOWS = [0x9cff7a, 0xffc85a, 0x9ad8ff, 0xffa0c8];
  const LABELS = [0xf2e6cf, 0xe8d0a0, 0xf6ecd8];
  [
    [-10.5, 1.2],
    [4.5, 1.6],
    [8.8, 3.8],
  ].forEach(([sx, sy], k) => {
    shelf(toy, sx, sy, -15.8, 4.6);
    let x = sx - 2.0;
    for (let i = 0; i < 5; i++) {
      const kind = rnd();
      if (k === 1 && i === 3) {
        keepsakes(toy, x, sy + 0.15, -15.7);
        x += 1.4;
        continue;
      }
      if (kind < 0.45) {
        for (let b = 0; b < 2; b++) {
          book(
            toy,
            x,
            sy + 0.15,
            -15.8,
            [0x7a2f2a, 0x2f4a6a, 0x5a6a2a, 0x8a6a2a][(i + b) % 4],
            1.1 + rnd() * 0.35,
            (rnd() - 0.5) * 0.12,
          );
          x += 0.36;
        }
        x += 0.2;
      } else {
        jar(toy, x + 0.3, sy + 0.15, -15.7, GLOWS[(i + k) % 4], LABELS[i % 3], rnd);
        x += 0.85;
      }
    }
  });
  // the hanging lantern's frame is carved with the rig (see Room); here the land's own dressing inside the tent
  if (land === "blossomMeadow") meadowDressing(toy, rnd);
  else if (land === "snowRidge") ridgeDressing(toy);
  if (land === "snowRidge") ridgeOutside(toy, rnd, FLAP);
  else meadowOutside(toy, rnd, FLAP);
}

function meadowDressing(toy, rnd) {
  // blossom boughs hung from the ridge: carved branches heavy with flat-cut blossoms
  for (const [x0, x1] of [
    [-11.5, -1.5],
    [1.0, 11.5],
  ]) {
    const pts = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      pts.push([x0 + (x1 - x0) * t, 12.6 - Math.sin(t * Math.PI) * 0.9, -14 + Math.sin(t * 7) * 0.3]);
    }
    toy.add(
      "bare",
      tube(pts, (u) => 0.16 - u * 0.06, { segs: 8, steps: 4 }),
      0x6a4630,
    );
    for (let k = 0; k < 9; k++) {
      const p = pts[Math.min(6, Math.floor((k / 9) * 6.99))];
      const at = [p[0] + (rnd() - 0.5) * 1.2, p[1] - 0.3 - rnd() * 0.5, p[2] + (rnd() - 0.5) * 0.8 + 0.4];
      blossomFlat(toy, at, 0.32 + rnd() * 0.15, ["#ffb6d0", "#fff0f4", "#ff9ec4"][k % 3]);
    }
  }
  // a woven basket of apples by the table
  const basket = turned(
    smoothProfile(
      [
        [0.9, 0],
        [1.0, 0.2],
        [1.08, 1.0],
        [1.1, 1.3],
        [0.98, 1.36],
      ],
      3,
    ),
    28,
  );
  basket.setColor(0xa0743a);
  toy.paintTurned(basket, 192, 48, (ctx, W, H) => {
    ctx.strokeStyle = "#7a5228";
    ctx.lineWidth = 3;
    for (let r = 0; r < 6; r++)
      for (let c = 0; c < 16; c++) {
        const x = (c + (r % 2) * 0.5) * (W / 16),
          y = (r + 0.5) * (H / 6);
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 3);
        ctx.quadraticCurveTo(x, y + 3, x + 4, y - 3);
        ctx.stroke();
      }
  });
  toy.add("paint", place(basket, { x: 10.5, y: -4.3, z: -6 }), null);
  toy.add(
    "bare",
    tube(
      [
        [9.5, -3.0, -6],
        [10.5, -1.6, -6],
        [11.5, -3.0, -6],
      ],
      0.08,
      { segs: 8, steps: 6 },
    ),
    0x8a5a2a,
  );
  for (let k = 0; k < 7; k++) {
    const x = 10.15 + (k % 3) * 0.42,
      y = -2.85 + (k > 3 ? 0.35 : 0),
      z = -6.25 + (k % 2) * 0.5;
    toy.add("paint", place(knob(0.3, 0.27, 0.3), { x, y, z }), k % 3 ? 0xd84a3a : 0xe8c040);
    toy.add(
      "bare",
      place(
        turned(
          [
            [0.025, 0],
            [0.02, 0.14],
          ],
          6,
        ),
        { x, y: y + 0.24, z },
      ),
      0x5a3a22,
    );
  }
}

function ridgeDressing(toy) {
  // a painted chest under wool blankets
  const chest = flatCut(
    [
      [-1.5, -0.9],
      [1.5, -0.9],
      [1.5, 0.9],
      [-1.5, 0.9],
    ],
    2,
    { bevel: 0.1 },
  );
  chest.setColor(0x5a3a24);
  toy.paintCut(chest, 96, 56, (ctx, W, H) => {
    ctx.fillStyle = "#2f4a6a";
    ctx.fillRect(W * 0.08, H * 0.12, W * 0.84, H * 0.76);
    flower(ctx, W * 0.5, H * 0.5, 14, "#c8503a", "#f2c040");
    for (const x of [0.25, 0.75]) flower(ctx, W * x, H * 0.5, 9, "#f2e6cf", "#c8503a");
    ctx.strokeStyle = "#e0ab4a";
    ctx.lineWidth = 2;
    ctx.strokeRect(W * 0.08, H * 0.12, W * 0.84, H * 0.76);
  });
  toy.add("paint", place(chest, { x: 10.4, y: -3.4, z: -7 }), null);
  const blanket = (y, color, stripe, ry) => {
    const g = flatCut(
      [
        [-1.6, -0.2],
        [1.6, -0.2],
        [1.6, 0.2],
        [-1.6, 0.2],
      ],
      2.2,
      { bevel: 0.12 },
    );
    tint(g, (x) => (Math.floor((x + 1.6) * 2.2) % 3 === 0 ? stripe : color));
    toy.add("paint", place(g, { x: 10.4, y, z: -7, ry }), null);
  };
  blanket(-2.3, 0xc8d0e0, 0x6a8ac8, 0);
  blanket(-1.95, 0x8a3a3a, 0xf2e6cf, 0.15);
  // snowshoes on the wall: bent-wood frames with painted lacing
  for (const x of [6.5, 7.7]) {
    const shoe = flatCut(
      smoothOutline(
        Array.from({ length: 14 }, (_, i) => [Math.cos((i / 14) * TAU) * 0.45, Math.sin((i / 14) * TAU) * 0.85]),
        2,
      ),
      0.08,
      { bevel: 0.03 },
    );
    shoe.setColor(0x7a5232);
    toy.paintCut(shoe, 32, 56, (ctx, W, H) => {
      ctx.fillStyle = "#d8c8a8";
      ctx.beginPath();
      ctx.ellipse(W / 2, H / 2, W * 0.4, H * 0.42, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = "#7a5232";
      ctx.lineWidth = 1.5;
      for (let i = 1; i < 6; i++) {
        ctx.beginPath();
        ctx.moveTo(W * 0.1, (i / 6) * H);
        ctx.lineTo(W * 0.9, (i / 6) * H);
        ctx.moveTo((i / 6) * W, H * 0.1);
        ctx.lineTo((i / 6) * W, H * 0.9);
        ctx.stroke();
      }
    });
    toy.add("paint", place(shoe, { x, y: 7, z: -16.5, rz: x > 7 ? -0.15 : 0.15 }), null);
  }
  // a little iron stove with a glowing window and a stovepipe
  const stove = turned(
    smoothProfile(
      [
        [0.9, 0],
        [0.95, 0.2],
        [0.9, 0.4],
        [0.85, 2.2],
        [0.95, 2.4],
        [0.6, 2.6],
        [0.2, 2.7],
      ],
      3,
    ),
    18,
  );
  toy.add("brass", place(stove, { x: -11, y: -4.4, z: -9 }), 0x2a2a30);
  for (const s of [-1, 1])
    toy.add(
      "brass",
      place(
        turned(
          [
            [0.12, 0],
            [0.1, 0.3],
          ],
          8,
        ),
        { x: -11 + s * 0.55, y: -4.7, z: -9 + 0.4 },
      ),
      0x2a2a30,
    );
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.2, 0],
          [0.2, 10],
        ],
        10,
      ),
      { x: -11, y: -1.8, z: -9 },
    ),
    0x2a2a30,
  );
  toy.add(
    "glow",
    place(
      flatCut(
        smoothOutline(
          [
            [-0.4, -0.3],
            [0.4, -0.3],
            [0.4, 0.15],
            [0.0, 0.4],
            [-0.4, 0.15],
          ],
          3,
        ),
        0.1,
        { bevel: 0.03 },
      ),
      { x: -11, y: -3.3, z: -8.1 },
    ),
    0xff8a3a,
  );
}

/** A flat-cut five-petal blossom facing the Keeper, with a painted blush and a seed heart. */
function blossomFlat(toy, at, r, petal) {
  const out = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    const k = 0.62 + 0.38 * Math.abs(Math.cos(a * 2.5));
    out.push([Math.cos(a) * r * k, Math.sin(a) * r * k]);
  }
  const g = flatCut(out, r * 0.25, { bevel: r * 0.08 });
  g.setColor(0xffffff);
  toy.paintCut(g, 24, 24, (ctx, W, H) => {
    const gr = ctx.createRadialGradient(W / 2, H / 2, 1, W / 2, H / 2, W / 2);
    gr.addColorStop(0, "#fff4f8");
    gr.addColorStop(1, petal);
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, W, H);
  });
  toy.add("paint", place(g, { x: at[0], y: at[1], z: at[2], rz: at[0] }), null);
  toy.add("paint", place(knob(r * 0.25, r * 0.25, r * 0.15), { x: at[0], y: at[1], z: at[2] + r * 0.12 }), 0xf2c040);
}

// ---------- the land outside the flap, carved like a toy theatre's scenery ----------
function meadowOutside(toy, rnd, FLAP) {
  // painted hills cut from boards, in layers, the far ones paler
  const hill = (z, y, col, seed, w = 30) => {
    const pts = [[-w / 2, -3]];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push([-w / 2 + t * w, y + Math.sin(t * 5 + seed) * 0.9 + Math.sin(t * 11 + seed * 2) * 0.35]);
    }
    pts.push([w / 2, -3]);
    toy.add("paint", place(flatCut(smoothOutline(pts, 2), 0.3, { bevel: 0.08 }), { x: -7.2, y: -1.5, z }), col);
  };
  hill(-30.5, 3.2, 0xb8d89a, 1);
  hill(-28.5, 1.6, 0x8cc070, 4);
  hill(-26.5, 0.4, 0x6aa64a, 2);
  // lollipop orchard trees: turned trunks with round canopies painted with blossom dots
  for (let k = 0; k < 7; k++) {
    const x = FLAP[0] - 4 + k * 1.6 + rnd(),
      z = -20 - rnd() * 7,
      h = 3.6 + rnd() * 1.2,
      r = 1.4 + rnd() * 0.5;
    toy.add(
      "bare",
      place(
        turned(
          smoothProfile(
            [
              [0.32, 0],
              [0.24, 0.6],
              [0.2, h * 0.7],
              [0.16, h],
            ],
            2,
          ),
          10,
        ),
        { x, y: -4.4, z },
      ),
      0x6a4630,
    );
    const crown = place(knob(r, r * 0.92, r, 22, 14), { x, y: -4.4 + h + r * 0.6, z });
    crown.setColor([0xffb6d0, 0xffd6e4, 0xff9ec4][k % 3]);
    toy.add("paint", crown, null);
    for (let d = 0; d < 7; d++) {
      const a = d * 2.2 + k,
        e = -0.2 + (d % 3) * 0.35;
      toy.add(
        "paint",
        place(knob(0.16, 0.16, 0.08, 8, 6), {
          x: x + Math.cos(a) * r * Math.cos(e),
          y: -4.4 + h + r * 0.6 + Math.sin(e) * r * 0.9,
          z: z + Math.sin(a) * r * Math.cos(e),
        }),
        d % 2 ? 0xffffff : 0xf2c040,
      );
    }
  }
  // flat-cut grass tufts in the meadow
  for (let k = 0; k < 26; k++) {
    const tuft = flatCut(
      [
        [-0.3, 0],
        [-0.18, 0.5],
        [-0.08, 0.15],
        [0.0, 0.7],
        [0.08, 0.15],
        [0.2, 0.55],
        [0.3, 0],
      ],
      0.06,
      { bevel: 0.02 },
    );
    toy.add(
      "paint",
      place(tuft, { x: FLAP[0] - 5 + rnd() * 12, y: -4.35, z: -18 - rnd() * 9, ry: rnd() * 0.6 - 0.3 }),
      k % 2 ? 0x6aa64a : 0x7fb85a,
    );
  }
}

function ridgeOutside(toy, rnd, FLAP) {
  // a cut-out mountain with a painted snowcap, and a lower ridge in front
  const mount = flatCut(
    [
      [-14, -3],
      [-6, 5],
      [-3.5, 3.6],
      [0, 10],
      [3, 6.5],
      [5, 7.5],
      [14, -3],
    ],
    0.4,
    { bevel: 0.1 },
  );
  mount.setColor(0x9fb4d0);
  toy.paintCut(mount, 128, 64, (ctx, W, H) => {
    ctx.fillStyle = "#f6f8fb";
    ctx.beginPath();
    ctx.moveTo(W * 0.5, 0);
    ctx.lineTo(W * 0.42, H * 0.3);
    ctx.lineTo(W * 0.47, H * 0.27);
    ctx.lineTo(W * 0.5, H * 0.34);
    ctx.lineTo(W * 0.55, H * 0.26);
    ctx.lineTo(W * 0.6, H * 0.3);
    ctx.closePath();
    ctx.fill();
  });
  toy.add("paint", place(mount, { x: -4, y: -1.5, z: -30.5 }), null);
  const ridge = [[-15, -3]];
  for (let i = 0; i <= 10; i++) ridge.push([-15 + i * 3, 1.2 + Math.sin(i * 1.7) * 0.8]);
  ridge.push([15, -3]);
  toy.add("paint", place(flatCut(ridge, 0.3, { bevel: 0.08 }), { x: -7.2, y: -1.5, z: -27.5 }), 0xe8eef6);
  // tiered pines, turned like the toy trees of a winter market: dark green rings tipped with snow
  for (let k = 0; k < 8; k++) {
    const x = FLAP[0] - 4 + k * 1.5 + rnd(),
      z = -20 - rnd() * 8,
      h = 4 + rnd() * 2.5,
      r = 1.3 + rnd() * 0.4;
    const prof = [
      [0.25, 0],
      [0.25, 0.7],
    ];
    const tiers = 4;
    for (let t = 0; t < tiers; t++) {
      const y = 0.7 + (t / tiers) * (h - 0.7),
        rr = r * (1 - t / (tiers + 0.6));
      prof.push([rr, y], [rr * 0.45, y + (h - 0.7) / tiers]);
    }
    prof.push([0.001, h + 0.4]);
    const tree = turned(prof, 12);
    tint(tree, (px, py, pz) => {
      const local = py;
      const ring = Math.hypot(px, pz);
      if (local < 0.7) return 0x4a3424;
      return ring > 0.62 * r * (1 - ((local - 0.7) / (h - 0.7)) * 0.8) ? 0xf4f8ff : 0x2f5a4a;
    });
    toy.add("paint", place(tree, { x, y: -4.4, z }), null);
  }
  // snowdrifts
  for (let k = 0; k < 6; k++)
    toy.add(
      "paint",
      place(knob(1.2 + rnd(), 0.35, 0.8), { x: FLAP[0] - 3 + k * 2.2, y: -4.3, z: -19 - rnd() * 6 }),
      0xf4f8ff,
    );
}

/** The hanging lantern, carved: a brass cap and frame round lit glass panes (on its rig above the table). */
export function carveLantern(toy) {
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.06, 0],
          [0.06, 5],
        ],
        8,
      ),
      { y: 10.5, z: -1.4 },
    ),
    0x3a3036,
  );
  toy.add("brass", place(torus(0.5, 0.18, 8, 16), { y: 11.7, z: -1.4, s: 0.5 }), 0x3a3036);
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.75, -0.08],
          [1.05, -0.12],
          [1.2, 0.0],
          [0.6, 0.45],
          [0.001, 0.75],
        ],
        20,
      ),
      { y: 10.9, z: -1.4 },
    ),
    0x5a4a3a,
  );
  toy.add(
    "brass",
    place(
      turned(
        smoothProfile(
          [
            [0.95, 0],
            [1.0, 0.1],
            [0.9, 0.22],
          ],
          2,
        ),
        20,
      ),
      { y: 8.2, z: -1.4 },
    ),
    0x5a4a3a,
  );
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    toy.add(
      "brass",
      place(
        turned(
          [
            [0.05, 0],
            [0.05, 2.7],
          ],
          6,
        ),
        { x: Math.cos(a) * 0.82, y: 8.3, z: -1.4 + Math.sin(a) * 0.82 },
      ),
      0x5a4a3a,
    );
  }
}

/** The little music box on the shelf: a painted box, a lid that stands open, and a turned dancer that spins. */
export function carveMusicBox(shop, box, lid, dancer) {
  const b = shop.toy();
  const body = flatCut(
    [
      [-0.6, 0],
      [0.6, 0],
      [0.6, 0.6],
      [-0.6, 0.6],
    ],
    0.8,
    { bevel: 0.05 },
  );
  body.setColor(0x8a5232);
  b.paintCut(body, 64, 32, (ctx, W, H) => {
    ctx.fillStyle = "#6e3552";
    ctx.fillRect(W * 0.06, H * 0.14, W * 0.88, H * 0.72);
    flower(ctx, W * 0.3, H * 0.5, 8, "#ffd8e6");
    flower(ctx, W * 0.7, H * 0.5, 8, "#f6e2a0");
  });
  b.add("paint", body, null);
  b.add(
    "brass",
    place(
      turned(
        [
          [0.04, 0],
          [0.04, 0.2],
        ],
        8,
      ),
      { x: 0.7, y: 0.3, rz: -Math.PI / 2 },
    ),
    0xd9a441,
  );
  b.add("brass", place(knob(0.07, 0.05, 0.05), { x: 0.9, y: 0.3 }), 0xd9a441);
  shop.dress(b, box);
  const l = shop.toy();
  const top = flatCut(
    [
      [-0.62, -0.42],
      [0.62, -0.42],
      [0.62, 0.42],
      [-0.62, 0.42],
    ],
    0.12,
    { bevel: 0.03 },
  );
  top.setColor(0x9a6242);
  l.paintCut(top, 64, 44, (ctx, W, H) => {
    ctx.strokeStyle = "#e0ab4a";
    ctx.lineWidth = 2;
    ctx.strokeRect(5, 5, W - 10, H - 10);
    flower(ctx, W / 2, H / 2, 10, "#ffb6d0");
  });
  l.add("paint", place(top, { y: 0.05, z: 0.4, rx: Math.PI / 2 }), null);
  shop.dress(l, lid);
  const d = shop.toy();
  const skirt = turned(
    smoothProfile(
      [
        [0.001, 0],
        [0.24, 0.02],
        [0.16, 0.16],
        [0.07, 0.3],
        [0.001, 0.32],
      ],
      3,
    ),
    16,
  );
  tint(skirt, (x, y) => (y < 0.06 ? 0xffffff : 0xffb6d0));
  d.add("paint", skirt, null);
  d.add("paint", place(knob(0.07), { y: 0.38 }), 0xf2d6be);
  d.add("paint", place(knob(0.05, 0.03, 0.05), { y: 0.45 }), 0x6a4426);
  shop.dress(d, dancer);
}
