// Every line the game tells, with a stable id so a narrator voice can be recorded for it later.
// speaker: "moth" (Old Moth, the bookbinder moth who keeps the storybook), "wayfarer" (it never speaks
// aloud: its lines are written on slips of paper it slides across the table), or "book" (the storybook).
export const LINES = {
  intro_1: {
    speaker: "book",
    text: "A star fell over the six lands, and where it shattered a quiet dark spread: the Hush. It puts lights out.",
  },
  intro_2: {
    speaker: "book",
    text: "The Guardians of the lands woke wild and afraid. The Keeper took up a lantern and set out to calm them.",
  },
  intro_3: {
    speaker: "moth",
    text: "Sit, Keeper. In every land a traveller waits at a table. It deals the land's folk. You deal yours. Light against the Hush.",
  },
  intro_4: {
    speaker: "moth",
    text: "Keep your lamps lit: they are your shield and your Glow. And mind your Hearth. It does not grow back on its own.",
  },

  land_blossomMeadow: {
    speaker: "book",
    text: "Blossom Meadow. Orchard paths, humming hives, and a Stag whose antlers have burst into wild bloom.",
  },
  land_snowRidge: {
    speaker: "book",
    text: "Snow Ridge. Wind on the passes, sledges and old dens, and at the top a Crystal that froze its own heart.",
  },

  first_duel: {
    speaker: "moth",
    text: "Drag a card to one of your lanes. Your creatures strike straight ahead. An open lane lets their strikes through to your lamps.",
  },
  first_turn: {
    speaker: "moth",
    text: "When you are done, tap your lantern. The Wayfarer's shadow puppets show what comes next.",
  },

  moth_lamp_out: {
    speaker: "moth",
    text: "A dark lamp is less Glow at dawn. Tap it to relight it, if you can spare two.",
  },
  moth_night: {
    speaker: "moth",
    text: "Night already. Read your cards for the moon: those folk wake up now. The sun folk will wait for morning.",
  },
  moth_low_hearth: {
    speaker: "moth",
    text: "The Hearth is low, Keeper. A warm fire on the path ahead would do us good.",
  },

  slip_hello: {
    speaker: "wayfarer",
    text: "Good evening, Keeper. I deal for the land, you deal for the light. Shall we see who is braver?",
  },
  slip_snowRidge: {
    speaker: "wayfarer",
    text: "Mind your fingers. The folk up here are slow to warm, and they remember every slight.",
  },
  slip_hushed: {
    speaker: "wayfarer",
    text: "The Hush is listening to this one. I am sorry. I cannot deal it gently.",
  },
  slip_guardian: {
    speaker: "wayfarer",
    text: "This seat is not mine tonight. Be kind to it. It is only frightened.",
  },
  slip_won: { speaker: "wayfarer", text: "Well played. I will remember that move." },

  visitor_hello: { speaker: "moth", text: "A peddler of the road. They trade in folk and threads for Glimmers." },
  hearth_hello: {
    speaker: "moth",
    text: "A fire by the path. Rest a while, or tell a story and one of your folk will remember it.",
  },
  sewing_hello: { speaker: "moth", text: "My needle is ready. Choose a thread, then the card to sew it on." },
  pond_hello: {
    speaker: "moth",
    text: "The still pond shows you twice. Copy one card, or let one drift away for good.",
  },

  guardian_blossomStag_before: {
    speaker: "book",
    text: "The Blossom Stag lowers itself onto the bench across from you. Petals fall from its antlers onto the cloth.",
  },
  guardian_iceCrystal_before: {
    speaker: "book",
    text: "The Ice Crystal settles into the chair with a sound like a frozen lake. Frost spreads across the table.",
  },
  guardian_calmed: {
    speaker: "moth",
    text: "It is calm. Its flame is small and steady now. You may kindle its land's lantern with it, or take it with you.",
  },
  kindle_blossomStag: {
    speaker: "book",
    text: "The orchard lantern flares. Blossom drifts home on a warm wind, and the Stag walks back into the trees.",
  },
  take_blossomStag: {
    speaker: "book",
    text: "You cup the Stag's flame in your hands. The orchard stays dim, but your deck burns brighter.",
  },
  kindle_iceCrystal: {
    speaker: "book",
    text: "The ridge lantern catches. Snow glitters in the light and the passes open for travellers again.",
  },
  take_iceCrystal: {
    speaker: "book",
    text: "The cold flame fits in your palm and does not melt. The ridge keeps its long night.",
  },

  ending_dawn: {
    speaker: "book",
    text: "Both lanterns burn. The Hush draws back from the first page of the world, and morning reaches two lands. The tale goes on beyond the ridge.",
  },
  ending_keeper: {
    speaker: "book",
    text: "You carry two wild flames in one lantern. The lands stay dim, but nothing in them can put your light out. The tale goes on, warmer in your hands.",
  },
  ending_hush: {
    speaker: "book",
    text: "One land lit, one left dark. The Hush settles softly between them, and the Keeper walks on along the edge of the light.",
  },
  pause: {
    speaker: "book",
    text: "The lantern gutters. Old Moth closes the book gently. The tale pauses here, and waits for you.",
  },
  next_page: {
    speaker: "moth",
    text: "That is the end of the first page. Four more lands wait in the book, and they are still being written.",
  },
};

export const ENDINGS = {
  dawn: { title: "First Light", line: "ending_dawn" },
  keeper: { title: "The Keeper's Lantern", line: "ending_keeper" },
  hush: { title: "The Long Hush", line: "ending_hush" },
};
export function endingFor(flames) {
  const v = Object.values(flames);
  if (v.length && v.every((x) => x === "kindle")) return "dawn";
  if (v.length && v.every((x) => x === "take")) return "keeper";
  return "hush";
}

export const TALES = [
  {
    id: "tale_lostFawn",
    land: "blossomMeadow",
    title: "A fawn alone",
    text: "A fawn stands shivering among fallen petals. Its mother is nowhere to be seen.",
    options: [
      { label: "Wrap it in your scarf", result: "It follows you, warm and grateful.", give: { card: "fawn" } },
      {
        label: "Leave it a little Glow",
        result: "It finds its way home by your light. Somewhere, a doe watches you go.",
        give: { glimmers: 4 },
      },
    ],
  },
  {
    id: "tale_beekeeper",
    land: "blossomMeadow",
    title: "The beekeeper's hives",
    text: "An old beekeeper is dozing beside her hives. One hive hums angrily, its lid askew.",
    options: [
      {
        label: "Fix the lid (lose 1 Hearth)",
        result: "Stung twice, but the bees settle. One stays with you.",
        give: { card: "hiveMother", hearth: -1 },
      },
      {
        label: "Let her sleep",
        result: "You tiptoe away. The honey smell follows you a long while.",
        give: { hearth: 1 },
      },
    ],
  },
  {
    id: "tale_snowedIn",
    land: "snowRidge",
    title: "Snowed in",
    text: "A mountain goat has wedged itself between two drifts and bleats at you, very offended.",
    options: [
      {
        label: "Dig it out",
        result: "It shakes the snow off right onto you, then trots along behind.",
        give: { card: "mountainGoat" },
      },
      {
        label: "Take the long way round",
        result: "The long way has a frozen waterfall full of Glimmers.",
        give: { glimmers: 6 },
      },
    ],
  },
  {
    id: "tale_yetiSong",
    land: "snowRidge",
    title: "A song in the cave",
    text: "From a cave comes a low, sad song. Inside, an old yeti hums to a dying fire.",
    options: [
      {
        label: "Share your lantern (lose 2 Hearth)",
        result: "The fire takes again. The yeti gives you a thread spun from its own white fur.",
        give: { thread: "snowcoat", hearth: -2 },
      },
      {
        label: "Sing along",
        result: "Your voice cracks on the high note. The yeti laughs, and you both feel warmer.",
        give: { hearth: 2 },
      },
    ],
  },
];
