// Soundscape probe: renders what each biome sounds like in three moments of a run, with the real music,
// the real place sounds and the real reverb, and reports how loud the ambience is next to the music:
//   fight - a busy wave (fight theme at high intensity),
//   lull  - right after a wave is cleared (the theme thins out, the bed swells),
//   boss  - a Guardian in phase 3 (boss track, boss weather, renderer weather cues).
// Usage: node tools/verify.js soundscape [out-dir]   (out-dir: also writes one stereo WAV per biome and moment)
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launchOptions } from "../browser.js";
import { openAudioPage } from "./audio-page.mjs";

const BASE = process.argv[2] || "http://localhost:8124/index.html";
const OUT = process.argv[3] || null;
const SECS = 10;
const SR = 32000;
const BIOMES = ["blossomMeadow", "snowRidge", "mossBog", "emberHill", "sunDunes", "starHall"];
const MOMENTS = ["fight", "lull", "boss"];

const browser = await chromium.launch(launchOptions());
const page = await openAudioPage(browser, BASE);
page.on("pageerror", (err) => console.log("PAGEERROR:", err.message));
const rows = [];
const fails = [];
for (const biome of BIOMES) {
  for (const moment of MOMENTS) {
    for (const layer of ["amb", "all"]) {
      const r = await page.evaluate(
        async ({ biome, moment, layer, secs, SR, wantWav }) => {
          const T = window.__riftTest,
            E = T.game.sound.constructor;
          const ctx = new OfflineAudioContext(2, Math.ceil(SR * secs), SR),
            engine = new E();
          let state = 0x5eed + biome.length * 31 + moment.length;
          const random = Math.random;
          Math.random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
          try {
            engine.attach(ctx, { room: true });
            await Promise.all([
              engine.physical.ready,
              engine.instruments?.ready,
              engine.ambience?.ready,
              engine.scape?.ready,
            ]);
            engine.setVolumes(0.8, layer === "amb" ? 0 : 0.45, 0.8);
            const boss = moment === "boss";
            const kind = boss ? "boss" : "fight";
            const intensity = moment === "fight" ? 0.9 : boss ? 1 : 0.05;
            engine.biome = biome;
            engine.mode = kind;
            engine.playKind = kind;
            engine.playBiome = biome;
            engine.intensity = intensity;
            engine.want = intensity;
            engine.heat = boss ? 2 : 0;
            engine.live = () => true;
            engine.setMusic?.(kind, biome);
            const info = E.trackInfo(kind, biome),
              len = 60 / info.bpm / 4;
            if (layer === "all") {
              engine.fade.gain.value = info.gain;
              engine.mixFor(kind);
              engine.startMusicBed(kind, biome, 0.05);
            }
            engine.startTone(biome);
            const world = new T.World({ seed: 0x3160, weapon: "lanternGun", threat: 0, ws: {} });
            const index = world.route.indexOf(biome);
            world.startWave((boss ? 7 : moment === "lull" ? 4 : 2) + 7 * index);
            world.state = moment === "lull" ? "cleared" : "fight";
            if (boss) world.boss = { phaseN: 3, dead: false, x: 0, y: 6, type: "boss" };
            let n = 0,
              cueT = 0;
            for (let t = 0.1; t < secs; t += 0.1)
              ctx.suspend(t).then(() => {
                world.waveT += 0.1;
                if (boss && T.soundCue && t >= cueT) {
                  cueT = t + 1.6;
                  const cue = {
                    blossomMeadow: "lightning",
                    emberHill: "lavaSpit",
                    mossBog: "sporeBreath",
                    starHall: "fallingStar",
                    sunDunes: "sandGust",
                  }[biome];
                  if (cue) T.soundCue(cue, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, 1);
                }
                if (moment === "fight" && T.soundCue && t > 1 && Math.random() < 0.05)
                  T.soundCue("flee", (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6, 1);
                engine.place(world, 0.1);
                engine.simT = 0.25 + t;
                if (layer === "all")
                  while (n * len <= t) {
                    engine.cycle = Math.floor(n / info.steps);
                    engine.note(n % info.steps, 0.25 + n * len);
                    n++;
                  }
                ctx.resume();
              });
            const buf = await ctx.startRendering();
            const L = buf.getChannelData(0),
              R = buf.getChannelData(1),
              i0 = Math.floor(SR * 1.5);
            let sum = 0;
            for (let i = i0; i < L.length; i++) sum += (L[i] * L[i] + R[i] * R[i]) / 2;
            const rms = Math.sqrt(sum / (L.length - i0));
            let wav = null;
            if (wantWav) {
              const pcm = new Int16Array(L.length * 2);
              for (let i = 0; i < L.length; i++) {
                pcm[2 * i] = Math.max(-32767, Math.min(32767, L[i] * 32767));
                pcm[2 * i + 1] = Math.max(-32767, Math.min(32767, R[i] * 32767));
              }
              let s = "";
              const bytes = new Uint8Array(pcm.buffer);
              for (let i = 0; i < bytes.length; i += 0x8000)
                s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
              wav = btoa(s);
            }
            return { rms, wav, scape: !!engine.toneBed?.layers };
          } finally {
            Math.random = random;
          }
        },
        { biome, moment, layer, secs: SECS, SR, wantWav: !!OUT && layer === "all" },
      );
      if (!(r.rms > 0)) fails.push(`${biome} ${moment} ${layer}: silent`);
      rows.push({ biome, moment, layer, rms: r.rms, scape: r.scape });
      if (OUT && r.wav) {
        mkdirSync(OUT, { recursive: true });
        const pcm = Buffer.from(r.wav, "base64");
        const head = Buffer.alloc(44);
        head.write("RIFF", 0);
        head.writeUInt32LE(36 + pcm.length, 4);
        head.write("WAVEfmt ", 8);
        head.writeUInt32LE(16, 16);
        head.writeUInt16LE(1, 20);
        head.writeUInt16LE(2, 22);
        head.writeUInt32LE(SR, 24);
        head.writeUInt32LE(SR * 4, 28);
        head.writeUInt16LE(4, 32);
        head.writeUInt16LE(16, 34);
        head.write("data", 36);
        head.writeUInt32LE(pcm.length, 40);
        writeFileSync(path.join(OUT, `${biome}-${moment}.wav`), Buffer.concat([head, pcm]));
      }
    }
  }
}
await browser.close();
const db = (x) => (x > 0 ? (20 * Math.log10(x)).toFixed(1) : "-inf");
console.log("biome       moment  ambience dBFS  full mix dBFS  music-over-ambience dB  layered");
for (const biome of BIOMES)
  for (const moment of MOMENTS) {
    const a = rows.find((r) => r.biome === biome && r.moment === moment && r.layer === "amb");
    const m = rows.find((r) => r.biome === biome && r.moment === moment && r.layer === "all");
    const musicOnly = Math.sqrt(Math.max(1e-12, m.rms ** 2 - a.rms ** 2));
    console.log(
      `${biome.padEnd(11)} ${moment.padEnd(6)}  ${db(a.rms).padStart(13)}  ${db(m.rms).padStart(13)}  ${(
        20 * Math.log10(musicOnly / a.rms)
      )
        .toFixed(1)
        .padStart(22)}  ${a.scape ? "yes" : "no"}`,
    );
  }
if (fails.length) console.log("\nFAILS:\n" + fails.join("\n"));
console.log(fails.length ? "\nPROBE: FAIL" : "\nPROBE: ok");
process.exit(fails.length ? 1 : 0);
