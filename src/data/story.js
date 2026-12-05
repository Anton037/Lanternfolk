// The storybook: Riftline's fairytale frame. Short pages, one or two sentences each, read at the start of the
// first run (prologue), between areas (the fallen Guardian and the land ahead), after the last Guardian
// (ending) and in the Journal's Story tab. Every page is skippable and none hides gameplay information.
//
// The tale: six lands once shared one sky, each with a lantern kept by its Guardian. A star fell and tore the
// sky open; rift-light woke the Guardians wild. The Lantern Keeper carries the last steady flame along the tear
// (the rift line), calms each Guardian and rekindles its lantern. At the Star Heart the tear closes into a line
// of lanterns across the sky that joins the six lands again: the Riftline.

export const PROLOGUE = [
  {
    id: "prologue_1",
    art: "lands",
    text: "Long ago, six little lands shared one sky, and in each of them a great lantern burned, tended by a Guardian.",
  },
  {
    id: "prologue_2",
    art: "fall",
    text: "Then a star fell. It tore the sky from end to end, and rift-light poured down until every Guardian woke wild and the lanterns went cold.",
  },
  {
    id: "prologue_3",
    art: "keeper",
    text: "You are the Lantern Keeper, and yours is the last steady flame. Follow the tear, calm each Guardian, and carry the light home.",
  },
];

// One page for each land when the Keeper arrives there, shown on the expedition map.
export const ARRIVAL = {
  stormCourt:
    "Thunder rolls over the old court. Its bells ring by themselves, and on the high throne the Warden is waiting for the storm to answer.",
  blossomMeadow:
    "The orchard is in full spring bloom, yet the bees hum uneasily, and somewhere among the blossom trees the great Stag is stamping.",
  snowRidge: "The ridge lies hushed under new snow. Something cold and crystal-bright is listening from the glacier.",
  mossBog: "Fireflies drift over the drowned grove, and the bog breathes slow and green around its sleeping Queen.",
  emberHill: "The great forge has run too hot for too long. Every hammer on the hill now beats for the Ember King.",
  sunDunes: "Glass glitters on the dunes where the sand has melted. Far below, something old turns in its sleep.",
  starHall: "Here the star came down. The hall is full of falling light, and at its centre the Star Heart still beats.",
};

// After each Guardian falls: what the Keeper sees as the land's lantern is rekindled.
export const GUARDIAN_FALLEN = {
  stormWarden:
    "The Storm Warden lowers its staff. The clouds over the court break open, the bells fall quiet, and the court's lantern takes your flame.",
  blossomStag:
    "The Blossom Stag bows its flowering crown. The bees settle, the windmill turns easy, and the meadow's lantern takes your flame.",
  iceCrystal:
    "The Ice Crystal's glow softens to a gentle blue. The ridge sighs, and its lantern lights up like dawn on snow.",
  mossQueen:
    "The Moss Queen sinks back into her grove, humming. A thousand fireflies carry the light to the bog's lantern.",
  emberKing:
    "The Ember King's fire settles to a kindly glow. The forge rests, and its lantern burns warm instead of wild.",
  sandDragon:
    "The Sand Dragon curls up beneath the dunes to dream. The glass lantern on the high dune catches the sun again.",
  starHeart: "The Star Heart's beat slows to the rhythm of your flame, and the torn sky begins to close.",
};

// After the final Guardian: the ending, then the credits.
export const ENDING = [
  {
    id: "ending_1",
    art: "close",
    text: "Lantern by lantern the tear knits shut, until all that is left of it is a line of little lights across the sky.",
  },
  {
    id: "ending_2",
    art: "riftline",
    text: "The six lands can see each other's lanterns now. People begin to call that line of light the Riftline.",
  },
  {
    id: "ending_3",
    art: "camp",
    text: "And the Keeper walks home to the camp at the edge of the world, where a warm fire has been waiting all along.",
  },
];

// One extra closing line for an expedition won on each Hard level, so climbing the ladder adds to the tale.
export const HARD_EPILOGUE = [
  "",
  "The Guardians remember who calmed them, and the lanterns burn a little brighter for it.",
  "Travellers start to follow the Riftline from land to land, and none of them get lost.",
  "In Blossom Meadow they hang a lantern in every orchard tree on the night the Keeper came home.",
  "Even the Sand Dragon dreams of the Keeper now, and in its dreams it is smiling.",
  "Some say a new star was hung in the sky that night, and that it looks just like a lantern.",
];

// Endless begins beyond the last star.
export const ENDLESS_LINE = "Yet past the last star the rift still whispers. The Keeper trims the wick and walks on.";

export const CREDITS = [
  ["A game by", "Anton037"],
  ["Instruments", "VSCO-2 Community Edition (CC0)"],
  ["Sounds", "Kenney, OpenGameArt contributors (CC0)"],
  ["Textures", "Poly Haven (CC0)"],
  ["Type", "Baskervville and Instrument Sans (OFL)"],
];

// Every page the Journal can show once it has been read, in the order of the tale.
export function storyPages() {
  const pages = PROLOGUE.map((p) => ({ ...p, group: "Prologue" }));
  for (const [id, text] of Object.entries(GUARDIAN_FALLEN))
    pages.push({ id: `fallen_${id}`, art: `guardian:${id}`, text, group: "The Guardians" });
  for (const p of ENDING) pages.push({ ...p, group: "Ending" });
  return pages;
}
