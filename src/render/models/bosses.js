import { Node, MeshNode } from "../../engine/scene.js";
import { worldMaterial, enemySurface, emissiveMaterial } from "../materials.js";
import {
  mergeGeometries,
  torus,
  sculptedCap,
  sculptedRock,
  sculptedCrystal,
  octahedron,
  icosahedron,
} from "../../engine/geometry.js";
import {
  part,
  G_ROBE,
  G_POT,
  G_DOME,
  IVORY,
  G_BEV,
  BRASS,
  G_TOR_SM,
  G_CONE6,
  BRONZE,
  G_CYL8,
  G_SPH,
  G_BELL,
  IRON,
  G_CYL6,
  G_OCT,
  G_LANTERN,
  addMesh,
  G_BUG,
  COPPER,
} from "./kit.js";
import { TAU, dampFactor } from "../../core/util.js";

const attackWindup = {
  barrage: 0.8,
  carillon: 0.95,
  firestorm: 1.15,
  frostbeam: 0.95,
  frostnova: 0.9,
  glacier: 0.95,
  noon: 1.3,
  stomp: 0.95,
  sunlance: 1.1,
  whiteout: 1.1,
};

export function buildBossModel(type, accentHex = 0xff6644) {
  const group = new Node();
  group.rotation.order = "YZX";
  const bodyMat = worldMaterial({
    surface: enemySurface(type),
    vertexColors: true,
    biomeSkin: true,
  });
  const glowMat = emissiveMaterial({
    color: accentHex,
    emissiveIntensity: 1.24,
    transparent: true,
    opacity: 1,
  });
  const overdriveMat = emissiveMaterial({
    color: accentHex,
    emissiveIntensity: 1.65,
    transparent: true,
    opacity: 0.95,
  });
  const mats = [bodyMat];
  const fadeMats = [bodyMat];
  const spin = [];
  const pose = {};
  const phase2 = new Node();
  phase2.scale.setScalar(0.001);
  phase2.visible = false;
  group.add(phase2);

  if (type === "bellKeeper") {
    // LANTERN YARD — Lantern-Shrine Ironclad Bellkeeper (articulated walking legs + bell-mortar arms + overdrive lantern halo)
    const hull = mergeGeometries([
      part(G_ROBE, 0x223444, { y: 0.62, sx: 2.04, sy: 1.0, sz: 2.32 }),
      part(G_POT, 0x355064, { x: 0.08, y: 1.32, sx: 2.26, sy: 1.46, sz: 2.76 }),
      part(G_DOME, IVORY, { x: 0.94, y: 1.56, rz: -0.2, sx: 0.66, sy: 0.98, sz: 1.52 }),
      part(G_BEV, BRASS, { x: 1.2, y: 2.05, sx: 0.24, sy: 1.0, sz: 0.26 }),
      part(G_TOR_SM, BRASS, { x: 0.08, y: 1.32, rx: Math.PI / 2, sx: 2.28, sy: 2.68, sz: 2.28 }),
      // Pagoda-eaved shoulder lantern bastions
      part(G_DOME, 0x243b4c, { y: 2.28, z: -1.62, rx: 0.22, sx: 1.54, sy: 0.86, sz: 1.04 }),
      part(G_DOME, 0x243b4c, { y: 2.28, z: 1.62, rx: -0.22, sx: 1.54, sy: 0.86, sz: 1.04 }),
      part(G_CONE6, BRASS, { y: 3.14, z: -1.62, sx: 1.16, sy: 0.46, sz: 1.16 }),
      part(G_CONE6, BRASS, { y: 3.14, z: 1.62, sx: 1.16, sy: 0.46, sz: 1.16 }),
      // Crested sentinel porcelain helm + bronze brow ridge + brass pagoda finial
      part(G_DOME, IVORY, { x: 0.24, y: 2.66, sx: 1.1, sy: 0.8, sz: 1.14 }),
      part(G_BEV, BRONZE, { x: 0.68, y: 3.04, sx: 0.28, sy: 0.1, sz: 0.78 }),
      part(G_CONE6, 0x1e3242, { x: 0.22, y: 3.5, sx: 0.88, sy: 0.44, sz: 0.88 }),
      part(G_CONE6, BRASS, { x: 0.22, y: 3.88, sx: 0.24, sy: 0.48, sz: 0.24 }),
    ]);
    group.add(new MeshNode(hull, bodyMat));

    const makeBellLeg = (side) => {
      const leg = new Node();
      leg.position.set(0.06, 0.78, side * 0.84);
      leg.add(
        new MeshNode(
          mergeGeometries([
            part(G_CYL8, 0x223444, { y: -0.26, sx: 0.68, sy: 0.56, sz: 0.66 }),
            part(G_TOR_SM, BRASS, { y: -0.44, rx: Math.PI / 2, sx: 0.74, sy: 0.74, sz: 0.74 }),
            part(G_DOME, 0x1a2632, { x: 0.1, y: -0.78, sx: 1.24, sy: 0.68, sz: 0.88 }),
          ]),
          bodyMat,
        ),
      );
      group.add(leg);
      return leg;
    };
    pose.legL = makeBellLeg(-1);
    pose.legR = makeBellLeg(1);

    const makeArm = (side) => {
      const arm = new Node();
      arm.position.set(0.24, 1.72, side * 1.58);
      arm.add(
        new MeshNode(
          mergeGeometries([
            part(G_SPH, BRASS, { sx: 0.56, sy: 0.56, sz: 0.56 }),
            part(G_BELL, IRON, { x: 0.58, y: -0.06, rz: -Math.PI / 2, sx: 0.68, sy: 1.66, sz: 0.68 }),
            part(G_TOR_SM, BRASS, { x: 1.74, y: -0.06, ry: Math.PI / 2, sx: 0.66, sy: 0.66, sz: 0.66 }),
          ]),
          bodyMat,
        ),
      );
      arm.add(
        new MeshNode(
          part(G_CYL6, 0xffffff, { x: 2.24, y: -0.06, rz: Math.PI / 2, sx: 0.36, sy: 0.12, sz: 0.36 }),
          glowMat,
        ),
      );
      group.add(arm);
      return arm;
    };
    pose.armL = makeArm(-1);
    pose.armR = makeArm(1);

    const glowGeo = mergeGeometries([
      part(G_BEV, 0xffffff, { x: 0.68, y: 2.91, sx: 0.22, sy: 0.16, sz: 0.68 }),
      part(G_OCT, 0xffffff, { x: 1.3, y: 1.96, sx: 0.52, sy: 0.74, sz: 0.78 }),
      part(G_LANTERN, 0xffffff, { y: 2.74, z: -1.62, sx: 0.56, sy: 0.38, sz: 0.56 }),
      part(G_LANTERN, 0xffffff, { y: 2.74, z: 1.62, sx: 0.56, sy: 0.38, sz: 0.56 }),
    ]);
    group.add(new MeshNode(glowGeo, glowMat));

    const halo = addMesh(group, torus(1.52, 0.08, 6, 20), glowMat, { x: -0.72, y: 3.05, ry: Math.PI / 2 });
    const brassHalo = addMesh(
      group,
      torus(1.9, 0.07, 5, 20),
      worldMaterial({ color: BRASS, surface: "metal", transparent: false, opacity: 1 }),
      { x: -0.82, y: 3.05, ry: Math.PI / 2 },
    );
    mats.push(brassHalo.material);
    fadeMats.push(brassHalo.material);
    spin.push({ m: halo, ax: "x", v: 1.45 }, { m: brassHalo, ax: "x", v: -0.85 });

    // Phase 2 Overdrive: Unfurling sunburst lantern spires & outer storm ring
    const p2Parts = [part(torus(2.35, 0.065, 5, 22), 0xffffff, { x: -0.9, y: 3.05, ry: Math.PI / 2 })];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      p2Parts.push(
        part(G_CONE6, 0xffffff, {
          x: -0.9,
          y: 3.05 + Math.cos(a) * 2.55,
          z: Math.sin(a) * 2.55,
          rx: a,
          sx: 0.2,
          sy: 0.54,
          sz: 0.2,
        }),
      );
    }
    phase2.add(new MeshNode(mergeGeometries(p2Parts), overdriveMat));
  } else if (type === "mossQueen") {
    // MOSS BOG — Velvet Toadstool Brood-Empress (articulated 6 skittering legs + throbbing brood sac + sculpted crown)
    const capSpots = [
      [-1.34, -0.02, 2.7, 0.4],
      [-0.79, 0.79, 2.73, 0.34],
      [-0.5, -0.96, 2.73, 0.26],
      [0.26, 0.93, 2.71, 0.26],
      [0.58, -0.65, 2.71, 0.42],
      [1.01, 0.17, 2.67, 0.29],
      [0.04, 1.33, 2.6, 0.32],
    ];
    const hull = mergeGeometries([
      part(G_DOME, 0x2d5e48, { x: 0.96, y: 0.94, sx: 1.56, sy: 1.08, sz: 1.66 }),
      part(G_CONE6, BRASS, { x: 1.56, y: 1.96, z: -0.44, rz: -0.62, sx: 0.14, sy: 0.72, sz: 0.14 }),
      part(G_CONE6, BRASS, { x: 1.56, y: 1.96, z: 0.44, rz: -0.62, sx: 0.14, sy: 0.72, sz: 0.14 }),
      part(sculptedCap(2.04, 1.16, 313), 0x4a906d, { x: -0.22, y: 1.76 }),
      part(sculptedCap(0.64, 0.48, 325), 0x589770, { x: -1.5, y: 1.96, z: -1.16 }),
      part(sculptedCap(0.76, 0.5, 331), 0x326e5a, { x: -1.28, y: 1.96, z: 1.26 }),
      ...capSpots.map(([x, z, y, w], i) =>
        part(G_DOME, i % 2 ? 0x9ab886 : 0xc3ca91, { x, y, z, sx: w, sy: 0.12, sz: w * 0.86 }),
      ),
    ]);
    group.add(new MeshNode(hull, bodyMat));

    // Articulated throbbing abdomen brood sac (heaves on eggs / summon / plague)
    const abdomen = new Node();
    abdomen.position.set(-1.15, 1.18, 0);
    abdomen.add(
      new MeshNode(
        mergeGeometries([
          part(G_BUG, 0x1d3b2e, { x: -1.18, y: 0, rz: -Math.PI / 2, sx: 1.72, sy: 2.62, sz: 2.26 }),
          part(G_TOR_SM, BRASS, { x: 0.25, y: 0.08, ry: Math.PI / 2, sx: 1.65, sy: 1.65, sz: 1.65 }),
        ]),
        bodyMat,
      ),
    );
    abdomen.add(
      new MeshNode(
        mergeGeometries([
          part(G_SPH, 0xffffff, { x: 0.17, y: 0.18, z: -0.84, sx: 0.7, sy: 0.58, sz: 0.7 }),
          part(G_SPH, 0xffffff, { x: 0.17, y: 0.18, z: 0.84, sx: 0.7, sy: 0.58, sz: 0.7 }),
        ]),
        glowMat,
      ),
    );
    group.add(abdomen);
    pose.abdomen = abdomen;

    // Separate 6 articulated chitinous legs for tripod skitter gait in updatePose
    pose.legs = [];
    for (const s of [-1, 1]) {
      for (const [idx, lx] of [-0.78, 0.06, 0.82].entries()) {
        const leg = new Node();
        leg.position.set(lx, 0.96, s * 1.06);
        leg.add(
          new MeshNode(
            part(G_BUG, 0x477664, { y: -0.96, z: s * 0.42, rx: s * 0.56, sx: 0.36, sy: 1.38, sz: 0.36 }),
            bodyMat,
          ),
        );
        group.add(leg);
        pose.legs.push({ node: leg, side: s, idx });
      }
    }

    const makeJaw = (side) => {
      const jaw = new Node();
      jaw.position.set(1.58, 1.16, side * 0.48);
      jaw.add(
        new MeshNode(
          mergeGeometries([
            part(G_CONE6, 0x6ab488, { x: 0.38, rz: -1.24, sx: 0.3, sy: 0.86, sz: 0.3 }),
            part(G_OCT, BRASS, { x: 0.1, sx: 0.24, sy: 0.24, sz: 0.24 }),
          ]),
          bodyMat,
        ),
      );
      group.add(jaw);
      return jaw;
    };
    pose.jawL = makeJaw(-1);
    pose.jawR = makeJaw(1);

    const glowGeo = mergeGeometries([
      part(G_SPH, 0xffffff, { x: 1.76, y: 1.54, z: -0.42, sx: 0.36, sy: 0.3, sz: 0.36 }),
      part(G_SPH, 0xffffff, { x: 1.76, y: 1.54, z: 0.42, sx: 0.36, sy: 0.3, sz: 0.36 }),
      ...Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * TAU + 0.3;
        return part(G_OCT, 0xffffff, {
          x: -0.22 + Math.cos(a) * 1.06,
          y: 2.54,
          z: Math.sin(a) * 1.06,
          sx: 0.3,
          sy: 0.15,
          sz: 0.3,
        });
      }),
    ]);
    group.add(new MeshNode(glowGeo, glowMat));

    const crownMat = worldMaterial({
      vertexColors: true,
      surface: "crystal",
      emissive: 0x1e7850,
      emissiveIntensity: 0.68,
      transparent: false,
      opacity: 1,
    });
    mats.push(crownMat);
    fadeMats.push(crownMat);
    const crown = new Node();
    crown.position.set(-0.22, 3.05, 0);
    crown.add(
      new MeshNode(
        mergeGeometries([
          part(sculptedCap(0.92, 0.56, 353), 0x80f4bc, { y: 0.12 }),
          part(sculptedCrystal(0.56, 1.38, 0.56, 359), 0xffffff, { y: 0.25 }),
          ...Array.from({ length: 5 }, (_, i) => {
            const a = (i / 5) * TAU;
            return part(sculptedCrystal(0.24, 0.68, 0.24, 361 + i), 0xb8ffe0, {
              x: Math.cos(a) * 0.78,
              y: -0.04,
              z: Math.sin(a) * 0.78,
              ry: -a,
              rz: -0.32,
            });
          }),
        ]),
        crownMat,
      ),
    );
    group.add(crown);
    spin.push({ m: crown, ax: "y", v: 1.45 });

    // Phase 2 Overdrive: Luminous bioluminescent spore-halo & unfurled petal filaments
    const p2Queen = [part(torus(2.25, 0.06, 5, 22), 0xffffff, { x: -0.22, y: 2.95, rx: Math.PI / 2 })];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      p2Queen.push(
        part(G_OCT, 0xffffff, {
          x: -0.22 + Math.cos(a) * 1.95,
          y: 2.95,
          z: Math.sin(a) * 1.95,
          ry: -a,
          sx: 0.36,
          sy: 0.16,
          sz: 0.24,
        }),
      );
    }
    phase2.add(new MeshNode(mergeGeometries(p2Queen), overdriveMat));
  } else if (type === "iceCrystal") {
    // Glacial spires suspend a crystal above an engraved, silver-blue plinth.
    const silver = 0xa2c2d0;
    const iceMat = worldMaterial({
      surface: "ice",
      vertexColors: true,
      biomeSkin: true,
    });
    mats.push(iceMat);
    fadeMats.push(iceMat);
    const coreCrystal = mergeGeometries([
      part(G_CYL6, 0x315675, { y: 0.58, sx: 2.17, sy: 0.55, sz: 2.17 }),
      part(G_CYL6, silver, { y: 0.91, sx: 1.97, sy: 0.19, sz: 1.97 }),
      part(sculptedCrystal(1.84, 3.75, 1.84, 411), 0x4399c6, { y: 0.86, rz: -0.1 }),
      part(sculptedCrystal(1.16, 2.82, 1.16, 417), 0x1e5c92, { x: -0.47, y: 0.86, z: 0.42, rx: 0.1, rz: 0.15 }),
      part(sculptedCrystal(0.83, 2.16, 1, 418), 0x9eddef, { x: 0.53, y: 0.98, z: -0.52, rx: -0.16, rz: -0.25 }),
    ]);
    group.add(new MeshNode(coreCrystal, iceMat));

    const makeWing = (side) => {
      const wNode = new Node();
      wNode.position.set(0, 2.25, side * 1.35);
      wNode.add(
        new MeshNode(
          mergeGeometries([
            part(sculptedCrystal(0.78, 2.5, 0.74, side > 0 ? 441 : 442), 0x58b0df, {
              y: -0.45,
              z: side * 0.58,
              rx: side * 0.69,
            }),
            part(sculptedCrystal(0.47, 1.66, 0.54, side > 0 ? 443 : 444), 0xa5d9ea, {
              y: -0.3,
              z: side * 0.74,
              rx: side * 0.33,
              rz: 0.28,
            }),
            part(G_OCT, silver, { y: -0.23, z: side * 0.31, sx: 0.76, sy: 0.61, sz: 0.68 }),
          ]),
          iceMat,
        ),
      );
      group.add(wNode);
      return wNode;
    };
    pose.wingL = makeWing(-1);
    pose.wingR = makeWing(1);

    const ringA = new Node();
    ringA.position.set(0, 2.0, 0);
    const ringAGeo = mergeGeometries(
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * TAU;
        return part(sculptedCrystal(0.58, 1.62, 0.58, 420 + i), i % 2 ? 0x205c90 : 0x4098cc, {
          x: Math.cos(a) * 1.98,
          y: -0.99,
          z: Math.sin(a) * 1.98,
          ry: a,
          rz: 0.28,
        });
      }),
    );
    ringA.add(new MeshNode(ringAGeo, bodyMat));
    group.add(ringA);
    spin.push({ m: ringA, ax: "y", v: 1.15 });

    addMesh(group, torus(1.07, 0.055, 5, 18), glowMat, { y: 0.92, rx: Math.PI / 2 });
    addMesh(group, octahedron(0.38), glowMat, { x: 0.78, y: 2.58, sx: 0.56, sy: 1.85, sz: 0.92 });

    // Phase 2 Overdrive: Crown of levitating frost-seraph lances
    const p2Prism = [part(torus(2.65, 0.06, 5, 24), 0xffffff, { y: 3.45, rx: Math.PI / 2 })];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU;
      p2Prism.push(
        part(G_OCT, 0xffffff, {
          x: Math.cos(a) * 2.65,
          y: 3.45,
          z: Math.sin(a) * 2.65,
          sx: 0.26,
          sy: 0.72,
          sz: 0.26,
        }),
      );
    }
    phase2.add(new MeshNode(mergeGeometries(p2Prism), overdriveMat));
  } else if (type === "starHeart") {
    // STAR HALL — Rift Astrolabe Sovereign (synchronized bobbing plinth + sanctuary pylons + astral rings)
    const coreBody = new Node();
    coreBody.position.set(0, 2.4, 0);
    const plinth = mergeGeometries([
      part(G_CONE6, 0x20163e, { y: -1.16, rx: Math.PI, sx: 1.18, sy: 0.95, sz: 1.18 }),
      part(G_TOR_SM, BRASS, { y: -0.76, rx: Math.PI / 2, sx: 1.24, sy: 1.24, sz: 1.24 }),
      ...Array.from({ length: 4 }, (_, i) => {
        const a = (i / 4) * TAU + Math.PI / 4;
        return part(G_OCT, BRASS, {
          x: Math.cos(a) * 1.34,
          y: 0,
          z: Math.sin(a) * 1.34,
          sx: 0.36,
          sy: 0.88,
          sz: 0.36,
        });
      }),
    ]);
    coreBody.add(new MeshNode(plinth, bodyMat));
    group.add(coreBody);
    pose.coreBody = coreBody;

    const pylonRing = new Node();
    pylonRing.position.set(0, 0, 0);
    pylonRing.add(
      new MeshNode(
        mergeGeometries(
          Array.from({ length: 4 }, (_, i) => {
            const a = (i / 4) * TAU;
            return part(sculptedCrystal(0.78, 2.35, 0.78, 510 + i), 0x423474, {
              x: Math.cos(a) * 1.72,
              y: 0.92,
              z: Math.sin(a) * 1.72,
              ry: a,
            });
          }),
        ),
        bodyMat,
      ),
    );
    group.add(pylonRing);
    pose.pylons = pylonRing;

    const heartMat = worldMaterial({
      color: 0xa664f0,
      surface: "crystal",
      emissive: 0x581e98,
      emissiveIntensity: 0.76,
      transparent: false,
      opacity: 1,
    });
    mats.push(heartMat);
    fadeMats.push(heartMat);
    const heart = addMesh(group, icosahedron(0.98, 1), heartMat, { y: 2.4 });
    spin.push({ m: heart, ax: "y", v: 1.25 });

    const r1 = addMesh(group, torus(1.46, 0.066, 5, 24), glowMat, { y: 2.4, rx: 0.55 });
    const r2Mat = worldMaterial({ vertexColors: true, surface: "metal" });
    mats.push(r2Mat);
    fadeMats.push(r2Mat);
    const r2 = new Node();
    r2.position.set(0, 2.4, 0);
    r2.rotation.z = 0.85;
    r2.add(
      new MeshNode(
        mergeGeometries([
          part(torus(2.4, 0.135, 5, 24), BRASS, {}),
          ...Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * TAU;
            const major = i % 3 === 0;
            return part(G_OCT, major ? IVORY : BRONZE, {
              x: Math.cos(a) * 2.4,
              y: Math.sin(a) * 2.4,
              rz: a,
              sx: major ? 0.55 : 0.38,
              sy: major ? 0.38 : 0.13,
              sz: 0.31,
            });
          }),
        ]),
        r2Mat,
      ),
    );
    group.add(r2);
    const r3 = addMesh(group, part(torus(2.8, 0.057, 5, 24), COPPER, {}), r2Mat, { y: 2.4, rx: -0.68 });
    spin.push({ m: r1, ax: "y", v: 1.55 }, { m: r2, ax: "x", v: -1.1 }, { m: r3, ax: "z", v: 0.92 });

    // Phase 2/3 Overdrive: Outer sovereign star-halo & zenith crystal spire (bobs with coreBody)
    phase2.add(
      new MeshNode(
        mergeGeometries([
          part(torus(3.32, 0.07, 5, 26), 0xffffff, { y: 2.4, rx: Math.PI / 2 }),
          part(G_OCT, 0xffffff, { y: 4.35, sx: 0.55, sy: 0.95, sz: 0.55 }),
        ]),
        overdriveMat,
      ),
    );
  } else if (type === "emberKing") {
    // A mobile basalt kiln with a full-width firebox, offset stacks and an integral drop hammer.
    const iron = 0x392d33;
    const slag = 0x312229;
    const metal = worldMaterial({ surface: "metal", vertexColors: true, biomeSkin: true });
    mats.push(metal);
    fadeMats.push(metal);

    group.add(
      new MeshNode(
        mergeGeometries([
          part(G_BEV, slag, { x: -0.26, y: 1.13, sx: 2.98, sy: 0.9, sz: 3.18 }),
          part(G_DOME, 0x523e40, { x: -0.42, y: 1.42, sx: 3.42, sy: 1.62, sz: 3.44 }),
          part(sculptedRock(1.48, 1.05, 0.92, 601), 0x553841, { x: -0.32, y: 1.3, z: -1.57 }),
          part(sculptedRock(1.58, 0.78, 0.88, 602), 0x65454a, { x: -0.67, y: 1.3, z: 1.59 }),
          part(G_BEV, 0x21191c, { x: 1.12, y: 1.66, sx: 0.73, sy: 1.53, sz: 2.82 }),
        ]),
        bodyMat,
      ),
    );

    const stacks = [
      { x: -1.02, z: -0.66, y: 3.06, h: 2, w: 0.88 },
      { x: -0.59, z: 0.62, y: 2.76, h: 1.25, w: 0.62 },
    ];
    const shell = [
      part(G_BEV, COPPER, { x: 0.04, y: 2.37, sx: 2.62, sy: 0.28, sz: 2.96 }),
      part(G_BEV, iron, { x: -0.36, y: 2.58, sx: 1.78, sy: 0.28, sz: 2.3 }),
      part(G_BEV, COPPER, { x: 0.1, y: 0.91, sx: 2.79, sy: 0.27, sz: 3.06 }),
      part(G_BEV, iron, { x: 1.42, y: 2.16, sx: 0.4, sy: 0.25, sz: 2.8 }),
      part(G_BEV, COPPER, { x: 1.44, y: 1.17, sx: 0.43, sy: 0.26, sz: 2.81 }),
      part(G_BEV, 0x986252, { x: 0.55, y: 2.7, rz: -0.32, sx: 1.04, sy: 0.19, sz: 0.68 }),
      part(G_BEV, iron, { x: 0.83, y: 2.66, rz: -0.32, sx: 0.28, sy: 0.26, sz: 0.86 }),
    ];
    for (const z of [-1.25, 1.25]) {
      shell.push(
        part(G_BEV, COPPER, { x: 1.46, y: 1.66, z, sx: 0.38, sy: 1.08, sz: 0.28 }),
        part(G_CYL6, BRASS, { x: 1.66, y: 1.94, z, rz: Math.PI / 2, sx: 0.17, sy: 0.07, sz: 0.17 }),
        part(G_CYL6, BRASS, { x: 1.66, y: 1.39, z, rz: Math.PI / 2, sx: 0.17, sy: 0.07, sz: 0.17 }),
      );
    }
    const heat = [1.4, 1.65, 1.9].map((y) => part(G_BEV, 0xffffff, { x: 1.5, y, sx: 0.08, sy: 0.117, sz: 2.22 }));
    for (const { x, y, z, h, w } of stacks) {
      const top = y + h * 0.5;
      shell.push(
        part(G_CYL8, iron, { x, y, z, sx: w, sy: h, sz: w }),
        part(G_CYL8, COPPER, { x, y: top - 0.13, z, sx: w * 1.25, sy: 0.28, sz: w * 1.25 }),
        part(G_TOR_SM, iron, { x, y: top + 0.03, z, rx: Math.PI / 2, sx: w, sy: w, sz: w }),
        part(G_CYL8, COPPER, { x, y: y - 0.22, z, sx: w * 1.12, sy: 0.19, sz: w * 1.12 }),
      );
      heat.push(part(G_CYL8, 0xffffff, { x, y: top + 0.01, z, sx: w * 0.7, sy: 0.04, sz: w * 0.7 }));
    }
    group.add(new MeshNode(mergeGeometries(shell), metal));
    group.add(new MeshNode(mergeGeometries(heat), glowMat));

    const exhaust = new Node();
    exhaust.position.set(stacks[0].x, stacks[0].y + stacks[0].h * 0.5 + 0.1, stacks[0].z);
    group.add(exhaust);
    pose.exhaust = exhaust;

    const makeEmberKingLeg = (side) => {
      const leg = new Node();
      leg.position.set(-0.15, 0.85, side * 0.98);
      leg.add(
        new MeshNode(
          mergeGeometries([
            part(G_CYL8, iron, { y: -0.32, sx: 0.69, sy: 0.7, sz: 0.69 }),
            part(G_CYL8, COPPER, { y: -0.39, sx: 0.82, sy: 0.16, sz: 0.82 }),
            part(G_BEV, iron, { x: 0.15, y: -0.69, sx: 1.48, sy: 0.32, sz: 1.04 }),
            part(G_BEV, 0x87615c, { x: 0.68, y: -0.68, sx: 0.44, sy: 0.22, sz: 0.98 }),
          ]),
          metal,
        ),
      );
      group.add(leg);
      return leg;
    };
    pose.legL = makeEmberKingLeg(-1);
    pose.legR = makeEmberKingLeg(1);

    // Low bellows and an offset, long-nosed anvil give the two attack arms different silhouettes.
    const armL = new Node();
    armL.position.set(0.25, 1.42, -1.7);
    armL.add(
      new MeshNode(
        mergeGeometries([
          part(G_CYL8, COPPER, { rz: -Math.PI / 2, sx: 0.75, sy: 0.55, sz: 0.75 }),
          part(G_BELL, iron, { x: 0.3, y: -0.18, rz: -Math.PI / 2, sx: 1.06, sy: 1.33, sz: 1.03 }),
          part(G_TOR_SM, COPPER, { x: 1.53, y: -0.18, ry: Math.PI / 2, sx: 0.95, sy: 0.95, sz: 0.95 }),
        ]),
        metal,
      ),
    );
    armL.add(
      new MeshNode(
        part(G_CYL8, 0xffffff, { x: 1.58, y: -0.18, rz: Math.PI / 2, sx: 0.55, sy: 0.08, sz: 0.55 }),
        glowMat,
      ),
    );
    group.add(armL);
    pose.armL = armL;

    const armR = new Node();
    armR.position.set(0.24, 1.47, 1.74);
    armR.add(
      new MeshNode(
        mergeGeometries([
          part(G_CYL8, COPPER, { rz: -Math.PI / 2, sx: 0.77, sy: 0.58, sz: 0.77 }),
          part(G_BEV, iron, { x: 0.75, sx: 1.48, sy: 0.64, sz: 0.67 }),
          part(G_CYL8, 0x654440, { x: 1.55, y: 0.38, rz: -0.22, sx: 0.37, sy: 1.37, sz: 0.38 }),
          part(G_BEV, iron, { x: 1.75, y: 0.85, sx: 1.66, sy: 0.66, sz: 1.02 }),
          part(G_BEV, COPPER, { x: 1.64, y: 1.19, sx: 1.65, sy: 0.21, sz: 1.11 }),
          part(G_CONE6, COPPER, { x: 2.73, y: 1.12, rz: -Math.PI / 2, sx: 0.47, sy: 0.76, sz: 0.76 }),
          part(G_BEV, 0x5c3c39, { x: 1.7, y: 0.53, sx: 1.46, sy: 0.23, sz: 1.02 }),
        ]),
        metal,
      ),
    );
    armR.add(new MeshNode(part(G_BEV, 0xffffff, { x: 1.75, y: 0.7, sx: 1.12, sy: 0.12, sz: 1.04 }), glowMat));
    group.add(armR);
    pose.armR = armR;

    // Overdrive lights a crest of cinders above the two exhaust outlets.
    phase2.scale.setScalar(1);
    for (const { x, y, z, h, w } of stacks) {
      const plumes = [-1, 0, 1].map((i) =>
        part(G_OCT, 0xffffff, {
          x: i * w * 0.21,
          y: i ? 0.38 : 0.56,
          rz: -i * 0.36,
          sx: w * 0.32,
          sy: i ? 0.68 : 1.15,
          sz: w * 0.44,
        }),
      );
      addMesh(phase2, mergeGeometries(plumes), overdriveMat, { x, y: y + h * 0.5, z, sy: 0.001 });
    }
  } else {
    // SUN DUNES — Vitrified Sun-Glass Leviathan (articulated mandibles + 7-segment dragon tail + sun-halo crest)
    const head = mergeGeometries([
      part(G_DOME, 0x623b24, { x: 0.54, y: 0.62, sx: 1.94, sy: 1.16, sz: 1.58 }),
      part(G_BEV, BRASS, { x: 0.78, y: 1.4, rz: -0.36, sx: 1.42, sy: 0.26, sz: 1.17 }),
      part(G_OCT, 0x8dd3b6, { x: 1.31, y: 1.47, rz: -0.38, sx: 0.72, sy: 0.24, sz: 0.69 }),
      part(sculptedCrystal(0.96, 2.02, 0.74, 701), 0x20a498, { x: -0.1, y: 1.35, z: -0.86, rx: -0.48, rz: 0.34 }),
      part(sculptedCrystal(0.96, 2.02, 0.74, 702), 0x20a498, { x: -0.1, y: 1.35, z: 0.86, rx: 0.48, rz: 0.34 }),
      part(sculptedCrystal(0.68, 1.46, 0.56, 703), 0x36c0b2, { x: 0.32, y: 1.56, z: 0, rz: 0.42 }),
      part(G_CONE6, 0x8e5d32, { x: 1.72, y: 1.06, rz: -Math.PI / 2, sx: 0.88, sy: 1.2, sz: 0.98 }),
    ]);
    group.add(new MeshNode(head, bodyMat));

    const makeWyrmJaw = (side) => {
      const jaw = new Node();
      jaw.position.set(1.38, 0.86, side * 0.52);
      jaw.add(new MeshNode(part(G_CONE6, BRASS, { x: 0.28, rz: -1.35, sx: 0.28, sy: 0.74, sz: 0.28 }), bodyMat));
      group.add(jaw);
      return jaw;
    };
    pose.jawL = makeWyrmJaw(-1);
    pose.jawR = makeWyrmJaw(1);

    const eyes = mergeGeometries([
      part(G_OCT, 0xffffff, { x: 1.32, y: 1.38, z: -0.6, sx: 0.4, sy: 0.26, sz: 0.28 }),
      part(G_OCT, 0xffffff, { x: 1.32, y: 1.38, z: 0.6, sx: 0.4, sy: 0.26, sz: 0.28 }),
      part(G_OCT, 0xffffff, { x: 0.38, y: 2.16, sx: 0.48, sy: 0.68, sz: 0.48 }),
    ]);
    group.add(new MeshNode(eyes, glowMat));

    const tail = [];
    for (let i = 1; i <= 7; i++) {
      const sc = 1 - i * 0.105;
      const seg = new Node();
      seg.position.set(-i * 0.88, 0.92 - i * 0.05, 0);
      const segParts = [
        part(G_DOME, i % 2 ? 0x90603b : 0x573a28, {
          x: 0.05,
          y: -0.4 * sc,
          sx: 0.98 + 0.26 * sc,
          sy: 0.96 * sc,
          sz: 1.34 * sc,
        }),
        part(G_BEV, BRASS, { x: 0.23, y: 0.12 * sc, sx: 0.17, sy: 0.23 * sc, sz: 1.13 * sc }),
        part(sculptedCrystal(0.46 * sc, 1.18 * sc, 0.46 * sc, 710 + i), 0x26b2a6, { y: 0.38 * sc }),
      ];
      if (i <= 4) {
        for (const side of [-1, 1]) {
          segParts.push(
            part(sculptedCrystal(0.36 * sc, 0.8 * sc, 0.36 * sc, 720 + i * side), 0x44877c, {
              x: 0.12,
              y: 0.15 * sc,
              z: side * 0.35 * sc,
              rx: side * 0.72,
              rz: 0.38,
            }),
          );
        }
      }
      if (i === 7) {
        segParts.push(part(G_OCT, BRASS, { x: -0.55, y: 0.18, sx: 0.74, sy: 0.22, sz: 0.58 }));
      }
      seg.add(new MeshNode(mergeGeometries(segParts), bodyMat));
      seg.add(
        new MeshNode(part(G_OCT, 0xffffff, { y: 0.76 * sc, sx: 0.26 * sc, sy: 0.34 * sc, sz: 0.26 * sc }), glowMat),
      );
      group.add(seg);
      tail.push({ m: seg, z: 0, i, baseX: -i * 0.88, baseY: 0.92 - i * 0.05 });
    }
    group.userData.tail = tail;

    // Phase 2 Overdrive: Radiant sun-crest halo behind dragon brow
    const p2Wyrm = [part(torus(1.45, 0.07, 5, 20), 0xffffff, { x: 0.2, y: 2.15, ry: Math.PI / 2 })];
    for (let i = 0; i < 5; i++) {
      const a = -1.1 + (i / 4) * 2.2;
      p2Wyrm.push(
        part(G_CONE6, 0xffffff, {
          x: 0.2,
          y: 2.15 + Math.cos(a) * 1.65,
          z: Math.sin(a) * 1.65,
          rx: a,
          sx: 0.18,
          sy: 0.52,
          sz: 0.18,
        }),
      );
    }
    phase2.add(new MeshNode(mergeGeometries(p2Wyrm), overdriveMat));
  }

  fadeMats.push(overdriveMat);
  group.userData.fadeMats = fadeMats;

  const restPose = [];
  group.traverse((node) => {
    restPose.push({
      node,
      position: node.position.clone(),
      rotation: { ...node.rotation },
      scale: node.scale.clone(),
    });
  });

  return {
    group,
    emissions: mats.map((mat) => ({ mat, idle: mat.emissive.clone() })),
    glowMat,
    overdriveMat,
    phase2,
    pose,
    spin,
    p2Scale: 0,
    resetPose() {
      this.p2Scale = 0;
      phase2.visible = false;
      for (const { node, position, rotation, scale } of restPose) {
        node.position.copy(position);
        node.rotation.copy(rotation);
        node.scale.copy(scale);
      }
    },
    updatePose(boss, time, dt) {
      const k = dampFactor(10, dt);
      const st = boss.st || "walk";
      const winding =
        st !== "walk" &&
        (st === "charge"
          ? !(boss.t2 > 0) || boss.sub === 0
          : boss.t < (st === "ring" && pose.exhaust ? 0.95 : (attackWindup[st] ?? 0.45)));
      const active = st !== "walk" && !winding;
      const walking = st === "walk";
      const rushing = st === "charge" && boss.sub === 1;

      // Visible Phase 2 / Overdrive progression
      const inPhase2 = boss.enraged || boss.phaseN >= 2;
      const targetP2 = inPhase2 ? 1 : 0;
      this.p2Scale += (targetP2 - this.p2Scale) * dampFactor(6, dt);
      if (this.p2Scale > 0.02) {
        phase2.visible = true;
        const expansion = this.p2Scale * (1 + Math.sin(time * 5.2) * 0.04);
        if (pose.exhaust) {
          for (const plume of phase2.children) plume.scale.y = expansion;
        } else {
          phase2.scale.setScalar(expansion);
        }
      } else {
        phase2.visible = false;
      }

      // Synchronized floating bob for Star Heart plinth + Phase 2 halo
      if (pose.coreBody) {
        const bobY = Math.sin(time * 1.5) * 0.15;
        pose.coreBody.position.y = 2.4 + bobY;
        phase2.position.y = bobY;
      }

      // Brood-Empress abdomen heave & pulse on eggs / summon / plague
      if (pose.abdomen) {
        const spawning = st === "eggs" || st === "summon" || st === "plague" || st === "burst";
        const swell = spawning
          ? 1 + Math.sin(time * (winding ? 10 : 16)) * (winding ? 0.11 : 0.16)
          : 1 + Math.sin(time * 2.8) * 0.035;
        pose.abdomen.scale.set(swell, 1 / Math.sqrt(swell), swell);
        pose.abdomen.rotation.z = spawning ? (winding ? 0.16 : -0.1) : Math.sin(time * 2.2) * 0.04;
      }

      // Articulated walking strides for bipedal bosses (Bell Keeper & Ember King)
      if (pose.legL && pose.legR) {
        const strideFreq = rushing ? 13.5 : 6.2;
        const strideAmp = rushing ? 0.54 : walking ? 0.36 : 0;
        const targetLegL = strideAmp ? Math.sin(time * strideFreq) * strideAmp : winding ? -0.18 : 0.12;
        const targetLegR = strideAmp ? -targetLegL : winding ? 0.18 : -0.12;
        pose.legL.rotation.z += (targetLegL - pose.legL.rotation.z) * k;
        pose.legR.rotation.z += (targetLegR - pose.legR.rotation.z) * k;
      }

      // 6-legged tripod skitter gait for Brood-Empress Queen
      if (pose.legs) {
        const freq = walking ? 7.2 : 11.0;
        const amp = walking ? 0.32 : winding ? 0.12 : 0.24;
        for (const l of pose.legs) {
          const tripod = (l.idx + (l.side > 0 ? 1 : 0)) % 2 ? 1 : -1;
          const swing = Math.sin(time * freq + tripod * Math.PI * 0.5) * amp;
          const brace = st === "burst" || st === "plague" || st === "eggs" ? l.side * (winding ? -0.22 : 0.18) : 0;
          l.node.rotation.z += (swing - l.node.rotation.z) * k;
          l.node.rotation.x += (brace - l.node.rotation.x) * k;
        }
      }

      // Attack-specific arm & weapon choreography (stomp/ring/carillon, crucible/trench, charge, barrage/firestorm/rain)
      if (pose.armL && pose.armR) {
        let pitchL = Math.sin(time * 5.5) * (walking ? 0.2 : 0.05);
        let pitchR = -pitchL;
        let splayL = 0;
        let splayR = 0;
        if (st === "stomp" || st === "ring" || st === "bellCage" || st === "crucible" || st === "trench") {
          // Overhead double-arm seismic/anvil slam
          pitchL = pitchR = winding ? 1.12 : active ? -0.78 : 0;
          splayL = winding ? 0.22 : -0.12;
          splayR = -splayL;
        } else if (st === "carillon") {
          // Alternating rhythmic bell-tower tolls
          const toll = Math.sin(time * 11.5);
          pitchL = winding ? 0.92 : toll * 0.68;
          pitchR = winding ? -0.28 : -toll * 0.68;
          splayL = 0.22;
          splayR = -0.22;
        } else if (st === "charge") {
          // Braced shoulder-ram windup -> low forward thrust
          pitchL = winding ? -0.44 : -0.62;
          pitchR = winding ? 0.68 : -0.36;
          splayL = winding ? -0.2 : -0.14;
          splayR = winding ? -0.2 : 0.12;
        } else if (st === "barrage") {
          const recovery = Math.min(1, Math.max(0, (boss.t - attackWindup.barrage) / 0.55));
          pitchL = winding ? 0.52 : -0.32 * (1 - recovery);
          pitchR = winding ? 1.1 : -0.92 * (1 - recovery);
          splayL = winding ? 0.14 : 0;
          splayR = winding ? -0.1 : 0;
        } else if (st === "firestorm" || st === "rain") {
          // Raise the kiln tools, then cycle them in rhythm with the volleys.
          pitchL = winding ? 0.96 : -0.52 + Math.sin(time * 12) * 0.28;
          pitchR = winding ? 1.08 : -0.58 + Math.sin(time * 12) * 0.32;
          splayL = winding ? 0.28 : -0.1;
          splayR = winding ? -0.28 : 0.1;
        } else if (st !== "walk") {
          pitchL = pitchR = winding ? 0.76 : active ? -0.46 : 0;
          splayL = winding ? 0.24 : 0.1;
          splayR = -splayL;
        }
        pose.armL.rotation.z += (pitchL - pose.armL.rotation.z) * k;
        pose.armR.rotation.z += (pitchR - pose.armR.rotation.z) * k;
        pose.armL.rotation.y += (splayL - pose.armL.rotation.y) * k;
        pose.armR.rotation.y += (splayR - pose.armR.rotation.y) * k;
      }

      if (pose.jawL && pose.jawR) {
        const beamLike = st === "sunlance" || st === "noon" || st === "sweep";
        const gape = beamLike
          ? winding
            ? 0.58
            : 0.48 + Math.sin(time * 20) * 0.1
          : st !== "walk"
            ? winding
              ? 0.46
              : 0.24 + Math.sin(time * 16) * 0.16
            : 0.06 + Math.sin(time * 3.2) * 0.05;
        pose.jawL.rotation.y += (gape - pose.jawL.rotation.y) * k;
        pose.jawR.rotation.y += (-gape - pose.jawR.rotation.y) * k;
      }

      if (pose.wingL && pose.wingR) {
        const beamLike = st === "frostbeam" || st === "whiteout" || st === "sweep";
        const flare = beamLike
          ? winding
            ? 0.68
            : -0.38 + Math.sin(time * 10) * 0.08
          : st !== "walk"
            ? winding
              ? 0.44
              : -0.24
            : Math.sin(time * 2.4) * 0.12;
        const lean = beamLike ? (winding ? 0.24 : -0.22) : 0;
        pose.wingL.rotation.x += (-flare - pose.wingL.rotation.x) * k;
        pose.wingR.rotation.x += (flare - pose.wingR.rotation.x) * k;
        pose.wingL.rotation.z += (lean - pose.wingL.rotation.z) * k;
        pose.wingR.rotation.z += (lean - pose.wingR.rotation.z) * k;
      }

      if (pose.pylons) {
        const heavy = st === "cross" || st === "collapse" || st === "spiral";
        const expand = heavy
          ? winding
            ? 1.28
            : 1.16
          : st !== "walk"
            ? winding
              ? 1.18
              : 1.08
            : 1.0 + Math.sin(time * 2.0) * 0.04;
        const cur = pose.pylons.scale.x + (expand - pose.pylons.scale.x) * k;
        pose.pylons.scale.set(cur, 1, cur);
        pose.pylons.rotation.y += dt * (heavy ? 2.1 : st !== "walk" ? 1.4 : 0.45);
      }
    },
  };
}
