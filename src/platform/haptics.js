// Phone vibration for the heavy moments of a fight. Uses the Vibration API, which Android browsers support;
// iPhone Safari has no Vibration API, so this stays silent there.
//
// Tuning rules: pulses are short (10-40 ms) so they read as a "thump" rather than a buzz, everyday events never
// vibrate (shots, normal kills, pickups), and a long pattern is never cut off by a smaller event. A new call to
// navigator.vibrate() cancels the running pattern, so each pattern holds a "busy" window and a priority.

// [pattern, priority]. Priority decides whether an event may interrupt a running pattern.
export const HAPTIC_PATTERNS = {
  hurt: [[24], 2],
  hurtHeavy: [[38], 3],
  shieldBreak: [[14, 45, 24], 3],
  slam: [[18], 1],
  eliteKill: [[10], 0],
  champion: [[22, 60, 22], 2],
  championDown: [[26, 45, 40], 2],
  phase: [[30, 70, 30], 3],
  heart: [[14, 120, 9], 1],
  revive: [[16, 80, 16, 80, 30], 4],
  bossDown: [[45, 55, 60, 70, 110], 5],
  die: [[70, 70, 150], 6],
};

// Minimum gap between two pulses of the same kind, in seconds.
const KIND_GAP = { hurt: 0.16, hurtHeavy: 0.16, slam: 0.35, eliteKill: 0.12, heart: 0.5 };
// Big ground slams only vibrate when they land this close to the player (arena units).
const SLAM_RANGE = 7.5;
const SLAM_BOOMS = new Set(["stomp", "rain", "thunderMortar"]);

const patternMs = (pattern) => pattern.reduce((sum, ms) => sum + ms, 0);

export function supportsVibration(nav = typeof navigator === "undefined" ? null : navigator) {
  return !!nav && typeof nav.vibrate === "function";
}

export class Haptics {
  constructor(nav = typeof navigator === "undefined" ? null : navigator, now = () => performance.now() / 1000) {
    this.nav = nav;
    this.now = now;
    this.enabled = true;
    this.busyUntil = 0;
    this.busyPriority = -1;
    this.lastKind = Object.create(null);
  }

  get supported() {
    return supportsVibration(this.nav);
  }

  // Plays a named pattern. Returns true when the device was asked to vibrate.
  pulse(kind) {
    const entry = HAPTIC_PATTERNS[kind];
    if (!entry || !this.enabled || !this.supported) return false;
    const [pattern, priority] = entry;
    const t = this.now();
    const gap = KIND_GAP[kind] || 0;
    if (gap && t - (this.lastKind[kind] ?? -Infinity) < gap) return false;
    if (t < this.busyUntil && priority <= this.busyPriority) return false;
    let ok = false;
    try {
      ok = this.nav.vibrate(pattern) !== false;
    } catch {
      ok = false;
    }
    if (!ok) return false;
    this.lastKind[kind] = t;
    this.busyUntil = t + patternMs(pattern) / 1000;
    this.busyPriority = priority;
    return true;
  }

  stop() {
    this.busyUntil = 0;
    this.busyPriority = -1;
    if (!this.supported) return;
    try {
      this.nav.vibrate(0);
    } catch {
      /* ignore */
    }
  }

  // Maps one frame of simulation events to vibration.
  consume(events, world) {
    if (!this.enabled || !this.supported || !events.length) return;
    const player = world?.player;
    const maxHp = world?.stats?.maxHp || 1;
    for (const ev of events) {
      switch (ev.k) {
        case "hurt":
          if (!ev.chip) this.pulse(ev.dmg / maxHp >= 0.18 ? "hurtHeavy" : "hurt");
          break;
        case "shieldBreak":
          this.pulse("shieldBreak");
          break;
        case "die":
          this.pulse("die");
          break;
        case "revive":
          this.pulse("revive");
          break;
        case "bossDown":
          this.pulse("bossDown");
          break;
        case "phase":
          this.pulse("phase");
          break;
        case "champion":
          this.pulse("champion");
          break;
        case "championDown":
          this.pulse("championDown");
          break;
        case "kill":
          if (ev.elite && !ev.boss) this.pulse("eliteKill");
          break;
        case "thud":
          if (ev.big && player && Math.hypot(ev.x - player.x, ev.y - player.y) < SLAM_RANGE) this.pulse("slam");
          break;
        case "boom":
          if (SLAM_BOOMS.has(ev.kind) && player && Math.hypot(ev.x - player.x, ev.y - player.y) < SLAM_RANGE)
            this.pulse("slam");
          break;
      }
    }
  }
}
