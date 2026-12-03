// Service-worker updates, wake lock, and page and audio lifecycle.
import { logError } from "../core/error-log.js";

export function registerServiceWorker(onUpdate, canReload) {
  let currentRegistration = null;
  const checkForUpdate = () => currentRegistration?.update().catch(() => {});
  if (!(
    !("serviceWorker" in navigator) ||
    (location.protocol !== "https:" && location.hostname !== "localhost" && location.hostname !== "127.0.0.1")
  )) {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./", updateViaCache: "none" })
      .then((registration) => {
        currentRegistration = registration;
        let hadController = !!navigator.serviceWorker.controller,
          // 3.46.0: the reload listener is registered once for the session — offer() used to add
          // a fresh one every time an update was offered (each guarded, so it was noise, but the
          // closures stacked across a long session with several queued updates)
          reloaded = false,
          reload = () => {
            if (reloaded) return;
            if (!canReload()) {
              onUpdate(reload);
              return;
            }
            reloaded = true;
            location.reload();
          },
          offer = (worker) => {
            if (!(!worker || !navigator.serviceWorker.controller)) {
              onUpdate(() => {
                const sw = navigator.serviceWorker;
                const active = () => worker.state === "activated" || sw.controller === worker;
                if (active()) {
                  reload();
                  return;
                }
                const finish = () => {
                  if (!active()) return;
                  clearTimeout(timeout);
                  sw.removeEventListener("controllerchange", finish);
                  reload();
                };
                const timeout = setTimeout(() => {
                  sw.removeEventListener("controllerchange", finish);
                  if (active()) reload();
                  else if (worker.state === "installed" || worker.state === "activating") offer(worker);
                }, 4e3);
                sw.addEventListener("controllerchange", finish);
                worker.postMessage("skipWaiting");
              });
            }
          };
        if (registration.waiting && hadController) {
          offer(registration.waiting);
        }
        registration.addEventListener("updatefound", () => {
          let worker = registration.installing;
          if (worker) {
            worker.addEventListener("statechange", () => {
              if (worker.state === "installed") {
                offer(worker);
              }
            });
          }
        });
        window.addEventListener("online", checkForUpdate);
        setInterval(checkForUpdate, 900 * 1e3);
      })
      .catch((err) => logError("sw", err));
    if (navigator.storage && navigator.storage.persist) {
      navigator.storage.persist().catch(() => {});
    }
  }
  return checkForUpdate;
}

let wakeLockSentinel = null,
  wakeLockWanted = false,
  wakeLockPending = false;
export async function setWakeLock(on) {
  wakeLockWanted = on;
  try {
    if (on && !wakeLockSentinel && !wakeLockPending && navigator.wakeLock && document.visibilityState === "visible") {
      // 3.31.0: one request at a time, and a lock that arrives after the run was paused or left is given back at once
      // (it kept the screen awake behind the pause menu)
      wakeLockPending = true;
      let lock;
      try {
        lock = await navigator.wakeLock.request("screen");
      } finally {
        wakeLockPending = false;
      }
      if (!wakeLockWanted || document.visibilityState !== "visible") {
        await lock.release();
        return;
      }
      wakeLockSentinel = lock;
      lock.addEventListener("release", () => {
        if (wakeLockSentinel === lock) wakeLockSentinel = null;
      });
    } else {
      if (!on && wakeLockSentinel) {
        const lock = wakeLockSentinel;
        wakeLockSentinel = null;
        await lock.release();
      }
    }
  } catch {
    wakeLockSentinel = null;
  }
}

export function bindPageLifecycle({ onHide, onShow, onPageShow }) {
  let suspended = false;
  const hide = (reason) => {
    if (suspended) return;
    suspended = true;
    onHide(reason);
  };
  const show = () => {
    if (!suspended || document.visibilityState !== "visible") return;
    suspended = false;
    onShow();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") hide("hidden");
    else show();
  });
  window.addEventListener("pagehide", () => hide("pagehide"));
  window.addEventListener("pageshow", (event) => {
    onPageShow();
    if (event.persisted) show();
  });
}

export function bindAudioUnlock(sound, onUnlock) {
  window.addEventListener("online", () => sound.retrySampleBanks(true));
  const events = ["pointerdown", "touchend", "keydown", "click"];
  let controller;
  const arm = () => {
    if (!sound.ok || sound.ctx?.state === "running" || (controller && !controller.signal.aborted)) return;
    controller = new AbortController();
    const { signal } = controller;
    const retire = () => {
      if (sound.ctx?.state === "running" && signal === controller.signal) controller.abort();
    };
    const unlock = () => {
      const pending = sound.unlock();
      onUnlock();
      retire();
      pending?.then(retire);
    };
    for (const type of events) {
      document.addEventListener(type, unlock, { signal, capture: true, passive: true });
    }
  };
  sound.onAudioResumeNeeded = arm;
  arm();
  return arm;
}
