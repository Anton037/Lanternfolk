// Multi-sampled CC0 acoustic instrument & chamber percussion regions in public/audio/instruments.mp3.
// Rebuild with tools/build-instruments.py.
export const INSTRUMENT_CLIPS = {
  harp: [
    { start: 0.04, duration: 1.399977, rootHz: 130.81 },
    { start: 1.519977, duration: 1.35, rootHz: 293.66 },
    { start: 2.949977, duration: 1.25, rootHz: 523.25 },
  ],
  marimba: [
    { start: 4.279977, duration: 1.1, rootHz: 130.81 },
    { start: 5.459977, duration: 1.0, rootHz: 349.23 },
    { start: 6.539977, duration: 0.9, rootHz: 523.25 },
    { start: 7.519977, duration: 0.85, rootHz: 783.99 },
  ],
  celesta: [
    { start: 8.449977, duration: 1.25, rootHz: 783.99 },
    { start: 9.779977, duration: 1.2, rootHz: 1046.5 },
    { start: 11.059977, duration: 1.1, rootHz: 1567.98 },
  ],
  kalimba: [
    { start: 12.239977, duration: 0.85, rootHz: 392.0 },
    { start: 13.169977, duration: 0.8, rootHz: 523.25 },
    { start: 14.049977, duration: 0.75, rootHz: 1046.5 },
  ],
  ceramic: [
    { start: 14.879977, duration: 1.35, rootHz: 130.81 },
    { start: 16.309977, duration: 1.3, rootHz: 261.63 },
    { start: 17.689977, duration: 1.2, rootHz: 523.25 },
  ],
  brass: [
    { start: 18.969977, duration: 1.45, rootHz: 146.83 },
    { start: 20.499977, duration: 1.45, rootHz: 261.63 },
    { start: 22.029977, duration: 1.399977, rootHz: 587.33 },
  ],
  bow: [
    { start: 23.509955, duration: 1.55, rootHz: 98.0 },
    { start: 25.139955, duration: 1.55, rootHz: 174.61 },
    { start: 26.769955, duration: 1.5, rootHz: 293.66 },
    { start: 28.349955, duration: 1.45, rootHz: 523.25 },
  ],
  reed: [
    { start: 29.879955, duration: 1.45, rootHz: 293.66 },
    { start: 31.409955, duration: 1.399977, rootHz: 523.25 },
    { start: 32.889932, duration: 1.3, rootHz: 1046.5 },
  ],
  bass: [
    { start: 34.269932, duration: 0.95, rootHz: 65.41 },
    { start: 35.299932, duration: 0.95, rootHz: 73.42 },
    { start: 36.329932, duration: 0.85, rootHz: 138.59 },
  ],
  flute: [
    { start: 37.259932, duration: 1.399977, rootHz: 523.25 },
    { start: 38.739909, duration: 1.35, rootHz: 1046.5 },
    { start: 40.169909, duration: 1.2, rootHz: 2093.0 },
  ],
  oboe: [
    { start: 41.449909, duration: 1.399977, rootHz: 466.16 },
    { start: 42.929887, duration: 1.399977, rootHz: 587.33 },
    { start: 44.409864, duration: 1.3, rootHz: 1174.66 },
  ],
  bassoon: [
    { start: 45.789864, duration: 1.399977, rootHz: 130.81 },
    { start: 47.269841, duration: 1.399977, rootHz: 261.63 },
    { start: 48.749819, duration: 1.3, rootHz: 523.25 },
  ],
  trumpet: [
    { start: 50.129819, duration: 1.399977, rootHz: 261.63 },
    { start: 51.609796, duration: 1.399977, rootHz: 392.0 },
    { start: 53.089773, duration: 1.35, rootHz: 587.33 },
    { start: 54.519773, duration: 1.3, rootHz: 1046.5 },
  ],
  tuba: [
    { start: 55.899773, duration: 1.45, rootHz: 146.83 },
    { start: 57.429773, duration: 1.45, rootHz: 174.61 },
    { start: 58.959773, duration: 1.399977, rootHz: 293.66 },
  ],
  violin: [
    { start: 60.439751, duration: 1.45, rootHz: 196.0 },
    { start: 61.969751, duration: 1.399977, rootHz: 523.25 },
    { start: 63.449728, duration: 1.35, rootHz: 880.0 },
  ],
  pizz: [
    { start: 64.879728, duration: 0.699977, rootHz: 261.63 },
    { start: 65.659705, duration: 0.65, rootHz: 493.88 },
  ],
};

export const PERCUSSION_CLIPS = {
  kick: { start: 66.389705, duration: 0.5 },
  bdrum: { start: 66.969705, duration: 0.42 },
  tumba: { start: 67.469705, duration: 0.34 },
  conga: { start: 67.889705, duration: 0.3 },
  rim: { start: 68.269705, duration: 0.22 },
  shaker: { start: 68.569705, duration: 0.18 },
  claves: { start: 68.829705, duration: 0.2 },
  tamb: { start: 69.109705, duration: 0.28 },
  anvil: { start: 69.469705, duration: 0.45 },
  taiko: { start: 69.999705, duration: 0.699977 },
  taikoHand: { start: 70.779683, duration: 0.45 },
  gong: { start: 71.309683, duration: 1.8 },
  snare: { start: 73.189683, duration: 0.32 },
  bongo: { start: 73.589683, duration: 0.24 },
  logdrum: { start: 73.909683, duration: 0.3961 },
  swell: { start: 74.385782, duration: 2.2 },
  triangle: { start: 76.665782, duration: 0.9 },
  bells: { start: 77.645782, duration: 1.2 },
};
