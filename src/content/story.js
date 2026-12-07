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
    text: "Drag a card to one of your lanes. Your folk strike the lane straight ahead. Leave a lane open and the Wayfarer's folk strike through it to your lamp.",
  },
  first_turn: {
    speaker: "moth",
    text: "Once a turn you may also tend the table: relight a lamp, swap two of your folk, or tuck a card for a fresh one. When you are done, tap your lantern. The Wayfarer's shadow puppets show what comes next.",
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
    text: "The Ice Crystal settles into the chair with a sound like a frozen lake. Frost spreads across the table, and when night falls its cold bites deeper.",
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

// hint: what the Almanac says about an ending the Keeper has not found yet
export const ENDINGS = {
  dawn: { title: "First Light", line: "ending_dawn", hint: "Perhaps if every lantern burned again…" },
  keeper: { title: "The Keeper's Lantern", line: "ending_keeper", hint: "Perhaps if you kept every flame…" },
  hush: { title: "The Long Hush", line: "ending_hush", hint: "Perhaps if the light were shared unevenly…" },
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
  {
    id: "tale_scarecrow",
    land: "blossomMeadow",
    title: "The lonely scarecrow",
    text: "A scarecrow in a poppy field has lost its hat to the wind. Crows mutter along its arms.",
    options: [
      {
        label: "Find its hat",
        result: "Under the hedge you find the hat, with a hedgehog asleep inside it. It comes along, hat and all.",
        give: { card: "hedgehog" },
      },
      {
        label: "Shoo the crows",
        result: "The crows scatter and drop what they stole: a bramble-green thread.",
        give: { thread: "thorny" },
      },
    ],
  },
  {
    id: "tale_wishingWell",
    land: "blossomMeadow",
    title: "The wishing well",
    text: "An old well stands in the long grass. Its bucket is full of dandelion seeds instead of water.",
    options: [
      {
        label: "Make a wish (lose 1 Hearth)",
        result:
          "The seeds lift and swirl around you. One settles on your satchel and stays, and a green thread with it.",
        give: { card: "dandelionPuff", thread: "sprouting", hearth: -1 },
      },
      {
        label: "Drink from the trough",
        result: "Cold, sweet water. You feel steadier for it.",
        give: { hearth: 2 },
      },
    ],
  },
  {
    id: "tale_mothLesson",
    land: "blossomMeadow",
    title: "Old Moth's lesson",
    text: "Old Moth lands on the rim of your lantern and asks you to sit a while in the quiet.",
    options: [
      {
        label: "Listen to its story",
        result:
          "It tells you of the night the star fell. You understand the Hush a little better, and it gives you a rose thread.",
        give: { thread: "mend" },
      },
      {
        label: "Ask for a song",
        result: "Old Moth hums an old lantern tune. Fireflies gather to listen and leave a few Glimmers behind.",
        give: { glimmers: 5 },
      },
    ],
  },
  {
    id: "tale_iceFishers",
    land: "snowRidge",
    title: "The ice fishers",
    text: "Two penguins sit by a hole in the ice, arguing over one very small fish.",
    options: [
      {
        label: "Settle the argument",
        result: "You cut the fish in two. Both penguins are scandalised, but one waddles after you anyway.",
        give: { card: "sleddingPenguin" },
      },
      {
        label: "Fish with them",
        result: "You catch nothing at all, except a pouch of frozen Glimmers someone lost long ago.",
        give: { glimmers: 5 },
      },
    ],
  },
  {
    id: "tale_avalanche",
    land: "snowRidge",
    title: "A rumble on the pass",
    text: "Snow shudders on the slope above you. The path ahead is narrow and the light is going.",
    options: [
      {
        label: "Run for it (lose 2 Hearth)",
        result: "You make it, breathless. In the drift behind you something glitters: a thread of hard frost.",
        give: { thread: "frostbite", hearth: -2 },
      },
      {
        label: "Wait in a cave",
        result: "The snow thunders past. A snow hare shares the cave with you and decides it likes you.",
        give: { card: "snowHare" },
      },
    ],
  },
  {
    id: "tale_lanternPost",
    land: "snowRidge",
    title: "The frozen lantern post",
    text: "A lantern post on the pass, its glass rimed with ice, the flame inside barely alive.",
    options: [
      {
        label: "Warm it with your hands (lose 1 Hearth)",
        result:
          "The flame steadies, and travellers will find their way tonight. A little snow lantern lights up beside it and follows you.",
        give: { card: "snowLantern", hearth: -1 },
      },
      {
        label: "Take its last ember",
        result: "The ember warms you right through. Behind you the post goes dark.",
        give: { hearth: 3 },
      },
    ],
  },
];
