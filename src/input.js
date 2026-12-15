// Keyboard, mouse and touch, turned into one input snapshot per game step. Every press counts once, even a tap
// shorter than a frame: presses are latched until a game step reads them.
//
// Each held action remembers what holds it (a key, a mouse button, a finger), so a finger that lifts somewhere the
// game never hears about can't leave a button stuck "held" and swallow the next taps.
const KEYS = {
  left: ["ArrowLeft", "KeyA"],
  right: ["ArrowRight", "KeyD"],
  up: ["ArrowUp", "KeyW"],
  down: ["ArrowDown", "KeyS"],
  jump: ["Space", "ArrowUp", "KeyW"],
  act: ["KeyJ", "KeyX"],
  parry: ["KeyK", "KeyC"],
  dodge: ["KeyL", "ShiftLeft", "ShiftRight", "KeyZ"],
  fox: ["Digit1", "Numpad1"],
  crane: ["Digit2", "Numpad2"],
  hare: ["Digit3", "Numpad3"],
  prev: ["KeyQ"],
  next: ["KeyE"],
  pause: ["Escape", "KeyP"],
  restart: ["KeyR"], // held: restart the page
};

// A standard-mapping gamepad (Xbox / PlayStation layout): A jumps, X acts, Y or the right trigger parries,
// B or the left trigger slips, the bumpers refold, Start pauses, and Select held restarts the page.
const PAD = {
  0: ["jump"],
  1: ["dodge"],
  2: ["act"],
  3: ["parry"],
  4: ["prev"],
  5: ["next"],
  6: ["dodge"],
  7: ["parry"],
  8: ["restart"],
  9: ["pause"],
  12: ["up", "jump"],
  13: ["down"],
  14: ["left"],
  15: ["right"],
};
// over a menu card the pad drives the same keys the keyboard does
const PAD_MENU = {
  0: "Enter",
  1: "Escape",
  9: "Escape",
  12: "ArrowUp",
  13: "ArrowDown",
  14: "ArrowLeft",
  15: "ArrowRight",
};
const DEAD = 0.38;

export function createInput(target = window) {
  const holders = new Map(); // action -> the set of keys, buttons and fingers holding it
  const pressed = new Set(); // actions pressed since the last read
  const touch = { x: 0, down: false };
  let lastDevice = "keys";
  const listeners = new Set();
  const actionsOf = (code) => Object.keys(KEYS).filter((a) => KEYS[a].includes(code));
  const isHeld = (a) => (holders.get(a)?.size || 0) > 0;

  /** `a` is pressed (by `by`: a key code, a mouse button or a finger). A fresh press always counts. */
  function press(a, by = a) {
    pressed.add(a);
    if (!holders.has(a)) holders.set(a, new Set());
    holders.get(a).add(by);
    for (const f of listeners) f(a);
  }
  function release(a, by = a) {
    const set = holders.get(a);
    if (!set) return;
    set.delete(by);
  }

  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const acts = actionsOf(e.code);
    if (!acts.length) return;
    lastDevice = "keys";
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    acts.forEach((a) => press(a, e.code));
  });
  addEventListener("keyup", (e) => actionsOf(e.code).forEach((a) => release(a, e.code)));
  const letGo = () => holders.clear();
  addEventListener("blur", letGo);
  document.addEventListener("visibilitychange", () => document.hidden && letGo());
  // mouse: left button acts, right button parries
  target.addEventListener("mousedown", (e) => {
    if (e.target.closest && e.target.closest("button, .ui")) return;
    lastDevice = "keys";
    if (e.button === 0) press("act", "mouse0");
    else if (e.button === 2) press("parry", "mouse2");
  });
  addEventListener("mouseup", (e) => {
    if (e.button === 0) release("act", "mouse0");
    else if (e.button === 2) release("parry", "mouse2");
  });
  target.addEventListener("contextmenu", (e) => e.preventDefault());

  // ---- gamepads: polled once a frame (the Gamepad API has no button events) ----
  const padWas = new Map(); // pad index -> the buttons (and stick directions) down last frame
  const menuOpen = () => !!document.querySelector("#screens .screen:not(.closing)");
  function pollPads() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const p of pads) {
      if (!p || !p.connected) continue;
      const was = padWas.get(p.index) || new Set();
      const now = new Set();
      p.buttons.forEach((b, i) => (b.pressed || b.value > 0.5) && now.add(i));
      // the left stick counts as the d-pad
      const ax = p.axes[0] || 0,
        ay = p.axes[1] || 0;
      if (ax < -DEAD) now.add(14);
      if (ax > DEAD) now.add(15);
      if (ay > 0.55 && Math.abs(ay) > Math.abs(ax) * 0.8) now.add(13);
      if (ay < -0.7 && Math.abs(ay) > Math.abs(ax)) now.add("stickUp");
      const menu = menuOpen();
      for (const i of now)
        if (!was.has(i)) {
          lastDevice = "pad";
          if (menu && PAD_MENU[i]) {
            // a menu card: the same keys the keyboard uses (choose() and the title read keydown)
            dispatchEvent(new KeyboardEvent("keydown", { code: PAD_MENU[i], key: PAD_MENU[i] }));
            continue;
          }
          for (const a of PAD[i] || (i === "stickUp" ? ["up"] : [])) press(a, `pad${p.index}:${i}`);
        }
      for (const i of was)
        if (!now.has(i)) for (const a of PAD[i] || (i === "stickUp" ? ["up"] : [])) release(a, `pad${p.index}:${i}`);
      padWas.set(p.index, now);
      lastPad = p;
    }
  }
  let lastPad = null;
  addEventListener("gamepaddisconnected", (e) => {
    const was = padWas.get(e.gamepad.index);
    if (was) for (const i of was) for (const a of PAD[i] || ["up"]) release(a, `pad${e.gamepad.index}:${i}`);
    padWas.delete(e.gamepad.index);
  });
  /** A short rumble on the last pad used (where the browser supports it). */
  function rumble(ms, strong = 0.6) {
    const act = lastPad?.vibrationActuator;
    if (lastDevice !== "pad" || !act?.playEffect) return;
    act
      .playEffect("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: Math.min(1, strong + 0.2) })
      .catch(() => {});
  }

  /** Read the input for one game step. */
  function read() {
    const x = (isHeld("right") ? 1 : 0) - (isHeld("left") ? 1 : 0) || touch.x;
    const inp = {
      x,
      down: isHeld("down") || touch.down,
      jumpHeld: isHeld("jump"),
      jump: pressed.has("jump"),
      act: pressed.has("act"),
      parry: pressed.has("parry"),
      dodge: pressed.has("dodge"),
      form: ["fox", "crane", "hare", "prev", "next"].find((f) => pressed.has(f)) || null,
    };
    pressed.clear();
    return inp;
  }
  return {
    read,
    pollPads,
    rumble,
    isHeld,
    press,
    release,
    touch,
    onPress: (f) => listeners.add(f),
    offPress: (f) => listeners.delete(f),
    get device() {
      return lastDevice;
    },
    set device(d) {
      lastDevice = d;
    },
    clear() {
      // (pad buttons still down stay "seen", so a held button doesn't press again after a pause or a restart)
      holders.clear();
      pressed.clear();
      touch.x = 0;
      touch.down = false;
    },
  };
}
