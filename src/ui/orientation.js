// Lanternfolk is played in landscape. Held upright, a small storybook card asks the Keeper to turn the phone
// sideways (at a desk: to make the window wider) and the table waits behind it, undrawn. Where the browser
// allows it (an installed app, a fullscreen page) the screen is also asked to stay in landscape.

/** Put the turn-your-device card on the page; returns update(), to call whenever the table has resized. */
export function watchOrientation(table) {
  const touch = matchMedia("(pointer: coarse)").matches;
  const el = document.createElement("div");
  el.className = "turn-device";
  el.hidden = true;
  el.setAttribute("aria-live", "polite");
  el.innerHTML = `<div class="turn-card">
    <span class="turn-phone" aria-hidden="true"><span class="turn-flame"></span></span>
    <h2>${touch ? "Turn your device sideways" : "Make the window wider"}</h2>
    <p>The lantern table needs the whole width: Lanternfolk is played in landscape.</p>
  </div>`;
  document.body.appendChild(el);
  const update = () => {
    el.hidden = !table.upright;
  };
  update();
  return update;
}

/** Ask the browser to hold landscape. Only installed or fullscreen pages may; elsewhere it quietly declines. */
export function holdLandscape() {
  try {
    screen.orientation?.lock?.("landscape")?.catch(() => {});
  } catch {
    // older browsers throw instead of rejecting
  }
}
