// Bundled in work/test-dist when running browser tests or verification probes.
import { game, ui, store, renderer, overlay } from "../../src/main.js";
import { World } from "../../src/core/world.js";
import { biomeList } from "../../src/data/biomes.js";
import { rlRunHealth } from "./browser-health.mjs";
import { auditLayout } from "./layout-audit.mjs";
import { installAudioProbes } from "./offline-audio.mjs";

installAudioProbes();
window.__riftTest = { game, ui, store, renderer, overlay, World, biomeList, health: rlRunHealth };
window.__riftLayoutAudit = auditLayout;
