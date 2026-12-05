// Charms: the embroidered patches stitched onto a card's corner. Each card holds up to two.
// The duel rules (src/rules/duel.js) read these ids; the text is what the card and its tooltip show.
// thread: the colour of the stitching on the card face (src/table/card-face.js)
// home: the land whose sewing stops offer this thread more often ("neutral": every land alike)
export const CHARMS = {
  lamplighter: {
    name: "Lamplighter",
    text: "When played, lights the lamp in its lane.",
    thread: 0xffc25a,
    home: "neutral",
  },
  glowing: { name: "Glowing", text: "Gives +1 Glow each dawn while it lives.", thread: 0xffe08a, home: "neutral" },
  sunlit: { name: "Sunlit", text: "+1 strike by day.", thread: 0xf6b73c, home: "blossomMeadow" },
  moonlit: { name: "Moonlit", text: "+1 strike by night.", thread: 0xa9b8ff, home: "snowRidge" },
  swarm: {
    name: "Swarm",
    text: "+1 strike for each other card of its kin on its row.",
    thread: 0xf2b632,
    home: "blossomMeadow",
  },
  pollen: {
    name: "Pollen",
    text: "When struck, deals 1 to the creatures beside its attacker.",
    thread: 0xffd84a,
    home: "blossomMeadow",
  },
  thorny: { name: "Thorny", text: "Whatever strikes it takes 1 back.", thread: 0x7aa04a, home: "blossomMeadow" },
  frostbite: {
    name: "Frostbite",
    text: "The creature it hits skips its next strike.",
    thread: 0x9ad8ff,
    home: "snowRidge",
  },
  snowcoat: {
    name: "Snowcoat",
    text: "The first hit it takes each turn deals nothing.",
    thread: 0xeaf4ff,
    home: "snowRidge",
  },
  glide: {
    name: "Glide",
    text: "After it strikes, slides one lane right if that slot is free.",
    thread: 0xbfe6ff,
    home: "snowRidge",
  },
  shyLight: {
    name: "Shy Light",
    text: "At night, while its lamp is dark, no effect can target it.",
    thread: 0x8ad0a0,
    home: "snowRidge",
  },
  sprouting: {
    name: "Sprouting",
    text: "When it falls, leaves a 0/1 Sprout in its slot.",
    thread: 0x6cc05a,
    home: "blossomMeadow",
  },
  mend: {
    name: "Mend",
    text: "Each dawn, heals the creatures beside it by 1.",
    thread: 0xff9ab0,
    home: "blossomMeadow",
  },
  kindled: {
    name: "Kindled",
    text: "+1 strike for each dark lamp on the Keeper's side.",
    thread: 0xff7a3a,
    home: "snowRidge",
  },
  smoulder: { name: "Smoulder", text: "Its hits leave Burn: 1 damage each dusk.", thread: 0xff5a2a, home: "neutral" },
  emberHeart: {
    name: "Ember Heart",
    text: "When it falls, relights one of your dark lamps.",
    thread: 0xffa040,
    home: "neutral",
  },
  buried: {
    name: "Buried",
    text: "Played face down. Flips up at the next dawn with +1/+1.",
    thread: 0xc8a070,
    home: "blossomMeadow",
  },
  mirage: { name: "Mirage", text: "The first strike against it each duel misses.", thread: 0xffe6a0, home: "neutral" },
  stargazer: {
    name: "Stargazer",
    text: "When played, look at your next 3 cards and put the best on top.",
    thread: 0xc8b8ff,
    home: "snowRidge",
  },
  echo: {
    name: "Echo",
    text: "Each nightfall, a faded 1/1 copy appears in a free slot beside it.",
    thread: 0xb0a0ff,
    home: "neutral",
  },
};
