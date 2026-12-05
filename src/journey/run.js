// A journey: the run state (deck, Hearth, Glimmers, threads, flames), the land maps with their
// branching stops, and every reward. Pure data and functions; the screens live in src/ui and src/main.js.
import { CARDS, cardsOfLand } from "../content/cards.js";
import { CHARMS } from "../content/charms.js";
import { LAND_DUELS, LAND_ELITES, LAND_GUARDIAN, ENCOUNTERS } from "../content/encounters.js";
import { SATCHELS } from "../content/satchels.js";
import { TALES } from "../content/story.js";

export const LANDS = ["blossomMeadow", "snowRidge"];
export const LAND_NAMES = { blossomMeadow: "Blossom Meadow", snowRidge: "Snow Ridge" };
export const MAX_HEARTH = 10;
export const STEPS = 7; // arrival duel, five chosen stops, the Guardian

export const STOP_INFO = {
  duel: { name: "Duel", text: "Duel the land's folk. Pick a new card after." },
  elite: { name: "Hushed duel", text: "A hard duel touched by the Hush. A rare card and a charm thread after." },
  visitor: { name: "Visitor", text: "A peddler trades folk and threads for Glimmers." },
  hearth: { name: "Hearth", text: "Rest by a fire (+4 Hearth), or tell a story to make one card stronger." },
  sewing: { name: "Sewing stool", text: "Old Moth sews a charm onto one of your cards." },
  pond: { name: "Reflecting pond", text: "Copy a card, or let one drift away." },
  tale: { name: "Tale", text: "A short story on the road, and a choice." },
  guardian: { name: "Guardian", text: "The land's Guardian waits at the end of the road." },
};

// ---------- seeded random kept inside the run ----------
export function rand(run) {
  let t = (run.rng = (run.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (run, list) => list[Math.floor(rand(run) * list.length)];
function weighted(run, entries) {
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let r = rand(run) * total;
  for (const [v, w] of entries) if ((r -= w) <= 0) return v;
  return entries[entries.length - 1][0];
}

export function newRun({ seed = (Date.now() % 1e9) | 0, satchel = "lamplighter" } = {}) {
  const run = {
    v: 1,
    seed,
    rng: seed,
    satchel,
    landIndex: 0,
    deck: SATCHELS[satchel].cards.map((id) => ({ id, charms: [], told: false })),
    hearth: MAX_HEARTH,
    glimmers: 3,
    threads: [],
    flames: {},
    duelsWon: 0,
    stage: "map",
    map: null,
    at: null,
    visited: [],
    talesSeen: [],
    pending: null,
  };
  run.map = makeMap(run, LANDS[0]);
  return run;
}

/** A land's map: seven steps of stops, two or three per middle step, joined by paths. */
export function makeMap(run, land) {
  const steps = [];
  for (let s = 0; s < STEPS; s++) {
    const n = s === 0 || s === STEPS - 1 ? 1 : s === 3 ? 2 : 2 + (rand(run) < 0.55 ? 1 : 0);
    const row = [];
    for (let k = 0; k < n; k++) {
      let kind;
      if (s === 0) kind = "duel";
      else if (s === STEPS - 1) kind = "guardian";
      else if (s === 5)
        kind = weighted(run, [
          ["hearth", 4],
          ["sewing", 2],
          ["visitor", 2],
          ["duel", 2],
        ]);
      else if (s === 1)
        kind = weighted(run, [
          ["duel", 5],
          ["tale", 2],
          ["visitor", 2],
        ]);
      else
        kind = weighted(run, [
          ["duel", 5],
          ["elite", s >= 3 ? 2 : 0.6],
          ["visitor", 2],
          ["sewing", 1.5],
          ["pond", 1.3],
          ["tale", 2],
          ["hearth", s >= 3 ? 1.5 : 0.4],
        ]);
      row.push({ id: `${s}-${k}`, step: s, kind, x: 0, y: 0, next: [] });
    }
    // no step without a fight on it, and never two identical stops side by side
    if (s > 0 && s < STEPS - 1 && !row.some((r) => r.kind === "duel" || r.kind === "elite")) row[0].kind = "duel";
    for (let k = 1; k < row.length; k++)
      if (row[k].kind === row[k - 1].kind && row[k].kind !== "duel") row[k].kind = "duel";
    steps.push(row);
  }
  // positions on the page: steps run bottom to top, a little wander for a hand-drawn feel
  steps.forEach((row, s) =>
    row.forEach((node, k) => {
      node.x = row.length === 1 ? 0.5 : 0.2 + (0.6 * k) / (row.length - 1) + (rand(run) - 0.5) * 0.06;
      node.y = 0.9 - (s / (STEPS - 1)) * 0.8;
    }),
  );
  // paths: every node links to the nearest one or two in the next step, and every node is reachable
  for (let s = 0; s < STEPS - 1; s++) {
    const a = steps[s],
      b = steps[s + 1];
    a.forEach((node, k) => {
      const t = a.length === 1 ? 0.5 : k / (a.length - 1);
      const sorted = b
        .map((n, j) => ({ n, d: Math.abs((b.length === 1 ? 0.5 : j / (b.length - 1)) - t) }))
        .sort((x, y) => x.d - y.d);
      node.next.push(sorted[0].n.id);
      if (sorted[1] && sorted[1].d < 0.6 && rand(run) < 0.6) node.next.push(sorted[1].n.id);
    });
    for (const n of b)
      if (!a.some((x) => x.next.includes(n.id)))
        a.reduce((best, x) => (Math.abs(x.x - n.x) < Math.abs(best.x - n.x) ? x : best)).next.push(n.id);
  }
  // pick encounters for the fights so a land never repeats one until all have been seen
  const duels = [...LAND_DUELS[land]];
  let di = Math.floor(rand(run) * duels.length);
  for (const row of steps)
    for (const n of row) {
      if (n.kind === "duel") n.enc = duels[di++ % duels.length];
      if (n.kind === "elite") n.enc = pick(run, LAND_ELITES[land]);
      if (n.kind === "guardian") n.enc = LAND_GUARDIAN[land];
    }
  steps[0][0].enc = LAND_DUELS[land][0];
  return { land, steps, nodes: Object.fromEntries(steps.flat().map((n) => [n.id, n])) };
}

export const land = (run) => LANDS[run.landIndex];
/** The stops the Keeper may walk to next. */
export function reachable(run) {
  if (!run.at) return [run.map.steps[0][0].id];
  return run.map.nodes[run.at].next.slice();
}

export function encounterFor(node, run) {
  const e = ENCOUNTERS[node.enc];
  // a Guardian whose flame was taken in this journey would come back with a grudge in later releases
  return e;
}

// ---------- rewards ----------
const RARITY_W = { common: 6, uncommon: 3, rare: 1 };
export function cardChoices(run, { count = 3, rareBias = 0 } = {}) {
  const L = land(run);
  const pool = [...cardsOfLand(L), ...cardsOfLand("neutral")];
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 200) {
    const id = weighted(
      run,
      pool.map((p) => {
        const d = CARDS[p];
        const w = RARITY_W[d.rarity] * (d.land === L ? 1.4 : 1) * (d.rarity === "rare" ? 1 + rareBias * 4 : 1);
        return [p, w];
      }),
    );
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export function threadChoices(run, count = 3) {
  const L = land(run);
  const ids = Object.keys(CHARMS).filter((c) => !["buried", "echo"].includes(c) || rand(run) < 0.3);
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 100) {
    const id = weighted(
      run,
      ids.map((c) => [c, CHARMS[c].home === L ? 2 : 1]),
    );
    if (!out.includes(id)) out.push(id);
  }
  return out;
}
export function glimmersFor(kind, run) {
  return kind === "elite" ? 8 + Math.floor(rand(run) * 3) : kind === "guardian" ? 12 : 3 + Math.floor(rand(run) * 3);
}
export function priceOf(id) {
  const r = CARDS[id].rarity;
  return r === "rare" ? 10 : r === "uncommon" ? 7 : 5;
}

// ---------- applying choices ----------
export function addCard(run, id) {
  run.deck.push({ id, charms: [], told: false });
}
export function sewOn(run, deckIndex, charm) {
  const c = run.deck[deckIndex];
  const all = [...new Set([...CARDS[c.id].charms, ...c.charms])];
  if (all.includes(charm) || all.length >= 2) return false;
  c.charms.push(charm);
  return true;
}
export function canSew(run, deckIndex, charm) {
  const c = run.deck[deckIndex];
  const all = [...new Set([...CARDS[c.id].charms, ...c.charms])];
  return !all.includes(charm) && all.length < 2;
}
export function heal(run, n) {
  run.hearth = Math.min(MAX_HEARTH, run.hearth + n);
}
export function tellStory(run, deckIndex) {
  run.deck[deckIndex].told = true;
}
export function nextTale(run) {
  const L = land(run);
  const left = TALES.filter((t) => t.land === L && !run.talesSeen.includes(t.id));
  const t = left.length
    ? pick(run, left)
    : pick(
        run,
        TALES.filter((x) => x.land === L),
      );
  run.talesSeen.push(t.id);
  return t;
}
export function applyGift(run, give) {
  if (give.card) addCard(run, give.card);
  if (give.glimmers) run.glimmers += give.glimmers;
  if (give.thread) run.threads.push(give.thread);
  if (give.hearth) run.hearth = Math.max(1, Math.min(MAX_HEARTH, run.hearth + give.hearth));
}

/** Walk to a stop. */
export function walkTo(run, id) {
  if (!reachable(run).includes(id)) return false;
  run.at = id;
  run.visited.push(id);
  return true;
}

/** After a Guardian: kindle its land's lantern or take its flame; then the next land (or the end). */
export function chooseFlame(run, guardian, choice) {
  run.flames[guardian] = choice;
  if (choice === "take") addCard(run, guardian === "blossomStag" ? "stagFlame" : "glacierFlame");
  run.landIndex += 1;
  if (run.landIndex >= LANDS.length) {
    run.stage = "ending";
    return "ending";
  }
  run.map = makeMap(run, LANDS[run.landIndex]);
  run.at = null;
  run.visited = [];
  heal(run, 5);
  return "next";
}

export function deckEntries(run) {
  return run.deck.map((c) => ({ id: c.id, charms: c.charms, told: c.told }));
}
