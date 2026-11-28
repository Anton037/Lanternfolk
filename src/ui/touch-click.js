// Pointer taps and the compatibility click some browsers send afterward.
import { touchAvailable } from "./input.js";

export const RL_TOUCH_CLICK_GUARD = { until: 0, x: 0, y: 0, key: "" };
function rlUiClickKey(el) {
  if (!el) return "";
  if (el.id) return "id:" + el.id;
  const data = el.dataset || {};
  return data.buy
    ? "buy:" + data.buy
    : data.claim
      ? "claim:" + data.claim
      : data.go
        ? "go:" + data.go
        : el.hasAttribute && el.hasAttribute("data-back")
          ? "back"
          : "";
}
export function bindClick(el, action, { playClick = null, touchOnly = false } = {}) {
  if (!el) return;
  let touchDown = false,
    dragged = false,
    startX = 0,
    startY = 0,
    pointerId = 0;
  const withinTapSlop = (ev) => Math.hypot(ev.clientX - startX, ev.clientY - startY) <= 14;
  const enabled = () => !el.disabled && el.isConnected && !el.closest("[hidden]");
  const activate = () => {
    if (!enabled()) return false;
    playClick?.();
    action();
    return true;
  };
  el.addEventListener(
    "pointerdown",
    (ev) => {
      if (ev.pointerType !== "touch" || !touchAvailable() || touchDown) return;
      // 3.31.0: a second finger may tap a button when no other touch is on it (pause while a thumb holds a stick;
      // browsers send no click for such a tap). A second finger on a button already pressed does not take it over.
      startX = ev.clientX;
      startY = ev.clientY;
      pointerId = ev.pointerId;
      touchDown = true;
      dragged = false;
      try {
        el.setPointerCapture(pointerId);
      } catch {}
    },
    { passive: false },
  );
  el.addEventListener(
    "pointermove",
    (ev) => {
      if (touchDown && ev.pointerId === pointerId && !withinTapSlop(ev)) dragged = true;
    },
    { passive: true },
  );
  el.addEventListener(
    "pointerup",
    (ev) => {
      if (ev.pointerType !== "touch" || !touchDown || ev.pointerId !== pointerId) return;
      touchDown = false;
      // Suppress the compatibility click even if the finger dragged and then returned.
      ev.preventDefault();
      ev.stopPropagation();
      if (!enabled()) return;
      const now = performance.now();
      RL_TOUCH_CLICK_GUARD.until = now + 800;
      RL_TOUCH_CLICK_GUARD.x = ev.clientX;
      RL_TOUCH_CLICK_GUARD.y = ev.clientY;
      RL_TOUCH_CLICK_GUARD.key = rlUiClickKey(el);
      if (!dragged && withinTapSlop(ev)) activate();
    },
    { passive: false },
  );
  const cancelTouch = (ev) => {
    if (ev.pointerId === pointerId) touchDown = false;
  };
  el.addEventListener("pointercancel", cancelTouch, { passive: true });
  el.addEventListener("lostpointercapture", cancelTouch, { passive: true });
  el.addEventListener("click", (ev) => {
    // Touch actions are handled on pointerup. A browser's compatibility click can
    // arrive much later, when the same coordinates are over a different screen.
    if (ev.pointerType === "touch" || ev.sourceCapabilities?.firesTouchEvents) {
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    if (touchOnly) return;
    const now = performance.now(),
      guard = RL_TOUCH_CLICK_GUARD,
      dx = Number(ev.clientX) - guard.x,
      dy = Number(ev.clientY) - guard.y,
      near = Number.isFinite(dx) && Number.isFinite(dy) && Math.hypot(dx, dy) <= 36,
      key = rlUiClickKey(el),
      same = !!(guard.key && key && guard.key === key) || near;
    if (ev.detail > 0 && now < guard.until && same) {
      guard.until = 0;
      guard.key = "";
      ev.preventDefault();
      ev.stopPropagation();
      return;
    }
    guard.until = 0;
    guard.key = "";
    activate();
  });
}

export function bindTouchClickGuard() {
  // Touch ghost-click shield: after a touch activation the browser still sends a
  // compatibility click to whatever is under the finger NOW — often a button on
  // the next screen, a settings toggle or a Home "buy". Drop that one click
  // in the capture phase, before any handler (guarded or plain) can see it.
  document.addEventListener(
    "pointerdown",
    () => {
      RL_TOUCH_CLICK_GUARD.until = 0;
      RL_TOUCH_CLICK_GUARD.key = "";
    },
    true,
  );
  document.addEventListener(
    "click",
    (ev) => {
      const guard = RL_TOUCH_CLICK_GUARD;
      if (!guard.until || ev.detail === 0) return;
      if (performance.now() > guard.until) {
        guard.until = 0;
        guard.key = "";
        return;
      }
      const dx = ev.clientX - guard.x,
        dy = ev.clientY - guard.y;
      if (Number.isFinite(dx) && Number.isFinite(dy) && Math.hypot(dx, dy) <= 36) {
        guard.until = 0;
        guard.key = "";
        ev.preventDefault();
        ev.stopImmediatePropagation();
      }
    },
    true,
  );
}
