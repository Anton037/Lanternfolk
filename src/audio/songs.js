// The score: new pieces for the folded book, played live by the CC0 chamber instruments (instrument-bank.js).
// Each song is a key, a meter, a chord progression (one scale degree per bar), two melodies (A and B: per bar a
// list of [beat, degree, beats], degrees counting up the scale, 7 = an octave) and layers that enter bar by bar:
//   { kind: pad|arp|bass|lead|counter|strum|perc, inst, oct, gain, from: bar it enters, every: play every n passes }
// A boss song's phase2 layers join when the fight turns.
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];

export const SONGS = {
  // Title and the chapter book: "The Folded Lantern", a slow waltz.
  title: {
    bpm: 76,
    beats: 3,
    tonic: 55,
    scale: MAJOR,
    chords: [0, 3, 4, 0, 5, 3, 1, 4],
    melodyA: [
      [
        [0, 4, 2],
        [2, 5, 1],
      ],
      [
        [0, 7, 1.5],
        [1.5, 5, 0.5],
        [2, 3, 1],
      ],
      [
        [0, 4, 1],
        [1, 6, 1],
        [2, 8, 1],
      ],
      [[0, 7, 3]],
      [
        [0, 9, 2],
        [2, 7, 1],
      ],
      [
        [0, 10, 1],
        [1, 9, 1],
        [2, 7, 1],
      ],
      [
        [0, 5, 1.5],
        [1.5, 6, 0.5],
        [2, 8, 1],
      ],
      [
        [0, 6, 2],
        [2, 4, 1],
      ],
    ],
    melodyB: [
      [
        [0, 7, 1],
        [1, 9, 1],
        [2, 11, 1],
      ],
      [
        [0, 10, 2],
        [2, 8, 1],
      ],
      [
        [0, 7, 1.5],
        [1.5, 9, 0.5],
        [2, 11, 1],
      ],
      [[0, 11, 3]],
      [
        [0, 12, 1],
        [1, 11, 1],
        [2, 9, 1],
      ],
      [
        [0, 10, 2],
        [2, 8, 1],
      ],
      [
        [0, 8, 1],
        [1, 6, 1],
        [2, 5, 1],
      ],
      [[0, 4, 3]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.05 },
      { kind: "arp", inst: "harp", pattern: [0, 2, 3], step: 1, oct: -1, gain: 0.16 },
      { kind: "bass", inst: "pizz", pattern: [[0, 0]], oct: -2, gain: 0.16, from: 2 },
      { kind: "lead", inst: "flute", oct: 0, gain: 0.12, from: 4 },
      { kind: "counter", inst: "celesta", oct: 1, gain: 0.05, from: 12, every: 2 },
      { kind: "perc", drum: "triangle", steps: "x..", gain: 0.03, every: 4 },
    ],
  },

  // Lantern Pond pages: "Reed Path Run", bright and bouncing, marimba and flute over hand drums.
  pond: {
    bpm: 112,
    beats: 4,
    tonic: 53,
    scale: MAJOR,
    chords: [0, 4, 5, 3, 0, 4, 3, 4],
    melodyA: [
      [
        [0, 4, 0.5],
        [0.5, 5, 0.5],
        [1, 7, 1],
        [2, 4, 1],
        [3, 2, 1],
      ],
      [
        [0, 4, 1.5],
        [1.5, 6, 0.5],
        [2, 8, 1],
        [3, 6, 1],
      ],
      [
        [0, 7, 1],
        [1, 5, 0.5],
        [1.5, 4, 0.5],
        [2, 5, 1],
        [3, 9, 1],
      ],
      [
        [0, 8, 2],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [
        [0, 4, 0.5],
        [0.5, 5, 0.5],
        [1, 7, 1],
        [2, 9, 1],
        [3, 7, 1],
      ],
      [
        [0, 8, 1],
        [1, 6, 1],
        [2, 4, 1],
        [3, 6, 1],
      ],
      [
        [0, 5, 1],
        [1, 7, 1],
        [2, 8, 0.5],
        [2.5, 7, 0.5],
        [3, 5, 1],
      ],
      [[0, 4, 3]],
    ],
    melodyB: [
      [
        [0, 9, 1.5],
        [1.5, 7, 0.5],
        [2, 9, 1],
        [3, 11, 1],
      ],
      [
        [0, 11, 1.5],
        [1.5, 10, 0.5],
        [2, 8, 2],
      ],
      [
        [0, 9, 1],
        [1, 7, 1],
        [2, 5, 0.5],
        [2.5, 7, 0.5],
        [3, 9, 1],
      ],
      [
        [0, 8, 3],
        [3, 7, 1],
      ],
      [
        [0, 7, 0.5],
        [0.5, 9, 0.5],
        [1, 11, 1],
        [2, 14, 2],
      ],
      [
        [0, 13, 1],
        [1, 11, 1],
        [2, 10, 1],
        [3, 8, 1],
      ],
      [
        [0, 10, 1],
        [1, 8, 1],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [
        [0, 6, 2],
        [2, 4, 2],
      ],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.04 },
      { kind: "arp", inst: "marimba", pattern: [0, 2, 1, 2, 3, 2, 1, 2], step: 0.5, oct: 0, gain: 0.11 },
      {
        kind: "bass",
        inst: "pizz",
        pattern: [
          [0, 0],
          [1.5, 0],
          [2, 2],
          [3, 1],
        ],
        oct: -2,
        gain: 0.2,
      },
      { kind: "perc", drum: "conga", steps: "x..x..x.x.x..x..", gain: 0.13 },
      { kind: "perc", drum: "shaker", steps: ".x.x.x.x.x.x.x.x", gain: 0.05 },
      { kind: "perc", drum: "claves", steps: "....x.......x...", gain: 0.05, from: 4 },
      { kind: "lead", inst: "flute", oct: 0, gain: 0.12, from: 4 },
      { kind: "counter", inst: "kalimba", oct: 1, gain: 0.06, from: 12, every: 2 },
    ],
  },

  // The Ink Heron: "Ink on the Water", D dorian, taiko and a bowed ostinato under low brass.
  boss_heron: {
    bpm: 132,
    beats: 4,
    tonic: 50,
    scale: DORIAN,
    chords: [0, 0, 6, 6, 3, 3, 4, 4],
    melodyA: [
      [
        [0, 0, 1],
        [1, 2, 0.5],
        [1.5, 3, 0.5],
        [2, 4, 1.5],
        [3.5, 3, 0.5],
      ],
      [
        [0, 2, 1],
        [1, 0, 1],
        [2, -1, 1],
        [3, 0, 1],
      ],
      [
        [0, 6, 1.5],
        [1.5, 5, 0.5],
        [2, 4, 1],
        [3, 6, 1],
      ],
      [
        [0, 8, 2],
        [2, 6, 1],
        [3, 5, 1],
      ],
      [
        [0, 3, 1],
        [1, 5, 1],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [
        [0, 9, 1.5],
        [1.5, 7, 0.5],
        [2, 5, 2],
      ],
      [
        [0, 4, 1],
        [1, 6, 1],
        [2, 8, 1],
        [3, 6, 0.5],
        [3.5, 5, 0.5],
      ],
      [[0, 4, 4]],
    ],
    melodyB: [
      [
        [0, 7, 2],
        [2, 9, 1],
        [3, 7, 1],
      ],
      [
        [0, 6, 1],
        [1, 4, 1],
        [2, 2, 2],
      ],
      [
        [0, 6, 1],
        [1, 8, 1],
        [2, 10, 1.5],
        [3.5, 9, 0.5],
      ],
      [[0, 8, 4]],
      [
        [0, 10, 1],
        [1, 9, 1],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [
        [0, 7, 3],
        [3, 5, 1],
      ],
      [
        [0, 4, 0.5],
        [0.5, 5, 0.5],
        [1, 6, 1],
        [2, 8, 1],
        [3, 11, 1],
      ],
      [
        [0, 11, 2],
        [2, 7, 2],
      ],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.07 },
      { kind: "arp", inst: "bow", pattern: [0, 0, 2, 0, 0, 0, 2, 1], step: 0.5, oct: -1, gain: 0.08, short: 0.25 },
      {
        kind: "bass",
        inst: "tuba",
        pattern: [
          [0, 0],
          [1.5, 0],
          [3, 2],
        ],
        oct: -2,
        gain: 0.14,
      },
      { kind: "perc", drum: "taiko", steps: "x.....x...x.....", gain: 0.26 },
      { kind: "perc", drum: "snare", steps: "....x.......x..x", gain: 0.1 },
      { kind: "perc", drum: "gong", steps: "x...............", gain: 0.15, every: 8 },
      { kind: "lead", inst: "brass", oct: 0, gain: 0.15, from: 4 },
      { kind: "counter", inst: "violin", oct: 1, gain: 0.06, from: 12, every: 2 },
    ],
    phase2: [
      { kind: "arp", inst: "violin", pattern: [0, 1, 2, 3, 2, 1, 2, 3], step: 0.5, oct: 0, gain: 0.06, short: 0.3 },
      { kind: "perc", drum: "taikoHand", steps: "..x...x...x.x.x.", gain: 0.13 },
      { kind: "counter", inst: "trumpet", oct: 0, gain: 0.06 },
    ],
  },

  // Snow Ridge pages: "Windy Steps", E minor, celesta and kalimba glittering over a cold pulse.
  snow: {
    bpm: 100,
    beats: 4,
    tonic: 52,
    scale: MINOR,
    chords: [0, 5, 2, 6, 0, 5, 3, 4],
    melodyA: [
      [
        [0, 4, 1],
        [1, 7, 1],
        [2, 9, 1],
        [3, 7, 1],
      ],
      [
        [0, 5, 2],
        [2, 4, 1],
        [3, 2, 1],
      ],
      [
        [0, 2, 1],
        [1, 4, 1],
        [2, 6, 1.5],
        [3.5, 4, 0.5],
      ],
      [
        [0, 6, 3],
        [3, 8, 1],
      ],
      [
        [0, 7, 1],
        [1, 9, 1],
        [2, 11, 1],
        [3, 9, 1],
      ],
      [
        [0, 10, 1.5],
        [1.5, 9, 0.5],
        [2, 7, 2],
      ],
      [
        [0, 5, 1],
        [1, 7, 1],
        [2, 8, 1],
        [3, 7, 1],
      ],
      [
        [0, 6, 2],
        [2, 4, 2],
      ],
    ],
    melodyB: [
      [
        [0, 11, 2],
        [2, 9, 1],
        [3, 7, 1],
      ],
      [
        [0, 9, 1],
        [1, 7, 1],
        [2, 5, 2],
      ],
      [
        [0, 9, 0.5],
        [0.5, 11, 0.5],
        [1, 13, 2],
        [3, 11, 1],
      ],
      [[0, 10, 4]],
      [
        [0, 7, 1],
        [1, 4, 1],
        [2, 7, 1],
        [3, 11, 1],
      ],
      [
        [0, 12, 2],
        [2, 10, 1],
        [3, 9, 1],
      ],
      [
        [0, 8, 1],
        [1, 10, 1],
        [2, 12, 1],
        [3, 10, 1],
      ],
      [[0, 11, 4]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.05 },
      { kind: "arp", inst: "celesta", pattern: [0, 2, 3, 2, 1, 2, 3, 2], step: 0.5, oct: 0, gain: 0.07 },
      {
        kind: "bass",
        inst: "bass",
        pattern: [
          [0, 0],
          [2.5, 2],
        ],
        oct: -1,
        gain: 0.18,
      },
      { kind: "perc", drum: "tumba", steps: "x.......x.x.....", gain: 0.12 },
      { kind: "perc", drum: "tamb", steps: "..x...x...x...x.", gain: 0.04, from: 4 },
      { kind: "lead", inst: "oboe", oct: 0, gain: 0.11, from: 4 },
      { kind: "counter", inst: "kalimba", oct: 1, gain: 0.07, from: 12, every: 2 },
    ],
  },

  // The Frost Owl: "Feathers of Frost", B harmonic minor, anvil and taiko under trumpet and bells.
  boss_owl: {
    bpm: 138,
    beats: 4,
    tonic: 47,
    scale: HARMONIC,
    chords: [0, 0, 5, 5, 3, 3, 4, 4],
    melodyA: [
      [
        [0, 0, 0.5],
        [0.5, 2, 0.5],
        [1, 4, 1],
        [2, 7, 1],
        [3, 4, 1],
      ],
      [
        [0, 5, 1.5],
        [1.5, 4, 0.5],
        [2, 2, 1],
        [3, 4, 1],
      ],
      [
        [0, 5, 1],
        [1, 7, 1],
        [2, 9, 1],
        [3, 7, 1],
      ],
      [
        [0, 8, 2],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [
        [0, 3, 1],
        [1, 5, 1],
        [2, 7, 0.5],
        [2.5, 8, 0.5],
        [3, 10, 1],
      ],
      [
        [0, 9, 2],
        [2, 7, 2],
      ],
      [
        [0, 6, 1],
        [1, 8, 1],
        [2, 11, 1],
        [3, 8, 1],
      ],
      [
        [0, 6, 1],
        [1, 4, 1],
        [2, 6, 2],
      ],
    ],
    melodyB: [
      [
        [0, 7, 1],
        [1, 11, 1],
        [2, 9, 1.5],
        [3.5, 7, 0.5],
      ],
      [[0, 8, 4]],
      [
        [0, 5, 0.5],
        [0.5, 7, 0.5],
        [1, 9, 1],
        [2, 12, 2],
      ],
      [
        [0, 11, 2],
        [2, 9, 2],
      ],
      [
        [0, 10, 1],
        [1, 8, 1],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [
        [0, 7, 1.5],
        [1.5, 8, 0.5],
        [2, 10, 2],
      ],
      [
        [0, 11, 1],
        [1, 9, 1],
        [2, 8, 1],
        [3, 6, 1],
      ],
      [[0, 4, 4]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: 0, gain: 0.05 },
      { kind: "arp", inst: "celesta", pattern: [0, 2, 3, 2, 0, 2, 3, 1], step: 0.5, oct: 1, gain: 0.05, short: 0.25 },
      {
        kind: "bass",
        inst: "bassoon",
        pattern: [
          [0, 0],
          [0.75, 0],
          [1.5, 0],
          [3, 2],
        ],
        oct: -1,
        gain: 0.13,
      },
      { kind: "perc", drum: "taiko", steps: "x.....x.x.......", gain: 0.24 },
      { kind: "perc", drum: "anvil", steps: "....x.......x...", gain: 0.06 },
      { kind: "perc", drum: "shaker", steps: "xxxxxxxxxxxxxxxx", gain: 0.03, from: 4 },
      { kind: "lead", inst: "trumpet", oct: 1, gain: 0.12, from: 4 },
      { kind: "counter", inst: "violin", oct: 1, gain: 0.05, from: 12, every: 2 },
    ],
    phase2: [
      { kind: "arp", inst: "violin", pattern: [0, 1, 2, 3, 2, 1, 2, 3], step: 0.25, oct: 1, gain: 0.045, short: 0.18 },
      { kind: "perc", drum: "snare", steps: "..x...x...x.x.xx", gain: 0.09 },
      { kind: "perc", drum: "gong", steps: "x...............", gain: 0.14, every: 4 },
    ],
  },
};
