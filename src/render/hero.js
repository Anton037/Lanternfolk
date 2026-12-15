// The hero as a folded paper puppet: Fox, Crane and Hare are each built from origami facets on hinged parts, and
// every pose is animated from the game state (run cycles, jumps, attacks, glide, crouch-charge, the fan, the slip
// flat into the page, hurt, and the refold between forms).
import * as THREE from "three";
import { part, creatureMat, damp, clamp } from "./origami.js";
import { paperMat, glow, card } from "./paper.js";
import { C } from "../game/hero.js";
import { cellAt } from "../game/world.js";

const TAU = Math.PI * 2;
const PAL = {
  fox: {
    l: "#f39a4a",
    m: "#de7430",
    d: "#b65622",
    cream: "#fff1dc",
    creamD: "#ecd7bb",
    ink: "#2b1b16",
    ear: "#6b2f22",
  },
  crane: {
    l: "#8fd0c9",
    m: "#64b3ae",
    d: "#3f8a8a",
    w: "#fbf6ea",
    wD: "#e5dccb",
    beak: "#f2bd52",
    crest: "#d9503f",
    ink: "#1f2a2c",
  },
  hare: { l: "#d9c8ea", m: "#bba5d3", d: "#9580b1", cream: "#fbf3ff", pink: "#f3b3c4", ink: "#2b2238" },
};

// ---------- Fox: a small upright fox with a big plume tail ----------
function buildFox(mat) {
  const P = PAL.fox;
  const root = new THREE.Group();
  const legs = [];
  const leg = (x, z, far) =>
    part(
      [
        {
          p: [
            [-0.06, 0.02],
            [0.06, 0.02],
            [0.05, -0.24],
            [-0.05, -0.24],
          ],
          c: far ? P.d : P.m,
        },
        {
          p: [
            [-0.055, -0.2],
            [0.07, -0.2],
            [0.08, -0.3],
            [-0.06, -0.3],
          ],
          c: P.ink,
        },
      ],
      mat,
      { px: x, py: 0.3, pz: z },
    );
  for (const [x, z, far] of [
    [0.12, -0.09, 1],
    [-0.12, -0.09, 1],
    [0.12, 0.09, 0],
    [-0.12, 0.09, 0],
  ]) {
    const l = leg(x, z, far);
    legs.push(l);
    root.add(l);
  }
  const body = part(
    [
      {
        p: [
          [-0.25, 0],
          [0.21, 0],
          [0.27, 0.3],
          [0.02, 0.2],
        ],
        c: P.d,
      },
      {
        p: [
          [-0.25, 0],
          [0.02, 0.2],
          [-0.21, 0.4],
        ],
        c: P.m,
      },
      {
        p: [
          [-0.21, 0.4],
          [0.02, 0.2],
          [0.27, 0.3],
          [0.02, 0.5],
        ],
        c: P.l,
      },
      {
        p: [
          [0.08, 0.04],
          [0.22, 0.04],
          [0.28, 0.3],
          [0.14, 0.38],
          [0.08, 0.2],
        ],
        c: P.cream,
      },
    ],
    mat,
    { px: 0, py: 0.28 },
  );
  root.add(body);
  const tail = part(
    [
      {
        p: [
          [0, 0],
          [-0.36, 0.02],
          [-0.44, 0.3],
        ],
        c: P.l,
      },
      {
        p: [
          [0, 0],
          [-0.44, 0.3],
          [-0.12, 0.24],
        ],
        c: P.d,
      },
      {
        p: [
          [-0.36, 0.02],
          [-0.62, 0.38],
          [-0.44, 0.3],
        ],
        c: P.cream,
      },
      {
        p: [
          [-0.44, 0.3],
          [-0.62, 0.38],
          [-0.4, 0.48],
        ],
        c: P.creamD,
      },
    ],
    mat,
    { px: -0.2, py: 0.12, pz: -0.05 },
  );
  body.add(tail);
  const head = part(
    [
      {
        p: [
          [-0.22, 0],
          [0.04, 0.0],
          [-0.06, 0.34],
          [-0.25, 0.18],
        ],
        c: P.m,
      },
      {
        p: [
          [0.04, 0.0],
          [0.2, 0.3],
          [-0.06, 0.36],
        ],
        c: P.l,
      },
      {
        p: [
          [0.04, 0.0],
          [0.2, -0.04],
          [0.44, 0.07],
          [0.2, 0.3],
        ],
        c: P.l,
      },
      {
        p: [
          [0.04, 0.0],
          [0.44, 0.07],
          [0.22, -0.06],
          [0.0, -0.07],
        ],
        c: P.cream,
      },
      {
        p: [
          [-0.16, -0.07],
          [0.06, -0.07],
          [-0.04, 0.1],
        ],
        c: P.creamD,
      },
      {
        p: [
          [0.39, 0.04],
          [0.47, 0.075],
          [0.4, 0.11],
        ],
        c: P.ink,
      },
    ],
    mat,
    { px: 0.06, py: 0.44, pz: 0.01 },
  );
  body.add(head);
  const earN = part(
    [
      {
        p: [
          [-0.13, 0.3],
          [0.05, 0.33],
          [-0.1, 0.64],
        ],
        c: P.l,
      },
      {
        p: [
          [-0.09, 0.34],
          [0.0, 0.35],
          [-0.09, 0.53],
        ],
        c: P.ear,
      },
    ],
    mat,
    { pz: 0.04 },
  );
  const earF = part(
    [
      {
        p: [
          [-0.25, 0.26],
          [-0.08, 0.31],
          [-0.25, 0.6],
        ],
        c: P.d,
      },
    ],
    mat,
    { pz: -0.05 },
  );
  head.add(earN, earF);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.042, 10), paperMat(P.ink, { bump: 0 }));
  eye.scale.y = 1.25;
  eye.position.set(0.12, 0.17, 0.06);
  head.add(eye);
  const shine = new THREE.Mesh(new THREE.CircleGeometry(0.013, 6), paperMat("#ffffff", { bump: 0 }));
  shine.position.set(0.128, 0.19, 0.062);
  head.add(shine);
  return { root, body, head, tail, legs, eye, ears: [earN, earF], spark: [0.18, 0.5] };
}

// ---------- Crane: a folded crane with a long neck and two big wings ----------
function buildCrane(mat) {
  const P = PAL.crane;
  const root = new THREE.Group();
  const legs = [];
  for (const [x, z] of [
    [0.04, -0.05],
    [-0.06, 0.05],
  ]) {
    const l = part(
      [
        {
          p: [
            [-0.018, 0],
            [0.018, 0],
            [0.015, -0.36],
            [-0.015, -0.36],
          ],
          c: "#c0773a",
        },
        {
          p: [
            [-0.02, -0.34],
            [0.1, -0.34],
            [0.1, -0.37],
            [-0.02, -0.37],
          ],
          c: "#9a5a2a",
        },
      ],
      mat,
      { px: x, py: 0.37, pz: z },
    );
    legs.push(l);
    root.add(l);
  }
  const body = part(
    [
      {
        p: [
          [-0.34, 0.1],
          [0.0, -0.04],
          [0.0, 0.32],
        ],
        c: P.m,
      },
      {
        p: [
          [0.0, -0.04],
          [0.26, 0.12],
          [0.0, 0.32],
        ],
        c: P.l,
      },
      {
        p: [
          [-0.34, 0.1],
          [0.26, 0.12],
          [0.0, -0.04],
        ],
        c: P.d,
      },
    ],
    mat,
    { px: 0, py: 0.36 },
  );
  root.add(body);
  const tail = part(
    [
      {
        p: [
          [0, 0],
          [-0.12, 0.02],
          [-0.44, 0.42],
        ],
        c: P.l,
      },
      {
        p: [
          [0, 0],
          [-0.44, 0.42],
          [-0.04, 0.1],
        ],
        c: P.d,
      },
    ],
    mat,
    { px: -0.22, py: 0.1, pz: -0.02 },
  );
  body.add(tail);
  const neck = part(
    [
      {
        p: [
          [0, 0],
          [0.09, 0.04],
          [0.26, 0.46],
          [0.2, 0.46],
        ],
        c: P.w,
      },
      {
        p: [
          [0.09, 0.04],
          [0.14, 0.12],
          [0.26, 0.46],
        ],
        c: P.wD,
      },
    ],
    mat,
    { px: 0.14, py: 0.12, pz: 0.03 },
  );
  body.add(neck);
  const head = part(
    [
      {
        p: [
          [-0.05, -0.04],
          [0.08, -0.02],
          [0.06, 0.08],
          [-0.04, 0.07],
        ],
        c: P.w,
      },
      {
        p: [
          [0.06, -0.02],
          [0.24, -0.05],
          [0.06, 0.05],
        ],
        c: P.beak,
      },
      {
        p: [
          [-0.03, 0.06],
          [0.04, 0.07],
          [0.0, 0.12],
        ],
        c: P.crest,
      },
    ],
    mat,
    { px: 0.23, py: 0.47, pz: 0.01 },
  );
  neck.add(head);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.025, 8), paperMat(P.ink, { bump: 0 }));
  eye.position.set(0.03, 0.025, 0.05);
  head.add(eye);
  const wing = (far) =>
    part(
      [
        {
          p: [
            [-0.06, 0],
            [0.12, 0.02],
            [0.04, 0.56],
          ],
          c: far ? P.m : P.w,
        },
        {
          p: [
            [-0.06, 0],
            [0.04, 0.56],
            [-0.3, 0.66],
          ],
          c: far ? P.d : P.wD,
        },
        {
          p: [
            [0.04, 0.56],
            [-0.3, 0.66],
            [-0.08, 0.74],
          ],
          c: far ? P.d : P.l,
        },
      ],
      mat,
      { px: 0.0, py: 0.22, pz: far ? -0.12 : 0.1 },
    );
  const wingN = wing(false),
    wingF = wing(true);
  body.add(wingN, wingF);
  return { root, body, head, neck, tail, legs, eye, wings: [wingN, wingF], spark: [0.08, 0.6] };
}

// ---------- Hare: a sturdy hare with long ears and a big hind foot ----------
function buildHare(mat) {
  const P = PAL.hare;
  const root = new THREE.Group();
  const foot = (far) =>
    part(
      [
        {
          p: [
            [-0.1, 0.06],
            [0.06, 0.08],
            [0.04, -0.14],
            [-0.12, -0.1],
          ],
          c: far ? P.d : P.m,
        },
        {
          p: [
            [-0.12, -0.1],
            [0.04, -0.14],
            [0.24, -0.23],
            [-0.1, -0.23],
          ],
          c: far ? P.m : P.l,
        },
      ],
      mat,
      { px: -0.1, py: 0.23, pz: far ? -0.1 : 0.09 },
    );
  const footF = foot(true),
    footN = foot(false);
  root.add(footF, footN);
  const paw = (far) =>
    part(
      [
        {
          p: [
            [-0.04, 0],
            [0.05, 0],
            [0.06, -0.18],
            [-0.03, -0.18],
          ],
          c: far ? P.m : P.cream,
        },
      ],
      mat,
      { px: 0.14, py: 0.3, pz: far ? -0.08 : 0.1 },
    );
  const pawF = paw(true),
    pawN = paw(false);
  root.add(pawF, pawN);
  const body = part(
    [
      {
        p: [
          [-0.3, 0.0],
          [0.2, 0.0],
          [0.27, 0.24],
          [-0.02, 0.2],
        ],
        c: P.d,
      },
      {
        p: [
          [-0.3, 0.0],
          [-0.02, 0.2],
          [-0.22, 0.44],
          [-0.34, 0.22],
        ],
        c: P.m,
      },
      {
        p: [
          [-0.22, 0.44],
          [-0.02, 0.2],
          [0.27, 0.24],
          [0.08, 0.48],
        ],
        c: P.l,
      },
      {
        p: [
          [0.12, 0.02],
          [0.22, 0.02],
          [0.27, 0.24],
          [0.14, 0.3],
        ],
        c: P.cream,
      },
    ],
    mat,
    { px: 0, py: 0.16 },
  );
  root.add(body);
  const tail = part(
    [
      {
        p: [
          [-0.07, -0.05],
          [0.06, -0.06],
          [0.07, 0.07],
          [-0.02, 0.1],
          [-0.09, 0.04],
        ],
        c: P.cream,
      },
    ],
    mat,
    { px: -0.32, py: 0.2, pz: -0.03 },
  );
  body.add(tail);
  const head = part(
    [
      {
        p: [
          [-0.16, 0],
          [0.06, 0.0],
          [-0.02, 0.3],
          [-0.14, 0.26],
        ],
        c: P.m,
      },
      {
        p: [
          [0.06, 0.0],
          [0.26, 0.08],
          [0.2, 0.2],
          [-0.02, 0.3],
        ],
        c: P.l,
      },
      {
        p: [
          [0.06, 0.0],
          [0.26, 0.08],
          [0.12, -0.04],
        ],
        c: P.cream,
      },
      {
        p: [
          [0.24, 0.07],
          [0.29, 0.1],
          [0.25, 0.13],
        ],
        c: P.pink,
      },
    ],
    mat,
    { px: 0.08, py: 0.42, pz: 0.01 },
  );
  body.add(head);
  const ear = (far) =>
    part(
      far
        ? [
            {
              p: [
                [-0.05, 0],
                [0.05, 0],
                [0.0, 0.56],
                [-0.1, 0.5],
              ],
              c: P.d,
            },
          ]
        : [
            {
              p: [
                [-0.05, 0],
                [0.06, 0],
                [0.02, 0.58],
                [-0.09, 0.52],
              ],
              c: P.l,
            },
            {
              p: [
                [-0.025, 0.06],
                [0.03, 0.06],
                [0.0, 0.48],
                [-0.06, 0.44],
              ],
              c: P.pink,
            },
          ],
      mat,
      { px: far ? -0.1 : -0.02, py: 0.26, pz: far ? -0.06 : 0.04 },
    );
  const earN = ear(false),
    earF = ear(true);
  head.add(earN, earF);
  const eye = new THREE.Mesh(new THREE.CircleGeometry(0.04, 10), paperMat(P.ink, { bump: 0 }));
  eye.scale.y = 1.2;
  eye.position.set(0.1, 0.15, 0.06);
  head.add(eye);
  const shine = new THREE.Mesh(new THREE.CircleGeometry(0.012, 6), paperMat("#ffffff", { bump: 0 }));
  shine.position.set(0.108, 0.17, 0.062);
  head.add(shine);
  return {
    root,
    body,
    head,
    tail,
    feet: [footN, footF],
    paws: [pawN, pawF],
    legs: [],
    eye,
    ears: [earN, earF],
    spark: [0.2, 0.34],
  };
}

// ---------- the paper fan used to parry ----------
function buildFan() {
  const g = new THREE.Group();
  const ribs = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const pivot = new THREE.Group();
    const w = 0.13;
    const blade = card(
      [
        [0, 0],
        [-w * 0.25, 0.08],
        [-w, 0.72],
        [w, 0.72],
        [w * 0.25, 0.08],
      ],
      i % 2 ? "#fff3d8" : "#f6c96a",
      {
        depth: 0.012,
        amp: 0,
        cast: false,
        mat: paperMat(i % 2 ? "#fff3d8" : "#f6c96a", { emissive: "#ffcf6a", emissiveIntensity: 0.12 }),
      },
    );
    blade.position.z = i * 0.004;
    pivot.add(blade);
    g.add(pivot);
    ribs.push(pivot);
  }
  const flash = glow("#ffd76a", 2.2, 0);
  flash.position.set(0, 0.4, 0.1);
  g.add(flash);
  g.visible = false;
  return { g, ribs, flash };
}

/**
 * The hero view. update() reads the game's hero every frame; events() reacts to the frame's game events
 * (refold, parry, hurt) for one-shot flourishes.
 */
export function createHeroView(stage) {
  const root = new THREE.Group();
  stage.scene.add(root);
  const mats = { fox: creatureMat(), crane: creatureMat({ rough: 0.8 }), hare: creatureMat() };
  const rigs = { fox: buildFox(mats.fox), crane: buildCrane(mats.crane), hare: buildHare(mats.hare) };
  const flip = new THREE.Group(); // turns to face left or right like a card turning
  const lean = new THREE.Group(); // tilts the whole puppet (dives, slips)
  root.add(flip);
  flip.add(lean);
  for (const k in rigs) {
    lean.add(rigs[k].root);
    rigs[k].root.visible = false;
  }
  // the lantern spark every form carries on its chest
  const sparkMat = new THREE.MeshBasicMaterial({ color: "#ffe28a" });
  const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), sparkMat);
  const sparkGlow = glow("#ffcc55", 0.55, 0.55);
  spark.add(sparkGlow);
  lean.add(spark);
  const fan = buildFan();
  root.add(fan.g);

  // a soft contact shadow on the floor under the puppet
  const blob = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshBasicMaterial({ color: "#000000", transparent: true, opacity: 0.22, depthWrite: false }),
  );
  blob.rotation.x = -Math.PI / 2;
  blob.renderOrder = 1;
  stage.scene.add(blob);

  // afterimages for the slip and the dash: translucent copies of the puppet that hold the pose they were left in
  const ghosts = [];
  const nodesOf = (o) => {
    const a = [];
    o.traverse((n) => a.push(n));
    return a;
  };
  const liveNodes = {};
  for (const k in rigs) liveNodes[k] = nodesOf(rigs[k].root);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(),
      gf = new THREE.Group(),
      gl = new THREE.Group();
    g.add(gf);
    gf.add(gl);
    const mat = new THREE.MeshBasicMaterial({ color: "#fff4dc", transparent: true, opacity: 0.35, depthWrite: false });
    const forms = {};
    for (const k in rigs) {
      const c = rigs[k].root.clone(true);
      c.traverse((n) => {
        if (n.isMesh) {
          n.material = mat;
          n.castShadow = false;
        }
      });
      c.visible = false;
      gl.add(c);
      forms[k] = { root: c, nodes: nodesOf(c) };
    }
    g.visible = false;
    stage.scene.add(g);
    ghosts.push({ g, gf, gl, mat, forms, t: 0 });
  }
  let ghostT = 0,
    ghostI = 0;

  const st = {
    face: 1,
    turn: 0,
    shown: null,
    bob: 0,
    blink: 2,
    idle: 0,
    tilt: 0,
    sq: 1,
    flash: 0,
    parryFlash: 0,
    throwT: 0,
    fold: 0,
    crumple: 0,
    earFlop: 0,
    earV: 0,
    lastForm: null,
    tailV: 0,
    tail: 0,
    sit: 0,
  };

  function show(form) {
    if (st.shown === form) return;
    for (const k in rigs) rigs[k].root.visible = k === form;
    st.shown = form;
    const r = rigs[form];
    spark.position.set(r.spark[0], r.spark[1], 0.09);
  }

  function floorY(G, x, y) {
    const L = G.L;
    const cx = Math.floor(x);
    for (let cy = Math.floor(y); cy >= Math.max(0, Math.floor(y) - 14); cy--) {
      const ch = cellAt(L, cx, cy);
      if ("#CIR=".includes(ch) && ch !== " ") return cy + 1;
    }
    return null;
  }

  function update(G, dt, t) {
    const h = G.hero;
    const dead = G.state === "dead";
    // refold: the old form folds edge-on, the new one unfolds with a little overshoot
    const k = h.refold > 0 ? 1 - h.refold / 0.16 : 1;
    const folding = h.refold > 0 && k < 0.45 && h.refoldFrom;
    show(folding ? h.refoldFrom : h.form);
    const R = rigs[st.shown];
    const unfold = folding ? 1 - k / 0.45 : h.refold > 0 ? (k - 0.45) / 0.55 : 1;
    const pop = h.refold > 0 && !folding ? 1 + Math.sin(unfold * Math.PI) * 0.18 : 1;

    // facing: turn like a card on its hinge
    st.face = h.face;
    st.turn = damp(st.turn, h.face > 0 ? 0 : Math.PI, 26, dt);
    // turning round, the puppet flips like a card: mirrored, so its face, eyes and chest spark stay towards the player
    const fx = Math.cos(st.turn);
    flip.scale.x = Math.sign(fx || 1) * Math.max(0.04, Math.abs(fx));
    flip.rotation.y = folding ? (1 - unfold) * 1.4 : h.refold > 0 ? (1 - unfold) * -1.2 : 0;
    // drawn between the last two game steps, so motion stays smooth whatever the screen's refresh rate
    const rx = h.rx ?? h.x,
      ry = h.ry ?? h.y;
    root.position.set(rx, ry, 0);

    // squash and stretch
    let sx = 1,
      sy = 1;
    if (h.landT > 0) {
      const q = h.landT / 0.18;
      sy = 1 - q * 0.22;
      sx = 1 + q * 0.16;
    } else if (!h.ground) {
      const s = clamp(h.vy / 30, -0.4, 0.5);
      sy = 1 + Math.abs(s) * 0.18;
      sx = 1 - Math.abs(s) * 0.1;
    }
    if (h.form === "hare" && h.ground && h.charge > 0) {
      const q = h.charge / C.hareChargeMax;
      sy *= 1 - q * 0.28;
      sx *= 1 + q * 0.14;
    }
    st.sq = damp(st.sq, sy, 30, dt);
    lean.scale.set(sx * pop * (folding ? unfold : 1), st.sq * pop, pop);

    // tilt the whole puppet
    let tilt = 0,
      flat = 0;
    if (h.dodge) flat = 1;
    if (h.dive) tilt = -1.05;
    else if (h.dash) tilt = -0.25;
    else if (!h.ground && h.form !== "hare") tilt = clamp(h.vy * 0.012, -0.2, 0.18);
    else if (h.ground && Math.abs(h.vx) > 1) tilt = -0.06 * Math.sign(h.vx) * h.face;
    st.tilt = damp(st.tilt, tilt, 18, dt);
    st.fold = damp(st.fold, flat, flat ? 40 : 18, dt);
    lean.rotation.z = st.tilt;
    lean.rotation.x = -st.fold * 1.42; // fold flat back into the page
    lean.position.y = st.fold * 0.05;
    if (h.stomp) lean.rotation.z = -t * 22;
    else if (h.atk && h.atk.kind === "slash" && h.atk.n === 3) lean.rotation.z += -Math.min(1, h.atk.t / 0.22) * TAU;

    // death: crumple into a ball
    st.crumple = damp(st.crumple, dead ? 1 : 0, dead ? 8 : 30, dt);
    if (st.crumple > 0.01) {
      const c = st.crumple;
      lean.scale.multiplyScalar(1 - c * 0.55);
      lean.rotation.z += c * 3.2;
    }

    // hurt: blink and flash
    st.flash = Math.max(0, st.flash - dt * 4);
    const m = mats[st.shown];
    m.emissive.setRGB(st.flash * 1.1, st.flash * 0.45, st.flash * 0.3);
    root.visible = !(h.inv > 0 && !h.dodge && Math.floor(t * 20) % 2 === 0 && h.hurtT <= 0) || dead;

    // left alone, Kit settles down (sits, tucks in, loafs) and after a while dozes off
    const settleK = clamp(((h.idleT || 0) - 4) / 0.6, 0, 1);
    const sit = settleK * settleK * (3 - 2 * settleK);
    const doze = clamp(((h.idleT || 0) - 11) / 1.2, 0, 1);
    st.sit = damp(st.sit, sit, sit > st.sit ? 6 : 22, dt);
    // breathing, blinking
    st.blink -= dt;
    if (st.blink < 0) st.blink = 2 + Math.random() * 3;
    R.eye.scale.y = (st.blink < 0.12 || doze > 0.5 ? 0.15 : 1 - st.sit * 0.25) * (st.shown === "crane" ? 1 : 1.25);
    const moving = h.ground && Math.abs(h.vx) > 0.6;
    const ph = h.runPhase * TAU * 0.85;
    const breathe = Math.sin(t * (2.6 - doze * 1.3)) * (0.012 + doze * 0.01);

    // ---- per-form poses ----
    const atk = h.atk;
    if (st.shown === "fox") {
      const legs = R.legs;
      if (moving) {
        const a = Math.sin(ph) * 0.9;
        legs[0].rotation.z = a;
        legs[1].rotation.z = -a;
        legs[2].rotation.z = -a;
        legs[3].rotation.z = a;
        R.body.position.y = 0.28 + Math.abs(Math.sin(ph)) * 0.05;
        R.body.rotation.z = -0.08;
      } else if (!h.ground) {
        const up = h.vy > 0;
        legs[0].rotation.z = legs[2].rotation.z = up ? 0.9 : 0.3;
        legs[1].rotation.z = legs[3].rotation.z = up ? -0.7 : -0.2;
        R.body.position.y = 0.28;
        R.body.rotation.z = 0;
      } else {
        // standing; sitting, the hind legs fold forward under a raised chest
        legs.forEach((l, i) => (l.rotation.z = damp(l.rotation.z, i % 2 ? st.sit * 1.35 : 0, 14, dt)));
        R.body.position.y = 0.28 - st.sit * 0.08 + breathe;
        R.body.rotation.z = damp(R.body.rotation.z, st.sit * 0.32, 10, dt);
      }
      // tail: springy, trails the motion
      const want = moving
        ? -0.25 + Math.sin(ph * 0.5) * 0.15
        : !h.ground
          ? h.vy > 0
            ? -0.5
            : 0.35
          : Math.sin(t * 1.7) * 0.12 * (1 - st.sit) + st.sit * 0.95; // curled round the paws when sitting
      st.tailV += (want - st.tail) * 140 * dt - st.tailV * 12 * dt;
      st.tail += st.tailV * dt;
      R.tail.rotation.z = st.tail;
      R.head.rotation.z = moving ? 0.04 : Math.sin(t * 0.9) * 0.04 * (1 - doze) - st.sit * 0.22 - doze * 0.25;
      // slashes: the fox lunges and the head and front legs lead the swipe
      if (atk && atk.kind === "slash") {
        const q = clamp(atk.t / 0.12, 0, 1);
        const sw = atk.n === 2 ? -1 : 1;
        R.body.rotation.z = (-0.3 + q * 0.55) * sw;
        legs[2].rotation.z = legs[0].rotation.z = -1.4 * (1 - q) + 0.4;
        R.tail.rotation.z = 0.6 * sw;
        R.body.position.x = Math.sin(q * Math.PI) * 0.16;
      } else R.body.position.x = damp(R.body.position.x, 0, 20, dt);
      if (h.dash) {
        R.body.rotation.z = -0.2;
        for (const l of legs) l.rotation.z = 1.1;
        R.tail.rotation.z = -0.9;
      }
      const earW = moving ? -0.18 : !h.ground ? -0.3 : 0;
      R.ears[0].rotation.z = damp(R.ears[0].rotation.z, earW, 12, dt);
      R.ears[1].rotation.z = R.ears[0].rotation.z * 0.8;
    } else if (st.shown === "crane") {
      const [wn, wf] = R.wings;
      let wa,
        wx = 0;
      if (h.gliding) {
        wa = -0.55 + Math.sin(t * 5) * 0.08;
        wx = 1.05;
      } else if (h.dive) {
        wa = 0.6;
        wx = 0;
      } else if (atk && atk.kind === "flap") {
        const q = clamp(atk.t / atk.dur, 0, 1);
        wa = -1.2 + Math.sin(q * Math.PI) * 2.0;
        wx = 0.8;
      } else if (!h.ground) {
        wa = -0.5 + Math.sin(t * 16) * 0.7;
        wx = 0.7 + Math.sin(t * 16) * 0.3;
      } else if (moving) {
        wa = 0.35 + Math.sin(ph * 2) * 0.12;
      } else wa = 0.25 + Math.sin(t * 2.2) * 0.05;
      wn.rotation.z = damp(wn.rotation.z, wa, 28, dt);
      wf.rotation.z = damp(wf.rotation.z, wa * 0.92, 28, dt);
      wn.rotation.x = damp(wn.rotation.x, wx, 14, dt);
      wf.rotation.x = damp(wf.rotation.x, -wx, 14, dt);
      const legsUp = !h.ground;
      R.legs.forEach((l, i) => {
        const a = moving ? Math.sin(ph + i * Math.PI) * 0.6 : legsUp ? 1.25 : 0;
        l.rotation.z = damp(l.rotation.z, a, 20, dt);
      });
      R.neck.rotation.z = damp(
        R.neck.rotation.z,
        h.dive
          ? 0.5
          : h.gliding
            ? -0.55
            : moving
              ? -0.15 + Math.sin(ph * 2) * 0.08
              : Math.sin(t * 1.4) * 0.06 * (1 - st.sit) + st.sit * (0.55 + doze * 0.25), // head tucked down to rest
        12,
        dt,
      );
      R.head.rotation.z = h.gliding ? 0.4 : 0;
      R.body.position.y = 0.36 + (moving ? Math.abs(Math.sin(ph)) * 0.04 : breathe - st.sit * 0.06);
      R.tail.rotation.z = Math.sin(t * 3) * 0.05 + (h.gliding ? -0.25 : 0);
    } else {
      // hare
      const [fn, ff] = R.feet,
        [pn, pf] = R.paws;
      const crouch = (h.ground && h.charge > 0) || st.sit > 0.5;
      if (h.stomp) {
        fn.rotation.z = ff.rotation.z = 1.2;
        pn.rotation.z = pf.rotation.z = -1;
      } else if (atk && atk.kind === "kick") {
        const q = clamp(atk.t / 0.14, 0, 1);
        fn.rotation.z = -2.2 * Math.sin(Math.min(1, q) * Math.PI * 0.5) * (1 - clamp((atk.t - 0.14) / 0.14, 0, 1));
        R.body.rotation.z = 0.35 * Math.sin(q * Math.PI * 0.5);
      } else if (moving) {
        // a hopping gait: both feet together, body arcs
        const s = Math.sin(ph);
        fn.rotation.z = ff.rotation.z = s * 0.8;
        pn.rotation.z = pf.rotation.z = -s * 0.7;
        R.body.position.y = 0.16 + Math.max(0, s) * 0.1;
        R.body.rotation.z = -s * 0.12;
      } else if (!h.ground) {
        const up = h.vy > 0;
        fn.rotation.z = ff.rotation.z = up ? -0.9 : 0.4;
        pn.rotation.z = pf.rotation.z = up ? 0.6 : -0.4;
        R.body.rotation.z = up ? 0.15 : -0.1;
      } else {
        for (const p of [fn, ff, pn, pf]) p.rotation.z = damp(p.rotation.z, crouch ? 0.3 : 0, 14, dt);
        R.body.rotation.z = damp(R.body.rotation.z, crouch ? -0.2 : 0, 14, dt);
        R.body.position.y = 0.16 + breathe;
      }
      // ears flop on a spring: they lag behind every jump and land
      const target = crouch ? 1.1 : !h.ground ? (h.vy > 0 ? 0.6 : -0.35) : moving ? 0.35 : Math.sin(t * 1.3) * 0.06;
      st.earV += (target - st.earFlop) * 160 * dt - st.earV * 9 * dt;
      st.earFlop += st.earV * dt;
      R.ears[0].rotation.z = st.earFlop;
      R.ears[1].rotation.z = st.earFlop * 0.85 + 0.12;
      R.tail.rotation.z = Math.sin(t * 6) * 0.1;
    }

    // the spark glows brighter as hearts run low
    const low = h.hp <= 1 ? 1 : h.hp <= 2 ? 0.5 : 0;
    sparkGlow.material.opacity = 0.45 + Math.sin(t * (low ? 9 : 3)) * (0.15 + low * 0.2);
    spark.rotation.y = t * 2;

    // the fan: snaps open in the perfect window, then folds away. Charged by three perfect parries in a row, it
    // hangs half open over the hero's shoulder, glowing (flickering as the charge runs out), until the Counter-fold
    // snaps it shut and throws.
    const p = h.parry;
    const charged = h.counter > 0 && !dead;
    st.throwT = Math.max(0, st.throwT - dt);
    if (p || st.parryFlash > 0 || charged || st.throwT > 0) {
      fan.g.visible = true;
      let spread;
      if (p) {
        const open = clamp(p.t / 0.045, 0, 1);
        const close = clamp((p.t - C.parryWin) / (C.parryLen - C.parryWin), 0, 1);
        spread = open * (1 - close * 0.9);
      } else if (st.throwT > 0) spread = (st.throwT / 0.22) * 0.55;
      else if (charged) spread = 0.62 + Math.sin(t * 3) * 0.05;
      else spread = 0;
      const n = fan.ribs.length;
      fan.ribs.forEach((r, i) => (r.rotation.z = (i / (n - 1) - 0.5) * 2.6 * spread - 0.25));
      // the fan hangs in the hero's own group, which follows the hero
      if (charged && !p) {
        // over the shoulder, behind the puppet
        fan.g.position.set(-h.face * 0.28, h.h * 0.78 + Math.sin(t * 2.4) * 0.04, -0.14);
        fan.g.scale.set(h.face * 1.05, 1.05, 1);
        fan.g.rotation.z = h.face * 0.35;
      } else {
        fan.g.position.set(h.face * 0.42, 0.5, 0.3);
        fan.g.scale.set(h.face * 0.95, 0.95, 1);
        fan.g.rotation.z = -h.face * 0.5;
      }
      st.parryFlash = Math.max(0, st.parryFlash - dt * 3);
      const ember = charged ? (h.counter < 1 ? 0.3 + 0.3 * (Math.sin(t * 24) > 0) : 0.38 + Math.sin(t * 6) * 0.12) : 0;
      fan.flash.material.opacity = Math.max(st.parryFlash, ember);
      fan.flash.scale.setScalar(st.parryFlash > ember ? 1.5 + (1 - st.parryFlash) * 2.5 : 1.6);
      if (!p && st.parryFlash <= 0 && !charged && st.throwT <= 0) fan.g.visible = false;
    }
    // the chest spark burns gold while the fan is charged
    sparkMat.color.set(charged ? "#fff0a8" : "#ffe28a");
    sparkGlow.scale.setScalar(charged ? 0.95 + Math.sin(t * 6) * 0.12 : 0.55);

    // afterimages
    ghostT -= dt;
    if ((h.dodge || h.dash) && ghostT <= 0) {
      ghostT = 0.04;
      const g = ghosts[ghostI++ % ghosts.length];
      g.t = 0.24;
      g.g.position.copy(root.position);
      g.g.position.z = -0.08;
      g.gf.rotation.copy(flip.rotation);
      g.gf.scale.copy(flip.scale);
      g.gl.position.copy(lean.position);
      g.gl.rotation.copy(lean.rotation);
      g.gl.scale.copy(lean.scale);
      for (const k in g.forms) g.forms[k].root.visible = k === st.shown;
      const src = liveNodes[st.shown],
        dst = g.forms[st.shown].nodes;
      for (let i = 0; i < src.length; i++) {
        dst[i].position.copy(src[i].position);
        dst[i].rotation.copy(src[i].rotation);
        dst[i].scale.copy(src[i].scale);
      }
      g.mat.color.set(h.dash ? "#ffd98a" : "#dcecff");
      g.g.visible = true;
    }
    for (const g of ghosts) {
      if (!g.g.visible) continue;
      g.t -= dt;
      g.mat.opacity = Math.max(0, g.t / 0.24) * 0.4;
      if (g.t <= 0) g.g.visible = false;
    }

    // contact shadow
    const fy = floorY(G, rx, ry + 0.2);
    if (fy !== null && !dead) {
      const dist = ry - fy;
      blob.visible = true;
      blob.position.set(rx, fy + 0.02, 0);
      const s = clamp(1 - dist / 8, 0.25, 1);
      blob.scale.setScalar(s);
      blob.material.opacity = 0.24 * s;
    } else blob.visible = false;
  }

  function onEvent(e) {
    if (e.type === "hurt") st.flash = 1;
    else if (e.type === "parry") st.parryFlash = 1;
    else if (e.type === "counter") st.throwT = 0.22;
  }

  return { root, update, onEvent, rigs };
}
