// Entry point: boot and wiring. Creates the save store, sound, renderer, input, overlay and UI,
// holds the game controller (game) and the main loop, and connects everything (page visibility,
// service worker, wake lock, save export/import). Every other module is reached from here through
// imports.

import { bindAudioUnlock, bindPageLifecycle, registerServiceWorker, setWakeLock } from "./platform/lifecycle.js";
import { bossMedal, bossPar, MEDAL_NAMES } from "./core/medals.js";
import { buildReport, logError, setLogContext } from "./core/error-log.js";
import { bindRunControls } from "./ui/run-controls.js";
import { bindSaveControls } from "./ui/save-controls.js";
import { createRunFeedback } from "./ui/run-feedback.js";
import { bindTouchClickGuard } from "./ui/touch-click.js";
import { GameUI } from "./ui/ui.js";
import { getById, invalidateSafeAreaInsets, safeAreaInsets } from "./ui/dom.js";
import { Input, touchInput } from "./ui/input.js";
import { HudEditor, applyHudLayout, fitHudLayout, fixedStickCenter } from "./ui/hud-layout.js";
import { SoundEngine } from "./audio/sound.js";
import { Haptics } from "./platform/haptics.js";
import { AMB_REF } from "./audio/sound-data.js";
import { SaveStore, SAVE_KEY, rlRecordRun } from "./core/save.js";
import { bossDefs, RL_ENEMY_TIPS } from "./data/enemies.js";
import { BUILD_ID, GAME_VERSION } from "./core/util.js";
import { biomeList, RUN_WAVES, WAVES_PER_BIOME } from "./data/biomes.js";
import { weaponDefs } from "./data/weapons.js";
import { World, rlStep } from "./core/world.js";
import { interpCapture, interpApply, interpRestore, interpReset } from "./render/interp.js";
import { makePacer, paceFrame } from "./render/pacing.js";
import { threatMods, milestones, threatLevels } from "./data/progression.js";
import { upgradesById } from "./data/upgrades.js";
import { Renderer } from "./render/renderer.js";
import { Overlay } from "./render/overlay.js";

const RESUME_MS = 800;
const noJsNotice = document.getElementById("nojs");
if (noJsNotice) {
  noJsNotice.remove();
}
setLogContext({ version: GAME_VERSION, build: BUILD_ID, mode: "standalone" });
let store = new SaveStore(),
  sound = new SoundEngine(),
  haptics = new Haptics(),
  renderer = null;
try {
  renderer = new Renderer(getById("gl"));
  let gl = renderer.renderer.getContext(),
    debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
  setLogContext({ gpu: debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : "n/a" });
} catch (err) {
  logError("webgl", err);
}
getById("gl").addEventListener("webglcontextlost", () => {
  logError("webgl", "context lost");
  game.pause();
  input.reset(true);
  performanceOverlay.hidden = true;
  ui.syncGraphicsControls();
});
getById("gl").addEventListener("webglcontextrestored", () => {
  logError("webgl", "context restored");
  ui.syncGraphicsControls();
  ui.toast(game.paused ? "Graphics restored. Resume when ready." : "Graphics restored.", "good");
  game.redrawPaused = game.paused;
  game._settledOverlayFrames = 0;
  startLoop();
});
let _resizeRaf = 0,
  _resizeWhy = "resize",
  _resizeFollowTimer = 0;
// 2.8.1: small viewport changes (browser bars sliding in and out, the soft keyboard) keep a held stick;
// only a real layout change (orientation flip or more than 20% width/height) releases it
let _inputViewW = window.innerWidth,
  _inputViewH = window.innerHeight;
function _resetInputForViewportChange(force = false) {
  const w = window.innerWidth,
    h = window.innerHeight,
    flipped = w > h !== _inputViewW > _inputViewH,
    big = Math.abs(w - _inputViewW) > 0.2 * _inputViewW || Math.abs(h - _inputViewH) > 0.2 * _inputViewH;
  if (!force && !flipped && !big) return;
  _inputViewW = w;
  _inputViewH = h;
  try {
    if (input && (input.move.active || input.aim.active)) {
      input.reset();
    }
  } catch (err) {
    logError("input-reset", err);
  }
}
function _scheduleResize(why) {
  _resizeWhy = why;
  if (!_resizeRaf) {
    _resizeRaf = requestAnimationFrame(() => {
      _resizeRaf = 0;
      try {
        window.__riftUpdateDeviceProfile?.();
        if (needsRotate()) {
          if (game.mode === "game" && !game.paused) game.pause();
          return;
        }
        invalidateSafeAreaInsets();
        game._settledOverlayFrames = 0;
        if (renderer) {
          renderer.markResize();
          if (renderer.resize()) game.redrawPaused = game.paused;
        }
        overlay.resize();
        if (hudEditor?.isOpen) hudEditor.onResize();
        else placeHud();
        startLoop();
      } catch (err) {
        logError(_resizeWhy, err);
      }
    });
  }
}
window.__riftOnDeviceProfileSettled = () => _scheduleResize("viewport-settled");
window.addEventListener(
  "resize",
  () => {
    _resetInputForViewportChange();
    _scheduleResize("resize");
  },
  { passive: true },
);
window.addEventListener(
  "orientationchange",
  () => {
    _resetInputForViewportChange(true);
    _scheduleResize("orientation");
    clearTimeout(_resizeFollowTimer);
    _resizeFollowTimer = setTimeout(() => {
      _resizeFollowTimer = 0;
      _scheduleResize("orientation-follow");
    }, 120);
  },
  { passive: true },
);
if (window.visualViewport) {
  window.visualViewport.addEventListener(
    "resize",
    () => {
      _resetInputForViewportChange();
      _scheduleResize("viewport");
    },
    { passive: true },
  );
}
const overlay = new Overlay(getById("ov")),
  input = new Input(getById("touch"), renderer, () => game),
  game = {
    store: store,
    sound: sound,
    input: input,
    renderer: renderer,
    mode: "menu",
    world: null,
    paused: false,
    redrawPaused: false,
    _settledOverlayFrames: 0,
    resumeAt: 0,
    previewW: store.data.weapon,
    buildId: BUILD_ID,
    chooseShown: false,
    overShown: false,
    slowMo: 0,
    get graphicsReady() {
      return !!renderer && !renderer.renderer.getContext().isContextLost();
    },
    _pendingUpdate: null,
    get pendingUpdate() {
      return this._pendingUpdate;
    },
    set pendingUpdate(fn) {
      this._pendingUpdate = fn || null;
      const btn = getById("updateReadyBtn");
      if (btn) btn.hidden = !this._pendingUpdate;
    },
    startRun(options) {
      if (!this.graphicsReady) return;
      store.syncForeign();
      const { resume } = options;
      let save = store.data,
        snap = resume ? save.run : null;
      // Another tab can finish or replace the stored run between rendering Continue and this click.
      // Starting a fresh run here would skip its run count and its first checkpoint.
      if (resume && !snap) {
        ui.homeInit = false;
        if (ui.screen === "home") ui.renderHome();
        ui.toast("That run was ended in another tab.", "warn", 3200);
        return;
      }
      lockLandscape();
      let started = true;
      try {
        this.world = new World({
          seed: (Math.random() * 4294967296) >>> 0,
          weapon: options.weapon || save.weapon,
          threat: options.threat ?? save.threat,
          ws: save.workshop,
          snap,
        });
      } catch (err) {
        logError("start", err);
        save.run = null;
        store.save("bad-run");
        ui.alert("Could not start", "The saved run could not be restored and was discarded.");
        started = false;
      }
      if (started) {
        if (!resume) {
          save.stats.runs++;
          this.saveCheckpoint("run-start");
        }
        document.activeElement?.blur?.();
        this.mode = "game";
        this.paused = false;
        this.clearResume();
        this.chooseShown = false;
        this.anvilShown = false;
        this._pausedFromChoose = this._pausedFromAnvil = false;
        this.overShown = false;
        this.acc = 0;
        this.slowMo = 0;
        this.intro = null;
        // 2.8.1: enemies queued for an intro at the end of the last run are not announced in this one
        resetRunFeedback();
        if (renderer) {
          renderer.focusOn(null);
        }
        ui.hideMenus();
        ui.hideOver();
        ui.hideChoose();
        ui.hideAnvil();
        ui.hidePause();
        ui.hideCrash();
        ui.showHud(true);
        window.__riftUpdateDeviceProfile?.();
        placeHud();
        input.reset(true);
        input.enabled = true;
        game.tut =
          !store.data.seen.tutorial && !resume && this.world.wave === 1
            ? { step: 0, t: 0, moved: 0, k0: 0, dashed: false }
            : null;
        if (game.tut) {
          this.world.hold = true;
        }
        ui.coach(null);
        overlay.resetCombat();
        if (renderer) {
          renderer.clearTransient();
          renderer.resetCamera();
        }
        const intermission =
          this.world.state === "cleared" ||
          this.world.state === "choose" ||
          this.world.state === "anvil" ||
          !!this.world.bossPending;
        sound.setMusic(intermission ? "quiet" : "fight", this.world.biomeFor(this.world.wave).id);
        syncSoundMuffle();
        setWakeLock(true);
      }
      startLoop();
    },
    choose(index) {
      let world = this.world;
      if (!(!world || !world.choose(index))) {
        document.activeElement?.blur?.();
        this.chooseShown = false;
        ui.hideChoose();
        input.reset();
        if (world.state === "anvil") this.showAnvil();
        else this.saveCheckpoint("pick");
        syncSoundMuffle();
        startLoop();
      }
    },
    showAnvil() {
      this.anvilShown = true;
      this._settledOverlayFrames = 0;
      input.reset();
      ui.showAnvil(this.world);
      this.saveCheckpoint("anvil");
      syncSoundMuffle();
      prefetchNextWave(this.world);
      startLoop();
    },
    buyAnvil(index) {
      if (this.paused || !this.world?.buyAnvil(index)) return;
      this.saveCheckpoint("anvil-buy");
      sound.play("buy");
      ui.showAnvil(this.world);
    },
    leaveAnvil() {
      if (this.paused || !this.world?.leaveAnvil()) return;
      this.anvilShown = false;
      ui.hideAnvil();
      input.reset();
      this.saveCheckpoint("anvil-leave");
      syncSoundMuffle();
      startLoop();
    },
    saveCheckpoint(reason) {
      store.data.run = this.world.snapshot();
      store.save(reason);
    },
    /* 3.25.0: Seal Cards: the card is replaced and the craft never comes again in this run */
    seal(id) {
      const world = this.world;
      if (world && world.seal(id)) {
        ui.banishMode = false;
        ui.renderCards(world);
        ui.toast(`Sealed: ${upgradesById[id] ? upgradesById[id].name : id}`, "", 2600);
        store.data.run = world.snapshot();
        store.save("seal");
      }
    },
    reroll() {
      const world = this.world;
      if (world?.state !== "choose" || world.rerolls <= 0) return;
      if (world.reroll()) {
        ui.banishMode = false;
        ui.renderCards(world, { resetScroll: true });
      } else {
        sound.play("deny");
        ui.toast("No new crafts this time. Reroll kept.", "", 1800);
      }
      this.saveCheckpoint("reroll");
    },
    toggleMute() {
      const settings = store.data.settings;
      settings.muted = !settings.muted;
      if (!settings.muted && (settings.master ?? 1) <= 0) {
        settings.master = 1;
      }
      this.settingsChanged();
      ui.syncMuteButton();
      if (ui.screen === "settings") ui.renderSettings();
      ui.toast(settings.muted ? "Sound muted" : "Sound unmuted", "", 1600);
    },
    async toggleFullscreen() {
      const root = document.documentElement;
      const active = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
      try {
        if (active) {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } else if (root.requestFullscreen) {
          try {
            await root.requestFullscreen({ navigationUI: "hide" });
          } catch {
            await root.requestFullscreen();
          }
          lockLandscape();
        } else if (root.webkitRequestFullscreen) {
          root.webkitRequestFullscreen();
          lockLandscape();
        }
      } catch {
        ui.toast("Fullscreen is unavailable in this browser.", "", 1800);
      }
      ui.syncFullscreenButton();
    },
    pause(save = true) {
      let world = this.world;
      haptics.stop();
      if (this.resumeAt) {
        this.clearResume();
        input.reset();
        ui.showPause(world);
        return;
      }
      if (!(
        this.mode !== "game" ||
        !world ||
        this.paused ||
        this.overShown ||
        (world.state !== "fight" && world.state !== "cleared" && world.state !== "choose" && world.state !== "anvil")
      )) {
        this.paused = true;
        this._pausedFromChoose = this.chooseShown && !getById("choose").hidden;
        this._pausedFromAnvil = this.anvilShown && getById("anvil") && !getById("anvil").hidden;
        if (this._pausedFromChoose) getById("choose").hidden = true;
        if (this._pausedFromAnvil) getById("anvil").hidden = true;
        input.reset();
        ui.showPause(world);
        performanceOverlay.hidden = true;
        sound.setMusic("menu");
        syncSoundMuffle();
        if (save) store.save("pause");
        setWakeLock(false);
      }
    },
    resume() {
      if (!this.graphicsReady || !this.paused || this.resumeAt || needsRotate() || document.hidden) return;
      document.activeElement?.blur?.();
      ui.hidePause();
      if (this._pausedFromChoose || this._pausedFromAnvil) {
        this.finishResume();
      } else {
        this.resumeAt = performance.now() + RESUME_MS;
        getById("resumeCountNum").textContent = "3";
        getById("resumeCount").hidden = false;
      }
      startLoop();
    },
    clearResume() {
      this.resumeAt = 0;
      getById("resumeCount").hidden = true;
    },
    finishResume() {
      this.clearResume();
      this.paused = false;
      if (this._pausedFromChoose) {
        this._pausedFromChoose = false;
        ui.resumeChoose();
      } else if (this._pausedFromAnvil) {
        this._pausedFromAnvil = false;
        getById("anvil").hidden = false;
        ui.coverHud(true);
      } else {
        ui.coverHud(false);
        placeHud();
      }
      input.reset();
      this.last = performance.now();
      renderer?.engine.resetAdaptivePacing();
      setWakeLock(true);
      if (this.world) {
        const bossWave = !!this.world.bossFor?.(this.world.wave);
        const intermission =
          this.world.state === "cleared" ||
          this.world.state === "choose" ||
          this.world.state === "anvil" ||
          !!this.world.bossPending ||
          (bossWave && !this.world.boss);
        sound.setMusic(
          intermission ? "quiet" : this.world.boss ? "boss" : "fight",
          this.world.biomeFor(this.world.wave).id,
          true,
        );
      }
      syncSoundMuffle();
    },
    restart() {
      if (!this.graphicsReady) return;
      ui.hidePause();
      this.paused = false;
      this.endRun(false, true, true);
      this.retry();
    },
    // Start a new run with the same expedition rules as the previous attempt.
    retry() {
      const world = this.world;
      this.startRun(world ? { weapon: world.weapon, threat: world.threat } : {});
    },
    abandon() {
      if (!this.world || this.mode !== "game" || this.overShown) return;
      ui.hidePause();
      this.paused = false;
      this.endRun(false, true);
    },
    endless() {
      let world = this.world;
      if (this.graphicsReady && this.overShown && world?.state === "victory") {
        document.activeElement?.blur?.();
        ui.hideOver();
        this.overShown = false;
        input.reset(true);
        // the counters and the clock of the Endless part start again (World.enterEndless, shared with the tests)
        world.enterEndless();
        this.saveCheckpoint("endless");
        ui.showHud(true);
        placeHud();
        this.chooseShown = false;
        this.anvilShown = false;
        syncSoundMuffle();
        startLoop();
        // 2.8.1: the victory screen released the wake lock; Endless needs it again
        setWakeLock(true);
      }
    },
    goHome() {
      this.mode = "menu";
      this.world = null;
      this.paused = false;
      this.redrawPaused = false;
      this.clearResume();
      this.chooseShown = false;
      this.anvilShown = false;
      this.overShown = false;
      this.tut = this.intro = null;
      this.slowMo = 0;
      resetRunFeedback();
      ui.coach(null);
      this._pausedFromChoose = false;
      this._pausedFromAnvil = false;
      this._settledOverlayFrames = 0;
      input.reset(true);
      overlay.resetCombat();
      if (renderer) renderer.clearTransient();
      ui.hideOver();
      ui.hideChoose();
      ui.hideAnvil();
      ui.hidePause();
      ui.showHud(false);
      window.__riftUpdateDeviceProfile?.();
      ui.homeInit = false;
      ui.show("home");
      sound.setMusic("menu");
      syncSoundMuffle();
      setWakeLock(false);
      rlApplyUpdateWhenIdle("home");
    },
    // 2.8.1: a stored run that is replaced by a new one is settled like Abandon (its shards, kills and
    // play time are credited and it is written to the history) instead of being thrown away
    discardRun() {
      store.syncForeign();
      const snap = store.data.run;
      if (snap && !this.world) {
        try {
          this.world = new World({
            seed: 1,
            weapon: snap.weapon,
            threat: snap.threat,
            ws: store.data.workshop,
            snap,
          });
          this.overShown = false;
          this.endRun(false, true, true);
        } catch (err) {
          logError("discard", err);
        }
        this.world = null;
        this.overShown = false;
      }
      store.data.run = null;
      store.save("discard");
    },
    recover() {
      ui.hideCrash();
      this.crashed = false;
      this.goHome();
      startLoop();
    },
    endRun(win, abandoned = false, silent = false) {
      // 2.8.1: take over what another tab saved before crediting this run
      store.syncForeign();
      const world = this.world;
      // 1.6.0: run metrics for the game-over screen (ui.showOver reads game._runExtra)
      this._runExtra = world
        ? {
            dmgDealt: world.dmgDealt,
            dmgTaken: world.runStats && world.runStats.dmgTaken,
            critHits: world.runStats && world.runStats.critHits,
            dashes: world.runStats && world.runStats.dashes,
            bestCombo: world.bestCombo,
          }
        : null;
      let save = store.data,
        stats = save.stats;
      if (!world || this.overShown) return;
      this.overShown = true;
      this._settledOverlayFrames = 0;
      input.reset(true);
      let mods = threatMods(world.threat),
        salvage = 1 + 0.1 * (save.workshop.extraShards || 0),
        collected = world.shards,
        bonus = win ? Math.round(collected * 0.25) : 0,
        total = Math.round((collected + bonus) * mods.shards * salvage),
        rows = [["Collected", collected]];
      if (bonus) {
        rows.push(["Clear bonus +25%", "+" + bonus]);
      }
      if (world.threat > 0) {
        rows.push([threatLevels[world.threat].name, `\xD7${mods.shards.toFixed(2)}`]);
      }
      if (salvage > 1) {
        rows.push(["Extra Shards", `\xD7${salvage.toFixed(1)}`]);
      }
      let claimedBefore = new Set(this.claimable()),
        unlocks = [],
        wave = win && !world.endless ? RUN_WAVES : world.wave,
        best = wave > stats.bestWave,
        fastest = win && !world.endless && world.time > 0 && (stats.bestTime <= 0 || world.time < stats.bestTime);
      stats.bestWave = Math.max(stats.bestWave, wave);
      if (fastest) {
        stats.bestTime = world.time;
      }
      stats.bestBy[world.weapon] = Math.max(stats.bestBy[world.weapon] || 0, wave);
      stats.kills += world.kills;
      stats.playTime += world.time;
      stats.shardsEarned += total;
      stats.legendaries += world.legendaries;
      stats.flawless += world.flawless;
      stats.evolved += world.evolved;
      stats.bestCombo = Math.max(stats.bestCombo, world.bestCombo);
      for (let bossId of world.bossKills) stats.bosses[bossId] = (stats.bosses[bossId] || 0) + 1;
      if (win && !world.endless) {
        stats.clears++;
        stats.clearsBy[world.weapon] = (stats.clearsBy[world.weapon] || 0) + 1;
        stats.bestClearThreat = Math.max(stats.bestClearThreat, world.threat);
        if (world.threat >= save.threatMax && save.threatMax < 5) {
          save.threatMax = world.threat + 1;
          unlocks.push(`${threatLevels[save.threatMax].name} unlocked`);
        }
      } else {
        stats.deaths += abandoned ? 0 : 1;
      }
      save.shards += total;
      save.run = null;
      try {
        rlRecordRun(save, world, total, !!win, !!abandoned);
      } catch (err) {
        logError("history", err);
      }
      let newMilestones = this.claimable()
        .filter((id) => !claimedBefore.has(id))
        .map((id) => milestones.find((milestone) => milestone.id === id).name);
      if (game.tut) {
        store.data.seen.tutorial = true;
        game.tut = null;
        ui.coach(null);
      }
      const counter =
        !silent &&
        !win &&
        !abandoned &&
        Object.hasOwn(RL_ENEMY_TIPS, world.lastHit) &&
        !save.seen["tip_loss_" + world.lastHit]
          ? RL_ENEMY_TIPS[world.lastHit]
          : "";
      if (counter) save.seen["tip_loss_" + world.lastHit] = true;
      store.save("run-end");
      if (silent) this.overShown = false;
      else {
        ui.showHud(false);
        ui.hideChoose();
        ui.hideAnvil();
        this.chooseShown = this.anvilShown = false;
        ui.showOver({
          win: win,
          abandoned: abandoned,
          wave: wave,
          time: world.time,
          kills: world.kills,
          bosses: world.bossKills.length,
          weapon: world.weapon,
          threat: world.threat,
          rows: rows,
          total: total,
          best: best,
          milestones: newMilestones,
          unlocks: unlocks,
          // 3.39.0: the boss medals earned in this run (name, medal, time and the par they were measured against)
          medals: world.runMedals.splice(0),
          canEndless: win && !world.endless,
          endless: !!world.endless,
          counter,
          killer: win || abandoned ? null : world.lastHit,
          // 3.21.0: the recap of a lost run: the last hits (seconds before the end, the final one last) and the damage taken
          lastHits: win || abandoned ? [] : world.hitLog.map((h) => ({ ...h, ago: Math.max(0, world.time - h.t) })),
          taken: win || abandoned ? {} : world.takenBy,
          dmgSrc: world.dmgSrc,
          weaponName: weaponDefs[world.weapon].name,
          fastest: fastest,
        });
        sound.setMusic(win ? "victory" : abandoned ? "menu" : "defeat", world.arena.biome.id);
        syncSoundMuffle();
        setWakeLock(false);
      }
    },
    settingsChanged(quiet) {
      if (!quiet) {
        store.save("settings");
      }
      applySettings();
    },
    previewAudioSettings() {
      applyAudioSettings(store.data.settings);
    },
    resetProgress() {
      if (!store.reset()) {
        ui.alert(
          "Could not reset",
          "Storage is unavailable or full. Your previous progress is still kept. Free some space and try again.",
        );
        return;
      }
      afterProgressReset("Progress reset");
    },
    // 3.48.0: the stock settings come back; afterProgressReset re-applies them, re-renders the
    // settings screen if it is open and says so
    resetSettings() {
      store.resetSettings();
      afterProgressReset("Settings restored");
    },
    claimable() {
      let save = store.data;
      return milestones
        .filter((milestone) => !save.milestones[milestone.id] && milestone.test(save))
        .map((milestone) => milestone.id);
    },
    previewWeapon(weapon) {
      this.previewW = weapon;
      startLoop();
    },
  };
/* 3.24.0: the medal of a boss kill (core/medals.js): the best one per boss is kept; a banner says what was earned */
function awardBossMedal(ev, world) {
  try {
    const def = bossDefs[ev.id];
    if (!def) return;
    const medal = bossMedal(ev.id, ev.secs, ev.damage, world.stats.maxHp, threatMods(world.threat).boss);
    if (!medal) return;
    store.syncForeign();
    const stats = store.data.stats;
    stats.medals = stats.medals || {};
    const old = stats.medals[ev.id],
      better = !old || medal > old.medal || (medal === old.medal && ev.secs < old.secs);
    if (better) {
      stats.medals[ev.id] = { medal, secs: Math.round(ev.secs * 10) / 10, damage: Math.round(ev.damage) };
      store.save("medal");
    }
    // 3.39.0: the end screen lists every medal of the run with its par time (the toast stays for the moment)
    world.runMedals.push({
      id: ev.id,
      name: def.name,
      medal,
      secs: Math.round(ev.secs),
      par: Math.round(bossPar(ev.id, threatMods(world.threat).boss)),
    });
    // a toast (another banner of the same moment would replace a banner at once)
    ui.toast(
      `${MEDAL_NAMES[medal]} medal \u00b7 ${def.name} down in ${Math.round(ev.secs)} s${ev.damage <= 0 ? ", no damage taken" : ""}${better && old ? " \u2014 a new best" : ""}`,
      medal === 3 ? "good" : "",
      4800,
    );
  } catch (err) {
    logError("medal", err);
  }
}
function afterProgressReset(message) {
  ui.homeInit = false;
  applySettings();
  if (ui.screen === "settings") {
    ui.renderSettings();
  }
  ui.toast(message);
}
const ui = new GameUI(game);
game.ui = ui;
const {
  syncSoundMuffle,
  rlIntroEvents,
  handleWorldEvents,
  updateBossIntro,
  updateHeartbeat,
  updateTutorial,
  resetRunFeedback,
} = createRunFeedback({ store, game, input, overlay, renderer, sound, haptics, ui, awardBossMedal });
ui.syncGraphicsControls();
const hudEditor = touchInput ? new HudEditor({ store, ui, input, onSave: () => game.settingsChanged() }) : null;
/* the button layout of the player on the HUD that is on screen; a layout that does not fit this screen gives way to the
   default layout (see fitHudLayout), and the player hears about it once */
let placeHudRetry = 0;
function placeHud(retry = 0) {
  if (!touchInput) return;
  const settings = store.data.settings;
  applyHudLayout(settings);
  const radius = input.radius();
  const fit = fitHudLayout(settings, radius);
  input.fixedMove = settings.stickFixed ? (currentRadius) => fixedStickCenter(settings, currentRadius) : null;
  if (fit === "later") {
    // the device classes of index.html follow the turn a frame later (at most ten frames are waited for)
    cancelAnimationFrame(placeHudRetry);
    if (retry < 10) placeHudRetry = requestAnimationFrame(() => placeHud(retry + 1));
    return;
  }
  if (fit)
    ui.toast(
      "Your button layout does not fit this screen: the default layout is used. Edit it in Settings.",
      "hint",
      5000,
    );
}
if (hudEditor && typeof ResizeObserver === "function") {
  const hud = getById("hud");
  let fitFrame = 0;
  const observer = new ResizeObserver(() => {
    if (fitFrame || !hud.classList.contains("custom")) return;
    // Applying a fallback resizes the readouts too. Let the observer finish its current delivery first.
    fitFrame = requestAnimationFrame(() => {
      fitFrame = 0;
      if (hud.classList.contains("custom") && !hud.hidden && hud.style.visibility !== "hidden" && !hudEditor.isOpen) {
        placeHud();
      }
    });
  });
  for (const readout of hud.querySelectorAll(
    ".hp-block, .wave-block, #bossBar, #shardChip, #performanceOverlay, #hudFeedback",
  )) {
    observer.observe(readout);
  }
}
input.onBlur = () => {
  if (game.mode === "game") {
    game.pause();
  }
};
input.isPlaying = () =>
  game.mode === "game" &&
  !game.paused &&
  !game.overShown &&
  !needsRotate() &&
  (game.world?.state === "fight" || game.world?.state === "cleared");
input.onDeny = (action) => {
  ui.actionFlash(action, "deny");
  sound.play("deny");
};
input.onMute = () => game.toggleMute();
input.onPause = () => {
  if (!getById("dialog").hidden) {
    ui.closeDialog(null);
    return;
  }
  if (hudEditor?.isOpen) return hudEditor.close(false);
  // 2.4.2 Esc: back in menu pages; from settings opened in the pause menu back to the pause menu
  if (ui.rlFromPause) return ui.back();
  if (game.mode === "menu") {
    if (input._rlKey === "escape" && ["workshop", "records", "news", "settings"].includes(ui.screen)) {
      ui.back();
    }
    return;
  }
  if (game.mode === "game") {
    if (game.paused && !game.resumeAt) {
      game.resume();
    } else {
      game.pause();
    }
  }
};
// Graphics and hitstop follow the system motion preference, including changes during play.
const _motionQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
let _reducedMotion = !!_motionQuery?.matches;
const reducedMotion = () => _reducedMotion;
if (_motionQuery?.addEventListener) {
  _motionQuery.addEventListener("change", (ev) => {
    _reducedMotion = !!ev.matches;
    applySettings();
  });
}
const performanceOverlay = getById("performanceOverlay");
let perfWindowAt = 0,
  perfFrameCount = 0,
  perfCpuMs = 0;

function updatePerformanceOverlay(now, workMs) {
  const state = game.world?.state;
  if (
    game.mode !== "game" ||
    game.paused ||
    game.overShown ||
    document.hidden ||
    (state !== "fight" && state !== "cleared")
  ) {
    performanceOverlay.hidden = true;
    return;
  }
  if (performanceOverlay.hidden) {
    perfWindowAt = now;
    perfFrameCount = perfCpuMs = 0;
    performanceOverlay.textContent = "Measuring…";
    performanceOverlay.hidden = false;
    return; // The starting frame sets the clock for the first measurement.
  }
  if (workMs != null) {
    perfFrameCount++;
    perfCpuMs += workMs;
  }
  const elapsed = now - perfWindowAt;
  if (elapsed < 500 || !perfFrameCount) return;
  const fps = Math.round((1000 * perfFrameCount) / elapsed);
  performanceOverlay.textContent = `${fps} FPS · ${(perfCpuMs / perfFrameCount).toFixed(1)} ms CPU`;
  perfWindowAt = now;
  perfFrameCount = perfCpuMs = 0;
}

function applyAudioSettings(settings) {
  const master = settings.muted ? 0 : (settings.master ?? 1);
  const amb = settings.sfx > 0 || settings.music > 0 ? AMB_REF * master : 0;
  sound.setVolumes(settings.sfx * master, settings.music * master, amb);
  ui.syncMuteButton();
}

function applySettings() {
  const settings = store.data.settings;
  applyAudioSettings(settings);
  if (!settings.performanceOverlay) performanceOverlay.hidden = true;
  input.stickScale = settings.stickSize;
  placeHud();
  if (renderer) {
    // 3.57.0: the camera distance, the warning contrast and the screen-shake toggle were settings nobody
    // needed: the camera now sits at its tuned distance, warnings draw in their own colours, and the shake
    // is a fixed, gentler amount (endless mode used to stack it into something unpleasant).
    renderer.numbers = settings.numbers !== false;
    renderer.motion = reducedMotion() ? 0 : 1;
  }
}
let loopFrameId = 0,
  frameErrorCount = 0;
/* Mobile runs pause in portrait and request landscape where the browser supports orientation lock. */
function needsRotate() {
  return document.body.classList.contains("needs-rotate");
}
function lockLandscape() {
  if (!touchInput) return;
  try {
    const lock = screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape");
    if (lock && lock.catch) lock.catch(() => {});
  } catch {}
}
function hasStaticOverlay() {
  return game.chooseShown || game.anvilShown || game.overShown;
}
function needsFrame() {
  if (document.hidden || game.crashed || !game.graphicsReady || needsRotate()) return false;
  if (game.mode === "menu") return ui.screen === "home";
  if (game.paused) return game.redrawPaused || !!game.resumeAt;
  return !hasStaticOverlay() || game._settledOverlayFrames < 2;
}
function startLoop() {
  if (!loopFrameId && needsFrame()) {
    game.last = performance.now();
    framePacer.last = null;
    renderer.engine.resetAdaptivePacing();
    loopFrameId = requestAnimationFrame(loopTick);
  }
}
const framePacer = makePacer();
const playFrameOptions = { pacer: framePacer };
function loopTick(now) {
  if (!needsFrame()) {
    loopFrameId = 0;
    return;
  }
  loopFrameId = requestAnimationFrame(loopTick);
  let dt = (now - (game.last || now)) / 1e3;
  if (!paceFrame(framePacer, now, store.data.settings.frameRate)) return;
  {
    game.last = now;
    dt = Math.min(0.1, Math.max(0, dt));
    // A mobile run waits paused behind the rotate screen.
    if (needsRotate()) game.pause();
    try {
      if (game.resumeAt && !document.hidden) {
        const remaining = game.resumeAt - now;
        if (remaining <= 0) {
          game.finishResume();
          dt = 0;
        } else {
          getById("resumeCountNum").textContent = String(Math.min(3, Math.ceil((remaining * 3) / RESUME_MS)));
        }
      }
      const frameStart = performance.now();
      const renderStats = store.data.settings.performanceOverlay && renderer?.renderer.info.render;
      const frameBefore = renderStats?.frame;
      runFrame(dt);
      frameErrorCount = 0;
      if (renderStats)
        updatePerformanceOverlay(now, renderStats.frame > frameBefore ? performance.now() - frameStart : null);
    } catch (err) {
      frameErrorCount++;
      logError("frame", err);
      if (frameErrorCount >= 3) {
        cancelAnimationFrame(loopFrameId);
        loopFrameId = 0;
        game.crashed = true;
        setWakeLock(false);
        hudEditor?.close(false);
        ui.showCrash(buildReport());
      }
    }
  }
}
function prefetchNextWave(world) {
  const whenIdle = (fn) => {
    if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 1500 });
    else setTimeout(fn, 100);
  };
  whenIdle(() => {
    if (game.world !== world || (world.state !== "choose" && world.state !== "anvil")) return;
    world.prefetchLayout();
    const arena = world.nextLayout?.arena;
    if (arena && renderer) {
      // Yield between building the collision layout and preparing its artwork.
      whenIdle(() => {
        if (game.world === world && world.nextLayout?.arena === arena) renderer.arena.prefetch(arena.biome, arena);
      });
    }
  });
}
function runFrame(dt) {
  let settings = store.data.settings,
    world = game.world;
  if (game.mode === "game" && world) {
    if (!game.paused) {
      let slow = game.slowMo > 0 ? 0.35 : 1;
      game.slowMo = Math.max(0, game.slowMo - dt);
      const noMotion = reducedMotion();
      const stopped = noMotion ? 0 : Math.min(world.hitstopT, dt);
      world.hitstopT = noMotion ? 0 : world.hitstopT - stopped;
      if (game.intro) {
        updateBossIntro(dt, world);
      } else if (!(world.hitstopT > 0)) {
        game.acc += (dt - stopped) * slow;
      }
      let steps = 0,
        maxSteps = 5;
      // 3.28.1: an ended run stands still behind the end screen. An abandoned run went on in the background (it is still in
      // its fight) and the start of its next wave wrote it back into the save, so Continue brought the abandoned run back.
      if (game.overShown) game.acc = 0;
      if (game.interpWorld !== world) {
        interpReset();
        game.interpWorld = world;
      }
      for (; !(world.hitstopT > 0) && game.acc >= rlStep && steps < maxSteps;) {
        // 3.31.0: where everything was before the step, so a frame can be drawn between two steps (render/interp.js)
        interpCapture(world);
        world.step(rlStep, input.sample(world, settings, rlStep));
        game.acc -= rlStep;
        steps++;
        if (world.hitstopT > 0 && noMotion) world.hitstopT = 0;
      }
      if (steps >= maxSteps) {
        game.acc = 0;
      }
      handleWorldEvents(world);
      // 3.9.0: the sounds of the place (hazards and the far sounds of the biome), not while the boss card shows
      // 3.43.1: and not behind the end screen - an abandoned run stayed in its fight, so its soundscape, the
      // heartbeat and the fight intensity played on under the menu music of the "RUN ENDED" screen
      if (!game.overShown) {
        if (!game.intro && (world.state === "fight" || world.state === "cleared"))
          sound.place(world, dt, renderer?.skyFlashes);
        rlIntroEvents(world);
        updateTutorial(dt, world);
        updateHeartbeat(dt, world);
        sound.setIntensity(
          world.state === "fight"
            ? world.enemies.length / 34 +
                world.eb.length / 90 +
                (world.boss ? 0.4 : 0) +
                (world.player.hp / world.stats.maxHp < 0.3 ? 0.2 : 0)
            : 0,
        );
      }
    }
    if (game.paused) {
      if (game.redrawPaused) {
        game.redrawPaused = false;
        renderer.frame(0, world);
      }
      return;
    }
    game.redrawPaused = false;
    if (renderer) {
      renderer.consume(world.fx, world, settings);
      if (renderer.mapChanged) {
        renderer.mapChanged = false;
        sound.play("rumble");
      }
    }
    sound.consume(world.fx, world);
    haptics.consume(world.fx, world);
    world.fx.length = 0;
    // 3.31.0: the drawing sees the moving things between the last two steps; restore() puts the simulation's own
    // positions back before anything else runs (also when a draw throws)
    // (game.noInterp: the full-QA section smooth compares with and without)
    if (game.interpWorld === world && !game.noInterp) interpApply(game.acc / rlStep);
    try {
      const staticOverlay = hasStaticOverlay();
      if (!staticOverlay) game._settledOverlayFrames = 0;
      if (renderer && (!staticOverlay || game._settledOverlayFrames < 2)) {
        if (staticOverlay) game._settledOverlayFrames++;
        renderer.frame(dt, world, playFrameOptions);
      }
      if (renderer && !staticOverlay) {
        // Touch hints are shown only during the opening tutorial for touch input.
        const hint = touchInput && game.tut?.step <= 1 ? (game.tut.step === 0 ? "move" : "aim") : null;
        overlay.draw(renderer, world, input, { hint, dt, safe: safeAreaInsets() });
      } else overlay.clear();
    } finally {
      interpRestore();
    }
    if (!game.chooseShown && !game.anvilShown && !game.overShown) ui.hud(world);
    if (world.state === "choose" && !game.chooseShown && !game.overShown) {
      game.chooseShown = true;
      game._settledOverlayFrames = 0;
      input.reset();
      ui.showChoose(world);
      syncSoundMuffle();
      prefetchNextWave(world);
    }
    if (world.state === "anvil" && !game.anvilShown && !game.overShown) {
      game.showAnvil();
    }
    if (world.state === "dead" && world.stateT > 1.5 && !game.overShown) {
      game.endRun(false);
    }
    if (world.state === "victory" && world.stateT > 0.8 && !game.overShown) {
      game.endRun(true);
    }
  } else {
    if (renderer && ui.screen === "home") {
      renderer.frame(dt, null, {
        menu: true,
        home: ui.screen === "home",
        weapon: game.previewW,
        biome: biomeList[menuBiomeIndex()],
      });
    }
    overlay.clear();
  }
}
function menuBiomeIndex() {
  let bestWave = store.data.stats.bestWave;
  return Math.min(biomeList.length - 1, Math.floor(Math.max(0, bestWave - 1) / WAVES_PER_BIOME));
}

document.addEventListener("gesturestart", (ev) => ev.preventDefault());
document.addEventListener(
  "dblclick",
  (ev) => {
    const tag = ev.target?.tagName;
    if (tag === "TEXTAREA" || tag === "INPUT") return;
    ev.preventDefault();
  },
  { passive: false },
);
document.addEventListener(
  "touchmove",
  (ev) => {
    let target = ev.target;
    if (!(
      target &&
      target.closest &&
      target.closest(
        ".scroll, .cards, .center-col, .dialog, #dlgBody, #buildStrip, #chooseUpInfo, textarea, input, .log",
      )
    )) {
      ev.preventDefault();
    }
  },
  { passive: false },
);

bindSaveControls({ store, ui, game, applySettings });
bindTouchClickGuard();
bindRunControls({ ui, game, hudEditor });
applySettings();
ui.show("home");
if (renderer) {
  startLoop();
} else {
  getById("playBtn").disabled = true;
  getById("continueBtn").disabled = true;
  getById("playBtn").title = "3D graphics unavailable — enable hardware acceleration and reload to play.";
  getById("continueBtn").title = "3D graphics unavailable — enable hardware acceleration and reload to play.";
  const webglBanner = getById("webglBanner");
  if (webglBanner) webglBanner.hidden = false;
  ui.toast(
    "3D graphics unavailable. The menu remains usable; enable hardware acceleration and reload to play.",
    "warn",
    9000,
  );
}
// Fade out the warm boot veil once the first menu frame is painted.
{
  const veil = getById("bootVeil");
  if (veil) {
    veil.style.pointerEvents = "none";
    requestAnimationFrame(() => {
      veil.classList.add("done");
      setTimeout(() => veil.remove(), 340);
    });
  }
}
// A downloaded update applies automatically when no run is active: right away on boot,
// or as soon as the player returns to the Home screen or backgrounds the page.
const rlBootAt = performance.now();
function rlApplyUpdateWhenIdle(why) {
  if (!game.pendingUpdate || game.mode !== "menu" || game.world) return;
  if (why === "found" && performance.now() - rlBootAt > 10e3) return;
  if (!getById("dialog").hidden || ui.screen !== "home") return;
  const apply = game.pendingUpdate;
  game.pendingUpdate = null;
  if (why !== "hidden") store.save("update");
  apply();
}
const checkForUpdate = registerServiceWorker(
  (apply) => {
    game.pendingUpdate = apply;
    rlApplyUpdateWhenIdle("found");
  },
  () => game.mode === "menu" && ui.screen === "home" && getById("dialog").hidden,
);
const armAudioUnlock = bindAudioUnlock(sound, () => {
  if (sound.mode === "off" && game.mode === "menu") sound.setMusic("menu");
});
bindPageLifecycle({
  onHide(reason) {
    renderer?.engine.resetAdaptivePacing();
    performanceOverlay.hidden = true;
    const { world } = game;
    if (game.mode === "game" && !game.overShown && (world?.state === "dead" || world?.state === "victory")) {
      game.endRun(world.state === "victory");
    } else {
      if (game.mode === "game") game.pause(false);
      store.save(reason);
    }
    cancelAnimationFrame(loopFrameId);
    loopFrameId = 0;
    setWakeLock(false);
    // The browser can drop keyup events as the page goes into the background.
    input.reset(true);
    sound.suspend();
    rlApplyUpdateWhenIdle("hidden");
  },
  onShow() {
    renderer?.engine.resetAdaptivePacing();
    sound.resume();
    armAudioUnlock();
    setWakeLock(game.mode === "game" && !game.paused && !game.overShown);
    checkForUpdate();
    startLoop();
  },
  onPageShow() {
    input.reset(true);
    game.last = performance.now();
    renderer?.engine.resetAdaptivePacing();
    _scheduleResize("pageshow");
  },
});
// Refresh visible settings and records when another tab writes shared progress.
let rlForeignWarned = false;
window.addEventListener("storage", (ev) => {
  if (ev.key !== SAVE_KEY || !ev.newValue) return;
  store.syncForeign();
  applySettings();
  if (game.mode === "menu" && !game.world && getById("dialog").hidden) {
    ui.homeInit = false;
    if (ui.screen === "home") ui.renderHome();
    else if (ui.screen === "workshop") ui.renderWorkshop();
    else if (ui.screen === "records") ui.renderRecords();
    else if (ui.screen === "settings") ui.renderSettings();
    return;
  }
  if (!rlForeignWarned) {
    rlForeignWarned = true;
    ui.toast("Riftline is open in another tab. Play in one tab at a time.", "warn", 7000);
  }
});
// Warn when a corrupt save could not be backed up because browser storage is full.
setTimeout(() => {
  if (store.held)
    ui.toast(
      "Your save could not be read or backed up because the storage is full. Free some space and reload; until then, progress is not saved.",
      "warn",
      12000,
    );
}, 1300);
// 3.37.0: the run monitor (per-step sampling, spawn-plan and event checks, the post-run audit) is test-only:
// it turns on here, so every script in tests/ still gets it, while a player's run carries none of the work.
// 3.43.1: the gate is real now (it never was: the comment promised a test session, the call ran for everyone).
// Every in-repo harness drives the game through puppeteer/playwright, which set navigator.webdriver;
// a player's browser does not. A player's run carries none of the per-step sampling again.

export { ui, store, game, safeAreaInsets, input, renderer, overlay };
