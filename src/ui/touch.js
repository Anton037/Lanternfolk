// Touch controls for phones and tablets: a floating stick on the left (left, right, and down to crouch or drop)
// and buttons on the right: Jump, Act, Parry, Slip, and the three folds.
export function createTouch(input) {
  const root = document.getElementById("touch");
  const zone = document.getElementById("stickZone");
  const base = document.getElementById("stickBase");
  const knob = document.getElementById("stickKnob");
  let stickId = null,
    ox = 0,
    oy = 0;
  const homeStyle = { left: base.style.left, bottom: base.style.bottom };

  const R = 46;
  function setStick(dx, dy) {
    const d = Math.hypot(dx, dy);
    if (d > R) {
      // the stick follows a thumb that slides past its rim, so turning around never needs a long slide back
      const k = 1 - R / d;
      ox += dx * k;
      oy += dy * k;
      dx -= dx * k;
      dy -= dy * k;
      const r = zone.getBoundingClientRect();
      base.style.left = `${ox - r.left - 60}px`;
      base.style.bottom = `${r.bottom - oy - 60}px`;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.touch.x = dx > 14 ? 1 : dx < -14 ? -1 : 0;
    input.touch.down = dy > 26 && Math.abs(dy) > Math.abs(dx) * 0.8;
  }
  // the browser can refuse a capture when the pointer has already ended
  const capture = (el, e) => {
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* the pointer already ended */
    }
  };
  zone.addEventListener("pointerdown", (e) => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    capture(zone, e);
    input.device = "touch";
    // the stick appears where the thumb lands
    const r = zone.getBoundingClientRect();
    ox = e.clientX;
    oy = e.clientY;
    base.style.left = `${e.clientX - r.left - 60}px`;
    base.style.bottom = `${r.bottom - e.clientY - 60}px`;
    base.classList.add("on");
    setStick(0, 0);
  });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stickId) return;
    setStick(e.clientX - ox, e.clientY - oy);
  });
  const end = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    base.classList.remove("on");
    setStick(0, 0);
    base.style.left = homeStyle.left;
    base.style.bottom = homeStyle.bottom;
  };
  zone.addEventListener("pointerup", end);
  zone.addEventListener("pointercancel", end);
  zone.addEventListener("lostpointercapture", end);

  // a finger on a button holds its action until that finger lifts (or the browser takes the touch away); a thumb
  // that rolls from one button onto another without lifting (Jump into Act, say) hands over to the new one
  const btns = [...document.querySelectorAll(".tb")];
  const holding = new Map(); // pointer id -> the button that finger holds now
  const hold = (b, id) => {
    holding.set(id, b);
    input.press(b.dataset.a, `p${id}`);
    b.classList.add("down");
  };
  const letGo = (b, id) => {
    input.release(b.dataset.a, `p${id}`);
    if (![...holding.values()].includes(b)) b.classList.remove("down");
  };
  for (const b of btns) {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      capture(b, e);
      input.device = "touch";
      hold(b, e.pointerId);
    });
    b.addEventListener("pointermove", (e) => {
      const cur = holding.get(e.pointerId);
      if (!cur) return;
      const to = document.elementFromPoint(e.clientX, e.clientY)?.closest?.(".tb");
      if (!to || to === cur) return;
      // only once the thumb is well onto the new button (not its wider tap margin), so a thumb resting between
      // two buttons doesn't flicker between them and press each again
      const r = to.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) return;
      holding.delete(e.pointerId);
      letGo(cur, e.pointerId);
      hold(to, e.pointerId);
    });
    const up = (e) => {
      const cur = holding.get(e.pointerId);
      if (!cur) return;
      holding.delete(e.pointerId);
      letGo(cur, e.pointerId);
    };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
    b.addEventListener("lostpointercapture", up);
  }
  const tforms = document.getElementById("tforms");
  tforms.addEventListener("pointerdown", (e) => {
    const chip = e.target.closest(".form-chip");
    if (!chip) return;
    e.preventDefault();
    input.device = "touch";
    input.press(chip.dataset.form, `p${e.pointerId}`);
    input.release(chip.dataset.form, `p${e.pointerId}`); // a fold is a single tap: the press is latched
    chip.classList.add("tap");
    setTimeout(() => chip.classList.remove("tap"), 160);
  });

  return {
    show(on) {
      root.classList.toggle("hidden", !on);
      document.body.classList.toggle("touch-play", on);
      if (!on) {
        // hidden controls can't hear a finger lift: let go of everything
        if (stickId !== null) end({ pointerId: stickId });
        for (const b of document.querySelectorAll(".tb.down")) b.classList.remove("down");
        holding.clear();
        input.clear();
      }
    },
  };
}
