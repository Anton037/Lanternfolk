import { ScapeSampler } from "./soundscape.js";
import { LocalSampler } from "./local.js";
import { PhysicalVoices } from "./physical-voices.js";
import { InstrumentSampler } from "./instrument-sampler.js";
import { AmbienceSampler } from "./ambience-sampler.js";
import {
  softClipCurve,
  MUSIC_SCALE,
  MASTER_LEVEL,
  MIX_DRIVE,
  AMB_REF,
  roomImpulse,
  SFX_ROOM_BIOME,
  colorNoise,
} from "./sound-data.js";
import { replaceMusicEffects, holdParam } from "./audio-effects.js";

/* The master chain: sfx and music -> drive -> compressor -> muffle -> limiter -> soft clipper -> output.
     The soft clipper keeps the signal below 0.93 whatever the mix does. */
/* opts.room: false leaves out the two reverbs (test engines that only count notes: every convolver holds the
     transform of its impulse, megabytes each) */
export function buildGraph(engine, ctx, opts = {}) {
  engine.ctx = ctx;
  engine.verbIn = engine.musicImpulse = engine.musicEffects = null;
  engine.physical = new PhysicalVoices(ctx, { decode: !engine.budgetOnly });
  engine.instruments = new InstrumentSampler(ctx, { decode: !engine.budgetOnly });
  engine.ambience = new AmbienceSampler(ctx, { decode: !engine.budgetOnly });
  engine.scape = new ScapeSampler(ctx, { decode: !engine.budgetOnly });
  engine.local = new LocalSampler(ctx, { decode: !engine.budgetOnly });
  engine.comp = ctx.createDynamicsCompressor();
  engine.comp.threshold.value = -14;
  engine.comp.ratio.value = 4;
  engine.comp.attack.value = 0.004;
  engine.comp.release.value = 0.2;
  engine.drive = ctx.createGain();
  engine.drive.gain.value = MIX_DRIVE;
  engine.drive.connect(engine.comp);
  engine.limiter = ctx.createDynamicsCompressor();
  engine.limiter.threshold.value = -3;
  engine.limiter.knee.value = 0;
  engine.limiter.ratio.value = 20;
  engine.limiter.attack.value = 0.001;
  engine.limiter.release.value = 0.08;
  engine.clip = ctx.createWaveShaper();
  engine.clip.curve = softClipCurve();
  engine.master = ctx.createGain();
  engine.master.gain.value = MASTER_LEVEL;
  engine.limiter.connect(engine.master);
  engine.master.connect(engine.clip);
  engine.clip.connect(ctx.destination);
  // Warm master lowpass between the buses and the limiter: gently warms the mix when paused (~1600 Hz),
  // on the upgrade screen (~2400 Hz), or at critical low Ward (<25% HP, ~2800 Hz), and opens to 18000 Hz otherwise.
  engine.muffle = ctx.createBiquadFilter();
  engine.muffle.type = "lowpass";
  engine._muffleWant = engine._wantMuffle();
  engine._muffleParam = engine.muffle.frequency;
  engine.muffle.frequency.value = engine._muffleWant;
  engine.muffle.Q.value = 0.3;
  engine.comp.connect(engine.muffle);
  engine.muffle.connect(engine.limiter);
  engine.sfx = ctx.createGain();
  engine.sfx.gain.value = engine.sfxVol;
  engine.sfx.connect(engine.drive);
  // Clean UI / chime / preview bus bypassing the world/music lowpass muffle
  engine.uiBus = ctx.createGain();
  engine.uiBus.gain.value = engine.sfxVol;
  engine.uiBus.connect(engine.limiter);
  engine.ambBus = ctx.createGain();
  engine.ambBus.gain.value = engine.ambVol;
  // The room gives way to the big hits a little deeper than the music does (duck)
  engine.ambDuck = ctx.createGain();
  engine.ambBus.connect(engine.ambDuck);
  engine.ambDuck.connect(engine.drive);
  // Mus is the input of the music at unity; its volume is musLevel at the end of the music chain, so that
  // the glue compressor works the same at every volume setting
  engine.mus = ctx.createGain();
  engine.musLevel = ctx.createGain();
  engine.musLevel.gain.value = engine.musVol * MUSIC_SCALE;
  // The music passes a gain stage of its own that dips briefly on big hits (duck)
  engine.duckGain = ctx.createGain();
  // A fade stage between the music and the duck (the calm theme fades back in after a boss)
  engine.fade = ctx.createGain();
  engine.mus.connect(engine.fade);
  // Fade -> glue compressor -> make-up gain -> volume -> duck (mixFor sets the glue per track kind)
  engine.glue = ctx.createDynamicsCompressor();
  engine.stings = ctx.createGain();
  engine.stings.connect(engine.glue);
  engine.makeup = ctx.createGain();
  engine.fade.connect(engine.glue);
  engine.glue.connect(engine.makeup);
  engine.makeup.connect(engine.musLevel);
  engine.musLevel.connect(engine.duckGain);
  engine.duckGain.connect(engine.drive);
  engine.mixFor("fight", true);
  // the pump: pads, bass, strings, brass and swell voices pass it; accented kicks dip it (a sidechain feel)
  engine.pump = ctx.createGain();
  engine.pump.connect(engine.mus);
  // Music harmonic pad passes into engine.mus (which already scales by Music volume).
  engine.atmos = ctx.createGain();
  engine.atmosPump = ctx.createGain();
  engine.atmos.gain.value = engine.atmosPump.gain.value = 1;
  engine.atmos.connect(engine.mus);
  engine.atmosPump.connect(engine.pump);
  if (opts.room !== false) {
    engine.musicImpulse = roomImpulse(ctx, 2);
    // The room of the big sounds (a shorter impulse); its level follows the biome (setMusic)
    engine.sfxVerbIn = ctx.createGain();
    let sfxVerb = ctx.createConvolver();
    sfxVerb.buffer = roomImpulse(ctx, 1.4);
    engine.sfxVerbOut = ctx.createGain();
    engine.sfxVerbOut.gain.value = SFX_ROOM_BIOME.blossomMeadow;
    // audio/soundscape.js setBiomeRoom crossfades this to a room shaped for each biome
    const sfxVerbFade = ctx.createGain();
    engine.sfxVerbIn.connect(sfxVerb);
    sfxVerb.connect(sfxVerbFade);
    sfxVerbFade.connect(engine.sfxVerbOut);
    engine.biomeRoom = { conv: sfxVerb, g: sfxVerbFade };
    engine.roomBiome = null;
    engine.sfxVerbOut.connect(engine.sfx);
  }
  replaceMusicEffects(engine, 0.28);
  let len = ctx.sampleRate;
  engine.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  let data = engine.noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  // the music and its atmospheres take pink or brown noise (opts.color, see colorNoise)
  engine.pinkBuf = colorNoise(ctx, "pink");
  engine.brownBuf = colorNoise(ctx, "brown");
}

export function _wantMuffle(engine) {
  if (engine.muffleState?.paused) return 1600;
  if (engine.muffleState?.choosing) return 2400;
  if (engine.lowWard || engine.muffleState?.lowWard) return 2800;
  return 18000;
}

export function _syncMuffle(engine) {
  const want = engine._wantMuffle();
  const freq = engine.muffle?.frequency;
  if (engine._muffleWant === want && engine._muffleParam === freq) return;
  engine._muffleWant = want;
  engine._muffleParam = freq;
  if (engine.ctx && freq) {
    if (freq.setTargetAtTime) {
      const now = engine.ctx.currentTime;
      holdParam(freq, now);
      freq.setTargetAtTime(want, now, 0.25);
    } else {
      freq.value = want;
    }
  }
}

export function setMuffleState(engine, opts = {}) {
  if (!engine.muffleState) engine.muffleState = { paused: false, choosing: false, lowWard: false };
  if (typeof opts === "string") {
    engine.muffleState.paused = opts === "paused" || opts === "pause";
    engine.muffleState.choosing = opts === "choosing" || opts === "choose" || opts === "upgrade";
    engine.lowWard = engine.muffleState.lowWard = opts === "lowWard" || opts === "low";
  } else if (opts && typeof opts === "object") {
    if ("paused" in opts || "pause" in opts) engine.muffleState.paused = !!(opts.paused ?? opts.pause);
    if ("choosing" in opts || "choose" in opts) engine.muffleState.choosing = !!(opts.choosing ?? opts.choose);
    if ("state" in opts) {
      engine.muffleState.choosing = opts.state === "choose" || opts.state === "choosing";
      if (opts.state === "paused" || opts.state === "pause") engine.muffleState.paused = true;
      else if (opts.state === "fight" || opts.state === "cleared") engine.muffleState.paused = false;
    }
    if ("lowWard" in opts || "lowHp" in opts) {
      engine.lowWard = engine.muffleState.lowWard = !!(opts.lowWard ?? opts.lowHp);
    } else if (opts.hp != null && opts.maxHp > 0) {
      engine.lowWard = engine.muffleState.lowWard = opts.hp > 0 && opts.hp / opts.maxHp < 0.25;
    }
  } else if (!opts) {
    engine.muffleState.paused = false;
    engine.muffleState.choosing = false;
    engine.lowWard = engine.muffleState.lowWard = false;
  }
  if (!engine.muffleState.paused && engine.mode === "menu") engine.held = null;
  engine._syncMuffle();
  return engine._muffleWant;
}

export function setVolumes(engine, sfx, music, ambience) {
  engine.sfxVol = sfx;
  const wasMuted = engine.musVol <= 0;
  engine.musVol = music;
  const amb = ambience !== undefined ? ambience : sfx > 0 || music > 0 ? AMB_REF : 0;
  engine.ambVol = amb;
  if (!engine.ctx) return;
  let now = engine.ctx.currentTime;
  engine.sfx.gain.setTargetAtTime(sfx, now, 0.05);
  if (engine.uiBus) engine.uiBus.gain.setTargetAtTime(sfx, now, 0.05);
  engine.musLevel.gain.setTargetAtTime(music * MUSIC_SCALE, now, 0.1);
  engine.ambBus.gain.setTargetAtTime(amb, now, 0.05);
  engine.atmos.gain.setTargetAtTime(1, now, 0.1);
  engine.atmosPump.gain.setTargetAtTime(1, now, 0.1);
  if (music <= 0) engine.stopMusicBed();
  else if (wasMuted && engine.live()) engine.startMusicBed(engine.playKind, engine.playBiome);
}

/* The glue of the music: gentle on the calm themes, hard and loud on the boss tracks (a dense wall) */
export function mixFor(engine, kind, immediate = false) {
  if (!engine.glue) return;
  let boss = kind === "boss",
    g = engine.glue,
    now = engine.ctx.currentTime;
  const adjust = (param, value) => {
    if (immediate) param.setValueAtTime(value, now);
    else {
      holdParam(param, now);
      param.setTargetAtTime(value, now, 0.06);
    }
  };
  adjust(g.threshold, boss ? -20 : -16);
  adjust(g.ratio, boss ? 5 : 2);
  adjust(g.knee, boss ? 3 : 10);
  adjust(g.attack, boss ? 0.004 : 0.02);
  adjust(g.release, boss ? 0.12 : 0.3);
  adjust(engine.makeup.gain, boss ? 1.3 : 1.1);
}
