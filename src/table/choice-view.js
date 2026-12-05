// "Pick one of three": the Wayfarer lays cards face up on the table and the Keeper taps one.
// Used for duel rewards and the Guardian's flame card preview.
import { CardView, CARD_W, CARD_D } from "./card-view.js";
import { anim, wait } from "./tween.js";
import { ease, lerp } from "./kit.js";

export async function chooseCard(
  ts,
  hud,
  audio,
  insts,
  { title = "Choose a card", sub = "", skip = "Take nothing" } = {},
) {
  const n = insts.length;
  const gap = ts.portrait ? 2.0 : 2.7;
  const views = insts.map((inst, i) => {
    const cv = ts.addCard(new CardView(inst, { side: "you" }));
    const x = (i - (n - 1) / 2) * gap;
    cv.target = { x, y: 0.6, z: ts.portrait ? 1.6 : 0.9, rx: 0.5, ry: 0, rz: 0, s: ts.portrait ? 1.15 : 1.25 };
    cv.root.position.set(0, 3, -6);
    cv.root.scale.set(0.3, 0.3, 0.3);
    cv.anim = true;
    return cv;
  });
  hud.say(title, sub, 999999);
  for (const [i, cv] of views.entries()) {
    audio?.play("draw", { pan: (i - 1) * 0.4 });
    const T = cv.target;
    await anim(
      0.35,
      (t) => {
        cv.root.position.set(lerp(0, T.x, t), lerp(3, T.y, t) + Math.sin(t * Math.PI) * 0.8, lerp(-6, T.z, t));
        const s = lerp(0.3, T.s, t);
        cv.root.scale.set(s, s, s);
        cv.root.rotation.set(lerp(0, T.rx, t), 0, 0);
      },
      ease.out,
    );
    cv.anim = false;
    cv.setHighlight("play");
  }
  const picked = await new Promise((resolve) => {
    const c = ts.canvas;
    const btn = document.createElement("button");
    btn.className = "btn btn-skip";
    btn.textContent = skip;
    hud.root.appendChild(btn);
    let hov = -1;
    const which = (e) => {
      const ray = ts.ray(e.clientX, e.clientY);
      let best = -1,
        bd = Infinity;
      views.forEach((cv, i) => {
        const d = ts.hitBox(ray, cv.root, CARD_W / 2, 0.8, CARD_D / 2);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    const move = (e) => {
      const i = which(e);
      if (i !== hov) {
        hov = i;
        views.forEach((cv, k) => {
          cv.target.y = k === i ? 1.0 : 0.6;
          cv.setHighlight(k === i ? "select" : "play");
        });
        if (i >= 0) audio?.play("pick");
      }
      if (i >= 0) hud.read(views[i].inst, {}, e.clientX > window.innerWidth / 2 ? "left" : "right");
      else hud.read(null);
      c.style.cursor = i >= 0 ? "pointer" : "";
    };
    const down = (e) => {
      audio?.unlock();
      const i = which(e);
      if (i >= 0) done(i);
    };
    const done = (i) => {
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      btn.remove();
      hud.read(null);
      resolve(i);
    };
    btn.onclick = () => done(-1);
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
  });
  hud.caption.classList.remove("on");
  if (picked >= 0) audio?.play("place");
  await Promise.all(
    views.map((cv, i) => {
      cv.anim = true;
      const p0 = { ...cv.root.position };
      return anim(0.45, (t) => {
        if (i === picked)
          cv.root.position.set(lerp(p0.x, -6.3, t), p0.y + Math.sin(t * Math.PI) * 1.5, lerp(p0.z, 3.6, t));
        else cv.root.position.set(p0.x, p0.y + t * 0.5, lerp(p0.z, -6, t));
        const s = (1 - t) * cv.root.scale.x + t * 0.3;
        cv.root.scale.set(s, s, s);
      });
    }),
  );
  views.forEach((cv) => ts.removeCard(cv));
  await wait(0.05);
  return picked;
}
