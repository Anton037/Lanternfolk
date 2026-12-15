// The sound engine: one AudioContext with music, effects and ambience buses, a soft room reverb, a bus
// compressor and limiter, and three offline CC0 banks (foley, instruments, the land ambience). Effects are short
// recipes built from recorded transients, tuned instrument notes and shaped noise (paper is mostly noise).
import { FOLEY_CLIPS } from "./foley-bank.js";
import { INSTRUMENT_CLIPS, PERCUSSION_CLIPS } from "./instrument-bank.js";
import { AMBIENCE, ACCENTS } from "./ambience-bank.js";

// the banks' content-hashed URLs from build.js (so the clip tables bundled here always match the files they slice)
const AUDIO = typeof __PT_AUDIO__ === "object" ? __PT_AUDIO__ : {};
const bank = (f) => AUDIO[f] || `audio/${f}`;
const BANKS = { foley: bank("foley.wav"), inst: bank("instruments.mp3"), ambience: bank("ambience.mp3") };
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);
const LAND_AMBIENCE = { pond: "lanternPond", snow: "snowRidge" };
const LAND_ACCENT = { pond: "bird", snow: "gust" };

export class Audio {
  constructor() {
    this.ctx = null;
    this.buffers = {};
    this.volumes = { music: 0.7, sfx: 0.9 };
    this.loops = new Map();
  }

  /** Must run inside a user gesture (the first key press or tap). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = (this.ctx = new AC({ latencyHint: "interactive" }));
      this.master = c.createGain();
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 3;
      const makeup = c.createGain();
      makeup.gain.value = 2.1;
      const lim = c.createDynamicsCompressor();
      lim.threshold.value = -2;
      lim.knee.value = 0;
      lim.ratio.value = 20;
      lim.attack.value = 0.002;
      lim.release.value = 0.12;
      this.master.connect(comp).connect(makeup).connect(lim).connect(c.destination);
      this.music = c.createGain();
      this.sfx = c.createGain();
      this.amb = c.createGain();
      this.verb = c.createConvolver();
      this.verb.buffer = this.impulse(1.8, 2.4);
      const send = c.createGain();
      send.gain.value = 0.2;
      send.connect(this.verb).connect(this.master);
      for (const bus of [this.music, this.sfx, this.amb]) {
        bus.connect(this.master);
        bus.connect(send);
      }
      // music: a tone filter (closes while paused), then a duck for big hits
      this.musicTone = c.createBiquadFilter();
      this.musicTone.type = "lowpass";
      this.musicTone.frequency.value = 18000;
      this.musicDuck = c.createGain();
      this.musicIn = c.createGain();
      this.musicIn.connect(this.musicTone).connect(this.musicDuck).connect(this.music);
      this.applyVolumes();
      // phones: hush while the game is in the background, and wake again on return (a tap if the browser insists)
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) c.suspend().catch(() => {});
        else c.resume().catch(() => {});
      });
      const wake = () => c.state !== "running" && !document.hidden && c.resume().catch(() => {});
      addEventListener("pointerdown", wake, { capture: true });
      addEventListener("keydown", wake, { capture: true });
      this.ready = Promise.all(
        Object.entries(BANKS).map(([k, url]) =>
          fetch(url)
            .then((r) => (r.ok ? r.arrayBuffer() : null))
            .then((b) => (b ? c.decodeAudioData(b) : null))
            .then((buf) => (this.buffers[k] = buf))
            .catch(() => null),
        ),
      );
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
  }
  get now() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  impulse(sec, decay) {
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
    }
    return buf;
  }
  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(this.volumes.music * 1.6, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.05);
    this.amb.gain.setTargetAtTime(this.volumes.sfx * 0.55, t, 0.05);
  }
  /** Paused: the music goes muffled, as if the book were closed over it. */
  muffle(on) {
    if (!this.ctx) return;
    this.musicTone.frequency.setTargetAtTime(on ? 900 : 18000, this.ctx.currentTime, 0.15);
  }
  duck(db = 4, release = 0.7) {
    if (!this.ctx) return;
    const g = this.musicDuck.gain,
      now = this.ctx.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.min(g.value, 1), now);
    g.linearRampToValueAtTime(10 ** (-db / 20), now + 0.03);
    g.setTargetAtTime(1, now + 0.1, release / 3);
  }

  // ---------- playback ----------
  clip(bank, region, { when = 0, rate = 1, gain = 1, pan = 0, dest, attack = 0.004, release = 0.08, dur } = {}) {
    const buf = this.buffers[bank];
    if (!this.ctx || !buf || !region) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = c.createGain();
    const len = Math.min(dur ?? region.duration / rate, region.duration / rate);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.setValueAtTime(gain, t0 + Math.max(attack, len - release));
    g.gain.linearRampToValueAtTime(0, t0 + len);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    out.connect(dest || this.sfx);
    src.connect(g);
    src.start(t0, region.start, len * rate + 0.01);
    src.stop(t0 + len + 0.05);
  }
  note(inst, midi, { when, dur = 0.8, gain = 0.5, pan = 0, dest } = {}) {
    const zones = INSTRUMENT_CLIPS[inst];
    if (!zones) return;
    const f = midiHz(midi);
    let best = zones[0];
    for (const z of zones) if (Math.abs(Math.log2(f / z.rootHz)) < Math.abs(Math.log2(f / best.rootHz))) best = z;
    const rate = f / best.rootHz;
    this.clip("inst", best, {
      when,
      rate,
      gain,
      pan,
      dest,
      dur: Math.min(best.duration / rate, dur + 0.3),
      release: Math.min(0.35, dur * 0.5),
    });
  }
  drum(name, { when, gain = 0.5, pan = 0, rate = 1, dest } = {}) {
    this.clip("inst", PERCUSSION_CLIPS[name], { when, gain, pan, rate, dest });
  }
  foley(name, opts = {}) {
    this.clip("foley", FOLEY_CLIPS[name], opts);
  }
  noise({
    when,
    dur = 0.2,
    freq = 2000,
    q = 0.8,
    gain = 0.3,
    type = "bandpass",
    sweep = 0,
    pan = 0,
    attack = 0.008,
    dest,
  } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    if (!this._noise) {
      const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this._noise = b;
    }
    const src = c.createBufferSource();
    src.buffer = this._noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t0);
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t0 + dur);
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    src.connect(f).connect(g);
    out.connect(dest || this.sfx);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }
  tone({ when, freq = 440, dur = 0.3, gain = 0.2, type = "sine", glide = 0, pan = 0, attack = 0.01 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      out = p;
    }
    o.connect(g);
    out.connect(this.sfx);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }
  /** A small synthesised voice with a pitch contour: [[time, Hz], ...]. */
  chirp({
    when,
    steps,
    dur = 0.2,
    gain = 0.08,
    type = "sine",
    filter = 3000,
    q = 0.7,
    wobble = 0,
    wobbleHz = 18,
    pan = 0,
  }) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(steps[0][1], t0);
    for (const [t, hz] of steps.slice(1)) o.frequency.exponentialRampToValueAtTime(hz, t0 + t);
    if (wobble) {
      const l = c.createOscillator(),
        lg = c.createGain();
      l.frequency.value = wobbleHz;
      lg.gain.value = steps[0][1] * wobble;
      l.connect(lg).connect(o.frequency);
      l.start(t0);
      l.stop(t0 + dur + 0.05);
    }
    const f = c.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = filter;
    f.Q.value = q;
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + Math.min(0.03, dur * 0.2));
    g.gain.setValueAtTime(gain, t0 + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    let out = g;
    if (pan && c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    o.connect(f).connect(g);
    out.connect(this.sfx);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  // ---------- the land's ambience ----------
  loop(key, region, { gain = 0.3, rate = 1, fade = 1.5 } = {}) {
    if (!this.ctx || !this.buffers.ambience || !region) return;
    this.stopLoop(key, fade);
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.buffers.ambience;
    src.loop = true;
    src.loopStart = region.start + 0.05;
    src.loopEnd = region.start + region.duration - 0.05;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(gain, c.currentTime, fade / 3);
    src.connect(g).connect(this.amb);
    src.start(c.currentTime, region.start + 0.05);
    this.loops.set(key, { src, g });
  }
  loopGain(key, gain, t = 0.6) {
    const l = this.loops.get(key);
    if (l && this.ctx) l.g.gain.setTargetAtTime(gain, this.ctx.currentTime, t / 3);
  }
  stopLoop(key, fade = 1) {
    const l = this.loops.get(key);
    if (!l || !this.ctx) return;
    l.g.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
    l.src.stop(this.ctx.currentTime + fade + 0.2);
    this.loops.delete(key);
  }
  /** The land's air: layered loops of different lengths, a bird or a gust now and then, and its weather. At dusk
   *  the pond's birds go quiet and a cricket sings instead. */
  setLand(theme, { weather = 0, dusk = false } = {}) {
    if (!this.ctx) return;
    const go = () => {
      const out = AMBIENCE[LAND_AMBIENCE[theme]];
      if (!out) {
        for (const k of ["base", "detail", "early", "weather"]) this.stopLoop("amb-" + k);
        clearTimeout(this._accent);
        return;
      }
      const key = theme + (dusk ? "-dusk" : "");
      if (this.land !== key) {
        const layers = { base: 0.26, detail: 0.12, early: dusk ? 0 : 0.08, weather };
        for (const [k, gn] of Object.entries(layers)) {
          if (out[k] && gn > 0) this.loop("amb-" + k, out[k], { gain: gn });
          else this.stopLoop("amb-" + k);
        }
      } else if (out.weather) {
        if (weather > 0 && !this.loops.has("amb-weather")) this.loop("amb-weather", out.weather, { gain: weather });
        else this.loopGain("amb-weather", weather, 2);
      }
      this.land = key;
      const accent = ACCENTS[dusk && theme === "pond" ? "cricket" : LAND_ACCENT[theme]];
      clearTimeout(this._accent);
      const next = () => {
        this._accent = setTimeout(
          () => {
            if (this.ctx?.state === "running")
              this.clip("ambience", accent, {
                dest: this.amb,
                gain: 0.18 + Math.random() * 0.1,
                pan: -0.7 + Math.random() * 1.4,
                rate: 0.9 + Math.random() * 0.2,
              });
            next();
          },
          8000 + Math.random() * 12000,
        );
      };
      next();
    };
    if (this.buffers.ambience) go();
    else this.ready?.then(go);
  }
}
