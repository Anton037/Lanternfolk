// Lanternfolk: boot and the journey. Creates the 3D table, sound, save and screens, runs the frame
// loop, and walks the Keeper through title -> story -> land map -> stops -> Guardian -> next land -> ending.
import { TableScene } from "./table/table-scene.js";
import { MapView } from "./table/map-view.js";
import { DuelController } from "./table/duel-controller.js";
import { chooseCard } from "./table/choice-view.js";
import { loadCardFonts } from "./table/card-face.js";
import { figurePortrait } from "./table/figure-portraits.js";
import { setAnimSpeed } from "./table/tween.js";
import { Audio } from "./sound/audio.js";
import { Music } from "./sound/music.js";
import { Hud } from "./ui/hud.js";
import { Screens } from "./ui/screens.js";
import { createPerformanceReadout } from "./ui/performance-readout.js";
import { watchOrientation, holdLandscape } from "./ui/orientation.js";
import { Save } from "./journey/save.js";
import {
  newRun,
  addCard,
  land,
  reachable,
  walkTo,
  encounterFor,
  cardChoices,
  threadChoices,
  glimmersFor,
  priceOf,
  chooseFlame,
  deckEntries,
  nextTale,
  applyGift,
  LAND_NAMES,
  MAX_HEARTH,
  STOP_INFO,
} from "./journey/run.js";
import { CARDS } from "./content/cards.js";
import { CHARMS } from "./content/charms.js";
import { ENCOUNTERS } from "./content/encounters.js";
import { ENDINGS, LINES, endingFor } from "./content/story.js";
import { SATCHELS, satchelsOpen } from "./content/satchels.js";

const $ = (id) => document.getElementById(id);
// ?duel=<encounter id> sits straight down at a duel (testing, screenshots) on a scratch save that only borrows
// the player's settings, so the real journey and progress are never touched
const testDuel = new URLSearchParams(location.search).get("duel");
function scratchStorage() {
  const mem = new Map();
  try {
    const real = JSON.parse(localStorage.getItem("lanternfolk.save.v1") || "null");
    mem.set("lanternfolk.save.v1", JSON.stringify({ settings: real?.settings || {}, meta: { tutorial: true } }));
  } catch {
    /* no settings to borrow */
  }
  return {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };
}
const save = new Save(testDuel ? scratchStorage() : undefined);
const audio = new Audio("");
const music = new Music(audio);
const hud = new Hud($("hud"));
const screens = new Screens($("pages"), audio);
const perf = createPerformanceReadout($("perf"));
const bar = $("bar");
let table = null,
  mapView = null;

function applySettings() {
  const s = save.settings;
  audio.volumes = { master: s.master, music: s.music, sfx: s.sfx, room: s.room };
  audio.muted = s.muted;
  audio.applyVolumes();
  setAnimSpeed(s.speed || 1);
}

// ---------- the top bar during a journey ----------
function updateBar(run) {
  if (!run) {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  $("bar-land").textContent = LAND_NAMES[land(run)] || "";
  $("bar-hearth").innerHTML = `<b>${run.hearth}</b>/${MAX_HEARTH} Hearth`;
  $("bar-glim").innerHTML = `<b>${run.glimmers}</b> Glimmers`;
  $("bar-deck").innerHTML = `Deck <b>${run.deck.length}</b>`;
}
let currentRun = null;
// a purchase, a sewn charm or a change at the pond shows in the top bar straight away
screens.onChange = () => updateBar(currentRun);
$("bar-deck").onclick = () =>
  currentRun && !screens.current && screens.showDeck(currentRun).then(() => screens.close());
$("bar-settings").onclick = () => !screens.current && screens.settings(save, applySettings);

// ---------- frame loop ----------
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t0 = performance.now();
  try {
    table.frame(dt);
    // slow devices step the resolution (then shadow size and MSAA) down, and back up once frames are on time
    table.engine.updateAdaptiveScale(now, 1000 / 60);
  } catch (err) {
    console.error(err);
  }
  perf.update(now, performance.now() - t0, save.settings.performanceOverlay);
  requestAnimationFrame(loop);
}

// ---------- duels ----------
let activeDuel = null;
async function runDuel(run, node) {
  const enc = encounterFor(node);
  mapView.hide();
  updateBar(null);
  table.showHands = true;
  if (enc.guardian && !run.duel) await screens.tell([`guardian_${enc.guardian}_before`]);
  if (!save.meta.tutorial && !run.duel) {
    await screens.tell(["first_duel", "first_turn"]);
    save.meta.tutorial = true;
    save.write();
  }
  hud.teach = save.meta.duels < 3;
  if (!run.duel) {
    save.meta.duels++;
    save.write();
  }
  const dc = new DuelController({
    table,
    hud,
    audio,
    music,
    opts: {
      deck: deckEntries(run),
      hearth: run.hearth,
      foe: enc,
      seed: (run.seed + run.visited.length * 7919) | 0,
      resume: run.duel || null,
      onMenu: async () => {
        for (;;) {
          const c = await screens.duelMenu();
          if (c === "settings") {
            await screens.settings(save, applySettings);
            continue;
          }
          screens.close();
          if (c === "leave") dc.leave();
          return;
        }
      },
      tell: (id) => {
        const L = LINES[id];
        if (!L || save.meta.heard.includes(id)) return false;
        save.meta.heard.push(id);
        save.write();
        hud.note(L.speaker, L.text);
        return true;
      },
      onTurn: (st) => {
        if (st.result) return;
        run.duel = st;
        run.hearth = st.you.hearth;
        save.run = run;
      },
    },
  });
  activeDuel = dc;
  const res = await dc.start();
  activeDuel = null;
  save.meet(res.seen || []);
  if (res.left) {
    run.duel = res.state;
    run.hearth = res.state.you.hearth;
    save.run = run;
    return res;
  }
  run.duel = null;
  run.hearth = res.hearth;
  save.write();
  return { ...res, enc };
}

async function rewards(run, node, enc) {
  const g = glimmersFor(node.kind, run);
  run.glimmers += g;
  run.duelsWon++;
  audio.play("coin");
  hud.toast(`+${g} Glimmers for the jar`);
  if (node.kind === "guardian") return;
  const ids = cardChoices(run, { rareBias: node.kind === "elite" ? 1 : 0 });
  save.meet(ids);
  const insts = ids.map((id, i) => ({
    id,
    uid: 900 + i,
    strike: CARDS[id].strike,
    heart: CARDS[id].heart,
    charms: CARDS[id].charms,
    cost: CARDS[id].cost,
  }));
  const pick = await chooseCard(table, hud, audio, insts, {
    title: "The Wayfarer offers three",
    sub: "Tap one to add it to your deck",
  });
  if (pick >= 0) addCard(run, ids[pick]);
  if (node.kind === "elite") {
    const t = threadChoices(run, 1)[0];
    run.threads.push(t);
    hud.toast(`You found a ${CHARMS[t].name} thread. Old Moth can sew it on.`, 3200);
  }
}

/** Old Moth explains a kind of stop the first time the Keeper reaches one, and never again. */
async function greet(id) {
  if (save.meta.heard.includes(id)) return;
  save.meta.heard.push(id);
  save.write();
  await screens.tell([id]);
}

// ---------- a journey ----------
async function journey(run) {
  currentRun = run;
  for (;;) {
    save.run = run;
    if (run.stage === "ending") break;
    const L = land(run);
    table.setLand(L);
    audio.setRoom(L);
    // a fight in progress (saved mid-duel) picks up where it was
    let node = run.at ? run.map.nodes[run.at] : null;
    const resumeFight = node && run.duel && ["duel", "elite", "guardian"].includes(node.kind);
    if (!resumeFight) {
      if (!run.at && !run.visited.length) await screens.tell([`land_${L}`]);
      music.play("map_" + L);
      music.setNight(false);
      table.nightTarget = 0.25;
      mapView.show(run);
      updateBar(run);
      const id = await mapView.choose(reachable(run));
      audio.play("page");
      walkTo(run, id);
      await mapView.walk(id);
      save.run = run;
      node = run.map.nodes[id];
    }
    if (["duel", "elite", "guardian"].includes(node.kind)) {
      const res = await runDuel(run, node);
      if (res.left) return;
      if (!res.won) {
        save.meta.journeys++;
        save.run = null;
        await screens.ending("The tale pauses", "pause", { id: "pause" });
        screens.close();
        return;
      }
      table.nightTarget = 0.25;
      await rewards(run, node, res.enc);
      if (node.kind === "guardian") {
        save.meta.calmed++;
        if (!save.meta.guardians.includes(res.enc.guardian)) save.meta.guardians.push(res.enc.guardian);
        for (const id of satchelsOpen(save.meta))
          if (id !== "lamplighter" && !save.meta.satchels.includes(id))
            hud.toast(`${SATCHELS[id].name} opens for your next journey.`, 4200);
        await screens.tell(["guardian_calmed"]);
        const flameCard = res.enc.guardian === "blossomStag" ? "stagFlame" : "glacierFlame";
        const choice = await screens.flame(res.enc.name, flameCard);
        screens.close();
        await screens.tell([`${choice}_${res.enc.guardian}`]);
        if (choice === "take") save.meet([flameCard]);
        await table.opponent.setGuardian(null);
        chooseFlame(run, res.enc.guardian, choice);
      }
      continue;
    }
    // the gentle stops: the map stays open behind the page
    updateBar(run);
    if (node.kind === "hearth") {
      music.play("camp_" + L);
      audio.setRoom(L, { camp: true });
      await greet("hearth_hello");
      await screens.hearth(run);
      audio.setRoom(L);
    } else if (node.kind === "visitor") {
      await greet("visitor_hello");
      const cards = cardChoices(run, { count: 3, rareBias: 0.5 });
      const offers = [
        ...cards.map((c) => ({ card: c, price: priceOf(c) })),
        ...threadChoices(run, 1).map((t) => ({ thread: t, price: 6 })),
      ];
      save.meet(cards);
      await screens.visitor(run, offers);
    } else if (node.kind === "sewing") {
      await greet("sewing_hello");
      await screens.sewing(run, threadChoices(run, 3));
    } else if (node.kind === "pond") {
      await greet("pond_hello");
      await screens.pond(run);
    } else if (node.kind === "tale") {
      const give = await screens.tale(run, nextTale(run));
      applyGift(run, give);
      if (give.card) save.meet([give.card]);
    }
    updateBar(run);
  }
  // the ending of the first page
  mapView.hide();
  updateBar(null);
  const id = endingFor(run.flames);
  const E = ENDINGS[id];
  music.play("title");
  save.meta.journeys++;
  save.meta.wins++;
  if (!save.meta.endings.includes(id)) save.meta.endings.push(id);
  for (const sid of satchelsOpen(save.meta))
    if (sid !== "lamplighter" && !save.meta.satchels.includes(sid))
      hud.toast(`${SATCHELS[sid].name} opens for your next journey.`, 4200);
  save.run = null;
  hud.say(E.title, "", 4200);
  await table.endingMoment(id, audio);
  await screens.ending(E.title, E.line, { id });
  await screens.tell(["next_page"]);
  table.endingDone();
}

// ---------- title ----------
/** Satchels that opened since the Keeper last sat at the title get their own page, once. */
async function announceSatchels() {
  for (const id of satchelsOpen(save.meta)) {
    if (id === "lamplighter" || save.meta.satchels.includes(id)) continue;
    save.meta.satchels.push(id);
    save.write();
    await screens.newSatchel(id);
  }
}

async function title() {
  currentRun = null;
  updateBar(null);
  table.setLand("blossomMeadow");
  await table.opponent.setGuardian(null, true);
  table.nightTarget = 0.4;
  music.play("title");
  for (;;) {
    const choice = await screens.title({ hasRun: !!save.run, meta: save.meta });
    if (choice === "settings") {
      await screens.settings(save, applySettings);
      continue;
    }
    if (choice === "almanac") {
      await screens.almanac(save.meta);
      continue;
    }
    audio.unlock();
    if (!audio.ctx) continue;
    music.play("title");
    screens.close();
    if (choice === "continue" && save.run) return journey(save.run);
    if (choice === "new") {
      await announceSatchels();
      // the very first journey starts straight away; after that the Keeper picks a satchel
      const satchel = save.meta.journeys ? await screens.satchel(satchelsOpen(save.meta)) : "lamplighter";
      if (!satchel) continue;
      const run = newRun({ satchel });
      save.meet(SATCHELS[satchel].cards);
      await screens.tell(save.meta.journeys ? ["intro_3"] : ["intro_1", "intro_2", "intro_3", "intro_4"]);
      return journey(run);
    }
  }
}

async function boot() {
  applySettings();
  await loadCardFonts("fonts/").catch(() => {});
  try {
    table = new TableScene($("gl"), { assets: "" });
  } catch (err) {
    $("pages").innerHTML =
      `<div class="page on"><div class="page-inner"><h2>This device can't open the table</h2><p class="page-text">Lanternfolk needs WebGL2. Try a newer browser.</p></div></div>`;
    throw err;
  }
  mapView = new MapView(table, audio);
  figurePortrait("sprout"); // opens the portrait studio early, so its textures are ready by the first card reader
  const orient = watchOrientation(table);
  const resized = () => {
    table.resize();
    orient();
  };
  window.addEventListener("resize", resized);
  window.visualViewport?.addEventListener("resize", resized);
  requestAnimationFrame(loop);
  document.addEventListener("pointerdown", () => audio.unlock(), { once: false, capture: true });
  document.addEventListener("pointerdown", holdLandscape, { once: true, capture: true });
  document.addEventListener("visibilitychange", () => {
    table.engine.resetAdaptivePacing();
    if (!audio.ctx) return;
    if (document.hidden) audio.ctx.suspend();
    else audio.ctx.resume();
  });
  $("boot")?.remove();
  if (testDuel && !ENCOUNTERS[testDuel]) console.warn(`?duel=${testDuel}: no such encounter`);
  else if (testDuel) {
    const run = newRun({ seed: 7 });
    const node = { id: "test", kind: ENCOUNTERS[testDuel].kind, enc: testDuel };
    run.map.nodes.test = node;
    const res = await runDuel(run, node);
    // a win goes on to the reward pick, as on the road
    if (res.won) await rewards(run, node, res.enc);
    window.__duelResult = res.won;
  }
  for (;;) {
    await title();
  }
}

// The offline copy is installed on https only, so a local build always shows the latest files; on a local server,
// ?offline turns it on to try offline play (the browser test does this).
const offline = location.protocol === "https:" || new URLSearchParams(location.search).has("offline");
if ("serviceWorker" in navigator && offline) {
  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then((reg) => {
      reg.addEventListener("updatefound", () => {
        const w = reg.installing;
        w?.addEventListener("statechange", () => {
          if (w.state === "installed" && navigator.serviceWorker.controller) {
            hud.toast("A new version of Lanternfolk is ready: it opens next time.", 5000);
            w.postMessage("skipWaiting");
          }
        });
      });
    })
    .catch(() => {});
}

window.__lanternfolk = {
  save,
  get table() {
    return table;
  },
  get map() {
    return mapView;
  },
  get duel() {
    return activeDuel;
  },
  audio,
  music,
  STOP_INFO,
};
boot();
