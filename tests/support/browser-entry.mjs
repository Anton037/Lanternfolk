// Bundled in work/test-dist when running browser tests or verification probes.
import { game, ui, store, renderer, overlay } from "../../src/main.js";
import { makeRng, hashString } from "../../src/core/util.js";
import { World } from "../../src/core/world.js";
import { biomeList } from "../../src/data/biomes.js";
import { rlRunHealth } from "./browser-health.mjs";
import { probeLightShaft, probeDirectionalShadows } from "./lighting.mjs";
import { auditLayout } from "./layout-audit.mjs";
import { installAudioProbes } from "./offline-audio.mjs";
import { soundCue } from "../../src/audio/cues.js";

installAudioProbes();
window.__riftTest = {
  game,
  ui,
  store,
  renderer,
  overlay,
  World,
  biomeList,
  makeRng,
  hashString,
  probeLightShaft,
  probeDirectionalShadows,
  health: rlRunHealth,
  soundCue,
};
window.__riftLayoutAudit = auditLayout;
