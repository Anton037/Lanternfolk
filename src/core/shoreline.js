// The same radial profile drives terrain contact, decoration and the surface shader.
export const ICE_SHORE = {
  scale: 1.2,
  base: 0.83,
  waves: [
    ["cos", 0.048, 2, 0.9],
    ["sin", 0.056, 3, 1.6],
    ["cos", 0.034, 5, -1.3],
    ["sin", 0.018, 7, 2.1],
  ],
};

export const BOG_SHORE = {
  scale: 1.22,
  base: 0.82,
  waves: [
    ["cos", 0.052, 2, -1.1],
    ["sin", 0.062, 3, 1.7],
    ["cos", 0.036, 5, -2.3],
    ["sin", 0.018, 7, 0.9],
  ],
};

export function surfaceSeed(x, y) {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return Math.fround(s - Math.floor(s));
}

export function shoreEdge(profile, angle, seed) {
  let edge = profile.base;
  for (const [wave, amplitude, frequency, phase] of profile.waves) {
    edge += amplitude * Math[wave](angle * frequency + seed * 6.283 * phase);
  }
  return edge;
}

export function surfaceContains(surface, x, y, shore) {
  const dx = x - surface.x;
  const dy = y - surface.y;
  const distanceSq = dx * dx + dy * dy;
  if (!shore) return distanceSq < surface.r * surface.r;
  const radius = surface.r * shore.scale;
  if (distanceSq >= radius * radius) return false;
  const edge = radius * shoreEdge(shore, Math.atan2(dy, dx), surfaceSeed(surface.x, surface.y));
  return distanceSq < edge * edge;
}
