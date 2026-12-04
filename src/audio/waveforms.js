// The score uses original harmonic spectra for ceramic keys, bowed reeds and brass resonators.
const waves = new WeakMap();
export function setNaturalWave(ctx, oscillator, shape) {
  if (shape === "sine") {
    oscillator.type = "sine";
    return;
  }
  let cache = waves.get(ctx);
  if (!cache) waves.set(ctx, (cache = new Map()));
  if (!cache.has(shape)) {
    const real = new Float32Array(24),
      imag = new Float32Array(24);
    const partials = {
      ceramic: [1, 0.08, 0.29, 0.12, 0.05, 0.025],
      kalimba: [1, 0.14, 0.26, 0.05, 0.08, 0.02],
      celesta: [1, 0.07, 0.21, 0.13, 0.05, 0.024],
      harp: [1, 0.42, 0.23, 0.11, 0.055, 0.026, 0.012],
      marimba: [1, 0.04, 0.02, 0.25, 0.02, 0.01, 0.035],
      reed: [1, 0.12, 0.22, 0.04, 0.09, 0.03],
      brass: [1, 0.45, 0.25, 0.12, 0.05, 0.024],
      bow: [1, 0.32, 0.15, 0.075, 0.035, 0.018],
      bass: [1, 0.36, 0.14, 0.05, 0.02],
      // synth stand-ins for the sampled instruments (used for bends and notes beyond the recorded range)
      flute: [1, 0.08, 0.04, 0.015],
      oboe: [0.6, 1, 0.7, 0.45, 0.3, 0.18, 0.1],
      bassoon: [1, 0.7, 0.55, 0.3, 0.2, 0.1],
      trumpet: [1, 0.7, 0.55, 0.4, 0.26, 0.16, 0.09],
      tuba: [1, 0.5, 0.22, 0.08, 0.03],
      violin: [1, 0.5, 0.33, 0.25, 0.2, 0.14, 0.1],
      pizz: [1, 0.3, 0.12, 0.05, 0.02],
      triangle: [1, 0, 0.111, 0, 0.04],
      square: [1, 0, 0.24, 0, 0.11, 0, 0.05],
      sawtooth: [1, 0.32, 0.18, 0.09, 0.05, 0.03],
    }[shape];
    if (partials) imag.set(partials, 1);
    else imag[1] = 1;
    cache.set(shape, ctx.createPeriodicWave(real, imag));
  }
  oscillator.setPeriodicWave(cache.get(shape));
}
