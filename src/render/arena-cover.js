import { GLAZES, FINISH } from "./palette.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import { hashString, TAU } from "../core/util.js";
import { layoutBiomeSeedId } from "../data/content-ids.js";
import {
  cylinder,
  beveledBox,
  place,
  octahedron,
  sculptedCap,
  sculptedRock,
  snowCoat,
  sculptedCrystal,
  cone,
  torus,
} from "./arena-kit.js";
import { lathe, mergeGeometries } from "../engine/geometry.js";
import { MeshNode } from "../engine/scene.js";

function buildCover(view, biomeId, obstacles, rng) {
  const props = view.obsGroup;
  const look = GLAZES[biomeId] || GLAZES.lanternYard;

  const matCache = new Map();
  const baseMat = (surface, color) => {
    const k = `${surface}:${color}`;
    let m = matCache.get(k);
    if (!m) {
      m = worldMaterial({ color, surface });
      matCache.set(k, m);
    }
    return m;
  };
  const glowMat = (color, intensity = 1.12) => {
    const k = `glow:${color}:${intensity.toFixed(2)}`;
    let m = matCache.get(k);
    if (!m) {
      m = emissiveMaterial({ color, emissiveIntensity: intensity });
      matCache.set(k, m);
    }
    return m;
  };

  const coreGemPartsA = [];
  const coreGemPartsB = [];
  const workshop =
    biomeId === "lanternYard"
      ? obstacles.reduce(
          (nearest, ob) =>
            !nearest || Math.hypot(ob.x + 2, ob.y + 5) < Math.hypot(nearest.x + 2, nearest.y + 5) ? ob : nearest,
          null,
        )
      : null;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const seed = hashString(`${layoutBiomeSeedId(biomeId)}:obs:${i}:${obs.x}:${obs.y}`);
    const variant = (i + (seed & 3)) % 4;
    const isCircle = obs.t === "c";
    const w = isCircle ? obs.r * 2 : obs.w * 2;
    const d = isCircle ? obs.r * 2 : obs.h * 2;
    const rad = isCircle ? obs.r : Math.min(obs.w, obs.h);

    if (biomeId === "lanternYard") {
      // 4 Archetypes: 0 = Garden Lantern Shrine, 1 = Brass Vacuum-Tube Transformer Kiosk,
      //               2 = Stone Bonsai/Bamboo Planter, 3 = Arched Courtyard Spirit Screen
      const slateBase = isCircle
        ? cylinder(rad * 0.91, rad * 0.96, 0.34, 8)
        : beveledBox(w * 0.95, 0.34, d * 0.95, 0.1);
      place(props, slateBase, baseMat("stone", 0x1a2836), obs.x, 0.17, obs.y);

      if (obs === workshop) {
        // One bell maker's stall takes up an existing cover footprint.
        const width = w * (isCircle ? 0.71 : 0.91);
        const depth = d * (isCircle ? 0.59 : 0.86);
        const wood = baseMat("wood", 0x6c4532);
        const roof = baseMat("metal", 0x406f70);
        const bronze = baseMat("metal", 0xb07740);
        const paper = glowMat(0xffcb88, 0.52);
        place(props, beveledBox(width * 0.9, 0.48, depth * 0.76, 0.06), wood, obs.x, 0.58, obs.y);
        place(props, beveledBox(width, 0.13, depth * 0.9, 0.04), wood, obs.x, 0.88, obs.y);
        place(props, beveledBox(width * 0.8, 0.68, 0.08, 0.02), paper, obs.x, 1.28, obs.y - depth * 0.36);
        for (const side of [-1, 1]) {
          place(
            props,
            beveledBox(0.12, 0.93, 0.12, 0.025),
            wood,
            obs.x + side * width * 0.38,
            1.27,
            obs.y + depth * 0.26,
          );
          place(
            props,
            beveledBox(width, 0.14, depth * 0.52, 0.045),
            roof,
            obs.x,
            1.8,
            obs.y + side * depth * 0.24,
            0,
            1,
            1,
            1,
            side * 0.34,
          );
        }
        place(props, beveledBox(width * 0.92, 0.11, 0.12, 0.025), bronze, obs.x, 1.93, obs.y);
        const bell = Math.min(width * 0.24, depth * 0.29);
        place(props, cylinder(bell * 0.45, bell, 0.49, 10), bronze, obs.x, 1.34, obs.y + depth * 0.08);
        place(props, cylinder(bell, bell, 0.08, 10), baseMat("metal", FINISH.brass), obs.x, 1.09, obs.y + depth * 0.08);
        continue;
      }

      if (variant === 0) {
        const h = isCircle ? 2.48 : 2.04;
        const body = isCircle
          ? cylinder(rad * 0.7, rad * 0.82, h - 0.54, 8)
          : beveledBox(w * 0.82, h - 0.54, d * 0.82, 0.12);
        place(props, body, baseMat("armor", look.body), obs.x, 0.34 + (h - 0.54) * 0.5, obs.y);
        const band = isCircle ? cylinder(rad * 0.78, rad * 0.78, 0.09, 8) : beveledBox(w * 0.86, 0.09, d * 0.86, 0.04);
        place(props, band, baseMat("metal", FINISH.brass), obs.x, h * 0.52, obs.y);
        const eave = isCircle
          ? cylinder(rad * 0.55, rad * 0.93, 0.26, 8).toFlatShaded()
          : beveledBox(w * 0.93, 0.22, d * 0.93, 0.07);
        place(props, eave, baseMat("stone", 0x203546), obs.x, h - 0.06, obs.y);
        place(props, cylinder(rad * 0.3, rad * 0.34, 0.36, 6), glowMat(look.light, 1.24), obs.x, h + 0.22, obs.y);
        place(
          props,
          cylinder(rad * 0.06, rad * 0.64, 0.32, 6).toFlatShaded(),
          baseMat("basalt", 0x1a2d3c),
          obs.x,
          h + 0.54,
          obs.y,
        );
        place(props, octahedron(rad * 0.11), baseMat("metal", FINISH.brass), obs.x, h + 0.76, obs.y, 0, 1, 1.4, 1);
      } else if (variant === 1) {
        // Brass-Trimmed Transformer Kiosk with Warm Vacuum Tubes
        const h = isCircle ? 2.15 : 1.92;
        const cab = isCircle
          ? cylinder(rad * 0.76, rad * 0.8, h - 0.46, 8)
          : beveledBox(w * 0.82, h - 0.46, d * 0.82, 0.1);
        place(props, cab, baseMat("metal", 0x263848), obs.x, 0.34 + (h - 0.46) * 0.5, obs.y);
        const trimTop = isCircle
          ? cylinder(rad * 0.82, rad * 0.82, 0.12, 8)
          : beveledBox(w * 0.86, 0.12, d * 0.86, 0.04);
        place(props, trimTop, baseMat("metal", FINISH.brass), obs.x, h - 0.06, obs.y);
        for (let t = 0; t < 3; t++) {
          const a = (t / 3) * TAU + 0.4;
          const tr = rad * 0.34;
          const tx = obs.x + Math.cos(a) * tr;
          const tz = obs.y + Math.sin(a) * tr;
          place(
            props,
            cylinder(rad * 0.11, rad * 0.12, 0.44, 7),
            glowMat(t === 0 ? look.accent : look.light, 1.22),
            tx,
            h + 0.22,
            tz,
          );
          place(props, cylinder(rad * 0.13, rad * 0.13, 0.07, 7), baseMat("metal", FINISH.copper), tx, h + 0.46, tz);
        }
      } else if (variant === 2) {
        // Stone Bonsai / Bamboo Courtyard Planter
        const rimH = 0.78;
        const basin = isCircle ? cylinder(rad * 0.88, rad * 0.82, rimH, 8) : beveledBox(w * 0.88, rimH, d * 0.88, 0.09);
        place(props, basin, baseMat("stone", 0x283a4c), obs.x, 0.34 + rimH * 0.5, obs.y);
        const trimRim = isCircle
          ? cylinder(rad * 0.91, rad * 0.91, 0.08, 8)
          : beveledBox(w * 0.91, 0.08, d * 0.91, 0.03);
        place(props, trimRim, baseMat("metal", FINISH.brass), obs.x, 0.34 + rimH, obs.y);
        place(
          props,
          cylinder(rad * 0.13, rad * 0.22, 1.05, 6),
          baseMat("wood", 0x4e3526),
          obs.x - rad * 0.08,
          1.48,
          obs.y,
          0,
          1,
          1,
          1,
          0.14,
        );
        place(props, sculptedCap(rad * 0.68, rad * 0.38, seed + 9), baseMat("organic", 0x2e6e58), obs.x, 1.98, obs.y);
        place(
          props,
          sculptedCap(rad * 0.46, rad * 0.28, seed + 21),
          baseMat("organic", 0x3e8868),
          obs.x + rad * 0.18,
          2.28,
          obs.y - rad * 0.12,
        );
        place(
          props,
          beveledBox(rad * 0.26, 0.28, rad * 0.26, 0.04),
          glowMat(look.light, 1.2),
          obs.x - rad * 0.3,
          1.28,
          obs.y + rad * 0.22,
        );
      } else {
        // Arched Courtyard Spirit Screen
        const h = isCircle ? 2.18 : 2.02;
        const frameW = isCircle ? rad * 1.42 : w * 0.86;
        const frameD = isCircle ? rad * 0.72 : d * 0.78;
        place(
          props,
          beveledBox(frameW, h - 0.42, frameD, 0.09),
          baseMat("stone", 0x223446),
          obs.x,
          0.34 + (h - 0.42) * 0.5,
          obs.y,
        );
        place(
          props,
          beveledBox(frameW * 0.74, (h - 0.42) * 0.56, frameD * 1.05, 0.03),
          glowMat(look.light, 1.14),
          obs.x,
          h * 0.62,
          obs.y,
        );
        place(
          props,
          beveledBox(frameW * 1.04, 0.1, frameD * 1.08, 0.03),
          baseMat("metal", FINISH.brass),
          obs.x,
          h - 0.12,
          obs.y,
        );
        place(
          props,
          beveledBox(frameW * 1.06, 0.22, frameD * 1.12, 0.06),
          baseMat("basalt", 0x1a2b3c),
          obs.x,
          h + 0.06,
          obs.y,
        );
      }
    } else if (biomeId === "snowRidge") {
      // 4 Archetypes: 0 = Snow-Draped Rune Cairn, 1 = Sapphire Ice-Crystal Cluster,
      //               2 = Frosted Expedition Supply Crate/Sled + Storm Lantern, 3 = Carved Glacier Arch
      if (variant === 0) {
        const h = isCircle ? 2.5 : 1.94;
        const rock = sculptedRock(w * 0.94, h, d * 0.94, seed, isCircle);
        place(props, rock, baseMat("stone", 0x355c82), obs.x, 0, obs.y);
        const coat = snowCoat(rock, 0.082, 0.38);
        if (coat.vertexCount > 0) place(props, coat, baseMat("stone", 0xd4eefc), obs.x, 0, obs.y);
        const band = isCircle ? cylinder(rad * 0.8, rad * 0.84, 0.09, 8) : beveledBox(w * 0.84, 0.09, d * 0.84, 0.04);
        place(props, band, baseMat("metal", FINISH.copper), obs.x, h * 0.36, obs.y);
        const rune = isCircle ? cylinder(rad * 0.77, rad * 0.8, 0.07, 8) : beveledBox(w * 0.81, 0.07, d * 0.81, 0.03);
        place(props, rune, glowMat(look.trim, 1.04), obs.x, h * 0.48, obs.y);
        place(props, octahedron(rad * 0.22), glowMat(look.accent, 1.18), obs.x, h * 1.02, obs.y, 0, 1, 1.45, 1);
      } else if (variant === 1) {
        // Sapphire Ice-Crystal Cluster
        const h = isCircle ? 2.58 : 2.12;
        const base = sculptedRock(w * 0.92, h * 0.38, d * 0.92, seed + 3, isCircle);
        place(props, base, baseMat("stone", 0xcce8f8), obs.x, 0, obs.y);
        place(
          props,
          sculptedCrystal(rad * 0.68, h * 0.92, rad * 0.68, seed + 7),
          baseMat("crystal", 0x3298cc),
          obs.x,
          h * 0.16,
          obs.y,
          rng.range(0, TAU),
        );
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * TAU + 0.5;
          const sx = obs.x + Math.cos(a) * rad * 0.32;
          const sz = obs.y + Math.sin(a) * rad * 0.32;
          place(
            props,
            sculptedCrystal(rad * 0.38, h * 0.62, rad * 0.38, seed + 19 + k * 7),
            k === 0 ? glowMat(look.trim, 1.08) : baseMat("crystal", 0x62c4ec),
            sx,
            h * 0.14,
            sz,
            a,
          );
        }
      } else if (variant === 2) {
        // Frosted Expedition Supply Sled / Crate Stack with Warm Storm Lantern
        const basePlinth = isCircle
          ? cylinder(rad * 0.9, rad * 0.95, 0.28, 8)
          : beveledBox(w * 0.92, 0.28, d * 0.92, 0.08);
        place(props, basePlinth, baseMat("stone", 0xd2ecfa), obs.x, 0.14, obs.y);
        const cw = isCircle ? rad * 1.18 : w * 0.8;
        const cd = isCircle ? rad * 1.18 : d * 0.8;
        place(props, beveledBox(cw, 0.92, cd, 0.08), baseMat("wood", 0x563a28), obs.x, 0.72, obs.y);
        place(props, beveledBox(cw * 1.03, 0.09, cd * 1.03, 0.03), baseMat("metal", FINISH.copper), obs.x, 0.72, obs.y);
        place(props, beveledBox(cw * 0.96, 0.14, cd * 0.96, 0.05), baseMat("stone", 0xd8f0fc), obs.x, 1.22, obs.y);
        place(
          props,
          beveledBox(cw * 0.62, 0.58, cd * 0.62, 0.06),
          baseMat("wood", 0x483022),
          obs.x - cw * 0.1,
          1.54,
          obs.y,
        );
        // Warm amber storm lantern contrasting against cool snow
        const lx = obs.x + cw * 0.22;
        const lz = obs.y + cd * 0.12;
        place(props, cylinder(0.14, 0.16, 0.34, 6), glowMat(0xffbe64, 1.32), lx, 1.46, lz);
        place(props, cone(0.2, 0.16, 6), baseMat("metal", FINISH.copper), lx, 1.7, lz);
      } else {
        // Carved Glacier Arch with stepped plinth feet, copper brackets & hanging frost lantern
        const h = isCircle ? 2.28 : 1.98;
        const alongX = !isCircle && obs.w >= obs.h;
        const span = (isCircle ? rad : alongX ? obs.w : obs.h) * 0.52;
        const pillarR = Math.min(rad * 0.36, 0.44);
        for (const s of [-1, 1]) {
          const px = obs.x + (alongX || isCircle ? s * span : 0);
          const pz = obs.y + (!alongX && !isCircle ? s * span : 0);
          place(
            props,
            cylinder(pillarR * 1.12, pillarR * 1.24, 0.24, 7).toFlatShaded(),
            baseMat("stone", 0x2c4e72),
            px,
            0.12,
            pz,
          );
          place(
            props,
            cylinder(pillarR * 0.82, pillarR * 0.98, h * 0.72, 7).toFlatShaded(),
            baseMat("ice", 0x3b7ca8),
            px,
            0.22 + h * 0.36,
            pz,
          );
          place(
            props,
            cylinder(pillarR * 1.04, pillarR * 0.86, 0.12, 7),
            baseMat("metal", FINISH.copper),
            px,
            h * 0.72,
            pz,
          );
        }
        const lintelW = alongX || isCircle ? (span + pillarR * 0.86) * 2 : pillarR * 2.1;
        const lintelD = !alongX && !isCircle ? (span + pillarR * 0.86) * 2 : pillarR * 2.1;
        place(
          props,
          beveledBox(lintelW * 0.94, 0.16, lintelD * 0.92, 0.05),
          baseMat("wood", 0x483226),
          obs.x,
          h * 0.77,
          obs.y,
        );
        place(props, beveledBox(lintelW, 0.3, lintelD, 0.08), baseMat("ice", 0x4e9cc6), obs.x, h * 0.88, obs.y);
        place(
          props,
          beveledBox(lintelW * 0.82, 0.16, lintelD * 0.82, 0.05),
          baseMat("stone", 0xd8f0fc),
          obs.x,
          h * 1.01,
          obs.y,
        );
        place(props, cylinder(0.035, 0.035, 0.24, 6), baseMat("metal", FINISH.copper), obs.x, h * 0.68, obs.y);
        place(props, octahedron(rad * 0.21), glowMat(look.trim, 1.22), obs.x, h * 0.56, obs.y, 0, 0.9, 1.35, 0.9);
      }
    } else if (biomeId === "mossBog") {
      // 4 Archetypes: 0 = Spotted Velvet Toadstool Colony, 1 = Hollow Mossy Log Shrine,
      //               2 = Reed-Wrapped Bog Cairn + Glowing Frog, 3 = Bulbous Spore-Pot Amphora
      const h = isCircle ? 1.62 : 1.38;
      const stone = sculptedRock(w * 0.93, h * 0.68, d * 0.93, seed, isCircle);
      place(props, stone, baseMat("stone", 0x224234), obs.x, 0, obs.y);

      if (variant === 0) {
        const capColor = i % 2 === 0 ? 0x2a8e68 : 0x369a82;
        const cr = Math.min(rad * 0.84, 0.92);
        place(props, cylinder(cr * 0.2, cr * 0.28, 0.86, 8), baseMat("organic", 0x829c7e), obs.x, h * 0.68, obs.y);
        place(props, sculptedCap(cr, cr * 0.58, seed + 13), baseMat("organic", capColor), obs.x, h + 0.24, obs.y);
        place(props, cylinder(cr * 0.62, cr * 0.42, 0.1, 10), glowMat(look.accent, 1.16), obs.x, h + 0.25, obs.y);
        const subA = (seed % 628) * 0.01;
        const sx = obs.x + Math.cos(subA) * rad * 0.4;
        const sz = obs.y + Math.sin(subA) * rad * 0.4;
        place(props, cylinder(rad * 0.09, rad * 0.13, 0.44, 6), baseMat("organic", 0x829c7e), sx, h * 0.62, sz);
        place(props, sculptedCap(rad * 0.36, rad * 0.24, seed + 41), baseMat("organic", 0xd4964a), sx, h - 0.02, sz);
        for (let sp = 0; sp < 4; sp++) {
          const sa = (sp / 4) * TAU + seed;
          place(
            props,
            octahedron(cr * 0.12),
            glowMat(0xffe694, 1.06),
            obs.x + Math.cos(sa) * cr * 0.42,
            h + 0.24 + cr * 0.42,
            obs.y + Math.sin(sa) * cr * 0.42,
            sa,
            1,
            0.42,
            1,
          );
        }
      } else if (variant === 1) {
        // Hollow Mossy Log Shrine with warm amber spore-lantern nested in its front hollow alcove
        const logR = rad * 0.72;
        const logH = 1.18;
        place(
          props,
          cylinder(logR * 0.88, logR, logH, 9),
          baseMat("wood", 0x3b2d22),
          obs.x,
          h * 0.52 + logH * 0.5,
          obs.y,
        );
        // Dark hollow recess collar on the front face
        place(
          props,
          beveledBox(logR * 0.72, logH * 0.52, logR * 0.36, 0.04),
          baseMat("wood", 0x1b140f),
          obs.x,
          h * 0.52 + logH * 0.48,
          obs.y + logR * 0.78,
        );
        place(
          props,
          sculptedCap(logR * 1.06, logR * 0.48, seed + 17),
          baseMat("organic", 0x326e48),
          obs.x,
          h * 0.52 + logH + 0.02,
          obs.y,
        );
        place(
          props,
          octahedron(rad * 0.24),
          glowMat(0xffd878, 1.38),
          obs.x,
          h * 0.52 + logH * 0.48,
          obs.y + logR * 0.92,
          0,
          1,
          1.25,
          1,
        );
      } else if (variant === 2) {
        // Reed-Wrapped Bog Cairn with perched glowing bog-frog & lantern
        place(
          props,
          sculptedRock(w * 0.68, 0.72, d * 0.68, seed + 23, true),
          baseMat("stone", 0x2c5240),
          obs.x,
          h * 0.58,
          obs.y,
        );
        place(
          props,
          torus(rad * 0.58, 0.055, 5, 12),
          baseMat("wood", 0x6c5236),
          obs.x,
          h * 0.82,
          obs.y,
          0,
          1,
          1,
          1,
          Math.PI / 2,
        );
        // Tiny perched jade bog-frog with glowing golden vocal sac
        const fy = h * 0.58 + 0.74;
        place(props, octahedron(rad * 0.22), baseMat("organic", 0x48b878), obs.x, fy, obs.y, 0.4, 1.1, 0.72, 1.25);
        place(props, octahedron(rad * 0.13), glowMat(0xffe082, 1.24), obs.x, fy - 0.02, obs.y + rad * 0.14);
      } else {
        // Bulbous Bioluminescent Spore-Pot
        const pot = lathe(
          [
            [rad * 0.38, 0],
            [rad * 0.76, 0.42],
            [rad * 0.68, 0.86],
            [rad * 0.42, 1.18],
            [rad * 0.52, 1.32],
          ],
          10,
        );
        place(props, pot, baseMat("organic", 0x3a6a58), obs.x, h * 0.52, obs.y);
        place(
          props,
          torus(rad * 0.46, 0.06, 5, 12),
          glowMat(look.accent, 1.22),
          obs.x,
          h * 0.52 + 1.32,
          obs.y,
          0,
          1,
          1,
          1,
          Math.PI / 2,
        );
      }
    } else if (biomeId === "starHall") {
      // 4 Archetypes: 0 = Amethyst Crystal Obelisk, 1 = Brass Celestial Orrery Pedestal,
      //               2 = Levitating Rune Library Monolith, 3 = Fractured Star-Glass Sundial
      const h = isCircle ? 2.44 : 2.04;
      const monolith = sculptedRock(w * 0.93, h * 0.56, d * 0.93, seed, isCircle);
      place(props, monolith, baseMat("basalt", 0x1d163c), obs.x, 0, obs.y);
      const kintsugi = isCircle
        ? cylinder(rad * 0.82, rad * 0.86, 0.08, 8)
        : beveledBox(w * 0.85, 0.08, d * 0.85, 0.04);
      place(props, kintsugi, baseMat("metal", FINISH.brass), obs.x, h * 0.34, obs.y);

      if (variant === 0) {
        place(
          props,
          sculptedCrystal(rad * 0.66, h * 0.84, rad * 0.66, seed + 17),
          baseMat("crystal", 0x6a44c2),
          obs.x,
          h * 0.36,
          obs.y,
          rng.range(0, TAU),
        );
      } else if (variant === 1) {
        // Brass Celestial Orrery Pedestal
        place(
          props,
          cylinder(rad * 0.42, rad * 0.56, h * 0.44, 8),
          baseMat("basalt", 0x281e50),
          obs.x,
          h * 0.52,
          obs.y,
        );
        place(
          props,
          torus(rad * 0.62, 0.052, 5, 16),
          baseMat("metal", FINISH.brass),
          obs.x,
          h * 0.88,
          obs.y,
          0.3,
          1,
          1,
          1,
          0.55,
        );
        place(
          props,
          torus(rad * 0.44, 0.042, 5, 14),
          glowMat(look.trim, 1.14),
          obs.x,
          h * 0.88,
          obs.y,
          -0.5,
          1,
          1,
          1,
          -0.65,
        );
      } else if (variant === 2) {
        // Levitating Rune-Inscribed Library Monolith
        const mw = isCircle ? rad * 1.15 : w * 0.72;
        const md = isCircle ? rad * 0.78 : d * 0.72;
        place(props, beveledBox(mw, h * 0.46, md, 0.08), baseMat("basalt", 0x241b48), obs.x, h * 0.76, obs.y, 0.08);
        place(
          props,
          beveledBox(mw * 1.04, 0.08, md * 1.04, 0.02),
          glowMat(look.trim, 1.2),
          obs.x,
          h * 0.76,
          obs.y,
          0.08,
        );
      } else {
        // Fractured Star-Glass Sundial
        place(props, cylinder(rad * 0.76, rad * 0.8, 0.12, 10), baseMat("metal", FINISH.brass), obs.x, h * 0.48, obs.y);
        place(
          props,
          sculptedCrystal(rad * 0.54, h * 0.66, rad * 0.32, seed + 31),
          glowMat(look.trim, 1.14),
          obs.x,
          h * 0.5,
          obs.y,
          0.4,
          1,
          1,
          1,
          0.28,
        );
      }
      const gem = octahedron(rad * 0.36)
        .scale(0.85, 1.4, 0.85)
        .translate(obs.x, h + 0.28, obs.y);
      (i % 2 ? coreGemPartsB : coreGemPartsA).push(gem);
    } else if (biomeId === "emberHill") {
      // 4 Archetypes: 0 = Bronze-Banded Dwarven Anvil, 1 = Glowing Magma-Veined Crag,
      //               2 = Iron-Caged Hearth Brazier, 3 = Slag-Crucible Foundry Pillar
      const h = isCircle ? 2.38 : 1.96;
      place(
        props,
        isCircle
          ? cylinder(rad * 0.88, rad * 0.94, 0.44, 6).toFlatShaded()
          : beveledBox(w * 0.93, 0.44, d * 0.93, 0.09),
        baseMat("basalt", 0x2c1d1f),
        obs.x,
        0.22,
        obs.y,
      );
      if (variant === 0) {
        // Bronze-Banded Dwarven Anvil on Basalt Plinth
        const aw = isCircle ? rad * 1.24 : w * 0.78;
        const ad = isCircle ? rad * 0.84 : d * 0.72;
        place(props, beveledBox(aw * 0.74, 0.68, ad * 0.82, 0.08), baseMat("metal", 0x3a3238), obs.x, 0.76, obs.y);
        place(props, beveledBox(aw, 0.46, ad, 0.08), baseMat("metal", 0x484046), obs.x, 1.32, obs.y);
        place(props, beveledBox(aw * 0.82, 0.09, ad * 1.04, 0.02), baseMat("metal", FINISH.copper), obs.x, 1.08, obs.y);
        place(props, beveledBox(aw * 0.62, 0.1, ad * 0.88, 0.02), glowMat(0xf06820, 1.24), obs.x, 0.62, obs.y);
      } else if (variant === 1) {
        // Glowing Magma-Veined Crag
        place(
          props,
          sculptedRock(w * 0.9, h * 0.92, d * 0.9, seed + 7, isCircle),
          baseMat("basalt", 0x422828),
          obs.x,
          0.2,
          obs.y,
        );
        place(
          props,
          sculptedCrystal(rad * 0.52, h * 0.72, rad * 0.52, seed + 29),
          glowMat(0xf2641c, 1.28),
          obs.x,
          0.36,
          obs.y,
          rng.range(0, TAU),
        );
      } else if (variant === 2) {
        // Iron-Caged Hearth Brazier
        place(
          props,
          cylinder(rad * 0.66, rad * 0.54, h * 0.56, 6).toFlatShaded(),
          baseMat("metal", 0x383036),
          obs.x,
          0.44 + h * 0.28,
          obs.y,
        );
        place(
          props,
          torus(rad * 0.68, 0.065, 5, 12),
          baseMat("metal", FINISH.copper),
          obs.x,
          0.44 + h * 0.52,
          obs.y,
          0,
          1,
          1,
          1,
          Math.PI / 2,
        );
        place(props, octahedron(rad * 0.42), glowMat(0xff9c38, 1.3), obs.x, 0.44 + h * 0.58, obs.y, 0, 1, 1.15, 1);
      } else {
        // Slag-Crucible Foundry Pillar
        place(
          props,
          cylinder(rad * 0.64, rad * 0.74, h * 0.78, 6).toFlatShaded(),
          baseMat("basalt", 0x4c2e2c),
          obs.x,
          0.4 + h * 0.39,
          obs.y,
          Math.PI / 6,
        );
        place(
          props,
          torus(rad * 0.68, 0.07, 5, 12),
          baseMat("metal", FINISH.brass),
          obs.x,
          0.4 + h * 0.68,
          obs.y,
          0,
          1,
          1,
          1,
          Math.PI / 2,
        );
        place(props, cylinder(rad * 0.48, rad * 0.48, 0.14, 8), glowMat(0xff8228, 1.28), obs.x, 0.4 + h * 0.78, obs.y);
      }
    } else {
      // Sun Dunes — 4 Archetypes: 0 = Stratified Ochre Hoodoo Mesa, 1 = Turquoise Desert-Glass Spire Cluster,
      //                             2 = Brass Sun-Compass & Urns under Canopy, 3 = Vitrified Fulgurite Arch
      const h = isCircle ? 2.32 : 1.88;
      const baseMesa = sculptedRock(w * 0.94, h * 0.48, d * 0.94, seed, isCircle);
      place(props, baseMesa, baseMat("sandstone", 0x8e5e34), obs.x, 0, obs.y);

      if (variant === 0) {
        place(
          props,
          sculptedRock(w * 0.78, h * 0.92, d * 0.78, seed + 5, isCircle),
          baseMat("sandstone", 0xc29052),
          obs.x,
          0.12,
          obs.y,
        );
        const band = isCircle ? cylinder(rad * 0.78, rad * 0.8, 0.08, 8) : beveledBox(w * 0.8, 0.08, d * 0.8, 0.03);
        place(props, band, baseMat("metal", FINISH.brass), obs.x, h * 0.48, obs.y);
        place(props, octahedron(rad * 0.24), glowMat(look.trim, 1.12), obs.x, h * 0.98, obs.y, 0, 1, 1.3, 1);
      } else if (variant === 1) {
        place(
          props,
          sculptedCrystal(rad * 0.66, h * 0.9, rad * 0.66, seed + 23),
          baseMat("crystal", 0x26a89c),
          obs.x,
          h * 0.28,
          obs.y,
          rng.range(0, TAU),
        );
        for (let p = 0; p < 3; p++) {
          const pa = (p / 3) * TAU + seed;
          place(
            props,
            sculptedCrystal(rad * 0.34, h * 0.54, rad * 0.34, seed + 53 + p),
            glowMat(look.trim, 1.1),
            obs.x + Math.cos(pa) * rad * 0.32,
            h * 0.24,
            obs.y + Math.sin(pa) * rad * 0.32,
            pa,
          );
        }
      } else if (variant === 2) {
        // Ancient Brass Sun-Compass & Amphora under Woven Terracotta-Striped Canopy
        place(
          props,
          cylinder(rad * 0.68, rad * 0.74, 0.14, 10),
          baseMat("metal", FINISH.brass),
          obs.x,
          h * 0.44,
          obs.y,
        );
        place(props, octahedron(rad * 0.24), glowMat(look.accent, 1.2), obs.x, h * 0.62, obs.y, 0, 1, 1.35, 1);
        const canW = isCircle ? rad * 1.24 : w * 0.82;
        const canD = isCircle ? rad * 1.24 : d * 0.82;
        const tilt = 0.08;
        const roofY = h * 0.44 + 1.06;
        for (const px of [-1, 1]) {
          for (const pz of [-1, 1]) {
            const zOff = pz * canD * 0.36;
            const poleTop = roofY - zOff * Math.sin(tilt) - 0.04;
            const poleH = Math.max(0.55, poleTop - h * 0.4);
            place(
              props,
              cylinder(0.048, 0.058, poleH, 6),
              baseMat("wood", 0x6e4e32),
              obs.x + px * canW * 0.36,
              h * 0.4 + poleH * 0.5,
              obs.y + zOff,
            );
          }
        }
        // Layered woven awning: warm cream-ochre canvas + terracotta runner stripes + decorative front valance
        place(
          props,
          beveledBox(canW, 0.11, canD, 0.04),
          baseMat("organic", 0xead4a8),
          obs.x,
          roofY,
          obs.y,
          0,
          1,
          1,
          1,
          tilt,
        );
        const stripeCount = canW >= 2.2 ? 3 : 2;
        for (let st = 0; st < stripeCount; st++) {
          const t = stripeCount === 2 ? (st === 0 ? -0.24 : 0.24) : (st - 1) * 0.3;
          place(
            props,
            beveledBox(canW * 0.16, 0.05, canD * 0.96, 0.02),
            baseMat("organic", 0xb85234),
            obs.x + t * canW,
            roofY + 0.045,
            obs.y,
            0,
            1,
            1,
            1,
            tilt,
          );
        }
        place(
          props,
          beveledBox(canW * 0.98, 0.12, 0.08, 0.02),
          baseMat("organic", 0xb85234),
          obs.x,
          roofY - canD * 0.47 * Math.sin(tilt) - 0.06,
          obs.y + canD * 0.47,
        );
        place(
          props,
          beveledBox(canW * 0.98, 0.07, 0.09, 0.02),
          baseMat("metal", FINISH.brass),
          obs.x,
          roofY + canD * 0.46 * Math.sin(tilt) + 0.04,
          obs.y - canD * 0.46,
        );
      } else {
        // Vitrified Fulgurite Arch
        const alongX = !isCircle && obs.w >= obs.h;
        const span = (isCircle ? rad : alongX ? obs.w : obs.h) * 0.5;
        const pr = Math.min(rad * 0.34, 0.42);
        for (const s of [-1, 1]) {
          const px = obs.x + (alongX || isCircle ? s * span : 0);
          const pz = obs.y + (!alongX && !isCircle ? s * span : 0);
          place(
            props,
            cylinder(pr * 0.82, pr, h * 0.72, 7).toFlatShaded(),
            baseMat("sandstone", 0xb88448),
            px,
            h * 0.42,
            pz,
          );
        }
        const archW = alongX || isCircle ? (span + pr * 0.8) * 2 : pr * 2.0;
        const archD = !alongX && !isCircle ? (span + pr * 0.8) * 2 : pr * 2.0;
        place(props, beveledBox(archW, 0.28, archD, 0.08), baseMat("crystal", 0x26a89c), obs.x, h * 0.82, obs.y);
        place(props, octahedron(rad * 0.22), glowMat(look.accent, 1.18), obs.x, h * 0.98, obs.y);
      }
    }
  }

  if (coreGemPartsA.length) {
    const mA = new MeshNode(mergeGeometries(coreGemPartsA), glowMat(look.accent, 1.16));
    props.add(mA);
    view.rlAnim.push({ o: mA, k: "bob", s: 1.35, b: 0, a: 0.14, ph: 0 });
  }
  if (coreGemPartsB.length) {
    const mB = new MeshNode(mergeGeometries(coreGemPartsB), glowMat(look.accent, 1.16));
    props.add(mB);
    view.rlAnim.push({ o: mB, k: "bob", s: 1.35, b: 0, a: 0.14, ph: Math.PI });
  }
}

/** Perimeter ramparts, cardinal bridges/gates, and rich multi-ring storybook worlds around all 4 arena sides! */

export { buildCover };
