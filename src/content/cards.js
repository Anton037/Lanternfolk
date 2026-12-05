// Every card in Lanternfolk 7.0: the Keeper's neutral folk, Blossom Meadow and Snow Ridge.
// cost: { glow: n } | { snuff: n } | { page: n }. strike/heart are the printed numbers.
// kin groups cards for Swarm. model names the 3D figure that stands on the card (src/table/figures.js).
// special names a one-off rule the duel engine knows (src/rules/duel.js SPECIALS).
// rarity: common | uncommon | rare (reward weights in cardChoices, src/journey/run.js)

const c = (id, name, land, cost, strike, heart, charms, model, extra = {}) => ({
  id,
  name,
  land,
  cost,
  strike,
  heart,
  charms,
  model,
  kin: extra.kin || null,
  special: extra.special || null,
  rarity: extra.rarity || "common",
  text: extra.text || "",
  token: !!extra.token,
  flame: !!extra.flame,
});
const G = (n) => ({ glow: n }),
  S = (n) => ({ snuff: n }),
  P = (n) => ({ page: n });

const LIST = [
  // ---------- the Keeper's folk (neutral) ----------
  c("lanternMoth", "Lantern Moth", "neutral", G(1), 1, 1, ["lamplighter"], "moth", {
    kin: "moth",
    text: "Drawn to every flame, and kind enough to share it.",
  }),
  c("glowWorm", "Glow-worm", "neutral", G(0), 0, 1, ["glowing"], "glowWorm", {
    text: "A small light, but a steady one.",
  }),
  c("fieldMouse", "Field Mouse", "neutral", G(1), 1, 2, [], "mouse", {
    kin: "mouse",
    text: "Brave beyond its whiskers.",
  }),
  c("hearthCat", "Hearth Cat", "neutral", G(2), 1, 3, ["lamplighter"], "cat", {
    text: "Sleeps by the lamps and keeps them lit.",
  }),
  c("wanderingFox", "Wandering Fox", "neutral", G(2), 2, 2, [], "fox", {
    kin: "fox",
    text: "Has walked every road twice.",
  }),
  c("pebbleGolem", "Pebble Golem", "neutral", G(2), 0, 5, [], "pebbleGolem", { text: "Patient as a riverbed." }),
  c("paperCrane", "Paper Crane", "neutral", P(1), 2, 1, [], "crane", { text: "Folded from a page of the storybook." }),
  c("burrowRabbit", "Burrow Rabbit", "neutral", G(1), 1, 1, ["buried"], "rabbit", {
    text: "Pops up where you least expect.",
  }),
  c("tinkerBadger", "Tinker Badger", "neutral", G(3), 2, 4, [], "badger", {
    rarity: "uncommon",
    text: "Mends lanterns, mends fences, mends hearts.",
  }),
  c("candleMouse", "Candle Mouse", "neutral", S(1), 2, 2, ["emberHeart"], "mouse", {
    kin: "mouse",
    rarity: "uncommon",
    text: "Carries a stub of candle wherever it goes.",
  }),
  c("lamplighterOwl", "Lamplighter Owl", "neutral", G(3), 2, 2, ["lamplighter", "moonlit"], "owl", {
    rarity: "uncommon",
    text: "Does its rounds when the moon is up.",
  }),
  c("weaverSpider", "Weaver Spider", "neutral", G(2), 1, 2, ["thorny"], "spider", {
    text: "Its webs catch dew and careless paws.",
  }),
  c("nightHeron", "Night Heron", "neutral", S(2), 3, 3, ["moonlit"], "heron", {
    rarity: "uncommon",
    text: "Stands so still the stars forget it.",
  }),
  c("storyBear", "Story Bear", "neutral", G(5), 4, 6, [], "bear", {
    rarity: "rare",
    text: "Knows the ending of every tale, and never spoils it.",
  }),
  c("inkSprite", "Ink Sprite", "neutral", P(0), 1, 1, ["glide"], "inkSprite", {
    text: "A blot that got up and walked.",
  }),

  // ---------- Blossom Meadow ----------
  c("bumbleBee", "Bumblebee", "blossomMeadow", G(1), 1, 1, ["swarm", "sunlit"], "bumbleBee", {
    kin: "bee",
    text: "Hums the same tune as the whole hive.",
  }),
  c("busyBee", "Busy Bee", "blossomMeadow", G(0), 1, 1, ["swarm"], "bumbleBee", {
    kin: "bee",
    text: "Never stops. Never sits.",
  }),
  c("hiveMother", "Hive Mother", "blossomMeadow", S(1), 0, 4, [], "hiveMother", {
    kin: "bee",
    special: "dawnBee",
    rarity: "uncommon",
    text: "Each dawn, adds a Busy Bee to your hand.",
  }),
  c("queenBee", "Queen Bee", "blossomMeadow", G(4), 2, 4, ["swarm", "glowing"], "queenBee", {
    kin: "bee",
    rarity: "rare",
    text: "The meadow bows when she passes.",
  }),
  c("hedgehog", "Hedgehog", "blossomMeadow", G(2), 1, 3, ["thorny"], "hedgehog", {
    kin: "hedge",
    text: "Curls up and dares you.",
  }),
  c("hedgehogElder", "Hedgehog Elder", "blossomMeadow", G(4), 2, 6, ["thorny"], "hedgehogElder", {
    kin: "hedge",
    rarity: "uncommon",
    text: "Its quills are grey but sharp as ever.",
  }),
  c("snapdragon", "Snapdragon", "blossomMeadow", G(2), 2, 2, ["pollen"], "snapdragon", {
    kin: "flower",
    text: "Snaps, then sneezes, then snaps again.",
  }),
  c("dandelionPuff", "Dandelion Puff", "blossomMeadow", P(1), 1, 1, ["pollen"], "dandelion", {
    kin: "flower",
    text: "Make a wish. It will make a mess.",
  }),
  c("orchardDoe", "Orchard Doe", "blossomMeadow", G(3), 2, 3, ["lamplighter"], "doe", {
    kin: "deer",
    text: "Wears lantern-blossom in her ears.",
  }),
  c("fawn", "Fawn", "blossomMeadow", G(1), 1, 2, ["sunlit"], "fawn", {
    kin: "deer",
    text: "Wobbly legs, brave heart.",
  }),
  c("blossomHart", "Blossom Hart", "blossomMeadow", S(3), 4, 4, ["sunlit", "thorny"], "hart", {
    kin: "deer",
    rarity: "rare",
    text: "The Stag's own kin, with briars in its crown.",
  }),
  c("acornLobber", "Acorn Lobber", "blossomMeadow", G(3), 3, 1, [], "acornLobber", {
    text: "An old stump with a very good arm.",
  }),
  c("ladybird", "Ladybird", "blossomMeadow", G(1), 1, 2, [], "ladybird", { text: "Seven spots, seven lucky days." }),
  c("meadowSnail", "Meadow Snail", "blossomMeadow", G(1), 0, 3, ["mend"], "snail", {
    text: "Leaves a silver trail of kindness.",
  }),
  c("butterfly", "Butterfly", "blossomMeadow", P(1), 2, 1, ["sunlit"], "butterfly", {
    text: "Here, then there, then gone.",
  }),
  c("moleGardener", "Mole Gardener", "blossomMeadow", G(2), 1, 2, ["buried"], "burrowMole", {
    text: "Plants bulbs upside down, on purpose.",
  }),
  c("sunflower", "Sunflower", "blossomMeadow", G(2), 0, 3, ["glowing", "sunlit"], "sunflower", {
    kin: "flower",
    text: "Turns to follow every light.",
  }),
  c("wildBoar", "Wild Boar", "blossomMeadow", G(3), 3, 3, [], "wildBoar", { text: "Charges first, apologises later." }),
  c("hiveBalloon", "Hive Balloon", "blossomMeadow", G(3), 1, 3, [], "hiveBalloon", {
    kin: "bee",
    special: "fallBees",
    rarity: "uncommon",
    text: "When it falls, two Busy Bees tumble out into your hand.",
  }),
  c("thistleKnight", "Thistle Knight", "blossomMeadow", S(2), 3, 2, ["thorny", "sunlit"], "thistleKnight", {
    rarity: "uncommon",
    text: "Sworn to the Stag, armoured in prickles.",
  }),

  // ---------- Snow Ridge ----------
  c("snowHare", "Snow Hare", "snowRidge", G(1), 1, 1, ["glide"], "hare", {
    text: "Leaves tracks that go everywhere at once.",
  }),
  c("frostSkater", "Frost Skater", "snowRidge", G(2), 2, 1, ["glide", "frostbite"], "frostSkater", {
    text: "Writes its name on the ice in long loops.",
  }),
  c("glacierTortoise", "Glacier Tortoise", "snowRidge", G(4), 1, 6, ["snowcoat"], "tortoise", {
    rarity: "uncommon",
    text: "Older than the ridge, and twice as stubborn.",
  }),
  c("ridgeOwl", "Ridge Owl", "snowRidge", S(2), 3, 2, ["moonlit", "frostbite"], "owl", {
    rarity: "uncommon",
    text: "Its hoot freezes puddles.",
  }),
  c("ermine", "Ermine", "snowRidge", G(1), 1, 2, ["snowcoat"], "ermine", { text: "White as the snow it hides in." }),
  c("frostFox", "Frost Fox", "snowRidge", G(2), 2, 2, ["moonlit"], "frostFox", {
    kin: "fox",
    text: "Its tail sweeps away its own tracks.",
  }),
  c("iceWisp", "Ice Wisp", "snowRidge", G(1), 1, 1, ["frostbite"], "iceWisp", {
    text: "A breath of winter with a mind of its own.",
  }),
  c("yetiCub", "Yeti Cub", "snowRidge", G(3), 2, 4, ["snowcoat"], "yeti", {
    kin: "yeti",
    text: "Loves snowball fights. Always wins.",
  }),
  c("oldYeti", "Old Yeti", "snowRidge", S(3), 4, 6, ["snowcoat"], "yeti", {
    kin: "yeti",
    rarity: "rare",
    text: "Sleeps for years, then wakes for a good game.",
  }),
  c("snowLantern", "Snow Lantern", "snowRidge", G(1), 0, 2, ["lamplighter", "glowing"], "snowLantern", {
    text: "A little lamp carved from packed snow.",
  }),
  c("sleddingPenguin", "Sledding Penguin", "snowRidge", P(1), 2, 1, ["glide"], "penguin", {
    text: "Has never once used its feet to stop.",
  }),
  c("crystalTower", "Crystal Tower", "snowRidge", G(3), 0, 5, [], "crystalTower", {
    special: "chill",
    rarity: "uncommon",
    text: "Each dusk, chills the creature across from it so it skips its next strike.",
  }),
  c("mountainGoat", "Mountain Goat", "snowRidge", G(2), 2, 3, [], "goat", { text: "Climbs the ridge for the view." }),
  c("snowyOwlet", "Snowy Owlet", "snowRidge", G(1), 1, 1, ["moonlit"], "owlet", { text: "Still learning to hoot." }),
  c("iceMoth", "Ice Moth", "snowRidge", P(2), 2, 2, ["moonlit", "glide"], "moth", {
    kin: "moth",
    text: "Its wings ring like tiny bells.",
  }),
  c("shieldGuard", "Shield Guard", "snowRidge", G(2), 1, 4, ["snowcoat"], "shieldGuard", {
    text: "Holds the pass. Always has.",
  }),
  c("icicleBat", "Icicle Bat", "snowRidge", S(1), 2, 1, ["moonlit", "frostbite"], "bat", {
    text: "Hangs where the icicles hang.",
  }),
  c("reindeer", "Reindeer", "snowRidge", G(4), 3, 4, ["lamplighter"], "reindeer", {
    kin: "deer",
    rarity: "uncommon",
    text: "Its antlers are hung with tiny lanterns.",
  }),
  c("snowMole", "Snow Mole", "snowRidge", G(1), 1, 2, ["buried"], "burrowMole", { text: "Digs tunnels that glitter." }),
  c("watchTower", "Watch Tower", "snowRidge", G(3), 2, 4, [], "watchTower", {
    text: "Somebody small lives at the top.",
  }),

  // ---------- tokens (never in reward pools) ----------
  // ---------- Guardian flames (taken, not found) ----------
  c("stagFlame", "Flame of the Blossom Stag", "blossomMeadow", G(3), 3, 4, ["sunlit", "thorny"], "hart", {
    rarity: "rare",
    flame: true,
    text: "The orchard's wild heart, burning in your hand.",
  }),
  c("glacierFlame", "Flame of the Ice Crystal", "snowRidge", S(2), 2, 6, ["snowcoat", "frostbite"], "iceWisp", {
    rarity: "rare",
    flame: true,
    text: "Cold enough to hold back a whole night.",
  }),
  c("sprout", "Sprout", "neutral", G(0), 0, 1, [], "sprout", { token: true }),
  c("echoShade", "Faded Echo", "neutral", G(0), 1, 1, [], "echo", { token: true }),
  c("brambleRoot", "Bramble Root", "neutral", G(0), 0, 2, [], "root", { token: true }),
];

export const CARDS = Object.fromEntries(LIST.map((d) => [d.id, d]));
export const POOL_IDS = LIST.filter((d) => !d.token && !d.flame).map((d) => d.id);
export const cardsOfLand = (land) => LIST.filter((d) => d.land === land && !d.token && !d.flame).map((d) => d.id);
