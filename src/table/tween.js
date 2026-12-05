// A tiny animation clock: tweens run on the frame loop and resolve promises, so the director can
// write animations as plain async code ("await anim(0.3, t => ...)").
const active = new Set();
let speed = 1;

/** Run fn(t) for t in 0..1 over `dur` seconds, eased; resolves when done. */
export function anim(dur, fn, easing = (t) => t) {
  return new Promise((resolve) => {
    if (dur <= 0) {
      fn(1);
      resolve();
      return;
    }
    active.add({ dur, t: 0, fn, easing, resolve });
  });
}
export const wait = (sec) => anim(sec, () => {});

export function setAnimSpeed(s) {
  speed = s;
}
export function animSpeed() {
  return speed;
}

export function stepTweens(dt) {
  for (const tw of [...active]) {
    tw.t += (dt * speed) / tw.dur;
    const t = Math.min(1, tw.t);
    tw.fn(tw.easing(t));
    if (t >= 1) {
      active.delete(tw);
      tw.resolve();
    }
  }
}
export const tweensRunning = () => active.size;
