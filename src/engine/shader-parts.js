// Shared GLSL definitions for the frame, lighting and animated geometry.
const HEADER = `#version 300 es
precision highp float;
precision highp int;
float sq(float x) { return x * x; }
`;

// Shared std140 Uniform Buffer Object (216 floats = 864 bytes, 16-byte vec4/mat4 aligned, uploaded once/frame)
const COMMON_UNIFORMS = `
layout(std140) uniform FrameUniforms {
  mat4 uViewProj;
  mat4 uLightSpace;
  vec4 uCamPosTime;
  vec4 uCamRightDark;
  vec4 uCamUpBiome;
  vec4 uSunDirInt;
  vec4 uSunColorShadow;
  vec4 uHemiSkyInt;
  vec4 uHemiGroundTex;
  vec4 uFillDirInt;
  vec4 uFillColorWake;
  vec4 uShadowTintClear;
  vec4 uRimColorPad;
  vec4 uFogColorNear;
  vec4 uWakeHalfFar;
  vec4 uPointPos[16];
  vec4 uPointCol[16];
  vec4 uCloud;
};
#define uCamPos (uCamPosTime.xyz)
#define uTime (uCamPosTime.w)
#define uCamRight (uCamRightDark.xyz)
#define uDarkness (uCamRightDark.w)
#define uCamUp (uCamUpBiome.xyz)
#define uSunDir (uSunDirInt.xyz)
#define uSunIntensity (uSunDirInt.w)
#define uSunColor (uSunColorShadow.xyz)
#define uShadowsEnabled (uSunColorShadow.w)
#define uHemiSky (uHemiSkyInt.xyz)
#define uHemiIntensity (uHemiSkyInt.w)
#define uHemiGround (uHemiGroundTex.xyz)
#define uTerrainReady (float(int(uHemiGroundTex.w + 0.5) & 1))
#define uSurfaceReady (float((int(uHemiGroundTex.w + 0.5) >> 1) & 1))
#define uVfxReady (float((int(uHemiGroundTex.w + 0.5) >> 2) & 1))
#define uFillDir (uFillDirInt.xyz)
#define uFillIntensity (uFillDirInt.w)
#define uFillColor (uFillColorWake.xyz)
#define uWakeStrength (uFillColorWake.w)
#define uShadowTint (uShadowTintClear.xyz)
#define uParticleClearTime (uShadowTintClear.w)
#define uRimColor (uRimColorPad.xyz)
#define uPointCount (int(uRimColorPad.w + 0.5))
#define uFogColor (uFogColorNear.xyz)
#define uFogRange (vec2(uFogColorNear.w, uWakeHalfFar.z))
#define uWakeHalf (uWakeHalfFar.xy)
#define uWakeEnabled (uWakeHalfFar.w)
`;

const FOG_FN = `
vec3 applyFog(vec3 col, vec3 worldPos) {
  float d = length(worldPos - uCamPos);
  float f = clamp((d - uFogRange.x) / max(uFogRange.y - uFogRange.x, 0.001), 0.0, 1.0);
  // Smooth ease so arena stays crisp while exterior vistas blend into atmospheric haze
  f = f * f * (3.0 - 2.0 * f);
  return mix(col, uFogColor, f);
}
`;

// Soft moving light across the whole diorama, unique per biome (uCloud: strength, scale, wind x, wind z; style from
// uCamUpBiome.w): drifting cloud shadows outdoors, dappled canopy light in Moss Bog and a slowly turning star chart of
// light through Star Hall's oculus. Returns a multiplier for direct sunlight only, so shadows and lanterns keep reading.
const CLOUD_FN = `
float clHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float clNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(clHash(i), clHash(i + vec2(1.0, 0.0)), u.x), mix(clHash(i + vec2(0.0, 1.0)), clHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float cloudLight(vec3 wp) {
  float amt = uCloud.x;
  if (amt < 0.001) return 1.0;
  int style = int(uCamUpBiome.w + 0.5);
  vec2 p = wp.xz;
  if (style == 4) {
    // Star Hall: soft pools of starlight that slowly wheel around the hall's centre
    float a = uTime * 0.025;
    p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p * uCloud.y;
    vec2 cell = floor(p);
    vec2 f = fract(p) - 0.5 - (vec2(clHash(cell), clHash(cell + 7.1)) - 0.5) * 0.5;
    float star = exp(-dot(f, f) * 9.0) * step(0.35, clHash(cell + 3.3));
    float tw = 0.75 + 0.25 * sin(uTime * 0.6 + clHash(cell) * 20.0);
    return 1.0 - amt * 0.5 + amt * star * tw * 1.6;
  }
  p = (p - uCloud.zw * uTime) * uCloud.y;
  float n = clNoise(p) * 0.65 + clNoise(p * 2.3 + vec2(5.2, 1.3)) * 0.35;
  if (style == 3) {
    // Moss Bog: leaf-dappled light that shivers as the canopy moves in the breeze
    n = clNoise(p + vec2(sin(uTime * 0.9), cos(uTime * 0.7)) * 0.12) * 0.55 + clNoise(p * 2.7 + vec2(sin(uTime * 1.3) * 0.2, 3.1)) * 0.45;
    return mix(1.0 - amt, 1.0 + amt * 0.2, smoothstep(0.38, 0.62, n));
  }
  return mix(1.0 - amt, 1.0 + amt * 0.12, smoothstep(0.3, 0.62, n));
}
`;

const SHADOW_FN = `
uniform highp sampler2DShadow uShadowMap;
float sampleShadow(vec3 worldPos, vec3 worldNormal) {
  if (uShadowsEnabled < 0.5) return 1.0;
  vec3 biased = worldPos + worldNormal * 0.026 + uSunDir * 0.014;
  vec4 lp = uLightSpace * vec4(biased, 1.0);
  vec3 proj = lp.xyz / max(lp.w, 0.0001) * 0.5 + 0.5;
  if (proj.x < 0.01 || proj.x > 0.99 || proj.y < 0.01 || proj.y > 0.99 || proj.z > 0.995) return 1.0;
  vec2 texel = 1.0 / vec2(textureSize(uShadowMap, 0));
  float bias = max(0.00085 * (1.0 - dot(worldNormal, uSunDir)), 0.00030);
  float zRef = proj.z - bias;
  // Rotated 4-tap Poisson hardware-PCF (each LINEAR shadow tap evaluates 2x2 bilinear depth comparisons = 16 samples)
  float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;
  float s = sin(ang);
  float c = cos(ang);
  mat2 rot = mat2(c, -s, s, c);
  vec2 spread = texel * 1.48;
  float sum = texture(uShadowMap, vec3(proj.xy + (rot * vec2(-0.71,  0.34)) * spread, zRef));
  sum += texture(uShadowMap, vec3(proj.xy + (rot * vec2( 0.68,  0.42)) * spread, zRef));
  sum += texture(uShadowMap, vec3(proj.xy + (rot * vec2(-0.36, -0.74)) * spread, zRef));
  sum += texture(uShadowMap, vec3(proj.xy + (rot * vec2( 0.44, -0.66)) * spread, zRef));
  float edgeFade = smoothstep(0.01, 0.07, proj.x) * smoothstep(0.01, 0.07, 1.0 - proj.x)
                 * smoothstep(0.01, 0.07, proj.y) * smoothstep(0.01, 0.07, 1.0 - proj.y);
  return mix(1.0, sum * 0.25, edgeFade);
}
`;

const POINT_LIGHT_FN = `
// Slot 0 is the hero lantern. lanternShade scales it so a surface can keep its sun shadow readable around the player.
vec3 evalPointLights(vec3 worldPos, vec3 N, vec3 albedo, float lanternShade) {
  vec3 sum = vec3(0.0);
  int nLights = clamp(uPointCount, 0, 16);
  for (int i = 0; i < nLights; i++) {
    float intensity = uPointCol[i].w * (i == 0 ? lanternShade : 1.0);
    if (intensity <= 0.001) continue;
    vec3 delta = uPointPos[i].xyz - worldPos;
    float rad = max(uPointPos[i].w, 0.5);
    float d2 = dot(delta, delta);
    if (d2 >= rad * rad) continue;
    float dist = sqrt(d2);
    float att = 1.0 - dist / rad;
    att = att * att;
    vec3 L = delta / max(dist, 0.001);
    float ndl = max(dot(N, L), 0.18);
    sum += albedo * uPointCol[i].rgb * intensity * att * ndl;
  }
  return sum;
}
vec3 evalPointLights(vec3 worldPos, vec3 N, vec3 albedo) {
  return evalPointLights(worldPos, N, albedo, 1.0);
}
`;

// Cofactors give the inverse-transpose direction without dividing by a near-zero determinant.
const NORMAL_FN = `
vec3 transformNormal(mat3 m, vec3 normal) {
  vec3 x = cross(m[1], m[2]);
  vec3 y = cross(m[2], m[0]);
  vec3 z = cross(m[0], m[1]);
  vec3 n = x * normal.x + y * normal.y + z * normal.z;
  if (dot(m[0], x) < 0.0) n = -n;
  float lengthSq = dot(n, n);
  return lengthSq > 1e-16 ? n * inversesqrt(lengthSq) : vec3(0.0, 1.0, 0.0);
}
`;

// Zero-draw-call GPU vertex sub-part animation + compact instance assembly
const COMPACT_ACTOR_FN = `
void evalPartAnim(inout vec3 pos, inout vec3 norm, vec4 meta, float packedAnim, float actionState, float time) {
  int kind = int(meta.x + 0.5);
  if (kind <= 0) return;
  float moveK = clamp(fract(packedAnim) * 1.0102, 0.0, 1.0);
  float animPhase = floor(packedAnim) * 0.001;
  float py = meta.y;
  float pAux = meta.z;
  float ph = meta.w;
  if (kind == 1) {
    // Mode 1: Wing buzz/flap around wing root (y=py, z=pAux)
    float side = pAux < 0.0 ? -1.0 : 1.0;
    float flap = sin(animPhase * 2.0 + time * 14.5 + abs(ph)) * (0.34 + moveK * 0.14 + actionState * 0.16);
    float ang = -side * flap;
    float c = cos(ang), s = sin(ang);
    float dy = pos.y - py, dz = pos.z - pAux;
    pos.y = py + dy * c - dz * s;
    pos.z = pAux + dy * s + dz * c;
    float ny = norm.y, nz = norm.z;
    norm.y = ny * c - nz * s;
    norm.z = ny * s + nz * c;
  } else if (kind == 2 || kind == 8) {
    // Modes 2 and 8: Alternating leg stride / radial skitter around hip (x=pAux, y=py)
    float cyc = animPhase + ph;
    float ang = sin(cyc) * 0.44 * moveK;
    float c = cos(ang), s = sin(ang);
    // Radial legs encode one azimuth for the entire part in the fractional mode.
    float azimuth = kind == 8 ? fract(meta.x) * 25.1327412 : 0.0;
    vec2 dir = vec2(cos(azimuth), sin(azimuth));
    float h = dot(pos.xz, dir) - pAux;
    float dy = pos.y - py;
    float hNew = h * c - dy * s;
    float dyNew = h * s + dy * c;
    pos.xz += dir * (hNew - h);
    pos.y = py + dyNew + max(0.0, cos(cyc)) * 0.048 * moveK;
    float nh = norm.x * dir.x + norm.z * dir.y;
    float nhNew = nh * c - norm.y * s;
    float nyNew = nh * s + norm.y * c;
    norm.xz += dir * (nhNew - nh);
    norm.y = nyNew;
  } else if (kind == 3) {
    // Mode 3: Continuous Y-axis halo / ring / crystal spin around (x=pAux, z=0)
    float spd = (ph == 0.0 ? 2.4 : ph) * (1.0 + actionState * 0.85);
    float ang = time * spd + animPhase * 0.18;
    float c = cos(ang), s = sin(ang);
    float dx = pos.x - pAux, dz = pos.z;
    pos.x = pAux + dx * c + dz * s;
    pos.z = -dx * s + dz * c;
    float nx = norm.x, nz = norm.z;
    norm.x = nx * c + nz * s;
    norm.z = -nx * s + nz * c;
  } else if (kind == 4) {
    // Mode 4: Barrel recoil (ph >= 0) or organic brood-sac / kettle pulse (ph < 0)
    if (ph >= 0.0) {
      float kick = actionState * 0.16;
      pos.x -= kick;
      float swell = 1.0 + actionState * 0.08;
      pos.y = py + (pos.y - py) * swell;
      pos.z *= swell;
    } else {
      float throb = 1.0 + (0.085 + actionState * 0.14) * sin(time * 5.2 + animPhase * 0.7 - ph);
      pos.x = pAux + (pos.x - pAux) * throb;
      pos.y = py + (pos.y - py) * (1.0 + (1.0 - throb) * 0.92);
      pos.z *= throb;
    }
  } else if (kind == 5) {
    // Mode 5: Continuous X-axis drill / rotor / clockwork key spin around (y=py, z=pAux)
    float spd = (ph == 0.0 ? 10.5 : ph) * (1.0 + actionState * 0.9);
    float ang = time * spd + animPhase * 0.4;
    float c = cos(ang), s = sin(ang);
    float dy = pos.y - py, dz = pos.z - pAux;
    pos.y = py + dy * c - dz * s;
    pos.z = pAux + dy * s + dz * c;
    float ny = norm.y, nz = norm.z;
    norm.y = ny * c - nz * s;
    norm.z = ny * s + nz * c;
  } else if (kind == 6) {
    // Mode 6: Continuous Z-axle wheel rotation around wheel axle (x=pAux, y=py)
    float spd = (ph == 0.0 ? 9.5 : ph) * (0.2 + moveK * 1.15 + actionState * 0.85);
    float ang = -(animPhase * 1.45 + time * spd);
    float c = cos(ang), s = sin(ang);
    float dx = pos.x - pAux, dy = pos.y - py;
    pos.x = pAux + dx * c - dy * s;
    pos.y = py + dx * s + dy * c;
    float nx = norm.x, ny = norm.y;
    norm.x = nx * c - ny * s;
    norm.y = nx * s + ny * c;
  } else if (kind == 7) {
    // Mode 7: Pendulum swing around top pivot (x=pAux, y=py)
    float spd = (ph == 0.0 ? 2.8 : ph);
    float amp = 0.24 + moveK * 0.22 + actionState * 0.26;
    float ang = sin(time * spd + animPhase * 0.65) * amp;
    float c = cos(ang), s = sin(ang);
    float dx = pos.x - pAux, dy = pos.y - py;
    pos.x = pAux + dx * c - dy * s;
    pos.y = py + dx * s + dy * c;
    float nx = norm.x, ny = norm.y;
    norm.x = nx * c - ny * s;
    norm.y = nx * s + ny * c;
  }
}

void unpackCompactActor(
  vec4 posScale, vec4 rotAnim, vec4 tintFlash,
  vec3 inPos, vec3 inNorm, vec4 partMeta, float time,
  out vec3 worldPos, out vec3 worldNorm, out float outFlash
) {
  int pk = int(tintFlash.w + 0.5);
  outFlash = float(pk & 255) * (1.0 / 255.0);
  float action = float((pk >> 8) & 127) * (1.0 / 127.0);
  float syRatio = 0.375 + float((pk >> 15) & 255) * 0.005;
  vec3 p = inPos;
  vec3 n = inNorm;
  evalPartAnim(p, n, partMeta, rotAnim.w, action, time);
  float ca = cos(-rotAnim.x), sa = sin(-rotAnim.x);
  float cp = cos(rotAnim.y), sp = sin(rotAnim.y);
  float cr = cos(rotAnim.z), sr = sin(rotAnim.z);
  mat3 R = mat3(
    vec3(ca * cp, sp, -sa * cp),
    vec3(-ca * sp * cr + sa * sr, cp * cr, sa * sp * cr + ca * sr),
    vec3(ca * sp * sr + sa * cr, -cp * sr, -sa * sp * sr + ca * cr)
  );
  float sc = posScale.w;
  vec3 spPos = vec3(p.x * sc, p.y * sc * syRatio, p.z * sc);
  worldPos = R * spPos + posScale.xyz;
  worldNorm = normalize(R * vec3(n.x, n.y / max(syRatio, 0.25), n.z));
}
`;

const BALLISTIC_DEBRIS_FN = `
bool evalGpuDebris(
  vec4 spawnPosTime, vec4 velLife, vec4 colorSize, vec4 spinSeed,
  vec3 inPos, vec3 inNorm, float nowTime, float clearTime,
  out vec3 worldPos, out vec3 worldNorm
) {
  float spawnT = spawnPosTime.w;
  float invLife = velLife.w;
  float t = nowTime - spawnT;
  if (invLife <= 0.0 || spawnT < clearTime || t < 0.0 || t * invLife >= 1.0) return false;
  float rem = (1.0 - t * invLife) / invLife;
  float fade = clamp(rem * 2.0, 0.0, 1.0);
  float sz = colorSize.w * fade;
  float yFloor = colorSize.w * 0.5;
  float g = 16.0;
  vec3 p0 = spawnPosTime.xyz;
  vec3 v0 = velLife.xyz;
  float disc = max(0.0, v0.y * v0.y + 2.0 * g * max(0.0, p0.y - yFloor));
  float tHit = (v0.y + sqrt(disc)) / g;
  vec3 center;
  float spinT;
  if (t <= tHit) {
    center = vec3(p0.x + v0.x * t, p0.y + v0.y * t - 0.5 * g * t * t, p0.z + v0.z * t);
    spinT = t;
  } else {
    float dt2 = t - tHit;
    float vyBounce = (g * tHit - v0.y) * 0.24;
    float y2 = max(yFloor, yFloor + vyBounce * dt2 - 0.5 * g * dt2 * dt2);
    float slideT = min(dt2, 2.0 * vyBounce / g + 0.26);
    center = vec3(p0.x + v0.x * (tHit + 0.55 * slideT), y2, p0.z + v0.z * (tHit + 0.55 * slideT));
    spinT = tHit + slideT * 0.42;
  }
  vec3 ang = spinSeed.xyz * spinT + vec3(spinSeed.w, spinSeed.w * 1.7, spinSeed.w * 2.3);
  float cx = cos(ang.x), sx = sin(ang.x);
  float cy = cos(ang.y), sy = sin(ang.y);
  float cz = cos(ang.z), szr = sin(ang.z);
  mat3 Rx = mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
  mat3 Ry = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  mat3 Rz = mat3(cz, szr, 0.0, -szr, cz, 0.0, 0.0, 0.0, 1.0);
  mat3 R = Rz * Ry * Rx;
  worldPos = R * (inPos * sz) + center;
  worldNorm = normalize(R * inNorm);
  return true;
}
`;

const WORLD_VERTEX_FN = `
uniform sampler2D uWakeMap;
uniform float uReedWind;
uniform float uWakeReact;
vec4 worldVertex(mat4 model, vec3 pos) {
  if (uReedWind > 0.5) {
    // 1 = tall reeds, 2 = short grass and flower tufts, which bend from lower down
    float bend = mix(smoothstep(0.05, 1.4, pos.y), smoothstep(0.02, 0.45, pos.y) * 0.7, step(1.5, uReedWind));
    float ph = pos.x * 0.7 + pos.z * 0.5 + uTime * 2.1;
    pos.x += sin(ph) * 0.12 * bend;
    pos.z += cos(ph * 0.8) * 0.09 * bend;
  }
  vec4 wp4 = model * vec4(pos, 1.0);
  if ((uReedWind > 0.5 || uWakeReact > 0.05) && uWakeEnabled > 0.5) {
    vec2 wUv = (wp4.xz + uWakeHalf) / max(uWakeHalf * 2.0, vec2(1.0));
    if (wUv.x > 0.01 && wUv.x < 0.99 && wUv.y > 0.01 && wUv.y < 0.99) {
      float txl = 1.6 / 256.0;
      float wE = textureLod(uWakeMap, wUv + vec2(txl, 0.0), 0.0).b;
      float wW = textureLod(uWakeMap, wUv - vec2(txl, 0.0), 0.0).b;
      float wN = textureLod(uWakeMap, wUv + vec2(0.0, txl), 0.0).b;
      float wS = textureLod(uWakeMap, wUv - vec2(0.0, txl), 0.0).b;
      float wC = textureLod(uWakeMap, wUv, 0.0).b;
      vec2 push = -vec2(wE - wW, wN - wS) * 2.4;
      float pLen = length(push);
      if (pLen > 1e-4) push = (push / pLen) * min(pLen, 1.0);
      float reactK = max(min(uReedWind, 1.0) * 0.9, uWakeReact);
      float swayH = smoothstep(0.06, 1.35, pos.y) * reactK;
      float osc = sin(uTime * 10.5 + wp4.x * 1.9 + wp4.z * 1.7) * wC * 0.08 * swayH;
      wp4.xz += push * (0.22 * swayH * uWakeStrength) + vec2(osc, -osc * 0.7);
    }
  }
  return wp4;
}
`;

// 1. Directional Shadow Depth Shader (supports static, mat4 instanced, compact actor, and GPU ballistic debris)
export {
  HEADER,
  COMMON_UNIFORMS,
  CLOUD_FN,
  FOG_FN,
  SHADOW_FN,
  POINT_LIGHT_FN,
  NORMAL_FN,
  COMPACT_ACTOR_FN,
  BALLISTIC_DEBRIS_FN,
  WORLD_VERTEX_FN,
};
