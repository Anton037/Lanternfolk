import { HEADER, COMMON_UNIFORMS, NORMAL_FN, FOG_FN, SHADOW_FN, POINT_LIGHT_FN } from "../../engine/shader-parts.js";

export function floorProgram(fixedStyle = null) {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
${COMMON_UNIFORMS}
${NORMAL_FN}
uniform mat4 uModel;
out vec3 vWorldPos;
out vec3 vWorldNorm;
void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNorm = transformNormal(mat3(uModel), aNorm);
  gl_Position = uViewProj * wp;
}`;

  const s5 = fixedStyle == null || fixedStyle === 5;
  const s2 = fixedStyle == null || fixedStyle === 2;
  const s3 = fixedStyle == null || fixedStyle === 3;
  const s4 = fixedStyle == null || fixedStyle === 4;
  const s6 = fixedStyle == null || fixedStyle === 6;
  const needCrack = fixedStyle !== 5;

  const block5 = `
    // LANTERN YARD: rain-glazed slate flagstones with specular amber lamp puddles, brass tile inlays & wake ripples
    float puddle = smoothstep(0.56, 0.70, n1 + (n2 - 0.5) * 0.20) * mix(1.0, 0.56, centerCalm);
    float stoneVar = hash21(floor(p * 0.25 + 0.5));
    albedo *= 0.92 + stoneVar * 0.13 * detailAmt;
    float mortar = gridLine * inside;
    albedo = mix(albedo, albedo * 0.64, mortar * 0.44);
    float brassDot = (1.0 - smoothstep(0.012, 0.034, max(cell.x, cell.y))) * inside;
    float brassFiligree = exp(-sq((abs(cell.x - cell.y)) * 52.0)) * smoothstep(0.42, 0.49, max(cell.x, cell.y)) * inside;
    albedo = mix(albedo, uFloorTrim * 0.40, clamp(brassDot * 0.30 + brassFiligree * 0.24 * borderRich, 0.0, 0.45));
    float leafSpeck = step(0.92, hash21(floor(p * 3.4))) * borderRich;
    albedo = mix(albedo, vec3(0.32, 0.24, 0.08), leafSpeck * 0.35);
    vec2 rCell = floor(p * 1.9);
    float rSeed = hash21(rCell);
    float rDist = length(fract(p * 1.9) - 0.5);
    float rLife = fract(uTime * 0.52 + rSeed * 6.7);
    float ambientDrop = step(0.72, rSeed) * exp(-sq((rDist - rLife * 0.42) * 30.0)) * (1.0 - rLife) * puddle;
    float sheen = 0.5 + 0.5 * sin(p.x * 0.9 - p.y * 0.7 + n2 * 4.5 + uTime * 1.4 + ripWave * 2.5);
    vec3 amberBounce = uFloorTrim * (0.045 + 0.055 * sheen) * puddle * borderRich;
    vec3 reflectCol = albedo * 0.48 + vec3(0.012, 0.028, 0.048) + uHemiSky * (0.010 + sheen * 0.016) + amberBounce;
    albedo = mix(albedo, reflectCol, clamp(puddle * 0.66 + wakeTrack * 0.18, 0.0, 0.78) * inside);
    emissive += (uFloorAccent * max(0.0, ripWave) * 0.18 + uFloorTrim * (wakeGlow * 0.16 + ambientDrop * 0.14)) * inside;
    specBoost = mix(0.07, 0.54, clamp(puddle + wakeRip * 0.45, 0.0, 1.0) * inside);

    if (outMask > 0.001) {
      float canal = smoothstep(1.15, 1.65, outDist) * (1.0 - smoothstep(6.7, 7.25, outDist));
      float quayCurb = exp(-sq((outDist - 1.35) * 3.8)) + exp(-sq((outDist - 7.05) * 3.8));
      vec2 wc = floor(p * 1.65);
      float wSeed = hash21(wc);
      float dropR = length(fract(p * 1.65) - 0.5);
      float dropLife = fract(uTime * 0.55 + wSeed * 7.3);
      float rainRing = step(0.62, wSeed) * exp(-sq((dropR - dropLife * 0.44) * 28.0)) * (1.0 - dropLife) * (1.0 - dropR * 2.0);
      float wave = sin(p.x * 1.6 + p.y * 1.1 - uTime * 1.6 + n2 * 3.2) * 0.5 + 0.5;
      vec3 waterCol = mix(vec3(0.012, 0.036, 0.060), vec3(0.024, 0.072, 0.105), wave * 0.55 + n1 * 0.45);
      vec2 cobbleCell = abs(fract(p * 0.55) - 0.5);
      float cobbleSeam = 1.0 - smoothstep(0.02, 0.06, min(cobbleCell.x, cobbleCell.y));
      vec3 quayCol = mix(vec3(0.042, 0.065, 0.092), vec3(0.072, 0.102, 0.136), hash21(floor(p * 0.55)));
      quayCol *= 1.0 - cobbleSeam * 0.32;
      vec3 extCol = mix(quayCol, waterCol, canal);
      extCol = mix(extCol, vec3(0.095, 0.128, 0.162), clamp(quayCurb, 0.0, 1.0) * 0.78);
      albedo = mix(albedo, extCol, outMask);
      float bankGlow = smoothstep(4.2, 6.8, outDist) * canal;
      float amberRefl = (0.35 + 0.65 * smoothstep(0.35, 0.85, sin(p.x * 1.45 + sin(p.y * 2.8 - uTime * 2.0) * 0.55) * 0.5 + 0.5)) * bankGlow;
      extEmissive += (uFloorTrim * 0.14 * amberRefl + uFloorAccent * 0.11 * max(rainRing, 0.0) * canal) * outMask;
      specBoost = mix(specBoost, mix(0.18, 0.62, canal), outMask);
      extScale = 0.92;
    }`;

  const block2 = `
    // SNOW RIDGE: powder snowfield with crisp persistent snow footprints, dash snow-plows & sapphire glacier cracks
    float icePatch = smoothstep(0.52, 0.68, n1) * mix(1.0, 0.54, centerCalm);
    float drift = smoothstep(0.34, 0.76, fbm(p * 0.19 + vec2(0.4, -0.2)));
    albedo = mix(albedo * 0.94, vec3(0.22, 0.34, 0.46), drift * 0.24 * detailAmt);
    albedo = mix(albedo, vec3(0.07, 0.20, 0.33), icePatch * 0.52 * inside);
    float iceEdge = (icePatch > 0.01 && inside > 0.01) ? crackNet(p * mix(0.28, 0.34, inside), vec2(n1, n2) * mix(0.48, 0.42, inside)) : 1.0;
    float crack = (1.0 - smoothstep(0.016, 0.056, iceEdge)) * icePatch;
    albedo += vec3(0.08, 0.18, 0.26) * crack * 0.42 * inside;
    albedo = mix(albedo, vec3(0.14, 0.25, 0.38), gridLine * 0.12 * inside);
    float snowCompress = wakeTrack * (1.0 - icePatch * 0.75) * inside;
    float snowRim = exp(-sq((wakeTrack - 0.24) * 9.0)) * step(0.05, wakeTrack) * (1.0 - icePatch * 0.7) * inside;
    albedo = mix(albedo, vec3(0.085, 0.195, 0.34), snowCompress * 0.46);
    albedo += vec3(0.08, 0.11, 0.14) * snowRim * 0.36;
    float frostSparkle = step(0.965, hash21(floor(p * 7.5))) * (0.5 + 0.5 * sin(uTime * 3.8 + p.x * 5.1 - p.y * 4.7));
    float shimmer = smoothstep(0.72, 0.96, sin(p.x * 0.55 - p.y * 0.42 + uTime * 1.2 + n2 * 4.5));
    emissive += uFloorAccent * (shimmer * icePatch * 0.09 + frostSparkle * 0.12 * borderRich + wakeGlow * 0.12) * inside;
    specBoost = mix(0.06, 0.42, clamp(icePatch + snowCompress * 0.35, 0.0, 1.0) * inside);

    if (outMask > 0.001) {
      float fjord = smoothstep(1.35, 2.1, outDist) * (1.0 - smoothstep(6.4, 7.6, outDist + (n1 - 0.5) * 1.8));
      float fjordEdge = (fjord > 0.01 && outDist < 9.5) ? crackNet(p * mix(0.28, 0.34, inside), vec2(n1, n2) * mix(0.48, 0.42, inside)) : 1.0;
      float fjordCrack = 1.0 - smoothstep(0.014, 0.065, fjordEdge);
      vec3 fjordCol = mix(vec3(0.042, 0.155, 0.29), vec3(0.10, 0.30, 0.48), n2 * 0.65 + fjordCrack * 0.45);
      vec3 snowBench = mix(vec3(0.18, 0.30, 0.44), vec3(0.30, 0.45, 0.60), smoothstep(0.28, 0.76, drift));
      float snowBank = exp(-sq((outDist - 1.55) * 2.2)) + exp(-sq((outDist - 7.3) * 1.8));
      vec3 extCol = mix(snowBench, fjordCol, fjord);
      extCol = mix(extCol, vec3(0.34, 0.50, 0.64), clamp(snowBank, 0.0, 1.0) * 0.55);
      albedo = mix(albedo, extCol, outMask);
      extEmissive += mix(uFloorTrim, uFloorAccent, n1) * (fjordCrack * 0.26 + 0.06) * fjord * outMask;
      specBoost = mix(specBoost, mix(0.14, 0.58, fjord), outMask);
      extScale = 0.90;
    }`;

  const block3 = `
    // MOSS BOG: mossy peat turf, dark reflective bog shallows, pulsing mycelium veins & glowing water ripples
    float bogWater = smoothstep(0.56, 0.70, n1) * mix(1.0, 0.54, centerCalm);
    float mossTuft = smoothstep(0.38, 0.72, n2);
    float mycoEdge = (n2 > 0.41 && outDist < 9.5) ? crackNet(p * 0.30, vec2(n1, n2) * 0.72) : 1.0;
    float vein = (1.0 - smoothstep(0.012, 0.052, mycoEdge)) * smoothstep(0.42, 0.70, n2);
    float tide = 0.70 + 0.30 * sin(uTime * 1.4 + n1 * 3.8);
    albedo = mix(albedo * 0.90, albedo * 1.10, mossTuft * detailAmt);
    albedo = mix(albedo, vec3(0.015, 0.046, 0.044), clamp(bogWater * 0.66 + wakeTrack * 0.26, 0.0, 0.78) * inside);
    albedo = mix(albedo, albedo * 0.78, gridLine * 0.16 * inside);
    // Weathered bogwood boardwalk planks crossing the dry ground at the wave entrance.
    vec2 walk = p - vec2(0.0, 2.0);
    float along = dot(walk, vec2(0.948, 0.318));
    float across = dot(walk, vec2(-0.318, 0.948));
    float progress = along * 1.7 + 0.5;
    float pIdx = floor(progress);
    float plank = hash21(vec2(pIdx, 17.0));
    float plank2 = hash21(vec2(pIdx, 43.0));
    float edge = 0.86 + 0.14 * plank;
    float boards = (1.0 - smoothstep(edge - 0.06, edge, abs(across))) *
      (1.0 - smoothstep(4.12, 4.44, abs(along))) * inside;
    float boardShadow = (1.0 - smoothstep(edge - 0.02, edge + 0.24, abs(across))) *
      (1.0 - smoothstep(4.24, 4.68, abs(along))) * inside * (1.0 - boards);
    albedo *= 1.0 - boardShadow * 0.38;
    float pf = fract(progress);
    float seam = smoothstep(0.035, 0.11, min(pf, 1.0 - pf));
    float fiber = 0.5 + 0.5 * sin(across * 15.0 + plank * 19.0 + sin(along * 4.0) * 1.4);
    float knot = exp(-sq(length(vec2(pf - 0.5, across - (plank2 - 0.5) * 0.9)) * 7.5));
    float nailDist = length(vec2((pf - 0.5) * 0.85, abs(across) - 0.62));
    float nail = 1.0 - smoothstep(0.032, 0.068, nailDist);
    vec3 woodCol = mix(vec3(0.062, 0.046, 0.031), vec3(0.118, 0.084, 0.052), plank * 0.65 + fiber * 0.35);
    woodCol *= (0.42 + 0.58 * seam) * (0.86 + 0.20 * n2) * (1.0 - knot * 0.24) * (1.0 - nail * 0.52);
    float edgeMoss = smoothstep(0.56, 0.96, abs(across) / max(edge, 0.1)) * smoothstep(0.32, 0.74, mossTuft + plank2 * 0.25);
    woodCol = mix(woodCol, vec3(0.038, 0.095, 0.056), edgeMoss * 0.58);
    albedo = mix(albedo, woodCol, boards);
    float wakeVein = vein * (1.0 + wakeGlow * 1.8) + max(0.0, ripWave) * (0.35 + 0.65 * bogWater);
    emissive += uFloorAccent * (wakeVein * tide * (1.0 - bogWater * 0.45) * 0.20 + wakeGlow * 0.14) * inside * (1.0 - boards);
    specBoost = mix(0.05, 0.42, clamp(bogWater + wakeRip * 0.4, 0.0, 1.0) * inside) * (1.0 - boards * 0.8);

    if (outMask > 0.001) {
      float islet = smoothstep(0.58, 0.74, n1 + smoothstep(6.8, 11.5, outDist) * 0.26);
      float lagoon = smoothstep(1.05, 1.75, outDist) * (1.0 - islet);
      float ripple = 0.5 + 0.5 * sin(p.x * 1.15 - p.y * 1.2 + uTime * 1.2 + n2 * 4.2);
      vec3 water = mix(vec3(0.010, 0.044, 0.042), vec3(0.020, 0.085, 0.074), ripple * 0.5 + n2 * 0.5);
      vec3 mossBank = mix(vec3(0.030, 0.080, 0.052), vec3(0.062, 0.138, 0.084), mossTuft);
      albedo = mix(albedo, mix(mossBank, water, lagoon), outMask);
      float bioSwirl = smoothstep(0.74, 0.96, ripple) * lagoon * n2;
      extEmissive += (uFloorAccent * bioSwirl * 0.13 + uFloorTrim * vein * (1.0 - lagoon) * 0.20 * tide) * outMask;
      specBoost = mix(specBoost, mix(0.10, 0.52, lagoon), outMask);
      extScale = 0.90;
    }`;

  const block4 = `
    // STAR HALL: midnight-obsidian star-chart sanctuary with engraved brass celestial rings & astral wake ripples
    float beat = 0.78 + 0.22 * sq(0.5 + 0.5 * sin(uTime * 2.2));
    float slab = hash21(floor(p * 0.25 + 0.5));
    albedo *= 0.90 + slab * 0.14 * detailAmt;
    albedo = mix(albedo, albedo * 0.72, gridLine * 0.28 * inside);
    float rChart = length(p);
    float brassChart = (exp(-sq((rChart - 5.5) * 8.0)) + exp(-sq((rChart - 10.5) * 7.0))) * inside;
    albedo = mix(albedo, vec3(0.32, 0.22, 0.12), brassChart * 0.16);
    float riftMask = smoothstep(0.38, 0.72, n1);
    float riftEdge = (inside > 0.01) ? crackNet(p * 0.25, vec2(n1, n2) * 0.38) : 1.0;
    float rift = (1.0 - smoothstep(0.011, 0.052, riftEdge)) * (0.16 + 0.84 * riftMask);
    float starDust = smoothstep(0.93, 0.99, vnoise(p * 1.85 + vec2(1.7, -2.3))) * (0.5 + 0.5 * sin(uTime * 2.5 + n2 * 8.0));
    emissive += mix(uFloorTrim, uFloorAccent, n2) * (rift * 0.23 * beat + max(0.0, ripWave) * 0.20) * inside;
    emissive += (uFloorTrim * starDust * 0.12 + vec3(0.55, 0.38, 0.18) * brassChart * 0.04 * beat + uFloorAccent * wakeGlow * 0.18) * inside;
    specBoost = (0.18 + wakeRip * 0.22) * inside;

    if (outMask > 0.001) {
      float abyss = smoothstep(0.85, 1.95, outDist);
      float neb1 = fbm(p * 0.065 + vec2(uTime * 0.014, -uTime * 0.011));
      float neb2 = fbm(p * 0.13 - vec2(uTime * 0.018, 1.7));
      vec3 nebula = mix(vec3(0.018, 0.010, 0.052), vec3(0.11, 0.045, 0.22), smoothstep(0.32, 0.78, neb1));
      nebula += vec3(0.16, 0.042, 0.14) * smoothstep(0.52, 0.86, neb2) * 0.75;
      vec2 sc1 = floor(p * 1.35);
      vec2 sf1 = fract(p * 1.35) - 0.5;
      float sh1 = hash21(sc1);
      float star1 = step(0.91, sh1) * exp(-dot(sf1, sf1) * 42.0) * (0.55 + 0.45 * sin(uTime * 2.4 + sh1 * 40.0));
      vec2 sc2 = floor(p * 0.62 + 11.3);
      vec2 sf2 = fract(p * 0.62 + 11.3) - 0.5;
      float sh2 = hash21(sc2);
      float star2 = step(0.94, sh2) * exp(-dot(sf2, sf2) * 32.0) * (0.65 + 0.35 * cos(uTime * 1.7 + sh2 * 30.0));
      float radP = length(p);
      float maxH = max(uHalf.x, uHalf.y);
      float orbitLine = exp(-sq((radP - (maxH + 6.4)) * 3.2)) + exp(-sq((radP - (maxH + 12.2)) * 2.6));
      vec3 cliffLip = vec3(0.05, 0.035, 0.11);
      albedo = mix(albedo, mix(cliffLip, vec3(0.008, 0.005, 0.022), abyss), outMask);
      vec3 starCol = mix(vec3(1.0, 0.88, 0.62), vec3(0.76, 0.88, 1.0), fract(sh1 * 13.7));
      extEmissive += (nebula + starCol * star1 * 0.95 + uFloorAccent * star2 * 0.85 + vec3(0.55, 0.38, 0.16) * orbitLine * 0.24) * abyss * outMask;
      extScale = mix(0.75, 0.08, abyss);
    }`;

  const block6 = `
    // EMBER HILL: basalt flagstones, glowing pahoehoe magma seams & ember-glowing soot footprints
    float slab = hash21(floor(p * 0.25 + 0.5));
    albedo *= 0.90 + slab * 0.14 * detailAmt;
    albedo = mix(albedo, albedo * 0.68, gridLine * 0.26 * inside);
    float pocket = smoothstep(0.34, 0.74, n1);
    float basaltEdge = (outDist < 9.5) ? crackNet(p * 0.26, vec2(n1, n2) * 0.42) : 1.0;
    float crackLine = 1.0 - smoothstep(0.012, 0.062, basaltEdge);
    float magma = crackLine * (0.16 + 0.84 * pocket);
    float emberGlow = 0.78 + 0.22 * sin(uTime * 2.2 + p.x * 0.35 - p.y * 0.28);
    vec3 lavaCol = mix(vec3(0.80, 0.12, 0.015), vec3(1.32, 0.50, 0.065), smoothstep(0.24, 0.88, magma * emberGlow));
    albedo *= 1.0 - wakeTrack * 0.22 * inside;
    emissive += (lavaCol * magma * 0.26 + vec3(1.10, 0.36, 0.05) * (wakeTrack * 0.10 + wakeGlow * 0.15)) * inside;
    specBoost = (0.11 + wakeTrack * 0.12) * inside;

    if (outMask > 0.001) {
      float moat = smoothstep(1.25, 1.95, outDist) * (1.0 - smoothstep(5.8, 6.9, outDist + (n1 - 0.5) * 1.4));
      float trib = (1.0 - smoothstep(0.8, 2.2, abs(p.x + sin(p.y * 0.22) * 2.4))) + (1.0 - smoothstep(0.8, 2.2, abs(p.y + cos(p.x * 0.22) * 2.4)));
      float lavaRiver = clamp(moat + clamp(trib, 0.0, 1.0) * smoothstep(5.5, 8.0, outDist) * 0.72, 0.0, 1.0);
      float flow = 0.5 + 0.5 * sin(p.x * 0.6 + p.y * 0.5 - uTime * 1.3 + n2 * 4.2);
      float crust = smoothstep(0.56, 0.82, n2 + (1.0 - lavaRiver) * 0.35);
      vec3 basaltBank = mix(vec3(0.048, 0.032, 0.034), vec3(0.088, 0.056, 0.054), n1);
      albedo = mix(albedo, mix(basaltBank, vec3(0.04, 0.02, 0.018), lavaRiver), outMask);
      vec3 moltenStream = mix(vec3(0.76, 0.11, 0.015), vec3(1.24, 0.44, 0.055), flow);
      float lavaHeat = lavaRiver * (1.0 - crust * 0.68);
      extEmissive += (moltenStream * lavaHeat * 0.72 + lavaCol * crackLine * (1.0 - lavaRiver) * 0.36) * outMask;
      specBoost = mix(specBoost, 0.16, outMask);
      extScale = 0.86;
    }`;

  const block1 = `
    // SUN DUNES: wind-rippled golden sand footprints & dash wakes blending into turquoise fused-glass sheets
    float glass = smoothstep(0.52, 0.68, n1) * mix(1.0, 0.54, centerCalm);
    float ripple = sin(p.y * 1.4 + p.x * 0.35 + n2 * 3.5) * 0.5 + 0.5;
    albedo = mix(albedo * (0.92 + ripple * 0.10 * detailAmt), vec3(0.048, 0.20, 0.22), glass * 0.56 * inside);
    albedo = mix(albedo, albedo * 0.86, gridLine * 0.15 * inside);
    float glassEdge = (glass > 0.01 && inside > 0.01) ? crackNet(p * 0.36, vec2(n1, n2) * 0.35) : 1.0;
    float glassCrack = (1.0 - smoothstep(0.015, 0.052, glassEdge)) * glass;
    albedo += vec3(0.045, 0.14, 0.15) * glassCrack * 0.48 * inside;
    float sandPrint = wakeTrack * (1.0 - glass * 0.8) * inside;
    float sandRim = exp(-sq((wakeTrack - 0.24) * 9.0)) * step(0.05, wakeTrack) * (1.0 - glass * 0.8) * inside;
    albedo *= 1.0 - sandPrint * 0.26;
    albedo += vec3(0.11, 0.08, 0.04) * sandRim * 0.34;
    float glint = smoothstep(0.76, 0.96, sin(p.x * 0.65 + p.y * 0.48 - uTime * 1.3 + n2 * 4.2));
    emissive += (uFloorAccent * glint * glass * 0.11 + uFloorTrim * (max(0.0, ripWave) * glass * 0.22 + wakeGlow * 0.12)) * inside;
    specBoost = mix(0.06, 0.44, clamp(glass + wakeRip * 0.35, 0.0, 1.0) * inside);

    if (outMask > 0.001) {
      float duneWave = sin(p.y * 0.52 + p.x * 0.22 + fbm(p * 0.11) * 3.4) * 0.5 + 0.5;
      float duneCrest = pow(duneWave, 1.8);
      float oasisFbm = fbm(p * 0.12 + vec2(-2.1, 1.4));
      float oasis = smoothstep(0.57, 0.69, oasisFbm) * smoothstep(2.0, 3.6, outDist);
      float shore = exp(-sq((oasisFbm - 0.57) * 26.0)) * smoothstep(2.0, 3.6, outDist);
      vec3 sandCol = mix(vec3(0.18, 0.11, 0.058), vec3(0.36, 0.24, 0.125), duneCrest);
      vec3 poolCol = mix(vec3(0.032, 0.20, 0.21), vec3(0.075, 0.34, 0.33), 0.5 + 0.5 * sin(p.x * 0.9 + uTime * 1.2 + n2 * 3.0));
      vec3 extCol = mix(sandCol, poolCol, oasis);
      extCol = mix(extCol, vec3(0.42, 0.36, 0.24), clamp(shore, 0.0, 1.0) * 0.58);
      albedo = mix(albedo, extCol, outMask);
      extEmissive += uFloorTrim * oasis * (0.10 + glint * 0.18) * outMask;
      specBoost = mix(specBoost, mix(0.08, 0.56, oasis), outMask);
      extScale = 0.92;
    }`;

  const styleBody =
    fixedStyle != null
      ? `{ ${s5 ? block5 : s2 ? block2 : s3 ? block3 : s4 ? block4 : s6 ? block6 : block1} }`
      : `if (style == 5) { ${block5} } else if (style == 2) { ${block2} } else if (style == 3) { ${block3} } else if (style == 4) { ${block4} } else if (style == 6) { ${block6} } else { ${block1} }`;

  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
${SHADOW_FN}
${POINT_LIGHT_FN}
uniform sampler2D uTerrainAtlas;
uniform sampler2D uOcclusion;
uniform sampler2D uWakeMap;
uniform vec2 uHalf;
uniform vec3 uFloorBase;
uniform vec3 uFloorTrim;
uniform vec3 uFloorAccent;
uniform float uPulse;
uniform float uStyle;
uniform float uFloorDark;

in vec3 vWorldPos;
in vec3 vWorldNorm;
out vec4 fragColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float fbm(vec2 p) {
  return vnoise(p) * 0.55 + vnoise(p * 2.13 + 7.1) * 0.30 + vnoise(p * 4.41 - 3.7) * 0.15;
}
${
  needCrack
    ? `float crackNet(vec2 p, vec2 warpVec) {
  vec2 q = p + warpVec;
  vec2 i = floor(q), f = fract(q);
  float d1 = 8.0, d2 = 8.0;
  for (int x = -1; x <= 1; x++) {
    for (int y = -1; y <= 1; y++) {
      vec2 g = vec2(float(x), float(y));
      vec2 o = vec2(hash21(i + g), hash21(i + g + vec2(17.3, 31.7)));
      vec2 r = g + (0.16 + 0.68 * o) - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; }
      else if (d < d2) { d2 = d; }
    }
  }
  return sqrt(d2) - sqrt(d1);
}`
    : ""
}

vec3 sampleTerrainTile(vec2 uv, int tileIdx) {
  float col = float(tileIdx % 3);
  float row = float(tileIdx / 3);
  vec2 scale = vec2(0.875) / vec2(3.0, 2.0);
  vec2 cell = (vec2(col, row) + (vec2(0.0625) + fract(uv) * 0.875)) / vec2(3.0, 2.0);
  return pow(max(textureGrad(uTerrainAtlas, cell, dFdx(uv) * scale, dFdy(uv) * scale).rgb, vec3(0.0)), vec3(2.2));
}

void main() {
  vec2 p = vWorldPos.xz;
  vec2 edgeDist = uHalf - abs(p);
  float edgeMin = min(edgeDist.x, edgeDist.y);
  float inside = smoothstep(-0.12, 0.14, edgeMin);
  float outMask = 1.0 - inside;
  float outDist = max(0.0, -edgeMin);
  vec2 rel = abs(p) / max(uHalf, vec2(1.0));
  float rNorm = max(rel.x, rel.y);
  float centerCalm = (1.0 - smoothstep(0.58, 0.84, rNorm)) * inside;
  float borderRich = (1.0 - smoothstep(0.45, 2.8, edgeMin)) * inside;
  float detailAmt = mix(1.0, 0.54, centerCalm);
  float emissiveCalm = mix(1.0, 0.48, centerCalm);
  vec2 occUv = (p + uHalf) / max(uHalf * 2.0, vec2(1.0));
  float occ = mix(0.86, texture(uOcclusion, clamp(occUv, 0.0, 1.0)).r, inside);
  vec2 wakeUv = (p + uWakeHalf) / max(uWakeHalf * 2.0, vec2(1.0));
  vec4 wake = (inside > 0.0 && uWakeEnabled > 0.5) ? texture(uWakeMap, clamp(wakeUv, 0.0, 1.0)) * (uWakeStrength * inside) : vec4(0.0);
  float wakeTrack = clamp(wake.r, 0.0, 1.0);
  float wakeRip = clamp(wake.g, 0.0, 1.0);
  float wakeGlow = clamp(wake.a, 0.0, 1.0);
  float ripWave = sin(wakeRip * 20.0 - uTime * 9.5) * wakeRip;

  int style = ${fixedStyle != null ? `${fixedStyle}` : "int(uStyle + 0.5)"};
  // Map biome style to terrain atlas tile (0=lanternYard, 1=snowRidge, 2=mossBog, 3=starHall, 4=emberHill, 5=sunDunes)
  int tile = (style == 5) ? 0 : (style == 2) ? 1 : (style == 3) ? 2 : (style == 4) ? 3 : (style == 6) ? 4 : 5;

  vec3 brush = uFloorBase;
  if (uTerrainReady > 0.5) {
    vec3 t1 = sampleTerrainTile(p * 0.095, tile);
    vec3 t2 = sampleTerrainTile(p * 0.038 + vec2(0.37, 0.61), tile);
    brush = mix(t1, t2, mix(0.42, 0.62, centerCalm));
  }
  vec3 albedo = mix(uFloorBase, brush, mix(0.76, 0.56, centerCalm));
  vec3 emissive = vec3(0.0);
  vec3 extEmissive = vec3(0.0);
  float specBoost = 0.05;
  float extScale = 0.82;

  vec2 cell = abs(fract(p * 0.25 + 0.5) - 0.5);
  float gridLine = 1.0 - smoothstep(0.009, 0.022, min(cell.x, cell.y));
  float n1 = fbm(p * 0.16);
  float n2 = fbm(p * 0.42 + vec2(3.2, -1.9));

  ${styleBody}

  // Calm interior emissives & specular glare (~50% softer in central combat space) while keeping perimeter & exterior rich
  emissive = emissive * emissiveCalm + extEmissive;
  specBoost *= mix(1.0, 0.52, centerCalm);

  // Handcrafted perimeter border framing & subtle wall-base contact shadow right outside the parapet
  albedo *= mix(1.0, 0.84, borderRich * 0.48);
  float wallApron = exp(-sq((outDist - 0.75) * 1.4)) * outMask;
  albedo *= 1.0 - wallApron * 0.26;
  float border = (1.0 - smoothstep(0.0, 0.34, abs(edgeMin))) * step(-0.2, edgeMin);
  emissive += uFloorTrim * border * 0.34;
  // Wave pulse sweep ring
  if (uPulse > 0.005) {
    float waveR = (1.0 - uPulse) * max(uHalf.x, uHalf.y) * 1.35;
    float ring = exp(-sq((length(p) - waveR) * 0.85)) * uPulse;
    emissive += uFloorAccent * ring * 0.82 * inside;
  }

  // Exterior ground maintains natural storybook brightness (except Core's cosmic void)
  albedo *= mix(extScale, 1.0, inside);
  // Apply baked ground-contact ambient occlusion
  albedo *= mix(0.32, 1.0, occ);

  // World-space derivative relief normal from Poly Haven terrain luminance, architectural tile seams, and wake ripples
  float tileGroove = (style == 5) ? 0.055 : (style == 4) ? 0.036 : 0.0;
  float orgRelief = (tileGroove == 0.0) ? (n2 * 0.16) : 0.0;
  float reliefH =
    dot(brush, vec3(0.299, 0.587, 0.114)) * 0.92 +
    orgRelief -
    gridLine * tileGroove * inside -
    wakeTrack * 0.08 * inside +
    ripWave * 0.045 * inside;
  vec3 dPosX = dFdx(vWorldPos);
  vec3 dPosY = dFdy(vWorldPos);
  float dHx = dFdx(reliefH);
  float dHy = dFdy(reliefH);
  float det = dPosX.x * dPosY.z - dPosX.z * dPosY.x;
  vec2 gradH = abs(det) > 1e-6
    ? vec2(dHx * dPosY.z - dHy * dPosX.z, dPosX.x * dHy - dPosY.x * dHx) / det
    : vec2(0.0);
  float reliefAmp = mix(0.68, 0.36, centerCalm) * (1.0 - outMask * 0.45);
  vec2 slope = clamp(gradH * reliefAmp, vec2(-0.36), vec2(0.36));
  vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 V = normalize(uCamPos - vWorldPos);
  // Keep PCF shadow lookup on the geometric floor plane normal to avoid bias speckles
  float shadow = sampleShadow(vWorldPos, vec3(0.0, 1.0, 0.0));
  float darkScale = 1.0 - uFloorDark * 0.40;
  float reliefShade = mix(0.86, 1.14, clamp(dot(N, uSunDir) * 1.06, 0.0, 1.0));
  vec3 key = mix(uShadowTint * 0.50, uSunColor * uSunIntensity * 0.62 * reliefShade, mix(0.22, 1.0, shadow)) * darkScale;
  vec3 hemi = uHemiSky * uHemiIntensity * 0.32 * darkScale;
  vec3 H = normalize(uSunDir + V);
  float spec = pow(max(dot(N, H), 0.0), 34.0) * specBoost * 0.52 * shadow * darkScale;

  vec3 lit = albedo * (key + hemi) + uSunColor * spec;
  lit += evalPointLights(vWorldPos, N, albedo * 1.15);
  lit += emissive * (0.55 + 0.45 * darkScale);
  lit = applyFog(lit, vWorldPos);
  fragColor = vec4(lit, 1.0);
}`;
  return { vs, fs };
}

// 4. Unlit / Emissive / Additive / VFX Sprite Shader (glow parts, beams, rings, sparks, shadows)
