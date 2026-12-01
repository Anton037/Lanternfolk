// Runtime movement, cover collision, rays, and spawn clearance.
import { layoutBiomeSeedId } from "../data/content-ids.js";
import { FlowField } from "./spatial.js";
import { clamp } from "./util.js";
import { segmentHitsBox, rayBoxEntry, featureRadius, circlesClear } from "./arena-collision.js";

export const Arena = class {
  constructor(biome, layout) {
    this.biome = biome;
    let lay = layout || {
      key: layoutBiomeSeedId(biome.id) + ":classic",
      W: biome.W,
      H: biome.H,
      obstacles: biome.obstacles,
      deco: 0,
    };
    this.key = lay.key;
    this.director = lay.director || null;
    this.deco = lay.deco || 0;
    this.template = lay.template || "classic";
    this.W = lay.W;
    this.H = lay.H;
    this.obs = lay.obstacles.map((ob) => ({ ...ob }));
    let features = lay.features || {};
    this.ice = (features.ice || []).map((patch) => ({ ...patch }));
    this.portals = (features.portals || []).map((portal) => ({ ...portal }));
    this.acid = (features.acid || []).map((puddle) => ({ ...puddle }));
    // 3.53.0: the Sun Dunes' dust devils - the first hazards that move (World steps them)
    this.devils = (features.devils || []).map((devil) => ({ ...devil }));
    this.flow = new FlowField(this);
    this.coverRevision = 0;
  }
  rebuildCover() {
    this.coverRevision++;
    this.flow.rebuildObstacles();
  }
  inAcid(x, y) {
    for (let puddle of this.acid) {
      if (puddle.mine) continue;
      let dx = x - puddle.x,
        dy = y - puddle.y;
      if (dx * dx + dy * dy < puddle.r * puddle.r) return true;
    }
    return false;
  }
  onIce(x, y) {
    return !!this.iceAt(x, y);
  }
  iceAt(x, y) {
    for (let patch of this.ice) {
      let dx = x - patch.x,
        dy = y - patch.y;
      if (dx * dx + dy * dy < patch.r * patch.r) return patch;
    }
    return null;
  }
  blocked(x, y, pad = 0) {
    for (let ob of this.obs)
      if (ob.t === "c") {
        let dx = x - ob.x,
          dy = y - ob.y,
          rad = ob.r + pad;
        if (dx * dx + dy * dy < rad * rad) return true;
      } else if (Math.abs(x - ob.x) < ob.w + pad && Math.abs(y - ob.y) < ob.h + pad) return true;
    return false;
  }
  outside(x, y, pad = 0) {
    return x < -this.W + pad || x > this.W - pad || y < -this.H + pad || y > this.H - pad;
  }
  resolve(ent, rad) {
    let moved = false;
    for (let ob of this.obs)
      if (ob.t === "c") {
        let dx = ent.x - ob.x,
          dy = ent.y - ob.y,
          minDist = ob.r + rad,
          d2 = dx * dx + dy * dy;
        if (d2 < minDist * minDist) {
          if (d2 < 1e-10) {
            ent.x = ob.x + minDist;
            moved = true;
            continue;
          }
          let dist = Math.sqrt(d2);
          ent.x = ob.x + (dx / dist) * minDist;
          ent.y = ob.y + (dy / dist) * minDist;
          moved = true;
        }
      } else {
        let nearX = clamp(ent.x, ob.x - ob.w, ob.x + ob.w),
          nearY = clamp(ent.y, ob.y - ob.h, ob.y + ob.h),
          dx = ent.x - nearX,
          dy = ent.y - nearY,
          d2 = dx * dx + dy * dy;
        if (d2 < rad * rad) {
          if (d2 > 1e-8) {
            let dist = Math.sqrt(d2);
            ent.x = nearX + (dx / dist) * rad;
            ent.y = nearY + (dy / dist) * rad;
          } else {
            let overX = ob.w + rad - Math.abs(ent.x - ob.x),
              overY = ob.h + rad - Math.abs(ent.y - ob.y);
            if (overX < overY) {
              ent.x = ob.x + Math.sign(ent.x - ob.x || 1) * (ob.w + rad);
            } else {
              ent.y = ob.y + Math.sign(ent.y - ob.y || 1) * (ob.h + rad);
            }
          }
          moved = true;
        }
      }
    let maxX = this.W - rad,
      maxY = this.H - rad;
    if (ent.x < -maxX) {
      ent.x = -maxX;
      moved = true;
    } else {
      if (ent.x > maxX) {
        ent.x = maxX;
        moved = true;
      }
    }
    if (ent.y < -maxY) {
      ent.y = -maxY;
      moved = true;
    } else {
      if (ent.y > maxY) {
        ent.y = maxY;
        moved = true;
      }
    }
    return moved;
  }
  los(x0, y0, x1, y1, pad = 0) {
    for (let ob of this.obs)
      if (ob.t === "c") {
        let rad = ob.r + pad,
          dx = x1 - x0,
          dy = y1 - y0,
          len2 = dx * dx + dy * dy,
          along = len2 > 0 ? ((ob.x - x0) * dx + (ob.y - y0) * dy) / len2 : 0;
        along = clamp(along, 0, 1);
        let offX = x0 + dx * along - ob.x,
          offY = y0 + dy * along - ob.y;
        if (offX * offX + offY * offY < rad * rad) return false;
      } else if (
        segmentHitsBox(x0, y0, x1, y1, ob.x - ob.w - pad, ob.y - ob.h - pad, ob.x + ob.w + pad, ob.y + ob.h + pad)
      )
        return false;
    return true;
  }
  rayLen(x, y, angle, maxLen, ignoreCover = false) {
    // Analytic intersections cannot step over narrow cover or skip cover close to the muzzle.
    if (maxLen <= 0 || this.outside(x, y)) return 0;
    const dx = Math.cos(angle),
      dy = Math.sin(angle);
    let reach = maxLen;
    if (Math.abs(dx) > 1e-12) reach = Math.min(reach, ((dx > 0 ? this.W : -this.W) - x) / dx);
    if (Math.abs(dy) > 1e-12) reach = Math.min(reach, ((dy > 0 ? this.H : -this.H) - y) / dy);
    if (ignoreCover) return Math.max(0, reach);
    for (const ob of this.obs) {
      let hit;
      if (ob.t === "c") {
        const ox = x - ob.x,
          oy = y - ob.y,
          c = ox * ox + oy * oy - ob.r * ob.r,
          along = ox * dx + oy * dy,
          discriminant = along * along - c;
        if (c <= 0) return 0;
        if (discriminant < 0) continue;
        hit = -along - Math.sqrt(discriminant);
      } else {
        hit = rayBoxEntry(x, y, dx, dy, ob.x - ob.w, ob.y - ob.h, ob.x + ob.w, ob.y + ob.h);
      }
      if (hit >= 0 && hit < reach) reach = hit;
    }
    return Math.max(0, reach);
  }

  featureBlocked(x, y, pad = 0.35) {
    let near = (fx, fy, fr, margin = 0.55) => {
      let dx = x - fx,
        dy = y - fy,
        lim = fr + margin + pad;
      return dx * dx + dy * dy < lim * lim;
    };
    for (let patch of this.ice) if (near(patch.x, patch.y, patch.r, 0.45)) return true;
    for (const puddle of this.acid) if (near(puddle.x, puddle.y, featureRadius(puddle), 0.55)) return true;
    for (const devil of this.devils) if (!devil.dispersed && near(devil.x, devil.y, devil.r, 0.55)) return true;
    for (const portal of this.portals) {
      if (near(portal.ax, portal.ay, 1, 0.45) || near(portal.bx, portal.by, 1, 0.45)) return true;
      if (
        portal.next &&
        (near(portal.next.ax, portal.next.ay, 1, 0.45) || near(portal.next.bx, portal.next.by, 1, 0.45))
      )
        return true;
    }
    return false;
  }
  clearForPlacement(x, y, radius, reserved = []) {
    return (
      !this.outside(x, y, radius) &&
      !this.blocked(x, y, radius) &&
      !this.featureBlocked(x, y, radius) &&
      circlesClear(x, y, radius, reserved)
    );
  }
  nearbyPoint(x, y, radius, reach, reserved, turn = 0) {
    for (let i = 0; i < 36; i++) {
      const angle = turn + i * 2.399963;
      const distance = reach * Math.sqrt(i / 35);
      const px = x + Math.cos(angle) * distance;
      const py = y + Math.sin(angle) * distance;
      if (this.clearForPlacement(px, py, radius, reserved)) return { x: px, y: py };
    }
    return null;
  }
  freePoint(rng, x, y, minDist, rad = 1, reserved = []) {
    let best = null,
      bestScore = -1e9,
      far = null,
      farDist = -1;
    const inset = Math.max(1.5, rad + 0.4);
    for (let k = 0; k < 72; k++) {
      let px = rng.range(-this.W + inset, this.W - inset),
        py = rng.range(-this.H + inset, this.H - inset);
      if (!this.clearForPlacement(px, py, rad + 0.4, reserved)) continue;
      let dx = px - x,
        dy = py - y,
        d2 = dx * dx + dy * dy,
        dist = Math.sqrt(d2);
      if (dist > farDist) {
        farDist = dist;
        far = { x: px, y: py };
      }
      if (d2 < minDist * minDist) continue;
      let wallRoom = Math.min(this.W - Math.abs(px), this.H - Math.abs(py)),
        score = dist + Math.min(5, wallRoom) * 0.35 + rng.next() * 0.7;
      if (score > bestScore) {
        bestScore = score;
        best = { x: px, y: py };
      }
    }
    if (best) return best;
    // A bounded scan catches narrow gaps the random sample missed. Every fallback still needs clearance.
    for (let py = -this.H + inset; py <= this.H - inset; py += 2)
      for (let px = -this.W + inset; px <= this.W - inset; px += 2) {
        const dist = Math.hypot(px - x, py - y);
        if (dist <= farDist || !this.clearForPlacement(px, py, rad + 0.4, reserved)) continue;
        farDist = dist;
        far = { x: px, y: py };
      }
    return far;
  }
};

export { hitsObstacle } from "./arena-collision.js";
export {
  buildLayout,
  placeObstacles,
  mapTemplates,
  rlAddHazard250,
  rlPortalPair250,
  rlHazardRoom250,
} from "./layout-gen.js";
export { SpatialHash } from "./spatial.js";
