// Handcrafted Cozy Diorama & Biome-Adventure Original Score (v5.6):
// Seven cohesive, diatonic, groove-driven acoustic compositions (Title + 6 Biomes, Fight & Boss)
// played by real CC0 VSCO-2-CE studio instruments & percussion with steady rhythmic pulse and
// authored 4-bar melodies (no random modulo note-scrambling or jarring out-of-key transpositions).

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

// Convert any signed diatonic scale degree (e.g. -2, 0..6, 7..14) into exact MIDI note in ONE key.
function scaleMidi(tonic, scale, deg) {
  const len = scale.length;
  const oct = Math.floor(deg / len);
  const idx = ((deg % len) + len) % len;
  return tonic + oct * 12 + scale[idx];
}

// Each theme defines:
//  - tonic + 7-note diatonic scale (guarantees 100% harmonic coherence across chords & melodies!)
//  - chordsA / chordsB: 4-bar diatonic triads [rootDeg, thirdDeg, fifthDeg]
//  - melA / melB: 4 authored bars of [step(0..15), scaleDeg, durBeats, accent?]
//  - bassSteps: rhythmic bass pocket [[step, chordToneIdx(0=root,2=fifth), octOffset], ...]
//  - arpSteps: chord accompaniment steps & chordTone indices locking into the groove
//  - groove: steady acoustic percussion pattern for fight waves (always audible & grounded!)
const MENU_THEME = {
  id: "menu",
  tonic: 50, // D Major (warm sanctuary hearth)
  scale: [0, 2, 4, 5, 7, 9, 11],
  bpm: [88, 124],
  bars: 16,
  lead: "harp",
  comp: "ceramic",
  answer: "celesta",
  bed: [220, 0.16, 0.05],
  chordsA: [
    [0, 2, 4], // D
    [4, 6, 8], // A
    [5, 7, 9], // Bm
    [3, 5, 7], // G
  ],
  chordsB: [
    [3, 5, 7], // G
    [0, 2, 4], // D
    [1, 3, 5], // Em
    [4, 6, 8], // A
  ],
  melA: [
    [
      [0, 4, 1.5, 1],
      [6, 5, 0.8],
      [8, 4, 1.2],
      [12, 2, 1.0],
    ],
    [
      [0, 1, 1.5, 1],
      [6, 2, 0.8],
      [8, 4, 1.5],
    ],
    [
      [0, 5, 1.4, 1],
      [4, 4, 0.9],
      [8, 2, 1.1],
      [12, 3, 1.0],
    ],
    [
      [0, 2, 1.8, 1],
      [8, 0, 1.8],
    ],
  ],
  melB: [
    [
      [0, 7, 1.4, 1],
      [6, 6, 0.9],
      [8, 5, 1.2],
      [12, 4, 1.0],
    ],
    [
      [0, 4, 1.5, 1],
      [6, 2, 0.9],
      [8, 0, 1.4],
    ],
    [
      [0, 1, 1.3, 1],
      [4, 2, 0.9],
      [8, 4, 1.2],
      [12, 5, 1.0],
    ],
    [
      [0, 4, 2.0, 1],
      [8, 2, 1.6],
    ],
  ],
  bassSteps: [
    [0, 0, -12, 0.75],
    [8, 2, -12, 0.55],
    [12, 0, -12, 0.45],
  ],
  arpSteps: [
    [0, 0],
    [4, 1],
    [8, 2],
    [12, 1],
  ],
  groove: {
    low: [[0, "bdrum", 0.045]],
    mid: [[8, "tumba", 0.028]],
    high: [
      [4, "shaker", 0.018],
      [12, "shaker", 0.018],
    ],
  },
};

// Celebratory Victory Theme (Wave 20 Clear / Pre-Endless Crown — D Lydian/Major, 104 BPM)
const VICTORY_THEME = {
  id: "victory",
  tonic: 50,
  scale: [0, 2, 4, 6, 7, 9, 11],
  bpm: [104, 104],
  bars: 16,
  lead: "brass",
  comp: "harp",
  answer: "celesta",
  bed: [240, 0.14, 0.05],
  chordsA: [
    [0, 2, 4], // D
    [4, 6, 8], // A
    [5, 7, 9], // Bm
    [3, 5, 7], // G#dim/G6 -> warm Lydian lift
  ],
  chordsB: [
    [3, 5, 7],
    [4, 6, 8],
    [5, 7, 9],
    [0, 2, 4],
  ],
  melA: [
    [
      [0, 0, 1.0, 1],
      [4, 2, 0.9],
      [6, 4, 1.1],
      [10, 7, 1.4, 1],
    ],
    [
      [0, 6, 1.2, 1],
      [4, 4, 1.0],
      [8, 5, 1.2],
      [12, 4, 1.0],
    ],
    [
      [0, 5, 1.2, 1],
      [4, 7, 1.0],
      [8, 8, 1.2],
      [12, 7, 1.0],
    ],
    [
      [0, 6, 1.5, 1],
      [6, 4, 1.0],
      [10, 7, 1.5],
    ],
  ],
  melB: [
    [
      [0, 7, 1.3, 1],
      [4, 8, 0.9],
      [8, 9, 1.3, 1],
      [12, 7, 1.0],
    ],
    [
      [0, 8, 1.2, 1],
      [4, 7, 0.9],
      [8, 6, 1.2],
      [12, 4, 1.0],
    ],
    [
      [0, 5, 1.2, 1],
      [6, 6, 0.9],
      [8, 7, 1.4, 1],
      [12, 8, 1.0],
    ],
    [
      [0, 7, 2.0, 1],
      [8, 4, 1.6],
    ],
  ],
  bassSteps: [
    [0, 0, -12, 0.85],
    [6, 2, -12, 0.55],
    [8, 0, -12, 0.65],
    [12, 2, -12, 0.5],
  ],
  arpSteps: [
    [0, 0],
    [4, 1],
    [8, 2],
    [12, 1],
    [14, 2],
  ],
  groove: {
    low: [
      [0, "bdrum", 0.056],
      [8, "bdrum", 0.042],
    ],
    mid: [
      [4, "rim", 0.034],
      [12, "rim", 0.038],
    ],
    high: [
      [2, "tamb", 0.022],
      [6, "tamb", 0.02],
      [10, "tamb", 0.022],
      [14, "tamb", 0.024],
    ],
  },
};

// Reflective Defeat Elegy (Death Screen — D Natural Minor, 66 BPM)
const DEFEAT_THEME = {
  id: "defeat",
  tonic: 50,
  scale: [0, 2, 3, 5, 7, 8, 10],
  bpm: [66, 66],
  bars: 16,
  lead: "reed",
  comp: "harp",
  answer: "bow",
  bed: [165, 0.1, 0.035],
  chordsA: [
    [0, 2, 4], // Dm
    [5, 7, 9], // Bb
    [2, 4, 6], // F
    [6, 8, 10], // C
  ],
  chordsB: [
    [3, 5, 7], // Gm
    [0, 2, 4], // Dm
    [4, 6, 8], // Am
    [0, 2, 4], // Dm
  ],
  melA: [
    [
      [0, 4, 1.8, 1],
      [8, 2, 1.6],
    ],
    [
      [0, 5, 1.8, 1],
      [8, 4, 1.4],
      [12, 2, 1.2],
    ],
    [
      [0, 2, 1.8, 1],
      [8, 1, 1.6],
    ],
    [
      [0, 0, 2.2, 1],
      [10, -1, 1.4],
    ],
  ],
  melB: [
    [
      [0, 5, 1.8, 1],
      [8, 3, 1.6],
    ],
    [
      [0, 4, 1.8, 1],
      [8, 2, 1.4],
      [12, 1, 1.2],
    ],
    [
      [0, 2, 1.8, 1],
      [8, 1, 1.6],
    ],
    [[0, 0, 2.6, 1]],
  ],
  bassSteps: [
    [0, 0, -12, 1.1],
    [8, 2, -12, 0.7],
  ],
  arpSteps: [
    [0, 0],
    [6, 1],
    [10, 2],
  ],
  groove: {
    low: [[0, "bdrum", 0.03]],
    mid: [],
    high: [],
  },
};

const THEMES = {
  // 1. Lantern Yard: Rainy twilight courtyard lo-fi groove (D Dorian, 96 BPM / Boss 126 BPM)
  lanternYard: {
    id: "lanternYard",
    tonic: 50,
    scale: [0, 2, 3, 5, 7, 9, 10],
    bpm: [96, 126],
    lead: "kalimba",
    comp: "ceramic",
    answer: "harp",
    bed: [196, 0.16, 0.06],
    chordsA: [
      [0, 2, 4], // Dm
      [3, 5, 7], // G
      [6, 8, 10], // C
      [4, 6, 8], // Am
    ],
    chordsB: [
      [2, 4, 6], // F
      [3, 5, 7], // G
      [0, 2, 4], // Dm
      [4, 6, 8], // Am
    ],
    melA: [
      [
        [0, 4, 1.2, 1],
        [4, 5, 0.8],
        [6, 4, 0.9],
        [10, 2, 1.1],
        [14, 0, 0.8],
      ],
      [
        [0, 3, 1.3, 1],
        [6, 4, 0.9],
        [8, 5, 1.1],
        [12, 4, 1.0],
      ],
      [
        [0, 6, 1.2, 1],
        [4, 5, 0.8],
        [8, 4, 1.1],
        [12, 2, 1.0],
      ],
      [
        [0, 4, 1.6, 1],
        [8, 2, 0.9],
        [12, 0, 1.4],
      ],
    ],
    melB: [
      [
        [0, 7, 1.2, 1],
        [4, 6, 0.9],
        [8, 5, 1.1],
        [12, 4, 1.0],
      ],
      [
        [0, 5, 1.2, 1],
        [6, 4, 0.9],
        [8, 3, 1.1],
        [12, 5, 1.0],
      ],
      [
        [0, 4, 1.2, 1],
        [4, 2, 0.8],
        [8, 3, 1.0],
        [12, 4, 1.0],
      ],
      [
        [0, 2, 1.5, 1],
        [6, 1, 0.9],
        [8, 0, 1.6],
      ],
    ],
    bassSteps: [
      [0, 0, -12, 0.72],
      [6, 0, -12, 0.45],
      [8, 2, -12, 0.58],
      [14, 1, -12, 0.42],
    ],
    arpSteps: [
      [2, 1],
      [6, 2],
      [10, 1],
      [14, 2],
    ],
    groove: {
      low: [
        [0, "bdrum", 0.088],
        [10, "bdrum", 0.068],
      ],
      mid: [
        [4, "rim", 0.064],
        [12, "rim", 0.068],
        [14, "tumba", 0.044],
      ],
      high: [
        [2, "shaker", 0.032],
        [6, "shaker", 0.028],
        [8, "shaker", 0.032],
        [14, "shaker", 0.026],
      ],
    },
  },

  // 2. Snow Ridge: Crisp uplifting alpine pulse (F Major, 84 BPM / Boss 136 BPM)
  snowRidge: {
    id: "snowRidge",
    tonic: 53,
    scale: [0, 2, 4, 5, 7, 9, 11],
    bpm: [84, 136],
    lead: "celesta",
    comp: "harp",
    answer: "reed",
    bed: [262, 0.2, 0.048],
    chordsA: [
      [0, 2, 4], // F
      [4, 6, 8], // C
      [5, 7, 9], // Dm
      [3, 5, 7], // Bb
    ],
    chordsB: [
      [3, 5, 7], // Bb
      [0, 2, 4], // F
      [1, 3, 5], // Gm
      [4, 6, 8], // C
    ],
    melA: [
      [
        [0, 4, 1.3, 1],
        [4, 7, 0.9],
        [8, 6, 1.1],
        [12, 4, 1.0],
      ],
      [
        [0, 4, 1.2, 1],
        [6, 5, 0.9],
        [8, 4, 1.1],
        [12, 2, 1.0],
      ],
      [
        [0, 5, 1.3, 1],
        [4, 4, 0.8],
        [8, 2, 1.1],
        [12, 3, 1.0],
      ],
      [
        [0, 3, 1.5, 1],
        [6, 2, 0.9],
        [8, 0, 1.6],
      ],
    ],
    melB: [
      [
        [0, 8, 1.3, 1],
        [4, 7, 0.9],
        [8, 5, 1.1],
        [12, 3, 1.0],
      ],
      [
        [0, 4, 1.3, 1],
        [6, 5, 0.9],
        [8, 7, 1.2],
        [12, 4, 0.9],
      ],
      [
        [0, 5, 1.2, 1],
        [4, 6, 0.9],
        [8, 7, 1.1],
        [12, 5, 1.0],
      ],
      [
        [0, 4, 1.6, 1],
        [8, 2, 1.4],
      ],
    ],
    bassSteps: [
      [0, 0, -12, 0.78],
      [6, 2, -12, 0.45],
      [8, 0, -12, 0.62],
      [12, 2, -12, 0.48],
    ],
    arpSteps: [
      [0, 0],
      [2, 1],
      [4, 2],
      [8, 1],
      [10, 2],
      [12, 1],
    ],
    groove: {
      low: [
        [0, "bdrum", 0.082],
        [8, "bdrum", 0.064],
      ],
      mid: [
        [4, "rim", 0.056],
        [12, "rim", 0.06],
      ],
      high: [
        [2, "tamb", 0.026],
        [6, "shaker", 0.028],
        [8, "shaker", 0.024],
        [10, "tamb", 0.026],
        [14, "shaker", 0.028],
      ],
    },
  },

  // 3. Moss Bog: Playful woodland village folk groove (G Mixolydian, 104 BPM / Boss 130 BPM)
  mossBog: {
    id: "mossBog",
    tonic: 43,
    scale: [0, 2, 4, 5, 7, 9, 10],
    bpm: [104, 130],
    lead: "marimba",
    comp: "kalimba",
    answer: "reed",
    bed: [196, 0.18, 0.065],
    chordsA: [
      [0, 2, 4], // G
      [6, 8, 10], // F
      [3, 5, 7], // C
      [0, 2, 4], // G
    ],
    chordsB: [
      [3, 5, 7], // C
      [0, 2, 4], // G
      [6, 8, 10], // F
      [4, 6, 8], // D
    ],
    melA: [
      [
        [0, 7, 1.0, 1],
        [3, 9, 0.8],
        [6, 11, 0.9],
        [8, 9, 1.0],
        [12, 7, 1.0],
      ],
      [
        [0, 6, 1.0, 1],
        [4, 8, 0.9],
        [8, 10, 1.0],
        [12, 8, 0.9],
      ],
      [
        [0, 10, 1.1, 1],
        [3, 9, 0.8],
        [6, 7, 0.9],
        [10, 5, 1.0],
        [14, 7, 0.8],
      ],
      [
        [0, 7, 1.4, 1],
        [6, 4, 0.9],
        [8, 7, 1.5],
      ],
    ],
    melB: [
      [
        [0, 10, 1.1, 1],
        [4, 11, 0.9],
        [8, 12, 1.1],
        [12, 10, 0.9],
      ],
      [
        [0, 11, 1.1, 1],
        [4, 9, 0.8],
        [8, 7, 1.1],
        [12, 9, 0.9],
      ],
      [
        [0, 8, 1.1, 1],
        [4, 6, 0.9],
        [8, 8, 1.0],
        [12, 10, 0.9],
      ],
      [
        [0, 9, 1.5, 1],
        [8, 7, 1.5],
      ],
    ],
    bassSteps: [
      [0, 0, 0, 0.68],
      [6, 2, 0, 0.48],
      [8, 0, 0, 0.56],
      [12, 2, 0, 0.5],
    ],
    arpSteps: [
      [2, 1],
      [6, 2],
      [10, 1],
      [14, 2],
    ],
    groove: {
      low: [
        [0, "tumba", 0.085],
        [6, "tumba", 0.064],
        [10, "tumba", 0.072],
      ],
      mid: [
        [4, "conga", 0.068],
        [12, "conga", 0.072],
        [14, "claves", 0.044],
      ],
      high: [
        [2, "shaker", 0.032],
        [8, "shaker", 0.032],
        [14, "shaker", 0.028],
      ],
    },
  },

  // 4. Star Hall: Sweeping celestial observatory pulse (E Minor, 90 BPM / Boss 142 BPM)
  starHall: {
    id: "starHall",
    tonic: 52,
    scale: [0, 2, 3, 5, 7, 8, 10],
    bpm: [90, 142],
    lead: "harp",
    comp: "celesta",
    answer: "bow",
    bed: [247, 0.22, 0.07],
    chordsA: [
      [0, 2, 4], // Em
      [5, 7, 9], // C
      [2, 4, 6], // G
      [6, 8, 10], // D
    ],
    chordsB: [
      [3, 5, 7], // Am
      [0, 2, 4], // Em
      [5, 7, 9], // C
      [4, 6, 8], // Bm
    ],
    melA: [
      [
        [0, 4, 1.5, 1],
        [6, 5, 0.9],
        [8, 4, 1.1],
        [12, 2, 1.0],
      ],
      [
        [0, 5, 1.4, 1],
        [6, 4, 0.9],
        [8, 2, 1.2],
        [12, 0, 1.0],
      ],
      [
        [0, 2, 1.3, 1],
        [4, 4, 0.9],
        [8, 6, 1.2],
        [12, 4, 1.0],
      ],
      [
        [0, 6, 1.5, 1],
        [6, 4, 0.9],
        [8, 3, 1.5],
      ],
    ],
    melB: [
      [
        [0, 7, 1.4, 1],
        [4, 6, 0.9],
        [8, 5, 1.2],
        [12, 3, 1.0],
      ],
      [
        [0, 4, 1.4, 1],
        [6, 2, 0.9],
        [8, 0, 1.3],
      ],
      [
        [0, 5, 1.3, 1],
        [4, 7, 0.9],
        [8, 6, 1.2],
        [12, 5, 1.0],
      ],
      [
        [0, 4, 1.8, 1],
        [8, 2, 1.5],
      ],
    ],
    bassSteps: [
      [0, 0, -12, 0.8],
      [6, 0, -12, 0.48],
      [8, 2, -12, 0.62],
      [12, 0, -12, 0.48],
    ],
    arpSteps: [
      [0, 0],
      [2, 1],
      [4, 2],
      [6, 1],
      [8, 0],
      [10, 1],
      [12, 2],
      [14, 1],
    ],
    groove: {
      low: [
        [0, "bdrum", 0.088],
        [6, "bdrum", 0.056],
        [10, "bdrum", 0.068],
      ],
      mid: [
        [4, "rim", 0.056],
        [12, "rim", 0.062],
      ],
      high: [
        [2, "shaker", 0.028],
        [8, "shaker", 0.028],
        [14, "tamb", 0.028],
      ],
    },
  },

  // 5. Ember Hill: Heroic driving forge-hearth march (A Minor, 110 BPM / Boss 134 BPM)
  emberHill: {
    id: "emberHill",
    tonic: 45,
    scale: [0, 2, 3, 5, 7, 8, 10],
    bpm: [110, 134],
    lead: "brass",
    comp: "marimba",
    answer: "ceramic",
    bed: [147, 0.16, 0.056],
    chordsA: [
      [0, 2, 4], // Am
      [5, 7, 9], // F
      [6, 8, 10], // G
      [4, 6, 8], // Em
    ],
    chordsB: [
      [3, 5, 7], // Dm
      [0, 2, 4], // Am
      [5, 7, 9], // F
      [4, 6, 8], // Em
    ],
    melA: [
      [
        [0, 7, 1.4, 1],
        [6, 9, 0.9],
        [8, 10, 1.2],
        [12, 9, 0.9],
      ],
      [
        [0, 12, 1.4, 1],
        [6, 11, 0.9],
        [8, 9, 1.3],
      ],
      [
        [0, 10, 1.3, 1],
        [4, 9, 0.9],
        [8, 8, 1.1],
        [12, 6, 1.0],
      ],
      [
        [0, 7, 1.6, 1],
        [8, 4, 1.4],
      ],
    ],
    melB: [
      [
        [0, 10, 1.3, 1],
        [4, 12, 0.9],
        [8, 11, 1.2],
        [12, 10, 0.9],
      ],
      [
        [0, 9, 1.4, 1],
        [6, 7, 0.9],
        [8, 9, 1.3],
      ],
      [
        [0, 12, 1.3, 1],
        [4, 10, 0.9],
        [8, 9, 1.1],
        [12, 8, 0.9],
      ],
      [
        [0, 7, 1.8, 1],
        [8, 6, 1.4],
      ],
    ],
    bassSteps: [
      [0, 0, 0, 0.78],
      [4, 0, 0, 0.45],
      [8, 2, 0, 0.65],
      [12, 0, 0, 0.55],
    ],
    arpSteps: [
      [2, 1],
      [6, 2],
      [10, 1],
      [14, 2],
    ],
    groove: {
      low: [
        [0, "kick", 0.095],
        [8, "bdrum", 0.075],
        [10, "kick", 0.078],
      ],
      mid: [
        [4, "conga", 0.074],
        [12, "conga", 0.078],
        [12, "anvil", 0.036],
      ],
      high: [
        [2, "shaker", 0.03],
        [6, "shaker", 0.03],
        [8, "shaker", 0.028],
        [14, "rim", 0.044],
      ],
    },
  },

  // 6. Sun Dunes: Sunlit 3+3+2 desert caravan groove (D Dorian, 116 BPM / Boss 140 BPM)
  sunDunes: {
    id: "sunDunes",
    tonic: 50,
    scale: [0, 2, 3, 5, 7, 9, 10],
    bpm: [116, 140],
    lead: "reed",
    comp: "harp",
    answer: "kalimba",
    bed: [247, 0.2, 0.075],
    chordsA: [
      [0, 2, 4], // Dm
      [6, 8, 10], // C
      [3, 5, 7], // G
      [0, 2, 4], // Dm
    ],
    chordsB: [
      [2, 4, 6], // F
      [6, 8, 10], // C
      [3, 5, 7], // G
      [4, 6, 8], // Am
    ],
    melA: [
      [
        [0, 4, 1.1, 1],
        [3, 5, 0.8],
        [6, 4, 0.9],
        [8, 2, 1.1],
        [12, 4, 0.9],
      ],
      [
        [0, 6, 1.1, 1],
        [3, 5, 0.8],
        [6, 4, 0.9],
        [10, 2, 1.1],
      ],
      [
        [0, 3, 1.1, 1],
        [3, 4, 0.8],
        [6, 5, 0.9],
        [8, 7, 1.1],
        [12, 5, 0.9],
      ],
      [
        [0, 4, 1.4, 1],
        [6, 2, 0.9],
        [8, 0, 1.5],
      ],
    ],
    melB: [
      [
        [0, 7, 1.1, 1],
        [3, 6, 0.8],
        [6, 5, 0.9],
        [8, 4, 1.1],
        [12, 5, 0.9],
      ],
      [
        [0, 6, 1.1, 1],
        [4, 4, 0.9],
        [8, 2, 1.1],
        [12, 4, 0.9],
      ],
      [
        [0, 5, 1.1, 1],
        [3, 7, 0.8],
        [6, 6, 0.9],
        [8, 5, 1.1],
        [12, 4, 0.9],
      ],
      [
        [0, 4, 1.5, 1],
        [8, 2, 1.4],
      ],
    ],
    bassSteps: [
      [0, 0, -12, 0.7],
      [6, 2, -12, 0.52],
      [8, 0, -12, 0.62],
      [14, 2, -12, 0.46],
    ],
    arpSteps: [
      [0, 0],
      [3, 1],
      [6, 2],
      [8, 1],
      [11, 2],
      [14, 1],
    ],
    groove: {
      low: [
        [0, "tumba", 0.086],
        [6, "tumba", 0.068],
        [8, "tumba", 0.078],
      ],
      mid: [
        [3, "conga", 0.068],
        [11, "conga", 0.072],
        [14, "conga", 0.058],
      ],
      high: [
        [2, "tamb", 0.032],
        [6, "shaker", 0.028],
        [10, "tamb", 0.032],
        [14, "shaker", 0.028],
      ],
    },
  },
};

const SPECIAL_THEMES = { menu: MENU_THEME, victory: VICTORY_THEME, defeat: DEFEAT_THEME };
const themeFor = (biome) => SPECIAL_THEMES[biome] || THEMES[biome] || THEMES.lanternYard;

export const scoreBiomes = Object.keys(THEMES);
export const scoreOrigin = (biome) => freq(themeFor(biome).tonic);

// Balanced output trim per biome (calibrated via probe:music so every fight sits ~0.0088 RMS and every boss +2.2 dB above).
const fightGain = { lanternYard: 1.8, snowRidge: 1.66, mossBog: 1.48, starHall: 1.66, emberHill: 1.24, sunDunes: 1.3 };
const bossGain = { lanternYard: 0.62, snowRidge: 0.75, mossBog: 0.55, starHall: 0.65, emberHill: 0.53, sunDunes: 0.58 };

/** Returns a MIDI note quantized to the active biome's key & diatonic scale for musical reward & prop chimes. */
export function scoreScaleMidi(biome, degree = 0, octaveLift = 24) {
  const theme = themeFor(biome);
  return scaleMidi(theme.tonic, theme.scale, degree) + octaveLift;
}

export function musicTrack(kind, biome) {
  if (kind === "menu") return { bpm: MENU_THEME.bpm[0], bars: MENU_THEME.bars, gain: 1.15 };
  if (kind === "victory") return { bpm: VICTORY_THEME.bpm[0], bars: VICTORY_THEME.bars, gain: 1.18 };
  if (kind === "defeat") return { bpm: DEFEAT_THEME.bpm[0], bars: DEFEAT_THEME.bars, gain: 1.05 };
  const boss = kind === "boss";
  const theme = themeFor(biome);
  const jumpStep = boss && theme.id === "lanternYard" ? 6 : boss && theme.id === "starHall" ? 12 : 16;
  // The 384-step (24-bar) boss loop aligns cleanly with 4/4, 6/8 (6-step), and 3/4 (12-step) meters.
  return {
    bpm: theme.bpm[boss ? 1 : 0],
    bars: boss ? 24 : 16,
    gain: (boss ? bossGain : fightGain)[theme.id],
    jumpStep,
  };
}

export function playScore(engine, kind, biome, step, at) {
  const special = kind === "menu" || kind === "victory" || kind === "defeat";
  const menu = special;
  const boss = kind === "boss";
  const theme = special ? SPECIAL_THEMES[kind] : themeFor(biome);
  const id = theme.id;
  const bar = step >> 4;
  const beat = step % 16;
  const section = boss ? Math.floor(bar / 6) % 4 : (bar >> 2) % 4;
  const barInPhrase = bar % 4;
  const useB = section >= 2;
  const chords = useB ? theme.chordsB : theme.chordsA;
  const chord = chords[barInPhrase];
  const rootMidi = scaleMidi(theme.tonic, theme.scale, chord[0]);
  engine.activeRoot = rootMidi;

  const midiOf = (deg, lift = 0) => scaleMidi(theme.tonic, theme.scale, deg) + lift;
  const stepSec = 15 / theme.bpm[boss ? 1 : 0]; // duration of one 16th-note step
  const rawEnergy = boss ? 1 + engine.heat * 0.12 : kind === "victory" ? 0.72 : engine.intensity;
  const energy = !boss && !menu && bar === 0 ? rawEnergy * 0.78 : rawEnergy;
  const active = boss || kind === "victory" || (!menu && energy > 0.22);
  const hot = boss || kind === "victory" || (!menu && energy > 0.55);

  const tone = (midi, dur, wave, vol, opts = {}) =>
    engine.tone(freq(midi), dur, wave, vol, { at, dest: engine.mus, ...opts });
  const perc = (kit, vol, dur = 0.14, opts = {}) =>
    engine.noise(dur, vol, { at, perc: kit, dest: engine.mus, ...opts });

  // --------------------------------------------------------------------------
  // 1. GROUNDED ACOUSTIC BASSLINE (Always locks to the chord's true root & fifth)
  // --------------------------------------------------------------------------
  for (const [bStep, toneIdx, octOff, lenBeats] of theme.bassSteps) {
    if (beat !== bStep) continue;
    if (kind === "menu" && bStep > 8) continue;
    const deg = chord[toneIdx] ?? chord[0];
    const bassMidi = midiOf(deg, octOff);
    const dur = Math.min(0.95, lenBeats * stepSec * 4);
    const vol =
      (bStep === 0 ? 0.082 : 0.056) * (boss ? 1.15 : kind === "defeat" ? 0.78 : menu ? 0.88 : 0.92 + energy * 0.18);
    tone(bassMidi, dur, "bass", vol, {
      attack: 0.008,
      lp: boss ? 950 : kind === "defeat" ? 640 : 780,
      dest: engine.pump,
    });
    // Warm bowed cello sustain on downbeats in sweeping/heavy biomes & special screens
    if (bStep === 0 && (menu || id === "snowRidge" || id === "starHall" || id === "emberHill" || boss)) {
      tone(
        bassMidi,
        Math.min(1.2, stepSec * 12),
        "bow",
        boss ? 0.068 : kind === "defeat" ? 0.054 : menu ? 0.046 : 0.048,
        {
          attack: 0.055,
          hold: 0.28,
          lp: 620,
          dest: engine.pump,
        },
      );
    }
  }

  // --------------------------------------------------------------------------
  // 2. RHYTHMIC CHORD COMPING & ARPEGGIO POCKET (Gives every biome its "hum")
  // --------------------------------------------------------------------------
  const arpHit = theme.arpSteps.find(([s]) => s === beat);
  if (arpHit) {
    const [, toneIdx] = arpHit;
    const compLift = theme.tonic < 48 ? 12 : 0;
    const compMidi = midiOf(chord[toneIdx % chord.length], compLift);
    const compVol = (boss ? 0.04 : menu ? 0.032 : 0.032 + energy * 0.012) * (beat % 4 === 0 ? 1.08 : 0.86);
    tone(compMidi, Math.min(0.48, stepSec * 3.2), theme.comp, compVol, {
      attack: 0.01,
      lp: 2300,
      pan: toneIdx === 0 ? -0.18 : toneIdx === 2 ? 0.18 : 0,
      rev: 0.16,
      dest: engine.pump,
    });
    // Warm two-note chord shell on strong comp beats during Sections A2/B1/B2 or Boss
    if (
      (section >= 1 || boss) &&
      (beat === 2 || beat === 3 || beat === 10 || beat === 11 || (id === "menu" && beat === 4))
    ) {
      const shellIdx = (toneIdx + (section === 3 ? 2 : 1)) % chord.length;
      tone(midiOf(chord[shellIdx], compLift), Math.min(0.42, stepSec * 2.8), theme.comp, compVol * 0.72, {
        attack: 0.014,
        lp: 1950,
        pan: beat <= 4 ? 0.2 : -0.2,
        rev: 0.16,
        dest: engine.pump,
      });
    }
  }

  // --------------------------------------------------------------------------
  // 3. AUTHORED 4-BAR DIATONIC MELODY & CALL-AND-RESPONSE COUNTER VOICE
  // --------------------------------------------------------------------------
  const melBars = useB ? theme.melB : theme.melA;
  const barNotes = melBars[barInPhrase];
  const melLift = 12;
  const noteHit = barNotes.find(([s]) => s === beat);
  if (noteHit) {
    const [, deg, durBeats, accent] = noteHit;
    const leadMidi = midiOf(deg, melLift);
    const softLead = theme.lead === "brass" || theme.lead === "reed";
    const dur = Math.min(1.05, durBeats * stepSec * 2.6);
    const vol = (boss ? 0.072 : menu ? 0.048 : 0.056) * (accent ? 1.12 : 0.94);
    tone(leadMidi, dur, theme.lead, vol, {
      attack: softLead ? 0.024 : 0.008,
      hold: softLead ? dur * 0.22 : 0,
      lp: softLead ? 2600 : 3800,
      pan: useB ? 0.12 : -0.12,
      rev: 0.18,
      dest: engine.delay,
    });
  }

  // Gentle stereo harmonic answer shimmer on phrase offbeats (widens the soundstage & gives A1/A2/B1/B2 real arc)
  if (engine.bloom !== false && !noteHit && (beat === 6 || beat === 10 || beat === 14)) {
    const playBloom = beat === 14 || (barInPhrase % 2 === 1 && beat === 10) || (section >= 1 && beat === 6);
    if (playBloom) {
      const ansDeg = beat === 6 ? chord[1] : beat === 10 ? chord[2] : chord[0] + 7;
      const ansOct = section === 3 && beat === 14 ? 24 : 12;
      const bowBoost = theme.answer === "bow" ? 1.45 : 1;
      const ansVol = (boss ? 0.038 : menu ? 0.026 : 0.044) * bowBoost * (section >= 1 ? 1.08 : 0.92);
      tone(midiOf(ansDeg, ansOct), Math.min(0.58, stepSec * 4.0), theme.answer, ansVol, {
        attack: 0.016,
        lp: 3200,
        pan: beat === 10 ? -0.44 : beat === 14 ? 0.44 : barInPhrase % 2 === 0 ? -0.38 : 0.38,
        rev: 0.24,
        dest: engine.delay,
        bloom: true,
      });
    }
  }
  // Section B2 (final 4-bar turnaround): warm rising cadence ornament into Bar 0
  if (!menu && section === 3 && barInPhrase === 3 && (beat === 12 || beat === 14)) {
    const turnDeg = beat === 12 ? chord[1] : chord[2];
    tone(midiOf(turnDeg, 12), Math.min(0.32, stepSec * 2.4), theme.answer, boss ? 0.038 : 0.03, {
      attack: 0.012,
      lp: 3000,
      pan: beat === 12 ? -0.2 : 0.2,
      rev: 0.2,
      dest: engine.delay,
    });
  }

  // --------------------------------------------------------------------------
  // 4. STEADY ACOUSTIC GROOVE (Fight & Menu) + SIX SIGNATURE BOSS GROOVES
  // --------------------------------------------------------------------------
  if (!boss) {
    const g = theme.groove;
    const gMul = menu ? 0.85 : 0.78 + energy * 0.35;
    for (const [s, kit, vol] of g.low) {
      if (beat === s) {
        perc(kit, vol * gMul, 0.22, { f: 340, to: 110, q: 0.9, color: "pink" });
        if (!menu && s === 0) engine.pumpDip?.(at, 0.14);
      }
    }
    for (const [s, kit, vol] of g.mid) {
      if (beat === s && (active || menu || s === 4 || s === 12)) {
        perc(kit, vol * gMul, 0.14, { f: 1800, type: "bandpass", q: 1.2, color: "pink" });
      }
    }
    for (const [s, kit, vol] of g.high) {
      if (beat === s && (hot || s % 4 === 2)) {
        perc(kit, vol * gMul, 0.09, { f: 3200, type: "bandpass", q: 1.4, color: "pink" });
      }
    }
    return;
  }

  // Guardian Boss Driving Grooves (distinct meter & acoustic percussion per Guardian)
  const bossKick = (f, vol = 0.2, dur = 0.24) => {
    engine.tone(f, dur, "sine", vol * 0.78, { at, to: f * 0.54, dest: engine.mus });
    perc("kick", vol * 0.52, 0.18, { f: 420, to: 130, q: 1.0, color: "pink" });
    engine.pumpDip?.(at, 0.24);
  };

  if (id === "lanternYard") {
    // Bell Keeper: 6/8 carillon toll (seamless across 384 steps)
    const toll = step % 6;
    if (toll === 0) {
      bossKick(92, 0.22, 0.26);
      tone(midiOf(chord[0], 12), 0.34, "brass", 0.068, { attack: 0.014, lp: 2400, pan: -0.2, rev: 0.18 });
    } else if (toll === 3) {
      perc("rim", 0.072 * energy, 0.12, { f: 2200, type: "bandpass", q: 1.2, color: "pink" });
      perc("tamb", 0.048 * energy, 0.1, { f: 3400, type: "bandpass", q: 1.4, color: "pink" });
    } else if (engine.heat >= 1 && (toll === 2 || toll === 5)) {
      tone(midiOf(chord[toll === 2 ? 1 : 2], 12), 0.16, "kalimba", 0.042, {
        lp: 2600,
        pan: toll === 2 ? -0.26 : 0.26,
        dest: engine.pump,
      });
    }
  } else if (id === "snowRidge") {
    // Ice Crystal: driving alpine pulse + crystalline 8th-note glockenspiel shimmer
    if (beat === 0 || beat === 8 || (engine.heat >= 1 && beat === 12)) bossKick(98, 0.2, 0.22);
    if (beat === 4 || beat === 12)
      perc("rim", 0.074 * energy, 0.12, { f: 2600, type: "bandpass", q: 1.4, color: "pink" });
    if (beat % 2 === 0) {
      const cDeg = chord[(beat >> 1) % chord.length];
      tone(midiOf(cDeg, 12), 0.18, "celesta", 0.042, {
        attack: 0.005,
        lp: 4200,
        pan: ((beat % 8) - 3.5) * 0.09,
        rev: 0.16,
        dest: engine.delay,
      });
    }
  } else if (id === "mossBog") {
    // Moss Queen: syncopated hand-drum bog groove + woody marimba fills
    if (beat === 0 || beat === 6 || beat === 10) bossKick(86, 0.22, 0.24);
    if (beat === 4 || beat === 12 || beat === 14)
      perc("conga", 0.08 * energy, 0.14, { f: 1400, type: "bandpass", q: 1.1, color: "pink" });
    if (beat === 2 || beat === 8 || (engine.heat >= 1 && beat === 11)) {
      perc("claves", 0.052 * energy, 0.09, { f: 2800, type: "bandpass", q: 1.5, color: "pink" });
    }
  } else if (id === "starHall") {
    // Star Heart: 3/4 astral waltz (12-step cycle, seamless across 384 steps!)
    const waltz = step % 12;
    if (waltz === 0) {
      bossKick(88, 0.22, 0.28);
      tone(midiOf(chord[0], 0), 0.44, "bow", 0.06, { attack: 0.03, lp: 1100, dest: engine.pump });
    } else if (waltz === 4 || waltz === 8) {
      perc("rim", 0.055 * energy, 0.1, { f: 2200, type: "bandpass", q: 1.3, color: "pink" });
      tone(midiOf(chord[waltz === 4 ? 1 : 2], 12), 0.3, "harp", 0.056, {
        attack: 0.008,
        lp: 3200,
        pan: waltz === 4 ? -0.26 : 0.26,
        rev: 0.22,
        dest: engine.delay,
      });
    } else if (engine.heat >= 1 && (waltz === 2 || waltz === 10)) {
      tone(midiOf(chord[waltz === 2 ? 2 : 1], 12), 0.2, "celesta", 0.036, {
        attack: 0.006,
        lp: 3800,
        pan: waltz === 2 ? 0.24 : -0.24,
        dest: engine.delay,
      });
    }
  } else if (id === "emberHill") {
    // Ember King: heavy forge stomp + real blacksmith anvil backbeat
    if (beat === 0 || beat === 10 || (engine.heat >= 1 && beat === 6)) bossKick(76, 0.25, 0.3);
    if (beat === 4 || beat === 12) {
      perc("conga", 0.082 * energy, 0.15, { f: 1600, type: "bandpass", q: 1.0, color: "pink" });
      perc("anvil", 0.054 * energy, 0.22, { f: 2400, type: "bandpass", q: 1.2, color: "pink" });
    }
    if (beat % 4 === 2) perc("shaker", 0.038 * energy, 0.09, { f: 3400, type: "bandpass", q: 1.4, color: "pink" });
  } else {
    // Sand Dragon: driving 3+3+2 desert darbuka & tambourine caravan gallop
    if (beat === 0 || beat === 6 || beat === 8) bossKick(94, 0.22, 0.22);
    if (beat === 3 || beat === 11 || beat === 14) {
      perc("conga", 0.078 * energy, 0.13, { f: 1900, type: "bandpass", q: 1.2, color: "pink" });
    }
    if (beat % 4 === 2) perc("tamb", 0.024 * energy, 0.09, { f: 3400, type: "bandpass", q: 1.5, color: "pink" });
    if (engine.heat >= 1 && (beat === 2 || beat === 10)) {
      tone(midiOf(chord[beat === 2 ? 1 : 2], 12), 0.18, "harp", 0.044, {
        attack: 0.008,
        lp: 3200,
        pan: beat === 2 ? -0.26 : 0.26,
        dest: engine.pump,
      });
    }
  }

  // Enraged Boss Phase (heat >= 2): bright crystalline rhythmic pulse on top
  if (engine.heat >= 2 && beat % 4 === 2) {
    tone(midiOf(chord[(beat >> 2) % chord.length], 24), 0.22, "celesta", 0.032, {
      attack: 0.006,
      lp: 4000,
      dest: engine.delay,
      rev: 0.16,
    });
  }
}

export function scoreBed({ osc, loop, filt, lfo, level, pad, root, barRate, boss }, biome) {
  const [air, drift, motion] = themeFor(biome).bed;
  const strings = pad && pad(root * 0.5, boss ? 0.19 : 0.14);
  if (strings) {
    lfo(boss ? barRate * 1.5 : drift, boss ? 0.038 : 0.025, strings.gain);
    return;
  }
  const breath = filt("bandpass", air, 2.1, loop(0.7, "pink"));
  lfo(motion, air * 0.22, breath.frequency);
  level(biome === "sunDunes" && !boss ? filt("lowpass", 440, 0.707, breath) : breath, 0.035);
  const floor = level(osc("sine", root * 0.5), boss ? 0.04 : 0.028);
  lfo(boss ? barRate * 2 : drift, 0.012, floor.gain);
  const fifth = level(osc("sine", root * 1.498), 0.018);
  lfo(motion * 0.71, 0.007, fifth.gain);
}

// Warm, consonant adventure chords on boss arrival (open 5th + major 9th) and victory resolve (warm major triad)
function change(e, biome, at, resolve) {
  const origin = scoreOrigin(biome);
  const intervals = resolve ? [1, 1.25, 1.498, 2] : [0.5, 0.749, 1, 1.498, 2.245];
  for (const [index, ratio] of intervals.entries()) {
    const wave = index === 0 ? "bow" : resolve ? "harp" : index < 3 ? "brass" : "celesta";
    e.tone(origin * ratio, 1.15 + index * 0.14, wave, 0.115 / (1 + index * 0.28), {
      at: at + index * 0.062,
      dest: e.stings,
      attack: 0.028,
      hold: 0.16,
      lp: 3200,
      rev: 0.28,
      pan: (index - 1.5) * 0.24,
    });
  }
}
export const musicImpact = (e, biome, at) => change(e, biome, at, false);
export const musicResolve = (e, biome, at) => change(e, biome, at, true);
