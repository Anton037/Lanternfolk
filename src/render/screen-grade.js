// Final-pass screen treatment: a per-biome colour grade, a boss-phase shift, a low-HP colour drain, and
// shockwave ripples that bend the image around heavy impacts. The values feed the post composite shader
// (postCompositeProgram in src/engine/shaders.js); devices without the HDR post pass simply skip them.
import { clamp, dampFactor } from "../core/util.js";
import { IMMERSION_OFF_AT } from "../data/atmosphere.js";

// shadow / high: split-tone tints (multipliers around 1) for dark and bright tones. sat: saturation. con: contrast.
// Kept gentle: the biomes already have their own palettes, this only pushes each one further into its own mood.
export const BIOME_GRADE = {
  blossomMeadow: { shadow: [0.97, 1.0, 1.04], high: [1.04, 1.02, 0.96], sat: 1.05, con: 1.01 },
  snowRidge: { shadow: [0.94, 0.99, 1.08], high: [1.0, 1.01, 1.03], sat: 0.95, con: 1.02 },
  starHall: { shadow: [1.01, 0.94, 1.08], high: [1.03, 0.99, 0.98], sat: 1.05, con: 1.04 },
  emberHill: { shadow: [1.02, 0.99, 0.97], high: [1.03, 1.0, 0.95], sat: 1.0, con: 1.0 },
  mossBog: { shadow: [0.98, 1.02, 0.99], high: [1.03, 1.02, 0.95], sat: 1.01, con: 1.0 },
  sunDunes: { shadow: [1.04, 0.97, 0.94], high: [1.05, 1.02, 0.93], sat: 1.04, con: 1.02 },
};
const NEUTRAL = { shadow: [1, 1, 1], high: [1, 1, 1], sat: 1, con: 1 };

// Heat shimmer: strength in screen UV and style (1 = over lava and embers, 2 = over the far sand). Off for reduced
// motion and at the low-power levels.
export const HEAT_SHIMMER = {
  emberHill: { strength: 0.0016, style: 1 },
  sunDunes: { strength: 0.0011, style: 2 },
};

// Boss phases 2 and 3 lean the grade toward each Guardian's own colour, so the fight visibly escalates.
export const BOSS_PHASE_TINT = {
  blossomStag: [1.1, 0.96, 1.02],
  iceCrystal: [0.92, 1.01, 1.12],
  starHeart: [1.06, 0.9, 1.14],
  emberKing: [1.14, 0.93, 0.84],
  mossQueen: [0.93, 1.1, 0.9],
  sandDragon: [1.12, 1.0, 0.86],
};

export const MAX_WAVES = 4;
// Converts a ripple's strength into its peak push in screen UV (0.014 * 2.4 bends the image about 9 px at 600 px tall).
const WAVE_GAIN = 2.4;

export function createGrade() {
  return {
    shadow: [1, 1, 1],
    high: [1, 1, 1],
    sat: 1,
    con: 1,
    danger: 0,
    waves: [],
    waveData: new Float32Array(MAX_WAVES * 4),
    waveCount: 0,
    heat: new Float32Array(3),
  };
}

// Danger is 0 above 35% HP and rises to 1 at zero, only while fighting.
export function dangerTarget(world) {
  const p = world?.player;
  if (!p || !p.alive || world.state !== "fight") return 0;
  const f = p.hp / Math.max(1, world.stats?.maxHp || 1);
  return clamp((0.35 - f) / 0.35, 0, 1);
}

// The rift over the land (data/road.js): every level past the start pulls the shadows toward rift violet and drains
// a little warmth; a calm rift warms the land instead. A rift-touched fight leans further in for its length.
const RIFT_TINT = [1.03, 0.92, 1.14];
function riftGrade(base, world) {
  const level = (world?.rift ?? 1) - 1 + (world?.stopKind === "rift" && world.state === "fight" ? 1.5 : 0);
  if (!level) return base;
  const k = Math.max(-0.5, Math.min(0.6, level * 0.1));
  const towards = k > 0 ? RIFT_TINT : [1.04, 1.02, 0.95];
  const a = Math.abs(k);
  return {
    shadow: base.shadow.map((v, i) => v * (1 - a) + v * towards[i] * a),
    high: base.high.map((v, i) => v * (1 - a * 0.35) + v * towards[i] * a * 0.35),
    sat: base.sat - (k > 0 ? k * 0.12 : k * 0.05),
    con: base.con + Math.max(0, k) * 0.05,
  };
}

export function gradeTarget(world, biomeId) {
  const base = riftGrade(BIOME_GRADE[biomeId] || NEUTRAL, world);
  const boss = world?.boss;
  const phase = boss && !boss.dead ? boss.phaseN || 1 : 1;
  const tint = phase >= 2 ? BOSS_PHASE_TINT[boss.type] : null;
  if (!tint) return base;
  const k = phase >= 3 ? 0.55 : 0.3;
  const mixT = (a, i) => a * (1 - k) + a * tint[i] * k;
  return {
    shadow: base.shadow.map(mixT),
    high: base.high.map((a, i) => a * (1 - k * 0.4) + a * tint[i] * k * 0.4),
    sat: base.sat + (phase >= 3 ? 0.06 : 0.03),
    con: base.con + (phase >= 3 ? 0.04 : 0.02),
  };
}

// Adds a ripple at a world position. strength is relative: 0.004 = a heavy enemy blast, 0.014 = a boss going down.
export function addShockwave(renderer, x, z, strength = 0.006, radius = 6, dur = 0.55) {
  const g = renderer.grade;
  if (!g || !renderer.motion) return;
  if (g.waves.length >= MAX_WAVES) {
    // Replace the weakest ripple rather than drop a stronger new one.
    let weakest = 0;
    for (let i = 1; i < g.waves.length; i++) if (g.waves[i].strength < g.waves[weakest].strength) weakest = i;
    if (g.waves[weakest].strength > strength) return;
    g.waves.splice(weakest, 1);
  }
  g.waves.push({ x, z, t: 0, dur, strength, radius });
}

const tmpA = { x: 0, y: 0 },
  tmpB = { x: 0, y: 0 };

export function updateGrade(renderer, dt, world, menu) {
  const g = renderer.grade;
  if (!g) return;
  const target = menu ? BIOME_GRADE[renderer.biome?.id] || NEUTRAL : gradeTarget(world, renderer.biome?.id);
  const k = dampFactor(1.6, dt);
  for (let i = 0; i < 3; i++) {
    g.shadow[i] += (target.shadow[i] - g.shadow[i]) * k;
    g.high[i] += (target.high[i] - g.high[i]) * k;
  }
  g.sat += (target.sat - g.sat) * k;
  g.con += (target.con - g.con) * k;
  const wantDanger = menu ? 0 : dangerTarget(world);
  g.danger += (wantDanger - g.danger) * dampFactor(wantDanger > g.danger ? 5 : 2, dt);

  // Ripples: centre and radius in screen UV (y up), aspect-corrected in the shader.
  let n = 0;
  const w = Math.max(1, renderer.w),
    h = Math.max(1, renderer.h);
  for (let i = 0; i < g.waves.length; i++) {
    const wave = g.waves[i];
    wave.t += dt;
    if (wave.t >= wave.dur) continue;
    g.waves[n] = wave;
    n++;
  }
  g.waves.length = n;
  let out = 0;
  for (const wave of g.waves) {
    if (renderer.project(wave.x, 0.3, wave.z, tmpA).behind) continue;
    renderer.project(wave.x + wave.radius, 0.3, wave.z, tmpB);
    const life = wave.t / wave.dur;
    // Ring expands fast then slows; strength fades out as it grows.
    const grow = 1 - (1 - life) * (1 - life);
    const pxRadius = Math.hypot(tmpB.x - tmpA.x, tmpB.y - tmpA.y) * (0.15 + 0.85 * grow);
    const o = out * 4;
    g.waveData[o] = tmpA.x / w;
    g.waveData[o + 1] = 1 - tmpA.y / h;
    g.waveData[o + 2] = pxRadius / h;
    g.waveData[o + 3] = wave.strength * WAVE_GAIN * (1 - life) * (1 - life) * renderer.motion;
    out++;
  }
  g.waveCount = out;
  const heat = HEAT_SHIMMER[renderer.biome?.id];
  const heatOn = heat && (renderer.engine?.powerLevel || 0) < IMMERSION_OFF_AT.shimmer;
  g.heat[0] = heatOn ? heat.strength * (renderer.motion ?? 1) : 0;
  g.heat[1] = (renderer.time || 0) % 1000;
  g.heat[2] = heat ? heat.style : 0;
  if (renderer.engine) renderer.engine.grade = g;
}
