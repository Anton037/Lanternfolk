// Playing on a phone like an app: full screen (no browser bars) locked to landscape, the screen kept awake while a
// page is open, and the browser's own "install app" offer, saved for the book's Install button.
//
// Browsers only allow full screen right after a tap or key press, so a touch phone goes full screen on the first tap
// (the title's "tap to open the book") and again on the next tap whenever it was left (Android's back gesture leaves
// it). The Full screen setting turns this off. An installed copy already opens full screen in landscape (manifest).
const root = document.documentElement;
const canFull = !!(root.requestFullscreen || root.webkitRequestFullscreen);
const isFull = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
// Running as an installed app (it has no browser bars to hide). Read once at start: later, the page's own full
// screen also counts as display-mode fullscreen.
const APP =
  matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
const installed = () => APP;

export function createDevice({ coarse, settings, onLeave }) {
  let offer = null; // the browser's deferred install prompt
  const installListeners = new Set();
  let lock = null; // screen wake lock
  let wantAwake = false;

  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    offer = e;
    installListeners.forEach((f) => f());
  });
  addEventListener("appinstalled", () => {
    offer = null;
    installListeners.forEach((f) => f());
  });

  async function enter() {
    if (!canFull || isFull() || installed()) return;
    try {
      if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: "hide" });
      else root.webkitRequestFullscreen();
    } catch {
      return;
    }
    // phones only allow the lock in full screen; tablets and desktops refuse it, which is fine
    await screen.orientation?.lock?.("landscape").catch(() => {});
  }
  function leave() {
    if (!isFull()) return;
    (document.exitFullscreen || document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
  }
  const auto = () => coarse() && settings.fullscreen && enter();
  // a tap is the only moment a page may go full screen: catch it before the game handles it
  addEventListener("pointerdown", (e) => e.pointerType !== "mouse" && auto(), { capture: true });

  let was = isFull();
  const changed = () => {
    const now = isFull();
    if (was && !now) onLeave?.();
    was = now;
  };
  document.addEventListener("fullscreenchange", changed);
  document.addEventListener("webkitfullscreenchange", changed);

  async function wake() {
    if (!wantAwake || lock || document.hidden || !navigator.wakeLock) return;
    try {
      lock = await navigator.wakeLock.request("screen");
      lock.addEventListener("release", () => (lock = null));
    } catch {
      lock = null;
    }
  }
  // the browser drops the lock whenever the tab is hidden: take it back on return
  document.addEventListener("visibilitychange", wake);

  return {
    /** Whether a Full screen setting means anything here. */
    canFull: () => canFull && !installed(),
    isFull,
    /** Follow the Full screen setting now (called from the settings tap, so it may go full screen). */
    apply() {
      if (settings.fullscreen) enter();
      else leave();
    },
    /** Keep the screen from dimming while a page is played. */
    awake(on) {
      wantAwake = on;
      if (on) wake();
      else if (lock) {
        lock.release().catch(() => {});
        lock = null;
      }
    },
    canInstall: () => !!offer,
    /** Call `f` whenever the install offer comes or goes; returns a function that stops it. */
    onInstallChange(f) {
      installListeners.add(f);
      return () => installListeners.delete(f);
    },
    /** Show the browser's install dialog; settles true if the player installed. */
    async install() {
      if (!offer) return false;
      const o = offer;
      offer = null;
      o.prompt();
      const { outcome } = await o.userChoice.catch(() => ({ outcome: "dismissed" }));
      installListeners.forEach((f) => f());
      return outcome === "accepted";
    },
  };
}
