// The Guardians who take the Wayfarer's seat for the last duel of each land. Each model stands on y = 0 facing +x
// and returns { group, update(t, dt, state) } where state = { phase (1|2), flinch (0..1) }.
// Only the Guardians of the built lands live here; a new land adds its Guardian.
import { Node, MeshNode } from "../engine/scene.js";
import { mergeGeometries, torus, sculptedCrystal, octahedron } from "../engine/geometry.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import { part, addMesh, G_DOME, G_CONE6, G_CYL6, G_CYL8, G_SPH, G_BELL, G_OCT, G_TOR_SM } from "./kit.js";

const TAU = Math.PI * 2;
const damp = (rate, dt) => 1 - Math.exp(-rate * dt);

export const GUARDIAN_ACCENT = { blossomStag: 0xffb0d0, iceCrystal: 0x9fe8ff };

export function buildGuardian(type) {
  const accentHex = GUARDIAN_ACCENT[type] ?? 0xffc080;
  const group = new Node();
  group.rotation.order = "YZX";
  const bodyMat = worldMaterial({ surface: type === "iceCrystal" ? "crystal" : "organic", vertexColors: true });
  const glowMat = emissiveMaterial({ color: accentHex, emissiveIntensity: 1.24, transparent: true, opacity: 1 });
  const bloomMat = emissiveMaterial({ color: accentHex, emissiveIntensity: 1.65, transparent: true, opacity: 0.95 });
  const pose = {};
  const phase2 = new Node();
  phase2.scale.setScalar(0.001);
  phase2.visible = false;
  group.add(phase2);

  if (type === "blossomStag") {
    // BLOSSOM MEADOW — The Blossom Stag: a great moss-and-bark stag whose antlers are flowering branches,
    // with a swinging bluebell lantern at its breast and four striding legs ending in mossy hooves.
    const COAT = 0x8a5e3a;
    const COAT_LIGHT = 0xc8986a;
    const BARK = 0x5e4028;
    const MOSS = 0x5f9a42;
    const PINK = 0xff9ec4;
    const BLUSH = 0xffd2e2;
    const hull = [
      // Barrel body, chest and haunch, with a cream belly
      part(G_SPH, COAT, { x: -0.1, y: 2.3, sx: 3.2, sy: 1.5, sz: 1.6 }),
      part(G_SPH, COAT, { x: 1.0, y: 2.5, sx: 1.7, sy: 1.6, sz: 1.5 }),
      part(G_SPH, COAT, { x: -1.2, y: 2.4, sx: 1.6, sy: 1.5, sz: 1.5 }),
      part(G_SPH, COAT_LIGHT, { x: 0.1, y: 1.9, sx: 2.6, sy: 0.8, sz: 1.2 }),
      // Moss mantle over the shoulders and spine, sprinkled with little flowers
      part(G_DOME, MOSS, { x: 0.6, y: 2.9, sx: 2.0, sy: 0.6, sz: 1.5 }),
      part(G_DOME, MOSS, { x: -0.8, y: 2.85, sx: 1.6, sy: 0.4, sz: 1.3 }),
      ...[
        [0.9, 3.42, -0.4],
        [0.2, 3.36, 0.5],
        [-0.6, 3.2, -0.3],
        [-1.2, 3.1, 0.35],
        [1.4, 3.3, 0.3],
      ].map(([x, y, z], i) => part(G_SPH, i % 2 ? BLUSH : 0xfff4c8, { x, y, z, sx: 0.22, sy: 0.14, sz: 0.22 })),
      // Neck rising forward to the head
      part(G_CYL8, COAT, { x: 1.7, y: 3.3, rz: -0.62, sx: 0.9, sy: 1.6, sz: 0.8 }),
      part(G_DOME, MOSS, { x: 1.62, y: 3.5, rz: -0.62, sx: 0.96, sy: 0.6, sz: 0.86 }),
      part(G_SPH, COAT, { x: 2.3, y: 4.1, sx: 0.9, sy: 0.8, sz: 0.74 }),
      part(G_CONE6, COAT_LIGHT, { x: 2.9, y: 3.92, rz: -Math.PI / 2 - 0.2, sx: 0.56, sy: 0.9, sz: 0.5 }),
      part(G_SPH, 0x3a2418, { x: 3.34, y: 3.84, sx: 0.2, sy: 0.16, sz: 0.24 }),
      // Leaf-shaped ears
      part(G_OCT, COAT_LIGHT, { x: 2.0, y: 4.42, z: -0.5, rx: -0.9, sx: 0.5, sy: 0.12, sz: 0.24 }),
      part(G_OCT, COAT_LIGHT, { x: 2.0, y: 4.42, z: 0.5, rx: 0.9, sx: 0.5, sy: 0.12, sz: 0.24 }),
      // Short bark-tufted tail
      part(G_CONE6, COAT_LIGHT, { x: -2.0, y: 2.9, rz: 1.1, sx: 0.4, sy: 0.6, sz: 0.36 }),
      // Garland collar of blossoms around the neck
      ...Array.from({ length: 7 }, (_, i) => {
        const a = (i / 7) * TAU;
        return part(G_SPH, i % 2 ? PINK : BLUSH, {
          x: 1.5 + Math.cos(a) * 0.12,
          y: 3.1 + Math.sin(a) * 0.5,
          z: Math.cos(a) * 0.6,
          sx: 0.3,
          sy: 0.24,
          sz: 0.3,
        });
      }),
    ];
    group.add(new MeshNode(mergeGeometries(hull), bodyMat));

    // Bluebell lantern swinging from the garland: the glowing heart of the meadow
    const casting = new Node();
    casting.position.set(1.62, 2.7, 0);
    casting.add(
      new MeshNode(
        mergeGeometries([
          part(G_CYL8, BARK, { y: -0.3, sx: 0.06, sy: 0.6, sz: 0.06 }),
          part(G_BELL, 0x7a8ee8, { y: -1.12, rx: Math.PI, sx: 0.86, sy: 0.6, sz: 0.86 }),
          part(G_OCT, 0x4f8a3a, { y: -0.56, sx: 0.5, sy: 0.12, sz: 0.5 }),
        ]),
        bodyMat,
      ),
    );
    casting.add(
      new MeshNode(
        mergeGeometries([
          part(G_SPH, 0xffffff, { y: -1.16, sx: 0.46, sy: 0.46, sz: 0.46 }),
          part(G_OCT, 0xffffff, { y: -1.5, sx: 0.16, sy: 0.2, sz: 0.16 }),
        ]),
        glowMat,
      ),
    );
    group.add(casting);
    pose.casting = casting;

    // Four striding legs: front pair on legL/legR, hind pair on hindL/hindR (opposite phase)
    const makeLeg = (x, side) => {
      const leg = new Node();
      leg.position.set(x, 2.1, side * 0.72);
      leg.add(
        new MeshNode(
          mergeGeometries([
            part(G_SPH, COAT, { y: -0.1, sx: 0.66, sy: 0.8, sz: 0.56 }),
            part(G_CYL8, COAT, { y: -0.9, sx: 0.36, sy: 1.1, sz: 0.36 }),
            part(G_CYL8, COAT_LIGHT, { y: -1.7, sx: 0.26, sy: 0.7, sz: 0.26 }),
            part(G_TOR_SM, MOSS, { y: -1.7, rx: Math.PI / 2, sx: 0.4, sy: 0.4, sz: 0.4 }),
            part(G_DOME, 0x3a2a20, { x: 0.06, y: -2.1, sx: 0.44, sy: 0.24, sz: 0.4 }),
          ]),
          bodyMat,
        ),
      );
      group.add(leg);
      return leg;
    };
    pose.legL = makeLeg(1.1, -1);
    pose.legR = makeLeg(1.1, 1);
    pose.hindL = makeLeg(-1.3, -1);
    pose.hindR = makeLeg(-1.3, 1);

    // Antlers are flowering branches; they sway as it breathes and toss when it is struck
    const makeAntler = (side) => {
      const antler = new Node();
      antler.position.set(2.1, 4.5, side * 0.3);
      const branch = [
        part(G_CYL8, BARK, { x: -0.1, y: 0.5, z: side * 0.3, rx: side * -0.55, rz: 0.2, sx: 0.16, sy: 1.1, sz: 0.16 }),
        part(G_CYL8, BARK, { x: -0.34, y: 1.2, z: side * 0.82, rx: side * -0.9, rz: 0.4, sx: 0.12, sy: 0.9, sz: 0.12 }),
        part(G_CYL8, BARK, { x: 0.2, y: 1.1, z: side * 0.5, rx: side * -0.2, rz: -0.5, sx: 0.1, sy: 0.7, sz: 0.1 }),
        part(G_CYL8, BARK, { x: -0.5, y: 0.9, z: side * 0.5, rx: side * -0.3, rz: 0.9, sx: 0.1, sy: 0.6, sz: 0.1 }),
        part(G_CONE6, BARK, { x: -0.1, y: 1.7, z: side * 0.48, rx: side * -0.2, sx: 0.1, sy: 0.5, sz: 0.1 }),
        part(G_OCT, MOSS, { x: 0.36, y: 1.38, z: side * 0.56, rz: -0.6, sx: 0.4, sy: 0.08, sz: 0.2 }),
        part(G_OCT, MOSS, { x: -0.7, y: 1.12, z: side * 0.7, rz: 0.7, sx: 0.36, sy: 0.08, sz: 0.2 }),
      ];
      const blooms = [
        [-0.52, 1.6, 1.16, 0.34],
        [0.36, 1.48, 0.6, 0.3],
        [-0.12, 2.0, 0.5, 0.32],
        [-0.8, 1.18, 0.66, 0.26],
        [0.02, 0.9, 0.62, 0.22],
      ];
      for (const [x, y, z, r] of blooms)
        branch.push(part(G_SPH, PINK, { x, y, z: side * z, sx: r, sy: r * 0.8, sz: r }));
      antler.add(new MeshNode(mergeGeometries(branch), bodyMat));
      antler.add(
        new MeshNode(
          mergeGeometries(
            blooms.map(([x, y, z, r]) =>
              part(G_SPH, 0xffffff, { x, y: y + r * 0.32, z: side * z, sx: r * 0.4, sy: r * 0.3, sz: r * 0.4 }),
            ),
          ),
          glowMat,
        ),
      );
      group.add(antler);
      return antler;
    };
    pose.antlerL = makeAntler(-1);
    pose.antlerR = makeAntler(1);

    // Dark, glossy deer eyes with a little catch-light (painted, never glowing)
    group.add(
      new MeshNode(
        mergeGeometries([
          part(G_SPH, 0x2a1a14, { x: 2.7, y: 4.24, z: -0.38, sx: 0.16, sy: 0.18, sz: 0.12 }),
          part(G_SPH, 0x2a1a14, { x: 2.7, y: 4.24, z: 0.38, sx: 0.16, sy: 0.18, sz: 0.12 }),
          part(G_SPH, 0xfff6e8, { x: 2.8, y: 4.3, z: -0.42, sx: 0.05, sy: 0.05, sz: 0.04 }),
          part(G_SPH, 0xfff6e8, { x: 2.8, y: 4.3, z: 0.42, sx: 0.05, sy: 0.05, sz: 0.04 }),
        ]),
        bodyMat,
      ),
    );

    // Second phase: the mossy back bursts into a glowing ridge of full blossoms.
    phase2.position.set(-0.2, 3.3, 0);
    phase2.add(
      new MeshNode(
        mergeGeometries(
          [-2, -1, 0, 1, 2].flatMap((i) => [
            part(G_SPH, 0xffffff, {
              x: i * 0.62,
              y: 0.24 + (2 - Math.abs(i)) * 0.1,
              z: (i % 2) * 0.3 - 0.15,
              sx: 0.5 - Math.abs(i) * 0.04,
              sy: 0.34,
              sz: 0.5 - Math.abs(i) * 0.04,
            }),
            part(G_OCT, 0xffffff, { x: i * 0.62, y: 0.6 + (2 - Math.abs(i)) * 0.1, sx: 0.16, sy: 0.3, sz: 0.16 }),
          ]),
        ),
        bloomMat,
      ),
    );
  } else if (type === "iceCrystal") {
    // Glacial spires suspend a crystal above an engraved, silver-blue plinth.
    const silver = 0xa2c2d0;
    const iceMat = worldMaterial({ surface: "ice", vertexColors: true });
    const coreCrystal = mergeGeometries([
      part(G_CYL6, 0x315675, { y: 0.58, sx: 2.17, sy: 0.55, sz: 2.17 }),
      part(G_CYL6, silver, { y: 0.91, sx: 1.97, sy: 0.19, sz: 1.97 }),
      part(sculptedCrystal(1.68, 3.94, 1.66, 411), 0x256b9d, { x: -0.14, y: 0.92, rz: -0.19 }),
      part(sculptedCrystal(1.16, 2.82, 1.16, 417), 0x1e5c92, { x: -0.47, y: 0.86, z: 0.42, rx: 0.1, rz: 0.15 }),
      part(sculptedCrystal(0.82, 2.5, 0.9, 418), 0x9fd3e6, { x: 0.92, y: 1.0, z: -0.86, rx: -0.34, rz: -0.46 }),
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
    pose.ring = ringA;

    addMesh(group, torus(1.07, 0.055, 5, 18), glowMat, { y: 0.92, rx: Math.PI / 2 });
    // Glowing heart shard set into the plinth at the foot of the main spire.
    addMesh(group, octahedron(0.38), glowMat, { x: 1.18, y: 1.32, z: 0.42, rz: -0.3, sx: 0.5, sy: 1.25, sz: 0.62 });

    // Second phase: detached frost lances fan out around the glacier.
    phase2.position.y = 2.08;
    phase2.add(
      new MeshNode(
        mergeGeometries(
          Array.from({ length: 5 }, (_, i) => {
            const a = (i * TAU) / 5 + 0.35;
            return part(G_OCT, 0xffffff, {
              x: Math.cos(a) * 2.42,
              z: Math.sin(a) * 2.42,
              y: 0.52,
              ry: -a,
              rz: -0.61,
              sx: 0.4,
              sy: 2.18 - (i % 2) * 0.45,
              sz: 0.4,
            });
          }),
        ),
        bloomMat,
      ),
    );
  } else throw new Error(`No Guardian model for "${type}"`);

  let grown = 0;
  return {
    group,
    /** state: { phase: 1|2, flinch: 0..1 }. Idle life only: the duel itself is told by the cards and puppets. */
    update(t, dt, { phase = 1, flinch = 0 } = {}) {
      const k = damp(6, dt);
      // the second phase grows in as a ridge of blossoms or a fan of frost lances
      grown += ((phase >= 2 ? 1 : 0) - grown) * damp(3, dt);
      phase2.visible = grown > 0.02;
      if (phase2.visible) phase2.scale.setScalar(grown * (1 + Math.sin(t * 3.1) * 0.04));
      if (pose.casting) pose.casting.rotation.x = Math.sin(t * 1.7) * (0.06 + flinch * 0.3);
      if (pose.legL) {
        // the Stag shifts its weight from hoof to hoof while it waits
        const shift = Math.sin(t * 0.7) * 0.06;
        pose.legL.rotation.z += (shift - pose.legL.rotation.z) * k;
        pose.legR.rotation.z += (-shift - pose.legR.rotation.z) * k;
        pose.hindL.rotation.z += (-shift * 0.6 - pose.hindL.rotation.z) * k;
        pose.hindR.rotation.z += (shift * 0.6 - pose.hindR.rotation.z) * k;
      }
      if (pose.antlerL) {
        // antlers sway with its breath and toss back when it is struck
        const sway = Math.sin(t * 1.1) * 0.05 + flinch * 0.5;
        pose.antlerL.rotation.z += (sway - pose.antlerL.rotation.z) * k;
        pose.antlerR.rotation.z += (sway - pose.antlerR.rotation.z) * k;
        pose.antlerL.rotation.y += (0.06 - pose.antlerL.rotation.y) * k;
        pose.antlerR.rotation.y += (-0.06 - pose.antlerR.rotation.y) * k;
      }
      if (pose.ring) pose.ring.rotation.y += dt * (0.5 + grown * 0.6);
      if (pose.wingL) {
        const flare = Math.sin(t * 1.2) * 0.1 + flinch * 0.4;
        pose.wingL.rotation.x += (-flare - pose.wingL.rotation.x) * k;
        pose.wingR.rotation.x += (flare - pose.wingR.rotation.x) * k;
      }
    },
  };
}
