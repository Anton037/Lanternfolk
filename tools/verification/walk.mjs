// Walk tour: renders what the Lantern Keeper hears while walking a fixed route through each biome (no music, no
// enemies): from the centre to the nearest cover, through the biome's feature (a bog pool, an ice sheet, a portal,
// a dust devil, a lava hazard or a storm pylon), out to the edge and back, with a dash on the way. It shows whether
// the place sounds different where you stand. For each biome it reports the loudness of three stretches of the
// route (centre, at cover, at the edge) and writes one stereo WAV per biome into out-dir.
// Usage: node tools/verify.js walk [out-dir] [biome,...]
import { chromium } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { launchOptions } from "../browser.js";
import { openAudioPage } from "./audio-page.mjs";

const BASE = process.argv[2] || "http://localhost:8124/index.html";
const OUT = process.argv[3] || null;
const ONLY = (process.argv[4] || "").split(",").filter(Boolean);
const SECS = 26;
const SR = 32000;
const BIOMES = ["blossomMeadow", "snowRidge", "mossBog", "emberHill", "sunDunes", "starHall"].filter(
  (b) => !ONLY.length || ONLY.includes(b),
);

const browser = await chromium.launch(launchOptions());
const page = await openAudioPage(browser, BASE);
page.on("pageerror", (err) => console.log("PAGEERROR:", err.message));
const rows = [];
for (const biome of BIOMES) {
  const r = await page.evaluate(
    async ({ biome, secs, SR, wantWav, sfx }) => {
      globalThis.__sfx = sfx;
      const T = window.__riftTest,
        E = T.game.sound.constructor;
      const ctx = new OfflineAudioContext(2, Math.ceil(SR * secs), SR),
        engine = new E();
      let state = 0x5eed + biome.length * 31;
      const random = Math.random;
      Math.random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
      try {
        engine.attach(ctx, { room: true });
        await Promise.all([engine.physical.ready, engine.ambience?.ready, engine.scape?.ready, engine.local?.ready]);
        engine.setVolumes(+(globalThis.__sfx ?? 0.8), 0, 0.8);
        engine.biome = biome;
        engine.mode = "fight";
        engine.playKind = "fight";
        engine.playBiome = biome;
        engine.intensity = engine.want = 0.5;
        engine.live = () => true;
        engine.startTone(biome);
        const world = new T.World({ seed: 0x3160, weapon: "lanternGun", threat: 0, ws: {} });
        const index = world.route.indexOf(biome);
        world.startWave(3 + 7 * index);
        world.updateSpawns = () => {};
        world.checkWaveEnd = () => {};
        world.enemies.length = 0;
        world.state = "fight";
        const A = world.arena,
          P = world.player;
        P.x = 0;
        P.y = 0;
        // the route: centre -> nearest cover -> the biome's feature -> the nearest edge -> centre
        const near = (list) => list.reduce((b, o) => (!b || Math.hypot(o.x, o.y) < Math.hypot(b.x, b.y) ? o : b), null);
        const cover = near(A.obs) || { x: 4, y: 0 };
        const coverSide = { x: cover.x - Math.sign(cover.x || 1) * ((cover.r || cover.w || 1) + 1.1), y: cover.y };
        const feat = near(A.acid) ||
          near(A.ice) ||
          (A.portals[0] && { x: A.portals[0].ax, y: A.portals[0].ay + 1.5 }) ||
          near(A.devils) || { x: -A.W * 0.55, y: A.H * 0.45 };
        const edge = { x: A.W - 1.2, y: feat.y * 0.5 };
        const route = [
          [{ x: 0, y: 0 }, 4],
          [coverSide, 6],
          [feat, 3],
          [{ x: feat.x + (feat.x - coverSide.x) * 0.25, y: feat.y + (feat.y - coverSide.y) * 0.25 }, 3],
          [edge, 6],
          [{ x: 0, y: 0 }, 4],
        ];
        const segOf = (t) => {
          let acc = 0;
          for (let i = 0; i < route.length; i++) {
            acc += route[i][1];
            if (t < acc) return i;
          }
          return route.length - 1;
        };
        const sim = 1 / 60;
        let simT = 0,
          iceT = 0,
          poolT = 0,
          dashed = false;
        for (let t = 0.1; t < secs; t += 0.1)
          ctx.suspend(t).then(() => {
            while (simT < t) {
              const seg = segOf(simT);
              const goal = route[seg][0];
              const dx = goal.x - P.x,
                dy = goal.y - P.y,
                d = Math.hypot(dx, dy);
              const input = d > 0.35 ? { mx: dx / d, my: dy / d } : { mx: 0, my: 0 };
              if (seg === 4 && !dashed && d < 6) {
                input.dash = true;
                dashed = true;
              }
              world.step(sim, input);
              simT += sim;
            }
            if (P.onIce) iceT += 0.1;
            if (A.inAcid(P.x, P.y)) poolT += 0.1;
            engine.consume(world.fx, world);
            world.fx.length = 0;
            engine.place(world, 0.1);
            engine.simT = 0.25 + t;
            ctx.resume();
          });
        const buf = await ctx.startRendering();
        const L = buf.getChannelData(0),
          R = buf.getChannelData(1);
        const span = (a, b) => {
          let s = 0;
          const i0 = Math.floor(SR * a),
            i1 = Math.floor(SR * b);
          for (let i = i0; i < i1; i++) s += (L[i] * L[i] + R[i] * R[i]) / 2;
          return Math.sqrt(s / (i1 - i0));
        };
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
        return {
          centre: span(1, 4),
          cover: span(7, 10),
          feature: span(13, 16),
          edge: span(19, 22),
          wav,
          dbg: {
            buf: !!engine.local?.buffer,
            ch: engine.localSt?.channels?.size,
            em: engine.localSt?.emitters?.length,
            iceT,
            poolT,
            feat,
            end: [P.x, P.y],
          },
        };
      } finally {
        Math.random = random;
      }
    },
    { biome, secs: SECS, SR, wantWav: !!OUT, sfx: process.env.WALK_SFX ?? 0.8 },
  );
  rows.push({ biome, ...r });
  console.log(biome, JSON.stringify(r.dbg));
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
    writeFileSync(path.join(OUT, `${biome}-walk.wav`), Buffer.concat([head, pcm]));
  }
}
await browser.close();
const db = (x) => (x > 0 ? (20 * Math.log10(x)).toFixed(1) : "-inf");
console.log("biome        centre   cover  feature    edge   spread dB");
for (const r of rows) {
  const v = [r.centre, r.cover, r.feature, r.edge];
  const spread = 20 * Math.log10(Math.max(...v) / Math.min(...v));
  console.log(`${r.biome.padEnd(11)} ${v.map((x) => db(x).padStart(7)).join(" ")}  ${spread.toFixed(1).padStart(9)}`);
}
console.log("\nPROBE: ok");
