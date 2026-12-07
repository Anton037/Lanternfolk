// Balance simulator: plays many duels with the simple autoplayer and reports win rates and length.
// Usage: node tools/sim.js [games=400] [encounter id: only the lines for that duel]
import { createDuel, takeEvents } from "../src/rules/duel.js";
import { autoTurn, smartTurn } from "../src/rules/autoplay.js";
import { ENCOUNTERS } from "../src/content/encounters.js";
import { SATCHELS } from "../src/content/satchels.js";

const games = Number(process.argv[2]) || 400;
const only = process.argv[3] || null;
const decks = {
  starter: SATCHELS.lamplighter.cards,
  nightOwl: SATCHELS.nightOwl.cards,
  beekeeper: SATCHELS.beekeeper.cards,
  // a deck after a few picks in the Meadow: what a player brings to the Stag
  meadowBuilt: [
    ...SATCHELS.lamplighter.cards,
    "bumbleBee",
    "bumbleBee",
    "orchardDoe",
    "hedgehog",
    "snapdragon",
    "thistleKnight",
  ],
  ridgeBuilt: [
    ...SATCHELS.lamplighter.cards,
    "bumbleBee",
    "orchardDoe",
    "hedgehog",
    "thistleKnight",
    "frostSkater",
    "yetiCub",
    "ermine",
    "glacierTortoise",
  ],
};
const plan = [
  ["starter", "meadowBees"],
  ["starter", "meadowHedge"],
  ["starter", "meadowOrchard"],
  ["starter", "meadowStump"],
  // the other satchels against the Meadow's hardest fights: none should simply be stronger than the Lamplighter's
  ["starter", "meadowElite"],
  ["nightOwl", "meadowStump"],
  ["nightOwl", "meadowElite"],
  ["beekeeper", "meadowStump"],
  ["beekeeper", "meadowElite"],
  ["meadowBuilt", "meadowElite"],
  ["meadowBuilt", "blossomStag"],
  ["meadowBuilt", "ridgeHares"],
  ["ridgeBuilt", "ridgeSkaters"],
  ["ridgeBuilt", "ridgeYeti"],
  ["ridgeBuilt", "ridgeTowers"],
  ["ridgeBuilt", "ridgeElite"],
  ["ridgeBuilt", "iceCrystal"],
];
for (const [deckName, enc] of plan.filter(([, e]) => !only || e === only)) {
  let wins = 0,
    turns = 0,
    hearthLost = 0;
  for (let g = 0; g < games; g++) {
    const s = createDuel({ deck: decks[deckName], hearth: 10, foe: ENCOUNTERS[enc], seed: 1000 + g * 7919 });
    let guard = 0;
    while (!s.result && guard++ < 60) {
      if (process.env.BOT === "smart") smartTurn(s, 48);
      else autoTurn(s);
      takeEvents(s);
    }
    if (s.result === "win") wins++;
    turns += s.turn;
    hearthLost += 10 - Math.max(0, s.you.hearth);
  }
  console.log(
    `${enc.padEnd(14)} ${deckName.padEnd(12)} win ${((wins / games) * 100).toFixed(0).padStart(3)}%  turns ${(turns / games).toFixed(1).padStart(4)}  hearth lost ${(hearthLost / games).toFixed(1)}`,
  );
}
