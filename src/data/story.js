// The storybook: Riftline's fairytale frame. Short pages, one or two sentences each, read at the start of the
// first run (prologue), between areas (the fallen Guardian and the land ahead), after the last Guardian
// (ending) and in the Journal's Story tab. Every page is skippable and none hides gameplay information.
//
// The tale: six lands once shared one sky, each with a lantern kept by its Guardian. A star fell and tore the
// sky open; rift-light woke the Guardians wild. The Lantern Keeper carries the last steady flame along the tear
// (the rift line), calms each Guardian and rekindles its lantern. At the Star Heart the tear closes into a line
// of lanterns across the sky that joins the six lands again: the Riftline.
import { ENDINGS, GUARDIAN_TAKEN } from "./road.js";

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

// The moment a Guardian is calmed, before the Keeper decides what to do with its flame (data/road.js)
export const GUARDIAN_CALMED = {
  blossomStag:
    "The Blossom Stag sinks into the clover, calm at last. Its flame flickers in the cold lantern beside it, waiting for a hand.",
  iceCrystal: "The Ice Crystal stops spinning and hangs still. Its cold blue flame trembles, there for the taking.",
  mossQueen: "The Moss Queen curls into her roots and listens. Her green flame drifts toward you like a question.",
  emberKing: "The Ember King lays down his hammer. His fire pulses in the cold forge lantern, wild and warm.",
  sandDragon: "The Sand Dragon lowers its great head onto the dune. A spark of sunfire glows between its teeth.",
  starHeart:
    "The Star Heart beats slow and quiet in your hands. The last flame of the sky, and only you can choose where it goes.",
};

// After the final Guardian: one of three endings (data/road.js ENDINGS), then the credits.
export { ENDINGS } from "./road.js";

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
    pages.push({ id: `fallen_${id}`, art: `guardian:${id}`, text, group: "Lanterns rekindled" });
  for (const [id, text] of Object.entries(GUARDIAN_TAKEN))
    if (id !== "starHeart") pages.push({ id: `taken_${id}`, art: `guardian:${id}:dim`, text, group: "Flames taken" });
  for (const ending of Object.values(ENDINGS))
    for (const p of ending.pages) pages.push({ ...p, group: `Ending: ${ending.name}` });
  return pages;
}
