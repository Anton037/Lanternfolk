import {
  HEADER,
  COMMON_UNIFORMS,
  NORMAL_FN,
  FOG_FN,
  SHADOW_FN,
  POINT_LIGHT_FN,
  CLOUD_FN,
} from "../../engine/shader-parts.js";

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
  const needCrack = fixedStyle !== 5 && fixedStyle !== 1;

  const block5 = `
    // STORM COURT: carved dark storm-slate flagstones, inlaid copper grounding coils, electric conduits & storm-cloud sea
    // Laid storm-slate flagstones with bevelled, mortared joints, a few chipped slabs and rain puddles
    vec3 sl = ashlar(p, vec2(2.6, 2.0));
    float bevel = smoothstep(0.02, 0.12, sl.x);
    float stoneGrain = (n2 - 0.5) * 0.09 * detailAmt;
    albedo *= 0.76 + sl.y * 0.38 * mix(0.75, 1.0, detailAmt) + stoneGrain;
    albedo *= 0.9 + smoothstep(0.35, 0.75, n1) * 0.18;
    albedo = mix(albedo * vec3(0.92, 0.97, 1.06), albedo * vec3(1.06, 1.0, 0.94), step(0.82, sl.z) * 0.6);
    albedo *= mix(0.6, 1.0, bevel);
    detailRelief += bevel * 0.3 + (sl.y - 0.5) * 0.06;
    vec3 chip = scatter(p, 1.1, 0.16 * detailAmt + 0.05, 0.05, 0.12);
    albedo = mix(albedo, albedo * vec3(1.24, 1.26, 1.3), chip.x * 0.7);
    detailRelief += chip.y * 0.22;
    float puddle = smoothstep(0.6, 0.68, fbm(p * 0.21 + vec2(4.1, 1.3))) * (1.0 - bevel * 0.35) * inside;
    albedo = mix(albedo, albedo * 0.55, puddle * 0.75);
    float radius = length(p);
    float ringAA = max(0.055, fwidth(radius) * 1.35);
    float coilRing = (1.0 - smoothstep(0.02, ringAA, abs(radius - 5.2)))
                   + (1.0 - smoothstep(0.02, ringAA, abs(radius - 10.4))) * 0.72;
    float conduitMask = clamp(coilRing * smoothstep(2.4, 3.6, radius), 0.0, 1.0) * inside;
    float edgeRail = (1.0 - smoothstep(0.03, max(0.08, fwidth(edgeMin) * 1.35), abs(edgeMin - 1.05))) * inside;
    // Inlaid copper grounding coils (metal, not painted lines)
    vec3 copper = mix(vec3(0.30, 0.13, 0.055), vec3(0.52, 0.27, 0.12), n2);
    albedo = mix(albedo, copper, clamp(conduitMask * 0.8 + edgeRail * 0.55, 0.0, 0.85));
    detailRelief -= conduitMask * 0.12;
    float arcSurge = sq(sq(0.5 + 0.5 * sin(radius * 1.35 - uTime * 3.1 + n2 * 2.2)));
    float skyFlash = clamp((uSunIntensity - 1.50) * 1.6, 0.0, 1.0);
    float boltSpark = 0.0;
    if (borderRich > 0.01) {
      vec2 bsUv = p * 5.2;
      float bsH = hash21(floor(bsUv));
      if (bsH > 0.955) {
        vec2 bsF = fract(bsUv) - 0.5;
        float bsR = max(0.0, 1.0 - dot(bsF, bsF) * 14.0);
        boltSpark = bsR * bsR * borderRich;
      }
    }
    albedo *= 1.0 - wakeTrack * 0.16 * inside;
    emissive += (uFloorAccent * (conduitMask * (0.05 + 0.22 * arcSurge + skyFlash * 0.3) + edgeRail * (0.18 + skyFlash * 0.14) + boltSpark * 0.22 + max(0.0, ripWave) * 0.16)
              + uFloorTrim * wakeGlow * 0.16) * inside;
    specBoost = mix(0.09, 0.26, clamp(conduitMask * 0.65 + borderRich * 0.45 + wakeRip * 0.3 + skyFlash * 0.25, 0.0, 1.0)) * inside;
    specBoost = max(specBoost, puddle * 0.7);
    if (uDrizzle > 0.01) {
      // Light drizzle: raindrops ring out on the wet slabs, brighter in the puddles, and the stone gets a soft sheen
      vec2 dCell = floor(p * 0.9);
      vec2 dFrac = fract(p * 0.9) - 0.5;
      float dH = hash21(dCell);
      vec2 dOff = (vec2(dH, hash21(dCell + 4.7)) - 0.5) * 0.5;
      float dCycle = uTime * 0.7 + dH * 7.0;
      float dK = fract(dCycle);
      float dOn = step(hash21(dCell + floor(dCycle) * 1.3), (0.05 + 0.16 * uDrizzle) * (0.45 + puddle));
      float drop = exp(-sq((length(dFrac - dOff) - dK * 0.2) * 40.0)) * sq(1.0 - dK) * dOn;
      emissive += vec3(0.16, 0.24, 0.32) * drop * (0.2 + puddle * 0.5) * uDrizzle * inside;
      specBoost = max(specBoost, (0.14 + puddle * 0.2) * uDrizzle * inside);
    }

    if (outMask > 0.001) {
      float cloudDrop = smoothstep(3.4, 5.8, outDist + (n1 - 0.5) * 1.4);
      float cliffLip = exp(-sq((outDist - 3.6) * 2.2));
      vec3 terraceSlate = mix(vec3(0.035, 0.055, 0.082), vec3(0.062, 0.092, 0.128), n2);
      terraceSlate *= 1.0 - gridLine * 0.28;
      float c1 = fbm(p * 0.09 + vec2(uTime * 0.055, -uTime * 0.032));
      float c2 = fbm(p * 0.18 - vec2(uTime * 0.075, uTime * 0.045));
      vec3 stormCloud = mix(vec3(0.018, 0.034, 0.058), vec3(0.068, 0.112, 0.165), smoothstep(0.28, 0.78, c1 * 0.62 + c2 * 0.38));
      vec3 extCol = mix(terraceSlate, stormCloud, cloudDrop);
      extCol = mix(extCol, vec3(0.11, 0.15, 0.20), cliffLip * 0.55);
      albedo = mix(albedo, extCol, outMask);
      float cellFlash = pow(max(0.0, sin(uTime * 1.35 + p.x * 0.14 - p.y * 0.11 + c1 * 4.8)), 14.0);
      float sheetGlow = smoothstep(0.42, 0.86, c2) * cellFlash * cloudDrop;
      extEmissive += uFloorAccent * (sheetGlow * 0.45 + cliffLip * 0.05) * outMask;
      specBoost = mix(specBoost, mix(0.14, 0.06, cloudDrop), outMask);
      extScale = 0.92;
    }`;

  const block2 = `
    // SNOW RIDGE: pure wind-sculpted powder snowfield with crisp snow footprints, frost sparkles & clear distinction from real ice sheets
    float drift = smoothstep(0.32, 0.76, mix(n1, n2, 0.28));
    float windWave = 0.5 + 0.5 * sin(p.x * 0.85 - p.y * 0.42 + n2 * 2.4);
    albedo = mix(albedo * 0.93, vec3(0.24, 0.36, 0.48), (drift * 0.22 + windWave * 0.08) * detailAmt);
    // Wind-carved sastrugi ridges and rocks poking through the powder
    float sastrugi = smoothstep(0.55, 0.95, sin(p.x * 2.3 - p.y * 1.1 + n1 * 6.0)) * smoothstep(0.45, 0.7, n2);
    albedo *= 1.0 + sastrugi * 0.08 * detailAmt;
    detailRelief += sastrugi * 0.14;
    vec3 rock = scatter(p, 2.2, 0.16 * detailAmt + 0.04, 0.14, 0.32);
    albedo = mix(albedo, vec3(0.07, 0.085, 0.11) * (0.8 + rock.z * 0.5), rock.x * 0.88);
    albedo = mix(albedo, vec3(0.3, 0.42, 0.55), rock.x * smoothstep(0.5, 0.8, rock.y) * 0.75);
    detailRelief += rock.y * 0.3;
    float snowCompress = wakeTrack * inside;
    float snowRim = exp(-sq((wakeTrack - 0.26) * 8.5)) * step(0.04, wakeTrack) * inside;
    albedo = mix(albedo, vec3(0.075, 0.18, 0.32), snowCompress * 0.54);
    albedo += vec3(0.095, 0.13, 0.16) * snowRim * 0.44;
    float frostSparkle = 0.0;
    vec2 spUv = p * 6.2;
    float spH = hash21(floor(spUv));
    if (spH > 0.942) {
      vec2 spF = fract(spUv) - 0.5;
      float spR = max(0.0, 1.0 - dot(spF, spF) * 14.0);
      frostSparkle = spR * spR * (0.45 + 0.55 * sin(uTime * 3.6 + p.x * 5.1 - p.y * 4.7));
    }
    emissive += (uFloorAccent * (wakeGlow * 0.12) + vec3(0.78, 0.92, 1.0) * frostSparkle * (0.14 + 0.12 * borderRich)) * inside;
    specBoost = mix(0.05, 0.26, clamp(snowCompress * 0.32 + frostSparkle * 0.45 + windWave * 0.12, 0.0, 1.0) * inside);

    if (outMask > 0.001) {
      float fjordD = outDist + (n1 - 0.5) * 0.95 + (n2 - 0.5) * 0.34;
      float fjord = smoothstep(1.35, 2.15, fjordD) * (1.0 - smoothstep(6.4, 7.6, outDist + (n1 - 0.5) * 1.8));
      float fjordEdge = (fjord > 0.01 && outDist < 9.5) ? crackNet(p * mix(0.28, 0.34, inside), vec2(n1, n2) * mix(0.48, 0.42, inside)) : 1.0;
      float fjordCrack = 1.0 - smoothstep(0.014, 0.065, fjordEdge);
      vec3 fjordCol = mix(vec3(0.042, 0.155, 0.29), vec3(0.10, 0.30, 0.48), n2 * 0.65 + fjordCrack * 0.45);
      vec3 snowBench = mix(vec3(0.18, 0.30, 0.44), vec3(0.30, 0.45, 0.60), smoothstep(0.28, 0.76, drift));
      float snowBank = exp(-sq((fjordD - 1.55) * 2.1)) + exp(-sq((outDist + (n1 - 0.5) * 1.6 - 7.3) * 1.8));
      vec3 extCol = mix(snowBench, fjordCol, fjord);
      extCol = mix(extCol, vec3(0.34, 0.50, 0.64), clamp(snowBank, 0.0, 1.0) * 0.55);
      albedo = mix(albedo, extCol, outMask);
      // Fjord cracks glint softly; at 0.26 they read as neon tubing beside the cool snow banks.
      extEmissive += mix(uFloorTrim, uFloorAccent, n1) * (fjordCrack * 0.16 + 0.06) * fjord * outMask;
      specBoost = mix(specBoost, mix(0.14, 0.58, fjord), outMask);
      liquid = fjord;
      extScale = 0.90;
    }`;

  const block3 = `
    // MOSS BOG: velvety forest moss turf, damp dark-peat hollows, pulsing mycelium roots & mud prints (water strictly in real pools & outer lagoon)
    float peatHollow = smoothstep(0.56, 0.76, n1) * mix(1.0, 0.55, centerCalm);
    float mossTuft = smoothstep(0.34, 0.74, n2);
    float mycoEdge = (n2 > 0.41 && outDist < 9.5) ? crackNet(p * 0.30, vec2(n1, n2) * 0.72) : 1.0;
    float vein = (1.0 - smoothstep(0.012, 0.052, mycoEdge)) * smoothstep(0.42, 0.70, n2);
    float tide = 0.70 + 0.30 * sin(uTime * 1.4 + n1 * 3.8);
    float mudRim = exp(-sq((wakeTrack - 0.26) * 8.5)) * step(0.04, wakeTrack) * inside;
    albedo = mix(albedo * 0.88, albedo * 1.12, mossTuft * detailAmt);
    albedo = mix(albedo, vec3(0.022, 0.044, 0.030), clamp(peatHollow * 0.46 + wakeTrack * 0.38, 0.0, 0.72) * inside);
    albedo += vec3(0.028, 0.056, 0.036) * mudRim * 0.46;
    // Fallen leaves, clover and the odd pebble in the moss
    vec3 leaf = scatter(p + vec2(0.3, 1.7), 0.85, 0.22 * detailAmt + 0.06, 0.06, 0.12);
    vec3 leafCol = mix(vec3(0.20, 0.09, 0.02), vec3(0.32, 0.22, 0.05), leaf.z);
    albedo = mix(albedo, leafCol, leaf.x * 0.85);
    detailRelief += leaf.x * 0.05;
    float clover = smoothstep(0.62, 0.8, vnoise(p * 1.7 + 3.0)) * mossTuft;
    albedo = mix(albedo, albedo * vec3(0.95, 1.25, 0.9), clover * 0.5 * detailAmt);
    vec3 stone = scatter(p, 1.9, 0.08, 0.06, 0.14);
    albedo = mix(albedo, vec3(0.09, 0.1, 0.085), stone.x * 0.85);
    detailRelief += stone.y * 0.25;
    float wakeVein = vein * (1.0 + wakeGlow * 1.8) + max(0.0, ripWave) * 0.35;
    emissive += uFloorAccent * (wakeVein * tide * 0.20 + wakeGlow * 0.14) * inside;
    specBoost = mix(0.04, 0.22, clamp(peatHollow * 0.45 + wakeRip * 0.35 + wakeTrack * 0.25, 0.0, 1.0) * inside);
    // Dappled swaying canopy leaf shadows filtering forest light across the bog floor

    if (outMask > 0.001) {
      float lagoonD = outDist + (n1 - 0.5) * 1.15 + (n2 - 0.5) * 0.44;
      float islet = smoothstep(0.58, 0.74, n1 + smoothstep(6.8, 11.5, outDist) * 0.26);
      float lagoon = smoothstep(1.05, 1.85, lagoonD) * (1.0 - islet);
      float ripple = 0.5 + 0.5 * sin(p.x * 1.15 - p.y * 1.2 + uTime * 1.2 + n2 * 4.2);
      vec3 water = mix(vec3(0.010, 0.044, 0.042), vec3(0.020, 0.085, 0.074), ripple * 0.5 + n2 * 0.5);
      vec3 mossBank = mix(vec3(0.030, 0.080, 0.052), vec3(0.062, 0.138, 0.084), mossTuft);
      albedo = mix(albedo, mix(mossBank, water, lagoon), outMask);
      liquid = lagoon;
      float bioSwirl = smoothstep(0.74, 0.96, ripple) * lagoon * n2;
      // Lagoon swirls and bank veins shimmer instead of glowing like signage (were 0.15 and 0.20).
      extEmissive += (uFloorAccent * bioSwirl * 0.09 + uFloorTrim * vein * (1.0 - lagoon) * 0.14 * tide) * outMask;
      specBoost = mix(specBoost, mix(0.10, 0.52, lagoon), outMask);
      extScale = 0.90;
    }`;

  const block4 = `
    // STAR HALL: midnight-obsidian star-chart sanctuary with engraved brass celestial rings & astral wake ripples
    float beat = 0.78 + 0.22 * sq(0.5 + 0.5 * sin(uTime * 2.2));
    vec3 sl = chartStones(p, 1.75, 2.3);
    float bevel = smoothstep(0.025, 0.12, sl.x);
    float slab = sl.y;
    albedo *= 0.86 + slab * 0.2 * detailAmt;
    albedo *= mix(0.62, 1.0, bevel);
    detailRelief += bevel * 0.26;
    float joint = (1.0 - smoothstep(0.0, 0.03, sl.x)) * inside;
    albedo = mix(albedo, vec3(0.30, 0.20, 0.10), joint * 0.35);
    float rChart = length(p);
    float angP = atan(p.y, p.x);
    float brassChart = (exp(-sq((rChart - 5.25) * 8.0)) + exp(-sq((rChart - 10.5) * 7.0))) * inside;
    albedo = mix(albedo, vec3(0.32, 0.22, 0.12), brassChart * 0.16);
    float riftMask = smoothstep(0.38, 0.72, n1);
    float riftEdge = (inside > 0.01) ? crackNet(p * 0.25, vec2(n1, n2) * 0.38) : 1.0;
    float rift = (1.0 - smoothstep(0.011, 0.052, riftEdge)) * (0.16 + 0.84 * riftMask);
    float starDust = smoothstep(0.93, 0.99, vnoise(p * 1.85 + vec2(1.7, -2.3))) * (0.5 + 0.5 * sin(uTime * 2.5 + n2 * 8.0));
    float prismW = 0.5 + 0.5 * sin(rChart * 1.6 - uTime * 1.8 + angP * 3.0);
    float prismGlint = sq(prismW) * sq(prismW) * sq(prismW) * brassChart;
    emissive += mix(uFloorTrim, uFloorAccent, n2) * (rift * 0.23 * beat + max(0.0, ripWave) * 0.20) * inside;
    emissive += (uFloorTrim * starDust * 0.14 + vec3(0.65, 0.48, 0.26) * (brassChart * 0.045 * beat + prismGlint * 0.16) + uFloorAccent * wakeGlow * 0.18) * inside;
    specBoost = (0.19 + wakeRip * 0.22 + prismGlint * 0.18) * inside;
    // Slowly rotating overhead celestial astrolabe ring shadow across the sanctuary floor
    float astroRing = exp(-sq((rChart - 7.8) * 0.42)) * (0.5 + 0.5 * cos((angP + uTime * 0.08) * 2.0));
    skyShadow = mix(0.86, 1.06, 1.0 - astroRing * 0.65);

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
    // EMBER HILL: solid basalt flagstones with narrow recessed ember seams inside (clearly distinct from real molten hazards) & glowing lava moat outside
    float slab = hash21(floor(p * 0.25 + 0.5));
    // Slightly paler flagstones inside the wall so the arena is not murky and cast shadows read against the stone.
    vec3 sl = hexCols(p, 1.9);
    float bevel = smoothstep(0.03, 0.15, sl.x);
    slab = sl.y;
    albedo *= (0.86 + slab * 0.22 * detailAmt) * mix(1.0, 1.6, inside);
    albedo *= mix(0.45, 1.0, bevel);
    detailRelief += bevel * 0.3;
    // Pale ash drifted into the corners and loose cinders
    float ash = smoothstep(0.58, 0.82, fbm(p * 0.33 + 2.1)) * (1.0 - bevel * 0.5);
    albedo = mix(albedo, vec3(0.24, 0.19, 0.16), ash * 0.22 * inside);
    vec3 cinder = scatter(p, 1.0, 0.18 * detailAmt + 0.05, 0.04, 0.1);
    albedo = mix(albedo, vec3(0.035, 0.025, 0.022), cinder.x * 0.9);
    detailRelief += cinder.y * 0.2;
    float pocket = smoothstep(0.40, 0.78, n1);
    float basaltEdge = (outDist < 9.5) ? crackNet(p * 0.26, vec2(n1, n2) * 0.42) : 1.0;
    float crackLine = 1.0 - smoothstep(0.008, mix(0.058, 0.036, inside), basaltEdge);
    // Inside the wall the ember seams run in the joints between the basalt columns
    crackLine = mix(crackLine, 1.0 - smoothstep(0.0, 0.05, sl.x), inside);
    float magma = crackLine * mix(0.14 + 0.86 * pocket, 0.04 + 0.96 * smoothstep(0.5, 0.82, n1), inside);
    float heatWave = 0.78 + 0.22 * sin(uTime * 2.6 + p.x * 0.42 - p.y * 0.34 + sin(p.y * 0.65 - uTime * 1.8) * 0.9);
    vec3 lavaCol = mix(vec3(0.68, 0.09, 0.012), vec3(1.12, 0.38, 0.045), smoothstep(0.28, 0.90, magma * heatWave));
    float rimShimmer = borderRich * (0.5 + 0.5 * sin(p.x * 1.4 - p.y * 1.1 + uTime * 3.2)) * 0.045;
    albedo *= 1.0 - wakeTrack * 0.18 * inside;
    emissive += (lavaCol * magma * 0.17 + vec3(1.00, 0.32, 0.04) * (wakeTrack * 0.07 + wakeGlow * 0.14 + rimShimmer)) * inside;
    specBoost = (0.11 + wakeTrack * 0.10) * inside;

    if (outMask > 0.001) {
      float moatD = outDist + (n1 - 0.5) * 0.88 + (n2 - 0.5) * 0.34;
      float moat = smoothstep(1.25, 2.0, moatD) * (1.0 - smoothstep(5.8, 6.9, outDist + (n1 - 0.5) * 1.4));
      float trib = (1.0 - smoothstep(0.8, 2.2, abs(p.x + sin(p.y * 0.22) * 2.4))) + (1.0 - smoothstep(0.8, 2.2, abs(p.y + cos(p.x * 0.22) * 2.4)));
      float lavaRiver = clamp(moat + clamp(trib, 0.0, 1.0) * smoothstep(5.5, 8.0, outDist) * 0.72, 0.0, 1.0);
      float flow = 0.5 + 0.5 * sin(p.x * 0.6 + p.y * 0.5 - uTime * 1.3 + n2 * 4.2);
      float crust = smoothstep(0.56, 0.82, n2 + (1.0 - lavaRiver) * 0.35);
      vec3 basaltBank = mix(vec3(0.048, 0.032, 0.034), vec3(0.088, 0.056, 0.054), n1);
      albedo = mix(albedo, mix(basaltBank, vec3(0.04, 0.02, 0.018), lavaRiver), outMask);
      vec3 moltenStream = mix(vec3(0.76, 0.11, 0.015), vec3(1.24, 0.44, 0.055), flow);
      float lavaHeat = lavaRiver * (1.0 - crust * 0.68);
      liquid = lavaRiver * (1.0 - crust * 0.6);
      // The moat glows, but no longer outshines the arena it frames (was 0.72).
      extEmissive += (moltenStream * lavaHeat * 0.55 + lavaCol * crackLine * (1.0 - lavaRiver) * 0.36) * outMask;
      specBoost = mix(specBoost, 0.16, outMask);
      extScale = 0.86;
    }`;

  const block1 = `
    // SUN DUNES: pure sunlit golden desert with wind-carved sand ridges, warm sandstone paving, quartz sparkles & crisp sand prints
    float sandDrift = smoothstep(0.30, 0.78, n1);
    float windRipple = sin(p.y * 2.1 + p.x * 0.45 + n2 * 2.6) * 0.5 + 0.5;
    float sandstone = smoothstep(0.45, 0.72, borderRich + (1.0 - n1) * 0.35) * inside;
    vec3 duneTone = mix(albedo * 0.88, albedo * 1.12, sandDrift * 0.65 + windRipple * 0.35 * detailAmt);
    vec3 slabTone = mix(vec3(0.36, 0.25, 0.14), vec3(0.46, 0.33, 0.19), hash21(floor(p * 0.25 + 0.5)));
    albedo = mix(duneTone, slabTone, sandstone * 0.34);
    // Wind ripples carry real relief; pebbles and bleached shell bits lie on the sand
    detailRelief += windRipple * 0.1 * detailAmt;
    // Sun-bleached pebbles, paler than the sand (dark ones read as holes from the camera height)
    vec3 pebble = scatter(p, 1.5, 0.16 * detailAmt + 0.05, 0.06, 0.14);
    vec3 pebbleCol = mix(vec3(0.46, 0.36, 0.24), vec3(0.62, 0.55, 0.44), pebble.z);
    albedo = mix(albedo, pebbleCol, pebble.x * 0.8);
    detailRelief += pebble.y * 0.12;
    albedo = mix(albedo, albedo * 0.78, gridLine * sandstone * 0.34 * inside);
    float sandPrint = wakeTrack * inside;
    float sandRim = exp(-sq((wakeTrack - 0.26) * 8.5)) * step(0.04, wakeTrack) * inside;
    albedo *= 1.0 - sandPrint * 0.34;
    albedo += vec3(0.14, 0.10, 0.048) * sandRim * 0.44;
    float sunMica = 0.0;
    vec2 mcUv = p * 6.4;
    float mcH = hash21(floor(mcUv));
    if (mcH > 0.946) {
      vec2 mcF = fract(mcUv) - 0.5;
      float mcR = max(0.0, 1.0 - dot(mcF, mcF) * 15.0);
      sunMica = mcR * mcR * (0.45 + 0.55 * sin(uTime * 2.8 + p.x * 4.3 + p.y * 3.7));
    }
    emissive += uFloorTrim * (sunMica * (0.11 + 0.08 * borderRich) + wakeGlow * 0.10) * inside;
    specBoost = mix(0.05, 0.18, sunMica + sandstone * 0.35) * inside;

    if (outMask > 0.001) {
      float duneWave = sin(p.y * 0.48 + p.x * 0.20 + fbm(p * 0.10) * 3.2) * 0.5 + 0.5;
      float duneCrest = pow(duneWave, 1.75);
      float duneRidge = exp(-sq((duneWave - 0.88) * 9.0));
      vec3 sandShadow = vec3(0.19, 0.115, 0.058);
      vec3 sandGold = vec3(0.40, 0.27, 0.14);
      vec3 extCol = mix(sandShadow, sandGold, duneCrest);
      extCol += vec3(0.08, 0.06, 0.025) * duneRidge;
      albedo = mix(albedo, extCol, outMask);
      specBoost = mix(specBoost, 0.07, outMask);
      extScale = 0.94;
    }`;

  const styleBody =
    fixedStyle != null
      ? `{ ${s5 ? block5 : s2 ? block2 : s3 ? block3 : s4 ? block4 : s6 ? block6 : block1} }`
      : `if (style == 5) { ${block5} } else if (style == 2) { ${block2} } else if (style == 3) { ${block3} } else if (style == 4) { ${block4} } else if (style == 6) { ${block6} } else { ${block1} }`;

  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
${SHADOW_FN}
${CLOUD_FN}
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
uniform float uDrizzle;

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
// Storm Court ashlar: rows of uneven height, slabs of uneven length, so the court reads as laid slate, not brick.
vec3 ashlar(vec2 p, vec2 size) {
  vec2 q = p / size;
  q += (vec2(vnoise(p * 0.9), vnoise(p * 0.9 + 5.3)) - 0.5) * 0.03;
  float row = floor(q.y);
  float len = mix(0.65, 1.55, hash21(vec2(row, 9.1)));
  float x = q.x / len + hash21(vec2(row, 2.7)) * 7.0;
  vec2 id = vec2(floor(x), row);
  vec2 f = vec2(fract(x), fract(q.y));
  vec2 e = min(f, 1.0 - f) * vec2(size.x * len, size.y);
  return vec3(min(e.x, e.y), hash21(id + 3.1), hash21(id + 7.7));
}
// Ember Hill basalt: the hexagonal columns lava leaves behind when it cools.
// x: distance to the nearest joint in metres, y/z: two random values of the column.
vec3 hexCols(vec2 p, float size) {
  vec2 q = p / size;
  const vec2 s = vec2(1.0, 1.7320508);
  vec4 c = floor(vec4(q, q - vec2(0.5, 1.0)) / s.xyxy) + 0.5;
  vec4 h = vec4(q - c.xy * s, q - (c.zw + 0.5) * s);
  vec4 hc = dot(h.xy, h.xy) < dot(h.zw, h.zw) ? vec4(h.xy, c.xy) : vec4(h.zw, c.zw + 0.5);
  vec2 a = abs(hc.xy);
  float d = 0.5 - max(dot(a, s * 0.5), a.x);
  return vec3(d * size, hash21(hc.zw + 3.1), hash21(hc.zw + 7.7));
}
// Star Hall star-chart: ring courses around the centre, each cut into wedge stones about 'arc' long.
vec3 chartStones(vec2 p, float ringW, float arc) {
  float r = length(p);
  float ring = floor(r / ringW);
  float n = max(6.0, floor(6.2832 * (ring + 0.5) * ringW / arc));
  float a = atan(p.y, p.x) / 6.2832 + 0.5 + hash21(vec2(ring, 4.4));
  float seg = floor(a * n);
  float er = min(fract(r / ringW), 1.0 - fract(r / ringW)) * ringW;
  float ea = min(fract(a * n), 1.0 - fract(a * n)) * 6.2832 * max(r, 0.3) / n;
  float e = ring < 1.0 ? (1.0 - fract(r / ringW)) * ringW : min(er, ea);
  vec2 id = vec2(seg, ring);
  return vec3(e, hash21(id + 3.1), hash21(id + 7.7));
}
// Small scattered things (pebbles, chips, leaves): one at most per cell, about 'density' of the cells.
// x: coverage 0..1, y: dome height for the relief, z: a random value of the piece.
vec3 scatter(vec2 p, float cellSize, float density, float minR, float maxR) {
  vec2 q = p / cellSize;
  vec2 id = floor(q);
  float h = hash21(id + 11.7);
  if (h > density) return vec3(0.0);
  vec2 c = vec2(hash21(id + 1.3), hash21(id + 4.9)) * 0.6 + 0.2;
  float r = mix(minR, maxR, hash21(id + 8.2)) / cellSize;
  float a = hash21(id + 2.2) * 6.2832;
  vec2 d = fract(q) - c;
  d = mat2(cos(a), -sin(a), sin(a), cos(a)) * d;
  d.y *= 1.55;
  float dist = length(d) / r;
  float aa = fwidth(dist) + 0.04;
  return vec3(1.0 - smoothstep(1.0 - aa, 1.0, dist), max(0.0, 1.0 - dist * dist), hash21(id + 9.4));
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
  vec3 c = max(textureGrad(uTerrainAtlas, cell, dFdx(uv) * scale, dFdy(uv) * scale).rgb, vec3(0.0));
  return c * (c * (c * 0.305306 + 0.682171) + 0.012523);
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
  // Map biome style to terrain atlas tile (0=stormCourt, 1=snowRidge, 2=mossBog, 3=starHall, 4=emberHill, 5=sunDunes)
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
  float skyShadow = 1.0;
  // Exterior water/lava/ice coverage: liquid surfaces stay flat instead of inheriting the ground texture's relief
  float liquid = 0.0;

  vec2 cell = abs(fract(p * 0.25 + 0.5) - 0.5);
  vec2 cellFw = fwidth(p * 0.25);
  float gridLine = max(
    1.0 - smoothstep(0.006, max(0.020, cellFw.x * 1.5), cell.x),
    1.0 - smoothstep(0.006, max(0.020, cellFw.y * 1.5), cell.y)
  );
  float n1 = fbm(p * 0.16);
  float n2 = fbm(p * 0.42 + vec2(3.2, -1.9));
  // Height added by laid stones, pebbles and other ground detail (feeds the relief normal below)
  float detailRelief = 0.0;

  ${styleBody}
  // Shared moving cloud / canopy / starlight shading, the same pattern that falls on props and characters
  skyShadow *= cloudLight(vWorldPos);

  // Calm interior emissives & specular glare (~50% softer in central combat space) while keeping perimeter & exterior rich
  emissive = emissive * emissiveCalm + extEmissive;
  specBoost *= mix(1.0, 0.52, centerCalm);

  // Handcrafted perimeter border framing & subtle wall-base contact shadow right outside the parapet
  albedo *= mix(1.0, 0.84, borderRich * 0.48);
  float wallApron = exp(-sq((outDist - 0.75) * 1.4)) * outMask;
  albedo *= 1.0 - wallApron * 0.26;
  float border = (1.0 - smoothstep(0.0, 0.34, abs(edgeMin))) * step(-0.2, edgeMin);
  // Thin inner wall trim: a hint of the biome trim colour, not a neon tube (was 0.34).
  emissive += uFloorTrim * border * 0.22;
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

  // World-space derivative relief normal from Poly Haven terrain luminance, organic micro-relief, and wake ripples
  float orgRelief = (style == 5 || style == 4) ? (n2 * 0.06) : (n2 * 0.16);
  float reliefH =
    dot(brush, vec3(0.299, 0.587, 0.114)) * 0.92 +
    orgRelief +
    detailRelief * inside -
    wakeTrack * 0.11 * inside +
    ripWave * 0.045 * inside;
  vec3 dPosX = dFdx(vWorldPos);
  vec3 dPosY = dFdy(vWorldPos);
  float dHx = dFdx(reliefH);
  float dHy = dFdy(reliefH);
  float det = dPosX.x * dPosY.z - dPosX.z * dPosY.x;
  vec2 gradH = abs(det) > 1e-6
    ? vec2(dHx * dPosY.z - dHy * dPosX.z, dPosX.x * dHy - dPosY.x * dHx) / det
    : vec2(0.0);
  float reliefAmp = mix(0.68, 0.36, centerCalm) * (1.0 - outMask * 0.45) * (1.0 - liquid * outMask * 0.88);
  vec2 slope = clamp(gradH * reliefAmp, vec2(-0.36), vec2(0.36));
  vec3 N = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 V = normalize(uCamPos - vWorldPos);
  // Keep PCF shadow lookup on the geometric floor plane normal to avoid bias speckles
  float shadow = sampleShadow(vWorldPos, vec3(0.0, 1.0, 0.0));
  float darkScale = 1.0 - uFloorDark * 0.40;
  float reliefShade = mix(0.86, 1.14, clamp(dot(N, uSunDir) * 1.06, 0.0, 1.0));
  vec3 key = mix(uShadowTint * 0.50, uSunColor * uSunIntensity * 0.62 * reliefShade * skyShadow, mix(0.22, 1.0, shadow)) * darkScale;
  vec3 hemi = uHemiSky * uHemiIntensity * 0.32 * darkScale;
  vec3 H = normalize(uSunDir + V);
  // Liquids get a tight sun glint; a broad sun-coloured sheen made the water read as pale mud
  float spec = pow(max(dot(N, H), 0.0), mix(34.0, 160.0, liquid * outMask)) * specBoost * 0.52 * shadow * skyShadow * darkScale;

  vec3 lit = albedo * (key + hemi) + uSunColor * spec;
  // The lantern warms lit ground fully but only partly fills sun shadows, so shadows stay readable at the player's feet.
  lit += evalPointLights(vWorldPos, N, albedo * 1.15, mix(0.38, 1.0, shadow));
  lit += emissive * (0.55 + 0.45 * darkScale);
  lit = applyFog(lit, vWorldPos);
  fragColor = vec4(lit, 1.0);
}`;
  return { vs, fs };
}

// 4. Unlit / Emissive / Additive / VFX Sprite Shader (glow parts, beams, rings, sparks, shadows)
