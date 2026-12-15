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
      holders.clear();
      pressed.clear();
      touch.x = 0;
      touch.down = false;
    },
  };
}
