// Each Guardian changes the rules of the table. A Guardian duel's phases name one of these rules.
// beforeStrike runs at the start of the opponent's turn (after puppets step in, before strikes);
// afterPlan runs once the opponent has placed next turn's puppets. Both get the duel's helpers (api).
const LANES = 4;

function strongestLane(state) {
  let best = null,
    bestV = -1;
  for (let l = 0; l < LANES; l++) {
    const c = state.you.board[l];
    if (!c) continue;
    const v = c.strike * 2 + c.heart;
    if (v > bestV) {
      bestV = v;
      best = l;
    }
  }
  return best;
}

// The Blossom Stag lowers its antlers at a lane (its shadow falls there), then charges it next turn:
// whatever stands there is trampled; if the lane is empty, the lamp behind it goes out instead.
function stagCharge(every) {
  return {
    afterPlan(state, api) {
      const foe = state.foe;
      if (foe.plans % every !== 0) return;
      let lane = strongestLane(state);
      if (lane == null) {
        const lit = [0, 1, 2, 3].filter((l) => state.you.lamps[l]);
        lane = lit.length ? lit[api.randInt(state, lit.length)] : api.randInt(state, LANES);
      }
      foe.marks = [lane];
      api.emit(state, { t: "mark", lane, by: "stag" });
    },
    beforeStrike(state, api) {
      const foe = state.foe;
      for (const lane of foe.marks) {
        api.emit(state, { t: "charge", lane, by: "stag" });
        // a creature in the way takes the charge and falls; an empty lane loses its lamp
        if (state.you.board[lane] && api.targetable(state, "you", lane)) api.fall(state, "you", lane);
        else if (!state.you.board[lane]) api.setLamp(state, lane, false, "charge");
      }
      foe.marks = [];
    },
  };
}

// The Ice Crystal's cold deepens after dark: its folk strike +1 by night, in both phases (the Stag's bloom is the
// same by day)
const nightChill = (state, side) => (side === "foe" && state.dial >= 3 ? 1 : 0);

export const GUARDIAN_RULES = {
  // Blossom Stag, phase 1: charges every second turn
  stagCharge: stagCharge(2),
  // Blossom Stag, phase 2 "full bloom": keeps charging and its creatures strike +1 by day
  stagBloom: {
    ...stagCharge(2),
    strikeBonus(state, side) {
      return side === "foe" && state.dial < 3 ? 1 : 0;
    },
  },
  // Ice Crystal, phase 1: every second turn freezes one of the Keeper's lanes (no strikes, the lamp can't be
  // relit) until its next turn; in between the ice thaws. By night its folk strike harder.
  iceFreeze: {
    strikeBonus: nightChill,
    afterPlan(state, api) {
      const foe = state.foe;
      foe.frozen = [];
      if (foe.plans % 2 === 0) {
        api.emit(state, { t: "thaw" });
        return;
      }
      let lane = strongestLane(state);
      if (lane == null) lane = api.randInt(state, LANES);
      foe.frozen = [lane];
      api.emit(state, { t: "freeze", lane });
    },
  },
  // Ice Crystal, phase 2: the table ices over. Every creature slides a lane right after it strikes,
  // one lane stays frozen, and by night its folk still strike harder.
  iceTable: {
    iceTable: true,
    strikeBonus: nightChill,
    afterPlan(state, api) {
      const foe = state.foe;
      const lane = api.randInt(state, LANES);
      foe.frozen = [lane];
      api.emit(state, { t: "freeze", lane });
    },
  },
};
