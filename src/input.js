// Keyboard, mouse and touch, turned into one input snapshot per game step. Presses are latched until the next game
// step reads them, so a tap shorter than a frame is never lost.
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
};

export function createInput(target = window) {
  const held = new Set(); // action names held
  const pressed = new Set(); // action names pressed since the last read
  const touch = { x: 0, down: false };
  let lastDevice = "keys";
  const listeners = new Set();
  const actionsOf = (code) => Object.keys(KEYS).filter((a) => KEYS[a].includes(code));

  function press(a) {
    if (!held.has(a)) pressed.add(a);
    held.add(a);
    for (const f of listeners) f(a);
  }
  const release = (a) => held.delete(a);

  addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const acts = actionsOf(e.code);
    if (!acts.length) return;
    lastDevice = "keys";
    if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
    acts.forEach(press);
  });
  addEventListener("keyup", (e) => actionsOf(e.code).forEach(release));
  addEventListener("blur", () => held.clear());
  // mouse: left button acts, right button parries
  target.addEventListener("mousedown", (e) => {
    if (e.target.closest && e.target.closest("button, .ui")) return;
    lastDevice = "keys";
    if (e.button === 0) press("act");
    else if (e.button === 2) press("parry");
  });
  target.addEventListener("mouseup", (e) => {
    if (e.button === 0) release("act");
    else if (e.button === 2) release("parry");
  });
  target.addEventListener("contextmenu", (e) => e.preventDefault());

  /** Read the input for one game step. */
  function read() {
    const x = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0) || touch.x;
    const inp = {
      x,
      down: held.has("down") || touch.down,
      jumpHeld: held.has("jump"),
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
    held,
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
      held.clear();
      pressed.clear();
      touch.x = 0;
      touch.down = false;
    },
  };
}
