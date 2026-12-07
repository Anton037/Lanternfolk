// Shared GLSL for the table renderer: the per-frame uniform block, fog, the sun's shadow and the point lights.
const HEADER = `#version 300 es
precision highp float;
precision highp int;
`;

// One std140 uniform block shared by every program, uploaded once a frame (208 floats = 832 bytes).
// Keep the layout in step with WebGL2Engine._uploadFrameUbo.
export const FRAME_FLOATS = 208;
const COMMON_UNIFORMS = `
layout(std140) uniform FrameUniforms {
  mat4 uViewProj;
  mat4 uLightSpace;
  vec4 uCamPosTime;
  vec4 uSunDirInt;
  vec4 uSunColorShadow;
  vec4 uHemiSkyInt;
  vec4 uHemiGroundTex;
  vec4 uFillDirInt;
  vec4 uFillColorPad;
  vec4 uShadowTintPad;
  vec4 uRimColorCount;
  vec4 uFogColorNear;
  vec4 uFogFarPad;
  vec4 uPointPos[16];
  vec4 uPointCol[16];
};
#define uCamPos (uCamPosTime.xyz)
#define uTime (uCamPosTime.w)
#define uSunDir (uSunDirInt.xyz)
#define uSunIntensity (uSunDirInt.w)
#define uSunColor (uSunColorShadow.xyz)
#define uShadowsEnabled (uSunColorShadow.w)
#define uHemiSky (uHemiSkyInt.xyz)
#define uHemiIntensity (uHemiSkyInt.w)
#define uHemiGround (uHemiGroundTex.xyz)
#define uSurfaceReady (uHemiGroundTex.w)
#define uFillDir (uFillDirInt.xyz)
#define uFillIntensity (uFillDirInt.w)
#define uFillColor (uFillColorPad.xyz)
#define uShadowTint (uShadowTintPad.xyz)
#define uRimColor (uRimColorCount.xyz)
#define uPointCount (int(uRimColorCount.w + 0.5))
#define uFogColor (uFogColorNear.xyz)
#define uFogRange (vec2(uFogColorNear.w, uFogFarPad.x))
#define uPoolCenter (uFogFarPad.yzw)
#define uPoolRadius (uFillColorPad.w)
#define uPoolFloor (uShadowTintPad.w)
`;

const FOG_FN = `
vec3 applyFog(vec3 col, vec3 worldPos) {
  float d = length(worldPos - uCamPos);
  float f = clamp((d - uFogRange.x) / max(uFogRange.y - uFogRange.x, 0.001), 0.0, 1.0);
  // smooth ease: the table stays crisp while whatever stands out in the dark softens into it
  f = f * f * (3.0 - 2.0 * f);
  return mix(col, uFogColor, f);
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
  float bias = max(0.00085 * (1.0 - dot(worldNormal, uSunDir)), 0.0003);
  float zRef = proj.z - bias;
  // rotated 4-tap Poisson hardware PCF (each linear shadow tap compares a 2x2 block = 16 samples)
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

// The table is lit mostly by small flames (lamps, the Wick, the hanging lantern), so point lights carry the scene.
const POINT_LIGHT_FN = `
vec3 evalPointLights(vec3 worldPos, vec3 N, vec3 albedo) {
  vec3 sum = vec3(0.0);
  int nLights = clamp(uPointCount, 0, 16);
  for (int i = 0; i < nLights; i++) {
    float intensity = uPointCol[i].w;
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

export { HEADER, COMMON_UNIFORMS, FOG_FN, SHADOW_FN, POINT_LIGHT_FN, NORMAL_FN };
