// The storybook screens: the interlude between two areas (the fallen Guardian's page beside the expedition map)
// and the page-by-page book used for the prologue, the ending with its credits, and rereading in the Journal.
import { getById, escapeHtml } from "../dom.js";
import { biomesById, WAVES_PER_BIOME } from "../../data/biomes.js";
import { bossByBiome } from "../../data/enemies.js";
import { ARRIVAL, GUARDIAN_FALLEN } from "../../data/story.js";
import { storyArt, mapSvg, ensureStoryDefs } from "../story-art.js";

export function showInterlude(ui, world) {
  if (world.state !== "interlude") return;
  ensureStoryDefs();
  const here = world.biomeFor(world.wave),
    next = world.biomeFor(world.wave + 1),
    guardian = bossByBiome[here.id];
  getById("interludeArt").innerHTML = storyArt(`guardian:${guardian}`);
  getById("interludeText").textContent = GUARDIAN_FALLEN[guardian] || "";
  const route = world.route,
    done = Math.floor(world.wave / WAVES_PER_BIOME) % route.length;
  // Endless laps start the road again from Blossom Meadow with every lantern already lit
  getById("interludeMap").innerHTML = mapSvg(route, done === 0 ? route.length : done);
  getById("interludeEyebrow").textContent = world.endless ? "ENDLESS · THE ROAD GOES ON" : "THE ROAD AHEAD";
  getById("interludeNext").textContent = next.name;
  getById("interludeArrival").textContent = ARRIVAL[next.id] || "";
  const seen = ui.g.store?.data?.seen;
  if (seen && guardian) seen[`story_fallen_${guardian}`] = true;
  ui.coverHud(true);
  getById("interlude").hidden = false;
  requestAnimationFrame(() => getById("interludeContinueBtn")?.focus({ preventScroll: true }));
}

export function hideInterlude(ui) {
  const box = getById("interlude");
  if (box) box.hidden = true;
  ui.coverHud(false);
}

// A book of pages: [{ art, text }]. options: eyebrow, credits ([[role, name]]), closing (an extra line under
// the last page), lastLabel (the last button), onDone(skipped). Returns false when another book is open.
export function openStory(ui, pages, options = {}) {
  const box = getById("story");
  if (!box || !pages.length) return false;
  ensureStoryDefs();
  const book = { pages, options, at: 0 };
  ui.story = book;
  const render = () => {
    const page = pages[book.at],
      last = book.at === pages.length - 1;
    getById("storyEyebrow").textContent = page.eyebrow || options.eyebrow || "";
    getById("storyArt").innerHTML = page.art ? storyArt(page.art) : "";
    const closing = last && options.closing ? `<span class="story-closing">${escapeHtml(options.closing)}</span>` : "";
    getById("storyText").innerHTML = escapeHtml(page.text) + closing;
    const credits = getById("storyCredits");
    credits.hidden = !(last && options.credits);
    if (last && options.credits)
      credits.innerHTML = options.credits
        .map(([role, name]) => `<div><span>${escapeHtml(role)}</span><b>${escapeHtml(name)}</b></div>`)
        .join("");
    getById("storyDots").innerHTML = pages.map((_, i) => `<i class="${i === book.at ? "on" : ""}"></i>`).join("");
    getById("storyNextBtn").firstChild.textContent = last ? options.lastLabel || "Close" : "Next";
    getById("storySkipBtn").hidden = last || pages.length < 2;
    const pageEl = box.querySelector(".book-page");
    pageEl.classList.remove("turn");
    void pageEl.offsetWidth;
    pageEl.classList.add("turn");
  };
  book.next = () => {
    if (ui.story !== book) return;
    if (book.at < pages.length - 1) {
      book.at++;
      ui.g.sound?.play("storyPage");
      render();
    } else book.close(false);
  };
  book.close = (skipped) => {
    if (ui.story !== book) return;
    ui.story = null;
    box.hidden = true;
    options.onDone?.(skipped);
  };
  render();
  box.hidden = false;
  ui.g.sound?.play("storyPage");
  requestAnimationFrame(() => getById("storyNextBtn")?.focus({ preventScroll: true }));
  return true;
}

export function bindStorybook(ui) {
  ui.click(getById("interludeContinueBtn"), () => ui.g.leaveInterlude());
  ui.click(getById("interludePauseBtn"), () => ui.g.pause());
  ui.click(getById("storyNextBtn"), () => ui.story?.next(), { sound: false });
  ui.click(getById("storySkipBtn"), () => ui.story?.close(true), { sound: false });
  getById("storyArt").addEventListener("click", () => ui.story?.next());
}

// The pages a player has read, for the Journal's Story tab
export function readPages(seen, pages) {
  return pages.filter((p) => seen?.[`story_${p.id}`]);
}

export function guardianLandName(guardian) {
  const land = Object.keys(bossByBiome).find((id) => bossByBiome[id] === guardian);
  return biomesById[land]?.name || "";
}
