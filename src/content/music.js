// Lanternfolk's score: brand-new pieces written for the table, played live by the CC0 multi-sampled
// chamber instruments (src/sound/instrument-bank.js). Each song is a key, a meter, a chord progression,
// two melodies (A and B) and a set of layers that enter one after another.
//   chords: one scale degree per bar (triad built on it); a bar may carry [deg, "sus"] for a suspended chord
//   melody: per bar a list of [beat, degree, beats]; degrees count up the song's scale (7 = an octave up)
//   layers: { kind: pad|arp|bass|lead|counter|perc, inst, ... , from: bar it enters, night: gain at night }
//   phase2: extra layers a Guardian's song gains once the duel reaches its second phase
// The player runs each song as A, B, A (with a run into the turnaround), then C: melody B and the chords moved
// down a third (into the relative key), a quieter breakdown before the song comes round again.
// The road and the campfire tunes are played in each land's own arrangement (map_<land>, camp_<land>).
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];

export const SONGS = {
  // Title: "Lanternlight", a slow waltz by the fire before the journey.
  title: {
    bpm: 80,
    beats: 3,
    tonic: 55,
    scale: MAJOR,
    chords: [0, 5, 3, 4, 0, 2, 3, 4],
    melodyA: [
      [
        [0, 4, 1.5],
        [1.5, 5, 0.5],
        [2, 4, 1],
      ],
      [
        [0, 2, 2],
        [2, 0, 1],
      ],
      [
        [0, 3, 1],
        [1, 5, 1],
        [2, 7, 1],
      ],
      [
        [0, 6, 2],
        [2, 4, 1],
      ],
      [
        [0, 4, 1.5],
        [1.5, 5, 0.5],
        [2, 7, 1],
      ],
      [
        [0, 9, 2],
        [2, 7, 1],
      ],
      [
        [0, 8, 1],
        [1, 7, 1],
        [2, 5, 1],
      ],
      [[0, 4, 3]],
    ],
    melodyB: [
      [
        [0, 7, 1],
        [1, 9, 1],
        [2, 11, 1],
      ],
      [
        [0, 9, 2],
        [2, 7, 1],
      ],
      [
        [0, 8, 1.5],
        [1.5, 7, 0.5],
        [2, 5, 1],
      ],
      [[0, 4, 3]],
      [
        [0, 2, 1],
        [1, 4, 1],
        [2, 7, 1],
      ],
      [
        [0, 6, 1.5],
        [1.5, 5, 0.5],
        [2, 4, 1],
      ],
      [
        [0, 3, 1],
        [1, 2, 1],
        [2, 1, 1],
      ],
      [[0, 0, 3]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.07 },
      { kind: "arp", inst: "harp", pattern: [0, 1, 2, 3, 2, 1], step: 0.5, oct: 0, gain: 0.13 },
      { kind: "bass", inst: "pizz", pattern: [[0, 0]], oct: -2, gain: 0.2 },
      { kind: "lead", inst: "flute", oct: 1, gain: 0.15, from: 4 },
      { kind: "counter", inst: "celesta", oct: 2, gain: 0.05, from: 12, every: 2 },
    ],
  },

  // The map in Blossom Meadow: "Where the Road Bends", calm and open, kalimba and clarinet.
  map_blossomMeadow: {
    bpm: 76,
    beats: 4,
    tonic: 62,
    scale: MAJOR,
    chords: [0, 4, 5, 3, 0, 4, 3, [4, "sus"]],
    melodyA: [
      [
        [0, 2, 1.5],
        [1.5, 4, 0.5],
        [2, 7, 2],
      ],
      [
        [0, 6, 1],
        [1, 4, 3],
      ],
      [
        [0, 5, 2],
        [2, 4, 1],
        [3, 2, 1],
      ],
      [[0, 3, 4]],
      [
        [0, 2, 1],
        [1, 4, 1],
        [2, 7, 1],
        [3, 9, 1],
      ],
      [
        [0, 8, 2],
        [2, 6, 2],
      ],
      [
        [0, 5, 1.5],
        [1.5, 3, 0.5],
        [2, 2, 2],
      ],
      [[0, 1, 4]],
    ],
    melodyB: [
      [[0, 4, 4]],
      [
        [0, 1, 2],
        [2, 4, 2],
      ],
      [
        [0, 2, 3],
        [3, 0, 1],
      ],
      [
        [0, 3, 2],
        [2, 5, 2],
      ],
      [
        [0, 4, 3],
        [3, 7, 1],
      ],
      [
        [0, 6, 2],
        [2, 4, 2],
      ],
      [
        [0, 3, 2],
        [2, 2, 2],
      ],
      [[0, 0, 4]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.06 },
      { kind: "arp", inst: "kalimba", pattern: [0, 2, 1, 2, 0, 2, 1, 3], step: 0.5, oct: 0, gain: 0.11 },
      {
        kind: "bass",
        inst: "bass",
        pattern: [
          [0, 0],
          [2.5, 2],
        ],
        oct: -2,
        gain: 0.16,
        from: 4,
      },
      { kind: "lead", inst: "reed", oct: 0, gain: 0.12, from: 8 },
      { kind: "perc", drum: "shaker", steps: "..x...x...x...x.", gain: 0.06, from: 8, night: 0 },
    ],
  },

  // Camp in Blossom Meadow: "Embers and Stories", a 6/8 tune for the fire, plucked and warm.
  camp_blossomMeadow: {
    bpm: 168,
    beats: 6,
    tonic: 57,
    scale: MINOR,
    chords: [0, 5, 2, 6, 0, 3, 4, 4],
    melodyA: [
      [
        [0, 4, 2],
        [2, 2, 1],
        [3, 4, 2],
        [5, 5, 1],
      ],
      [
        [0, 7, 3],
        [3, 5, 3],
      ],
      [
        [0, 4, 2],
        [2, 2, 1],
        [3, 0, 3],
      ],
      [
        [0, 1, 2],
        [2, 3, 1],
        [3, 6, 3],
      ],
      [
        [0, 4, 2],
        [2, 5, 1],
        [3, 7, 2],
        [5, 9, 1],
      ],
      [
        [0, 8, 3],
        [3, 7, 3],
      ],
      [
        [0, 6, 2],
        [2, 4, 1],
        [3, 6, 3],
      ],
      [[0, 4, 6]],
    ],
    melodyB: [
      [
        [0, 9, 3],
        [3, 7, 2],
        [5, 6, 1],
      ],
      [
        [0, 7, 3],
        [3, 5, 3],
      ],
      [
        [0, 4, 2],
        [2, 5, 1],
        [3, 7, 3],
      ],
      [[0, 6, 6]],
      [
        [0, 7, 2],
        [2, 6, 1],
        [3, 4, 3],
      ],
      [
        [0, 5, 2],
        [2, 4, 1],
        [3, 2, 3],
      ],
      [
        [0, 1, 3],
        [3, 4, 3],
      ],
      [[0, 0, 6]],
    ],
    layers: [
      { kind: "strum", inst: "harp", at: [0, 3], oct: 0, gain: 0.12 },
      {
        kind: "bass",
        inst: "pizz",
        pattern: [
          [0, 0],
          [3, 2],
        ],
        oct: -2,
        gain: 0.2,
      },
      { kind: "lead", inst: "flute", oct: 1, gain: 0.12, from: 4 },
      { kind: "perc", drum: "tamb", steps: "x..x..", stepBeats: 1, gain: 0.05, from: 8 },
      { kind: "perc", drum: "bongo", steps: "x.xx.x", stepBeats: 1, gain: 0.07, from: 8 },
      { kind: "counter", inst: "violin", oct: 0, gain: 0.06, from: 16, every: 2 },
    ],
  },

  // Blossom Meadow duel: "Hum of the Orchard", busy and bright, marimba and oboe over a hand-drum groove.
  battle_blossomMeadow: {
    bpm: 112,
    beats: 4,
    tonic: 53,
    scale: MAJOR,
    chords: [0, 3, 4, 5, 0, 3, 1, 4],
    melodyA: [
      [
        [0, 4, 0.5],
        [0.5, 5, 0.5],
        [1, 7, 1],
        [2, 5, 0.5],
        [2.5, 4, 1.5],
      ],
      [
        [0, 5, 1],
        [1, 7, 0.5],
        [1.5, 8, 0.5],
        [2, 7, 2],
      ],
      [
        [0, 6, 0.5],
        [0.5, 7, 0.5],
        [1, 8, 1],
        [2, 6, 1],
        [3, 4, 1],
      ],
      [[0, 5, 3]],
      [
        [0, 4, 0.5],
        [0.5, 5, 0.5],
        [1, 7, 1],
        [2, 9, 1],
        [3, 7, 1],
      ],
      [
        [0, 10, 1],
        [1, 9, 0.5],
        [1.5, 7, 0.5],
        [2, 5, 2],
      ],
      [
        [0, 3, 1],
        [1, 5, 1],
        [2, 4, 1],
        [3, 3, 1],
      ],
      [[0, 4, 3]],
    ],
    melodyB: [
      [
        [0, 7, 1.5],
        [1.5, 9, 0.5],
        [2, 7, 1],
        [3, 4, 1],
      ],
      [
        [0, 5, 1.5],
        [1.5, 7, 0.5],
        [2, 5, 2],
      ],
      [
        [0, 4, 1],
        [1, 6, 1],
        [2, 8, 2],
      ],
      [
        [0, 9, 1],
        [1, 7, 1],
        [2, 5, 2],
      ],
      [
        [0, 7, 1.5],
        [1.5, 9, 0.5],
        [2, 11, 2],
      ],
      [
        [0, 10, 1],
        [1, 8, 1],
        [2, 7, 2],
      ],
      [
        [0, 6, 1],
        [1, 5, 1],
        [2, 3, 1],
        [3, 1, 1],
      ],
      [[0, 0, 3]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.05 },
      { kind: "arp", inst: "marimba", pattern: [0, 2, 1, 2, 3, 2, 1, 2], step: 0.5, oct: 0, gain: 0.12 },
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
        gain: 0.22,
      },
      { kind: "perc", drum: "conga", steps: "x..x..x.x.x..x..", gain: 0.14, night: 0.4 },
      { kind: "perc", drum: "shaker", steps: ".x.x.x.x.x.x.x.x", gain: 0.05, night: 0.3 },
      { kind: "perc", drum: "claves", steps: "....x.......x...", gain: 0.06, from: 4, night: 0 },
      { kind: "lead", inst: "oboe", oct: 0, gain: 0.13, from: 4 },
      { kind: "counter", inst: "violin", oct: 1, gain: 0.06, from: 12, every: 2 },
    ],
  },

  // Snow Ridge duel: "Frost on the Table", taut and glittering, celesta over a cold pulse.
  battle_snowRidge: {
    bpm: 100,
    beats: 4,
    tonic: 52,
    scale: MINOR,
    chords: [0, 5, 2, 6, 0, 5, 3, 4],
    melodyA: [
      [
        [0, 7, 1],
        [1, 6, 0.5],
        [1.5, 7, 0.5],
        [2, 4, 2],
      ],
      [
        [0, 5, 1],
        [1, 4, 1],
        [2, 2, 2],
      ],
      [
        [0, 4, 1],
        [1, 6, 1],
        [2, 7, 1],
        [3, 9, 1],
      ],
      [[0, 8, 3]],
      [
        [0, 7, 1],
        [1, 6, 0.5],
        [1.5, 7, 0.5],
        [2, 11, 2],
      ],
      [
        [0, 10, 1],
        [1, 9, 1],
        [2, 7, 2],
      ],
      [
        [0, 5, 1],
        [1, 4, 1],
        [2, 5, 1],
        [3, 6, 1],
      ],
      [[0, 4, 3]],
    ],
    melodyB: [
      [[0, 11, 3]],
      [
        [0, 9, 1],
        [1, 10, 1],
        [2, 9, 2],
      ],
      [
        [0, 7, 1.5],
        [1.5, 6, 0.5],
        [2, 4, 2],
      ],
      [
        [0, 6, 2],
        [2, 8, 2],
      ],
      [[0, 7, 3]],
      [
        [0, 5, 1],
        [1, 7, 1],
        [2, 9, 2],
      ],
      [
        [0, 8, 1],
        [1, 6, 1],
        [2, 4, 1],
        [3, 3, 1],
      ],
      [[0, 4, 3]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.07 },
      { kind: "arp", inst: "celesta", pattern: [0, 1, 2, 3, 2, 1, 2, 1], step: 0.5, oct: 1, gain: 0.07 },
      {
        kind: "bass",
        inst: "bassoon",
        pattern: [
          [0, 0],
          [2, 0],
          [3, 2],
        ],
        oct: -1,
        gain: 0.13,
      },
      { kind: "perc", drum: "taikoHand", steps: "x.......x.x.....", gain: 0.16, night: 0.4 },
      { kind: "perc", drum: "triangle", steps: "....x.......x...", gain: 0.05, night: 0.5 },
      { kind: "lead", inst: "flute", oct: 0, gain: 0.12, from: 4 },
      { kind: "counter", inst: "violin", oct: 0, gain: 0.06, from: 12, every: 2 },
    ],
  },

  // The Blossom Stag: "Antlers in Bloom", a galloping D minor, horns and drums.
  guardian_blossomStag: {
    bpm: 128,
    beats: 4,
    tonic: 50,
    scale: DORIAN,
    chords: [0, 0, 6, 6, 5, 5, 4, 4],
    melodyA: [
      [
        [0, 7, 1.5],
        [1.5, 9, 0.5],
        [2, 10, 2],
      ],
      [
        [0, 9, 1],
        [1, 7, 1],
        [2, 4, 2],
      ],
      [
        [0, 6, 1.5],
        [1.5, 8, 0.5],
        [2, 9, 2],
      ],
      [
        [0, 8, 1],
        [1, 6, 1],
        [2, 3, 2],
      ],
      [
        [0, 5, 1.5],
        [1.5, 7, 0.5],
        [2, 9, 1],
        [3, 12, 1],
      ],
      [
        [0, 11, 2],
        [2, 9, 2],
      ],
      [
        [0, 8, 1],
        [1, 9, 1],
        [2, 11, 1],
        [3, 8, 1],
      ],
      [[0, 7, 4]],
    ],
    melodyB: [
      [[0, 14, 4]],
      [
        [0, 12, 2],
        [2, 11, 2],
      ],
      [[0, 13, 4]],
      [
        [0, 11, 2],
        [2, 10, 2],
      ],
      [
        [0, 12, 1],
        [1, 11, 1],
        [2, 9, 2],
      ],
      [
        [0, 7, 1],
        [1, 9, 1],
        [2, 12, 2],
      ],
      [
        [0, 11, 1],
        [1, 9, 1],
        [2, 8, 1],
        [3, 6, 1],
      ],
      [[0, 7, 4]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.08 },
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
      { kind: "perc", drum: "taiko", steps: "x.....x...x.....", gain: 0.28, night: 0.6 },
      { kind: "perc", drum: "snare", steps: "....x.......x..x", gain: 0.12, night: 0.4 },
      { kind: "perc", drum: "tamb", steps: "..x...x...x...x.", gain: 0.06, from: 8, night: 0.3 },
      { kind: "perc", drum: "gong", steps: "x...............", gain: 0.18, every: 8 },
      { kind: "lead", inst: "brass", oct: -1, gain: 0.16, from: 4 },
      { kind: "counter", inst: "trumpet", oct: -1, gain: 0.08, from: 12, every: 2 },
    ],
    // in bloom: driving strings over a doubled drum, and the horns answer every phrase
    phase2: [
      { kind: "arp", inst: "violin", pattern: [0, 1, 2, 3, 2, 1, 2, 3], step: 0.5, oct: 0, gain: 0.06, short: 0.3 },
      { kind: "perc", drum: "taikoHand", steps: "..x...x...x.x.x.", gain: 0.14, night: 0.6 },
      { kind: "counter", inst: "trumpet", oct: 0, gain: 0.06 },
    ],
  },

  // The Ice Crystal: "Heart of the Glacier", B minor, anvil and taiko under shimmering bells.
  guardian_iceCrystal: {
    bpm: 120,
    beats: 4,
    tonic: 47,
    scale: MINOR,
    chords: [0, 5, 3, 4, 0, 5, 6, 4],
    melodyA: [
      [
        [0, 7, 2],
        [2, 8, 1],
        [3, 9, 1],
      ],
      [
        [0, 10, 3],
        [3, 9, 1],
      ],
      [
        [0, 8, 2],
        [2, 7, 1],
        [3, 5, 1],
      ],
      [[0, 4, 4]],
      [
        [0, 7, 2],
        [2, 9, 1],
        [3, 11, 1],
      ],
      [
        [0, 12, 2],
        [2, 10, 2],
      ],
      [
        [0, 13, 1],
        [1, 12, 1],
        [2, 10, 2],
      ],
      [[0, 11, 4]],
    ],
    melodyB: [
      [
        [0, 14, 2],
        [2, 12, 2],
      ],
      [
        [0, 10, 2],
        [2, 12, 2],
      ],
      [
        [0, 10, 2],
        [2, 8, 2],
      ],
      [[0, 11, 4]],
      [
        [0, 7, 1],
        [1, 9, 1],
        [2, 10, 1],
        [3, 12, 1],
      ],
      [[0, 14, 4]],
      [
        [0, 13, 2],
        [2, 11, 2],
      ],
      [[0, 7, 4]],
    ],
    layers: [
      { kind: "pad", inst: "bow", oct: -1, gain: 0.08 },
      { kind: "arp", inst: "celesta", pattern: [0, 2, 3, 2, 1, 2, 3, 2], step: 0.5, oct: 1, gain: 0.07 },
      {
        kind: "bass",
        inst: "tuba",
        pattern: [
          [0, 0],
          [2, 0],
          [2.5, 2],
          [3.5, 1],
        ],
        oct: -1,
        gain: 0.13,
      },
      { kind: "perc", drum: "taiko", steps: "x.......x.x.....", gain: 0.26, night: 0.6 },
      { kind: "perc", drum: "anvil", steps: "....x.......x...", gain: 0.1, night: 0.3 },
      { kind: "perc", drum: "swell", steps: "x...............", gain: 0.08, every: 4 },
      { kind: "lead", inst: "brass", oct: 0, gain: 0.14, from: 4 },
      { kind: "counter", inst: "violin", oct: 0, gain: 0.07, from: 12, every: 2 },
    ],
    // the glacier cracks: racing bells high above, a frozen pulse and a bowed swell under everything
    phase2: [
      { kind: "arp", inst: "celesta", pattern: [0, 2, 3, 2], step: 0.25, oct: 2, gain: 0.04, short: 0.2 },
      { kind: "perc", drum: "taikoHand", steps: "x..x..x..x..x.x.", gain: 0.12, night: 0.6 },
      { kind: "pad", inst: "bow", oct: 0, gain: 0.05 },
    ],
  },
};

// Snow Ridge's own road and campfire tunes: slower and modal, bells and breath over bowed strings instead of kalimba
// and hand drums.
// The map in Snow Ridge: "Lanterns on the Pass", B dorian, a slow climb with the bright raised sixth of the mode.
SONGS.map_snowRidge = {
  bpm: 66,
  beats: 4,
  tonic: 59,
  scale: DORIAN,
  chords: [0, 3, 6, 0, 2, 3, 4, [4, "sus"]],
  melodyA: [
    [
      [0, 4, 2],
      [2, 2, 1],
      [3, 0, 1],
    ],
    [
      [0, 3, 1.5],
      [1.5, 5, 0.5],
      [2, 7, 2],
    ],
    [
      [0, 6, 3],
      [3, 8, 1],
    ],
    [[0, 7, 4]],
    [
      [0, 9, 1],
      [1, 8, 1],
      [2, 6, 1],
      [3, 4, 1],
    ],
    [
      [0, 5, 2],
      [2, 3, 2],
    ],
    [
      [0, 4, 1.5],
      [1.5, 6, 0.5],
      [2, 8, 2],
    ],
    [[0, 7, 4]],
  ],
  melodyB: [
    [
      [0, 7, 1],
      [1, 9, 1],
      [2, 11, 2],
    ],
    [
      [0, 10, 3],
      [3, 8, 1],
    ],
    [
      [0, 8, 2],
      [2, 6, 2],
    ],
    [
      [0, 4, 1],
      [1, 2, 1],
      [2, 0, 2],
    ],
    [
      [0, 6, 2],
      [2, 4, 2],
    ],
    [
      [0, 5, 1.5],
      [1.5, 7, 0.5],
      [2, 10, 2],
    ],
    [
      [0, 8, 3],
      [3, 6, 1],
    ],
    [[0, 4, 4]],
  ],
  layers: [
    { kind: "pad", inst: "bow", oct: -1, gain: 0.07 },
    { kind: "arp", inst: "celesta", pattern: [0, 2, 3, 2], step: 1, oct: 1, gain: 0.07 },
    { kind: "bass", inst: "bass", pattern: [[0, 0]], oct: -2, gain: 0.15 },
    { kind: "lead", inst: "flute", oct: 0, gain: 0.12, from: 4 },
    { kind: "counter", inst: "harp", oct: 1, gain: 0.05, from: 12, every: 2 },
    { kind: "perc", drum: "triangle", steps: "x...............", gain: 0.04, from: 8, night: 0.5 },
  ],
};
// Camp in Snow Ridge: "Frost on the Kettle", F# minor in 6/8, a lullaby rocking by a fire in the snow.
SONGS.camp_snowRidge = {
  bpm: 150,
  beats: 6,
  tonic: 54,
  scale: MINOR,
  chords: [0, 3, 6, 2, 0, 5, 4, [4, "sus"]],
  melodyA: [
    [
      [0, 0, 1],
      [1, 2, 1],
      [2, 4, 1],
      [3, 7, 3],
    ],
    [
      [0, 5, 2],
      [2, 3, 1],
      [3, 7, 3],
    ],
    [
      [0, 6, 3],
      [3, 8, 2],
      [5, 10, 1],
    ],
    [
      [0, 9, 3],
      [3, 6, 3],
    ],
    [
      [0, 7, 2],
      [2, 4, 1],
      [3, 2, 2],
      [5, 4, 1],
    ],
    [
      [0, 5, 3],
      [3, 7, 3],
    ],
    [
      [0, 8, 2],
      [2, 6, 1],
      [3, 4, 3],
    ],
    [[0, 4, 6]],
  ],
  melodyB: [
    [
      [0, 7, 3],
      [3, 9, 2],
      [5, 11, 1],
    ],
    [
      [0, 10, 3],
      [3, 7, 3],
    ],
    [
      [0, 8, 1],
      [1, 10, 1],
      [2, 13, 4],
    ],
    [
      [0, 11, 2],
      [2, 9, 1],
      [3, 6, 3],
    ],
    [
      [0, 4, 3],
      [3, 2, 3],
    ],
    [
      [0, 5, 2],
      [2, 7, 1],
      [3, 9, 3],
    ],
    [
      [0, 8, 3],
      [3, 6, 2],
      [5, 4, 1],
    ],
    [[0, 7, 6]],
  ],
  layers: [
    { kind: "strum", inst: "harp", at: [0], oct: 0, gain: 0.1 },
    { kind: "arp", inst: "celesta", pattern: [0, 1, 2, 1, 2, 1], step: 1, oct: 1, gain: 0.05 },
    {
      kind: "bass",
      inst: "bassoon",
      pattern: [
        [0, 0],
        [3, 2],
      ],
      oct: -2,
      gain: 0.17,
    },
    { kind: "lead", inst: "oboe", oct: 0, gain: 0.11, from: 4 },
    { kind: "perc", drum: "shaker", steps: "x.x.x.", stepBeats: 1, gain: 0.04, from: 8 },
    { kind: "counter", inst: "violin", oct: 0, gain: 0.05, from: 16, every: 2 },
  ],
};
