// The paper cards over the book: title, the chapter book, Old Moth's story cards, page results, pause and
// settings. Each screen returns a promise that settles with the player's choice.
import { FORM_ICON } from "./hud.js";

const root = () => document.getElementById("screens");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const fmtTime = (s) => {
  if (s === undefined || s === null) return "-";
  const m = Math.floor(s / 60),
    r = s - m * 60;
  return `${m}:${r < 10 ? "0" : ""}${r.toFixed(1)}`;
};

function mount(html, cls = "dim") {
  const el = document.createElement("div");
  el.className = "screen " + cls;
  el.innerHTML = html;
  root().appendChild(el);
  return el;
}
function close(el) {
  el.style.transition = "opacity .2s";
  el.style.opacity = "0";
  setTimeout(() => el.remove(), 200);
}
/** Wire a screen's buttons: data-v values resolve; Enter picks the focused or primary button; Esc the data-esc. */
function choose(el, sfx) {
  return new Promise((resolve) => {
    const btns = [...el.querySelectorAll("button[data-v]")];
    const done = (v) => {
      removeEventListener("keydown", key);
      sfx?.play("ui");
      close(el);
      resolve(v);
    };
    btns.forEach((b) => b.addEventListener("click", () => !b.disabled && done(b.dataset.v)));
    const key = (e) => {
      if (e.repeat) return;
      const list = btns.filter((b) => !b.disabled);
      const i = list.indexOf(document.activeElement);
      if (e.code === "Enter" || e.code === "Space" || e.code === "KeyJ") {
        e.preventDefault();
        (list[i] || el.querySelector("button.primary:not(:disabled)") || list[0])?.click();
      } else if (["ArrowDown", "ArrowRight", "KeyS", "KeyD", "Tab"].includes(e.code)) {
        e.preventDefault();
        list[(i + 1) % list.length]?.focus();
      } else if (["ArrowUp", "ArrowLeft", "KeyW", "KeyA"].includes(e.code)) {
        e.preventDefault();
        list[(i - 1 + list.length) % list.length]?.focus();
      } else if (e.code === "Escape" || e.code === "KeyP") {
        const b = el.querySelector("[data-esc]");
        if (b) {
          e.preventDefault();
          b.click();
        }
      }
    };
    setTimeout(() => addEventListener("keydown", key), 120);
    (el.querySelector("button.primary:not(:disabled)") || btns[0])?.focus({ preventScroll: true });
  });
}

export function createScreens(sfx) {
  return {
    title() {
      const el = mount(
        `<div class="title"><h1>Lanternfolk</h1><div class="sub">a folded-paper adventure</div><div class="press">Press any key or tap to open the book</div></div><div class="version">${__LF_VERSION__}</div>`,
        "",
      );
      return new Promise((resolve) => {
        const go = (e) => {
          if (e.type === "keydown" && e.repeat) return;
          removeEventListener("keydown", go);
          removeEventListener("pointerdown", go);
          close(el);
          resolve(e.type === "pointerdown" && e.pointerType === "touch" ? "touch" : "keys");
        };
        setTimeout(() => {
          addEventListener("keydown", go);
          addEventListener("pointerdown", go);
        }, 250);
      });
    },

    async story(cards) {
      for (const c of cards) {
        const el = mount(
          `<div class="card"><div class="who">${esc(c.who)}</div><p>${esc(c.text)}</p><div class="btns"><button class="btn primary" data-v="next">Turn the page</button></div></div>`,
        );
        sfx.play("page");
        await choose(el, null);
      }
    },

    book(chapters, save, device) {
      const html = chapters
        .map((ch, ci) => {
          const open = ch.levels.some((l) => save.unlocked.includes(l.id));
          const rows = ch.levels
            .map((l) => {
              const ok = save.unlocked.includes(l.id);
              const b = save.best[l.id];
              let meta = "";
              if (b) {
                meta = l.boss
                  ? `<span class="grade">${esc(b.grade || "")}</span> ${fmtTime(b.time)}`
                  : `✦ ${b.glimmers || 0}/${b.total ?? "?"}${b.page ? " · page ✓" : ""} · ${fmtTime(b.time)}`;
              }
              return `<button class="btn lv" data-v="${l.id}" ${ok ? "" : "disabled"}><span class="nm">${esc(l.id)} ${esc(l.name)}</span><span class="meta">${ok ? meta : "locked"}</span></button>`;
            })
            .join("");
          return `<div class="card chapter ${open ? "" : "locked"}"><div class="num">Chapter ${ci + 1}</div><h2>${esc(ch.name)}</h2>${rows}</div>`;
        })
        .join("");
      const el = mount(
        `<div><div class="book">${html}</div><div class="btns"><button class="btn" data-v="settings">Settings</button><button class="btn" data-v="story" >Read the story</button><button class="btn" data-v="install" hidden disabled>Install as an app</button></div></div>`,
      );
      // the browser offers installing when it likes, maybe after the book opened
      const inst = el.querySelector('[data-v="install"]');
      const offer = () => (inst.hidden = inst.disabled = !device?.canInstall());
      offer();
      const stop = device?.onInstallChange(offer);
      // focus the newest open page
      const open = [...el.querySelectorAll("button.lv:not(:disabled)")];
      setTimeout(() => open[open.length - 1]?.focus({ preventScroll: true }), 30);
      return choose(el, sfx).finally(() => stop?.());
    },

    results(def, r, fresh, { last }) {
      const rows = [];
      if (def.boss) {
        rows.push(["Time", fmtTime(r.time) + (fresh.time ? '<span class="new">best!</span>' : "")]);
        rows.push(["Parries", r.parries]);
        rows.push(["Best parry chain", r.best]);
        rows.push(["Hits taken", r.hits]);
        rows.push(["Retries", r.deaths]);
      } else {
        rows.push(["Time", fmtTime(r.time) + (fresh.time ? '<span class="new">best!</span>' : "")]);
        rows.push([
          "Glimmers",
          `${r.glimmers} / ${r.total}` + (fresh.glimmers ? '<span class="new">best!</span>' : ""),
        ]);
        rows.push(["Lost page", r.pageExists ? (r.page ? "found ✓" : "still hidden") : "-"]);
        rows.push(["Parries", r.parries]);
        rows.push(["Retries", r.deaths]);
      }
      const el = mount(
        `<div class="card"><div class="who">${esc(def.id)} · page restored</div><h2>${esc(def.name)}</h2>${def.boss ? `<div class="big-grade">${esc(r.grade)}</div>` : ""}<div class="stats">${rows.map(([k, v]) => `<div>${k}</div><div class="v">${v}</div>`).join("")}</div><div class="btns">${def.boss ? '<button class="btn" data-v="postcard">Save a postcard</button>' : ""}<button class="btn" data-v="retry">Play again</button><button class="btn" data-v="book">The book</button>${last ? "" : '<button class="btn primary" data-v="next">Next page</button>'}</div></div>`,
      );
      return choose(el, sfx);
    },

    pause(canRestart = true) {
      const el = mount(
        `<div class="card" style="text-align:center"><h2>Paused</h2><div class="btns" style="flex-direction:column"><button class="btn primary" data-v="resume" data-esc>Resume</button>${canRestart ? '<button class="btn" data-v="restart">Restart this page</button>' : ""}<button class="btn" data-v="settings">Settings</button><button class="btn" data-v="book">Back to the book</button></div></div>`,
      );
      return choose(el, sfx);
    },

    settings(save, apply, device) {
      const s = save.settings;
      // phones follow the setting on every tap; elsewhere the box just shows and switches full screen now
      const coarse = matchMedia("(pointer: coarse)").matches;
      const full = device?.canFull() ? (coarse ? s.fullscreen : device.isFull()) : null;
      const el = mount(`<div class="card"><h2>Settings</h2>
        <div class="set">
          <label for="sMusic">Music</label><input id="sMusic" type="range" min="0" max="1" step="0.05" value="${s.music}">
          <label for="sSfx">Sounds</label><input id="sSfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}">
          <label for="sVib">Vibration (Android)</label><input id="sVib" type="checkbox" ${s.vibrate ? "checked" : ""}>
          ${full === null ? "" : `<label for="sFull">Full screen</label><input id="sFull" type="checkbox" ${full ? "checked" : ""}>`}
          <label for="sPerf">Performance overlay</label><input id="sPerf" type="checkbox" ${s.perf ? "checked" : ""}>
        </div>
        ${
          matchMedia("(pointer: coarse)").matches
            ? '<div class="keys"><div><b>Move</b> left pad</div><div><b>Jump</b> big button</div><div><b>Crouch, drop</b> pull the pad down</div><div><b>Act</b> Act button</div><div><b>Refold</b> tap a form</div><div><b>Parry, Slip</b> their buttons</div></div>'
            : '<div class="keys"><div><b>Move</b> A D / arrows</div><div><b>Jump</b> Space / W</div><div><b>Act</b> J / left click</div><div><b>Parry</b> K / right click</div><div><b>Slip</b> L / Shift</div><div><b>Refold</b> 1 2 3 / Q E</div><div><b>Crouch, drop</b> S / Down</div><div><b>Pause</b> Esc / P</div></div>'
        }
        <div class="btns"><button class="btn primary" data-v="back" data-esc>Done</button></div></div>`);
      const bind = (id, key, num = true) =>
        el.querySelector(id).addEventListener("input", (e) => {
          s[key] = num ? Number(e.target.value) : e.target.checked;
          apply(key);
        });
      bind("#sMusic", "music");
      bind("#sSfx", "sfx");
      bind("#sVib", "vibrate", false);
      bind("#sPerf", "perf", false);
      if (full !== null) bind("#sFull", "fullscreen", false);
      return choose(el, sfx);
    },

    learned(form, text) {
      const el = mount(
        `<div class="card" style="text-align:center"><div style="width:96px;height:96px;margin:0 auto">${FORM_ICON[form] || ""}</div><h2>${esc(text.title)}</h2><p>${esc(text.body)}</p><div class="btns"><button class="btn primary" data-v="ok">Fold it</button></div></div>`,
      );
      sfx.play("refold", { form });
      return choose(el, null);
    },
  };
}
