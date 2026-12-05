// The wayside visitors in the arena (core/wayside.js): a tinker's cart with a lantern, a little wishing shrine with a
// glowing crystal, and a floating lantern sprite. Each stands in a warm pool of light with a slow golden ring on the
// ground, so they read from across the arena; the light itself is added in render/lighting.js.
import { mergeGeometries, torus } from "../engine/geometry.js";
import { worldMaterial, emissiveMaterial } from "./materials.js";
import {
  part,
  G_BEV,
  G_BOX,
  G_CYL8,
  G_CONE6,
  G_OCT,
  G_SPH,
  G_DOME,
  G_LANTERN,
  BRASS,
  IVORY,
  LEATHER,
  PARCHMENT,
  IRON,
} from "./models/kit.js";

const WOOD = 0x8a5a36;
const STONE = 0xa89c8a;
const CANVAS = 0xd9c39a;

function cartGeometry() {
  const wheel = torus(0.42, 0.07, 5, 14);
  return mergeGeometries([
    // the bed, its sides and the arched canvas roof
    part(G_BEV, WOOD, { y: 0.62, sx: 1.7, sy: 0.18, sz: 1.0 }),
    part(G_BEV, WOOD, { y: 0.86, z: 0.48, sx: 1.7, sy: 0.32, sz: 0.06 }),
    part(G_BEV, WOOD, { y: 0.86, z: -0.48, sx: 1.7, sy: 0.32, sz: 0.06 }),
    part(G_DOME, CANVAS, { y: 0.98, rz: 0, sx: 1.7, sy: 0.9, sz: 1.02 }),
    part(wheel, LEATHER, { x: -0.5, y: 0.42, z: 0.56 }),
    part(wheel, LEATHER, { x: 0.5, y: 0.42, z: 0.56 }),
    part(wheel, LEATHER, { x: -0.5, y: 0.42, z: -0.56 }),
    part(wheel, LEATHER, { x: 0.5, y: 0.42, z: -0.56 }),
    part(G_CYL8, IRON, { x: 0, y: 0.42, rx: Math.PI / 2, sx: 0.06, sy: 1.2, sz: 0.06 }),
    // shafts, a hanging lantern pole and a few trinkets dangling from the roof edge
    part(G_BOX, WOOD, { x: 1.25, y: 0.55, z: 0.3, sx: 0.9, sy: 0.05, sz: 0.05 }),
    part(G_BOX, WOOD, { x: 1.25, y: 0.55, z: -0.3, sx: 0.9, sy: 0.05, sz: 0.05 }),
    part(G_CYL8, WOOD, { x: -0.95, y: 1.4, sx: 0.06, sy: 1.6, sz: 0.06 }),
    part(G_BOX, WOOD, { x: -0.82, y: 2.16, sx: 0.32, sy: 0.05, sz: 0.05 }),
    part(G_OCT, BRASS, { x: 0.3, y: 1.0, z: 0.56, sx: 0.12, sy: 0.18, sz: 0.12 }),
    part(G_SPH, 0x8cc6e2, { x: 0.0, y: 0.96, z: 0.57, sx: 0.12, sy: 0.12, sz: 0.12 }),
    part(G_OCT, 0xe58fb0, { x: -0.3, y: 1.02, z: 0.56, sx: 0.12, sy: 0.18, sz: 0.12 }),
  ]);
}

function shrineGeometry() {
  return mergeGeometries([
    part(G_CYL8, STONE, { y: 0.1, sx: 1.5, sy: 0.2, sz: 1.5 }),
    part(G_BEV, STONE, { y: 0.32, sx: 1.1, sy: 0.24, sz: 1.1 }),
    part(G_BEV, STONE, { x: -0.38, y: 1.0, sx: 0.18, sy: 1.2, sz: 0.18 }),
    part(G_BEV, STONE, { x: 0.38, y: 1.0, sx: 0.18, sy: 1.2, sz: 0.18 }),
    part(G_CONE6, 0x7d6a58, { y: 1.86, sx: 1.5, sy: 0.6, sz: 1.2 }),
    part(G_CYL8, BRASS, { y: 0.5, sx: 0.36, sy: 0.08, sz: 0.36 }),
    part(G_CYL8, PARCHMENT, { x: 0.26, y: 1.6, sx: 0.04, sy: 0.3, sz: 0.04 }),
    part(G_CYL8, PARCHMENT, { x: -0.26, y: 1.55, sx: 0.04, sy: 0.24, sz: 0.04 }),
  ]);
}

function lanternGeometry() {
  return mergeGeometries([part(G_LANTERN, IVORY, { sx: 0.36, sy: 0.4, sz: 0.36 })]);
}

export class WaysideView {
  constructor(renderer, Pool) {
    this.r = renderer;
    const lit = (surface) => worldMaterial({ color: 0xffffff, surface, vertexColors: true });
    this.cart = new Pool(cartGeometry(), lit("wood"), 1);
    this.shrine = new Pool(shrineGeometry(), lit("stone"), 1);
    this.lamp = new Pool(lanternGeometry(), emissiveMaterial({ color: 0xffd98a, emissiveIntensity: 1.25 }), 2);
    // the glowing crystal of the shrine and the body of the sprite
    this.glow = new Pool(G_OCT, emissiveMaterial({ color: 0xffffff, emissiveIntensity: 1.3 }), 5);
    this.list = [this.cart, this.shrine, this.lamp, this.glow];
    for (const pool of this.list) {
      pool.mesh.castShadow = true;
      renderer.scene.add(pool.mesh);
    }
    this.t = 0;
    this.light = { x: 0, y: 1.6, z: 0, r: 2.7, i: 0.9, col: { r: 1, g: 0.82, b: 0.5 } };
  }

  // The visitor's warm light, for render/lighting.js (null when nobody waits)
  lightFor(world) {
    const w = world?.state === "wayside" ? world.wayside : null;
    if (!w) return null;
    const l = this.light;
    l.x = w.x;
    l.z = w.y;
    l.y = w.kind === "sprite" ? 1.4 : 1.8;
    l.i = 0.95 + 0.08 * Math.sin(this.t * 7.3) + 0.05 * Math.sin(this.t * 13.1);
    l.r = 2.7;
    return l;
  }

  frame(dt, world) {
    for (const pool of this.list) pool.begin();
    const w = world?.state === "wayside" ? world.wayside : null;
    if (w) {
      this.t += dt;
      const r = this.r,
        t = this.t,
        // rises out of the ground over the first moment so the visitor arrives rather than pops in
        rise = Math.min(1, world.stateT / 0.6),
        ease = 1 - (1 - rise) ** 3,
        face = Math.atan2(world.player.y - w.y, world.player.x - w.x);
      if (w.kind === "tinker") {
        this.cart.col(this.cart.y(w.x, (ease - 1) * 1.2, w.y, -face + Math.PI / 2, 1), 1, 1, 1);
        const lx = w.x + Math.cos(face + Math.PI / 2) * -0.82,
          lz = w.y + Math.sin(face + Math.PI / 2) * -0.82;
        this.lamp.col(this.lamp.y(lx, 1.86 + Math.sin(t * 2) * 0.03, lz, t * 0.4, ease), 1, 1, 1);
      } else if (w.kind === "shrine") {
        this.shrine.col(this.shrine.y(w.x, (ease - 1) * 1.2, w.y, -face + Math.PI / 2, 1), 1, 1, 1);
        const idx = this.glow.yr(w.x, 1.08 + Math.sin(t * 1.6) * 0.06, w.y, t * 0.9, 0.34, 0.5, 0.34, 0, 0);
        this.glow.colHex(idx, 0xa8e8ff, 1.2 * ease);
      } else {
        const bob = Math.sin(t * 2.2) * 0.18;
        const idx = this.glow.yr(w.x, 1.5 + bob, w.y, t * 1.4, 0.9 * ease, 1.1 * ease, 0.9 * ease, 0, 0);
        this.glow.colHex(idx, 0xffd27a, 1.5);
        // three little motes circle the sprite like moths round a lamp
        for (let k = 0; k < 3; k++) {
          const a = t * 1.7 + (k * Math.PI * 2) / 3,
            m = this.glow.yr(
              w.x + Math.cos(a) * 0.9,
              1.4 + bob + Math.sin(t * 3 + k) * 0.25,
              w.y + Math.sin(a) * 0.9,
              a,
              0.22 * ease,
              0.22 * ease,
              0.22 * ease,
              0,
              0,
            );
          this.glow.colHex(m, 0xfff0c0, 1.3);
        }
        this.lamp.col(this.lamp.y(w.x, 0.55 + bob * 0.6, w.y, -t, 0.9 * ease), 1, 1, 1);
        if (Math.random() < dt * 14)
          r.emit(
            w.x,
            1.3 + bob,
            w.y,
            (Math.random() - 0.5) * 0.6,
            0.5,
            (Math.random() - 0.5) * 0.6,
            1.1,
            0.07,
            0xffd98a,
            {
              spark: true,
              drag: 1.4,
            },
          );
      }
      // a slow golden ring on the ground and a soft halo, brighter while the Keeper is near
      const near = Math.hypot(world.player.x - w.x, world.player.y - w.y);
      const pull = Math.max(0, 1 - near / 7);
      r.ringPool.colHex(
        r.ringPool.y(w.x, 0.05, w.y, t * 0.5, 1.6 + Math.sin(t * 2) * 0.08),
        0xffcf7a,
        0.5 + 0.4 * pull,
      );
      r.ringPool.colHex(r.ringPool.y(w.x, 0.05, w.y, -t * 0.3, 2.3), 0xffcf7a, 0.18 + 0.2 * pull);
      if (Math.random() < dt * 5)
        r.emit(
          w.x + (Math.random() - 0.5) * 2.4,
          0.2,
          w.y + (Math.random() - 0.5) * 2.4,
          0,
          0.7,
          0,
          1.4,
          0.06,
          0xffe2a0,
          {
            spark: true,
            drag: 0.8,
          },
        );
    }
    for (const pool of this.list) pool.end();
  }
}
