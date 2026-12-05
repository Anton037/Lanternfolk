import { BOSS_EFFECTS } from "../data/combat-effects.js";
import { goldColor, warnColor } from "./scene-colors.js";
import { hexColor } from "./materials.js";
import { weaponDefs } from "../data/weapons.js";
import { GLAZES } from "./palette.js";
import { updateOcclusionTargets } from "./occlusion-fade.js";

// Extra point lights by low-power level (0 = full): combat flashes first, glowing props fill what is left
const LIGHT_BUDGET = [15, 11, 7, 5];
// Glowing cover props become real lights only this close to the camera's target (metres)
const PROP_LIGHT_REACH = 13;
const _propPick = [];
const PROP_LIGHT_DAY = { sunDunes: 0.55, snowRidge: 0.6, blossomMeadow: 0.8 };

// The glowing props of the arena (render/arena-view.js glowSpots) nearest the view, as warm/cool point lights
function propLights(renderer, world, lights, first, room, power) {
  const spots = world && renderer.arena?.glowSpots;
  if (!spots || !spots.length || room <= 0) return 0;
  // fewer prop lights when the engine is saving power; none while many flashes already fill the slots
  const want = Math.min(room, power >= 3 ? 2 : power >= 2 ? 4 : 8);
  const cx = renderer.camX || 0,
    cz = renderer.camZ || 0;
  _propPick.length = 0;
  for (const s of spots) {
    if (s.small) continue;
    const d = Math.hypot(s.x - cx, s.z - cz);
    if (d < PROP_LIGHT_REACH) {
      s._camD = d;
      _propPick.push(s);
    }
  }
  _propPick.sort((a, b) => a._camD - b._camD);
  const rise = renderer.arena.rise ?? 1;
  const t = renderer.time || 0;
  // gentler in bright daylight, where strong lamp light looks unnatural
  const day = PROP_LIGHT_DAY[renderer.biome?.id] ?? 1;
  let n = 0;
  for (; n < want && n < _propPick.length; n++) {
    const s = _propPick[n],
      d = s._camD;
    const slot = lights[first + n];
    const c = hexColor(s.hex);
    const warm = c.r > c.b;
    const flicker = warm
      ? 1 + 0.1 * Math.sin(t * 7.3 + s.ph) + 0.06 * Math.sin(t * 12.7 + s.ph * 2)
      : 1 + 0.1 * Math.sin(t * 1.1 + s.ph);
    // fade in at the edge of the reach so lights never pop on or off
    const edge = Math.min(1, (PROP_LIGHT_REACH - d) / 3);
    slot.x = s.x;
    slot.y = s.y + 0.1;
    slot.z = s.z;
    slot.r = 0.55 + c.r * 0.45;
    slot.g = 0.55 + c.g * 0.45;
    slot.b = 0.55 + c.b * 0.45;
    slot.radius = 5.2 + Math.min(1.6, s.y * 0.4);
    slot.intensity = day * flicker * edge * rise;
  }
  return n;
}

function flashOrder(a, b) {
  return b.i - a.i;
}

export function updateLights(renderer, dt, world) {
  const flashes = renderer.flashes;
  let w = 0;
  for (let i = 0; i < flashes.length; i++) {
    const f = flashes[i];
    f.i -= f.i * Math.min(1, f.decay * dt) + dt * 0.05;
    if (f.i > 0.02) flashes[w++] = f;
  }
  flashes.length = w;

  const sorted = renderer._flashSort;
  sorted.length = 0;
  for (let i = 0; i < flashes.length; i++) sorted.push(flashes[i]);
  const player = world?.player;
  // Living Guardian boss core point light
  if (world?.boss && !world.boss.dead && !world.boss.ghost) {
    const b = world.boss;
    const bid = BOSS_EFFECTS[b.type];
    renderer._bossLight ||= { x: 0, y: 1.85, z: 0, r: 5.2, i: 1.0, col: goldColor };
    renderer._bossLight.x = b.x;
    renderer._bossLight.y = 1.85;
    renderer._bossLight.z = b.y;
    renderer._bossLight.r = b.enraged ? 6.2 : 4.8;
    renderer._bossLight.i = b.enraged ? 1.15 : 0.82;
    renderer._bossLight.col = hexColor(b.enraged ? bid?.accent || 0xff9448 : bid?.color || 0xffcc70);
    sorted.push(renderer._bossLight);
  }

  // Major active projectiles (mortars, chakrams, heavy guardian orbs)
  if (world) {
    renderer._projLights ||= [
      { x: 0, y: 1.06, z: 0, r: 2.8, i: 0.7, col: goldColor },
      { x: 0, y: 1.06, z: 0, r: 2.8, i: 0.7, col: goldColor },
    ];
    let pi = 0;
    const bullets = world.pb;
    if (bullets && bullets.length) {
      const wCol = hexColor(weaponDefs[world.weapon]?.color || 0x62f2e8);
      for (let i = 0; i < bullets.length && pi < 2; i++) {
        const b = bullets[i];
        if (b.life > 0 && (b.explode || b.boom || b.r >= 0.3)) {
          const pl = renderer._projLights[pi++];
          pl.x = b.x;
          pl.y = 1.06;
          pl.z = b.y;
          pl.r = b.explode ? 3.2 : 2.6;
          pl.i = b.explode ? 0.85 : 0.65;
          pl.col = wCol;
          sorted.push(pl);
        }
      }
    }
    const ebullets = world.eb;
    if (ebullets && ebullets.length && pi < 2) {
      for (let i = 0; i < ebullets.length && pi < 2; i++) {
        const eb = ebullets[i];
        if (eb.life > 0 && (eb.r >= 0.32 || eb.src === world.boss?.type)) {
          const pl = renderer._projLights[pi++];
          pl.x = eb.x;
          pl.y = 1.0;
          pl.z = eb.y;
          pl.r = 2.8;
          pl.i = 0.72;
          pl.col = eb.col ? hexColor(eb.col) : warnColor;
          sorted.push(pl);
        }
      }
    }
  }

  // A waiting wayside visitor's warm lantern (render/wayside-view.js)
  const waysideLight = renderer.waysideView?.lightFor(world);
  if (waysideLight) sorted.push(waysideLight);
  // the lit lanterns of a land goal (render/wayside-view.js)
  renderer.waysideView?.goalLights(world, sorted);
  // Lantern Camp's campfire on the home screen (render/camp-view.js)
  if (!world) renderer.campView?.lights(sorted);

  sorted.sort(flashOrder);

  const lights = renderer.scene.pointLights;
  renderer.muzzle = Math.max(0, (renderer.muzzle || 0) - dt * 14);

  // Slot 0: dedicated warm flickering hero guiding-lantern (brightens during dash & Fire Burst charge!)
  if (player && player.alive) {
    const flicker = 0.92 + 0.08 * Math.sin(renderer.time * 9.5) + 0.05 * Math.sin(renderer.time * 17.3);
    const dashBoost = player.dashT > 0 ? 0.52 : 0;
    const novaBoost = player.fireBurst >= 100 ? 0.38 : 0;
    const muzzleMix = Math.min(0.45, (renderer.muzzle || 0) * 0.45);
    const lc = renderer._heroLanternCol;
    lights[0].x = player.x;
    lights[0].y = 1.1;
    lights[0].z = player.y;
    lights[0].r = lc.r * (1 - muzzleMix) + renderer._muzzleCol.r * muzzleMix;
    lights[0].g = lc.g * (1 - muzzleMix) + renderer._muzzleCol.g * muzzleMix;
    lights[0].b = lc.b * (1 - muzzleMix) + renderer._muzzleCol.b * muzzleMix;
    lights[0].radius = 5.6 + dashBoost * 3.0 + novaBoost * 2.4;
    lights[0].intensity = (0.8 + dashBoost + novaBoost + (renderer.muzzle || 0) * 0.35) * flicker;
  } else if (!world) {
    // Cozy warm lantern accent on Home menu hero pedestal
    const flicker = 0.94 + 0.06 * Math.sin(renderer.time * 8.5);
    lights[0].x = 0.4;
    lights[0].y = 1.1;
    lights[0].z = -0.35;
    lights[0].r = renderer._heroLanternCol.r;
    lights[0].g = renderer._heroLanternCol.g;
    lights[0].b = renderer._heroLanternCol.b;
    lights[0].radius = 6.4;
    lights[0].intensity = 0.92 * flicker;
  } else {
    lights[0].intensity = 0;
  }

  // Slots 1..15: the strongest combat flashes, boss core and major projectiles first, then the glowing cover props
  // nearest the camera as real lights (lanterns, braziers, crystals light the Keeper and enemies walking past).
  // The low-power steps (engine/post-pipeline.js) trim how many extra lights the shaders loop over.
  const power = renderer.engine?.powerLevel || 0;
  const budget = Math.min(lights.length - 1, LIGHT_BUDGET[Math.min(power, LIGHT_BUDGET.length - 1)]);
  let used = 0;
  for (; used < budget && used < sorted.length; used++) {
    const f = sorted[used];
    const slot = lights[used + 1];
    slot.x = f.x;
    slot.y = f.y ?? 1.15;
    slot.z = f.z;
    slot.r = f.col.r;
    slot.g = f.col.g;
    slot.b = f.col.b;
    slot.radius = Math.max(2.5, f.r * 2.0);
    slot.intensity = Math.min(1.5, f.i * 1.05);
  }
  used += propLights(renderer, world, lights, used + 1, budget - used, power);
  for (let i = used + 1; i < lights.length; i++) lights[i].intensity = 0;

  renderer.scene.darkness = renderer.rlDarkK || 0;
  updateOcclusionTargets(renderer, world);

  // Slowly turn the biome's directional sun/moon azimuth over time so cast shadows gently sweep across the arena.
  const biomeId = renderer.biome?.id;
  const look = biomeId && GLAZES[biomeId];
  if (look) {
    const t = renderer.time || 0;
    const sweep = Math.sin(t * 0.085) * 0.54;
    const cs = Math.cos(sweep);
    const sn = Math.sin(sweep);
    const bx = look.sunDir[0];
    const by = look.sunDir[1];
    const bz = look.sunDir[2];
    const elev = Math.max(0.42, by + Math.cos(t * 0.055) * 0.05);
    renderer.scene.sunDir.set(bx * cs - bz * sn, elev, bx * sn + bz * cs).normalize();

    if (biomeId === "blossomMeadow") {
      // Spring sunshine: the light warms and dims a touch as small clouds sail past (slow, never a flicker).
      const drift = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.sin(t * 0.083 + 1.3);
      renderer.scene.sunIntensity = look.sunI * (0.94 + drift * 0.08);
    } else if (biomeId === "emberHill") {
      // Subtle breathing volcanic hearth glow synced to the outer molten moat.
      const magmaBreath = 0.5 + 0.5 * Math.sin(t * 1.65);
      renderer.scene.fillIntensity = look.fill[1] + magmaBreath * 0.1;
    }
  }
}
