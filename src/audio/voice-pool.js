import { MAX_MUSIC_VOICES, MUSIC_RESERVE, MAX_VOICES } from "./sound-data.js";
import { holdParam } from "./audio-effects.js";
import { setNaturalWave } from "./physical-voices.js";
import { pickInstrumentSample, getPercussionClip, sampleRateInRange } from "./instrument-sampler.js";

/* Voice limit: at most MAX_VOICES oscillators/sources are alive. A new voice that finds the list
     full takes the place of the oldest voice of lower (or, for sounds, equal) priority; music (0)
     never drops anything and is skipped instead, loops (beds) are never dropped. */
export function claim(engine, pri, start, end, opt) {
  let now = engine.nowT();
  // 2.8.2: music (priority 0) is counted apart from the sounds.
  if (pri === 0) {
    let music = engine.musicVoiceList;
    if (music.length >= 12) {
      for (let i = music.length - 1; i >= 0; i--)
        if (music[i].end < now) {
          engine._cleanupVoice(music[i]);
          music[i] = music[music.length - 1];
          music.pop();
        }
    }
    if (end > engine.maxEnd && end < 1e8) engine.maxEnd = end;
    let live = 0;
    for (let i = 0; i < music.length; i++) if (music[i].end > start) live++;
    if (live >= MAX_MUSIC_VOICES - (opt ? MUSIC_RESERVE : 0)) {
      if (opt) engine.musicShed++;
      else engine.musicSkipped++;
      return null;
    }
    if (live + 1 > engine.musicPeak) engine.musicPeak = live + 1;
    let voice = {
      node: null,
      filter: null,
      amp: null,
      panner: null,
      send: null,
      pri: 0,
      start: start,
      end: end,
      loop: false,
    };
    music.push(voice);
    engine.musicScheduled++;
    return voice;
  }
  let list = engine.voices;
  if (list.length >= MAX_VOICES) {
    for (let i = list.length - 1; i >= 0; i--)
      if (list[i].end < now) {
        if (!list[i].bed) engine._cleanupVoice(list[i]);
        list[i] = list[list.length - 1];
        list.pop();
      }
  }
  let voice = {
    node: null,
    filter: null,
    amp: null,
    panner: null,
    send: null,
    pri: pri,
    start: start,
    end: end,
    loop: false,
  };
  if (end > engine.maxEnd && end < 1e8) engine.maxEnd = end;
  if (list.length < MAX_VOICES) {
    list.push(voice);
    engine.soundVoices++;
    return voice;
  }
  let victim = -1;
  for (let i = 0; i < list.length; i++) {
    let other = list[i];
    if (other.loop || other.pri > pri || (other.pri === pri && pri < 1)) continue;
    if (
      victim < 0 ||
      other.pri < list[victim].pri ||
      (other.pri === list[victim].pri && other.start < list[victim].start)
    )
      victim = i;
  }
  if (victim < 0) {
    engine.dropped++;
    return null;
  }
  let old = list[victim];
  try {
    holdParam(old.amp.gain, now);
    old.amp.gain.setTargetAtTime(0, now, 0.004);
    old.node.stop(now + 0.03);
  } catch {
    engine._cleanupVoice(old);
  }
  list[victim] = voice;
  engine.soundVoices++;
  engine.dropped++;
  return voice;
}

/* Disconnect every node of a finished one-shot voice so Firefox's MediaTrackGraph never retains zombie
     filter / panner / reverb-send chains across long runs. */
export function _cleanupVoice(engine, voice) {
  if (!voice || engine.offline) return;
  const { node, filter, amp, panner, send, extras } = voice;
  voice.node = voice.filter = voice.amp = voice.panner = voice.send = voice.extras = null;
  if (extras) {
    for (let i = 0; i < extras.length; i++) {
      try {
        extras[i].disconnect();
      } catch {}
    }
  }
  try {
    if (node) node.disconnect();
  } catch {}
  try {
    if (filter) filter.disconnect();
  } catch {}
  try {
    if (amp) amp.disconnect();
  } catch {}
  try {
    if (panner) panner.disconnect();
  } catch {}
  try {
    if (send) send.disconnect();
  } catch {}
}

/* opts: to (end pitch), detune, attack, hold (flat level after the attack), lp/bp/q (low-pass or band-pass; lpTo ends the
     sweep), env (Float32Array, 0..1: the whole level curve replaces the exponential envelope: tremolo), dest/at/pri,
     opt (an optional music voice) */
export function tone(engine, freq, dur, wave, vol, opts = {}) {
  if (!(dur > 0) || !(freq > 0)) return;
  let ctx = engine.ctx,
    start = ctx.currentTime + Math.max(0, opts.at || 0),
    atten = opts.dest || engine.curBus ? 1 : (engine.curAtten ?? 1),
    level = vol * atten,
    voice = engine.claim(
      opts.pri != null ? opts.pri : opts.dest ? 0 : engine.curPri,
      start,
      start + dur + 0.02,
      opts.opt,
    );
  if (!voice) return;
  engine.logMusic(voice, "t", freq, level, opts);
  if (engine.budgetOnly) return;
  const instBuf = engine.instruments?.buffer;
  let sample = !opts.to && instBuf ? pickInstrumentSample(wave, freq) : null;
  // A note too far from every recorded zone would have to be clamped to a wrong pitch: the synth voice plays it instead
  if (sample && !sampleRateInRange(freq / sample.rootHz)) sample = null;
  if (sample) {
    const src = ctx.createBufferSource();
    const amp = ctx.createGain();
    const rate = freq / sample.rootHz;
    src.buffer = instBuf;
    src.playbackRate.setValueAtTime(rate, start);
    if (opts.detune) src.detune.value = opts.detune;
    voice.node = src;
    voice.amp = amp;
    // Acoustic recordings carry higher crest factor than raw oscillators; lift gently to match mix targets.
    const isSustained = wave === "bow" || wave === "reed" || wave === "brass";
    const sampleGain = level * (isSustained ? 1.55 : 1.7);
    const playDur = Math.min(dur, sample.duration / rate);
    engine.envelope(amp, start, Math.max(0.03, playDur), sampleGain, {
      ...opts,
      attack: Math.min(playDur * 0.45, opts.attack || (isSustained ? 0.02 : 0.003)),
      hold: opts.hold ?? (isSustained ? playDur * 0.42 : playDur * 0.25),
    });
    let target = amp;
    if (opts.bp || (opts.lp && opts.lp < 2200)) {
      const filter = ctx.createBiquadFilter();
      filter.type = opts.bp ? "bandpass" : "lowpass";
      const baseCut = opts.bp || Math.max(opts.lp, 900);
      filter.Q.value = opts.q || (opts.bp ? 2.0 : 0.6);
      if (opts.lpTo > 0) {
        filter.frequency.setValueAtTime(Math.max(1, baseCut), start);
        filter.frequency.exponentialRampToValueAtTime(opts.lpTo, start + playDur);
      } else {
        filter.frequency.value = baseCut;
      }
      filter.connect(amp);
      voice.filter = filter;
      target = filter;
    }
    src.connect(target);
    engine.route(amp, opts, voice);
    if (!engine.offline) src.onended = () => engine._cleanupVoice(voice);
    src.start(start, sample.start, Math.min(sample.duration, (playDur + 0.03) * rate));
    return;
  }
  let osc = ctx.createOscillator(),
    amp = ctx.createGain();
  voice.node = osc;
  voice.amp = amp;
  setNaturalWave(ctx, osc, wave);
  osc.frequency.setValueAtTime(freq, start);
  if (opts.to) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), start + dur);
  }
  if (opts.detune) {
    osc.detune.value = opts.detune;
  }
  const isMusicDest =
    opts.dest === engine.mus || opts.dest === engine.pump || opts.dest === engine.delay || opts.dest === engine.stings;
  const isSustained = wave === "bow" || wave === "reed" || wave === "brass" || wave === "ceramic";
  const isPluck = wave === "harp" || wave === "kalimba" || wave === "marimba" || wave === "celesta";
  const extras = [];

  engine.envelope(amp, start, dur, level, opts);
  let target = amp;
  if (opts.lp || opts.bp || (isPluck && isMusicDest)) {
    let filter = ctx.createBiquadFilter();
    filter.type = opts.bp ? "bandpass" : "lowpass";
    const baseCut = opts.bp || opts.lp || 2600;
    filter.Q.value = opts.q || (opts.bp ? 2.2 : 0.7);
    if (opts.lpTo > 0) {
      filter.frequency.setValueAtTime(Math.max(1, baseCut), start);
      filter.frequency.exponentialRampToValueAtTime(opts.lpTo, start + dur);
    } else if (isPluck && !opts.bp && isMusicDest) {
      // Dynamic lowpass decay envelope (2.4x -> 1.0x cutoff) for organic plucked warmth
      const nyq = (ctx.sampleRate || 44100) * 0.44;
      const startCut = Math.min(nyq, Math.max(120, baseCut * 2.4));
      const endCut = Math.min(nyq, Math.max(120, baseCut));
      filter.frequency.setValueAtTime(startCut, start);
      filter.frequency.exponentialRampToValueAtTime(endCut, start + Math.max(0.04, dur * 0.72));
    } else {
      filter.frequency.value = baseCut;
    }
    filter.connect(amp);
    voice.filter = filter;
    target = filter;
  }
  osc.connect(target);

  // Subtle 2-voice detune (±6 cents) & delayed vibrato on sustained musical instruments
  if (isMusicDest && isSustained && dur >= 0.24 && !opts.to) {
    const osc2 = ctx.createOscillator(),
      mix2 = ctx.createGain();
    setNaturalWave(ctx, osc2, wave);
    osc2.frequency.setValueAtTime(freq, start);
    const baseDet = opts.detune || 0;
    osc.detune.setValueAtTime(baseDet - 6, start);
    osc2.detune.setValueAtTime(baseDet + 6, start);
    mix2.gain.value = 0.44;
    osc2.connect(mix2);
    mix2.connect(target);
    osc2.start(start);
    osc2.stop(start + dur + 0.02);
    extras.push(osc2, mix2);
    if (dur >= 0.42 && (wave === "bow" || wave === "reed" || wave === "brass")) {
      const lfo = ctx.createOscillator(),
        lfoGain = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.setValueAtTime(4.8, start);
      lfoGain.gain.setValueAtTime(0, start);
      lfoGain.gain.setValueAtTime(0, start + 0.14);
      lfoGain.gain.linearRampToValueAtTime(5.5, start + Math.min(dur * 0.65, 0.34));
      lfo.connect(lfoGain);
      lfoGain.connect(osc.detune);
      lfoGain.connect(osc2.detune);
      lfo.start(start);
      lfo.stop(start + dur + 0.02);
      extras.push(lfo, lfoGain);
    }
  }
  if (extras.length) voice.extras = extras;

  engine.route(amp, opts, voice);
  if (!engine.offline) osc.onended = () => engine._cleanupVoice(voice);
  osc.start(start);
  osc.stop(start + dur + 0.02);
}

export function envelope(engine, amp, start, dur, vol, opts) {
  let attack = Math.min(dur * 0.9, Math.max(0.0001, opts.attack || 0.004));
  let safeVol = Math.max(1e-4, vol);
  if (opts.env) {
    let env = opts.env,
      curve = new Float32Array(env.length);
    for (let i = 0; i < env.length; i++) curve[i] = env[i] * safeVol;
    amp.gain.setValueCurveAtTime(curve, start, dur);
    return;
  }
  amp.gain.setValueAtTime(1e-4, start);
  amp.gain.exponentialRampToValueAtTime(safeVol, start + attack);
  if (opts.hold > 0)
    amp.gain.setValueAtTime(safeVol, start + attack + Math.min(opts.hold, Math.max(0, dur * 0.95 - attack)));
  amp.gain.exponentialRampToValueAtTime(1e-4, start + dur);
}

export function noise(engine, dur, vol, opts = {}) {
  if (!(dur > 0)) return;
  let ctx = engine.ctx,
    start = ctx.currentTime + Math.max(0, opts.at || 0),
    atten = opts.dest || engine.curBus ? 1 : (engine.curAtten ?? 1),
    level = vol * atten,
    voice = engine.claim(
      opts.pri != null ? opts.pri : opts.dest ? 0 : engine.curPri,
      start,
      start + dur + 0.02,
      opts.opt,
    );
  if (!voice) return;
  engine.logMusic(voice, "n", opts.f || 2e3, level, opts);
  if (engine.budgetOnly) {
    Math.random(); // Keep the noise-source offset draw in the reference schedule.
    return;
  }
  const percClip = opts.perc && engine.instruments?.buffer ? getPercussionClip(opts.perc) : null;
  if (percClip) {
    const jitter = Math.random(); // Preserve RNG parity with noise fallback
    const src = ctx.createBufferSource();
    src.buffer = engine.instruments.buffer;
    src.playbackRate.setValueAtTime((opts.rate || 1) * (0.97 + jitter * 0.06), start);
    const amp = ctx.createGain();
    voice.node = src;
    voice.amp = amp;
    const playDur = Math.min(Math.max(dur, 0.16), percClip.duration);
    engine.envelope(amp, start, playDur, level * 1.85, {
      ...opts,
      attack: 0.002,
      hold: playDur * 0.35,
    });
    src.connect(amp);
    engine.route(amp, opts, voice);
    if (!engine.offline) src.onended = () => engine._cleanupVoice(voice);
    src.start(start, percClip.start, percClip.duration);
    return;
  }
  let src = ctx.createBufferSource();
  src.buffer = engine.noiseOf(opts.color);
  src.loop = true;
  src.playbackRate.value = opts.rate || 1;
  let filter = ctx.createBiquadFilter();
  filter.type = opts.type || "lowpass";
  filter.frequency.setValueAtTime(Math.max(1, opts.f || 2e3), start);
  if (opts.to > 0) {
    filter.frequency.exponentialRampToValueAtTime(opts.to, start + dur);
  }
  filter.Q.value = opts.q || 0.8;
  let amp = ctx.createGain();
  voice.node = src;
  voice.filter = filter;
  voice.amp = amp;
  engine.envelope(amp, start, dur, level, { ...opts, attack: opts.attack || 0.003 });
  src.connect(filter);
  filter.connect(amp);
  engine.route(amp, opts, voice);
  if (!engine.offline) src.onended = () => engine._cleanupVoice(voice);
  src.start(start, Math.random() * Math.max(0, src.buffer.duration - 0.5));
  src.stop(start + dur + 0.02);
}

/* 3.2.0: where a voice goes: its bus (opts.dest, the sounds by default), panned with opts.pan (-1..1) and sent to
     the music reverb with opts.rev (send level) */
export function route(engine, amp, opts, voice = null) {
  let dest = opts.dest || engine.curBus || engine.sfx,
    pan = opts.pan != null ? opts.pan : opts.dest ? 0 : engine.curPan,
    rev = opts.rev != null ? opts.rev : opts.dest ? 0 : engine.curRev,
    room = opts.dest && opts.dest !== engine.ambBus ? engine.verbIn : engine.sfxVerbIn;
  if (pan && engine.ctx.createStereoPanner) {
    let panner = engine.ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    amp.connect(panner);
    panner.connect(dest);
    if (voice) voice.panner = panner;
  } else amp.connect(dest);
  if (rev && room) {
    let send = engine.ctx.createGain();
    send.gain.value = rev;
    amp.connect(send);
    send.connect(room);
    if (voice) voice.send = send;
  }
}

/* test hook: with musicLog set (an array) every music voice is recorded: kind, start, pitch, level, length,
     bus (m music, d delay, p pump, b bloom) */
export function logMusic(engine, voice, kind, pitch, vol, opts) {
  if (!engine.musicLog || voice.pri !== 0) return;
  let dest = opts.dest;
  engine.musicLog.push({
    kind,
    t: voice.start,
    pitch,
    vol,
    dur: voice.end - voice.start,
    bus: opts.bloom ? "b" : dest === engine.delay ? "d" : dest === engine.pump ? "p" : "m",
  });
}

/* Subtle rhythmic sidechain compression dip on the pump bus when boss kicks strike */
export function pumpDip(engine, at = 0, depth = 0.25) {
  if (engine.budgetOnly || !engine.pump || !engine.ctx) return;
  const t = Math.max(engine.ctx.currentTime, engine.ctx.currentTime + at);
  const g = engine.pump.gain;
  try {
    holdParam(g, t);
    g.linearRampToValueAtTime(Math.max(0.55, 1 - depth), t + 0.012);
    g.exponentialRampToValueAtTime(1, t + 0.14);
  } catch {}
}
