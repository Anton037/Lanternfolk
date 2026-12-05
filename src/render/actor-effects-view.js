// Source-aware arrivals, teleports, motion and attack release effects on custom WebGL2 engine.

import { BOSS_EFFECTS, ENEMY_EFFECTS } from "../data/combat-effects.js";
import { enemyDefs } from "../data/enemies.js";
import { hexColor } from "./materials.js";

const SAND = hexColor(0xdcc494);
const ASH = hexColor(0x786c60);
const SOIL = hexColor(0x8a6d4f);
const ICE = hexColor(0xcaf6ff);
const SHELL = hexColor(0xd8dbc8);
const EVENTS = new Set(["pop", "blink", "blinkWarn", "hatch", "lob", "thud", "phase", "enrage", "eshot"]);

export class ActorEffectsView {
  constructor(renderer) {
    this.r = renderer;
  }
  consume(ev, shake, world) {
    if (!EVENTS.has(ev.k)) return false;
    const r = this.r;
    const source = ev.src || ev.boss || ev.id || ev.type;
    const boss = BOSS_EFFECTS[source];
    const color = hexColor(ev.phase ? 0xc581ff : boss?.color || enemyDefs[source]?.color || 0xb6bfc0);
    const accent = hexColor(boss?.accent || 0xd3dedd);
    const motion = ENEMY_EFFECTS[source]?.motion;

    switch (ev.k) {
      case "eshot": {
        const identity = boss || ENEMY_EFFECTS[source];
        const angle =
          world?.boss?.type === source
            ? world.boss.face
            : Math.atan2((world?.player.y || 0) - ev.y, (world?.player.x || 0) - ev.x);
        const reach = identity?.reach ?? 0.45;
        const height = identity?.height || 1;
        const origins = ev.muzzles ?? [
          { x: ev.x + Math.cos(angle) * reach, y: ev.y + Math.sin(angle) * reach, height },
        ];
        for (const muzzle of origins) {
          r.burst(muzzle.x, muzzle.y, muzzle.height, boss ? 5 : 2, 2.2, color, 0.15, 0.09, {
            spark: source !== "mossQueen" && source !== "hiveBalloon",
            drag: 5,
          });
          if (boss) r.flash(muzzle.x, muzzle.y, 1.6, 0.28, color, 12);
        }
        return true;
      }
      case "pop":
        r.burst(ev.x, ev.y, 0.75, 4, 2.2, ev.frost ? ICE : color, 0.16, 0.11, {
          spark: source === "iceCrystal" || source === "sandDragon",
          drag: 5,
        });
        return true;
      case "blinkWarn": {
        const isBurrow = source === "burrowMole" || source === "sandDragon";
        r.ring(ev.x, ev.y, isBurrow ? 0.35 : 1.5, isBurrow ? 1.85 : 0.35, isBurrow ? SAND : color, 0.48, 0.06);
        r.burst(ev.x, ev.y, isBurrow ? 0.15 : 0.65, 6, 2.6, isBurrow ? SOIL : accent, 0.35, 0.13, {
          spark: !isBurrow,
          up: isBurrow ? 1.8 : 1.1,
          drag: 3,
        });
        if (ev.fx != null && ev.fy != null) {
          r.line(ev.fx, ev.fy, ev.x, ev.y, color, 0.45, 0.045, 0.55, 0.08);
          r.ring(ev.fx, ev.fy, 0.9, 0.2, accent, 0.35, 0.06);
        }
        return true;
      }
      case "blink": {
        if (ev.leap || motion === "leap") {
          r.burst(ev.x, ev.y, 0.15, 11, 3.8, hexColor(0x657660), 0.34, 0.19, { up: 1.4, drag: 3 });
          r.debrisBurst(ev.x, ev.y, 0.12, 4, hexColor(0x60584b), 0.08, 2.4);
        } else if (ev.burrow || source === "burrowMole") {
          r.burst(ev.x, ev.y, 0.18, 12, 4.2, SOIL, 0.42, 0.2, { up: 2.2, grav: 5.5, drag: 2.2 });
          r.debrisBurst(ev.x, ev.y, 0.15, 5, SOIL, 0.09, 2.8);
          r.ring(ev.x, ev.y, 0.25, 1.65, SAND, 0.32, 0.05);
        } else if (source === "sandDragon") {
          r.smokeView.emit(ev.x, 0.25, ev.y, 1.35, 0xc2ab84, 0.65);
          r.burst(ev.x, ev.y, 0.3, 16, 5.2, SAND, 0.55, 0.22, { up: 2, drag: 2 });
          r.burst(ev.x, ev.y, 0.6, 10, 5, accent, 0.35, 0.11, { spark: true, grav: 7 });
          r.ring(ev.x, ev.y, 0.3, 2.7, color, 0.28);
          if (ev.fx != null && ev.fy != null) {
            const steps = 6;
            for (let i = 1; i < steps; i++) {
              const t = i / steps;
              r.burst(ev.fx + (ev.x - ev.fx) * t, ev.fy + (ev.y - ev.fy) * t, 0.15, 4, 2.4, SAND, 0.45, 0.18, {
                up: 1.4,
                drag: 2.5,
              });
            }
          }
        } else {
          const height = ev.small ? 0.9 : 1.8;
          const count = ev.small ? 12 : 22;
          r.burst(ev.x, ev.y, height, count, 5.4, color, 0.34, 0.16, { up: 1, drag: 3.5, spark: true });
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3;
            r.line(
              ev.x - Math.cos(a),
              ev.y - Math.sin(a),
              ev.x + Math.cos(a),
              ev.y + Math.sin(a),
              accent,
              0.24,
              0.048,
              height,
              0.12,
            );
          }
          r.ring(ev.x, ev.y, ev.in ? 0.25 : 1.15, ev.in ? (ev.small ? 1.55 : 2.8) : 0.25, color, 0.32, 0.08);
          if (ev.in) r.flash(ev.x, ev.y, ev.small ? 2.4 : 4.2, ev.small ? 0.55 : 0.95, color, 8);
          // Connect departure -> arrival with a vivid warp streak and breadcrumb sparks so teleports never look like despawns!
          if (ev.fx != null && ev.fy != null) {
            r.line(ev.fx, ev.fy, ev.x, ev.y, accent, 0.34, ev.small ? 0.075 : 0.12, height * 0.72, 0.06);
            r.line(ev.fx, ev.fy, ev.x, ev.y, color, 0.42, ev.small ? 0.045 : 0.07, height * 0.5, 0.1);
            const steps = ev.small ? 4 : 7;
            for (let i = 1; i < steps; i++) {
              const t = i / steps;
              r.burst(
                ev.fx + (ev.x - ev.fx) * t,
                ev.fy + (ev.y - ev.fy) * t,
                height * 0.65,
                2,
                1.8,
                i % 2 ? accent : color,
                0.32,
                0.12,
                { spark: true, drag: 3 },
              );
            }
          }
        }
        return true;
      }
      case "hatch": {
        const summon = boss?.summon || "mossHelpers";
        const big = ev.big ? 1.7 : 1;
        if (summon === "ember") {
          r.smokeView.emit(ev.x, 0.3, ev.y, 0.95 * big, 0x625f58, 0.65);
          r.burst(ev.x, ev.y, 0.35, Math.round(9 * big), 3.2, color, 0.6, 0.13, { up: 5, grav: 3, spark: true });
          r.debrisBurst(ev.x, ev.y, 0.25, 4, ASH, 0.1, 3);
          for (let i = 0; i < 3; i++) {
            const a = (i * Math.PI * 2) / 3;
            r.line(ev.x, ev.y, ev.x + Math.cos(a) * big, ev.y + Math.sin(a) * big, color, 0.3, 0.055, 0.05, 0.14);
          }
        } else if (summon === "rift" || summon === "blossomMeadow" || summon === "frost") {
          r.burst(ev.x, ev.y, 0.8, Math.round(10 * big), 4, color, 0.5, 0.16, { up: 3, drag: 2, spark: true });
          r.ring(ev.x, ev.y, 0.2, 1.8 * big, color, 0.35);
          r.ring(ev.x, ev.y, 0.4, 1.2 * big, accent, 0.24, 0.25);
        } else {
          const bloom = hexColor(0x54ffc8);
          r.burst(ev.x, ev.y, 1, Math.round(7 * big), 3, bloom, 0.6, 0.16, { up: 1.5, grav: 4, drag: 2 });
          r.ring(ev.x, ev.y, 0.2, 1.3 * big, bloom, 0.3);
          r.debrisBurst(ev.x, ev.y, 0.5, ev.big ? 5 : 2, SHELL, 0.09, 3);
        }
        return true;
      }
      case "lob": {
        const cold = ev.frost;
        r.burst(ev.x, ev.y, 1.35, 6, 2.5, cold ? ICE : color, 0.3, 0.12, { up: 3, drag: 4, spark: !!cold });
        r.flash(ev.x, ev.y, 1.8, 0.42, cold ? ICE : color, 9);
        return true;
      }
      case "thud":
        r.addShake((ev.big ? 0.35 : 0.12) * shake);
        if (ev.big) r.addShockwave?.(ev.x, ev.y, 0.006, 4.5, 0.5);
        r.ring(ev.x, ev.y, 0.4, ev.big ? 3.2 : 1.5, color, 0.25);
        r.burst(ev.x, ev.y, 0.15, ev.big ? 12 : 5, 3, source === "sandDragon" ? SAND : ASH, 0.35, 0.18, {
          up: 1,
          drag: 3,
        });
        return true;
      case "phase":
      case "enrage":
        r.ring(ev.x, ev.y, 1, 7.2, color, 0.52);
        r.burst(ev.x, ev.y, 1.2, 16, 4.5, accent, 0.55, 0.15, { up: 3, drag: 2, spark: true });
        r.flash(ev.x, ev.y, 5.5, 1.2, accent, 4);
        r.addShake(0.4 * shake);
        r.addShockwave?.(ev.x, ev.y, 0.009, 8, 0.7);
        return true;
      default:
        return false;
    }
  }
}
