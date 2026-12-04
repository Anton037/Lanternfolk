// The optional in-run FPS and CPU readout (Settings > Performance overlay): averaged over half-second windows.
export function createPerformanceReadout(el) {
  let windowAt = 0,
    frames = 0,
    cpuMs = 0;
  return {
    update(now, workMs, active) {
      if (!active) {
        el.hidden = true;
        return;
      }
      if (el.hidden) {
        windowAt = now;
        frames = cpuMs = 0;
        el.textContent = "Measuring…";
        el.hidden = false;
        return; // The starting frame sets the clock for the first measurement.
      }
      if (workMs != null) {
        frames++;
        cpuMs += workMs;
      }
      const elapsed = now - windowAt;
      if (elapsed < 500 || !frames) return;
      el.textContent = `${Math.round((1000 * frames) / elapsed)} FPS · ${(cpuMs / frames).toFixed(1)} ms CPU`;
      windowAt = now;
      frames = cpuMs = 0;
    },
  };
}
