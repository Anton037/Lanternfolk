// Lanternfolk's sound: one AudioContext with music, sound and room buses, three offline CC0 banks
// (foley, instruments, the room), and the table's sound effects. Effects are short recipes:
// recorded transients from the banks, shaped noise for paper and flame, and tuned instrument notes.
// The banks hold exactly what is played here (tools/build-foley.py and tools/pack-audio.mjs).
import { FOLEY_CLIPS } from "./foley-bank.js";
import { INSTRUMENT_CLIPS, PERCUSSION_CLIPS } from "./instrument-bank.js";
import { FIRE_LOOP, PAD_CLIP, NIGHT_AIR, ACCENTS } from "./room-bank.js";

const BANKS = {
  foley: "audio/foley.wav",
  inst: "audio/instruments.mp3",
  room: "audio/room.mp3",
};
// which little voice each figure has (Audio.voice); anything unlisted squeaks like a small critter
const VOICE_OF = {
  bumbleBee: "bee",
  queenBee: "bee",
  hiveMother: "bee",
  hiveBalloon: "bee",
  mouse: "critter",
  rabbit: "critter",
  hare: "critter",
  ermine: "critter",
  mole: "critter",
  snowMole: "critter",
  ladybird: "critter",
  glowWorm: "critter",
  snail: "critter",
  crane: "bird",
  heron: "bird",
  penguin: "bird",
  bat: "bird",
  butterfly: "spirit",
  moth: "spirit",
  owl: "owl",
  owlet: "owl",
  fox: "yip",
  frostFox: "yip",
  cat: "yip",
  doe: "deer",
  fawn: "deer",
  hart: "deer",
  reindeer: "deer",
  goat: "deer",
  bear: "big",
  yeti: "big",
  wildBoar: "big",
  badger: "big",
  tortoise: "big",
  snapdragon: "plant",
  dandelion: "plant",
  sunflower: "plant",
  sprout: "plant",
  acornLobber: "plant",
  root: "plant",
  iceWisp: "spirit",
  inkSprite: "spirit",
  echo: "spirit",
  snowLantern: "spirit",
  pebbleGolem: "stone",
  crystalTower: "stone",
  watchTower: "stone",
  shieldGuard: "knight",
  thistleKnight: "knight",
  frostSkater: "critter",
  spider: "skitter",
  hedgehog: "snuffle",
  hedgehogElder: "snuffle",
};
// what comes out of the dark now and then, per land: a cricket in the Meadow, a gust on the Ridge
const NIGHT_ACCENTS = { blossomMeadow: "cricket", snowRidge: "gust" };
// the far-off chimes of other lanterns in the dark (MIDI notes, one or two at a time), per land
const FAR_CHIMES = { blossomMeadow: [81, 84, 86, 88, 91], snowRidge: [79, 83, 86, 90, 93] };
// music sits about 4 dB above the room's ambience (the room bus is trimmed down a little): hushed, like the dark
const MUSIC_TRIM = 1.6;
// how far (dB) and how long (s) the music steps back for the table's big moments
const DUCK = {
  strike: [2.5, 0.4],
  wick: [4, 0.8],
  hearth: [6, 1.2],
  fall: [3, 0.8],
  charge: [5, 1],
  phase: [6, 2],
  win: [8, 2.5],
  lose: [8, 2.5],
  snuff: [3, 0.9],
};
const ROOM_TRIM = 0.8;
const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

export class Audio {
  constructor(base = "") {
    this.base = base;
    this.ctx = null;
    this.buffers = {};
    this.volumes = { master: 0.9, music: 0.6, sfx: 0.85, room: 0.7 };
    this.loops = new Map();
    this.unlocked = false;
    this.muted = false;
  }

  /** Must be called from a user gesture (first tap/click). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC({ latencyHint: "interactive" });
      const c = this.ctx;
      this.master = c.createGain();
      this.comp = c.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.ratio.value = 3;
      // mix: the bus compressor, make-up gain to bring the game to a phone-friendly loudness (about -20 LUFS),
      // and a fast limiter on the very end so the lift never clips
      this.makeup = c.createGain();
      this.makeup.gain.value = 2.3;
      this.limiter = c.createDynamicsCompressor();
      this.limiter.threshold.value = -2;
      this.limiter.knee.value = 0;
      this.limiter.ratio.value = 20;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.12;
      this.master.connect(this.comp).connect(this.makeup).connect(this.limiter).connect(c.destination);
      this.music = c.createGain();
      this.sfx = c.createGain();
      this.room = c.createGain();
      // a small warm space round the table: every bus sends a little into a soft convolution reverb
      this.verb = c.createConvolver();
      this.verb.buffer = this.makeImpulse(1.6, 2.6);
      this.verbSend = c.createGain();
      this.verbSend.gain.value = 0.22;
      this.verbSend.connect(this.verb).connect(this.master);
      for (const bus of [this.music, this.sfx, this.room]) {
        bus.connect(this.master);
        bus.connect(this.verbSend);
      }
      // music passes a lowpass the dial closes a little at night, then a trim that sits it about 5 dB over the
      // room and that a Hushed duel pulls down
      this.musicTone = c.createBiquadFilter();
      this.musicTone.type = "lowpass";
      this.musicTone.frequency.value = 16000;
      this.musicTrim = c.createGain();
      this.musicTrim.gain.value = MUSIC_TRIM;
      this.musicIn = c.createGain();
      // a big blow on the table ducks the music for a moment, so the hit lands instead of drowning in the song
      this.musicDuck = c.createGain();
      this.musicIn.connect(this.musicTone).connect(this.musicTrim).connect(this.musicDuck).connect(this.music);
      this.applyVolumes();
      this.loadBanks();
    }
    if (this.ctx.state === "suspended") this.ctx.resume();
    this.unlocked = true;
  }

  makeImpulse(sec, decay) {
    const c = this.ctx;
    const len = Math.floor(c.sampleRate * sec);
    const buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** decay;
    }
    return buf;
  }

  loadBanks() {
    this.ready = Promise.all(
      Object.entries(BANKS).map(([k, url]) =>
        fetch(this.base + url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((b) => (b ? this.ctx.decodeAudioData(b) : null))
          .then((buf) => (this.buffers[k] = buf))
          .catch(() => null),
      ),
    );
    return this.ready;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.muted ? 0 : this.volumes.master;
    this.master.gain.setTargetAtTime(m, t, 0.05);
    this.music.gain.setTargetAtTime(this.volumes.music, t, 0.05);
    this.sfx.gain.setTargetAtTime(this.volumes.sfx, t, 0.05);
    this.room.gain.setTargetAtTime(this.volumes.room * ROOM_TRIM, t, 0.05);
  }
  setNight(night) {
    this.night = !!night;
    this.toneMusic();
  }
  /** A Hushed duel: the music draws back and dulls, as if heard from far off in the dark. */
  setHushed(hushed) {
    this.hushed = !!hushed;
    if (!this.ctx) return;
    this.musicTrim.gain.setTargetAtTime(MUSIC_TRIM * (hushed ? 0.55 : 1), this.ctx.currentTime, 1.0);
    this.toneMusic();
  }
  toneMusic() {
    if (!this.ctx) return;
    const f = this.hushed ? 1800 : this.night ? 3200 : 16000;
    this.musicTone.frequency.setTargetAtTime(f, this.ctx.currentTime, 1.2);
  }

  // ---------- low-level playback ----------
  clip(bank, region, { when = 0, rate = 1, gain = 1, pan = 0, dest, attack = 0.004, release = 0.08, dur } = {}) {
    const buf = this.buffers[bank];
    if (!this.ctx || !buf || !region) return null;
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
    return { src, gain: g };
  }

  /** A tuned note from the multi-sampled instruments. */
  note(inst, midi, { when, dur = 0.8, gain = 0.5, pan = 0, dest } = {}) {
    const zones = INSTRUMENT_CLIPS[inst];
    if (!zones) return;
    const f = midiHz(midi);
    let best = zones[0];
    for (const z of zones) if (Math.abs(Math.log2(f / z.rootHz)) < Math.abs(Math.log2(f / best.rootHz))) best = z;
    let rate = f / best.rootHz;
    const maxDur = best.duration / rate;
    this.clip("inst", best, {
      when,
      rate,
      gain,
      pan,
      dest: dest || this.sfx,
      dur: Math.min(maxDur, dur + 0.3),
      release: Math.min(0.35, dur * 0.5),
    });
  }
  /** A held string chord tone from the studio string pad (long enough for whole bars). */
  pad(midi, { when, dur = 2, gain = 0.1, dest } = {}) {
    let rate = midiHz(midi) / PAD_CLIP.rootHz;
    while (rate > 2.2) rate /= 2;
    while (rate < 0.45) rate *= 2;
    this.clip("room", PAD_CLIP, {
      when,
      rate,
      gain,
      dest: dest || this.sfx,
      attack: 0.35,
      release: 0.6,
      dur: Math.min(dur + 0.4, PAD_CLIP.duration / rate),
    });
  }
  drum(name, { when, gain = 0.5, pan = 0, rate = 1, dest } = {}) {
    this.clip("inst", PERCUSSION_CLIPS[name], { when, gain, pan, rate, dest: dest || this.sfx });
  }
  foley(name, opts = {}) {
    this.clip("foley", FOLEY_CLIPS[name], opts);
  }
  /** Shaped noise: paper slides, breaths of flame, hiss. */
  noise({
    when,
    dur = 0.2,
    freq = 2000,
    q = 0.8,
    gain = 0.3,
    type = "bandpass",
    sweep = 0,
    pan = 0,
    attack = 0.01,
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
      p.pan.value = pan;
      g.connect(p);
      out = p;
    }
    src.connect(f).connect(g);
    out.connect(this.sfx);
    src.start(t0, Math.random());
    src.stop(t0 + dur + 0.05);
  }
  tone({ when, freq = 440, dur = 0.3, gain = 0.2, type = "sine", glide = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx;
    const t0 = Math.max(c.currentTime, when || c.currentTime);
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t0 + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g).connect(this.sfx);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  /**
   * A little synthesised voice: an oscillator through a filter with a pitch contour and a wobble.
   * steps: [[time, Hz], ...] from the start; the voice fades out over dur.
   */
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

  /**
   * The folk's own little voices, by the kind of figure on the card: bees buzz, mice squeak, owls hoot,
   * bears and yetis grumble, flowers pop, wisps shimmer, stone folk knock. A strike is a touch bolder.
   */
  voice(model, { pan = 0, why = "play" } = {}) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - (this._lastVoice || 0) < 0.08) return;
    this._lastVoice = now;
    const kind = VOICE_OF[model] || "critter";
    const b = why === "strike" ? 1.12 : 1;
    const r = (0.93 + Math.random() * 0.14) * b;
    const g = why === "strike" ? 1.15 : 1;
    switch (kind) {
      case "bee":
        this.chirp({
          steps: [
            [0, 190 * r],
            [0.25, 220 * r],
          ],
          dur: 0.32,
          gain: 0.05 * g,
          type: "sawtooth",
          filter: 900,
          wobble: 0.05,
          wobbleHz: 32,
          pan,
        });
        break;
      case "critter":
        this.chirp({
          steps: [
            [0, 1500 * r],
            [0.06, 2100 * r],
          ],
          dur: 0.09,
          gain: 0.045 * g,
          type: "triangle",
          filter: 5000,
          pan,
        });
        this.chirp({
          when: now + 0.1,
          steps: [
            [0, 1700 * r],
            [0.05, 2300 * r],
          ],
          dur: 0.08,
          gain: 0.035 * g,
          type: "triangle",
          filter: 5000,
          pan,
        });
        break;
      case "bird":
        this.chirp({
          steps: [
            [0, 2400 * r],
            [0.05, 3200 * r],
            [0.12, 2600 * r],
          ],
          dur: 0.14,
          gain: 0.04 * g,
          type: "sine",
          filter: 7000,
          pan,
        });
        this.chirp({
          when: now + 0.16,
          steps: [
            [0, 2800 * r],
            [0.06, 3400 * r],
          ],
          dur: 0.1,
          gain: 0.03 * g,
          pan,
        });
        break;
      case "owl":
        this.chirp({
          steps: [
            [0, 440 * r],
            [0.25, 400 * r],
          ],
          dur: 0.32,
          gain: 0.07 * g,
          type: "sine",
          filter: 1500,
          pan,
        });
        this.chirp({
          when: now + 0.36,
          steps: [
            [0, 420 * r],
            [0.35, 370 * r],
          ],
          dur: 0.42,
          gain: 0.06 * g,
          filter: 1500,
          pan,
        });
        break;
      case "yip":
        this.chirp({
          steps: [
            [0, 650 * r],
            [0.07, 1150 * r],
            [0.18, 700 * r],
          ],
          dur: 0.2,
          gain: 0.05 * g,
          type: "triangle",
          filter: 3000,
          pan,
        });
        break;
      case "deer":
        this.chirp({
          steps: [
            [0, 520 * r],
            [0.18, 470 * r],
          ],
          dur: 0.32,
          gain: 0.05 * g,
          type: "triangle",
          filter: 2200,
          wobble: 0.04,
          wobbleHz: 11,
          pan,
        });
        break;
      case "big":
        this.chirp({
          steps: [
            [0, 120 * r],
            [0.12, 150 * r],
            [0.4, 90 * r],
          ],
          dur: 0.45,
          gain: 0.09 * g,
          type: "sawtooth",
          filter: 520,
          q: 1.4,
          wobble: 0.03,
          wobbleHz: 26,
          pan,
        });
        this.noise({ dur: 0.35, freq: 700, q: 0.6, gain: 0.05 * g, type: "lowpass", pan });
        break;
      case "plant":
        this.note("kalimba", 72 + Math.round(Math.random() * 5), { gain: 0.12 * g, dur: 0.3, pan });
        this.noise({ dur: 0.08, freq: 3000, q: 1, gain: 0.06 * g, pan });
        break;
      case "spirit":
        [0, 5, 9].forEach((st, i) =>
          this.note("celesta", 86 + st, { gain: 0.06 * g, dur: 0.5, pan, when: now + i * 0.05 }),
        );
        break;
      case "stone":
        this.note("marimba", 50 + Math.round(Math.random() * 3), { gain: 0.2 * g, dur: 0.3, pan });
        this.foley("ceramic_knock_000", { gain: 0.15 * g, rate: 0.7, pan, when: now + 0.03 });
        break;
      case "knight":
        this.note("brass", 67, { gain: 0.07 * g, dur: 0.18, pan });
        this.note("brass", 72, { gain: 0.07 * g, dur: 0.3, pan, when: now + 0.12 });
        break;
      case "skitter":
        for (let i = 0; i < 4; i++)
          this.note("pizz", 84 + ((i * 3) % 5), { gain: 0.06 * g, dur: 0.08, pan, when: now + i * 0.045 });
        break;
      case "snuffle":
        for (let i = 0; i < 3; i++)
          this.noise({ when: now + i * 0.08, dur: 0.06, freq: 1800 * r, q: 2, gain: 0.07 * g, pan });
        break;
      default:
        break;
    }
  }

  // ---------- looping room sound ----------
  loop(key, bank, region, { gain = 0.3, rate = 1, dest, fade = 1.5 } = {}) {
    if (!this.ctx || !this.buffers[bank] || !region) return;
    this.stopLoop(key, fade);
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.buffers[bank];
    src.loop = true;
    src.loopStart = region.start + 0.05;
    src.loopEnd = region.start + region.duration - 0.05;
    src.playbackRate.value = rate;
    const g = c.createGain();
    g.gain.value = 0;
    g.gain.setTargetAtTime(gain, c.currentTime, fade / 3);
    src.connect(g).connect(dest || this.room);
    src.start(c.currentTime, region.start + 0.05);
    this.loops.set(key, { src, g, gain });
  }
  loopGain(key, gain, t = 0.6) {
    const l = this.loops.get(key);
    if (l && this.ctx) l.g.gain.setTargetAtTime(gain, this.ctx.currentTime, t / 3);
  }
  /** A Guardian's second phase: its weather swells out of the dark. */
  setStorm(on) {
    this.loopGain("air-weather", on ? 0.24 : 0.08, 2.5);
  }
  stopLoop(key, fade = 1) {
    const l = this.loops.get(key);
    if (!l || !this.ctx) return;
    const c = this.ctx;
    l.g.gain.setTargetAtTime(0, c.currentTime, fade / 3);
    l.src.stop(c.currentTime + fade + 0.2);
    this.loops.delete(key);
  }
  /** The land's night air round the table (layered loops, a cricket or a gust out of the dark now and then, the
   * far-off chime of another lantern) and the flame's crackle, loud by the hearth and a whisper at the table. */
  setRoom(land, { camp = false, guardian = false } = {}) {
    if (!this.ctx) return;
    this.land = land;
    const run = () => {
      const air = NIGHT_AIR[land];
      // the land's weather (spring rain, blizzard) only blows in while a Guardian sits at the table
      const layers = { base: 0.18, detail: 0.07, weather: guardian ? 0.08 : 0 };
      for (const [layer, gain] of Object.entries(layers)) {
        if (air?.[layer] && gain > 0) this.loop("air-" + layer, "room", air[layer], { gain });
        else this.stopLoop("air-" + layer);
      }
      this.loop("fire", "room", FIRE_LOOP, { gain: camp ? 0.5 : 0.09 });
      clearTimeout(this._accentTimer);
      const next = () => {
        this._accentTimer = setTimeout(
          () => {
            if (!this.muted && this.ctx?.state === "running") {
              const side = Math.random() < 0.5 ? -1 : 1;
              if (Math.random() < 0.6) {
                const name = NIGHT_ACCENTS[this.land];
                if (name)
                  this.accent(name, {
                    gain: 0.14 + Math.random() * 0.1,
                    pan: side * (0.5 + Math.random() * 0.4),
                    rate: 0.9 + Math.random() * 0.2,
                  });
              } else this.farChime(side * (0.3 + Math.random() * 0.6));
            }
            next();
          },
          7000 + Math.random() * 12000,
        );
      };
      next();
    };
    if (this.buffers.room) run();
    else this.ready?.then(run);
  }
  /** Somewhere far off in the dark another lantern's little chime rings, once or twice. */
  farChime(pan = 0) {
    if (!this.ctx) return;
    const notes = FAR_CHIMES[this.land] || FAR_CHIMES.blossomMeadow;
    const now = this.ctx.currentTime;
    const n = 1 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++)
      this.note("celesta", notes[Math.floor(Math.random() * notes.length)], {
        gain: 0.035 + Math.random() * 0.02,
        dur: 1.4,
        when: now + i * (0.35 + Math.random() * 0.3),
        pan,
        dest: this.room,
      });
  }
  accent(name, opts = {}) {
    this.clip("room", ACCENTS[name], { dest: this.room, ...opts });
  }

  /** Pull the music down by `db` and let it swell back over `release` seconds. */
  duck(db = 4, release = 0.7) {
    if (!this.musicDuck) return;
    const g = this.musicDuck.gain,
      now = this.ctx.currentTime;
    const to = 10 ** (-db / 20);
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.min(g.value, 1), now);
    g.linearRampToValueAtTime(Math.min(g.value, to), now + 0.03);
    g.setTargetAtTime(1, now + 0.12, release / 3);
  }

  // ---------- the table's sounds ----------
  play(name, o = {}) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (DUCK[name]) this.duck(...DUCK[name]);
    const pan = o.pan || 0;
    const r = () => 0.94 + Math.random() * 0.12;
    switch (name) {
      case "draw": // a card slides off the deck and over the cloth
        this.noise({ dur: 0.22, freq: 3200, q: 0.6, gain: 0.16, sweep: 0.5, pan });
        this.foley("stylus_tap_000", { gain: 0.25, rate: 1.4 * r(), pan });
        break;
      case "pick":
        this.noise({ dur: 0.12, freq: 4200, q: 0.9, gain: 0.08, pan });
        break;
      case "place": // paper meets felt: a soft pat
        this.foley("felt_tap", { gain: 0.7, rate: r(), pan });
        this.noise({ dur: 0.16, freq: 1600, q: 0.7, gain: 0.12, sweep: 0.4, pan });
        this.foley("wooden_resonator", { gain: 0.18, rate: 1.3 * r(), pan, when: now + 0.02 });
        break;
      case "hop": // the little figure jumps onto its card
        this.note("pizz", 72 + (o.pitch || 0), { gain: 0.22, dur: 0.2, pan });
        this.note("pizz", 79 + (o.pitch || 0), { gain: 0.18, dur: 0.25, pan, when: now + 0.08 });
        break;
      case "clack": // a wooden toy lands on its stand: a bright knock and a little rattle as it settles
        this.foley("wooden_resonator", { gain: 0.34, rate: 1.7 * r(), pan });
        this.foley("stylus_tap_001", { gain: 0.16, rate: 0.85 * r(), pan, when: now + 0.07 });
        this.foley("stylus_tap_000", { gain: 0.08, rate: 0.95 * r(), pan, when: now + 0.13 });
        break;
      case "strike":
        this.noise({ dur: 0.18, freq: 900, q: 0.5, gain: 0.2, sweep: 2.5, pan });
        this.foley("clay_thump", { gain: 0.55, rate: (o.big ? 0.8 : 1.05) * r(), pan, when: now + 0.08 });
        break;
      case "block":
        this.foley("wooden_resonator", { gain: 0.6, rate: 0.9 * r(), pan });
        this.foley("felt_tap", { gain: 0.4, rate: 0.8, pan });
        break;
      case "miss":
        this.noise({ dur: 0.3, freq: 2400, q: 1.2, gain: 0.12, sweep: 0.3, pan });
        break;
      case "fall": // the wooden figure clatters onto its side, the card is folded away with a falling harp line
        this.foley("wooden_resonator", { gain: 0.4, rate: 1.25 * r(), pan, when: now + 0.28 });
        this.foley("wooden_resonator", { gain: 0.22, rate: 1.5 * r(), pan, when: now + 0.4 });
        [76, 72, 67, 64].forEach((m, i) =>
          this.note("harp", m, { gain: 0.16, dur: 0.4, pan, when: now + 0.06 + i * 0.07 }),
        );
        this.noise({ dur: 0.5, freq: 2000, q: 0.5, gain: 0.08, sweep: 0.3, pan, when: now + 0.15 });
        break;
      case "snuff": // a lamp goes out: a puff, a hiss of smoke
        this.noise({ dur: 0.18, freq: 500, q: 0.6, gain: 0.35, type: "lowpass", pan });
        this.noise({ dur: 1.1, freq: 5200, q: 0.4, gain: 0.06, sweep: 0.5, pan, when: now + 0.08, attack: 0.15 });
        this.note("bow", 50, { gain: 0.1, dur: 0.8, pan });
        break;
      case "kindle": // the hanging lantern catches and burns up: a soft rush of flame and a low warm chord
        this.noise({ dur: 1.1, freq: 500, q: 0.4, gain: 0.16, sweep: 2.4, type: "lowpass" });
        this.note("harp", 55, { gain: 0.08, dur: 1.4, when: now + 0.08 });
        this.note("harp", 62, { gain: 0.07, dur: 1.4, when: now + 0.16 });
        this.foley("brass_plate", { gain: 0.08, rate: 0.7, when: now + 0.05 });
        break;
      case "light": // match strike, a breath of flame, a little bell
        this.noise({ dur: 0.12, freq: 5000, q: 1.5, gain: 0.18, pan });
        this.noise({
          dur: 0.6,
          freq: 700,
          q: 0.5,
          gain: 0.18,
          sweep: 1.8,
          type: "lowpass",
          pan,
          when: now + 0.05,
          attack: 0.08,
        });
        this.note("celesta", 84 + (o.pitch || 0), { gain: 0.2, dur: 0.8, pan, when: now + 0.12 });
        break;
      case "wick": // a hit on the candle: flare and sizzle
        this.noise({ dur: 0.5, freq: 900, q: 0.4, gain: 0.32, sweep: 3, type: "lowpass", pan: 0.6 });
        this.noise({ dur: 0.7, freq: 6000, q: 0.6, gain: 0.07, pan: 0.6, when: now + 0.1 });
        this.drum("tumba", { gain: 0.35, pan: 0.6 });
        break;
      case "hearth": // the Keeper is hurt: a deep thud and a cold breath
        this.drum("kick", { gain: 0.75 });
        this.foley("foley_heavy", { gain: 0.4, rate: 0.7 });
        this.note("bow", 38, { gain: 0.2, dur: 1.2 });
        break;
      case "blank": // a blank page: paper flutter and an empty note
        this.noise({ dur: 0.5, freq: 3000, q: 0.5, gain: 0.12, sweep: 0.4 });
        this.note("ceramic", 55, { gain: 0.2, dur: 1.0 });
        break;
      case "dawn":
        [0, 4, 7, 12].forEach((s, i) =>
          this.note("celesta", 79 + s, { gain: 0.11, dur: 0.6, when: now + i * 0.09, pan: -0.3 + i * 0.2 }),
        );
        break;
      case "night":
        [0, 3, 7, 10].forEach((s, i) => this.note("harp", 62 + s, { gain: 0.13, dur: 0.9, when: now + i * 0.11 }));
        this.accent("cricket", { gain: 0.2, when: now + 0.5 });
        break;
      case "dial": // the dial clicks round one notch
        for (let i = 0; i < 3; i++)
          this.foley("stylus_tap_001", { gain: 0.25, rate: 1.6 + i * 0.1, pan: -0.6, when: now + i * 0.06 });
        this.foley("spindle_strike", { gain: 0.2, rate: 1.2, pan: -0.6, when: now + 0.2 });
        break;
      case "glow": // a pebble of light drops in the dish
        this.note("celesta", 88 + (o.pitch || 0), { gain: 0.1, dur: 0.5, pan: 0.6 });
        break;
      case "spend":
        this.note("kalimba", 76 - (o.pitch || 0), { gain: 0.12, dur: 0.3, pan: 0.6 });
        break;
      case "endTurn": // the Keeper taps the lantern: brass and a soft bell
        this.foley("brass_plate", { gain: 0.25, rate: 1.2, pan: 0.6 });
        this.drum("triangle", { gain: 0.18, pan: 0.6, when: now + 0.03 });
        break;
      case "yourTurn": // the turn comes back to the Keeper: two soft kalimba notes from the lantern's side
        this.note("kalimba", 74, { gain: 0.1, dur: 0.5, pan: 0.5 });
        this.note("kalimba", 81, { gain: 0.08, dur: 0.7, pan: 0.5, when: now + 0.11 });
        break;
      case "puppet": // the Wayfarer raises a puppet behind the paper
        this.noise({ dur: 0.35, freq: 1800, q: 0.8, gain: 0.1, sweep: 1.6, pan });
        this.foley("reed_release", { gain: 0.25, rate: 1.1 * r(), pan });
        break;
      case "step": // a land creature steps out from behind the screen
        this.noise({ dur: 0.25, freq: 2600, q: 0.6, gain: 0.12, sweep: 0.5, pan });
        this.foley("felt_tap", { gain: 0.5, rate: 0.9 * r(), pan, when: now + 0.18 });
        break;
      case "damage":
        this.foley("ceramic_knock_000", { gain: 0.3, rate: 1.2 * r(), pan });
        break;
      case "heal":
        this.note("harp", 79, { gain: 0.14, dur: 0.6, pan });
        this.note("harp", 86, { gain: 0.12, dur: 0.6, pan, when: now + 0.08 });
        break;
      case "freeze":
        this.foley("frost_step", { gain: 0.5, pan });
        this.note("celesta", 93, { gain: 0.1, dur: 1, pan, when: now + 0.05 });
        break;
      case "charge":
        this.drum("taiko", { gain: 0.6, pan });
        this.noise({ dur: 0.6, freq: 300, q: 0.4, gain: 0.25, sweep: 3, type: "lowpass", pan });
        break;
      case "mark":
        this.drum("taikoHand", { gain: 0.4, pan });
        break;
      case "phase":
        this.drum("gong", { gain: 0.5 });
        this.drum("swell", { gain: 0.3 });
        break;
      case "hush":
        this.note("bow", 41, { gain: 0.25, dur: 2 });
        this.noise({ dur: 2.2, freq: 400, q: 0.3, gain: 0.08, type: "lowpass", attack: 0.8 });
        break;
      case "swap":
        this.noise({ dur: 0.3, freq: 2200, q: 0.6, gain: 0.12, pan });
        this.foley("felt_tap", { gain: 0.4, rate: 1.1, pan, when: now + 0.2 });
        break;
      case "ui":
        this.foley("stylus_tap_000", { gain: 0.3, rate: 1.3 });
        break;
      case "burn": // a creature catches a smoulder: a small hiss and an ember tick
        this.noise({ dur: 0.5, freq: 3800, q: 0.7, gain: 0.08, sweep: 0.6, pan, attack: 0.05 });
        this.note("kalimba", 57, { gain: 0.08, dur: 0.3, pan });
        break;
      case "skip": // a chilled or frozen creature can't strike: a short, muffled whiff
        this.noise({ dur: 0.22, freq: 1400, q: 1.2, gain: 0.07, sweep: 0.5, pan });
        this.note("celesta", 81, { gain: 0.05, dur: 0.4, pan, when: now + 0.05 });
        break;
      case "overdraw": // a card with no room in the hand flutters away
        this.noise({ dur: 0.7, freq: 3400, q: 0.6, gain: 0.12, sweep: 1.8, pan: -0.5 });
        break;
      case "stargaze": // the stars sort the deck: a little shower of celesta
        [91, 88, 84, 86, 93].forEach((m, i) =>
          this.note("celesta", m, { gain: 0.06, dur: 0.5, pan: -0.5 + i * 0.2, when: now + i * 0.06 }),
        );
        break;
      case "walk": // the lantern pawn hops along the inked road on the map
        this.foley("felt_tap", { gain: 0.25, rate: 1.4 * r(), pan: o.pan || 0 });
        this.foley("stylus_tap_001", { gain: 0.08, rate: 1.1 * r(), pan: o.pan || 0 });
        break;
      case "deny":
        this.foley("wooden_resonator", { gain: 0.35, rate: 0.7 });
        break;
      case "page": // turning a storybook page
        this.noise({ dur: 0.45, freq: 2600, q: 0.5, gain: 0.16, sweep: 0.6 });
        this.noise({ dur: 0.2, freq: 1200, q: 0.6, gain: 0.1, when: now + 0.25 });
        break;
      case "sew": // Old Moth's needle: quick stitches
        for (let i = 0; i < 4; i++) this.noise({ dur: 0.07, freq: 5000, q: 2, gain: 0.08, when: now + i * 0.12 });
        this.note("celesta", 91, { gain: 0.08, dur: 0.5, when: now + 0.5 });
        break;
      case "coin": // Glimmers: fireflies chime into the jar
        [0, 7, 12].forEach((s, i) => this.note("celesta", 86 + s, { gain: 0.08, dur: 0.4, when: now + i * 0.06 }));
        break;
      case "win":
        [60, 64, 67, 72, 76, 79, 84].forEach((m, i) =>
          this.note("harp", m, { gain: 0.2, dur: 1.2, when: now + i * 0.07 }),
        );
        this.note("brass", 60, { gain: 0.18, dur: 1.6, when: now + 0.5 });
        this.note("brass", 67, { gain: 0.14, dur: 1.6, when: now + 0.5 });
        break;
      case "lose":
        [67, 63, 60, 55].forEach((m, i) => this.note("bow", m, { gain: 0.16, dur: 1.3, when: now + i * 0.35 }));
        break;
      default:
        break;
    }
  }
}
