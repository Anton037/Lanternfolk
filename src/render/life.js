// The small life of a page, on top of the diorama: fireflies over the pond at dusk, frost motes twinkling in the
// Owl's night air, the hero's breath in the cold, paw prints that stay a while in the snow, and inky prints for a
// few strides after the hero climbs out of an ink pool.
// Everything is pooled and lives in the level's root, so it goes when the page goes.
import * as THREE from "three";
import { glowTexture } from "./paper.js";

const FIREFLIES = 16,
  MOTES = 22,
  PUFFS = 6,
  PRINTS = 28;

export function createLife(root, def) {
  const snow = def.theme === "snow";
  const glow = glowTexture();
  const sprite = (color, additive = true) => {
    const s = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glow,
        color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      }),
    );
    root.add(s);
    return s;
  };

  // fireflies (pond at dusk) or frost motes (snow at night): each drifts round a home that keeps near the view
  const flies = [];
  const nFly = def.dusk ? (snow ? MOTES : FIREFLIES) : 0;
  for (let i = 0; i < nFly; i++)
    flies.push({
      // in a Guardian's arena the fireflies are pale green, so they are never mistaken for its gold ink
      s: sprite(snow ? "#d8ecff" : def.arena ? "#d8ffb0" : "#f2ff6e"),
      hx: 0,
      hy: 0,
      ph: Math.random() * 100,
      sp: 0.5 + Math.random() * 0.6,
      blink: Math.random() * 4,
      placed: false,
    });

  // the hero's breath in the cold: a soft white puff that drifts ahead and up, swelling as it fades
  const puffs = [];
  for (let i = 0; snow && i < PUFFS; i++) puffs.push({ s: sprite("#ffffff", false), t: 1, life: 1, vx: 0, vy: 0 });
  let puffI = 0,
    breathT = 1.5;

  // paw prints pressed into the snow cap (or, on any page, in ink after a dip); they soften away after a while
  const printGeo = new THREE.CircleGeometry(0.075, 10);
  printGeo.scale(1.35, 1, 1);
  const prints = [];
  for (let i = 0; i < (snow ? PRINTS : 12); i++) {
    const m = new THREE.Mesh(
      printGeo,
      new THREE.MeshBasicMaterial({ color: "#8ea6c4", transparent: true, opacity: 0, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.visible = false;
    root.add(m);
    prints.push({ m, t: 0 });
  }
  let printI = 0,
    foot = 0,
    lastX = null,
    inky = 0; // strides left that print in ink

  /** Press a paw print at (x, y), alternating near and far paw. */
  function press(x, y, face) {
    const p = prints[printI++ % prints.length];
    p.ink = inky > 0;
    p.m.material.color.set(p.ink ? "#2b2140" : "#8ea6c4");
    if (inky > 0) inky--;
    foot ^= 1;
    p.m.position.set(x - face * 0.1, y + 0.112, foot ? 0.16 : -0.12); // the snow cap's top is 0.1 above the cell
    p.m.rotation.z = face > 0 ? 0 : Math.PI;
    p.m.visible = true;
    p.t = 0;
  }

  function update(dt, t, G, view, halfW) {
    // fireflies and motes: wander, blink, and move their homes along with the view
    for (const f of flies) {
      if (!f.placed || Math.abs(f.hx - view.x) > halfW + 3) {
        f.hx = view.x + (f.placed ? Math.sign(view.x - f.hx) * (halfW + 1) : 0) + (Math.random() * 2 - 1) * halfW;
        f.hy = (G.def.arena?.floor ?? G.hero.y) + 0.6 + Math.random() * (snow ? 7 : 3.2);
        f.placed = true;
      }
      f.ph += dt * f.sp;
      const x = f.hx + Math.sin(f.ph * 0.9) * 1.2 + Math.sin(f.ph * 2.3) * 0.3,
        y = f.hy + Math.sin(f.ph * 1.3 + 1) * 0.5 + (snow ? -((t * 0.15 + f.ph) % 3) * 0.2 : 0);
      f.s.position.set(x, y, snow ? -1.5 + (f.ph % 3) : 0.6 - (f.ph % 2.2));
      // fireflies glow for a while, then rest dark; motes just twinkle
      f.blink += dt;
      const on = snow
        ? 0.35 + Math.sin(t * 3 + f.ph * 7) * 0.35
        : Math.max(0, Math.sin(((f.blink % 4.5) / 4.5) * Math.PI * 2)) * 1;
      // and they dim while a Guardian fights, so the shots stand out
      f.s.material.opacity = on * (G.boss && !G.boss.dead ? 0.6 : 1);
      f.s.scale.setScalar(snow ? 0.2 + on * 0.12 : 0.5 + on * 0.35);
    }

    // breath: a little puff every couple of seconds while the hero is out on the page
    const h = G.hero;
    if (puffs.length && G.state === "play" && !h.dodge) {
      breathT -= dt * (Math.abs(h.vx) > 3 ? 1.6 : 1);
      if (breathT <= 0) {
        breathT = 1.8 + Math.random() * 0.8;
        const p = puffs[puffI++ % puffs.length];
        const head = h.form === "crane" ? 1.05 : h.form === "hare" ? 0.85 : 0.7;
        p.s.position.set(h.x + h.face * 0.5, h.y + head, 0.3);
        p.vx = h.vx * 0.6 + h.face * 0.45;
        p.vy = 0.25;
        p.t = 0;
        p.life = 0.9;
      }
    }
    for (const p of puffs) {
      if (p.t >= p.life) {
        p.s.visible = false;
        continue;
      }
      p.t += dt;
      const k = p.t / p.life;
      p.s.visible = true;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      p.vx *= 1 - dt * 2;
      p.s.scale.setScalar(0.25 + k * 0.45);
      p.s.material.opacity = 0.5 * Math.sin(Math.min(1, k * 1.3) * Math.PI);
    }

    // a print every short stride on soft snow (not ice, ledges or cracked paper)
    if (snow || inky > 0) {
      if (G.state === "play" && h.ground === "#" && !h.dodge) {
        if (lastX === null || Math.abs(h.x - lastX) > 1) lastX = h.x;
        else if (Math.abs(h.x - lastX) > 0.42) {
          lastX = h.x;
          press(h.x, h.y, h.face);
        }
      } else lastX = null;
    }
    // prints soften away
    for (const p of prints) {
      if (!p.m.visible) continue;
      p.t += dt;
      // ink prints start darker and fade a little sooner than prints in the snow
      const o = p.ink ? (p.t < 3 ? 0.7 : 0.7 * (1 - (p.t - 3) / 2.5)) : p.t < 6 ? 0.55 : 0.55 * (1 - (p.t - 6) / 3);
      if (o <= 0) p.m.visible = false;
      else p.m.material.opacity = o;
    }
  }

  return {
    update,
    /** The hero climbed out of an ink pool: the next strides leave inky prints, fading as the ink wears off. */
    inked() {
      inky = 7;
      lastX = null;
    },
  };
}
