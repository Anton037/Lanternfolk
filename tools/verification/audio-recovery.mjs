// Chaos checks for the audio-engine reliability fixes (audit H1/H2) and the music room swap on track changes.
// Usage: node tools/verify.js probe-audio, or node tools/verification/audio-recovery.mjs [base-url]   (a server must already serve the build)
import { chromium } from "playwright";
import { launchOptions } from "../browser.js";
import { openAudioPage } from "./audio-page.mjs";

const BASE = process.argv[2] || "http://localhost:8124/index.html";
const browser = await chromium.launch(launchOptions(["--autoplay-policy=no-user-gesture-required"]));
const page = await openAudioPage(browser, BASE);
page.on("pageerror", (err) => console.log("PAGEERROR:", err.message));

const result = await page.evaluate(async () => {
  const out = { fail: [] };
  const sound = window.__riftTest.game.sound;
  if (!sound) {
    out.fail.push("no sound engine");
    return out;
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (condition, ms = 2000) => {
    const deadline = performance.now() + ms;
    while (!condition() && performance.now() < deadline) await wait(30);
    return condition();
  };

  // H1: the scheduler is alive and stepping after unlock
  sound.unlock();
  await sound.ctx?.resume?.().catch(() => {});
  sound.setMusic("fight", "blossomMeadow");
  await wait(500);
  if (!sound.timer) out.fail.push("scheduler not running after unlock");
  const sched0 = sound.musicScheduled;
  if (!(await until(() => sound.musicScheduled > sched0))) out.fail.push("scheduler not stepping notes");

  // H1 chaos 1: a throw inside the note path is contained per step (the tick keeps advancing)
  const realNote = sound.note.bind(sound);
  let threw = 0;
  sound.note = (...a) => {
    threw++;
    throw new Error("chaos");
  };
  await wait(300);
  sound.note = realNote;
  if (!threw) out.fail.push("chaos throw never reached the note path");
  if (!sound.timer) out.fail.push("scheduler died after a note throw");
  if (sound.schedFails) out.fail.push("note throw should be contained by the per-step guard");
  const after = sound.musicScheduled;
  if (!(await until(() => sound.musicScheduled > after)))
    out.fail.push("music did not keep stepping through note throws");

  // H1 chaos 2: a throw outside the per-step guard (syncTrack) kills the interval — it must
  // re-arm with a backoff and recover
  const realSyncTrack = sound.syncTrack.bind(sound);
  let stThrew = 0;
  sound.syncTrack = (...a) => {
    stThrew++;
    throw new Error("chaos-track");
  };
  await wait(150);
  sound.syncTrack = realSyncTrack;
  if (!stThrew) out.fail.push("chaos throw never reached syncTrack");
  if (sound.timer) out.fail.push("timer not released after the throw");
  if (!sound.schedFails) out.fail.push("scheduler failure not counted");
  await wait(2200);
  if (!sound.timer) out.fail.push("scheduler did not re-arm after the throw");
  const after2 = sound.musicScheduled;
  if (!(await until(() => sound.musicScheduled > after2))) out.fail.push("music did not recover after the re-arm");

  // H2: a room tone whose build throws is cleaned up, marked dead, and not rebuilt inside 10 s. The tone plays the
  // recorded air once the ambience bank is decoded and a synthesized bed before, so both builders are broken.
  const realOsc = sound.ctx.createOscillator.bind(sound.ctx),
    realSource = sound.ctx.createBufferSource.bind(sound.ctx);
  sound.ctx.createOscillator = sound.ctx.createBufferSource = () => {
    throw new Error("chaos-tone");
  };
  sound.toneBed = null;
  sound.deadTone = Object.create(null);
  let toneThrew = false;
  try {
    sound.startTone("blossomMeadow");
  } catch (e) {
    toneThrew = true;
  }
  sound.ctx.createOscillator = realOsc;
  sound.ctx.createBufferSource = realSource;
  if (toneThrew) out.fail.push("a failed tone build escaped startTone");
  if (sound.toneBed) out.fail.push("toneBed left registered after a failed build");
  if (sound.deadTone.blossomMeadow == null) out.fail.push("deadTone not marked after the throw");
  try {
    sound.startTone("blossomMeadow");
  } catch {}
  if (sound.toneBed) out.fail.push("dead tone was rebuilt inside the 10 s window");
  sound.deadTone = Object.create(null);
  sound.startTone("blossomMeadow");
  if (!sound.toneBed) out.fail.push("tone did not start after the dead mark was cleared");
  sound.stopTone();

  // Track switches swap the music room for a fresh one (quietOld); the old room fades out and is released
  const rooms = new Set([sound.musicEffects]);
  for (const [kind, biome] of [
    ["boss", "blossomMeadow"],
    ["fight", "snowRidge"],
    ["menu", "blossomMeadow"],
    ["fight", "mossBog"],
    ["fight", "emberHill"],
    ["boss", "emberHill"],
    ["fight", "sunDunes"],
    ["boss", "sunDunes"],
  ]) {
    sound.setMusic(kind, biome);
    await wait(150);
    rooms.add(sound.musicEffects);
  }
  if (!sound.timer) out.fail.push("scheduler died across track switches");
  if (!sound.musicEffects?.outputs?.length) out.fail.push("active music room lost after switches");
  if (sound.musicImpulse && !sound.verbIn) out.fail.push("music reverb input lost after switches");
  if (rooms.size < 3) out.fail.push("track switches did not swap in fresh music rooms");
  const before = sound.musicScheduled;
  if (!(await until(() => sound.musicScheduled > before))) out.fail.push("music stopped stepping after the switches");
  return out;
});

console.log(JSON.stringify(result, null, 1));
console.log(result.fail.length ? "AUDIO CHAOS: FAIL" : "AUDIO CHAOS: ok");
await browser.close();
process.exit(result.fail.length ? 1 : 0);
