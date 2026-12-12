// Progress and settings, kept on this device only (localStorage). Nothing is ever sent anywhere.
const KEY = "lanternfolk.pages.v1";
const DEFAULT = {
  unlocked: ["1-1"],
  seen: {},
  best: {},
  dash: false,
  settings: { music: 0.7, sfx: 0.9, vibrate: true, perf: false },
};

export function loadSave() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (raw && typeof raw === "object")
      return { ...DEFAULT, ...raw, settings: { ...DEFAULT.settings, ...(raw.settings || {}) } };
  } catch {
    /* a broken save starts fresh */
  }
  return structuredClone(DEFAULT);
}
export function writeSave(s) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* private mode: progress lasts for this visit */
  }
}

/** Grades for a boss fight, from hits taken, deaths and time. */
export function grade({ hits, deaths, time, par }) {
  if (deaths === 0 && hits === 0) return "Perfect Fold";
  if (deaths === 0 && hits <= 2 && time <= par * 1.15) return "Crisp Edge";
  if (deaths <= 1 && hits <= 6) return "Creased";
  return "Crumpled";
}
const GRADE_RANK = { "Perfect Fold": 4, "Crisp Edge": 3, Creased: 2, Crumpled: 1 };

/** Record a finished page; returns which bests are new. */
export function record(save, id, r) {
  const old = save.best[id] || {};
  const nb = { ...old };
  const fresh = {};
  if (!old.time || r.time < old.time) ((nb.time = r.time), (fresh.time = !!old.time));
  if (r.glimmers > (old.glimmers || 0)) ((nb.glimmers = r.glimmers), (fresh.glimmers = old.glimmers !== undefined));
  if (r.page && !old.page) nb.page = true;
  if (r.grade && (GRADE_RANK[r.grade] || 0) > (GRADE_RANK[old.grade] || 0))
    ((nb.grade = r.grade), (fresh.grade = !!old.grade));
  if (r.best > (old.best || 0)) nb.best = r.best;
  nb.total = r.total;
  save.best[id] = nb;
  return fresh;
}
