// The table renderer's GLSL programs: sun shadow depth, the painterly cel surface, glowing pieces, and the
// post chain (bloom, tone map, grade). Shared uniform block and helpers live in shader-parts.js.
import { HEADER, COMMON_UNIFORMS, NORMAL_FN, FOG_FN, SHADOW_FN, POINT_LIGHT_FN } from "./shader-parts.js";

export function shadowProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
${COMMON_UNIFORMS}
uniform mat4 uModel;
void main() {
  gl_Position = uLightSpace * (uModel * vec4(aPos, 1.0));
}`;
  const fs = `${HEADER}
out vec4 fragColor;
void main() {
  fragColor = vec4(1.0);
}`;
  return { vs, fs };
}

// The painterly cel surface used by everything solid: cloth, wood, brass, wax, the folk on the cards, the card faces.
export function stylizedProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec3 aCol;
${COMMON_UNIFORMS}
${NORMAL_FN}
uniform mat4 uModel;
uniform float uUseVertexColors;
out vec3 vWorldPos;
out vec3 vWorldNorm;
out vec3 vLocalPos;
out vec3 vLocalNorm;
out vec3 vColor;
out vec2 vUv;

void main() {
  vUv = aUv;
  vLocalPos = aPos;
  vLocalNorm = aNorm;
  vec4 wp4 = uModel * vec4(aPos, 1.0);
  vWorldPos = wp4.xyz;
  vWorldNorm = transformNormal(mat3(uModel), aNorm);
  vec3 vc = mix(vec3(1.0), aCol, uUseVertexColors);
  vColor = pow(max(vc, vec3(0.0)), vec3(2.2));
  gl_Position = uViewProj * wp4;
}`;

  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
${SHADOW_FN}
${POINT_LIGHT_FN}
uniform sampler2D uSurfaceAtlas;
uniform vec2 uSurfaceTile;
uniform float uSurfaceKind;
uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uEmissiveIntensity;
uniform float uOpacity;
uniform float uRimStrength;
uniform float uSpecPower;
uniform float uInkStrength;
uniform float uFogEnabled;
uniform sampler2D uMap;
uniform float uUseMap;

in vec3 vWorldPos;
in vec3 vWorldNorm;
in vec3 vLocalPos;
in vec3 vLocalNorm;
in vec3 vColor;
in vec2 vUv;
out vec4 fragColor;

float matHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float matNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(matHash(i), matHash(i + vec3(1, 0, 0)), f.x), mix(matHash(i + vec3(0, 1, 0)), matHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(matHash(i + vec3(0, 0, 1)), matHash(i + vec3(1, 0, 1)), f.x), mix(matHash(i + vec3(0, 1, 1)), matHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}
// Material detail so props read as wood, stone, snow, metal and woven cloth instead of flat paint.
// Returns an albedo multiplier; sparkle receives snow glitter.
vec3 materialDetail(float kind, vec3 lp, vec3 ln, vec3 wp, vec3 base, out float sparkle) {
  sparkle = 0.0;
  if (kind < 0.5) return vec3(1.0);
  if (kind < 1.5) {
    // planks: seams across the board, long grain along it
    float across = abs(ln.y) > 0.6 ? lp.z : lp.y;
    float along = abs(ln.x) > 0.6 ? lp.z : lp.x;
    float plank = across / 0.21;
    float seam = smoothstep(0.0, 0.07, abs(fract(plank) - 0.5) * 2.0 - 0.86);
    float id = floor(plank);
    float grain = matNoise(vec3(along * 1.6, across * 34.0, id * 3.1));
    float rings = sin(across * 90.0 + grain * 7.0 + along * 0.8);
    float m = (0.86 + matHash(vec3(id, 1.7, 3.3)) * 0.2) * (0.9 + grain * 0.14 + rings * 0.035);
    return vec3(m * mix(1.0, 0.6, 1.0 - seam));
  }
  float lum = dot(base, vec3(0.299, 0.587, 0.114));
  if (kind < 2.5) {
    float mottle = matNoise(lp * 2.4) * 0.6 + matNoise(lp * 7.3 + 4.1) * 0.4;
    if (lum > 0.55) {
      // snow: blue in the hollows and on the steep sides, glitter on the top
      vec3 tint = mix(vec3(0.78, 0.86, 1.0), vec3(1.0), smoothstep(0.35, 0.9, ln.y) * (0.75 + mottle * 0.25));
      float h = matHash(floor(wp * 22.0));
      sparkle = step(0.985, h) * smoothstep(0.5, 0.9, ln.y);
      return tint;
    }
    // stone: mottled with darker pits and lighter weathered patches
    float pits = smoothstep(0.72, 0.82, matNoise(lp * 13.0 + 2.0));
    return vec3((0.8 + mottle * 0.34) * (1.0 - pits * 0.22));
  }
  if (kind < 3.5) {
    // metal: brushed streaks and a little grime near the ground
    float streak = matNoise(vec3(dot(lp, vec3(1.0, 0.0, 1.0)) * 26.0, lp.y * 1.5, 0.0));
    return vec3((0.9 + streak * 0.16) * mix(0.8, 1.0, smoothstep(0.0, 0.6, wp.y)));
  }
  if (kind > 5.5) {
    // whittled wood: long grain up the piece, growth rings round it, a few darker streaks; under paint the
    // grain only whispers through the lacquer
    float r = length(lp.xz);
    float wob = matNoise(lp * vec3(3.0, 0.5, 3.0)) * 2.4;
    float rings = sin(r * 70.0 + wob * 3.0 + lp.y * 1.5);
    float streak = matNoise(vec3(lp.x * 40.0, lp.y * 4.0, lp.z * 40.0));
    float g = 0.9 + rings * 0.07 + (streak - 0.5) * 0.16;
    return vec3(kind < 6.5 ? mix(1.0, g, 0.32) : g);
  }
  // woven cloth: a fine weave and soft folds (table cloths, the rug, the Wayfarer's cloak, the Keeper's gloves)
  float weave = sin(lp.x * 140.0) * sin(lp.z * 140.0);
  float folds = sin(lp.x * 5.5 + matNoise(lp * 1.3) * 1.5) * 0.5 + 0.5;
  return vec3((0.88 + folds * 0.14) * (0.96 + weave * 0.04) * (0.94 + matNoise(lp * 9.0) * 0.08));
}

vec3 sampleSurface(vec2 uv, vec2 duvX, vec2 duvY) {
  vec2 scale = vec2(0.875) / vec2(3.0, 2.0);
  vec2 tileUv = (uSurfaceTile + (vec2(0.0625) + fract(uv) * 0.875)) / vec2(3.0, 2.0);
  return textureGrad(uSurfaceAtlas, tileUv, duvX * scale, duvY * scale).rgb;
}

void main() {
  vec3 N = normalize(vWorldNorm);
  if (!gl_FrontFacing) N = -N;
  vec3 V = normalize(uCamPos - vWorldPos);

  // triplanar painterly brushwork (derivatives taken before any branch so the 2x2 quads pick valid mips)
  vec3 ln = normalize(vLocalNorm);
  vec3 w = ln * ln;
  w *= w;
  w /= max(w.x + w.y + w.z, 0.001);
  vec3 tp = vLocalPos * 0.55;
  vec3 dpx = dFdx(tp);
  vec3 dpy = dFdy(tp);
  vec3 surf = vec3(0.55, 0.5, 0.25);
  if (uSurfaceReady > 0.5) {
    vec3 acc = vec3(0.0);
    float wSum = 0.0;
    if (w.x > 0.04) { acc += sampleSurface(tp.zy, dpx.zy, dpy.zy) * w.x; wSum += w.x; }
    if (w.y > 0.04) { acc += sampleSurface(tp.xz, dpx.xz, dpy.xz) * w.y; wSum += w.y; }
    if (w.z > 0.04) { acc += sampleSurface(tp.xy, dpx.xy, dpy.xy) * w.z; wSum += w.z; }
    surf = acc / max(wSum, 0.001);
  }
  float brush = surf.r;
  float rough = surf.g;
  float glint = surf.b;

  // painterly pigment in linear space (energy-neutral around 1.0)
  vec3 albedo = uBaseColor * vColor;
  albedo *= 0.85 + brush * 0.30;
  float snowSparkle;
  albedo *= materialDetail(uSurfaceKind, vLocalPos, ln, vWorldPos, uBaseColor, snowSparkle);
  albedo += albedo * smoothstep(0.68, 0.94, glint) * 0.11;
  // a painted picture (card faces): its alpha decides where it covers the base, with a whisper of paper grain
  if (uUseMap > 0.5) {
    vec4 pic = texture(uMap, vUv);
    vec3 picLin = pow(pic.rgb, vec3(2.2)) * uBaseColor * (0.95 + brush * 0.08);
    albedo = mix(albedo, picLin, pic.a);
  }

  // creamy 3-stop gouache cel wrap (no shadow lookups on faces turned away from the key light)
  float rawNdl = dot(N, uSunDir);
  float shadow = (rawNdl > -0.18) ? sampleShadow(vWorldPos, N) : 0.0;
  float celWarm = smoothstep(-0.18, 0.20, rawNdl) * mix(0.28, 1.0, shadow);
  float celSun = smoothstep(0.38, 0.72, rawNdl) * shadow;
  float cel = celWarm * 0.62 + celSun * 0.38;

  float groundShade = mix(0.84, 1.03, smoothstep(-0.35, 0.65, N.y));
  vec3 shadowCol = mix(uShadowTint, uHemiGround, 0.34) * 0.84;
  vec3 keyLight = mix(shadowCol, uSunColor * uSunIntensity * 0.88, cel);

  float hemiK = N.y * 0.5 + 0.5;
  vec3 hemi = mix(uHemiGround * 0.44, uHemiSky * 0.76, hemiK) * uHemiIntensity * 0.40;
  float fillNdl = smoothstep(-0.10, 0.58, dot(N, uFillDir));
  vec3 fill = uFillColor * uFillIntensity * fillNdl * 0.26;

  // material-aware cel specular and a soft top sheen on brass, glaze and glass
  vec3 H = normalize(uSunDir + V);
  float ndh = max(dot(N, H), 0.0);
  float gloss = clamp(1.0 - rough, 0.0, 1.0);
  float gloss2 = gloss * gloss;
  float specExp = max(uSpecPower * (0.65 + gloss * 0.95), 14.0);
  float specRaw = pow(ndh, specExp);
  float specStep = smoothstep(0.32, 0.58, specRaw) * gloss2 * 0.50 * shadow;
  float skySheen = pow(max(N.y, 0.0), 2.4) * gloss2 * 0.14;
  vec3 spec = uSunColor * specStep * (0.64 + glint * 0.36) + uHemiSky * skySheen;

  // tight top-edge rim and a delicate ink contour, so every little figure reads like a painted miniature
  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 2.7);
  float rimMask = smoothstep(0.34, 0.74, fresnel) * smoothstep(0.06, 0.68, N.y);
  vec3 rim = uRimColor * rimMask * uRimStrength * 0.54;

  // the lantern's pool: the sun, sky and fill only reach as far as the hanging lantern's light falls
  float pool = 1.0;
  if (uPoolRadius > 0.0) {
    vec3 dp = (vWorldPos - uPoolCenter) * vec3(1.0, 1.35, 1.0);
    pool = mix(uPoolFloor, 1.0, 1.0 - smoothstep(uPoolRadius * 0.45, uPoolRadius, length(dp)));
  }
  vec3 lit = (albedo * (keyLight + hemi + fill) * groundShade + spec + rim) * pool;
  lit += evalPointLights(vWorldPos, N, albedo);

  float inkMask = (1.0 - smoothstep(0.05, 0.30, ndv)) * (1.0 - smoothstep(0.42, 0.80, max(N.y, 0.0)));
  float inkAmt = inkMask * uInkStrength * 0.16;
  vec3 inkCol = mix(uShadowTint * 0.34, albedo * 0.38, 0.45);
  lit = mix(lit, inkCol, clamp(inkAmt, 0.0, 0.22));

  lit += uEmissive * uEmissiveIntensity;
  lit += vec3(0.9, 0.95, 1.0) * snowSparkle * shadow * 0.6;

  if (uFogEnabled > 0.5) lit = applyFog(lit, vWorldPos);
  fragColor = vec4(lit, uOpacity);
}
`;
  return { vs, fs };
}

// Glowing pieces: flames, lamp glass, the lantern charm, frost. Solid ones get a little fresnel volume.
export function emissiveProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=3) in vec3 aCol;
${COMMON_UNIFORMS}
${NORMAL_FN}
uniform mat4 uModel;
uniform float uUseVertexColors;
out vec3 vWorldPos;
out vec3 vWorldNorm;
out vec3 vColor;
void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vWorldNorm = transformNormal(mat3(uModel), aNorm);
  vec3 vc = mix(vec3(1.0), aCol, uUseVertexColors);
  vColor = pow(max(vc, vec3(0.0)), vec3(2.2));
  gl_Position = uViewProj * wp;
}`;

  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
uniform vec3 uBaseColor;
uniform float uEmissiveIntensity;
uniform float uOpacity;
uniform float uFogEnabled;
uniform float uAdditive;
in vec3 vWorldPos;
in vec3 vWorldNorm;
in vec3 vColor;
out vec4 fragColor;
void main() {
  vec3 col = uBaseColor * vColor * uEmissiveIntensity;
  if (uAdditive < 0.5) {
    vec3 N = normalize(vWorldNorm);
    vec3 V = normalize(uCamPos - vWorldPos);
    float ndv = abs(dot(N, V));
    float fres = pow(1.0 - ndv, 2.2);
    col *= mix(0.84, 1.08, smoothstep(0.08, 0.72, ndv)) + fres * 0.14;
    if (uFogEnabled > 0.5) col = applyFog(col, vWorldPos);
  }
  fragColor = vec4(col, uOpacity);
}`;
  return { vs, fs };
}

// Particles: petals, snow, sparks, motes, dust and smoke from the table's effects (src/table/particles.js).
// The quads arrive already facing the camera; aNorm carries (opacity, shape, softness). Shapes are drawn from
// the uv so one draw call holds every kind: 0 soft glow, 1 petal, 2 soft disk, 3 spark, 4 twinkle star, 5 puff.
export function particleProgram() {
  const vs = `${HEADER}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNorm;
layout(location=2) in vec2 aUv;
layout(location=3) in vec3 aCol;
${COMMON_UNIFORMS}
out vec2 vUv;
out vec3 vColor;
out vec3 vData;
out vec3 vWorldPos;
void main() {
  vUv = aUv * 2.0 - 1.0;
  vColor = pow(max(aCol, vec3(0.0)), vec3(2.2));
  vData = aNorm;
  vWorldPos = aPos;
  gl_Position = uViewProj * vec4(aPos, 1.0);
}`;
  const fs = `${HEADER}
${COMMON_UNIFORMS}
${FOG_FN}
uniform float uAdditive;
in vec2 vUv;
in vec3 vColor;
in vec3 vData;
in vec3 vWorldPos;
out vec4 fragColor;
void main() {
  float alpha = vData.x;
  int shape = int(vData.y + 0.5);
  float r = length(vUv);
  float a = 0.0;
  vec3 col = vColor;
  if (shape == 0) {
    a = pow(max(0.0, 1.0 - r), 2.2);
  } else if (shape == 1) {
    // a petal: a rounded teardrop with a soft notch at its tip and a paler heart
    vec2 q = vUv;
    float body = length(vec2(q.x * 1.55, q.y * 0.92 + 0.08)) ;
    float notch = smoothstep(0.0, 0.22, length(vec2(q.x * 2.6, q.y - 0.95)));
    a = (1.0 - smoothstep(0.82, 0.98, body)) * notch;
    col *= mix(1.18, 0.86, smoothstep(-0.6, 0.9, q.y));
  } else if (shape == 2) {
    a = 1.0 - smoothstep(0.55 - vData.z * 0.45, 1.0, r);
  } else if (shape == 3) {
    float core = pow(max(0.0, 1.0 - length(vec2(vUv.x, vUv.y * 2.6))), 1.6);
    a = core;
    col *= 1.0 + core * 0.6;
  } else if (shape == 4) {
    float rays = max(0.0, 1.0 - abs(vUv.x) * 7.0) + max(0.0, 1.0 - abs(vUv.y) * 7.0);
    a = clamp(rays * (1.0 - r) * 0.9 + pow(max(0.0, 1.0 - r * 2.2), 2.0), 0.0, 1.0);
  } else {
    // a puff of smoke or dust: lumpy edge from a few cheap waves
    float ang = atan(vUv.y, vUv.x);
    float edge = 0.78 + 0.08 * sin(ang * 5.0 + vData.z * 9.0) + 0.05 * sin(ang * 9.0 - vData.z * 5.0);
    a = (1.0 - smoothstep(edge - 0.45, edge, r)) * 0.8;
  }
  a *= alpha;
  if (a < 0.004) discard;
  if (uAdditive > 0.5) {
    fragColor = vec4(col * a, 1.0);
  } else {
    col = applyFog(col, vWorldPos);
    fragColor = vec4(col, a);
  }
}`;
  return { vs, fs };
}

// ---------- post: selective bloom, tone map and the room's warm grade ----------
const FULLSCREEN_VS = `${HEADER}
out vec2 vUv;
void main() {
  vec2 p = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export function bloomPrefilterProgram() {
  const fs = `${HEADER}
uniform sampler2D uSrc;
uniform float uThreshold;
uniform float uRange;
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec2 tx = 1.0 / vec2(textureSize(uSrc, 0));
  vec3 c = texture(uSrc, vUv).rgb * 0.4
         + (texture(uSrc, vUv + vec2(tx.x, tx.y)).rgb
         + texture(uSrc, vUv + vec2(-tx.x, tx.y)).rgb
         + texture(uSrc, vUv + vec2(tx.x, -tx.y)).rgb
         + texture(uSrc, vUv + vec2(-tx.x, -tx.y)).rgb) * 0.15;
  float br = max(c.r, max(c.g, c.b));
  float knee = 0.18;
  float soft = clamp(br - uThreshold + knee, 0.0, 2.0 * knee);
  soft = soft * soft / (4.0 * knee + 1e-4);
  float contrib = max(soft, br - uThreshold) / max(br, 1e-4);
  fragColor = vec4(min(c * contrib, vec3(1.85)) / uRange, 1.0);
}`;
  return { vs: FULLSCREEN_VS, fs };
}

export function bloomKawaseProgram() {
  const fs = `${HEADER}
uniform sampler2D uSrc;
uniform float uOffset;
in vec2 vUv;
out vec4 fragColor;
void main() {
  vec2 tx = (1.0 / vec2(textureSize(uSrc, 0))) * uOffset;
  vec3 sum = texture(uSrc, vUv).rgb * 0.25;
  sum += texture(uSrc, vUv + vec2(tx.x, tx.y)).rgb * 0.1875;
  sum += texture(uSrc, vUv + vec2(-tx.x, tx.y)).rgb * 0.1875;
  sum += texture(uSrc, vUv + vec2(tx.x, -tx.y)).rgb * 0.1875;
  sum += texture(uSrc, vUv + vec2(-tx.x, -tx.y)).rgb * 0.1875;
  fragColor = vec4(sum, 1.0);
}`;
  return { vs: FULLSCREEN_VS, fs };
}

const ACES_FN = `
vec3 acesFilm(vec3 x) {
  const float a = 2.51, b = 0.03, c = 2.43, d = 0.59, e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}
`;

export function directOutputShader(source) {
  return (
    source.replace("void main()", "void renderFragment()") +
    `
uniform float uDirectOutput;
${ACES_FN}
void main() {
  renderFragment();
  if (uDirectOutput > 0.5) fragColor.rgb = pow(acesFilm(max(fragColor.rgb, vec3(0.0)) * 0.96), vec3(1.0 / 2.2));
}
`
  );
}

export function postCompositeProgram() {
  const fs = `${HEADER}
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uBloomStrength;
uniform float uAaFallback;
uniform float uSharpen;
uniform vec3 uGradeShadow;
uniform vec3 uGradeHigh;
uniform vec2 uGradeSatCon;
uniform float uVignette;
in vec2 vUv;
out vec4 fragColor;

${ACES_FN}

float hdrLuma(vec3 c) {
  return dot(min(c, vec3(2.5)), vec3(0.2126, 0.7152, 0.0722));
}

void main() {
  vec2 tx = 1.0 / vec2(textureSize(uScene, 0));
  vec2 uv = vUv;
  vec3 hdr = texture(uScene, uv).rgb;
  vec3 cN = texture(uScene, uv + vec2(0.0, tx.y)).rgb;
  vec3 cS = texture(uScene, uv - vec2(0.0, tx.y)).rgb;
  vec3 cE = texture(uScene, uv + vec2(tx.x, 0.0)).rgb;
  vec3 cW = texture(uScene, uv - vec2(tx.x, 0.0)).rgb;
  // fast luma-contrast edge smoothing when hardware MSAA is off
  if (uAaFallback > 0.0) {
    float lM = hdrLuma(hdr);
    float lN = hdrLuma(cN), lS = hdrLuma(cS), lE = hdrLuma(cE), lW = hdrLuma(cW);
    float lMin = min(lM, min(min(lN, lS), min(lE, lW)));
    float lMax = max(lM, max(max(lN, lS), max(lE, lW)));
    float range = lMax - lMin;
    if (range > max(0.055, lMax * 0.14)) {
      vec2 dir = vec2(-(lN - lS), lE - lW);
      float rcp = 1.0 / (min(abs(dir.x), abs(dir.y)) + max(range * 0.25, 1e-4));
      dir = clamp(dir * rcp, vec2(-1.6), vec2(1.6)) * tx;
      vec3 alongEdge = 0.5 * (texture(uScene, uv + dir * 0.42).rgb + texture(uScene, uv - dir * 0.42).rgb);
      hdr = mix(hdr, alongEdge, uAaFallback);
    }
  }
  // contrast-adaptive sharpening on the same four taps: crisp card text without halos
  if (uSharpen > 0.01) {
    vec3 mn = min(hdr, min(min(cN, cS), min(cE, cW)));
    vec3 mx = max(hdr, max(max(cN, cS), max(cE, cW)));
    vec3 amp = clamp(min(mn, max(vec3(2.0) - mx, vec3(0.0))) / max(mx, vec3(1e-4)), vec3(0.0), vec3(1.0));
    vec3 w = sqrt(amp) * (-uSharpen * 0.19);
    hdr = max((hdr + (cN + cS + cE + cW) * w) / (vec3(1.0) + 4.0 * w), vec3(0.0));
  }
  vec3 bloom = texture(uBloom, uv).rgb;
  vec3 col = hdr + bloom * uBloomStrength;
  col = acesFilm(col * 0.96);
  // the land's grade: split-tone shadows and highlights, then saturation and contrast around mid grey
  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col *= mix(uGradeShadow, uGradeHigh, smoothstep(0.08, 0.7, luma));
  luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(luma), col, 1.08 * uGradeSatCon.x);
  col = max((col - 0.18) * uGradeSatCon.y + 0.18, vec3(0.0));
  // the dark closes in at the corners: a warm vignette keeps the eye on the lantern-lit table
  vec2 q = vUv * 2.0 - 1.0;
  float rad2 = dot(q, q);
  col *= clamp(1.0 - rad2 * 0.11 * uVignette, max(0.0, 1.0 - 0.3 * uVignette), 1.0);
  col = mix(col, col * vec3(1.02, 0.97, 0.9), smoothstep(0.5, 1.7, rad2) * 0.25 * uVignette);
  col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
  fragColor = vec4(col, 1.0);
}`;
  return { vs: FULLSCREEN_VS, fs };
}
