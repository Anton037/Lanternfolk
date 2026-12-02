// Seamless CC0 biome ambient field recording loader (public/audio/ambience.mp3).
import { AMBIENCE_CLIPS } from "./ambience-bank.js";

let bytesPromise;
const decodedByCtx = new WeakMap();

export function preloadAmbienceAudio() {
  if (!bytesPromise && typeof fetch === "function")
    bytesPromise = fetch("audio/ambience.mp3")
      .then((r) => {
        if (!r.ok) throw new Error("Ambience audio bank unavailable");
        return r.arrayBuffer();
      })
      .catch(() => {
        bytesPromise = null;
        return null;
      });
  return bytesPromise;
}

export function getAmbienceClip(biome) {
  return (biome && AMBIENCE_CLIPS[biome]) || AMBIENCE_CLIPS.lanternYard || null;
}

export class AmbienceSampler {
  constructor(ctx, { decode = true } = {}) {
    this.ctx = ctx;
    this.buffer = null;
    this.ready = decode
      ? Promise.resolve(preloadAmbienceAudio()).then(async (bytes) => {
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
