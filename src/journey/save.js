// Lanternfolk's save: settings, what carries between journeys (journeys walked, wins, endings, cards
// met), and the journey in progress (including a duel in progress, which is plain JSON). Riftline's old
// save hands over its sound settings and the performance overlay; runs from Riftline are not carried.
const KEY = "lanternfolk.save.v1";
const OLD_KEY = "riftline.save.v1";

const DEFAULT_SETTINGS = {
  master: 0.9,
  music: 0.55,
  sfx: 0.85,
  room: 0.7,
  muted: false,
  performanceOverlay: false,
  speed: 1,
};

const num = (v, d, lo, hi) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

export class Save {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage;
    this.data = this.load();
  }
  load() {
    let raw = null;
    try {
      raw = JSON.parse(this.storage?.getItem(KEY) || "null");
    } catch {
      raw = null;
    }
    if (!raw) {
      raw = { settings: {}, meta: {} };
      try {
        const old = JSON.parse(this.storage?.getItem(OLD_KEY) || "null");
        if (old && old.settings) {
          raw.settings = {
            master: old.settings.master,
            music: old.settings.music,
            sfx: old.settings.sfx,
            muted: old.settings.muted,
            performanceOverlay: old.settings.performanceOverlay,
          };
          raw.meta.fromRiftline = true;
        }
      } catch {
        /* an unreadable old save is simply left behind */
      }
    }
    const s = raw.settings || {};
    const settings = {
      master: num(s.master, DEFAULT_SETTINGS.master, 0, 1),
      music: num(s.music, DEFAULT_SETTINGS.music, 0, 1),
      sfx: num(s.sfx, DEFAULT_SETTINGS.sfx, 0, 1),
      room: num(s.room, DEFAULT_SETTINGS.room, 0, 1),
      muted: !!s.muted,
      performanceOverlay: !!s.performanceOverlay,
      speed: num(s.speed, 1, 1, 2),
    };
    const m = raw.meta || {};
    const meta = {
      journeys: num(m.journeys, 0, 0, 1e6),
      wins: num(m.wins, 0, 0, 1e6),
      endings: Array.isArray(m.endings) ? m.endings.filter((e) => typeof e === "string") : [],
      cardsMet: Array.isArray(m.cardsMet) ? m.cardsMet.filter((e) => typeof e === "string") : [],
      // table lines (Old Moth's tips, the Wayfarer's slips) already shown: each is said only once
      heard: Array.isArray(m.heard) ? m.heard.filter((e) => typeof e === "string") : [],
      tutorial: !!m.tutorial,
      fromRiftline: !!m.fromRiftline,
      calmed: num(m.calmed, 0, 0, 1e6),
      // which Guardians have been calmed at least once (the Almanac)
      guardians: Array.isArray(m.guardians) ? m.guardians.filter((e) => typeof e === "string") : [],
      // duels sat down to: the how-to line at the table is only for the first few
      duels: num(m.duels, 0, 0, 1e6),
      // satchels whose opening the Keeper has already been shown (src/content/satchels.js satchelsOpen)
      satchels: Array.isArray(m.satchels) ? m.satchels.filter((e) => typeof e === "string") : [],
    };
    const run = raw.run && raw.run.v === 1 ? raw.run : null;
    return { settings, meta, run };
  }
  write() {
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.data));
    } catch {
      /* storage full or blocked: the game keeps going without saving */
    }
  }
  get settings() {
    return this.data.settings;
  }
  get meta() {
    return this.data.meta;
  }
  get run() {
    return this.data.run;
  }
  set run(r) {
    this.data.run = r;
    this.write();
  }
  meet(ids) {
    const set = new Set(this.data.meta.cardsMet);
    for (const id of ids) set.add(id);
    this.data.meta.cardsMet = [...set];
  }
}
