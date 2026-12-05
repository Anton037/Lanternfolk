import { particleCount } from "./particle-count.js";
import { Node, Material, MeshNode } from "../engine/scene.js";
import { Color } from "../engine/math.js";
import { box, Geometry, mergeGeometries } from "../engine/geometry.js";
import { emissiveMaterial, hexColor } from "./materials.js";
import { octahedron, RL_BIOME_TINT } from "./arena-kit.js";
import { biomeAtmosphere, atmosphereDensity } from "../data/atmosphere.js";

// Soft sun beams, not haze: peak opacity ~0.12 and radii ~2.6-3.3 keep a shaft to a slanted beam of light instead of a
// fog bank over a quarter of a phone screen. Each biome keeps its own tint, width and length.
const LIGHT_SHAFT_LOOK = {
  blossomMeadow: { color: 0xfff0c4, opacity: 0.12, length: 21, radius: 3.1 },
  snowRidge: { color: 0xd8f2ff, opacity: 0.11, length: 21, radius: 3.0 },
  mossBog: { color: 0xc6f8ac, opacity: 0.12, length: 19.5, radius: 2.5 },
  starHall: { color: 0xd2a8ff, opacity: 0.115, length: 22, radius: 2.9 },
  emberHill: { color: 0xffb86e, opacity: 0.11, length: 20, radius: 3.0 },
  sunDunes: { color: 0xffe49e, opacity: 0.13, length: 21, radius: 3.3 },
};

const SHAFT_PROXY = box(2, 2, 2);

/** Biome-specific natural anchor layouts (trees/canopy, gantry cloud-breaks, observatory oculus, cliff rims). */
function lightShaftAnchors(biomeId, W, H) {
  if (biomeId === "mossBog") {
    // Narrow forest beams on the sun side (north-east): each slants in from the cypress and toadstool canopy past the
    // north and east boardwalks, so it starts at the tree line instead of mid-air over open bog.
    return [
      [W * 0.18, -H * 0.74, 0.92, 0.11],
      [W * 0.66, -H * 0.62, 1.0, 0.29],
      [W * 0.8, -H * 0.06, 0.94, 0.49],
      [-W * 0.38, -H * 0.8, 0.88, 0.67],
      [W * 0.76, H * 0.46, 0.9, 0.85],
    ];
  }
  if (biomeId === "starHall") {
    // Focused skylight pouring through the high domed observatory oculus onto the central star-chart ring + arch edges
    return [
      [-W * 0.14, -H * 0.12, 1.18, 0.15],
      [W * 0.16, H * 0.08, 1.08, 0.41],
      [-W * 0.68, -H * 0.48, 0.94, 0.67],
      [W * 0.68, H * 0.44, 0.92, 0.89],
    ];
  }
  if (biomeId === "blossomMeadow") {
    // Morning sunbeams slanting down through the blossom crowns and past the windmill
    return [
      [-W * 0.34, -H * 0.34, 1.14, 0.13],
      [W * 0.34, -H * 0.32, 1.08, 0.37],
      [-W * 0.72, H * 0.18, 1.0, 0.63],
      [W * 0.72, H * 0.22, 0.96, 0.83],
      [-W * 0.06, -H * 0.72, 1.06, 0.95],
    ];
  }
  // Open outdoor biomes (Snow Ridge, Sun Dunes, Ember Hill): broad sun-side shafts grazing past the perimeter cliffs/ruins
  return [
    [-W * 0.64, -H * 0.58, 1.12, 0.17],
    [W * 0.56, -H * 0.62, 1.04, 0.43],
    [-W * 0.76, H * 0.26, 1.06, 0.69],
    [W * 0.7, H * 0.42, 0.98, 0.91],
    [-W * 0.12, -H * 0.76, 1.06, 0.55],
  ];
}

/** Batch the biome's sun-synced light volumes into one draw. */
export function createLightShafts(biomeId, W, H) {
  const look = LIGHT_SHAFT_LOOK[biomeId] || LIGHT_SHAFT_LOOK.blossomMeadow;
  const mat = new Material({
    shader: "lightShaft",
    uniforms: {
      uColor: { value: new Color().setHex(look.color) },
      uOpacity: { value: look.opacity },
    },
    transparent: true,
    additive: true,
    depthWrite: false,
    fog: false,
  });
  const anchors = lightShaftAnchors(biomeId, W, H);
  const pos = [],
    norm = [],
    uv = [],
    idx = [];
  for (let i = 0; i < anchors.length; i++) {
    const [ax, az, widthScale, seed] = anchors[i];
    const length = look.length * (0.92 + (i % 3) * 0.08);
    const radius = look.radius * widthScale;
    for (const layer of [-1, 1]) {
      const base = pos.length / 3;
      // The signed seed selects which half of the volume the fragment shader depth-tests.
      for (let j = 0; j < SHAFT_PROXY.vertexCount; j++) {
        pos.push(ax, length, az);
        uv.push(radius, seed * layer);
      }
      norm.push(...SHAFT_PROXY.positions);
      // Inward winding rasterizes the exit faces, including when the camera enters the volume.
      const faces = SHAFT_PROXY.indices;
      for (let j = 0; j < faces.length; j += 3) {
        idx.push(base + faces[j], base + faces[j + 2], base + faces[j + 1]);
      }
    }
  }
  const mesh = new MeshNode(new Geometry(pos, norm, uv, idx), mat);
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  mesh.freezeStatic();
  return mesh;
}

export function createAurora(W, H) {
  const group = new Node();
  const mat = new Material({
    shader: "aurora",
    transparent: true,
    additive: true,
    depthWrite: false,
    doubleSide: true,
    fog: false,
  });
  const ribbons = [
    { z: -H - 10.8, y: 6.2, span: W * 2.65, height: 9.4, curve: 3.0 },
    { z: -H - 15.0, y: 8.2, span: W * 3.05, height: 11.4, curve: -3.5 },
    { z: -H - 19.4, y: 10.2, span: W * 3.45, height: 12.2, curve: 2.9 },
    { z: -H - 23.8, y: 12.0, span: W * 3.85, height: 11.0, curve: -2.4 },
  ];
  for (const r of ribbons) {
    const segs = 36;
    const pos = [],
      norm = [],
      uv = [],
      idx = [];
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const x = (u - 0.5) * r.span;
      const zOff = Math.sin(u * Math.PI * 2) * r.curve + Math.cos(u * Math.PI * 3) * (r.curve * 0.28);
      pos.push(x, r.y, r.z + zOff);
      norm.push(0, 0, 1);
      uv.push(u, 0);
      pos.push(x, r.y + r.height, r.z + zOff - 1.2);
      norm.push(0, 0, 1);
      uv.push(u, 1);
    }
    for (let i = 0; i < segs; i++) {
      const a = i * 2,
        b = a + 1,
        c = a + 2,
        d = a + 3;
      idx.push(a, c, b, b, c, d);
    }
    const mesh = new MeshNode(new Geometry(pos, norm, uv, idx), mat);
    mesh.renderOrder = 3;
    group.add(mesh);
  }
  const starMat = emissiveMaterial({
    color: 0xe6f8ff,
    emissiveIntensity: 1.32,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  const starParts = [];
  for (let i = 0; i < 28; i++) {
    const sx = (i / 27 - 0.5) * W * 3.2 + Math.sin(i * 2.3) * 1.4;
    const sy = 7.2 + (i % 7) * 1.65 + Math.cos(i * 1.7) * 0.45;
    const sz = -H - 12.5 - (i % 5) * 2.6;
    starParts.push(octahedron(0.11 + (i % 3) * 0.04).translate(sx, sy, sz));
  }
  const starMesh = new MeshNode(mergeGeometries(starParts), starMat);
  starMesh.renderOrder = 2;
  group.add(starMesh);
  group.userData.material = mat;
  return group;
}

/** Biome-specific ambient atmospheric particles (static sparks, snow, fireflies/spores, stardust, embers, sunlit sand motes). */
export function rlAmbient(renderer, dt, world, opts = {}) {
  const biome = renderer.biome;
  if (!biome || !(dt > 0) || dt > 0.25) return;
  const atm = biomeAtmosphere[biome.id];
  if (!atm) return;
  const density = atmosphereDensity(renderer.maxParticles, renderer.P.n);
  if (density <= 0) return;
  const count = particleCount((opts.menu ? 26 : 42) * density, dt);
  const W = world?.arena?.W || biome.W || 18;
  const H = world?.arena?.H || biome.H || 18;
  const cx = opts.menu ? 0 : renderer.camX;
  const cz = opts.menu ? 0 : renderer.camZ;
  const minX = Math.max(-W - 8, cx - 18);
  const maxX = Math.min(W + 8, cx + 18);
  const minZ = Math.max(-H - 10, cz - 14);
  const maxZ = Math.min(H + 8, cz + 14);

  for (let i = 0; i < count; i++) {
    if (Math.random() < 0.22) {
      // Real particles drift through the illuminated air and keep their parallax. Beams the camera can see get most
      // of them, so the dust catching the light is actually on screen.
      const look = LIGHT_SHAFT_LOOK[biome.id];
      const anchors = lightShaftAnchors(biome.id, W, H);
      let pick = anchors[Math.floor(Math.random() * anchors.length)];
      for (let tries = 0; tries < 3 && Math.random() < 0.8; tries++) {
        const cand = anchors[Math.floor(Math.random() * anchors.length)];
        if (cand[0] > minX - 2 && cand[0] < maxX + 2 && cand[1] > minZ - 2 && cand[1] < maxZ + 2) {
          pick = cand;
          break;
        }
      }
      const [ax, az, widthScale] = pick;
      const sun = renderer.scene.sunDir;
      const distance = look.length * (0.12 + Math.random() * 0.42);
      const spread = look.radius * widthScale * 0.9;
      renderer.emit(
        ax + sun.x * distance + (Math.random() - 0.5) * spread,
        -0.35 + sun.y * distance,
        az + sun.z * distance + (Math.random() - 0.5) * spread,
        0.16,
        0.13,
        0.22,
        2.8 + Math.random() * 1.4,
        0.08 + Math.random() * 0.08,
        hexColor(look.color),
        { ambient: true, drag: 0.28, spark: Math.random() < 0.35 },
      );
      continue;
    }
    const x = minX + Math.random() * (maxX - minX);
    const z = minZ + Math.random() * (maxZ - minZ);
    const layer = Math.random();
    switch (biome.id) {
      case "blossomMeadow":
        if (layer < 0.6) {
          // Sunlit pollen motes and dandelion fluff floating lazily on the warm air
          renderer.emit(
            x,
            0.4 + Math.random() * 3.0,
            z,
            0.5 + Math.random() * 0.5,
            0.12 + (Math.random() - 0.5) * 0.2,
            0.22,
            2.6,
            0.07 + Math.random() * 0.06,
            hexColor(layer < 0.4 ? 0xfff2c0 : 0xffffff),
            { ambient: true, spark: true, drag: 0.6 },
          );
        } else {
          // A drifting blossom petal
          renderer.emit(
            x,
            1.2 + Math.random() * 2.4,
            z,
            0.8 + Math.random() * 0.6,
            -0.25,
            0.3,
            3.0,
            0.1,
            hexColor(layer < 0.8 ? 0xffc8da : 0xfff0f4),
            { ambient: true, drag: 0.5 },
          );
        }
        break;
      case "snowRidge":
        if (layer < 0.76) {
          // Varied drifting powder snowflakes
          renderer.emit(
            x,
            2.6 + Math.random() * 5.0,
            z,
            1.4 + Math.random() * 1.2,
            -0.95 - Math.random() * 0.65,
            0.45 + (Math.random() - 0.5) * 0.4,
            2.8,
            0.14 + Math.random() * 0.13,
            hexColor(0xeefaff),
            { ambient: true, drag: 0.22 },
          );
        } else {
          // Sparkling diamond-dust ice crystals catching alpine sunlight
          renderer.emit(x, 0.5 + Math.random() * 3.2, z, 0.85, 0.22, 0.32, 2.0, 0.12, hexColor(0x88f4ff), {
            ambient: true,
            spark: true,
            drag: 0.4,
          });
        }
        break;
      case "mossBog":
        if (layer < 0.68) {
          // Warm golden fireflies & bioluminescent forest spores
          renderer.emit(
            x,
            0.35 + Math.random() * 2.9,
            z,
            (Math.random() - 0.5) * 0.85,
            0.28 + Math.random() * 0.45,
            (Math.random() - 0.5) * 0.85,
            2.9,
            0.14 + Math.random() * 0.1,
            hexColor(layer < 0.38 ? 0xffe484 : 0x6cffbc),
            { ambient: true, spark: layer < 0.38, drag: 0.55 },
          );
        } else {
          // Soft drifting sunlit pollen / mist puffs
          renderer.emit(
            x,
            0.25 + Math.random() * 1.5,
            z,
            (Math.random() - 0.5) * 0.4,
            0.2,
            (Math.random() - 0.5) * 0.4,
            2.6,
            0.42,
            hexColor(0x7ac49a),
            { ambient: true, drag: 0.5, grow: 1.3 },
          );
        }
        break;
      case "starHall":
        if (layer < 0.72) {
          // Twinkling violet, rose, and gold astral stardust
          renderer.emit(
            x,
            0.3 + Math.random() * 3.4,
            z,
            (Math.random() - 0.5) * 0.75,
            0.65 + Math.random() * 0.85,
            (Math.random() - 0.5) * 0.75,
            2.2,
            0.13 + Math.random() * 0.09,
            hexColor(layer < 0.35 ? 0xc888ff : layer < 0.58 ? 0xff78c4 : 0xffe4a0),
            { ambient: true, spark: true, drag: 0.45 },
          );
        } else {
          // Ethereal floating cosmic dust wisps
          renderer.emit(x, 0.8 + Math.random() * 3.2, z, 0.45, 0.3, -0.25, 2.5, 0.34, hexColor(0x9a7ce0), {
            ambient: true,
            drag: 0.4,
          });
        }
        break;
      case "emberHill":
        if (layer < 0.74) {
          // Rising incandescent forge embers & orange cinders
          renderer.emit(
            x,
            0.18 + Math.random() * 2.2,
            z,
            (Math.random() - 0.5) * 1.15,
            1.45 + Math.random() * 1.65,
            (Math.random() - 0.5) * 1.15,
            2.0,
            0.12 + Math.random() * 0.1,
            hexColor(layer < 0.44 ? 0xff8c2c : 0xffe27c),
            { ambient: true, spark: true, drag: 0.4 },
          );
        } else {
          // Drifting warm volcanic ash flakes
          renderer.emit(x, 1.4 + Math.random() * 3.0, z, 0.95, -0.28, -0.35, 2.6, 0.24, hexColor(0x9a7a6a), {
            ambient: true,
            drag: 0.35,
          });
        }
        break;
      default:
        if (layer < 0.72) {
          // Sunlit golden dust motes & turquoise desert-glass glints dancing on desert air
          renderer.emit(
            x,
            0.3 + Math.random() * 2.9,
            z,
            1.45 + Math.random() * 1.1,
            0.22 + (Math.random() - 0.5) * 0.28,
            0.42 + (Math.random() - 0.5) * 0.35,
            2.1,
            0.12 + Math.random() * 0.09,
            hexColor(layer < 0.55 ? 0xffe69c : 0x6af0de),
            { ambient: true, spark: true, drag: 0.38 },
          );
        } else {
          // Wind-skimming warm sand wisps
          renderer.emit(
            x,
            0.12 + Math.random() * 0.7,
            z,
            2.1 + Math.random() * 0.9,
            0.14,
            0.35,
            2.0,
            0.42,
            hexColor(0xdcb884),
            { ambient: true, drag: 0.35, grow: 1.3 },
          );
        }
    }
  }
}

export function rlSkinParticles(renderer, dt, world) {
  if (!world?.enemies || !(dt > 0) || !renderer.biome) return;
  const col = RL_BIOME_TINT[renderer.biome.id];
  if (!col) return;
  for (const e of world.enemies) {
    if (e.elite && Math.random() < dt * 2.2) {
      renderer.emit(
        e.x + (Math.random() - 0.5) * e.r,
        0.6,
        e.y + (Math.random() - 0.5) * e.r,
        0,
        1.1,
        0,
        0.5,
        0.14,
        col,
        {
          ambient: true,
          spark: true,
          drag: 1.5,
        },
      );
    }
  }
}
