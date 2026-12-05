// Boss arenas react to the fight: once a Guardian reaches phase 2 (and more so in phase 3) its biome stirs with
// its own weather. Blossom Meadow catches a soft spring shower, Snow Ridge blows into a blizzard, Ember Hill's
// cracks spit lava, Moss Bog's pools breathe spores, Star Hall rains falling stars and Sun Dunes sends sand gusts.
// All of it is cosmetic (Math.random is fine here) and kept sparse so it never competes with attack warnings.
import { hexColor } from "./materials.js";
import { clamp, dampFactor } from "../core/util.js";
import { soundCue } from "../audio/cues.js";

const C = {
  rain: hexColor(0x9ab8d4),
  petal: hexColor(0xffc8da),
  snow: hexColor(0xf2fbff),
  lava: hexColor(0xff6a2a),
  lavaHot: hexColor(0xffc070),
  spore: hexColor(0x9cf0b0),
  sporeGold: hexColor(0xffe484),
  star: hexColor(0xffe8b0),
  starTint: hexColor(0xd6a8ff),
  sand: hexColor(0xe2b878),
};

// Seconds between events at phase 2 and phase 3.
const INTERVAL = {
  blossomMeadow: [0.1, 0.05],
  snowRidge: [0.12, 0.06],
  emberHill: [2.6, 1.3],
  mossBog: [2.2, 1.1],
  starHall: [1.6, 0.8],
  sunDunes: [5.5, 3.2],
};

export function bossArenaLevel(world) {
  const boss = world?.boss;
  if (!boss || boss.dead || world.state !== "fight") return 0;
  const phase = boss.phaseN || 1;
  return phase >= 3 ? 1 : phase >= 2 ? 0.5 : 0;
}

export function updateBossArena(renderer, dt, world, menu) {
  const st = (renderer.bossArena ||= { k: 0, t: 0, gust: 0 });
  const want = menu ? 0 : bossArenaLevel(world);
  st.k += (want - st.k) * dampFactor(want > st.k ? 1.2 : 2.5, dt);
  if (st.k < 0.05 || !(dt > 0) || dt > 0.25 || !renderer.motion) return;
  const id = renderer.biome?.id;
  const gap = INTERVAL[id];
  if (!gap) return;
  st.t -= dt;
  if (st.t > 0) return;
  const hot = clamp((st.k - 0.5) * 2, 0, 1);
  const base = gap[0] + (gap[1] - gap[0]) * hot;
  st.t = base * (0.6 + Math.random() * 0.8);
  const W = world.arena.W,
    H = world.arena.H;
  const px = world.player.x,
    pz = world.player.y;
  // A spot on screen but away from the player, so effects frame the fight instead of covering it.
  const spot = (minDist) => {
    for (let i = 0; i < 6; i++) {
      const x = renderer.camX + (Math.random() - 0.5) * 26;
      const z = renderer.camZ + (Math.random() - 0.5) * 18;
      if (Math.abs(x) < W - 0.5 && Math.abs(z) < H - 0.5 && Math.hypot(x - px, z - pz) > minDist) return [x, z];
    }
    return null;
  };
  switch (id) {
    case "blossomMeadow": {
      // Spring shower: thin rain streaks slanting across the view, heavier in phase 3, and now and then a wet petal
      // shaken loose from the trees.
      const n = 2 + Math.round(hot * 3);
      for (let i = 0; i < n; i++)
        renderer.emit(
          renderer.camX + (Math.random() - 0.5) * 30 - 1.2,
          6.5 + Math.random() * 1.5,
          renderer.camZ + (Math.random() - 0.5) * 22 - 0.4,
          1.4,
          -9.5,
          0.5,
          0.72,
          0.05,
          C.rain,
          { ambient: true, spark: true, drag: 0 },
        );
      if (Math.random() < 0.08) {
        const at = spot(4);
        if (at)
          renderer.emit(at[0], 3.5, at[1], 1.2, -0.9, 0.4, 2.6, 0.1, C.petal, { ambient: true, drag: 0.4 });
      }
      break;
    }
    case "snowRidge": {
      // Blizzard: extra wind-driven snow streaking across the view, heavier in phase 3.
      const n = 1 + Math.round(hot * 2);
      for (let i = 0; i < n; i++) {
        const x = renderer.camX - 20 + Math.random() * 8,
          z = renderer.camZ + (Math.random() - 0.5) * 22;
        renderer.emit(
          x,
          1 + Math.random() * 4,
          z,
          5.5 + Math.random() * 3,
          -0.8,
          0.6,
          3.4,
          0.12 + Math.random() * 0.1,
          C.snow,
          {
            ambient: true,
            drag: 0.05,
          },
        );
      }
      break;
    }
    case "emberHill": {
      // Lava spits from the floor cracks: a short upward fountain of embers with a warm glow.
      const p = spot(4);
      if (!p) break;
      renderer.burst(p[0], p[1], 0.1, 6 + Math.round(hot * 6), 2.4, C.lava, 0.9, 0.12, {
        up: 5.5,
        grav: 7,
        spark: true,
      });
      renderer.burst(p[0], p[1], 0.1, 3, 1.2, C.lavaHot, 0.5, 0.1, { up: 3, spark: true });
      renderer.flash(p[0], p[1], 2.4, 0.8, C.lava, 3.5, 0.4);
      soundCue("lavaSpit", p[0], p[1]);
      break;
    }
    case "mossBog": {
      // The bog breathes: a slow column of spores and a few fireflies rise from a pool.
      const p = spot(4);
      if (!p) break;
      for (let i = 0; i < 5 + Math.round(hot * 4); i++) {
        renderer.emit(
          p[0] + (Math.random() - 0.5) * 1.2,
          0.2,
          p[1] + (Math.random() - 0.5) * 1.2,
          (Math.random() - 0.5) * 0.3,
          0.5 + Math.random() * 0.6,
          (Math.random() - 0.5) * 0.3,
          3,
          0.16 + Math.random() * 0.14,
          i % 3 ? C.spore : C.sporeGold,
          { ambient: true, spark: i % 3 === 0, drag: 0.4, grow: 1.4 },
        );
      }
      soundCue("sporeBreath", p[0], p[1]);
      break;
    }
    case "starHall": {
      // Falling stars streak down across the hall and wink out above the floor.
      const p = spot(3);
      if (!p) break;
      const dir = Math.random() < 0.5 ? -1 : 1;
      renderer.emit(
        p[0] - dir * 3,
        6.5,
        p[1] - 2,
        dir * 4.2,
        -5.2,
        2.2,
        1.1,
        0.18,
        Math.random() < 0.6 ? C.star : C.starTint,
        {
          spark: true,
          drag: 0,
        },
      );
      soundCue("fallingStar", p[0], p[1]);
      break;
    }
    case "sunDunes": {
      // Sand gust: a low band of grit sweeps across the arena on the wind.
      const z0 = renderer.camZ + (Math.random() - 0.5) * 12;
      for (let i = 0; i < 14 + Math.round(hot * 10); i++) {
        renderer.emit(
          renderer.camX - 18 + Math.random() * 6,
          0.15 + Math.random() * 1.4,
          z0 + (Math.random() - 0.5) * 5,
          7 + Math.random() * 3,
          0.15,
          (Math.random() - 0.5) * 0.6,
          3.2,
          0.22 + Math.random() * 0.2,
          C.sand,
          { ambient: true, drag: 0.08, grow: 1.5 },
        );
      }
      soundCue("sandGust", renderer.camX - 12, z0, hot);
      break;
    }
  }
}
