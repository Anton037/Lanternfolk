import { EVENT_AMBIENCE, ROOM_TONE_LEVEL, ROOM_TONE_RECIPES } from "./sound-data.js";
import { setNaturalWave } from "./physical-voices.js";
import { holdParam, stopSources } from "./audio-effects.js";
import { scoreOrigin, musicTrack, scoreBed } from "./score.js";

/* Called every frame of a running world: `speed` (0..1, null: no lantern-craft hum) drives the lantern-craft
     hum, `ambience` is the id of the biome event that is on (or null), and optional `state` drives muffle warmth.
     Everything here stops by itself when this is not called for 0.8 s (pause, menus) or the music mode is not a fight. */
export function setState(engine, speed, ambience, state) {
  if (state !== undefined) engine.setMuffleState(state);
  if (!engine.ctx) return;
  engine.liveT = engine.ctx.currentTime;
  engine.speed = speed;
  const event = Object.hasOwn(EVENT_AMBIENCE, ambience) ? ambience : null;
  if (event !== engine.amb) engine.accentT = engine.ctx.currentTime + 1.2;
  engine.amb = event;
  engine._syncMuffle();
  let hum = engine.beds.hum;
  if (hum && speed != null && Math.abs(speed - (engine._humSpeed ?? -1)) > 0.018) {
    engine._humSpeed = speed;
    let now = engine.ctx.currentTime;
    hum.parts.a.frequency.setTargetAtTime(76 + 26 * speed, now, 0.08);
    hum.parts.b.frequency.setTargetAtTime(152 + 52 * speed, now, 0.08);
    hum.parts.lp.frequency.setTargetAtTime(270 + 190 * speed, now, 0.08);
  }
}

/* Beds are the quiet loops: the lantern-craft hum and the biome event ambience. */
export function startBed(engine, name) {
  if (engine.beds[name]) return;
  const event = EVENT_AMBIENCE[name];
  let ctx = engine.ctx,
    now = ctx.currentTime,
    gain = ctx.createGain(),
    nodes = [],
    parts = {},
    level = name === "hum" ? 0.02 : event.level;
  gain.gain.setValueAtTime(1e-4, now);
  gain.gain.setTargetAtTime(level, now, event?.attack ?? 0.35);
  gain.connect(name === "hum" ? engine.sfx : engine.ambBus);
  let bed = { name, gain, nodes, parts };
  engine.beds[name] = bed;
  let osc = (type, freq) => {
      let node = ctx.createOscillator();
      node.type = type;
      node.frequency.value = freq;
      node.start(now);
      nodes.push(node);
      return node;
    },
    loop = (rate, color) => {
      let node = engine.noiseLoop(rate, color, now);
      nodes.push(node);
      return node;
    },
    filter = (type, freq, q, from) => {
      let node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = freq;
      node.Q.value = q;
      from.connect(node);
      return node;
    };
  try {
    if (name === "hum") {
      engine._humSpeed = -1;
      parts.a = osc("sine", 76);
      parts.b = osc("sine", 152);
      setNaturalWave(ctx, parts.b, "bow");
      parts.lp = filter("lowpass", 270, 0.9, parts.a);
      const trim = ctx.createGain();
      trim.gain.value = 0.22;
      parts.b.connect(trim);
      trim.connect(gain);
      parts.lp.connect(gain);
    } else {
      const [center, q, pace, pitch, rate] = event.bed;
      const air = filter("bandpass", center, q, loop(rate, "pink"));
      const depth = ctx.createGain(),
        wet = ctx.createGain(),
        wire = ctx.createGain();
      depth.gain.value = center * 0.24;
      wet.gain.value = 0.72;
      wire.gain.value = 0.21;
      const sweep = osc("sine", pace);
      sweep.connect(depth);
      depth.connect(air.frequency);
      air.connect(wet);
      wet.connect(gain);
      osc("sine", pitch).connect(wire);
      osc("sine", pitch * 1.014).connect(wire);
      wire.connect(gain);
    }
  } catch (err) {
    engine.stopBed(name, 0, 0.02);
    engine.deadBeds[name] = now;
    engine.fail(err);
    return;
  }
  // Continuous ambient beds are tracked in this.beds (and cleaned up by stopBed) rather than
  // consuming the 24-slot transient combat SFX voice pool.
}

export function stopBed(engine, name, at = 0, rel) {
  let bed = engine.beds[name];
  if (!bed) return;
  let ctx = engine.ctx,
    now = ctx.currentTime + at,
    fade = rel ?? EVENT_AMBIENCE[name]?.release ?? 0.08,
    end = now + Math.max(0.4, fade * 3);
  try {
    holdParam(bed.gain.gain, now);
    bed.gain.gain.setTargetAtTime(0, now, fade);
    stopSources(bed.nodes, bed.gain, end, engine.offline);
  } catch {}
  if (end > engine.maxEnd) engine.maxEnd = end;
  delete engine.beds[name];
}

/* 3.2.0: the atmosphere of a music track: a loop that plays under the notes for as long as the track plays.
     It goes through the music chain (volume, fade, glue) and is not a voice of the budget. */
export function startMusicBed(engine, kind, biome, fadeIn = 1.5) {
  const ctx = engine.ctx;
  if (!ctx || engine.musVol <= 0 || (kind !== "fight" && kind !== "boss" && kind !== "menu")) return;
  if (engine.mbed) engine.stopMusicBed();
  const bedBiome = kind === "menu" ? "menu" : biome;
  let now = ctx.currentTime,
    out = ctx.createGain(),
    nodes = [],
    osc = (type, freq) => {
      let node = ctx.createOscillator();
      node.type = type;
      node.frequency.value = freq;
      node.start(now);
      nodes.push(node);
      return node;
    },
    loop = (rate, color) => {
      let node = engine.noiseLoop(rate, color, now);
      nodes.push(node);
      return node;
    },
    filt = (type, freq, q, from) => {
      let node = ctx.createBiquadFilter();
      node.type = type;
      node.frequency.value = freq;
      node.Q.value = q;
      from.connect(node);
      return node;
    },
    lfo = (freq, depth, param, type = "sine") => {
      let gain = ctx.createGain();
      gain.gain.value = depth;
      osc(type, freq).connect(gain);
      gain.connect(param);
    },
    level = (from, vol) => {
      let gain = ctx.createGain();
      gain.gain.value = vol;
      from.connect(gain);
      gain.connect(out);
      return gain;
    },
    root = scoreOrigin(bedBiome),
    barRate = musicTrack(kind, biome).bpm / 240;
  out.gain.setValueAtTime(1e-4, now);
  out.gain.linearRampToValueAtTime(kind === "boss" ? 0.29 : kind === "menu" ? 0.18 : 0.22, now + fadeIn);
  out.connect(kind === "boss" ? engine.atmosPump : engine.atmos);
  engine.mbed = { out, nodes };
  try {
    scoreBed({ osc, loop, filt, lfo, level, root, barRate, boss: kind === "boss" }, bedBiome);
  } catch (err) {
    engine.stopMusicBed(0.05);
    throw err;
  }
}

export function stopMusicBed(engine, fade = 0.8) {
  let bed = engine.mbed;
  if (!bed) return;
  engine.mbed = null;
  try {
    let now = engine.ctx.currentTime;
    holdParam(bed.out.gain, now);
    bed.out.gain.setTargetAtTime(0, now, fade / 4);
    stopSources(bed.nodes, bed.out, now + fade + 0.1, engine.offline);
  } catch {}
}

/* 3.43.0: the room tone - the quiet, steady bed of a biome. It sits on the ambience bus under the
     place and the music and takes no voice of the budget. */
export function startTone(engine, name) {
  let ctx = engine.ctx;
  if (!ctx || engine.toneBed) return;
  let dead = engine.deadTone[name];
  if (dead != null && ctx.currentTime - dead < 10) return;
  let now = ctx.currentTime,
    gain = ctx.createGain(),
    nodes = [],
    level = ROOM_TONE_LEVEL[name] || 0.028;
  engine.toneBed = { name, gain, nodes, boss: false };
  try {
    gain.gain.setValueAtTime(1e-4, now);
    gain.gain.setTargetAtTime(level, now, 1.2);
    gain.connect(engine.ambBus);
    let osc = (type, freq) => {
        let node = ctx.createOscillator();
        node.type = type;
        node.frequency.value = freq;
        node.start(now);
        nodes.push(node);
        return node;
      },
      loop = (rate, color) => {
        let node = engine.noiseLoop(rate, color, now);
        nodes.push(node);
        return node;
      },
      filter = (type, freq, q, from) => {
        let node = ctx.createBiquadFilter();
        node.type = type;
        node.frequency.value = freq;
        node.Q.value = q;
        from.connect(node);
        return node;
      },
      amp = (from, vol) => {
        let node = ctx.createGain();
        node.gain.value = vol;
        from.connect(node);
        node.connect(gain);
        return node;
      },
      drift = (param, freq, depth) => {
        let lfo = osc("sine", freq),
          depthGain = ctx.createGain();
        depthGain.gain.value = depth;
        lfo.connect(depthGain);
        depthGain.connect(param);
      };
    const [air, q, pace, low, high] = ROOM_TONE_RECIPES[name] || ROOM_TONE_RECIPES.lanternYard;
    const wash = filter("bandpass", air, q, loop(0.68, "pink"));
    drift(wash.frequency, pace, air * 0.34);
    const washGain = amp(wash, 0.43);
    drift(washGain.gain, pace * 0.81, 0.15);
    const ring = amp(osc("sine", low), 0.17);
    drift(ring.gain, pace * 1.67, 0.069);
    amp(filter("bandpass", high, 5, loop(0.79, "brown")), 0.06);
  } catch (err) {
    engine.stopTone(name, 0, 0.05);
    engine.deadTone[name] = ctx.currentTime;
    engine.fail(err);
    return;
  }
}

export function stopTone(engine, name, at = 0, fade = 1.2) {
  let tone = engine.toneBed;
  if (!tone || (name && tone.name !== name)) return;
  engine.toneBed = null;
  let now = engine.ctx.currentTime + at,
    end = now + Math.max(0.3, fade * 2.5);
  try {
    holdParam(tone.gain.gain, now);
    tone.gain.gain.setTargetAtTime(0, now, fade * 0.5);
    stopSources(tone.nodes, tone.gain, end, engine.offline);
  } catch {}
}

/* Runs with the scheduler: keeps the room tone of the current biome alive, crossfades it on a biome change
     and dips it a little while a boss carries the track. */
export function syncTone(engine) {
  let ctx = engine.ctx;
  if (!ctx) return;
  let want = engine.mode !== "off" && engine.ambVol > 0 ? engine.wantBiome() : null;
  if (engine.toneBed && (!want || engine.toneBed.name !== want)) engine.stopTone();
  if (want && !engine.toneBed) {
    let dead = engine.deadTone[want];
    if (dead == null || ctx.currentTime - dead >= 10) engine.startTone(want);
  }
  if (engine.toneBed) {
    let boss = engine.playKind === "boss";
    if (boss !== engine.toneBed.boss) {
      engine.toneBed.boss = boss;
      try {
        let now = ctx.currentTime,
          level = ROOM_TONE_LEVEL[engine.toneBed.name] || 0.028;
        engine.toneBed.gain.gain.setTargetAtTime(boss ? level * 0.55 : level, now, 0.9);
      } catch {}
    }
  }
}

/* Runs with the scheduler: starts and stops the beds by the state set with setState and plays the
     periodic accents of the biome events. */
export function syncAudio(engine) {
  let ctx = engine.ctx,
    now = ctx.currentTime,
    live = now - engine.liveT < 0.8 && (engine.mode === "fight" || engine.mode === "boss"),
    hum = live && engine.sfxVol > 0 && engine.speed != null,
    amb = live && engine.ambVol > 0 ? engine.amb : null;
  if (hum !== !!engine.beds.hum) {
    if (hum) engine.startBed("hum");
    else engine.stopBed("hum");
  }
  for (let name of Object.keys(engine.beds)) {
    if (name !== "hum" && name !== amb) engine.stopBed(name);
  }
  let dead = amb ? engine.deadBeds[amb] : null;
  if (amb && !engine.beds[amb] && (dead == null || now - dead >= 10)) engine.startBed(amb);
  if (amb && now >= engine.accentT) engine.accent(amb, now);
  if (engine.voices.length > 8) {
    for (let i = engine.voices.length - 1; i >= 0; i--)
      if (engine.voices[i].end < now) {
        if (!engine.voices[i].bed) engine._cleanupVoice(engine.voices[i]);
        engine.voices[i] = engine.voices[engine.voices.length - 1];
        engine.voices.pop();
      }
  }
}

export function accent(engine, name, now) {
  engine.curPri = 0.5;
  engine.curBus = engine.ambBus;
  try {
    engine.accentOf(name, now);
  } finally {
    engine.curPri = 1;
    engine.curBus = null;
  }
}

export function accentOf(engine, name, now) {
  engine.accentT = now + 4.3 + Math.random() * 5.1;
  const recipe = EVENT_AMBIENCE[name]?.accent;
  if (!recipe) return;
  const [start, end, dur, wave, vol] = recipe;
  const drift = 0.91 + Math.random() * 0.18;
  const pan = (Math.random() - 0.5) * 1.05;
  engine.tone(start * drift, dur, wave, vol, { to: end * drift, attack: dur * 0.19, pan, lp: 2200 });
  engine.noise(dur * 1.2, vol * 0.6, {
    f: start * 2.4,
    to: end * 2.4,
    type: "bandpass",
    color: "pink",
    attack: dur * 0.41,
    pan: -pan,
  });
}
