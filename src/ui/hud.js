// The thin paper layer over the 3D table: Hearth, Glow, Wick and the dial, floating numbers, a card
// reader (big face plus every charm explained), prompts for choices, and captions for big moments.
import { CHARMS } from "../content/charms.js";
import { CARDS } from "../content/cards.js";
import { paintCardFace, FACE_W, FACE_H } from "../table/card-face.js";
import { figurePortrait } from "../table/figure-portraits.js";

const el = (tag, cls, parent, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
};

export const REASONS = {
  glow: "Not enough Glow.",
  lamps: "Not enough lit lamps to snuff.",
  pages: "Not enough other cards to discard.",
  occupied: "That lane is taken.",
  notYourTurn: "Wait for your turn.",
  tendUsed: "One tend a turn: relight, swap or tuck. The next one waits for your next turn.",
  lit: "That lamp is already lit.",
  frozen: "That lamp is frozen solid.",
  notNeighbours: "Only neighbours can swap.",
};

export class Hud {
  constructor(root) {
    this.root = root;
    root.innerHTML = "";
    // strike and heart beside every card on the board, crisp at any screen size (placed each frame);
    // first in the HUD so hints, notes, toasts and the card reader all sit above them
    this.statLayer = el("div", "hud-stats", root);
    this.tags = new Map();
    this.marks = new Map();
    this.bar = el("div", "hud-bar", root);
    this.hearth = el("div", "hud-stat hud-hearth", this.bar);
    this.glow = el("div", "hud-stat hud-glow", this.bar);
    this.deck = el("div", "hud-stat hud-deck", this.bar);
    this.foeBar = el("div", "hud-bar hud-foe", root);
    this.foeName = el("div", "hud-foe-name", this.foeBar);
    this.wick = el("div", "hud-stat hud-wick", this.foeBar);
    this.dial = el("div", "hud-stat hud-dial", this.foeBar);
    this.hint = el("div", "hud-hint", root);
    this.teach = true;
    this.menuBtn = el("button", "btn btn-small hud-menu", root, "☰");
    this.menuBtn.type = "button";
    this.menuBtn.setAttribute("aria-label", "Menu");
    this.actions = el("div", "hud-actions", root);
    this.endBtn = el("button", "btn btn-lantern", this.actions, "End turn");
    this.endBtn.type = "button";
    this.prompt = el("div", "hud-prompt", root);
    this.prompt.hidden = true;
    this.caption = el("div", "hud-caption", root);
    this.toastEl = el("div", "hud-toast", root);
    this.noteEl = el("div", "hud-note", root);
    this.notes = [];
    this.floats = el("div", "hud-floats", root);
    this.reader = el("div", "card-reader", root);
    this.reader.hidden = true;
    this.readerCanvas = el("canvas", "card-reader-face", this.reader);
    this.readerCanvas.width = FACE_W;
    this.readerCanvas.height = FACE_H;
    this.readerText = el("div", "card-reader-text", this.reader);
    this.hide();
  }
  /** At the table: the duel's numbers, hint, menu and lantern button are shown. */
  show() {
    this.root.hidden = false;
    this.root.classList.remove("calm");
    // a duel won on the Keeper's own strike never handed the turn back: every duel opens on the Keeper's turn
    this.waiting = false;
    this.endBtn.textContent = "End turn";
    this.endBtn.classList.remove("waiting");
  }
  /** Away from a duel only captions, toasts, prompts and the card reader stay (rewards, the map). */
  hide() {
    this.root.hidden = false;
    this.root.classList.add("calm");
  }

  update(state, { night } = {}) {
    const y = state.you;
    this.hearth.innerHTML = `<b>${Math.max(0, y.hearth)}</b><span>Hearth</span>`;
    this.glow.innerHTML = `<b>${y.glow}</b><span>Glow</span>`;
    this.deck.innerHTML = `<b>${y.deck.length}</b><span>Deck</span>`;
    const f = state.foe;
    this.foeName.textContent = f.name + (f.phases.length > 1 ? ` · ${f.phaseIndex + 1}/${f.phases.length}` : "");
    this.wick.innerHTML = `<b>${Math.max(0, f.wick)}</b><span>Wick</span>`;
    const isN = night ?? state.dial >= 3;
    this.dial.innerHTML = `<b>${isN ? "☾" : "☀"}</b><span>${isN ? "Night" : "Day"} ${(state.dial % 3) + 1}/3</span>`;
    // the how-to line only for the first two turns of the Keeper's first few duels, so it never sits over the
    // guest's face for long and a seasoned Keeper never sees it again
    this.hint.textContent =
      this.teach && state.phase === "you" && state.turn <= 2
        ? state.tendUsed
          ? "Drag a card to a lane.\nTap your lantern to end the turn."
          : "Drag a card onto a lane.\nOnce a turn, tend the table:\n· tap a dark lamp to relight it (2 Glow)\n· drag your folk onto a neighbour to swap\n· drag a card onto the deck box to tuck it and draw anew"
        : "";
    this.root.classList.toggle("is-night", !!isN);
    this.endBtn.disabled = this.waiting || state.phase !== "you" || !!state.result;
  }

  /**
   * Whose hands are on the table: while the Wayfarer plays, the lantern button says so and rests; when the turn
   * comes back it lights up once.
   */
  turn(mine) {
    this.waiting = !mine;
    const b = this.endBtn;
    b.disabled = !mine;
    b.textContent = mine ? "End turn" : "The Wayfarer plays…";
    b.classList.toggle("waiting", !mine);
    if (mine) this.bump(b, "your-turn");
  }

  /**
   * The numbers of a card on the board, at its near corners. at: {l, r} screen points; size: the card's width on
   * screen; strike/heart against printed numbers colour the tag (green above, red below).
   */
  tag(uid, at, size, strike, heart, printed) {
    let t = this.tags.get(uid);
    if (!t) {
      const wrap = el("div", "stat-pair", this.statLayer);
      t = {
        wrap,
        s: el("span", "stat-tag stat-strike", wrap),
        h: el("span", "stat-tag stat-heart", wrap),
        sv: null,
        hv: null,
      };
      this.tags.set(uid, t);
    }
    t.seen = true;
    const f = Math.max(12, Math.min(26, size * 0.17));
    // written only when they change: a still table costs the page no style work at all
    const fs = Math.round(f * 2) / 2 + "px",
      ts = `translate(${Math.round(at.l.x)}px, ${Math.round(at.l.y)}px) translate(-50%, -50%)`,
      th = `translate(${Math.round(at.r.x)}px, ${Math.round(at.r.y)}px) translate(-50%, -50%)`;
    if (t.fs !== fs) t.wrap.style.fontSize = t.fs = fs;
    if (t.ts !== ts) t.s.style.transform = t.ts = ts;
    if (t.th !== th) t.h.style.transform = t.th = th;
    if (t.sv !== strike) {
      t.s.textContent = strike;
      t.s.classList.toggle("up", strike > printed.strike);
      t.s.classList.toggle("down", strike < printed.strike);
      if (t.sv != null) this.bump(t.s);
      t.sv = strike;
    }
    if (t.hv !== heart) {
      t.h.textContent = heart;
      t.h.classList.toggle("up", heart > printed.heart);
      t.h.classList.toggle("down", heart < printed.heart);
      if (t.hv != null) this.bump(t.h, heart < t.hv ? "hurt" : "bump");
      t.hv = heart;
    }
  }
  bump(e, cls = "bump") {
    e.classList.remove("hurt", "bump");
    void e.offsetWidth;
    e.classList.add(cls);
  }
  /**
   * A little ink tag over a lamp or the Wick that says what ending the turn will do (kind: warn, danger, gold,
   * win). Placed each frame like the stat tags; one that is not placed again fades away.
   */
  mark(key, at, text, kind) {
    let m = this.marks.get(key);
    if (!m) {
      m = { e: el("div", "fc-mark", this.statLayer), text: null, kind: null };
      this.marks.set(key, m);
      requestAnimationFrame(() => m.e.classList.add("on"));
    }
    m.seen = true;
    const tr = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -100%)`;
    if (m.tr !== tr) m.e.style.transform = m.tr = tr;
    if (m.text !== text || m.kind !== kind) {
      m.e.textContent = text;
      m.e.className = "fc-mark on " + kind;
      m.text = text;
      m.kind = kind;
    }
  }
  /** Drop the tags of cards that were not placed since the last call (fallen, back in the deck). */
  sweepTags() {
    for (const map of [this.tags, this.marks])
      for (const [key, t] of map) {
        if (t.seen) t.seen = false;
        else {
          (t.wrap || t.e).remove();
          map.delete(key);
        }
      }
  }
  clearTags() {
    for (const t of this.tags.values()) t.wrap.remove();
    for (const m of this.marks.values()) m.e.remove();
    this.tags.clear();
    this.marks.clear();
  }

  toast(text, ms = 2200) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add("on");
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.toastEl.classList.remove("on"), ms);
  }
  /**
   * A line said once at the table: Old Moth's tips appear as a little bookmark at the side, the Wayfarer's
   * as a paper slip pushed across the cloth (it never speaks aloud). Several in a row wait their turn.
   */
  note(speaker, text, ms = 6500) {
    this.notes.push({ speaker, text, ms });
    if (this.notes.length === 1) this._nextNote();
  }
  _nextNote() {
    const n = this.notes[0];
    if (!n) return;
    const e = this.noteEl;
    e.className = "hud-note note-" + n.speaker;
    e.innerHTML = "";
    el("b", "", e, n.speaker === "moth" ? "Old Moth" : "A slip from the Wayfarer");
    el("span", "", e, n.text);
    requestAnimationFrame(() => e.classList.add("on"));
    clearTimeout(this._nt);
    this._nt = setTimeout(() => {
      e.classList.remove("on");
      this._nt = setTimeout(() => {
        this.notes.shift();
        this._nextNote();
      }, 450);
    }, n.ms);
  }
  say(title, sub = "", ms = 2400) {
    this.caption.innerHTML = `<b>${title}</b>${sub ? `<span>${sub}</span>` : ""}`;
    this.caption.classList.add("on");
    clearTimeout(this._ct);
    this._ct = setTimeout(() => this.caption.classList.remove("on"), ms);
  }
  float(text, pos, kind = "") {
    if (!pos) return;
    const f = el("div", "hud-float " + kind, this.floats, text);
    f.style.left = pos.x + "px";
    f.style.top = pos.y + "px";
    setTimeout(() => f.remove(), 1300);
  }
  ask(text, onCancel) {
    this.prompt.innerHTML = "";
    el("span", "", this.prompt, text);
    if (onCancel) {
      const b = el("button", "btn btn-small", this.prompt, "Cancel");
      b.type = "button";
      b.onclick = onCancel;
    }
    this.prompt.hidden = false;
  }
  unask() {
    this.prompt.hidden = true;
  }

  /** The card reader: the full face, large, and every charm in words. */
  read(inst, live = {}, side = "right") {
    if (!inst) {
      this.reader.hidden = true;
      this._reading = null;
      return;
    }
    const key =
      inst.uid + ":" + live.strike + ":" + (live.heart ?? inst.heart) + ":" + !!figurePortrait(CARDS[inst.id].model);
    this.reader.classList.toggle("left", side === "left");
    if (this._reading === key) {
      this.reader.hidden = false;
      return;
    }
    this._reading = key;
    paintCardFace(this.readerCanvas, inst, { ...live, portrait: true });
    const def = CARDS[inst.id];
    const charms = (inst.charms || def.charms)
      .map((c) => `<p><b>${CHARMS[c].name}.</b> ${CHARMS[c].text}</p>`)
      .join("");
    const cost = inst.cost || def.cost;
    const costText =
      cost.glow != null
        ? `${cost.glow} Glow`
        : cost.snuff != null
          ? `Snuff ${cost.snuff} lamp${cost.snuff > 1 ? "s" : ""}`
          : `Discard ${cost.page} card${cost.page > 1 ? "s" : ""}`;
    this.readerText.innerHTML = `<h3>${def.name}</h3><p class="cost">Costs ${costText} · strike ${live.strike ?? inst.strike} · heart ${live.heart ?? inst.heart}</p>${charms}${def.special ? `<p>${def.text}</p>` : `<p class="flavour">${def.text}</p>`}`;
    this.reader.hidden = false;
  }
}
