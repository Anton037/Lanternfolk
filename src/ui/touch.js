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

  function setStick(dx, dy) {
    const r = 46;
    const d = Math.hypot(dx, dy);
    const k = d > r ? r / d : 1;
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    input.touch.x = dx > 14 ? 1 : dx < -14 ? -1 : 0;
    input.touch.down = dy > 26 && Math.abs(dy) > Math.abs(dx) * 0.8;
  }
  zone.addEventListener("pointerdown", (e) => {
    if (stickId !== null) return;
    stickId = e.pointerId;
    zone.setPointerCapture(e.pointerId);
    input.device = "touch";
    // the stick appears where the thumb lands
    const r = zone.getBoundingClientRect();
    ox = e.clientX;
    oy = e.clientY;
    base.style.left = `${e.clientX - r.left - 60}px`;
    base.style.bottom = `${r.bottom - e.clientY - 60}px`;
    setStick(0, 0);
  });
  zone.addEventListener("pointermove", (e) => {
    if (e.pointerId !== stickId) return;
    setStick(e.clientX - ox, e.clientY - oy);
  });
  const end = (e) => {
    if (e.pointerId !== stickId) return;
    stickId = null;
    setStick(0, 0);
    base.style.left = homeStyle.left;
    base.style.bottom = homeStyle.bottom;
  };
  zone.addEventListener("pointerup", end);
  zone.addEventListener("pointercancel", end);

  for (const b of document.querySelectorAll(".tb")) {
    const a = b.dataset.a;
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      input.device = "touch";
      input.press(a);
      b.classList.add("down");
    });
    const up = () => {
      input.release(a);
      b.classList.remove("down");
    };
    b.addEventListener("pointerup", up);
    b.addEventListener("pointercancel", up);
  }
  document.getElementById("tforms").addEventListener("pointerdown", (e) => {
    const chip = e.target.closest(".form-chip");
    if (!chip) return;
    e.preventDefault();
    input.device = "touch";
    input.press(chip.dataset.form);
    setTimeout(() => input.release(chip.dataset.form), 50);
  });

  return {
    show(on) {
      root.classList.toggle("hidden", !on);
    },
  };
}
