// The table's effects: what flies when folk strike, fall, light lamps or burn the Wick, the motes of Glow
// that drift into the dish at dawn, the fireflies of a won duel, and the quiet life in the air (lamplight
// dust, fireflies at night, Hush motes). Each land throws its own flecks: blossom petals in the Meadow,
// snow chips on the Ridge, paper scraps for the Keeper's own folk, and the whittled folk shed wood shavings
// and paint flecks when knocked. Short flashes light the cloth for real.
import { Particles, SHAPE } from "./particles.js";

const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export const FLECKS = {
  blossomMeadow: { colors: [0xff9ec4, 0xffb6d0, 0xf27aa8, 0xffd6e4], shape: SHAPE.petal, size: 0.13, spark: 0xffd27a },
  snowRidge: { colors: [0xffffff, 0xe6f2ff, 0xcfe4ff], shape: SHAPE.disk, size: 0.09, spark: 0xcfe8ff },
  neutral: { colors: [0xf6ead0, 0xefe0c0, 0xfff6e4], shape: SHAPE.petal, size: 0.1, spark: 0xffc870 },
};

// the pale heartwood of a fresh shaving, and the cheerful paints the folk are decorated with
const WOOD_CHIPS = [0xf0d2a8, 0xe2bc92, 0xd8ab78, 0xf6e2c2];
const PAINT_FLECKS = [0xd9583c, 0x3f78b8, 0xf2c040, 0xf6ead0, 0x5f8a4a];

export class TableFx {
  constructor(parent, lights, { quality = 1 } = {}) {
    this.p = new Particles(parent);
    this.p.quality = quality;
    this.lights = lights;
    this.flashes = [];
    this.land = "blossomMeadow";
    this.ambientT = 0;
    this.fireflyT = 0;
    this.mistT = 0;
  }

  setLand(land) {
    this.land = land;
    this.p.clear();
  }

  /** A short real light on the cloth (strikes, flares). */
  flash(x, y, z, color = 0xffc070, intensity = 2.2, radius = 4) {
    const l = this.lights.add({ x, y, z, color, radius, intensity: 0, priority: 2 });
    l.now = intensity;
    l.target = 0;
    l.fade = 10;
    this.flashes.push(l);
  }

  flecks(land, x, y, z, n, speed = 2.5, up = 2.4) {
    const F = FLECKS[land] || FLECKS.neutral;
    for (let i = 0; i < this.p.count(n); i++) {
      const a = Math.random() * Math.PI * 2,
        v = speed * (0.4 + Math.random() * 0.6);
      this.p.emit({
        x: x + rnd(0.2),
        y,
        z: z + rnd(0.2),
        vx: Math.cos(a) * v,
        vy: up * (0.5 + Math.random()),
        vz: Math.sin(a) * v,
        life: 1.6 + Math.random() * 1.2,
        size: F.size * 1.5 * (0.8 + Math.random() * 0.5),
        color: pick(F.colors),
        shape: F.shape,
        grav: 4.5,
        drag: 2.6,
        spin: rnd(4),
        flutter: 0.9,
        floor: 0.06,
        soft: 0.3,
      });
    }
  }

  /** Whittled toys shed wood: pale curled shavings and a few flecks of paint when they are knocked. */
  chips(x, y, z, n, speed = 2.2) {
    for (let i = 0; i < this.p.count(n); i++) {
      const a = Math.random() * Math.PI * 2,
        v = speed * (0.4 + Math.random() * 0.6),
        paint = Math.random() < 0.3;
      this.p.emit({
        x: x + rnd(0.15),
        y: y + rnd(0.15),
        z: z + rnd(0.15),
        vx: Math.cos(a) * v,
        vy: 1.6 + Math.random() * 1.8,
        vz: Math.sin(a) * v,
        life: 1.4 + Math.random(),
        size: paint ? 0.06 : 0.09 + Math.random() * 0.05,
        color: paint ? pick(PAINT_FLECKS) : pick(WOOD_CHIPS),
        shape: paint ? SHAPE.disk : SHAPE.petal,
        grav: 7,
        drag: 1.6,
        spin: rnd(9),
        flutter: paint ? 0 : 0.35,
        floor: 0.05,
        soft: 0.15,
      });
    }
  }

  sparks(x, y, z, n, color, speed = 6, dirZ = 0) {
    for (let i = 0; i < this.p.count(n); i++) {
      const a = Math.random() * Math.PI * 2,
        v = speed * (0.4 + Math.random() * 0.6);
      this.p.emit({
        add: true,
        x,
        y,
        z,
        vx: Math.cos(a) * v,
        vy: 1.5 + Math.random() * speed * 0.6,
        vz: Math.sin(a) * v + dirZ * v * 0.6,
        life: 0.35 + Math.random() * 0.3,
        size: 0.13 + Math.random() * 0.08,
        color,
        to: 0xff7a30,
        bright: 2.2,
        shape: SHAPE.spark,
        stretch: 0.35,
        grav: 9,
        drag: 3,
      });
    }
  }

  glowPop(x, y, z, color, size = 1.2, life = 0.22, alpha = 1) {
    this.p.emit({
      add: true,
      x,
      y,
      z,
      life,
      size: size * 0.6,
      grow: 1.2,
      color,
      alpha,
      bright: 2.4,
      shape: SHAPE.glow,
    });
  }

  puffs(x, y, z, n, color = 0xd8c8a8, { spread = 0.9, rise = 0.6, size = 0.35, alpha = 0.32, life = 0.9 } = {}) {
    for (let i = 0; i < this.p.count(n); i++) {
      const a = (i / n) * Math.PI * 2 + rnd(0.3);
      this.p.emit({
        x: x + Math.cos(a) * 0.3,
        y: y + Math.random() * 0.1,
        z: z + Math.sin(a) * 0.3,
        vx: Math.cos(a) * spread * (0.6 + Math.random() * 0.6),
        vy: rise * (0.5 + Math.random()),
        vz: Math.sin(a) * spread * (0.6 + Math.random() * 0.6),
        life: life * (0.8 + Math.random() * 0.5),
        size: size * (0.7 + Math.random() * 0.6),
        grow: 1.4,
        color,
        alpha,
        shape: SHAPE.puff,
        drag: 2.2,
        spin: rnd(1),
        soft: Math.random(),
      });
    }
  }

  motes(x, y, z, n, color, { rise = 1.2, spread = 0.5, life = 1.6, size = 0.09, twinkle = 9 } = {}) {
    for (let i = 0; i < this.p.count(n); i++)
      this.p.emit({
        add: true,
        x: x + rnd(spread),
        y: y + Math.random() * 0.3,
        z: z + rnd(spread),
        vx: rnd(0.3),
        vy: rise * (0.5 + Math.random() * 0.8),
        vz: rnd(0.3),
        life: life * (0.7 + Math.random() * 0.6),
        size: size * 1.6 * (0.7 + Math.random() * 0.7),
        color,
        bright: 2,
        shape: SHAPE.glow,
        drag: 0.8,
        flutter: 0.6,
        twinkle,
      });
  }

  // ---------- the moments ----------
  /** A creature's strike lands on a card, the Wick or the Hearth. power: the strike's number. */
  hit(x, y, z, { land = this.land, power = 1, dirZ = 0, blocked = false } = {}) {
    const F = FLECKS[land] || FLECKS.neutral;
    const k = Math.min(4, Math.max(1, power));
    this.glowPop(x, y, z, F.spark, 0.9 + k * 0.25, 0.2);
    this.sparks(x, y, z, 5 + k * 3, F.spark, 4 + k, dirZ);
    this.flecks(land, x, y, z, 4 + k * 2, 1.6 + k * 0.4);
    if (blocked) this.puffs(x, 0.2, z, 5, 0xe8dcc4, { spread: 1.2, rise: 0.3, size: 0.3 });
    this.flash(x, y + 0.6, z, F.spark, 1.6 + k * 0.4, 3.5);
  }

  /** A card is laid in its slot: a breath of dust from under it and a glint. */
  place(x, z, land = this.land) {
    this.puffs(x, 0.16, z, 8, 0xe9dcc2, { spread: 1.6, rise: 0.15, size: 0.26, alpha: 0.28, life: 0.7 });
    for (let i = 0; i < this.p.count(3); i++)
      this.p.emit({
        add: true,
        x: x + rnd(0.7),
        y: 0.5 + Math.random() * 0.4,
        z: z + rnd(0.9),
        vy: 0.5,
        life: 0.6,
        size: 0.32,
        color: (FLECKS[land] || FLECKS.neutral).spark,
        bright: 2.2,
        shape: SHAPE.star,
        delay: i * 0.06,
      });
  }

  /** A creature falls: a puff, its land's flecks, and a few motes that drift home. */
  fall(x, z, land = this.land) {
    this.puffs(x, 0.4, z, 9, 0xd6c8b0, { spread: 1.1, rise: 0.9, size: 0.42, alpha: 0.36, life: 1.1 });
    this.flecks(land, x, 0.6, z, 10, 1.8, 3);
    this.motes(x, 0.6, z, 6, 0xffe2a0, { rise: 1.6, life: 2.2 });
  }

  /** The Wick is struck: the flame flares, embers fly and a little smoke rolls off. */
  wickHit(x, y, z, power = 1) {
    this.glowPop(x, y, z, 0xffb050, 2 + power * 0.3, 0.35);
    for (let i = 0; i < this.p.count(8 + power * 3); i++)
      this.p.emit({
        add: true,
        x: x + rnd(0.15),
        y,
        z: z + rnd(0.15),
        vx: rnd(1.4),
        vy: 2.5 + Math.random() * 2.5,
        vz: rnd(1.4),
        life: 0.8 + Math.random() * 0.8,
        size: 0.11 + Math.random() * 0.07,
        color: 0xffd080,
        to: 0xff5020,
        bright: 2.4,
        shape: SHAPE.spark,
        stretch: 0.3,
        grav: 1.5,
        drag: 1.2,
        flutter: 1.2,
      });
    this.puffs(x, y + 0.3, z, 4, 0x6a5a60, { spread: 0.3, rise: 1.4, size: 0.4, alpha: 0.25, life: 1.6 });
    this.flash(x, y, z, 0xffa040, 3.2, 6);
  }

  /** The Keeper's Hearth is hit: a cold gust of ash and a dull red flare. */
  hearthHit(x, y, z) {
    this.glowPop(x, y, z, 0xff5a3a, 2.4, 0.3, 0.8);
    this.puffs(x, y, z, 7, 0x8a8a96, { spread: 1.4, rise: 1, size: 0.45, alpha: 0.35, life: 1.2 });
    this.sparks(x, y, z, 8, 0xff8a50, 4);
    this.flash(x, y + 0.5, z, 0xff5030, 2.4, 5);
  }

  /** A lamp catches: a pop of light and embers climbing out of the chimney. */
  lampLit(x, y, z) {
    this.glowPop(x, y, z, 0xffd070, 1.4, 0.3);
    this.motes(x, y + 0.3, z, 6, 0xffc060, { rise: 1.8, spread: 0.15, life: 1.1, size: 0.07, twinkle: 14 });
  }

  /** A lamp goes out: the last sparks drop. */
  lampOut(x, y, z) {
    for (let i = 0; i < this.p.count(5); i++)
      this.p.emit({
        add: true,
        x: x + rnd(0.15),
        y,
        z: z + rnd(0.15),
        vx: rnd(1),
        vy: 0.6 + Math.random(),
        vz: rnd(1),
        life: 0.5 + Math.random() * 0.3,
        size: 0.1,
        color: 0xffa040,
        to: 0x802010,
        bright: 2,
        shape: SHAPE.spark,
        stretch: 0.4,
        grav: 6,
      });
  }

  /** One mote of Glow flies from a lamp to the dish. */
  glowTo(from, to, delay = 0) {
    const life = 0.75;
    this.p.emit({
      add: true,
      x: from.x,
      y: from.y,
      z: from.z,
      path: {
        x: to.x,
        y: to.y,
        z: to.z,
        cx: (from.x + to.x) / 2,
        cy: Math.max(from.y, to.y) + 2.2,
        cz: (from.z + to.z) / 2 - 0.6,
      },
      life,
      size: 0.3,
      color: 0xffd27a,
      shape: SHAPE.glow,
      delay,
    });
    this.p.emit({
      add: true,
      ...to,
      life: 0.4,
      size: 0.5,
      color: 0xffe6a0,
      shape: SHAPE.star,
      delay: delay + life * 0.9,
    });
  }

  heal(x, z) {
    this.motes(x, 0.4, z, 8, 0xb8f0a0, { rise: 1.4, spread: 0.6, life: 1.2, size: 0.08 });
    this.glowPop(x, 0.8, z, 0x9ae070, 1.2, 0.3, 0.6);
  }

  frost(x, y, z) {
    this.glowPop(x, y, z, 0xbfe6ff, 1.6, 0.3, 0.8);
    for (let i = 0; i < this.p.count(10); i++) {
      const a = Math.random() * Math.PI * 2;
      this.p.emit({
        add: true,
        x,
        y,
        z,
        vx: Math.cos(a) * 3,
        vy: 1 + Math.random() * 2,
        vz: Math.sin(a) * 3,
        life: 0.6 + Math.random() * 0.4,
        size: 0.2,
        color: 0xe6f6ff,
        to: 0x8ac8ff,
        bright: 2,
        shape: SHAPE.star,
        grav: 5,
        drag: 2.5,
        spin: rnd(6),
      });
    }
    this.flecks("snowRidge", x, y, z, 6, 1.5, 1.6);
  }

  /** Snowcoat soaks a hit: a soft white burst. */
  coat(x, y, z) {
    this.puffs(x, y, z, 6, 0xf4f8ff, { spread: 1.3, rise: 0.5, size: 0.32, alpha: 0.45, life: 0.8 });
  }

  /** A won duel: fireflies lift off the whole table, the land's flecks drift down from above. */
  win(land = this.land, guardian = false) {
    const n = guardian ? 60 : 34;
    for (let i = 0; i < this.p.count(n); i++)
      this.p.emit({
        add: true,
        x: rnd(6),
        y: 0.3 + Math.random() * 0.5,
        z: rnd(3) - 0.2,
        vx: rnd(0.4),
        vy: 0.7 + Math.random() * 1.2,
        vz: rnd(0.3) - 0.3,
        life: 2.6 + Math.random() * 1.8,
        size: 0.16 + Math.random() * 0.1,
        color: pick([0xffe08a, 0xfff2c0, 0xffc860]),
        bright: 2.6,
        shape: SHAPE.glow,
        drag: 0.4,
        flutter: 1.4,
        twinkle: 6 + Math.random() * 6,
        delay: Math.random() * 0.8,
      });
    const F = FLECKS[land] || FLECKS.neutral;
    for (let i = 0; i < this.p.count(guardian ? 50 : 24); i++)
      this.p.emit({
        x: rnd(6.5),
        y: 4 + Math.random() * 2.5,
        z: rnd(2.5) - 1.5,
        vx: rnd(0.4),
        vy: -0.6,
        life: 4 + Math.random() * 2,
        size: F.size * 1.5 * (0.9 + Math.random() * 0.5),
        color: pick(F.colors),
        shape: F.shape,
        grav: 0.4,
        drag: 1.2,
        spin: rnd(3),
        flutter: 1.3,
        floor: 0.06,
        soft: 0.3,
        delay: Math.random() * 1.5,
      });
  }

  /** A Guardian rises into its second phase: a ring of its land's flecks and light around its seat. */
  rise(x, y, z, land = this.land) {
    this.glowPop(x, y, z, (FLECKS[land] || FLECKS.neutral).spark, 4, 0.5, 0.7);
    this.flecks(land, x, y, z, 30, 4.5, 3);
    this.sparks(x, y, z, 16, (FLECKS[land] || FLECKS.neutral).spark, 7, 1);
    this.flash(x, y, z + 2, (FLECKS[land] || FLECKS.neutral).spark, 3.5, 10);
  }

  /** The air above the table: lamplight dust, fireflies by night, and violet motes when the Hush listens. */
  ambient(dt, { lamps = [], night = 0, hush = 0 } = {}) {
    this.ambientT -= dt;
    if (this.ambientT <= 0) {
      this.ambientT = 0.32 / Math.max(0.3, this.p.quality);
      const lit = lamps.filter((l) => l.lit);
      const L = lit.length ? pick(lit) : null;
      this.p.emit({
        x: L ? L.x + rnd(1.2) : rnd(5),
        y: 0.8 + Math.random() * 2.2,
        z: L ? L.z - 1 + rnd(1.6) : rnd(3),
        vx: rnd(0.08),
        vy: 0.05 + Math.random() * 0.08,
        vz: rnd(0.08),
        life: 5 + Math.random() * 3,
        size: 0.04 + Math.random() * 0.03,
        color: L ? 0xffe6b0 : 0xd8d0c0,
        alpha: L ? 0.7 : 0.35,
        shape: SHAPE.disk,
        drag: 0.2,
        flutter: 0.15,
        soft: 0.8,
      });
      // dust turning slowly in the hanging lantern's light above the table
      if (Math.random() < 0.6)
        this.p.emit({
          add: true,
          x: rnd(3.6),
          y: 2.2 + Math.random() * 5,
          z: -1.6 + rnd(2.6),
          vx: rnd(0.06),
          vy: rnd(0.05),
          vz: rnd(0.06),
          life: 7 + Math.random() * 4,
          size: 0.05 + Math.random() * 0.04,
          color: 0xffe2b0,
          bright: 1.4,
          alpha: 0.55,
          shape: SHAPE.glow,
          drag: 0.3,
          flutter: 0.2,
          twinkle: 1.2,
          fadeIn: 1.5,
        });
      // when the Hush listens, violet motes drift in out of the dark behind the screen
      if (hush > 0.2 && Math.random() < hush) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.p.emit({
          add: true,
          x: side * (5 + Math.random() * 4),
          y: 0.5 + Math.random() * 3,
          z: -11 + rnd(3),
          vx: -side * (0.3 + Math.random() * 0.3),
          vy: rnd(0.1),
          vz: 0.8 + Math.random() * 0.6,
          life: 6,
          size: 0.2,
          color: 0xa88aff,
          bright: 1.8,
          alpha: 0.6,
          shape: SHAPE.glow,
          drag: 0.1,
          flutter: 0.6,
          twinkle: 3,
          fadeIn: 1,
        });
      }
    }
    // a Hushed duel: violet mist rolls in out of the dark behind the Wayfarer and curls up round the sides of the
    // table, never over the lanes, so it never hides a card
    if (hush > 0.05) {
      this.mistT -= dt;
      if (this.mistT <= 0) {
        this.mistT = 0.16 / Math.max(0.3, this.p.quality * hush);
        const behind = Math.random() < 0.5;
        const side = Math.random() < 0.5 ? -1 : 1;
        this.p.emit({
          x: behind ? rnd(7) : side * (6.4 + Math.random() * 0.8),
          y: behind ? -0.6 + Math.random() * 1.2 : 0.1 + Math.random() * 0.3,
          z: behind ? -11.5 + rnd(1.5) : rnd(3.2),
          vx: behind ? rnd(0.2) : -side * (0.06 + Math.random() * 0.08),
          vy: behind ? rnd(0.04) : 0.05 + Math.random() * 0.07,
          vz: behind ? 0.35 + Math.random() * 0.25 : rnd(0.1),
          life: 6 + Math.random() * 3,
          size: behind ? 1.0 + Math.random() * 0.7 : 0.6 + Math.random() * 0.4,
          grow: 1.8,
          color: pick([0x9a84d0, 0xa892dc, 0x7c68b4]),
          alpha: (behind ? 0.14 : 0.2) * hush,
          shape: SHAPE.puff,
          drag: 0.15,
          spin: rnd(0.4),
          flutter: 0.25,
          soft: 1,
          fadeIn: 1.6,
        });
      }
    }
    if (night > 0.5) {
      this.fireflyT -= dt;
      if (this.fireflyT <= 0) {
        this.fireflyT = (0.9 + Math.random() * 0.8) / Math.max(0.3, this.p.quality);
        // fireflies (on the Ridge, frost sprites) wander in out of the dark from either side and over the table
        const side = Math.random() < 0.5 ? -1 : 1;
        this.p.emit({
          add: true,
          x: side * (9 + Math.random() * 3),
          y: 1 + Math.random() * 3,
          z: -6 + rnd(5),
          vx: -side * (0.5 + Math.random() * 0.6),
          vy: rnd(0.1),
          vz: rnd(0.4),
          life: 9 + Math.random() * 4,
          size: 0.16,
          color: this.land === "snowRidge" ? 0xc8e4ff : 0xd8ff8a,
          bright: 2.6,
          shape: SHAPE.glow,
          drag: 0.05,
          flutter: 1.6,
          twinkle: 2.5 + Math.random() * 2,
          fadeIn: 1.2,
        });
      }
    }
  }

  update(dt, camera) {
    for (const l of [...this.flashes])
      if (l.now < 0.02) {
        this.lights.remove(l);
        this.flashes.splice(this.flashes.indexOf(l), 1);
      }
    this.p.update(dt, camera);
  }
}
