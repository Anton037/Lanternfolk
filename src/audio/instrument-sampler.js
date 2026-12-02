// Multi-sampled CC0 acoustic instrument & chamber percussion loader (public/audio/instruments.mp3).
import { INSTRUMENT_CLIPS, PERCUSSION_CLIPS } from "./instrument-bank.js";

let bytesPromise;
const decodedByCtx = new WeakMap();

export function preloadInstrumentAudio() {
  if (!bytesPromise && typeof fetch === "function")
    bytesPromise = fetch("audio/instruments.mp3")
      .then((r) => {
        if (!r.ok) throw new Error("Instrument audio bank unavailable");
        return r.arrayBuffer();
      })
      .catch(() => {
        bytesPromise = null;
        return null;
      });
  return bytesPromise;
}

export function pickInstrumentSample(wave, freq) {
  const zones = INSTRUMENT_CLIPS[wave];
  if (!zones || !zones.length || !(freq > 0)) return null;
  let best = zones[0];
  let bestDist = Math.abs(Math.log2(freq / best.rootHz));
  for (let i = 1; i < zones.length; i++) {
    const dist = Math.abs(Math.log2(freq / zones[i].rootHz));
    if (dist < bestDist) {
      best = zones[i];
      bestDist = dist;
    }
  }
  return best;
}

export function getPercussionClip(name) {
  return (name && PERCUSSION_CLIPS[name]) || null;
}

export class InstrumentSampler {
  constructor(ctx, { decode = true } = {}) {
    this.ctx = ctx;
    this.buffer = null;
    this.ready = decode
      ? Promise.resolve(preloadInstrumentAudio()).then(async (bytes) => {
          if (!bytes) return false;
          let p = decodedByCtx.get(ctx);
          if (!p) {
            p = ctx.decodeAudioData(bytes.slice(0)).catch(() => {
              decodedByCtx.delete(ctx);
              return null;
            });
            decodedByCtx.set(ctx, p);
          }
          this.buffer = await p;
          return !!this.buffer;
        })
      : Promise.resolve(false);
  }
}
