// The turn ahead, read from a copy of the duel: what ending the turn will do to the Wick, the lamps and the Hearth.
import { endTurn, LANES } from "./duel.js";

/**
 * What the coming blows will do, read from a copy of the duel played one turn ahead: how much of the Wick the
 * Keeper's folk burn when the turn ends, and per lane what the Wayfarer's folk (and the puppets about to step
 * down, which are already shown on the screen) do to the lamps and the Hearth. Nothing hidden is revealed.
 */
export function forecast(state) {
  if (state.phase !== "you" || state.result) return null;
  const sim = JSON.parse(JSON.stringify(state));
  sim.events = [];
  endTurn(sim);
  const out = { wick: 0, wickOut: false, lanes: Array(LANES).fill(null) };
  let foe = false;
  for (const ev of sim.events) {
    if (ev.t === "foeTurn") foe = true;
    if (ev.t === "dusk") break;
    if (ev.t === "wick" && !foe && ev.wick <= 0) out.wickOut = true;
    // a Guardian's first Wick going out only wakes its second phase: that is not the end of the duel
    if (ev.t === "phase" && !foe) out.wickOut = false;
    if (ev.t !== "strike" || ev.miss) continue;
    if (!foe && ev.side === "you" && ev.at === "wick") out.wick += ev.amount;
    if (foe && ev.side === "foe" && (ev.at === "lamp" || ev.at === "hearth")) {
      const l = (out.lanes[ev.lane] ||= { lamp: false, hearth: 0 });
      if (ev.at === "lamp") l.lamp = true;
      else l.hearth += ev.amount;
    }
  }
  return out;
}
