// Plays the songs of src/content/music.js live: a look-ahead scheduler that writes notes a fraction of a
// second ahead, layers that enter bar by bar, melody A then B, a softer night arrangement, and
// crossfades between songs (each song has its own gain node).
import { SONGS } from "../content/music.js";

const LOOKAHEAD = 0.25;

function degMidi(song, deg) {
  const n = song.scale.length;
  const oct = Math.floor(deg / n);
  const i = ((deg % n) + n) % n;
  return song.tonic + oct * 12 + song.scale[i];
}

export class Music {
  constructor(audio) {
    this.audio = audio;
    this.current = null;
    this.night = false;
    this.timer = null;
  }

  play(id) {
    if (!this.audio.ctx) {
      this.pending = id;
      return;
    }
    if (this.current?.id === id) return;
    const song = SONGS[id];
    const a = this.audio;
    const c = a.ctx;
    if (this.current) {
      const old = this.current;
      old.out.gain.setTargetAtTime(0, c.currentTime, 0.6);
      setTimeout(() => old.out.disconnect(), 4000);
    }
    this.current = null;
    if (!song) return;
    const out = c.createGain();
    out.gain.value = 0;
    out.gain.setTargetAtTime(1, c.currentTime, 0.8);
    out.connect(a.musicIn);
    this.current = { id, song, out, bar: 0, next: c.currentTime + 0.15 };
    if (!this.timer) this.timer = setInterval(() => this.tick(), 60);
    this.tick();
  }
  stop() {
    this.play(null);
  }
  setNight(n) {
    this.night = !!n;
    this.audio.setNight(this.night);
  }

  tick() {
    const cur = this.current;
    const a = this.audio;
    if (!cur || !a.ctx || !a.buffers.inst) return;
    const c = a.ctx;
    if (cur.next < c.currentTime - 0.5) cur.next = c.currentTime + 0.05; // tab was asleep
    while (cur.next < c.currentTime + LOOKAHEAD) {
      this.scheduleBar(cur, cur.next);
      cur.next += (cur.song.beats * 60) / cur.song.bpm;
      cur.bar++;
    }
  }

  scheduleBar(cur, t0) {
    const { song, out, bar } = cur;
    const a = this.audio;
    const beat = 60 / song.bpm;
    const prog = song.chords;
    const chordDef = prog[bar % prog.length];
    const root = Array.isArray(chordDef) ? chordDef[0] : chordDef;
    const sus = Array.isArray(chordDef) && chordDef[1] === "sus";
    const chord = [root, root + (sus ? 3 : 2), root + 4, root + 7];
    // melody A for the first pass, then B, alternating every progression
    const pass = Math.floor(bar / prog.length);
    const melody = (pass % 2 ? song.melodyB : song.melodyA) || song.melodyA;
    const mbar = melody[bar % melody.length] || [];
    const night = this.night;
    const human = () => (Math.random() - 0.5) * 0.012;
    for (const L of song.layers) {
      if ((L.from || 0) > bar) continue;
      if (L.every && Math.floor(bar / prog.length) % L.every === 0 && L.kind === "counter") continue;
      const g = L.gain * (night ? (L.night ?? 0.75) : 1);
      if (g <= 0.001) continue;
      const oct = (L.oct || 0) * 12;
      switch (L.kind) {
        case "pad":
          for (const d of chord.slice(0, 3))
            a.pad(degMidi(song, d) + oct, { when: t0, dur: song.beats * beat, gain: g * 1.6, dest: out });
          break;
        case "arp": {
          const step = L.step * beat;
          const n = Math.round(song.beats / L.step);
          for (let i = 0; i < n; i++) {
            const d = chord[L.pattern[i % L.pattern.length]];
            a.note(L.inst, degMidi(song, d) + oct, {
              when: t0 + i * step + human(),
              dur: L.short ?? step * 1.6,
              gain: g * (i % 2 ? 0.75 : 1),
              pan: Math.sin(i) * 0.3,
              dest: out,
            });
          }
          break;
        }
        case "strum":
          for (const at of L.at)
            chord.forEach((d, i) =>
              a.note(L.inst, degMidi(song, d) + oct, {
                when: t0 + at * beat + i * 0.035,
                dur: beat * 2.5,
                gain: g * (1 - i * 0.12),
                pan: -0.2 + i * 0.13,
                dest: out,
              }),
            );
          break;
        case "bass":
          for (const [at, tone] of L.pattern)
            a.note(L.inst, degMidi(song, chord[tone]) + oct, {
              when: t0 + at * beat + human(),
              dur: beat * 0.9,
              gain: g,
              dest: out,
            });
          break;
        case "lead":
          for (const [at, d, len] of mbar)
            a.note(L.inst, degMidi(song, d) + oct, {
              when: t0 + at * beat + human(),
              dur: len * beat,
              gain: g,
              pan: 0.1,
              dest: out,
            });
          break;
        case "counter":
          // a gentle answer: the melody's notes a third below, a beat late
          for (const [at, d, len] of mbar)
            if (at + 1 < song.beats)
              a.note(L.inst, degMidi(song, d - 2) + oct, {
                when: t0 + (at + 1) * beat,
                dur: len * beat,
                gain: g,
                pan: -0.25,
                dest: out,
              });
          break;
        case "perc": {
          if (L.every && bar % L.every !== 0) break;
          const stepBeats = L.stepBeats || song.beats / L.steps.length;
          for (let i = 0; i < L.steps.length; i++)
            if (L.steps[i] === "x")
              a.drum(L.drum, {
                when: t0 + i * stepBeats * beat + human(),
                gain: g * (i === 0 ? 1.1 : 0.9 + Math.random() * 0.15),
                dest: out,
              });
          break;
        }
      }
    }
  }
}
