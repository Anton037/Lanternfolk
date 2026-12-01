// Wave banners, introductions, tutorials and combat sound cues.
import { biomeVariants, eliteAffixes, RL_ENEMY_TIPS, enemyDefs, bossDefs } from "../data/enemies.js";
import { MUTATORS } from "../core/mutators.js";
import { upgradesById } from "../data/upgrades.js";
import { waveEvents } from "../core/waves.js";
import { rlBiomeTitle } from "./ui.js";
import { touchInput } from "./input.js";
import { logError } from "../core/error-log.js";

export function createRunFeedback({ store, game, input, overlay, renderer, sound, ui, awardBossMedal }) {
  const RL_INTRO = { queue: [], last: 0 };
  function rlIntroEvents(world) {
    if (game.tut) return; // the tutorial coach owns the screen on the first run
    // ... and the first one of each says what it does, once
    for (const ev of world.fx)
      if (ev.k === "spawn") {
        const variant = ev.variant && Object.values(biomeVariants).find((v) => v.id === ev.variant);
        if (variant) showTipOnce("var_" + variant.id, `${variant.name.toUpperCase()} enemies: ${variant.desc}`);
        const affix = ev.affix && eliteAffixes[ev.affix];
        if (affix) showTipOnce("aff_" + ev.affix, `${affix.name.toUpperCase()} elites: ${affix.desc}`);
      }
    for (const ev of world.fx) {
      if (
        (ev.k === "spawn" || ev.k === "champion" || (ev.k === "mend" && ev.type === "mossHealer")) &&
        RL_ENEMY_TIPS[ev.type] &&
        !store.data.seen["tip_enemy_" + ev.type] &&
        !RL_INTRO.queue.includes(ev.type)
      )
        RL_INTRO.queue.push(ev.type);
    }
    const now = performance.now();
    if (RL_INTRO.queue.length && now - RL_INTRO.last > 6500 && world.state === "fight") {
      const type = RL_INTRO.queue.shift(),
        seen = store.data.seen;
      seen["tip_enemy_" + type] = true;
      store.save("intro");
      RL_INTRO.last = now;
      ui.toast(`NEW · ${enemyDefs[type].name.toUpperCase()} — ${RL_ENEMY_TIPS[type]}`, "intro", 6200);
    }
  }

  let cardWave = 0,
    cardEvent = null,
    // 3.3.0: an Endless mutator gained on a biome's first wave is announced after the card (and after its event)
    cardMutator = null;
  /* the banner and the cue of an Endless mutator */
  const waveAnnouncements = [];
  function announceMutator(ev) {
    const mutator = MUTATORS[ev.id];
    if (!mutator) return;
    ui.banner(
      `Modifier · ${mutator.name}${ev.level > 1 ? " " + "I".repeat(ev.level) : ""}`,
      mutator.desc,
      "warn",
      2600,
    );
    sound.play("mutator", ev.id);
  }
  function syncSoundMuffle() {
    const world = game.world,
      inGame = game.mode === "game" && !!world && !game.overShown,
      choosing = inGame && (game.chooseShown || game.anvilShown || world.state === "choose" || world.state === "anvil"),
      lowWard = inGame && world.player.alive && world.player.hp / Math.max(1, world.stats.maxHp) < 0.25;
    sound.setMuffleState?.({
      paused: !!(inGame && game.paused),
      choosing: !!choosing,
      lowWard: !!lowWard,
    });
  }
  /* 2.7.0: what the sound engine needs every frame of a running world: the artificer speed for movement
 foley (null: idle, e.g. between waves and while the boss card shows) and the biome event that is on
 for its ambience. The engine switches both off by itself when this stops (pause, menus). */
  function rlAudioState(world) {
    const fight = world.state === "fight" && !game.intro,
      player = world.player;
    sound.setState(
      fight ? Math.min(1, Math.hypot(player.vx, player.vy) / Math.max(1, world.stats.speed)) : null,
      fight ? world.event : null,
    );
    syncSoundMuffle();
  }
  function handleWorldEvents(world) {
    rlAudioState(world);
    // 2.5.0 D: find the title cards of this frame before the banners are shown
    let card = null,
      boss = null;
    for (const ev of world.fx) {
      if (ev.k === "wave" && !ev.boss && (ev.n === 1 || world.biomeFor(ev.n - 1).id !== world.biomeFor(ev.n).id)) {
        card = ev;
      } else {
        if (ev.k === "boss" && bossDefs[ev.id]) {
          boss = ev;
        }
      }
    }
    // 2.5.0 B: the events of the new modules
    for (const ev of world.fx) {
      if (ev.k === "kit") {
        ui.toast(`Starter Pack · ${ev.ids.map((id) => upgradesById[id]?.name || id).join(", ")}`, "good hint", 3200);
      } else {
        if (ev.k === "barrier") {
          ui.banner("Emergency Shield", "Low HP — shield activated", "good", 1400);
        }
      }
    }
    for (let ev of world.fx)
      switch (ev.k) {
        case "wave": {
          // 3.28.1: never for a run that has ended (see runFrame)
          if (!game.overShown) game.saveCheckpoint("wave");
          let biome = world.biomeFor(ev.n);
          let newBiome = ev.n === 1 || world.biomeFor(ev.n - 1).id !== biome.id;
          if (renderer) {
            if (newBiome) renderer.clearTransient();
            renderer.resetCamera();
          }
          if (ev.event) {
            let event = waveEvents[ev.event];
            ui.banner(event.name, `Wave ${ev.n} \xB7 ${event.desc}`, "good", 2600);
            // 2.7.0: on the first wave of a biome the banner (and its cue) comes after the title card, see below
            if (!newBiome) {
              sound.play("event", ev.event);
            }
          } else
            ui.banner(
              ev.boss ? "Boss" : `Wave ${ev.n}`,
              ev.boss ? "Boss incoming" : newBiome ? rlBiomeTitle(biome) : world.endless ? "Endless" : "",
              ev.boss ? "boss" : "",
              ev.boss ? 3e3 : 2e3,
            );
          if (!ev.boss && world.arena.ice.length) {
            showTipOnce("ice", "Snow Ridge: the floor is icy and slippery \u2014 enemies slide on it too.");
          }
          if (!ev.boss && world.arena.acid.length) {
            showTipOnce("acid", "Acid pools drain your HP \u2014 but enemies standing in them take 25% more damage.");
          }
          if (!ev.boss && world.arena.portals.length) {
            showTipOnce("portal", "Portals warp you across the arena. Shots fly through them too.");
          }
          if (!ev.boss && world.arena.devils && world.arena.devils.length) {
            showTipOnce("devil", "Whirlwinds pull you off course. Dash clear when they drift close.");
          }
          sound.setMusic("fight", biome.id);
          if (ev.n === 2) {
            showTipOnce(
              "dash",
              touchInput
                ? "Tip: DASH dodges through attacks \u2014 you cannot be hit during it."
                : "Tip: SPACE or right-click dashes \u2014 you cannot be hit during a dash.",
            );
          }
          if (ev.n === 4) {
            showTipOnce(
              "gravityBell",
              touchInput
                ? "Tip: tap BELL to toss a Gravity Bell at enemies. Hold the right side to aim where it lands."
                : "Tip: press G to toss a Gravity Bell. It pulls enemies together and bursts. Charges refill.",
            );
          }
          if (ev.n === 3) {
            showTipOnce(
              "aim",
              touchInput
                ? "Tip: drag the right side to aim yourself. Holding it fires at the nearest enemy."
                : "Tip: hold the left mouse button to aim and fire at the cursor.",
            );
          }
          break;
        }
        case "gadgetReady":
          ui.actionFlash("gravityBell", "pop");
          break;
        case "gadgetDeny":
          ui.actionFlash("gravityBell", "deny");
          break;
        case "boss":
          // 3.1.0: the boss track starts on the spot, at the camera pan
          sound.setMusic("boss", world.biomeFor(world.wave).id);
          showTipOnce("boss", "Bosses telegraph every attack. Move away from marked zones and beams.");
          if (world.player.alive && world.boss && renderer) {
            game.intro = { t: 0 };
            renderer.focusOn(world.boss.x, world.boss.y);
            input.settle();
          } else {
            ui.banner(ev.name, ev.title, "boss", 2600);
          }
          break;
        case "novaReady":
          showTipOnce(
            "fireBurst",
            touchInput
              ? "Fire Burst is charged \u2014 tap BURST to unleash a wide shockwave."
              : "Fire Burst is charged \u2014 press E to unleash a wide shockwave.",
          );
          break;
        case "cleared":
          ui.banner(ev.boss ? "Boss Defeated" : "Cleared", ev.flawless ? "Flawless" : `Wave ${ev.n}`, "good", 1500);
          if (!ev.boss) {
            game.slowMo = Math.max(game.slowMo, 0.45);
          }
          break;
        case "hurt":
          if (!ev.chip) {
            ui.hurtFlash();
            overlay.addHurt(world, ev.sx, ev.sy);
          }
          break;
        case "champion":
          ui.banner(
            "Champion",
            `A ${enemyDefs[ev.type].name} rallies the pack \u2014 nearby enemies move faster`,
            "warn",
            2200,
          );
          showTipOnce("champion", "Champions bolster nearby enemies. Defeat the champion to break the aura.");
          break;
        case "championDown":
          ui.banner("Champion Defeated", "Pack aura broken", "good", 1400);
          game.slowMo = Math.max(game.slowMo, 0.5);
          break;
        case "bossAtk":
          overlay.callout(ev.atk, ev.id);
          break;
        case "offer":
          if (!game.overShown) {
            store.data.run = world.snapshot();
            store.save("offer");
          }
          break;
        case "maxed":
          ui.toast(`No crafts available · ${ev.heal > 0 ? `+${ev.heal} HP · ` : ""}+${ev.shards} shards`, "gold", 3500);
          break;
        case "combo":
          ui.comboPop(ev.n, ev.bonus);
          break;
        case "bountyPulse":
          if (ev.amount > 0) ui.toast(`${ev.label || "Bonus"} · +${ev.amount} shards`, "good hint", 1800);
          else if (ev.label) ui.toast(ev.label, "good hint", 1800);
          break;
        case "pick":
          if (ev.evo) {
            ui.banner("Master Craft", upgradesById[ev.id].name, "good", 1800);
          }
          break;
        case "dash":
          if (game.tut?.step === 2) {
            game.tut.dashed = true;
          }
          break;
        case "enrage":
          ui.banner("Phase 2", "The Boss speeds up", "warn", 1400);
          break;
        case "mutator":
          if (world.wave === 1 || world.biomeFor(world.wave - 1).id !== world.biomeFor(world.wave).id)
            cardMutator = { ...ev, wave: world.wave };
          else announceMutator(ev);
          break;
        case "phase":
          ui.banner(`Phase ${ev.n}`, ev.n === 2 ? "The arena shifts" : "Final phase!", "warn", 1600);
          break;
        case "bossDown":
          game.slowMo = 1.1;
          if (world.player.alive) awardBossMedal(ev, world);
          break;
        case "revive":
          ui.banner("Second Chance", "Back in the fight!", "good", 1600);
          break;
        case "die":
          game.slowMo = 0.55;
          sound.setMusic("off");
          break;
        case "victory":
          sound.setMusic("menu");
          break;
      }
    // 2.5.0 D: show the title cards
    try {
      if (card) {
        ui.biomeCard(world.biomeFor(card.n), card.n);
        cardWave = card.n;
        cardEvent = (card.event && waveEvents[card.event]) || null;
      }
      if (boss) {
        ui.bossCard(boss.id, world.biomeFor(world.wave));
      }
      // the biome card stays for the first BIOME_CARD_TIME s of its wave (game time), the boss card for the
      // camera pan; then they fade. An event of the biome's first wave is announced after the card.
      const hold = ui.cardHold;
      if (
        hold &&
        (hold.kind === "boss"
          ? !game.intro
          : world.wave !== cardWave || world.state !== "fight" || world.waveT >= BIOME_CARD_TIME)
      ) {
        ui.releaseTitleCard();
        const ev = hold.kind === "biome" && world.wave === cardWave && world.state === "fight" && cardEvent;
        const wave = cardWave;
        const mut = hold.kind === "biome" && cardMutator && cardMutator.wave === world.wave ? cardMutator : null;
        if (hold.kind === "biome") cardMutator = null;
        if (ev) waveAnnouncements.push({ world, wave, at: world.waveT + 0.45, event: ev });
        if (mut) waveAnnouncements.push({ world, wave, at: world.waveT + (ev ? 3.1 : 0.45), mutator: mut });
        if (hold.kind === "biome") {
          cardEvent = null;
        }
      }
      while (waveAnnouncements.length) {
        const notice = waveAnnouncements[0];
        if (notice.world !== world || world.state !== "fight" || notice.wave !== world.wave) {
          waveAnnouncements.shift();
          continue;
        }
        if (game.paused || world.waveT < notice.at) break;
        waveAnnouncements.shift();
        if (notice.mutator) announceMutator(notice.mutator);
        else {
          const { event } = notice;
          ui.banner(event.name, `Wave ${world.wave} · ${event.desc}`, "good", 2600);
          sound.play("event", event.id);
        }
      }
    } catch (err) {
      logError("titlecard", err);
    }
  }
  // 2.6.0: 1.5 s -> 3 s, so the camera pan and the boss card can be read (the world stands still meanwhile)
  const BOSS_INTRO_TIME = 3;
  // 2.6.0: how long the biome card stays, in game seconds of its wave (was 1.6)
  const BIOME_CARD_TIME = 3.5;
  function updateBossIntro(dt, world) {
    let intro = game.intro;
    intro.t += dt;
    if (renderer) {
      renderer.focusK = intro.t / BOSS_INTRO_TIME;
    }
    if (intro.t >= BOSS_INTRO_TIME || !world.boss) {
      game.intro = null;
      if (renderer) {
        renderer.focusOn(null);
      }
      if (world.boss) {
        world.boss.spawnT = Math.min(world.boss.spawnT, 0.1);
      }
      input.settle();
      game.acc = 0;
    }
  }
  let heartbeatTimer = 0;
  function updateHeartbeat(dt, world) {
    let player = world.player;
    if (world.state !== "fight" || !player.alive || player.hp / world.stats.maxHp >= 0.25) {
      heartbeatTimer = 0;
      return;
    }
    heartbeatTimer -= dt;
    if (heartbeatTimer <= 0) {
      heartbeatTimer = 0.95;
      sound.play("heart");
    }
  }
  const moveTip = touchInput ? "Drag the left side to move." : "Move with W A S D or the arrow keys.";
  const aimTips = touchInput
    ? ["Drag the right side to aim and fire.", "Auto-fire is on. Drag the right side to aim yourself."]
    : ["Hold the left mouse button to aim and shoot.", "Auto-fire is on. Hold the left mouse button to aim yourself."];
  const dashTip = touchInput
    ? "Tap DASH to dodge the ring before it fills."
    : "Press SPACE or right-click to dash before the ring fills.";
  const shardsTip = "Pick up shards to spend in the Workshop after the run.";
  const tutorialTips = [moveTip, "", dashTip, shardsTip];

  function updateTutorial(dt, world) {
    const tut = game.tut;
    if (!tut) return;
    tut.t += dt;
    if (world.state !== "fight" || (tut.step === 3 && tut.t > 3.2)) {
      game.tut = null;
      world.hold = false;
      ui.coach(null);
      const seen = store.data.seen;
      seen.tutorial = true;
      seen.tip_dash = true;
      seen.tip_aim = true;
      store.save("tutorial");
      return;
    }
    const { player } = world;
    if (tut.step === 0) {
      if (Math.hypot(player.vx, player.vy) > 2) tut.moved += dt;
      if (tut.moved >= 0.32 || tut.t > 8) {
        tut.step = 1;
        tut.t = 0;
        tut.k0 = world.kills;
        world.hold = false;
        world.groupT = 0;
      }
    } else if (tut.step === 1) {
      const kills = world.kills - tut.k0;
      if (kills >= 4 || (kills > 0 && player.manual && player.firing) || tut.t > 10) {
        tut.step = 2;
        tut.t = 0;
        world.hazard({
          x: player.x,
          y: player.y,
          r: 2.35,
          delay: Math.max(1.55, player.dashCdT + 0.9),
          dmg: 0,
          kind: "dashPractice",
        });
      }
    } else if (tut.step === 2 && (tut.dashed || tut.t > 6)) {
      tut.step = 3;
      tut.t = 0;
    }
    const tip = tut.step === 1 ? aimTips[store.data.settings.autoFire !== false ? 1 : 0] : tutorialTips[tut.step];
    ui.coach(tut.step, tutorialTips.length, tip);
  }
  function showTipOnce(key, text) {
    let seen = store.data.seen;
    if (!seen["tip_" + key]) {
      seen["tip_" + key] = true;
      store.save("tip");
      ui.toast(text, "hint", 5200);
    }
  }
  // 2.8.1: cached; it is read every frame and getComputedStyle forces a style recalculation on phones.
  // The insets only change with the window size, so the cache is keyed on it (and refreshed every 2 s).

  function resetRunFeedback() {
    RL_INTRO.queue.length = 0;
    RL_INTRO.last = 0;
    cardWave = heartbeatTimer = 0;
    cardEvent = cardMutator = null;
    waveAnnouncements.length = 0;
  }
  return {
    syncSoundMuffle,
    rlIntroEvents,
    handleWorldEvents,
    updateBossIntro,
    updateHeartbeat,
    updateTutorial,
    resetRunFeedback,
  };
}
