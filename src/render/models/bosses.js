import { Node, MeshNode } from "../../engine/scene.js";
import { worldMaterial, enemySurface, emissiveMaterial } from "../materials.js";
import {
  mergeGeometries,
  torus,
  sculptedCap,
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
  G_TOR,
  COPPER,
  G_BOX,
} from "./kit.js";
import { TAU, dampFactor } from "../../core/util.js";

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
    const hull = mergeGeometries([
      part(G_DOME, 0x2d5e48, { x: 0.96, y: 0.94, sx: 1.56, sy: 1.08, sz: 1.66 }),
      part(G_CONE6, BRASS, { x: 1.56, y: 1.96, z: -0.44, rz: -0.62, sx: 0.14, sy: 0.72, sz: 0.14 }),
      part(G_CONE6, BRASS, { x: 1.56, y: 1.96, z: 0.44, rz: -0.62, sx: 0.14, sy: 0.72, sz: 0.14 }),
      part(sculptedCap(2.04, 1.16, 313), 0x2e8f66, { x: -0.22, y: 1.76 }),
      part(sculptedCap(0.78, 0.5, 325), 0x3ea67a, { x: -1.08, y: 1.88, z: -0.96 }),
      part(sculptedCap(0.78, 0.5, 331), 0x3ea67a, { x: -1.08, y: 1.88, z: 0.96 }),
      part(sculptedCap(0.64, 0.44, 337), 0x4eb88a, { x: 0.78, y: 1.84, z: 0 }),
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
      part(G_TOR, 0xffffff, { x: -0.22, y: 1.82, rx: Math.PI / 2, sx: 2.75, sy: 2.75, sz: 2.75 }),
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
    // SNOW RIDGE — Cathedral Frost-Prism Seraph (articulated sapphire wing-spires + overdrive aurora corona)
    const iceMat = worldMaterial({
      surface: "ice",
      vertexColors: true,
      biomeSkin: true,
    });
    mats.push(iceMat);
    fadeMats.push(iceMat);
    const coreCrystal = mergeGeometries([
      part(sculptedCrystal(2.05, 3.75, 2.05, 411), 0x164674, { y: 0.35 }),
      part(G_OCT, 0x2c78ae, { y: 2.15, sx: 1.95, sy: 2.55, sz: 1.95 }),
      part(G_OCT, 0x8ad0f0, { y: 3.75, sx: 0.76, sy: 1.12, sz: 0.76 }),
      part(G_TOR, BRASS, { y: 1.25, rx: Math.PI / 2, sx: 1.56, sy: 1.56, sz: 1.56 }),
      part(G_TOR, BRASS, { y: 3.05, rx: Math.PI / 2, sx: 1.18, sy: 1.18, sz: 1.18 }),
    ]);
    group.add(new MeshNode(coreCrystal, iceMat));

    const makeWing = (side) => {
      const wNode = new Node();
      wNode.position.set(0, 2.25, side * 1.35);
      wNode.add(
        new MeshNode(
          mergeGeometries([
            part(sculptedCrystal(0.66, 2.5, 0.58, side > 0 ? 441 : 442), 0x48a8de, {
              y: -0.45,
              z: side * 0.58,
              rx: side * 0.69,
            }),
            part(G_OCT, BRASS, { z: side * 0.2, sx: 0.24, sy: 0.56, sz: 0.24 }),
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
          y: -0.55,
          z: Math.sin(a) * 1.98,
          ry: a,
          rz: 0.28,
        });
      }),
    );
    ringA.add(new MeshNode(ringAGeo, bodyMat));
    group.add(ringA);
    spin.push({ m: ringA, ax: "y", v: 1.15 });

    const ringB = addMesh(group, torus(2.02, 0.08, 6, 22), glowMat, { y: 2.05, rx: 0.54 });
    const ringC = addMesh(group, torus(2.42, 0.065, 5, 22), glowMat, { y: 2.05, rz: -0.62 });
    spin.push({ m: ringB, ax: "z", v: -1.45 }, { m: ringC, ax: "x", v: 1.1 });
    addMesh(group, octahedron(0.86), glowMat, { y: 2.08, sx: 1.0, sy: 1.55, sz: 1.0 });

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

    const r1 = addMesh(group, torus(1.88, 0.1, 6, 24), glowMat, { y: 2.4, rx: 0.55 });
    const r2Mat = worldMaterial({ vertexColors: true, surface: "metal" });
    mats.push(r2Mat);
    fadeMats.push(r2Mat);
    const r2 = new Node();
    r2.position.set(0, 2.4, 0);
    r2.rotation.z = 0.85;
    r2.add(
      new MeshNode(
        mergeGeometries([
          part(torus(2.4, 0.09, 5, 24), BRASS, {}),
          ...Array.from({ length: 4 }, (_, i) => {
            const a = (i / 4) * TAU;
            return part(G_OCT, IVORY, { x: Math.cos(a) * 2.4, y: Math.sin(a) * 2.4, sx: 0.36, sy: 0.36, sz: 0.36 });
          }),
        ]),
        r2Mat,
      ),
    );
    group.add(r2);
    const r3 = addMesh(group, torus(2.86, 0.075, 5, 24), glowMat, { y: 2.4, rx: -0.68 });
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
    // EMBER HILL — Hunched Dwarven Furnace-Titan: wide boiler hunchback, twin tall smokestack pipes,
    // glowing iron rib-grate chest, articulated walking forge-legs & clearance-safe colossal Anvil Maul!
    const hull = mergeGeometries([
      // Broad hunched lower-slung furnace boiler torso (wider & forward-hunched vs upright bellkeeper)
      part(G_BEV, 0x50343a, { x: -0.14, y: 1.18, sx: 2.32, sy: 1.12, sz: 2.94 }),
      part(G_DOME, 0x67483e, { x: -0.46, y: 1.88, rz: -0.28, sx: 2.68, sy: 1.62, sz: 3.18 }),
      part(G_TOR_SM, COPPER, { x: -0.28, y: 1.72, rx: Math.PI / 2, sx: 2.52, sy: 2.94, sz: 2.52 }),
      // Curved dark-iron furnace rib-grate bars encasing the roaring chest core
      ...[-0.62, -0.22, 0.22, 0.62].map((rzOff) =>
        part(G_BEV, 0x1a1012, { x: 1.24, y: 1.78, z: rzOff, rz: -0.24, sx: 0.18, sy: 1.22, sz: 0.16 }),
      ),
      part(G_BEV, COPPER, { x: 1.16, y: 2.34, sx: 0.24, sy: 0.18, sz: 1.62 }),
      part(G_BEV, COPPER, { x: 1.28, y: 1.24, sx: 0.24, sy: 0.18, sz: 1.62 }),
      // Jagged basalt shoulder bastions
      part(sculptedCrystal(1.16, 1.92, 1.16, 601), 0x321b1d, { x: 0.04, y: 2.02, z: -1.86, rx: -0.46 }),
      part(sculptedCrystal(1.16, 1.92, 1.16, 602), 0x321b1d, { x: 0.04, y: 2.02, z: 1.86, rx: 0.46 }),
      // Twin tall crooked copper-and-iron furnace smokestack pipes rising from the hunched boiler back
      part(G_CYL8, 0x261517, { x: -0.96, y: 3.18, z: -0.96, rx: -0.14, rz: 0.24, sx: 0.54, sy: 1.92, sz: 0.54 }),
      part(G_BELL, COPPER, { x: -1.16, y: 3.96, z: -1.08, rx: -0.14, rz: 0.24, sx: 0.72, sy: 0.54, sz: 0.72 }),
      part(G_CYL8, 0x261517, { x: -0.96, y: 3.34, z: 0.96, rx: 0.14, rz: 0.2, sx: 0.58, sy: 2.18, sz: 0.58 }),
      part(G_BELL, COPPER, { x: -1.18, y: 4.24, z: 1.1, rx: 0.14, rz: 0.2, sx: 0.76, sy: 0.56, sz: 0.76 }),
      // Low-set horned iron forge-helm nestled forward beneath the hunched back
      part(G_BEV, 0x2d1a1c, { x: 0.88, y: 2.48, sx: 1.04, sy: 0.76, sz: 1.16 }),
      part(G_CONE6, BRASS, { x: 1.14, y: 2.84, z: -0.64, rx: -0.62, rz: -0.68, sx: 0.28, sy: 0.84, sz: 0.28 }),
      part(G_CONE6, BRASS, { x: 1.14, y: 2.84, z: 0.64, rx: 0.62, rz: -0.68, sx: 0.28, sy: 0.84, sz: 0.28 }),
    ]);
    group.add(new MeshNode(hull, bodyMat));

    // Articulated stomping basalt-iron forge legs
    const makeTyrantLeg = (side) => {
      const leg = new Node();
      leg.position.set(0.02, 0.82, side * 0.96);
      leg.add(
        new MeshNode(
          mergeGeometries([
            part(G_BEV, 0x2c1b1d, { y: -0.26, sx: 0.84, sy: 0.58, sz: 0.78 }),
            part(G_TOR_SM, COPPER, { y: -0.44, rx: Math.PI / 2, sx: 0.88, sy: 0.88, sz: 0.88 }),
            part(G_DOME, 0x201315, { x: 0.12, y: -0.82, sx: 1.38, sy: 0.68, sz: 0.98 }),
          ]),
          bodyMat,
        ),
      );
      group.add(leg);
      return leg;
    };
    pose.legL = makeTyrantLeg(-1);
    pose.legR = makeTyrantLeg(1);

    // Left forge-bellows gauntlet arm (braces/slams & mirrors overhead crucible/trench strikes)
    const armL = new Node();
    armL.position.set(0.42, 1.64, -1.76);
    armL.add(
      new MeshNode(
        mergeGeometries([
          part(G_SPH, COPPER, { sx: 0.62, sy: 0.62, sz: 0.62 }),
          part(G_BEV, 0x562c26, { x: 0.88, y: -0.18, sx: 1.34, sy: 0.84, sz: 0.84 }),
          part(G_TOR_SM, BRASS, { x: 0.86, y: -0.18, ry: Math.PI / 2, sx: 0.96, sy: 0.96, sz: 0.96 }),
        ]),
        bodyMat,
      ),
    );
    armL.add(new MeshNode(part(G_OCT, 0xffffff, { x: 1.52, y: -0.18, sx: 0.44, sy: 0.44, sz: 0.44 }), glowMat));
    group.add(armL);

    // Right arm wielding the colossal dwarven Anvil Maul — positioned cleanly outside the torso (zero clipping)
    const armR = new Node();
    armR.position.set(0.42, 1.66, 1.74);
    armR.add(
      new MeshNode(
        mergeGeometries([
          part(G_SPH, COPPER, { sx: 0.64, sy: 0.64, sz: 0.64 }),
          part(G_BEV, 0x562c26, { x: 0.82, y: -0.16, sx: 1.24, sy: 0.78, sz: 0.78 }),
          // Heavy iron-and-copper maul haft extending forward & upward outside shoulder line
          part(G_CYL8, IRON, { x: 1.48, y: 0.22, z: -0.14, rx: 0.14, rz: -0.26, sx: 0.24, sy: 2.55, sz: 0.24 }),
          part(G_TOR_SM, BRASS, { x: 1.72, y: 0.96, z: -0.28, rx: Math.PI / 2, sx: 0.46, sy: 0.46, sz: 0.46 }),
          // Massive forged anvil-head maul with glowing furnace faces
          part(G_BEV, 0x3b2222, { x: 1.82, y: 1.36, z: -0.34, ry: 0.1, sx: 1.66, sy: 1.0, sz: 1.16 }),
          part(G_BEV, COPPER, { x: 1.82, y: 1.36, z: -0.34, ry: 0.1, sx: 1.72, sy: 0.24, sz: 1.22 }),
          part(G_CONE6, BRASS, { x: 2.74, y: 1.36, z: -0.42, rz: -Math.PI / 2, sx: 0.7, sy: 0.48, sz: 0.7 }),
        ]),
        bodyMat,
      ),
    );
    armR.add(
      new MeshNode(
        mergeGeometries([
          part(G_BOX, 0xffffff, { x: 1.82, y: 0.9, z: -0.34, ry: 0.1, sx: 1.36, sy: 0.18, sz: 0.92 }),
          part(G_OCT, 0xffffff, { x: 1.82, y: 1.84, z: -0.34, sx: 0.44, sy: 0.34, sz: 0.44 }),
        ]),
        glowMat,
      ),
    );
    group.add(armR);
    pose.armL = armL;
    pose.armR = armR;

    const forgeGlow = mergeGeometries([
      part(G_SPH, 0xffffff, { x: 0.96, y: 1.78, sx: 0.98, sy: 1.06, sz: 1.38 }),
      part(G_BOX, 0xffffff, { x: 1.44, y: 2.54, sx: 0.16, sy: 0.22, sz: 0.84 }),
      part(G_OCT, 0xffffff, { x: -1.22, y: 4.38, z: -1.12, sx: 0.42, sy: 0.52, sz: 0.42 }),
      part(G_OCT, 0xffffff, { x: -1.24, y: 4.68, z: 1.14, sx: 0.46, sy: 0.58, sz: 0.46 }),
    ]);
    group.add(new MeshNode(forgeGlow, glowMat));
    const crown = addMesh(group, torus(1.26, 0.09, 6, 20), glowMat, { x: -0.45, y: 3.68, rx: Math.PI / 2 });
    spin.push({ m: crown, ax: "z", v: 1.35 });

    // Phase 2 Overdrive: Roaring forge-flame plumes & molten anvil halo
    phase2.add(
      new MeshNode(
        mergeGeometries([
          part(torus(2.15, 0.08, 5, 22), 0xffffff, { x: -0.45, y: 3.92, rx: Math.PI / 2 }),
          part(G_OCT, 0xffffff, { x: -1.22, y: 4.92, z: -1.12, sx: 0.52, sy: 0.88, sz: 0.52 }),
          part(G_OCT, 0xffffff, { x: -1.24, y: 5.26, z: 1.14, sx: 0.56, sy: 0.94, sz: 0.56 }),
        ]),
        overdriveMat,
      ),
    );
  } else {
    // SUN DUNES — Vitrified Sun-Glass Leviathan (articulated mandibles + 7-segment dragon tail + sun-halo crest)
    const head = mergeGeometries([
      part(G_DOME, 0x623b24, { x: 0.54, y: 0.62, sx: 1.94, sy: 1.16, sz: 1.58 }),
      part(G_BEV, BRASS, { x: 0.72, y: 1.58, sx: 1.18, sy: 0.24, sz: 1.14 }),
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
        part(G_DOME, i % 2 ? 0x74462a : 0x4c2e1e, {
          x: 0.05,
          y: -0.4 * sc,
          sx: 0.98 + 0.26 * sc,
          sy: 0.96 * sc,
          sz: 1.34 * sc,
        }),
        part(sculptedCrystal(0.46 * sc, 1.18 * sc, 0.46 * sc, 710 + i), 0x26b2a6, { y: 0.38 * sc }),
      ];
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
    mats,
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
      const winding = st !== "walk" && (boss.sub === 0 || boss.charging);
      const active = st !== "walk" && !winding;
      const walking = st === "walk";
      const rushing = st === "charge" && boss.sub === 1;

      // Visible Phase 2 / Overdrive progression
      const inPhase2 = !!(boss.enraged || (boss.phaseN && boss.phaseN >= 2) || boss.hp < boss.maxHp * 0.52);
      const targetP2 = inPhase2 ? 1 : 0;
      this.p2Scale += (targetP2 - this.p2Scale) * dampFactor(6, dt);
      if (this.p2Scale > 0.02) {
        phase2.visible = true;
        phase2.scale.setScalar(this.p2Scale * (1 + Math.sin(time * 5.2) * 0.04));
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

      // Articulated walking strides for bipedal bosses (bellkeeper & tyrant)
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
        } else if (st === "barrage" || st === "firestorm" || st === "rain") {
          // Synchronized bellows raise -> heavy rhythmic anvil maul slam!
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
