// The thin paper layer over the 3D table: Hearth, Glow, Wick and the dial, floating numbers, a card
// reader (big face plus every charm explained), prompts for choices, and captions for big moments.
import { CHARMS } from "../content/charms.js";
import { CARDS } from "../content/cards.js";
import { paintCardFace, FACE_W, FACE_H } from "../table/card-face.js";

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
  tendUsed: "You have already tended this turn.",
  lit: "That lamp is already lit.",
  frozen: "That lamp is frozen solid.",
  notNeighbours: "Only neighbours can swap.",
};

export class Hud {
  constructor(root) {
    this.root = root;
    root.innerHTML = "";
    this.bar = el("div", "hud-bar", root);
    this.hearth = el("div", "hud-stat hud-hearth", this.bar);
    this.glow = el("div", "hud-stat hud-glow", this.bar);
    this.deck = el("div", "hud-stat hud-deck", this.bar);
    this.foeBar = el("div", "hud-bar hud-foe", root);
    this.foeName = el("div", "hud-foe-name", this.foeBar);
    this.wick = el("div", "hud-stat hud-wick", this.foeBar);
    this.dial = el("div", "hud-stat hud-dial", this.foeBar);
    this.hint = el("div", "hud-hint", root);
    this.actions = el("div", "hud-actions", root);
    this.endBtn = el("button", "btn btn-lantern", this.actions, "End turn");
    this.endBtn.type = "button";
    this.prompt = el("div", "hud-prompt", root);
    this.prompt.hidden = true;
    this.caption = el("div", "hud-caption", root);
    this.toastEl = el("div", "hud-toast", root);
    this.floats = el("div", "hud-floats", root);
    this.reader = el("div", "card-reader", root);
    this.reader.hidden = true;
    this.readerCanvas = el("canvas", "card-reader-face", this.reader);
    this.readerCanvas.width = FACE_W;
    this.readerCanvas.height = FACE_H;
    this.readerText = el("div", "card-reader-text", this.reader);
    this.hide();
  }
  show() {
    this.root.hidden = false;
  }
  hide() {
    this.root.hidden = true;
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
    this.hint.textContent =
      state.phase === "you"
        ? state.tendUsed
          ? "Drag a card to a lane. Tap your lantern to end the turn."
          : "Drag a card to a lane · tap a dark lamp to relight (2 Glow) · drag a card onto the deck box to tuck it"
        : "";
    this.root.classList.toggle("is-night", !!isN);
    this.endBtn.disabled = state.phase !== "you" || !!state.result;
  }

  toast(text, ms = 2200) {
    this.toastEl.textContent = text;
    this.toastEl.classList.add("on");
    clearTimeout(this._tt);
    this._tt = setTimeout(() => this.toastEl.classList.remove("on"), ms);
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
    const key = inst.uid + ":" + live.strike + ":" + (live.heart ?? inst.heart);
    this.reader.classList.toggle("left", side === "left");
    if (this._reading === key) {
      this.reader.hidden = false;
      return;
    }
    this._reading = key;
    paintCardFace(this.readerCanvas, inst, live);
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
