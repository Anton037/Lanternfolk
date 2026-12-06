// The storybook pages laid over the table: title, story lines, stops (visitor, hearth, sewing, pond,
// tale), the Guardian's flame, endings, the deck and settings. Each screen is a promise that resolves
// with the Keeper's choice.
import { paintCardFace, FACE_W, FACE_H } from "../table/card-face.js";
import { CARDS, POOL_IDS } from "../content/cards.js";
import { CHARMS } from "../content/charms.js";
import { LINES, ENDINGS } from "../content/story.js";
import { SATCHELS } from "../content/satchels.js";
import { canSew, sewOn, addCard, tellStory, heal, MAX_HEARTH } from "../journey/run.js";
import { VIGNETTES } from "./vignettes.js";

const h = (tag, cls, parent, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (parent) parent.appendChild(e);
  return e;
};
const SPEAKER = { moth: "Old Moth", book: "", wayfarer: "The Wayfarer" };

export class Screens {
  constructor(root, audio) {
    this.root = root;
    this.audio = audio;
  }
  /** Open a page; `art` puts the ink headpiece of that kind of stop at its top. */
  open(cls = "", art = null) {
    this.close();
    const page = h("div", "page " + cls, this.root);
    const inner = h("div", "page-inner", page);
    if (art && VIGNETTES[art]) h("div", "page-art", inner, VIGNETTES[art]);
    this.current = page;
    requestAnimationFrame(() => page.classList.add("on"));
    this.audio?.play("page");
    return inner;
  }
  close() {
    if (this.current) {
      const p = this.current;
      p.classList.remove("on");
      setTimeout(() => p.remove(), 300);
      this.current = null;
    }
  }
  button(parent, label, cls = "") {
    const b = h("button", "btn " + cls, parent, label);
    b.type = "button";
    b.addEventListener("click", () => this.audio?.play("ui"));
    return b;
  }
  cardThumb(parent, entry, opts = {}) {
    const wrap = h("div", "thumb " + (opts.cls || ""), parent);
    const c = h("canvas", "", wrap);
    c.width = FACE_W;
    c.height = FACE_H;
    const def = CARDS[entry.id];
    const inst = {
      id: entry.id,
      uid: opts.uid || 1,
      charms: [...new Set([...def.charms, ...(entry.charms || [])])],
      told: !!entry.told,
      strike: def.strike + (entry.told ? 1 : 0),
      heart: def.heart + (entry.told ? 1 : 0),
      cost: def.cost,
    };
    paintCardFace(c, inst, { portrait: true });
    if (opts.caption) h("div", "thumb-cap", wrap, opts.caption);
    return wrap;
  }

  // ---------- title ----------
  title({ hasRun, meta }) {
    const p = this.open("page-title");
    h("div", "title-mark", p, `<span class="lf-lantern"></span>`);
    h("h1", "title", p, "Lanternfolk");
    h("p", "title-sub", p, "A cozy card journey by lamplight");
    const col = h("div", "title-buttons", p);
    return new Promise((resolve) => {
      if (hasRun) this.button(col, "Continue the journey", "btn-main").onclick = () => resolve("continue");
      this.button(col, hasRun ? "Start a new journey" : "Begin the journey", hasRun ? "" : "btn-main").onclick = () =>
        resolve("new");
      this.button(col, "The Almanac").onclick = () => resolve("almanac");
      this.button(col, "Settings").onclick = () => resolve("settings");
      const facts = [];
      if (meta.journeys) facts.push(`${meta.journeys} journey${meta.journeys > 1 ? "s" : ""} walked`);
      if (meta.calmed) facts.push(`${meta.calmed} Guardian${meta.calmed > 1 ? "s" : ""} calmed`);
      if (meta.endings.length) facts.push(`${meta.endings.length} ending${meta.endings.length > 1 ? "s" : ""} found`);
      if (meta.fromRiftline && !meta.journeys)
        facts.push("Riftline is now Lanternfolk: your sound settings came along.");
      h("p", "title-facts", p, facts.join(" · "));
      h("p", "title-version", p, `v${__LF_VERSION__}`);
    });
  }

  // ---------- satchels ----------
  /** Pick the satchel a journey starts with; satchels not yet open show how to open them. */
  satchel(open) {
    const p = this.open("page-satchel");
    h("h2", "", p, "Which satchel do you take?");
    h("p", "page-text", p, "Ten folk to start the road with. More join you on the way.");
    const row = h("div", "choice-row satchel-row", p);
    return new Promise((resolve) => {
      for (const [id, S] of Object.entries(SATCHELS)) {
        const ok = open.includes(id);
        const counts = {};
        for (const c of S.cards) counts[c] = (counts[c] || 0) + 1;
        const list = Object.entries(counts)
          .map(([c, n]) => CARDS[c].name + (n > 1 ? ` ×${n}` : ""))
          .join(", ");
        const b = this.button(
          row,
          `<b>${S.name}</b><span>${ok ? S.text : S.hint}</span>${ok ? `<em>${list}</em>` : ""}`,
          "btn-choice satchel" + (ok ? "" : " locked"),
        );
        if (ok) b.onclick = () => resolve(id);
        else b.disabled = true;
      }
      this.button(p, "Back").onclick = () => {
        this.close();
        resolve(null);
      };
    }).then((id) => {
      if (id) this.close();
      return id;
    });
  }

  /** A satchel has opened: Old Moth hands it over. */
  async newSatchel(id) {
    const S = SATCHELS[id];
    const p = this.open("page-story page-new-satchel");
    h("div", "speaker speaker-moth", p, "Old Moth");
    h("h2", "", p, `${S.name}`);
    h("p", "story-line", p, `“I kept this one back for you, Keeper.” ${S.text}`);
    const grid = h("div", "deck-grid satchel-cards", p);
    for (const c of [...new Set(S.cards)].slice(0, 4)) this.cardThumb(grid, { id: c }, { cls: "small" });
    await new Promise((resolve) => (this.button(p, "Thank you, Old Moth", "btn-main").onclick = resolve));
    this.close();
  }

  // ---------- the Almanac ----------
  /** Everything that carries between journeys: folk met, Guardians calmed, endings found. */
  almanac(meta) {
    const p = this.open("page-almanac");
    h("h2", "", p, "The Almanac");
    const met = new Set(meta.cardsMet);
    const all = [...POOL_IDS, "stagFlame", "glacierFlame"];
    const known = all.filter((id) => met.has(id)).length;
    h(
      "p",
      "page-text",
      p,
      `${meta.journeys} journey${meta.journeys === 1 ? "" : "s"} walked · ${meta.wins} reached the end · ${known} of ${all.length} folk met`,
    );
    // endings and Guardians
    const story = h("div", "almanac-row", p);
    for (const [id, E] of Object.entries(ENDINGS)) {
      const found = meta.endings.includes(id);
      h(
        "div",
        "almanac-ending " + (found ? "found" : ""),
        story,
        `<i>${id === "hush" ? "☾" : id === "keeper" ? "❂" : "✦"}</i><b>${found ? E.title : "An ending not yet found"}</b><span>${found ? "Found" : E.hint}</span>`,
      );
    }
    for (const [g, name] of [
      ["blossomStag", "The Blossom Stag"],
      ["iceCrystal", "The Ice Crystal"],
    ]) {
      const calmed = meta.guardians.includes(g);
      h(
        "div",
        "almanac-ending " + (calmed ? "found" : ""),
        story,
        `<i>${g === "blossomStag" ? "❀" : "❄"}</i><b>${calmed ? name : "A Guardian not yet calmed"}</b><span>${calmed ? "Calmed" : "Waits at the end of its land"}</span>`,
      );
    }
    // the folk, land by land: met ones painted, the others a pencil outline
    const groups = [
      ["The Keeper's folk", all.filter((id) => CARDS[id].land === "neutral")],
      ["Blossom Meadow", all.filter((id) => CARDS[id].land === "blossomMeadow" && !CARDS[id].flame)],
      ["Snow Ridge", all.filter((id) => CARDS[id].land === "snowRidge" && !CARDS[id].flame)],
      ["Guardian flames", all.filter((id) => CARDS[id].flame)],
    ];
    const scratch = document.createElement("canvas");
    scratch.width = FACE_W;
    scratch.height = FACE_H;
    for (const [title, ids] of groups) {
      h("h3", "almanac-land", p, `${title} <span>${ids.filter((id) => met.has(id)).length}/${ids.length}</span>`);
      const grid = h("div", "almanac-grid", p);
      for (const id of ids) {
        const cell = h("div", "almanac-card " + (met.has(id) ? "met" : "unmet"), grid);
        if (met.has(id)) {
          // painted at full size once, kept as a small picture (a full canvas per card would cost a lot of memory)
          const def = CARDS[id];
          paintCardFace(
            scratch,
            { id, uid: 1, charms: def.charms, strike: def.strike, heart: def.heart, cost: def.cost },
            { portrait: true },
          );
          const c = h("canvas", "", cell);
          c.width = 128;
          c.height = 178;
          c.getContext("2d").drawImage(scratch, 0, 0, 128, 178);
          cell.title = def.name;
        } else h("div", "almanac-unknown", cell, "?");
      }
    }
    return new Promise((resolve) => (this.button(p, "Close the Almanac", "btn-main").onclick = resolve)).then(() =>
      this.close(),
    );
  }

  // ---------- story lines ----------
  async tell(ids, { cls = "" } = {}) {
    for (const id of ids) {
      const L = LINES[id];
      if (!L) continue;
      const p = this.open("page-story " + cls);
      if (SPEAKER[L.speaker]) h("div", "speaker speaker-" + L.speaker, p, SPEAKER[L.speaker]);
      else p.classList.add("book-voice");
      const t = h("p", "story-line", p);
      t.dataset.line = id;
      // write the line out a few letters at a time, like ink running from a pen
      let i = 0;
      const full = L.text;
      await new Promise((resolve) => {
        const timer = setInterval(() => {
          i += 2;
          t.textContent = full.slice(0, i);
          if (i >= full.length) clearInterval(timer);
        }, 16);
        const go = this.button(p, "Continue", "btn-main");
        // a tap anywhere on the page (or Enter / Space) first finishes the line, then turns the page
        const advance = (e) => {
          e?.stopPropagation?.();
          if (i < full.length) {
            i = full.length;
            t.textContent = full;
            clearInterval(timer);
            return;
          }
          clearInterval(timer);
          window.removeEventListener("keydown", onKey);
          resolve();
        };
        const onKey = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            advance();
          }
        };
        go.onclick = advance;
        p.onclick = advance;
        window.addEventListener("keydown", onKey);
      });
    }
    this.close();
  }

  // ---------- pick a card from the deck ----------
  pickDeck(run, { title, text, filter = () => true, cancel = "Never mind", note } = {}) {
    const p = this.open("page-deck");
    h("h2", "", p, title);
    if (text) h("p", "page-text", p, text);
    const grid = h("div", "deck-grid", p);
    return new Promise((resolve) => {
      run.deck.forEach((c, i) => {
        const ok = filter(c, i);
        const t = this.cardThumb(grid, c, { uid: i + 1, cls: ok ? "can" : "cannot", caption: note ? note(c, i) : "" });
        if (ok)
          t.onclick = () => {
            this.audio?.play("pick");
            resolve(i);
          };
      });
      if (cancel) this.button(p, cancel).onclick = () => resolve(-1);
    });
  }

  showDeck(run) {
    return this.pickDeck(run, {
      title: "Your deck",
      text: `${run.deck.length} cards · Hearth ${run.hearth}/${MAX_HEARTH} · ${run.glimmers} Glimmers${run.threads.length ? ` · threads: ${run.threads.map((t) => CHARMS[t].name).join(", ")}` : ""}`,
      filter: () => false,
      cancel: "Close",
    });
  }

  // ---------- stops ----------
  async visitor(run, offers) {
    for (;;) {
      const p = this.open("page-visitor", "visitor");
      h("h2", "", p, "A visitor on the road");
      h("p", "page-text", p, `“Folk and threads, fair prices.” You have <b>${run.glimmers}</b> Glimmers.`);
      const grid = h("div", "deck-grid shop", p);
      const choice = await new Promise((resolve) => {
        offers.forEach((o, i) => {
          if (o.sold) return;
          if (o.card) {
            const t = this.cardThumb(
              grid,
              { id: o.card },
              { uid: 50 + i, cls: run.glimmers >= o.price ? "can" : "cannot", caption: `${o.price} Glimmers` },
            );
            if (run.glimmers >= o.price) t.onclick = () => resolve(i);
          } else {
            const t = h(
              "div",
              "thread-offer " + (run.glimmers >= o.price ? "can" : "cannot"),
              grid,
              `<span class="thread-dot" style="background:#${CHARMS[o.thread].thread.toString(16).padStart(6, "0")}"></span><b>${CHARMS[o.thread].name} thread</b><p>${CHARMS[o.thread].text}</p><em>${o.price} Glimmers</em>`,
            );
            if (run.glimmers >= o.price) t.onclick = () => resolve(i);
          }
        });
        this.button(p, "Walk on").onclick = () => resolve(-1);
      });
      if (choice < 0) break;
      const o = offers[choice];
      run.glimmers -= o.price;
      o.sold = true;
      if (o.card) addCard(run, o.card);
      else run.threads.push(o.thread);
      this.onChange?.();
      this.audio?.play("coin");
    }
    this.close();
  }

  async hearth(run) {
    const p = this.open("page-hearth", "hearth");
    h("h2", "", p, "A fire by the path");
    h("p", "page-text", p, `Your Hearth is ${run.hearth} of ${MAX_HEARTH}.`);
    const row = h("div", "choice-row", p);
    const c = await new Promise((resolve) => {
      const full = run.hearth >= MAX_HEARTH;
      this.button(
        row,
        `<b>Rest</b><span>${full ? "Your Hearth is already full" : `Warm up: +${Math.min(4, MAX_HEARTH - run.hearth)} Hearth`}</span>`,
        "btn-choice",
      ).onclick = () => resolve("rest");
      this.button(
        row,
        `<b>Tell a story</b><span>One card is “told”: +1 strike, +1 heart</span>`,
        "btn-choice",
      ).onclick = () => resolve("tell");
    });
    const i =
      c === "rest"
        ? -1
        : await this.pickDeck(run, {
            title: "Which card hears the story?",
            filter: (x) => !x.told,
            cancel: "Rest instead",
          });
    if (i >= 0) tellStory(run, i);
    else heal(run, 4);
    this.onChange?.();
    this.audio?.play("heal");
    this.close();
  }

  async sewing(run, offered) {
    const threads = run.threads.length ? run.threads : offered;
    const p = this.open("page-sewing", "sewing");
    h("h2", "", p, "Old Moth's sewing stool");
    h(
      "p",
      "page-text",
      p,
      run.threads.length
        ? "Choose one of your threads."
        : "You have no threads yet, so Old Moth offers one from the sewing tin.",
    );
    const grid = h("div", "deck-grid shop", p);
    const ti = await new Promise((resolve) => {
      threads.forEach((t, i) => {
        const el = h(
          "div",
          "thread-offer can",
          grid,
          `<span class="thread-dot" style="background:#${CHARMS[t].thread.toString(16).padStart(6, "0")}"></span><b>${CHARMS[t].name}</b><p>${CHARMS[t].text}</p>`,
        );
        el.onclick = () => resolve(i);
      });
      this.button(p, "Not now").onclick = () => resolve(-1);
    });
    if (ti < 0) return this.close();
    const thread = threads[ti];
    const ci = await this.pickDeck(run, {
      title: `Sew ${CHARMS[thread].name} onto…`,
      text: "A card holds at most two charms.",
      filter: (_, i) => canSew(run, i, thread),
      cancel: "Not now",
    });
    if (ci >= 0 && sewOn(run, ci, thread)) {
      if (run.threads.length) run.threads.splice(ti, 1);
      this.audio?.play("sew");
      this.onChange?.();
    }
    this.close();
  }

  async pond(run) {
    const p = this.open("page-pond", "pond");
    h("h2", "", p, "The reflecting pond");
    const row = h("div", "choice-row", p);
    const c = await new Promise((resolve) => {
      this.button(row, `<b>Copy a card</b><span>Its reflection joins your deck</span>`, "btn-choice").onclick = () =>
        resolve("copy");
      this.button(row, `<b>Let one drift away</b><span>Remove a card from your deck</span>`, "btn-choice").onclick =
        () => resolve("remove");
      this.button(row, `<b>Walk on</b><span>Leave the water still</span>`, "btn-choice").onclick = () => resolve(null);
    });
    if (c === "copy") {
      const i = await this.pickDeck(run, { title: "Which card looks into the water?" });
      if (i >= 0) run.deck.push({ ...run.deck[i], charms: [...run.deck[i].charms] });
      this.onChange?.();
    } else if (c === "remove") {
      const i = await this.pickDeck(run, { title: "Which card drifts away?", filter: () => run.deck.length > 5 });
      if (i >= 0) run.deck.splice(i, 1);
      this.onChange?.();
    }
    this.close();
  }

  async tale(run, tale) {
    const p = this.open("page-tale", "tale");
    h("h2", "", p, tale.title);
    h("p", "story-line", p, tale.text);
    const row = h("div", "choice-row", p);
    const i = await new Promise((resolve) =>
      tale.options.forEach((o, k) => (this.button(row, `<b>${o.label}</b>`, "btn-choice").onclick = () => resolve(k))),
    );
    const o = tale.options[i];
    const p2 = this.open("page-tale");
    h("h2", "", p2, tale.title);
    h("p", "story-line", p2, o.result);
    const gifts = [];
    if (o.give.card) gifts.push(`${CARDS[o.give.card].name} joins your deck`);
    if (o.give.glimmers) gifts.push(`+${o.give.glimmers} Glimmers`);
    if (o.give.thread) gifts.push(`a ${CHARMS[o.give.thread].name} thread`);
    if (o.give.hearth) gifts.push(`${o.give.hearth > 0 ? "+" : ""}${o.give.hearth} Hearth`);
    h("p", "page-text gifts", p2, gifts.join(" · "));
    await new Promise((resolve) => (this.button(p2, "Continue", "btn-main").onclick = resolve));
    this.close();
    return o.give;
  }

  flame(guardianName, flameCard) {
    const p = this.open("page-flame", "flame");
    h("h2", "", p, `${guardianName}: its flame`);
    h("p", "page-text", p, "The Guardian is calm. Its flame burns small and steady in your hands.");
    const row = h("div", "choice-row", p);
    this.cardThumb(row, { id: flameCard }, { cls: "small" });
    return new Promise((resolve) => {
      this.button(
        row,
        `<b>Kindle its lantern</b><span>Light returns to the land. The story remembers.</span>`,
        "btn-choice",
      ).onclick = () => resolve("kindle");
      this.button(
        row,
        `<b>Take the flame</b><span>Its card joins your deck. The land stays dim.</span>`,
        "btn-choice",
      ).onclick = () => resolve("take");
    });
  }

  ending(title, line, { id = "dawn" } = {}) {
    const p = this.open("page-story page-ending ending-" + id);
    h("div", "ending-mark", p, id === "hush" || id === "pause" ? "☾" : id === "keeper" ? "❂" : "✦");
    h("h2", "", p, title);
    h("p", "story-line", p, LINES[line]?.text || "");
    return new Promise((resolve) => (this.button(p, "Close the book", "btn-main").onclick = resolve));
  }

  /** The menu at the table: back to the duel, settings, or get up (the duel is saved). */
  duelMenu() {
    const p = this.open("page-menu");
    h("h2", "", p, "The table");
    h(
      "p",
      "page-text",
      p,
      "Your duel is saved as it is. Leave the table, and it waits for you behind “Continue the journey”.",
    );
    return new Promise((resolve) => {
      const row = h("div", "title-buttons", p);
      this.button(row, "Back to the table", "btn-main").onclick = () => resolve("back");
      this.button(row, "Settings").onclick = () => resolve("settings");
      this.button(row, "Leave the table").onclick = () => resolve("leave");
    });
  }

  settings(save, apply) {
    const p = this.open("page-settings");
    h("h2", "", p, "Settings");
    const s = save.settings;
    const slider = (label, key) => {
      const row = h("label", "set-row", p, `<span>${label}</span>`);
      const inp = h("input", "", row);
      inp.type = "range";
      inp.min = 0;
      inp.max = 1;
      inp.step = 0.05;
      inp.value = s[key];
      inp.oninput = () => {
        s[key] = +inp.value;
        apply();
        save.write();
      };
    };
    slider("Volume", "master");
    slider("Music", "music");
    slider("Sounds", "sfx");
    slider("Room and outside", "room");
    const tog = (label, key) => {
      const row = h("label", "set-row set-toggle", p, `<span>${label}</span>`);
      const inp = h("input", "", row);
      inp.type = "checkbox";
      inp.checked = !!s[key];
      inp.onchange = () => {
        s[key] = inp.checked;
        apply();
        save.write();
      };
    };
    tog("Mute", "muted");
    tog("Performance overlay", "performanceOverlay");
    const sp = h("label", "set-row set-toggle", p, `<span>Fast animations</span>`);
    const spi = h("input", "", sp);
    spi.type = "checkbox";
    spi.checked = s.speed > 1;
    spi.onchange = () => {
      s.speed = spi.checked ? 1.6 : 1;
      apply();
      save.write();
    };
    return new Promise((resolve) => (this.button(p, "Done", "btn-main").onclick = () => (this.close(), resolve())));
  }
}
