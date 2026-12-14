// Progress and settings, kept on this device only (localStorage). Nothing is ever sent anywhere.
const KEY = "papertale.save.v1";
// This game's own save from when it was called Lanternfolk (8.0 and 8.1): carried over whole, once.
const RENAMED_KEY = "lanternfolk.pages.v1";
const DEFAULT = {
  unlocked: ["1-1"],
  seen: {},
  best: {},
  dash: false,
  feats: {}, // page id -> feats earned there (src/feats.js)
  lows: {}, // Guardian page id -> the least of its ink left in a lost fight
  settings: { music: 0.7, sfx: 0.9, vibrate: true, perf: false, fullscreen: true },
};

// The saves of the card game this was before 8.0 (Lanternfolk 7, and Riftline before it): only the player's sound
// settings and the performance overlay carry over, once; then the old saves are removed, since nothing reads them.
const OLD_KEYS = ["lanternfolk.save.v1", "riftline.save.v1"];
const unit = (v, d) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : d);

function fromOldGame(storage) {
  let settings = null;
  for (const key of OLD_KEYS) {
    try {
      const old = JSON.parse(storage.getItem(key) || "null")?.settings;
      if (!settings && old && typeof old === "object") {
        const master = old.muted ? 0 : unit(old.master, 1);
        settings = {
          music: Math.round(unit(old.music, DEFAULT.settings.music) * master * 100) / 100,
          sfx: Math.round(unit(old.sfx, DEFAULT.settings.sfx) * master * 100) / 100,
          perf: old.performanceOverlay === true,
        };
      }
    } catch {
      /* a broken old save carries nothing */
    }
    storage.removeItem(key);
  }
  return settings;
}

export function loadSave(storage) {
  try {
    storage ??= globalThis.localStorage; // reading it can throw where storage is blocked
    const renamed = storage.getItem(RENAMED_KEY);
    if (renamed !== null) {
      if (storage.getItem(KEY) === null) storage.setItem(KEY, renamed);
      storage.removeItem(RENAMED_KEY);
    }
    const raw = JSON.parse(storage.getItem(KEY) || "null");
    if (raw && typeof raw === "object") {
      for (const key of OLD_KEYS) storage.removeItem(key);
      const base = structuredClone(DEFAULT); // never share the defaults' lists with a save
      return { ...base, ...raw, settings: { ...base.settings, ...(raw.settings || {}) } };
    }
    const fresh = structuredClone(DEFAULT);
    const carried = fromOldGame(storage);
    if (carried) Object.assign(fresh.settings, carried);
    return fresh;
  } catch {
    /* no storage, or a broken save: start fresh */
  }
  return structuredClone(DEFAULT);
}
export function writeSave(s, storage) {
  try {
    (storage ?? globalThis.localStorage).setItem(KEY, JSON.stringify(s));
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
