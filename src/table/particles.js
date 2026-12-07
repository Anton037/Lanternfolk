// Little things in the air above the table: petals, snow, sparks, glow motes, dust and smoke. Each
// particle lives on the CPU (a card table never has more than a few hundred) and every frame the living
// ones are written as camera-facing quads into two dynamic meshes, one added as light (glows, sparks,
// stars) and one blended (petals, snow, dust, smoke). The shapes are drawn by the "particle" shader.
import { Geometry } from "../engine/mesh.js";
import { MeshNode, Material } from "../engine/scene-nodes.js";

export const SHAPE = { glow: 0, petal: 1, disk: 2, spark: 3, star: 4, puff: 5 };
const TAU = Math.PI * 2;

function pool(max, additive) {
  const geo = new Geometry(
    new Float32Array(max * 12),
    new Float32Array(max * 12),
    new Float32Array(max * 8),
    (() => {
      const idx = new Uint16Array(max * 6);
      for (let i = 0; i < max; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
      return idx;
    })(),
    new Float32Array(max * 12),
  );
  geo.dynamic = true;
  geo.drawCount = 0;
  geo.usedVertices = 0;
  // uv corners never change
  for (let i = 0; i < max; i++) geo.uvs.set([0, 0, 1, 0, 1, 1, 0, 1], i * 8);
  const mat = new Material({
    shader: "particle",
    transparent: true,
    additive,
    depthWrite: false,
    doubleSide: true,
    fog: !additive,
  });
  const mesh = new MeshNode(geo, mat);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.renderOrder = additive ? 9 : 8;
  return { geo, mesh, list: [], max };
}

const hexRgb = (c) => (Array.isArray(c) ? c : [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]);

export class Particles {
  constructor(parent, { max = 640 } = {}) {
    this.add = pool(max, true);
    this.blend = pool(max, false);
    parent.add(this.blend.mesh, this.add.mesh);
    this.quality = 1; // phones and slow frames thin every effect out
    this.time = 0;
  }

  /** How many of `n` to actually emit at the current quality (never fewer than one). */
  count(n) {
    return Math.max(1, Math.round(n * this.quality));
  }

  /**
   * One particle. o: {x,y,z, vx,vy,vz, life, size, grow, color, to (colour at the end), alpha, shape, add,
   * grav, drag, spin, flutter, stretch (sparks), floor (settle on the table), path ({x,y,z} end with
   * {cx,cy,cz} control: flies a curve), twinkle, soft, delay, bright (colour multiplier for glows), fadeIn (seconds:
   * mist and smoke swell in slowly instead of popping up)}
   */
  emit(o) {
    const P = o.add ? this.add : this.blend;
    if (P.list.length >= P.max) P.list.shift();
    // bright: light-giving particles may burn hotter than white, so the bloom catches them
    const k = o.bright ?? 1;
    const c0 = hexRgb(o.color ?? 0xffffff).map((v) => v * k);
    P.list.push({
      x: o.x || 0,
      y: o.y || 0,
      z: o.z || 0,
      x0: o.x || 0,
      y0: o.y || 0,
      z0: o.z || 0,
      vx: o.vx || 0,
      vy: o.vy || 0,
      vz: o.vz || 0,
      age: -(o.delay || 0),
      life: o.life || 1,
      size: o.size || 0.2,
      grow: o.grow || 0,
      c0,
      c1: o.to != null ? hexRgb(o.to).map((v) => v * k) : c0,
      alpha: o.alpha ?? 1,
      shape: o.shape ?? SHAPE.glow,
      grav: o.grav || 0,
      drag: o.drag ?? 1.5,
      rot: o.rot ?? Math.random() * TAU,
      spin: o.spin || 0,
      flip: Math.random() * TAU,
      flipRate: o.flutter ? 2 + Math.random() * 3 : 0,
      flutter: o.flutter || 0,
      stretch: o.stretch || 0,
      floor: o.floor ?? null,
      path: o.path || null,
      twinkle: o.twinkle || 0,
      soft: o.soft ?? 0.5,
      fadeIn: o.fadeIn || 0,
      ph: Math.random() * TAU,
      landed: false,
    });
  }

  clear() {
    this.add.list.length = 0;
    this.blend.list.length = 0;
  }

  update(dt, camera) {
    this.time += dt;
    const e = camera.matrixWorld.elements;
    const R = [e[0], e[1], e[2]],
      U = [e[4], e[5], e[6]],
      F = [e[8], e[9], e[10]];
    for (const P of [this.add, this.blend]) this.write(P, dt, R, U, F);
  }

  step(p, dt) {
    p.age += dt;
    if (p.age < 0) return true;
    if (p.age >= p.life) return false;
    const t = p.age / p.life;
    if (p.path) {
      // a curve from where it started, past the control point, to the end
      const k = t * t * (3 - 2 * t),
        a = (1 - k) * (1 - k),
        b = 2 * (1 - k) * k,
        c = k * k;
      p.x = a * p.x0 + b * p.path.cx + c * p.path.x;
      p.y = a * p.y0 + b * p.path.cy + c * p.path.y;
      p.z = a * p.z0 + b * p.path.cz + c * p.path.z;
      return true;
    }
    if (p.landed) return true;
    const d = Math.exp(-p.drag * dt);
    p.vx *= d;
    p.vz *= d;
    p.vy = p.vy * d - p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    if (p.flutter) {
      p.x += Math.sin(this.time * 2.3 + p.ph) * p.flutter * dt;
      p.z += Math.cos(this.time * 1.7 + p.ph) * p.flutter * 0.6 * dt;
    }
    p.rot += p.spin * dt;
    p.flip += p.flipRate * dt;
    if (p.floor != null && p.y <= p.floor) {
      // settles on the cloth and lies there until it fades
      p.y = p.floor;
      p.landed = true;
      p.flip = Math.PI / 2;
      p.vx = p.vy = p.vz = 0;
    }
    return true;
  }

  write(P, dt, R, U, F) {
    const pos = P.geo.positions,
      nor = P.geo.normals,
      col = P.geo.colors;
    let n = 0;
    const keep = [];
    for (const p of P.list) {
      if (!this.step(p, dt)) continue;
      keep.push(p);
      if (p.age < 0) continue;
      const t = p.age / p.life;
      // fade in fast (or as slowly as asked), out slow; twinkling things pulse
      let a = p.alpha * Math.min(1, p.age / Math.max(p.fadeIn, Math.min(0.08, p.life * 0.15))) * (1 - t) ** 1.3;
      if (p.twinkle) a *= 0.55 + 0.45 * Math.sin(this.time * p.twinkle + p.ph);
      if (a <= 0.003) continue;
      const s = p.size * (1 + p.grow * t);
      let ax, ay, az, bx, by, bz;
      if (p.stretch && !p.landed) {
        // a spark: long along its motion as seen on screen
        let vx = p.vx,
          vy = p.vy,
          vz = p.vz;
        const vf = vx * F[0] + vy * F[1] + vz * F[2];
        vx -= vf * F[0];
        vy -= vf * F[1];
        vz -= vf * F[2];
        const sp = Math.hypot(vx, vy, vz) || 1e-4;
        const len = s * (1 + Math.min(4, sp * p.stretch));
        ax = (vx / sp) * len;
        ay = (vy / sp) * len;
        az = (vz / sp) * len;
        // width: across the motion, in the screen plane
        bx = (F[1] * vz - F[2] * vy) / sp;
        by = (F[2] * vx - F[0] * vz) / sp;
        bz = (F[0] * vy - F[1] * vx) / sp;
        const wl = Math.hypot(bx, by, bz) || 1;
        bx = (bx / wl) * s * 0.5;
        by = (by / wl) * s * 0.5;
        bz = (bz / wl) * s * 0.5;
      } else if (p.landed) {
        // lying flat on the table
        const c = Math.cos(p.rot),
          si = Math.sin(p.rot);
        ax = c * s;
        ay = 0;
        az = si * s;
        bx = -si * s;
        by = 0;
        bz = c * s;
      } else {
        const c = Math.cos(p.rot),
          si = Math.sin(p.rot);
        // tumbling petals and flakes turn edge-on now and then
        const fl = p.flipRate ? 0.25 + 0.75 * Math.abs(Math.cos(p.flip)) : 1;
        ax = (R[0] * c + U[0] * si) * s * fl;
        ay = (R[1] * c + U[1] * si) * s * fl;
        az = (R[2] * c + U[2] * si) * s * fl;
        bx = (U[0] * c - R[0] * si) * s;
        by = (U[1] * c - R[1] * si) * s;
        bz = (U[2] * c - R[2] * si) * s;
      }
      const o = n * 12;
      pos[o] = p.x - ax - bx;
      pos[o + 1] = p.y - ay - by;
      pos[o + 2] = p.z - az - bz;
      pos[o + 3] = p.x + ax - bx;
      pos[o + 4] = p.y + ay - by;
      pos[o + 5] = p.z + az - bz;
      pos[o + 6] = p.x + ax + bx;
      pos[o + 7] = p.y + ay + by;
      pos[o + 8] = p.z + az + bz;
      pos[o + 9] = p.x - ax + bx;
      pos[o + 10] = p.y - ay + by;
      pos[o + 11] = p.z - az + bz;
      const r = p.c0[0] + (p.c1[0] - p.c0[0]) * t,
        g = p.c0[1] + (p.c1[1] - p.c0[1]) * t,
        b = p.c0[2] + (p.c1[2] - p.c0[2]) * t;
      for (let v = 0; v < 4; v++) {
        col[o + v * 3] = r;
        col[o + v * 3 + 1] = g;
        col[o + v * 3 + 2] = b;
        nor[o + v * 3] = a;
        nor[o + v * 3 + 1] = p.shape;
        nor[o + v * 3 + 2] = p.soft;
      }
      n++;
    }
    P.list = keep;
    P.geo.usedVertices = n * 4;
    P.geo.drawCount = n * 6;
    P.mesh.visible = n > 0;
    if (n) P.geo.version++;
  }
}
