// Synthesize voices from modal profiles and recorded material transients.
import { SOURCE_CLIPS } from "./source-bank.js";
import { playAmbienceAccent } from "./ambience-sampler.js";
import { hash, physicalProfile, P } from "./voice-profiles.js";

let bytesPromise;
const decodedByCtx = new WeakMap();
export function preloadPhysicalAudio() {
  if (!bytesPromise && typeof fetch === "function")
    bytesPromise = fetch("audio/physical-bank.wav")
      .then((r) => {
        if (!r.ok) throw new Error("Physical audio bank unavailable");
        return r.arrayBuffer();
      })
      .catch(() => {
        bytesPromise = null;
        return null;
      });
  return bytesPromise;
}
const sample = {
  report: "reed_release",
  rifle: "compressed_coil",
  shotgun: "split_reed_release",
  metal: "stylus_tap_000",
  plate: "brass_plate",
  heavy: "ceramic_knock_000",
  glass: "porcelain_burst_000",
  flesh: "clay_thump",
  soft: "felt_tap",
  wood: "wooden_resonator",
  blade: "spindle_strike",
  stone: "stone_step_000",
  slate: "wet_slate_step",
  snow: "frost_step",
  ice: "ice_skate_step",
  bog: "bog_squelch_step",
  obsidian: "obsidian_chime_step",
  cinder: "cinder_crunch_step",
  sand: "sand_glass_step",
  grass: "reed_step",
  timber: "panel_step",
  foleyMetal: "foley_metal",
  foleyGlass: "foley_glass",
  foleyWood: "foley_wood",
  foleyHeavy: "foley_heavy",
};
const MODAL_RATIOS = {
  brass: [
    [0.5, 0.14, 2.2],
    [1.0, 0.18, 3.6],
    [1.2, 0.095, 4.8],
    [1.5, 0.078, 6.2],
    [2.0, 0.056, 8.0],
    [2.66, 0.036, 11.2],
  ],
  crystal: [
    [1.0, 0.17, 3.2],
    [2.32, 0.095, 5.1],
    [3.86, 0.054, 7.6],
    [5.41, 0.028, 10.8],
  ],
  wood: [
    [1.0, 0.21, 7.5],
    [3.98, 0.068, 16.5],
  ],
};

function resolveModalKind(p) {
  if (p.modal && MODAL_RATIOS[p.modal]) return p.modal;
  if (p.sample === "glass" || p.sample === "ice" || p.sample === "obsidian") return "crystal";
  if (p.sample === "plate" || p.sample === "metal" || p.sample === "heavy") return "brass";
  return "wood";
}

const BELL_HUMANIZE_RE = /bell|chime|reward|prop|inlay|overdrive|nova|enrage|cleared|victory|evolve|shield|warn|beam/i;
const FAST_HUMANIZE_RE =
  /^(lanternGun|brassShotgun|sparkWand|starSpear|emberLauncher|ringBlade|fireBellows)|hit|crit|step|land|eshot|snipe|wing|lob|chain/i;

export class PhysicalVoices {
  constructor(ctx, { decode = true } = {}) {
    this.ctx = ctx;
    this.buffers = new Map();
    this.recentTriggers = new Map();
    this.flamePhase = 0;
    this.serial = 0;
    this.bank = null;
    this.ready = decode
      ? Promise.resolve(preloadPhysicalAudio()).then(async (bytes) => {
          if (!bytes) return false;
          let p = decodedByCtx.get(ctx);
          if (!p) {
            p = ctx.decodeAudioData(bytes.slice(0)).catch(() => {
              decodedByCtx.delete(ctx);
              return null;
            });
            decodedByCtx.set(ctx, p);
          }
          this.bank = await p;
          this.buffers.clear();
          return !!this.bank;
        })
      : Promise.resolve(false);
  }
  buffer(p, variant) {
    const modal = resolveModalKind(p);
    const key = [
      p.family,
      p.sample,
      p.body.toFixed(1),
      p.dur.toFixed(3),
      variant,
      p.model,
      p.air,
      p.grain,
      p.lowpass,
      p.recordGain,
      p.arc,
      p.warn,
      p.hold,
      modal,
      p.weaponStage || "",
      p.bellToll ? 1 : 0,
      p.ratchet ? 1 : 0,
      p.sigh ? 1 : 0,
      p.ascend ? 1 : 0,
      p.creak ? 1 : 0,
      p.critPing ? 1 : 0,
      p.subDrop || 0,
      p.model ? "procedural" : !!this.bank,
    ].join(":");
    if (this.buffers.has(key)) {
      const b = this.buffers.get(key);
      this.buffers.delete(key);
      this.buffers.set(key, b);
      return b;
    }
    const rate = this.ctx.sampleRate,
      n = Math.ceil(rate * p.dur),
      b = this.ctx.createBuffer(1, n, rate),
      data = b.getChannelData(0);
    const sourceName = sample[p.sample];
    const alternate = variant === 1 ? sourceName?.replace(/_000$/, "_001") : sourceName;
    const region = SOURCE_CLIPS[alternate] || SOURCE_CLIPS[sourceName],
      raw = this.bank?.getChannelData(0),
      sr = this.bank?.sampleRate || 1;
    let state = hash(key) || 1,
      low = 0,
      band = 0,
      phase = 0,
      subPhase = 0;
    let recordedLow = 0;
    const recordedAlpha = p.lowpass ? 1 - Math.exp((-Math.PI * 2 * p.lowpass) / rate) : 1;
    const center =
      p.model === "air" ? 0.055 : p.family === "sparkWand" ? 0.48 : p.family === "fireBellows" ? 0.16 : 0.31;
    const mechanical = p.model === "buzz";
    const ceramic = p.model === "ceramic";
    const liquid = p.model === "rain" || p.model === "water";
    const airy = p.model === "air";
    const partials = MODAL_RATIOS[modal] || MODAL_RATIOS.wood;
    const isFlame = p.weaponStage === "fireBellows";
    const isWeapon = !!p.weaponStage && !isFlame;
    const isWood = modal === "wood";
    for (let i = 0; i < n; i++) {
      const t = i / rate,
        x = t / p.dur;
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      const noise = state / 2147483648 - 1;
      low += 0.035 * (noise - low);
      band += center * (noise - band);
      if (p.model) {
        // Warm, soothing procedural air, water droplet & glazed ceramic wind-chime resonators
        const bell = Math.sin(Math.PI * x) ** 2;
        const flit = 0.5 + 0.5 * Math.sin(t * (14 + p.body * 0.011));
        const drift = mechanical ? 0.055 * Math.cos(t * 5.5) : 0.048 * Math.sin(t * 9 + x * 3.2);
        phase += (Math.PI * 2 * p.body * (0.92 + drift + (liquid ? 0.18 * Math.exp(-t * 24) : 0))) / rate;
        const resonator =
          Math.sin(phase + 0.42 * Math.sin(phase * 1.498)) * 0.22 + Math.sin(phase * 1.998 + 0.15) * 0.045;
        const value = ceramic
          ? (Math.sin(phase) * 0.19 * Math.exp(-t * 3.4) +
              Math.sin(phase * 1.996 + 0.14) * 0.1 * Math.exp(-t * 6.8) +
              Math.sin(phase * 2.992) * 0.038 * Math.exp(-t * 12)) *
            (0.92 + 0.08 * flit)
          : airy
            ? (low * 0.56 + band * 0.38) * bell * (0.74 + 0.26 * flit)
            : liquid
              ? (resonator * 0.74 + band * 0.22) * Math.exp(-t * 17) * (0.7 + 0.3 * flit)
              : (resonator * (mechanical ? 0.72 : 1) + band * (mechanical ? 0.14 : 0.048)) * bell * (0.4 + 0.6 * flit);
        data[i] = value * Math.min(1, t / 0.009, (p.dur - t) / 0.024);
        continue;
      }
      const attackDur = isFlame ? 0.058 : p.warn ? 0.04 : p.hold ? 0.024 : 0.003;
      const tailDur = isFlame ? 0.075 : 0.026;
      const attack = Math.min(1, t / attackDur);
      const tail = Math.min(1, (p.dur - t) / tailDur);

      let envelope;
      if (isFlame) {
        // Smooth Hann-shaped kiln-bellows breath so overlapping grains crossfade seamlessly
        envelope = Math.sin(Math.PI * x) ** 1.35 * (0.82 + 0.18 * Math.sin(t * 23 + variant * 1.9));
      } else if (p.ratchet) {
        // Clockwork escapement ratchet ticks: crisp accelerating pulses
        const tickRate = 10 + 18 * x;
        const tick = Math.max(0, Math.sin(t * tickRate * Math.PI * 2)) ** 6;
        envelope = (0.18 + 0.82 * tick) * (0.35 + 0.65 * x);
      } else if (p.creak) {
        // Creaking iron-bellows draw: rising tension with slow timber/iron stick-slip modulation
        const slip = 0.55 + 0.45 * Math.sin(t * (14 + 22 * x) + Math.sin(t * 9));
        envelope = (0.28 + 0.72 * x) * slip;
      } else if (p.warn) {
        envelope = (0.24 + x * 0.76) * (0.68 + 0.32 * Math.sin(t * (8.5 + variant) * Math.PI * 2) ** 2);
      } else if (p.bellToll) {
        envelope = Math.exp(-t / (p.dur * 0.46));
      } else if (p.sigh) {
        envelope = Math.exp(-t / (p.dur * 0.42)) * (0.84 + 0.16 * Math.cos(t * 7));
      } else if (p.ascend) {
        envelope = Math.sin(Math.PI * Math.min(1, x * 1.05)) ** 0.75 * (0.45 + 0.55 * x);
      } else if (p.hold) {
        envelope = Math.sin(Math.PI * x) ** 0.55;
      } else {
        envelope = Math.exp(-t / (p.dur * 0.25));
      }

      let sweep;
      if (p.sigh) {
        // Lantern-shatter + downward resonant sigh
        sweep = 1.18 * Math.exp(-x * 0.88) + 0.34;
      } else if (p.ascend) {
        // Ascending glass-bell hum
        sweep = 0.78 + 0.46 * x;
      } else if (p.creak) {
        sweep = 0.68 + 0.42 * x + 0.08 * Math.sin(t * 27);
      } else if (p.warn) {
        sweep = 0.76 + 0.4 * x + Math.floor(x * 4) * 0.03;
      } else if (isWood) {
        // Woody bar / marimba / bog fast pitch-drop impact envelope
        sweep = 0.94 + 0.38 * Math.exp(-t * 55);
      } else {
        sweep = 0.94 + 0.22 * Math.exp(-t * 32);
      }

      phase += (Math.PI * 2 * p.body * sweep) / rate;
      let modes = 0;
      for (let m = 0; m < partials.length; m++) {
        const [ratio, weight, decay] = partials[m];
        const modeDecay = p.warn || p.hold || p.ascend ? 1 : Math.exp(-t * decay * (p.bellToll ? 0.52 : 0.85));
        modes += Math.sin(phase * ratio + m * 0.41) * weight * modeDecay;
      }
      if (p.critPing) {
        // Bright harmonic crunch overtone (distinct critical bite without breaking target material identity)
        const pingF = Math.min(3400, Math.max(920, p.body * 3.0));
        modes +=
          (Math.sin(t * Math.PI * 2 * pingF) * 0.22 + Math.sin(t * Math.PI * 2 * pingF * 1.498) * 0.14) *
          Math.exp(-t * 26);
      }
      if (p.bellToll) {
        // Deep bronze sub-swell under the bell partials
        subPhase += (Math.PI * 2 * Math.max(46, p.body * 0.5) * (0.96 + 0.06 * Math.sin(t * 6))) / rate;
        modes += Math.sin(subPhase) * 0.2 * Math.sin(Math.PI * Math.min(1, x * 1.1));
      } else if (p.subDrop) {
        const subF = Math.max(38, p.body * (0.65 + 0.55 * Math.exp(-t * 24)));
        subPhase += (Math.PI * 2 * subF) / rate;
        modes += Math.sin(subPhase) * p.subDrop * 0.34 * Math.exp(-t / (p.dur * 0.32));
      }

      // 3-stage acoustic envelope for all 7 player weapons:
      // Stage 1 (0..10ms): crisp transient attack snap; Stage 2: resonant material body; Stage 3: mechanical tail
      let weaponLayer = 0;
      if (isWeapon) {
        const snapEnv = Math.exp(-t / 0.008);
        const snap = (noise - low) * 0.24 * snapEnv;
        const tailStart = p.dur * 0.42;
        const mechT = Math.max(0, t - tailStart);
        const mechEnv = t > tailStart ? Math.exp(-mechT / (p.dur * 0.14)) * Math.min(1, mechT / 0.006) : 0;
        const mechTone =
          p.weaponStage === "ringBlade"
            ? Math.sin(phase * 2.32) * 0.11 * mechEnv
            : p.weaponStage === "emberLauncher"
              ? (band - low) * 0.22 * mechEnv
              : Math.sin(t * Math.PI * 2 * (p.body * 2.1 + 140)) * 0.08 * mechEnv;
        weaponLayer = snap + mechTone;
      }

      const airEnv = isFlame ? envelope : p.warn ? envelope : Math.exp(-t / (p.dur * 0.38));
      const air = (band - low) * p.air * airEnv;
      const crackle = Math.abs(noise) > 0.89 ? 1 : 0.08;
      const emberCrackle = noise * crackle * p.grain * (isFlame ? envelope : Math.exp(-t * (p.sigh ? 6 : 22)));

      let recorded = 0;
      const hasRecorded = !!(raw && region);
      if (hasRecorded) {
        const position = (region.start + t * (1 + (variant - 1) * 0.035)) * sr;
        const at = Math.floor(position),
          f = position - at;
        if (t * (1 + (variant - 1) * 0.035) < region.duration && at + 1 < raw.length)
          recorded = (raw[at] * (1 - f) + raw[at + 1] * f) * (p.recordGain ?? (p.warn || p.hold ? 0.18 : 0.94));
      }
      recordedLow += recordedAlpha * (recorded - recordedLow);
      const arc = p.arc
        ? (noise - band) *
          p.arc *
          (0.2 + 0.8 * Math.max(0, Math.sin(t * 335 + 2 * Math.sin(t * 71))) ** 12) *
          Math.exp(-t / (p.dur * 0.32))
        : 0;
      const modalMix = hasRecorded
        ? p.warn || p.hold || p.bellToll || p.ascend || p.sigh || p.critPing
          ? 0.68
          : 0.42
        : 1;
      data[i] = (recordedLow + modes * envelope * modalMix + weaponLayer + air + emberCrackle + arc) * attack * tail;
    }
    this.buffers.set(key, b);
    if (this.buffers.size > 128) this.buffers.delete(this.buffers.keys().next().value);
    return b;
  }
  source(engine, id, p, { at = 0, gain = 1, pitch = 0, pan, ambience = false } = {}) {
    const start = engine.nowT() + at,
      end = start + p.dur + 0.025;
    const voice = engine.claim(ambience ? 0.5 : engine.curPri, start, end);
    if (!voice || engine.budgetOnly) return;

    // Repeated sounds build up attenuation and recover smoothly as the tempo falls.
    let fatigueScale = 1;
    if (!ambience && id) {
      const prev = this.recentTriggers.get(id);
      if (prev) {
        prev.count = Math.min(6, (prev.count + 1) * Math.exp(-Math.max(0, start - prev.t) / 0.18));
        prev.t = start;
        fatigueScale = Math.max(0.62, 1 - prev.count * 0.075);
      } else {
        this.recentTriggers.set(id, { t: start, count: 0 });
        if (this.recentTriggers.size > 64) {
          this.recentTriggers.delete(this.recentTriggers.keys().next().value);
        }
      }
    }

    // Per-trigger organic humanization: detune (±35..±65 cents for shots/hits/steps, ±18 cents for bells) & ±1.2 dB gain
    const gainJitter = ambience ? 1 : 10 ** (((Math.random() * 2 - 1) * 1.2) / 20);
    const detuneRange = ambience
      ? 10
      : BELL_HUMANIZE_RE.test(id || p.family)
        ? 18
        : FAST_HUMANIZE_RE.test(id || p.family)
          ? 52
          : 38;
    const detuneCents = pitch + (Math.random() * 2 - 1) * detuneRange;

    const src = this.ctx.createBufferSource(),
      amp = this.ctx.createGain(),
      atten = ambience ? 1 : (engine.curAtten ?? 1),
      distFrac = ambience || p.warn ? 0 : (engine.curDistFrac ?? 0),
      level = p.gain * gain * atten * fatigueScale * gainJitter;
    const variant = (this.serial++ + ((Math.random() * 3) | 0)) % 3;
    src.buffer = this.buffer(p, variant);
    if (src.detune) src.detune.value = detuneCents;
    voice.node = src;
    voice.amp = amp;
    amp.gain.setValueAtTime(level, start);
    amp.gain.setValueAtTime(level, start + Math.max(0.001, p.dur - 0.02));
    amp.gain.linearRampToValueAtTime(0, start + p.dur);

    // Spatial distance high-frequency attenuation: distant cues soften organically into the room
    let out = src;
    if (!ambience && distFrac > 0.15 && typeof this.ctx.createBiquadFilter === "function") {
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      const cutoff = Math.max(1900, 14000 * Math.pow(0.14, distFrac));
      lp.frequency.setValueAtTime(cutoff, start);
      lp.Q.value = 0.65;
      out.connect(lp);
      voice.filter = lp;
      out = lp;
    }
    out.connect(amp);
    const baseRev = ambience ? 0.24 : p.warn ? 0.04 : 0.07 + distFrac * 0.17;
    engine.route(
      amp,
      {
        ...(ambience ? { dest: engine.ambBus } : {}),
        pan,
        rev: Math.max(engine.curRev || 0, baseRev),
      },
      voice,
    );
    src.start(start);
    src.stop(end);
    if (!engine.offline) src.onended = () => engine._cleanupVoice(voice);
  }
  play(engine, id, arg) {
    if (id === "place") {
      engine.placePlay(arg?.id || "sparks", { g: 1, pan: 0 });
      return;
    }
    const p = physicalProfile(id, arg);
    if (!engine.gate(id === "hit" || id === "crit" ? `${id}:${p.family}` : id, p.gate)) return;
    if (id === "fireBellows") {
      // Smooth cross-faded kiln-bellows draft + soft organic ember pop (avoids 15/sec clip machine-gunning)
      this.source(engine, id, p, { gain: arg?.heavy ? 1.1 : 0.92 });
      if ((this.flamePhase++ & 1) === 0) {
        this.source(
          engine,
          "flameEmber",
          { dur: 0.14, sample: "cinder", body: 380, air: 0.12, grain: 0.22, gain: 0.1, lowpass: 3400, modal: "wood" },
          { at: 0.06, gain: 0.85 },
        );
      }
      return;
    }
    this.source(engine, id, p, arg?.heavy ? { gain: 1.18 } : arg?.lanternBeat ? { pitch: 200 } : undefined);
    // Overdrive 4th-shot heavy brass weight accent
    if (arg?.heavy) {
      this.source(
        engine,
        "heavyAccent",
        {
          dur: 0.16,
          sample: "plate",
          body: 112,
          air: 0.08,
          grain: 0.04,
          gain: 0.14,
          lowpass: 1900,
          modal: "brass",
          subDrop: 0.32,
        },
        { at: 0 },
      );
    }
    // Weapon mechanical tail layer for distinct tactile foley across the 7 weapons
    if (id === "brassShotgun")
      this.source(engine, "chamber", { ...P.ui, sample: "metal", body: 280, gain: 0.11 }, { at: 0.13 });
    else if (id === "starSpear")
      this.source(engine, "chamber", { ...P.ui, sample: "plate", body: 360, gain: 0.12 }, { at: 0.18 });
    else if (id === "emberLauncher")
      this.source(
        engine,
        "ventTail",
        { dur: 0.18, sample: "soft", body: 140, air: 0.26, grain: 0.05, gain: 0.1, lowpass: 1800, modal: "wood" },
        { at: 0.11 },
      );
    else if (id === "lanternGun")
      this.source(
        engine,
        "escapement",
        { dur: 0.065, sample: "metal", body: 610, air: 0.02, grain: 0.02, gain: 0.065, lowpass: 3600, modal: "brass" },
        { at: 0.055 },
      );
  }
  place(engine, id, a = {}) {
    if (playAmbienceAccent(engine, id, a)) return;
    this.source(engine, id, physicalProfile(id, null, true), { gain: a.g ?? 1, pan: a.pan || 0, ambience: true });
  }
}

export { physicalProfile } from "./voice-profiles.js";
export { setNaturalWave } from "./waveforms.js";
