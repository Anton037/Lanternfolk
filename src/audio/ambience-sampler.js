// Seamless CC0 biome ambience, spatial river loop, studio string pad, and nature accent loader (public/audio/ambience.mp3).
import { AMBIENCE_CLIPS, RIVER_LOOP_CLIP, MUSIC_PAD_CLIP, AMBIENCE_ACCENTS } from "./ambience-bank.js";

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

export function getRiverClip() {
  return RIVER_LOOP_CLIP;
}

export function getMusicPadClip() {
  return MUSIC_PAD_CLIP;
}

const ACCENT_MAP = {
  bird: { key: "bird", gain: 0.14, lo: 0.92, hi: 1.08, lp: 5800 },
  frogs: { key: "frog", gain: 0.15, lo: 0.88, hi: 1.06, lp: 3200 },
  frogChorus: { key: "frogChorus", gain: 0.16, lo: 0.9, hi: 1.08, lp: 3600 },
  drip: { key: "drip", gain: 0.13, lo: 0.86, hi: 1.16, lp: 4600 },
  rainDrop: { key: "rainDrop", gain: 0.11, lo: 0.88, hi: 1.18, lp: 4400 },
  cricket: { key: "cricket", gain: 0.11, lo: 0.94, hi: 1.06, lp: 6200 },
  chirp: { key: "cricket", gain: 0.1, lo: 1.14, hi: 1.28, lp: 6600 },
  wind: { key: "gust", gain: 0.14, lo: 0.86, hi: 1.02, lp: 1850 },
  gust: { key: "gust", gain: 0.15, lo: 0.95, hi: 1.12, lp: 2100 },
  cinderGust: { key: "gust", gain: 0.15, lo: 0.76, hi: 0.9, lp: 1500 },
  dustRush: { key: "gust", gain: 0.16, lo: 0.82, hi: 0.98, lp: 1750 },
};

export function getAmbienceAccent(id) {
  const spec = id && ACCENT_MAP[id];
  const clip = spec && AMBIENCE_ACCENTS[spec.key];
  return clip ? { ...spec, ...clip } : null;
}

export function playAmbienceAccent(engine, id, a = {}) {
  const buf = engine?.ambience?.buffer;
  const spec = buf && getAmbienceAccent(id);
  const ctx = engine?.ctx;
  if (!buf || !spec || !ctx) return false;
  const rate = engine.offline ? (spec.lo + spec.hi) * 0.5 : spec.lo + Math.random() * (spec.hi - spec.lo);
  const dur = spec.duration / rate;
  const start = engine.nowT();
  const end = start + dur + 0.03;
  const voice = engine.claim(engine.curPri, start, end);
  if (!voice) return true;
  if (engine.budgetOnly) return true;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  const lp = ctx.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.setValueAtTime(spec.lp, start);
  lp.Q.value = 0.65;
  const amp = ctx.createGain();
  const level = Math.max(0.001, spec.gain * (a.g ?? 1));
  const fadeIn = Math.min(0.03, dur * 0.18);
  const fadeOut = Math.min(0.12, dur * 0.28);
  amp.gain.setValueAtTime(0, start);
  amp.gain.linearRampToValueAtTime(level, start + fadeIn);
  amp.gain.setValueAtTime(level, Math.max(start + fadeIn, start + dur - fadeOut));
  amp.gain.linearRampToValueAtTime(0, start + dur);
  src.connect(lp);
  lp.connect(amp);
  voice.src = src;
  voice.filter = lp;
  voice.gain = amp;
  engine.route(amp, { dest: engine.ambBus, pan: a.pan || 0, rev: Math.max(engine.curRev || 0, 0.24) }, voice);
  src.start(start, spec.start, spec.duration);
  src.stop(end);
  if (!engine.offline) src.onended = () => engine._cleanupVoice(voice);
  return true;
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
