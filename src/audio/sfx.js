// Every sound the game makes, as small recipes. Paper is mostly shaped noise (folds, slides, tears, flutters);
// ink is low plops and splotches; the rewarding moments (parries, glimmers, creases, a freed boss) ring with tuned
// bells and harps from the instrument bank, climbing a pentatonic scale as a chain grows.
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
const FORM_NOTE = { fox: 72, crane: 76, hare: 79 };

export function createSfx(A) {
  const r = (a = 0.94, b = 0.12) => a + Math.random() * b;
  let lastStep = 0;
  const S = {
    step(kind) {
      const t = A.now;
      if (t - lastStep < 0.08) return;
      lastStep = t;
      if (kind === "I" || kind === "snow") A.foley("frost_step", { gain: 0.12, rate: r(1.1, 0.3) });
      else if (kind === "water") {
        // a soft splash in the shallows: a wet low swish and a tiny bright droplet
        A.noise({ dur: 0.12, freq: 900 * r(), sweep: 0.5, q: 0.9, gain: 0.07, type: "bandpass" });
        A.tone({ freq: 1400 * r(), glide: 1.6, dur: 0.05, gain: 0.02, type: "sine" });
      } else A.noise({ dur: 0.05, freq: 2400 * r(), q: 1.2, gain: 0.05, type: "bandpass" });
    },
    jump: () => A.noise({ dur: 0.14, freq: 900 * r(), sweep: 2.6, q: 1.5, gain: 0.09 }),
    bigJump: ({ k = 1 }) => {
      A.noise({ dur: 0.25, freq: 600, sweep: 4, q: 2, gain: 0.12 });
      A.note("reed", 67 + Math.round(k * 7), { dur: 0.3, gain: 0.12 });
      A.tone({ freq: 220, glide: 2.6, dur: 0.22, gain: 0.05, type: "triangle" });
    },
    land: ({ v = 10, kind }) => {
      const g = Math.min(1, v / 25);
      A.foley(kind === "I" ? "frost_step" : "felt_tap", { gain: 0.12 + g * 0.25, rate: r(0.85, 0.2) });
      if (v > 18) A.noise({ dur: 0.18, freq: 300, q: 0.7, gain: 0.1 * g, type: "lowpass" });
    },
    refold: ({ form }) => {
      A.noise({ dur: 0.05, freq: 4200, q: 2, gain: 0.08 });
      A.noise({ when: A.now + 0.05, dur: 0.07, freq: 3000, q: 2, gain: 0.09 });
      A.note("kalimba", FORM_NOTE[form] || 72, { dur: 0.35, gain: 0.16 });
    },
    // no room to refold here: a dull, cramped crinkle
    refoldBlocked: () => {
      A.noise({ dur: 0.08, freq: 900, q: 1.2, gain: 0.08, type: "bandpass" });
      A.foley("felt_tap", { gain: 0.12, rate: 0.7 });
    },
    slash: ({ n = 1 }) => {
      A.noise({ dur: 0.12 + n * 0.02, freq: 5200 + n * 600, sweep: 0.3, q: 1.4, gain: 0.11 + n * 0.02 });
      if (n === 3) A.note("celesta", 88, { dur: 0.3, gain: 0.08 });
    },
    dash: () => {
      A.noise({ dur: 0.2, freq: 6000, sweep: 0.2, q: 1, gain: 0.15 });
      A.note("harp", 79, { dur: 0.25, gain: 0.1 });
    },
    dive: () => {
      A.tone({ freq: 1400, glide: 0.35, dur: 0.3, gain: 0.05, type: "sine" });
      A.noise({ dur: 0.3, freq: 3000, sweep: 0.3, q: 1, gain: 0.1 });
    },
    pogo: () => {
      A.note("reed", 79, { dur: 0.2, gain: 0.12 });
      A.foley("felt_tap", { gain: 0.3, rate: 1.2 });
    },
    flap: () => {
      A.noise({ dur: 0.09, freq: 700, q: 0.9, gain: 0.14, type: "lowpass" });
      A.noise({ when: A.now + 0.11, dur: 0.08, freq: 650, q: 0.9, gain: 0.1, type: "lowpass" });
    },
    kick: () => {
      A.noise({ dur: 0.1, freq: 2600, sweep: 0.4, q: 1, gain: 0.1 });
      A.foley("clay_thump", { gain: 0.25, rate: 1.3 });
    },
    stompStart: () => A.tone({ freq: 500, glide: 2.2, dur: 0.18, gain: 0.05, type: "triangle" }),
    stomp: () => {
      A.drum("taiko", { gain: 0.5 });
      A.foley("foley_heavy", { gain: 0.4, rate: r(0.85, 0.1) });
      A.noise({ dur: 0.35, freq: 220, q: 0.7, gain: 0.18, type: "lowpass" });
      A.duck(3, 0.5);
    },
    crack: () => {
      // a long paper tear: a ragged run of little rips
      for (let i = 0; i < 9; i++)
        A.noise({
          when: A.now + i * 0.025 + Math.random() * 0.01,
          dur: 0.05,
          freq: 1400 + Math.random() * 2400,
          q: 2.5,
          gain: 0.12,
        });
      A.foley("spindle_strike", { gain: 0.15, rate: 0.7 });
    },
    fan: () => {
      for (let i = 0; i < 4; i++)
        A.noise({ when: A.now + i * 0.012, dur: 0.025, freq: 3600 + i * 500, q: 3, gain: 0.06 });
    },
    parry: ({ chain = 1 }) => {
      const k = Math.min(PENTA.length - 1, chain - 1);
      A.note("celesta", 84 + PENTA[k], { dur: 0.8, gain: 0.22 });
      A.note("harp", 72 + PENTA[k], { dur: 0.6, gain: 0.14 });
      A.foley("brass_plate", { gain: 0.32, rate: r(1.1, 0.1) });
      A.drum("triangle", { gain: 0.14 });
      A.duck(3, 0.6);
    },
    // the fan charges: a rising shimmer over a paper rustle
    counterReady: () => {
      [79, 84, 88, 91].forEach((m, i) => A.note("celesta", m, { when: A.now + 0.12 + i * 0.05, dur: 0.7, gain: 0.1 }));
      for (let i = 0; i < 5; i++)
        A.noise({ when: A.now + 0.1 + i * 0.02, dur: 0.03, freq: 4200 + i * 400, q: 3, gain: 0.05 });
    },
    // the fan snaps shut and the dart flies: a crisp fold, a whoosh, a bright bell
    counter: () => {
      A.noise({ dur: 0.04, freq: 5200, q: 2.5, gain: 0.16 });
      A.noise({ when: A.now + 0.03, dur: 0.3, freq: 3600, sweep: 0.35, q: 1.1, gain: 0.13 });
      A.note("celesta", 91, { dur: 0.6, gain: 0.16 });
      A.note("harp", 79, { dur: 0.5, gain: 0.12 });
    },
    // the charge runs out (or a hit shakes it loose): two soft falling notes
    counterLost: () => {
      A.note("harp", 76, { dur: 0.3, gain: 0.06 });
      A.note("harp", 71, { when: A.now + 0.09, dur: 0.4, gain: 0.05 });
    },
    // the hero settles down to rest: a soft paper rustle and a felt tap
    settle: () => {
      A.noise({ dur: 0.22, freq: 1800, sweep: 0.6, q: 0.8, gain: 0.035, type: "bandpass" });
      A.foley("felt_tap", { gain: 0.1, rate: 0.8 });
    },
    slip: () => {
      A.noise({ dur: 0.26, freq: 1400, sweep: 0.35, q: 0.8, gain: 0.12, type: "bandpass" });
      A.noise({ dur: 0.18, freq: 5000, sweep: 0.5, q: 1, gain: 0.04 });
    },
    hurt: () => {
      for (let i = 0; i < 6; i++)
        A.noise({ when: A.now + i * 0.018, dur: 0.05, freq: 900 + Math.random() * 2200, q: 1.8, gain: 0.12 });
      A.note("bassoon", 50, { dur: 0.35, gain: 0.14 });
      A.duck(4, 0.7);
    },
    die: () => {
      for (let i = 0; i < 12; i++)
        A.noise({
          when: A.now + i * 0.03,
          dur: 0.06,
          freq: 700 + Math.random() * 1800,
          q: 1.6,
          gain: 0.12 * (1 - i / 14),
        });
      [67, 64, 60, 55].forEach((m, i) => A.note("harp", m, { when: A.now + 0.1 + i * 0.08, dur: 0.5, gain: 0.12 }));
      A.duck(8, 1.5);
    },
    respawn: () => {
      [60, 64, 67, 72].forEach((m, i) => A.note("harp", m, { when: A.now + i * 0.05, dur: 0.5, gain: 0.1 }));
      A.noise({ dur: 0.2, freq: 2400, sweep: 1.8, q: 1.2, gain: 0.06 });
    },
    pit: () => {
      A.tone({ freq: 320, glide: 0.35, dur: 0.3, gain: 0.12, type: "sine" });
      A.noise({ dur: 0.4, freq: 500, q: 0.8, gain: 0.15, type: "lowpass" });
    },
    glimmer: ({ n = 1 }) => A.note("celesta", 84 + PENTA[(n - 1) % 8], { dur: 0.5, gain: 0.14 }),
    // the last glimmer on the page: a bright little run up the scale
    allGlimmers: () => {
      [84, 86, 88, 91, 93, 96].forEach((m, i) =>
        A.note(i % 2 ? "harp" : "celesta", m, { when: A.now + 0.12 + i * 0.05, dur: 0.7, gain: 0.1 }),
      );
    },
    lostPage: () => {
      [72, 76, 79, 84, 88].forEach((m, i) => A.note("harp", m, { when: A.now + i * 0.06, dur: 0.8, gain: 0.13 }));
      A.note("celesta", 96, { when: A.now + 0.32, dur: 1, gain: 0.1 });
      A.duck(5, 1.5);
    },
    mark: () => {
      A.foley("wooden_resonator", { gain: 0.2, rate: r(1.1, 0.1) });
      [64, 67, 72].forEach((m) => A.note("kalimba", m, { dur: 0.7, gain: 0.12 }));
      A.drum("triangle", { gain: 0.12 });
    },
    finish: () => {
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) =>
        A.note(i < 4 ? "harp" : "flute", m, { when: A.now + i * 0.07, dur: 0.6, gain: 0.14 }),
      );
      A.drum("swell", { gain: 0.15 });
      A.duck(8, 2.5);
    },
    windup: ({ kind }) => {
      if (kind === "gold") A.tone({ freq: 700, glide: 1.9, dur: 0.5, gain: 0.035, type: "triangle" });
      else A.tone({ freq: 140, glide: 1.6, dur: 0.5, gain: 0.06, type: "sawtooth" });
    },
    spit: ({ kind, big, shard }) => {
      if (shard) A.noise({ dur: 0.12, freq: 7000, sweep: 0.5, q: 2, gain: 0.1 });
      A.tone({ freq: big ? 300 : 420, glide: 0.45, dur: 0.14, gain: 0.1, type: "sine" });
      A.noise({ dur: 0.08, freq: kind === "gold" ? 2500 : 900, q: 1, gain: 0.08 });
      if (kind === "gold") A.note("celesta", 91, { dur: 0.2, gain: 0.05 });
    },
    crowCaw: () =>
      A.chirp({
        steps: [
          [0, 620],
          [0.12, 420],
          [0.22, 380],
        ],
        dur: 0.26,
        gain: 0.07,
        type: "sawtooth",
        filter: 1800,
        wobble: 0.04,
        wobbleHz: 40,
      }),
    swoop: () => {
      A.noise({ dur: 0.35, freq: 2000, sweep: 0.5, q: 1, gain: 0.1 });
      A.note("celesta", 93, { dur: 0.2, gain: 0.05 });
    },
    icicleShake: () => {
      for (let i = 0; i < 5; i++) A.noise({ when: A.now + i * 0.06, dur: 0.04, freq: 6500, q: 4, gain: 0.05 });
    },
    shatter: () => {
      A.foley("ceramic_knock_000", { gain: 0.3, rate: 1.4 });
      [96, 100, 103].forEach((m, i) => A.note("celesta", m, { when: A.now + i * 0.03, dur: 0.3, gain: 0.07 }));
      A.noise({ dur: 0.3, freq: 7000, q: 0.8, gain: 0.08, type: "highpass" });
    },
    icicleGrow: () => A.tone({ freq: 1800, glide: 1.4, dur: 0.3, gain: 0.02 }),
    puffThrow: () => A.noise({ dur: 0.2, freq: 900, q: 0.6, gain: 0.1, type: "lowpass" }),
    splat: () => A.noise({ dur: 0.1, freq: 600, q: 1, gain: 0.06, type: "lowpass" }),
    hitFoe: ({ chain = 0 }) => {
      A.foley("clay_thump", { gain: 0.3, rate: r(0.9, 0.2) });
      A.noise({ dur: 0.12, freq: 800, q: 0.8, gain: 0.12, type: "lowpass" });
      A.note("marimba", 67 + PENTA[Math.min(6, chain)], { dur: 0.25, gain: 0.1 });
    },
    foeDown: () => {
      A.noise({ dur: 0.35, freq: 400, q: 0.6, gain: 0.16, type: "lowpass" });
      [72, 76, 79].forEach((m, i) => A.note("kalimba", m, { when: A.now + 0.04 + i * 0.05, dur: 0.4, gain: 0.1 }));
    },
    hitBoss: ({ how, folded, glance }) => {
      if (glance) {
        // a blade skating off frozen feathers: thin and bright, no weight behind it
        A.foley("frost_step", { gain: 0.3, rate: r(1.4, 0.2) });
        A.note("celesta", 91, { dur: 0.2, gain: 0.06 });
        return;
      }
      A.drum(folded ? "anvil" : "taikoHand", { gain: folded ? 0.2 : 0.35 });
      A.foley("clay_thump", { gain: 0.35, rate: r(0.75, 0.15) });
      if (how === "reflect") A.note("brass", 62, { dur: 0.4, gain: 0.12 });
    },
    crease: ({ n = 1 }) => {
      A.note("brass", 55 + PENTA[n], { dur: 0.6, gain: 0.14 });
      A.drum("anvil", { gain: 0.12 });
      A.noise({ dur: 0.1, freq: 3200, q: 2, gain: 0.1 });
    },
    foldOver: () => {
      A.drum("gong", { gain: 0.3 });
      [55, 59, 62, 67].forEach((m) => A.note("brass", m, { dur: 1.2, gain: 0.1 }));
      for (let i = 0; i < 3; i++)
        A.noise({ when: A.now + i * 0.06, dur: 0.1, freq: 2600 - i * 500, q: 1.5, gain: 0.14 });
      A.duck(6, 1.4);
    },
    bossStart: () => {
      // the arena's gate of reeds (or ice) springs shut behind you
      A.foley("reed_release", { gain: 0.35, rate: r(0.9, 0.1) });
      A.drum("swell", { gain: 0.25 });
      A.drum("taiko", { when: A.now + 1.2, gain: 0.5 });
    },
    bossFight: () => A.drum("taiko", { gain: 0.45 }),
    bossPhase: () => {
      A.drum("gong", { gain: 0.35 });
      A.drum("swell", { gain: 0.25 });
      A.duck(8, 2);
    },
    bossDown: () => {
      A.drum("gong", { gain: 0.4 });
      A.drum("swell", { gain: 0.3 });
      [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) =>
        A.note(i % 2 ? "harp" : "celesta", m, { when: A.now + 0.4 + i * 0.09, dur: 1.2, gain: 0.13 }),
      );
    },
    rain: () => A.noise({ dur: 1.2, freq: 3000, q: 0.5, gain: 0.12, type: "highpass", attack: 0.6 }),
    bossLand: ({ snow }) => {
      A.drum("taiko", { gain: 0.45 });
      A.noise({ dur: 0.5, freq: snow ? 1200 : 250, q: 0.6, gain: 0.18, type: "lowpass" });
    },
    feathers: () => {
      for (let i = 0; i < 6; i++)
        A.noise({ when: A.now + i * 0.03, dur: 0.06, freq: 2000 + Math.random() * 1500, q: 1.2, gain: 0.05 });
    },
    gustSlow: () => A.noise({ dur: 0.6, freq: 900, sweep: 0.4, q: 0.6, gain: 0.12, type: "lowpass" }),
    gustFast: () => A.noise({ dur: 0.9, freq: 500, sweep: 4, q: 0.7, gain: 0.2, type: "bandpass", attack: 0.1 }),
    owlScreech: () =>
      A.chirp({
        steps: [
          [0, 1500],
          [0.15, 1100],
          [0.4, 800],
        ],
        dur: 0.45,
        gain: 0.07,
        type: "sawtooth",
        filter: 3200,
        wobble: 0.05,
        wobbleHz: 30,
      }),
    // a menu button: a light pencil-on-paper tap, alternating between two takes so repeats don't sound stamped
    ui: () => A.foley(Math.random() < 0.5 ? "stylus_tap_000" : "stylus_tap_001", { gain: 0.22, rate: r(1, 0.15) }),
    page: () => {
      A.noise({ dur: 0.5, freq: 1200, sweep: 2.5, q: 0.7, gain: 0.12 });
      A.noise({ when: A.now + 0.25, dur: 0.15, freq: 600, q: 0.7, gain: 0.08, type: "lowpass" });
    },
    restore: () => {
      [60, 67, 72, 76, 79, 84, 88, 91].forEach((m, i) =>
        A.note(i % 2 ? "celesta" : "harp", m, { when: A.now + i * 0.14, dur: 1.5, gain: 0.12 }),
      );
      A.drum("swell", { gain: 0.2 });
    },
  };
  return {
    play(name, data = {}) {
      if (!A.ctx || A.ctx.state !== "running") return;
      const f = S[name];
      if (f) f(data);
    },
    step: (kind) => A.ctx && S.step(kind),
  };
}
