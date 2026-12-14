// The book of feats: three seals to earn on every page, for players who want more from the same two chapters.
// Each is earned in one go (one visit to the page) and kept for good. Bosses have their own: a flawless fight,
// a long run of perfect parries, and a quick one. Practice fights (from the book) earn nothing.
const PAGE = [
  {
    id: "glimmers",
    name: "Every glimmer",
    hint: "Keep every glimmer on the page in one go",
    test: (r) => r.total > 0 && r.glimmers >= r.total,
  },
  { id: "page", name: "The lost page", hint: "Find the page's hidden lost page", test: (r) => !!r.page },
  {
    id: "untouched",
    name: "Not a crease",
    hint: "Reach the end without a single hit or fall",
    test: (r) => r.hits === 0 && r.deaths === 0,
  },
];
const boss = (chain, secs) => [
  {
    id: "flawless",
    name: "Perfect Fold",
    hint: "Free the Guardian without a single hit",
    test: (r) => r.hits === 0 && r.deaths === 0,
  },
  {
    id: "unbroken",
    name: "Unbroken fan",
    hint: `${chain} perfect parries in a row`,
    test: (r) => r.best >= chain,
  },
  {
    id: "swift",
    name: "Swift wings",
    hint: `Free the Guardian in under ${secs} seconds`,
    test: (r) => r.time < secs,
  },
];
const BOSS = { heron: boss(6, 50), owl: boss(5, 65) };

/** The three feats of a page. */
export const featsOf = (def) => (def.boss ? BOSS[def.boss] : PAGE);

/** Count the feats earned so far, out of all of them. */
export function featTally(save, levels) {
  let got = 0,
    all = 0;
  for (const l of levels) {
    const have = save.feats?.[l.id] || [];
    for (const f of featsOf(l)) {
      all++;
      if (have.includes(f.id)) got++;
    }
  }
  return { got, all };
}

/** Mark the feats a finished page earned; returns the ones earned for the first time. */
export function earnFeats(save, def, r) {
  save.feats ||= {};
  const have = (save.feats[def.id] ||= []);
  const fresh = [];
  for (const f of featsOf(def))
    if (!have.includes(f.id) && f.test(r)) {
      have.push(f.id);
      fresh.push(f);
    }
  return fresh;
}
