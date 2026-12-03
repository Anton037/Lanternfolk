import { HEADER, COMMON_UNIFORMS, NORMAL_FN, FOG_FN } from "../../engine/shader-parts.js";

export function auroraProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vUv;
out vec3 vWorldPos;
void main() {
  vec3 p = aPos;
  float sway = sin(aUv.x * 9.0 + uTime * 0.45) * 0.55 + cos(aUv.x * 15.0 - uTime * 0.32) * 0.3;
  p.y += sin(aUv.x * 6.0 + uTime * 0.35) * 0.45 * aUv.y;
  p.z += sway * aUv.y * 0.35;
  vec4 wp = uModel * vec4(p, 1.0);
  vUv = aUv;
  vWorldPos = wp.xyz;
  gl_Position = uViewProj * wp;
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
in vec2 vUv;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float h = vUv.y;
  float wave = 0.5 + 0.5 * sin(vUv.x * 26.0 + uTime * 0.6 + sin(vUv.x * 8.0 - uTime * 0.4) * 2.2);
  float ribs = pow(wave, 2.2);
  float env = smoothstep(0.0, 0.16, h) * (1.0 - smoothstep(0.45, 1.0, h));
  float ends = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.88, 1.0, vUv.x));
  vec3 emerald = vec3(0.24, 1.05, 0.82);
  vec3 cyan = vec3(0.32, 0.84, 1.25);
  vec3 violet = vec3(0.74, 0.44, 1.12);
  vec3 col = mix(emerald, cyan, smoothstep(0.15, 0.55, h));
  col = mix(col, violet, smoothstep(0.5, 0.92, h));
  float alpha = env * ends * (0.22 + ribs * 0.52);
  if (alpha < 0.01) discard;
  fragColor = vec4(col * 1.15, alpha);
}`;
  return { vs, fs };
}

// Sun-synced diagonal volumetric light shafts ("god rays") with illuminated floating dust motes (1 draw call per biome)
export function lightShaftProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
${COMMON_UNIFORMS}
out vec2 vUv;
out float vSeed;
out float vWorldY;
void main() {
  // Lower the vertical sun component slightly so rays slant diagonally across the diorama like dusty window sunbeams.
  vec3 sun = normalize(vec3(uSunDir.x, clamp(uSunDir.y * 0.62, 0.34, 0.56), uSunDir.z));
  vec3 base = vec3(aPos.x, -0.35, aPos.z);
  vec3 center = base + sun * (aPos.y * aUv.y);
  vec3 toCam = normalize(uCamPos - center);
  vec3 side = cross(sun, toCam);
  float sLen = length(side);
  side = (sLen > 0.001) ? (side / sLen) : vec3(1.0, 0.0, 0.0);
  float halfW = aNorm.x * mix(1.0, aNorm.z, aUv.y);
  vec3 wp = center + side * ((aUv.x - 0.5) * 2.0 * halfW);
  vUv = aUv;
  vSeed = aNorm.y;
  vWorldY = wp.y;
  gl_Position = uViewProj * vec4(wp, 1.0);
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
uniform vec3 uColor;
uniform float uOpacity;
in vec2 vUv;
in float vSeed;
in float vWorldY;
out vec4 fragColor;
void main() {
  float xp = max(sin(clamp(vUv.x, 0.0, 1.0) * 3.14159265), 0.0);
  float across = xp * xp * (0.65 + 0.35 * xp);
  // Smooth world-height fade eliminates any hard depth-buffer clip line where the angled beam meets the floor.
  float groundFade = smoothstep(0.08, 2.6, vWorldY);
  float along = groundFade * smoothstep(0.0, 0.18, vUv.y) * (1.0 - smoothstep(0.56, 1.0, vUv.y));
  float env = across * along;
  if (env < 0.015) discard;
  float ribs = 0.72 + 0.28 * sin(vUv.x * 16.0 + vSeed * 19.0 + sin(vUv.y * 5.0 - uTime * 0.24) * 1.35);
  float breath = 0.82 + 0.18 * sin(uTime * 0.42 + vSeed * 12.6);
  // Delicate sunlit dust motes drifting softly inside the sunbeam (gated so 84% of cells skip falloff + twinkle)
  vec2 mUv = vec2(vUv.x * 11.0 + vSeed * 13.0 + sin(uTime * 0.26 + vUv.y * 4.2) * 0.18, vUv.y * 16.0 + uTime * 0.20);
  vec2 mCell = floor(mUv);
  float mh = fract(sin(dot(mCell, vec2(127.1, 311.7))) * 43758.5453);
  float mote = 0.0;
  if (mh > 0.84) {
    vec2 mFrac = fract(mUv) - 0.5;
    float mr = max(0.0, 1.0 - dot(mFrac, mFrac) * 18.0);
    mote = mr * mr * (0.45 + 0.55 * sin(uTime * 2.4 + mh * 40.0));
  }
  float sunBoost = clamp(uSunIntensity * 0.62, 0.72, 1.38);
  float alpha = env * (ribs * breath * 0.82 + mote * 0.52) * uOpacity * sunBoost;
  if (alpha < 0.004) discard;
  vec3 col = uColor * (1.0 + mote * 0.65);
  fragColor = vec4(col, alpha);
}`;
  return { vs, fs };
}

// 6. Stylized Aegis Shield Bubble Shader
export function aegisProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
${COMMON_UNIFORMS}
${NORMAL_FN}
uniform mat4 uModel;
out vec3 vWorldPos;
out vec3 vWorldNorm;
out vec2 vUv;
void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNorm = transformNormal(mat3(uModel), aNorm);
  vUv = aUv;
  gl_Position = uViewProj * wp;
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
uniform vec3 uColor;
uniform float uHit;
uniform float uFade;
in vec3 vWorldPos;
in vec3 vWorldNorm;
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec3 N = normalize(vWorldNorm);
  vec3 V = normalize(uCamPos - vWorldPos);
  float rim = pow(1.0 - abs(dot(N, V)), 2.2);
  float bands = 0.5 + 0.5 * sin(vWorldPos.y * 14.0 - uTime * 5.0);
  float hex = smoothstep(0.76, 0.95, abs(sin(vUv.x * 37.7 + uTime)) * abs(cos(vUv.y * 25.1)));
  vec3 col = mix(uColor, vec3(0.96, 1.04, 1.12), rim * 0.45 + uHit * 0.55);
  float alpha = (0.055 + rim * 0.48 + hex * 0.16 + bands * 0.045 + uHit * 0.42) * uFade;
  if (alpha < 0.01) discard;
  fragColor = vec4(col * 0.96, clamp(alpha, 0.0, 0.85));
}`;
  return { vs, fs };
}

// 7. Stylized Cel Flame Ribbon Shader (instanced)
export function flameProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vUv;
out vec3 vState;
out vec3 vWorldPos;
void main() {
  vUv = aUv;
  vState = aInstCol;
  vec3 p = aPos;
  float t = uTime * 13.0 + vState.g * 70.0;
  p.y += sin(aUv.x * 10.0 - t) * 0.1 * (1.0 - aUv.x);
  p.z += cos(aUv.x * 12.0 - t * 1.2) * 0.08;
  vec4 wp = uModel * aInstMat * vec4(p, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = uViewProj * wp;
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
in vec2 vUv;
in vec3 vState;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float u = vUv.x;
  float sway = sin(u * 13.0 - uTime * 11.0 + vState.g * 14.0) * 0.11 * (1.0 - u);
  float edge = abs(vUv.y - 0.5 + sway);
  float w = 0.08 + 0.34 * sin(u * 3.14159);
  float tongues = 0.62 + 0.38 * cos(u * 30.0 - uTime * 16.0 + vState.g * 26.0);
  float body = (1.0 - smoothstep(w - 0.04, w + 0.03, edge)) * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.86, 1.0, u));
  float alpha = body * tongues * (1.0 - max(0.0, vState.r) * 0.65) * vState.b;
  if (alpha < 0.02) discard;
  float core = (1.0 - smoothstep(0.01, w * 0.85, edge)) * tongues;
  // Crisp cel-stepped gouache flame palette: warm crimson edge -> vivid tangerine -> amber heart (never blinds bullets)
  vec3 col = mix(vec3(0.76, 0.11, 0.04), vec3(1.10, 0.44, 0.08), smoothstep(0.14, 0.42, core));
  col = mix(col, vec3(1.32, 1.02, 0.48), smoothstep(0.58, 0.80, core));
  fragColor = vec4(col, alpha * 0.72);
}`;
  return { vs, fs };
}

// 8. Ability Shaders: Nova Wave, Singularity Field, Singularity Event-Horizon Core
export function abilityWaveProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vUv;
out vec3 vState;
void main() {
  vUv = aUv;
  vState = aInstCol;
  gl_Position = uViewProj * uModel * aInstMat * vec4(aPos, 1.0);
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
in vec2 vUv;
in vec3 vState;
out vec4 fragColor;
void main() {
  float age = vState.r, h = vUv.y, orbit = vUv.x * 6.2831853;
  float lead = exp(-sq((h - 0.14) * 14.0));
  float echo = exp(-sq((h - 0.40) * 18.0)) * 0.56;
  float flameLick = 0.5 + 0.5 * sin(orbit * 7.0 + uTime * 7.0) * cos(orbit * 4.0 - uTime * 4.5 + h * 5.0);
  float arcs = vState.g < 0.5
    ? smoothstep(0.18, 0.78, flameLick) * exp(-sq((h - 0.54) * 7.5)) * 0.52
    : smoothstep(-0.15, 0.2, cos(orbit * 8.0 - uTime * 4.0)) * exp(-sq((h - 0.62) * 10.0)) * 0.36;
  float alpha = (lead + echo + arcs) * pow(1.0 - age, 1.15) * smoothstep(0.0, 0.05, age) * vState.b;
  if (alpha < 0.01) discard;
  vec3 hue = vState.g < 0.5 ? vec3(1.16, 0.34, 0.09) : vState.g < 1.5 ? vec3(0.72, 0.32, 1.12) : vec3(1.12, 0.68, 0.18);
  vec3 crest = vState.g < 0.5 ? vec3(1.30, 0.88, 0.36) : vec3(1.18, 1.14, 0.96);
  vec3 col = mix(hue, crest, lead * 0.58 + (vState.g < 0.5 ? echo * 0.24 : 0.0));
  fragColor = vec4(col, alpha);
}`;
  return { vs, fs };
}

export function abilityFieldProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vUv;
out vec3 vState;
void main() {
  vUv = aUv;
  vState = aInstCol;
  gl_Position = uViewProj * uModel * aInstMat * vec4(aPos, 1.0);
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
in vec2 vUv;
in vec3 vState;
out vec4 fragColor;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float r = length(p), a = atan(p.y, p.x + 1e-5);
  if (r > 1.0 || r < 0.05) discard;
  float target = step(2.5, vState.g);
  float spiral = a + log(r + 0.08) * 2.1 + uTime * 1.4;
  float arcs = pow(abs(cos(spiral * 3.0)), 10.0) * (1.0 - r);
  float slits = pow(0.5 + 0.5 * cos(a * 12.0 - uTime * 2.2), 5.0);
  float frame = step(1.5, vState.g) * (1.0 - target);
  float rim = exp(-sq((r - mix(0.22, 0.48, frame)) * 28.0));
  float halo = exp(-sq((r - 0.72) * 22.0)) * slits;
  float alpha = (arcs * 0.56 + halo * 0.56 + rim * 0.84) * (1.0 - vState.r * 0.42);
  vec3 col = mix(vec3(0.36, 0.16, 0.72), vec3(1.06, 0.64, 0.34), clamp(rim + halo + arcs * 0.5, 0.0, 1.0));
  if (target > 0.5) {
    float border = exp(-sq((r - 0.93) * 65.0));
    alpha = border * (0.30 + slits * 0.42);
    col = vec3(0.32, 0.94, 0.78);
  }
  if (alpha * vState.b < 0.01) discard;
  fragColor = vec4(col, clamp(alpha * vState.b, 0.0, 1.0));
}`;
  return { vs, fs };
}

export function abilityCoreProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=4) in mat4 aInstMat;
${COMMON_UNIFORMS}
${NORMAL_FN}
uniform mat4 uModel;
out vec3 vWorldPos;
out vec3 vWorldNorm;
void main() {
  mat4 M = uModel * aInstMat;
  vec4 wp = M * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNorm = transformNormal(mat3(M), aNorm);
  gl_Position = uViewProj * wp;
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
in vec3 vWorldPos;
in vec3 vWorldNorm;
out vec4 fragColor;
void main() {
  vec3 N = normalize(vWorldNorm);
  vec3 V = normalize(uCamPos - vWorldPos);
  float rim = pow(1.0 - abs(dot(N, V)), 3.2);
  vec3 col = vec3(0.02, 0.008, 0.05) + vec3(1.02, 0.54, 1.24) * rim;
  fragColor = vec4(col, 0.98);
}`;
  return { vs, fs };
}

// 9. Hazard Surface Shader (molten, ice, acid, portal, dust, pyro)
export function hazardSurfaceProgram(kind) {
  const fire = kind === "pyro";
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vP;
${fire ? "out vec3 vLocal;" : ""}
out vec3 vI;
out vec3 vWorldPos;
void main() {
  vP = ${fire ? "vec2(0.0, aPos.y)" : "aPos.xz"};
  ${fire ? "vLocal = aPos;" : ""}
  vI = aInstCol;
  vec4 wp = uModel * aInstMat * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = uViewProj * wp;
}`;

  const bodies = {
    molten: `
      // Organic bubbling volcanic magma caldera pool with dark cooled crust islands & smooth molten convection core
      vec2 mp = vP * 2.6;
      float w1 = sin(mp.x * 1.9 + mp.y * 1.4 + seed - uTime * 0.85);
      float w2 = cos(mp.x * 1.6 - mp.y * 2.2 - seed * 0.7 + uTime * 0.65);
      float w3 = sin((mp.x - mp.y) * 2.4 + w1 * 1.2 + uTime * 0.55);
      float conv = clamp(0.5 + 0.34 * w1 + 0.28 * w2 + 0.20 * w3, 0.0, 1.0);
      float crust = smoothstep(0.36, 0.78, conv) * smoothstep(0.18, 0.82, r);
      float heart = exp(-r * r * 3.8) * (0.86 + 0.14 * sin(uTime * 3.0 + seed));
      float cracks = (1.0 - crust) * (1.0 - r * 0.45);
      vec3 dark = vec3(0.065, 0.028, 0.022);
      vec3 lavaRed = vec3(0.82, 0.12, 0.015);
      vec3 lavaGold = vec3(1.22, 0.46, 0.045);
      vec3 hotCore = vec3(1.38, 0.74, 0.14);
      float heat = clamp(heart * 0.78 + cracks * 0.58, 0.0, 1.0);
      vec3 magma = mix(lavaRed, lavaGold, smoothstep(0.12, 0.74, heat));
      magma = mix(magma, hotCore, smoothstep(0.82, 1.0, heat));
      col = mix(dark, magma, clamp((cracks * 0.74 + heart * 0.84 + rim * 0.36) * strength, 0.0, 1.0));
    `,
    ice: `
      // Translucent glacier ice sheet with organic snow-feathered shore & delicate off-center crystalline fractures
      float cs = cos(seed), sn = sin(seed);
      vec2 ip = vec2(vP.x * cs - vP.y * sn, vP.x * sn + vP.y * cs);
      float rWarp = r + 0.055 * sin(a * 3.0 + seed) + 0.032 * cos(a * 5.0 - seed * 1.3);
      if (rWarp > 1.0) discard;
      float w1 = sin(ip.x * 4.2 + ip.y * 2.9 + seed);
      float w2 = cos(ip.x * 3.1 - ip.y * 4.6 + seed * 1.7);
      float crackA = 1.0 - smoothstep(0.012, 0.042, abs(ip.x * 0.8 + ip.y * 0.55 - 0.14 + w1 * 0.09));
      float crackB = 1.0 - smoothstep(0.012, 0.046, abs(ip.y * 0.92 - ip.x * 0.42 + 0.22 + w2 * 0.08));
      float crackC = 1.0 - smoothstep(0.015, 0.050, abs(rWarp - 0.58 + w2 * 0.08));
      float sheen = smoothstep(0.28, 0.86, 0.5 + 0.5 * (ip.x * 0.75 - ip.y * 0.65 + w1 * 0.35));
      float snowBank = smoothstep(0.76, 0.97, rWarp);
      vec3 deepIce = vec3(0.055, 0.22, 0.40);
      vec3 midIce = vec3(0.15, 0.39, 0.59);
      vec3 paleFrost = vec3(0.30, 0.55, 0.73);
      float cracks = max(max(crackA * 0.44, crackB * 0.36), crackC * 0.22) * (1.0 - snowBank * 0.7);
      col = mix(deepIce, midIce, clamp(sheen * 0.58 + cracks * 0.65, 0.0, 1.0));
      col = mix(col, paleFrost, clamp(snowBank * 0.48 + cracks * 0.32, 0.0, 1.0));
      alpha = (1.0 - smoothstep(0.80, 0.99, rWarp)) * 0.84;
    `,
    acid: `
      // Moody translucent bioluminescent emerald bog pool with gentle swirling jade ripples
      float rot = a + 0.45 * sin(r * 6.5 - uTime * 1.0 + seed);
      float swirl = 0.5 + 0.5 * sin(rot * 4.0 + r * 4.2);
      float ringGlow = smoothstep(0.62, 0.92, swirl) * (1.0 - r * 0.38);
      vec3 pig = mix(vec3(0.10, 0.46, 0.28), vec3(0.08, 0.52, 0.56), clamp(vI.b, 0.0, 1.0));
      col = mix(vec3(0.018, 0.085, 0.070), pig, 0.26 + ringGlow * 0.52 + rim * 0.30);
      alpha *= 0.88;
    `,
    portal: `
      vec3 ribbon = mix(vec3(0.64, 0.30, 1.05), vec3(0.20, 0.82, 0.68), vI.b);
      float swirl = 1.0 - smoothstep(0.1, 0.25, abs(cos(a * 3.0 + log(r + 0.08) * 5.2 + uTime * 2.2)));
      float ring2 = exp(-sq((r - 0.65) * 24.0));
      col = vec3(0.018, 0.012, 0.045) + ribbon * (rim * 0.92 + ring2 * 0.64 + swirl * r * 0.48) * strength;
    `,
    dust: `
      float ribbons = pow(0.5 + 0.5 * sin(a * 5.0 + log(r + 0.09) * 6.0 - uTime * 3.0 + seed), 4.0);
      float edge = 1.0 - smoothstep(0.45, 0.98, r);
      col = mix(vec3(0.36, 0.22, 0.12), vec3(0.74, 0.54, 0.30), ribbons);
      alpha = edge * (ribbons * 0.72 + 0.18) * strength;
    `,
  };

  const fs = fire
    ? `${HEADER}
${COMMON_UNIFORMS}
in vec2 vP;
in vec3 vLocal;
in vec3 vI;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float h = vP.y;
  float ang = atan(vLocal.z, vLocal.x);
  float seed = vI.g * 6.2831853;
  float w1 = 0.5 + 0.5 * cos(ang * 5.0 - h * 7.5 + uTime * 8.5 + seed);
  float w2 = 0.5 + 0.5 * sin(ang * 3.0 + h * 11.0 - uTime * 6.2 - seed * 0.7);
  float wisps = pow(clamp(w1 * 0.62 + w2 * 0.38, 0.0, 1.0), 1.65);
  float tipMask = 1.0 - smoothstep(0.28 + wisps * 0.46, 0.98, h);
  float baseFade = smoothstep(0.0, 0.10, h);
  float pulse = 0.78 + 0.22 * sin(h * 10.0 - uTime * 7.5 + seed);
  vec3 c = mix(vec3(0.95, 0.22, 0.04), vec3(1.30, 0.84, 0.32), clamp((1.0 - h) * 0.42 + wisps * 0.68, 0.0, 1.0));
  fragColor = vec4(c * vI.r * (0.24 + wisps * 0.72) * tipMask * baseFade * pulse, 1.0);
}`
    : `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
in vec2 vP;
in vec3 vI;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float r = length(vP), a = atan(vP.y, vP.x + 1e-5);
  if (r > 1.0) discard;
  float seed = vI.g * 6.283;
  float strength = vI.r;
  float rim = exp(-sq((r - 0.9) * 26.0));
  float alpha = 1.0 - smoothstep(0.92, 1.0, r);
  vec3 col = vec3(0.0);
  ${bodies[kind] || bodies.molten}
  col = applyFog(col, vWorldPos);
  fragColor = vec4(col, clamp(alpha, 0.0, 1.0));
}`;
  return { vs, fs };
}

// 10. High-Contrast Stylized Danger Zone Telegraph & Persistent Floor Mark Shaders
export function zoneTelegraphProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vP;
out vec3 vI;
void main() {
  vP = aPos.xz;
  vI = aInstCol;
  gl_Position = uViewProj * uModel * aInstMat * vec4(aPos, 1.0);
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
uniform vec3 uWarn;
uniform bool uLane;
in vec2 vP;
in vec3 vI;
out vec4 fragColor;

vec3 elementColor(int i) {
  if (i == 1 || i == 2 || i == 7) return vec3(1.12, 0.28, 0.14);
  if (i == 3) return vec3(0.17, 0.52, 1.16);
  if (i == 4) return vec3(0.50, 0.98, 0.30);
  if (i == 5) return vec3(0.68, 0.28, 1.04);
  if (i == 8) return vec3(1.12, 0.54, 0.14);
  return vec3(1.14, 0.22, 0.20);
}
void main() {
  float edge = uLane ? abs(vP.y) * 2.0 : length(vP);
  float k = clamp(vI.r, 0.0, 1.0);
  float state = vI.g;
  bool live = state > 1.5;
  bool friendly = state < 0.5;
  int look = int(vI.b * 8.0 + 0.5);
  vec3 pigment = friendly ? vec3(0.32, 0.63, 0.56) : mix(elementColor(look), uWarn, 0.24);
  float phase = uLane ? cos(vP.x * 88.0) : cos(atan(vP.y, vP.x + 1e-5) * 16.0);
  float dash = smoothstep(-0.28, 0.22, phase);
  float ink = uLane ? smoothstep(0.48, 0.68, edge) : smoothstep(0.77, 0.85, edge);
  float rim = uLane
    ? smoothstep(0.52, 0.68, edge) * (1.0 - smoothstep(0.89, 0.985, edge))
    : smoothstep(0.83, 0.90, edge) * (1.0 - smoothstep(0.93, 0.985, edge));
  rim *= live ? 1.0 : friendly ? 0.36 : mix(0.13, 1.0, dash);
  float progress = uLane ? vP.x : edge;
  float charge = 1.0 - smoothstep(k - 0.035, k + 0.035, progress);
  float alpha = live ? 0.40 : friendly ? 0.09 + 0.13 * charge : 0.13 + 0.23 * charge;
  float front = exp(-sq((progress - k) * 34.0)) * (1.0 - ink);
  vec3 enamel = mix(pigment, vec3(1.0, 0.94, 0.78), live ? 0.72 : 0.52);
  vec3 col = mix(pigment * 0.68, enamel, front * (live ? 0.0 : 0.46));
  col = mix(col, vec3(0.027, 0.018, 0.021), ink * (friendly ? 0.55 : 1.0));
  col = mix(col, enamel, rim);
  alpha = max(alpha, ink * (friendly ? 0.53 : 0.88));
  fragColor = vec4(col, alpha * (1.0 - smoothstep(0.973, 1.0, edge)));
}`;
  return { vs, fs };
}

export function floorMarkProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vP;
out vec3 vI;
out vec3 vWorldPos;
void main() {
  vP = aPos.xz;
  vI = aInstCol;
  vec4 wp = uModel * aInstMat * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = uViewProj * wp;
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
in vec2 vP;
in vec3 vI;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float r = length(vP), a = atan(vP.y, vP.x + 1e-5), seed = vI.g * 6.283;
  float edge = 0.76 + 0.14 * cos(a * 5.0 + seed) + 0.06 * sin(a * 11.0 - seed);
  if (r > edge) discard;
  int look = int(vI.b * 8.0 + 0.5);
  float life = vI.r;
  float cracks = pow(0.5 + 0.5 * sin(a * 7.0 + seed + r * 6.0), 4.0) * (1.0 - r);
  vec3 base = vec3(0.03, 0.02, 0.02);
  vec3 glow = vec3(1.05, 0.24, 0.04);
  if (look == 3) { base = vec3(0.06, 0.18, 0.30); glow = vec3(0.32, 0.76, 1.02); }
  else if (look == 4) { base = vec3(0.02, 0.09, 0.05); glow = vec3(0.10, 0.82, 0.32); }
  else if (look == 5) { base = vec3(0.04, 0.015, 0.10); glow = vec3(0.52, 0.14, 1.04); }
  else if (look == 1) { base = vec3(0.04, 0.035, 0.04); glow = vec3(0.20, 0.17, 0.14); }
  vec3 col = mix(base, glow, cracks * smoothstep(0.25, 1.0, life) * 0.76);
  float alpha = (0.55 + cracks * 0.35) * (1.0 - smoothstep(edge - 0.16, edge, r)) * smoothstep(0.0, 0.25, life);
  col = applyFog(col, vWorldPos);
  fragColor = vec4(col, alpha);
}`;
  return { vs, fs };
}

// 11. Stylized Billowing Smoke Shader (instanced quads using VFX atlas smoke quadrant)
export function smokeProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=2) in vec2 aUv;
layout(location=4) in mat4 aInstMat;
layout(location=8) in vec3 aInstCol;
layout(location=9) in float aInstFlash;
${COMMON_UNIFORMS}
uniform mat4 uModel;
out vec2 vUv;
out vec3 vColor;
out float vAlpha;
out vec3 vWorldPos;
void main() {
  vUv = aUv;
  vColor = pow(max(aInstCol, vec3(0.0)), vec3(2.2));
  vAlpha = aInstFlash;
  vec4 wp = uModel * aInstMat * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  gl_Position = uViewProj * wp;
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
uniform sampler2D uVfxAtlas;
in vec2 vUv;
in vec3 vColor;
in float vAlpha;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float a = 0.0;
  float shade = 0.85;
  if (uVfxReady > 0.5) {
    vec2 uv = vec2(0.0, 0.5) + clamp(vUv, 0.01, 0.99) * 0.5;
    vec4 tex = texture(uVfxAtlas, uv);
    shade = tex.r;
    a = tex.a * vAlpha;
  } else {
    float d = length(vUv * 2.0 - 1.0);
    a = smoothstep(1.0, 0.25, d) * vAlpha;
  }
  if (a < 0.015) discard;
  vec3 col = mix(uShadowTint * 0.55, vColor * (0.64 + uSunColor * 0.32), smoothstep(0.38, 0.84, shade));
  col = applyFog(col, vWorldPos);
  fragColor = vec4(col, a);
}`;
  return { vs, fs };
}

// 12. Stateless GPU Ring-Buffer Particle Shader (zero CPU stepping, analytical drag+gravity & GPU billboarding)
