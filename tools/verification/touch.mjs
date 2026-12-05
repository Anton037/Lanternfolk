// How the place answers the Lantern Keeper: screenshots of the touches the local-sound pass added on screen.
//   storm-arcs   - small arcs crackling off Storm Court's copper pylons and coils near the player
//   cover-hits   - shots hitting cover knock off bits of its material, per biome
//   bog-splash   - stepping and blasting into a Moss Bog pool throws water
// Usage: node tools/verify.js touch [out-dir]
import { chromium } from "playwright";
import fs from "node:fs";
import { launchOptions } from "../browser.js";

const url = process.argv[2] || "http://localhost:8124/index.html";
const out = process.argv[3] || "verification-output/touch";
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch(launchOptions());
const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
page.setDefaultTimeout(120000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (fn) =>
    raf((t) => {
      if (!window.__visualManualFrames) fn(t);
    });
});
await page.goto(url);
await page.waitForFunction(() => window.__riftTest?.renderer, null, { timeout: 90000 });
await page.waitForFunction(
  () =>
    window.__riftTest.renderer.arena.uniforms.uTerrainReady.value === 1 && window.__riftTest.renderer.finishAtlasReady,
);
await page.evaluate(() => (window.__visualManualFrames = true));

async function scene(name, biome, setup) {
  const info = await page.evaluate(
    ({ biome, setup }) => {
      const T = window.__riftTest;
      for (const k of Object.keys(T.store.data.seen)) T.store.data.seen[k] = true;
      T.game.startRun({});
      const g = T.game,
        w = g.world,
        r = T.renderer;
      g.paused = true;
      w.startWave(w.route.indexOf(biome) * 7 + 2);
      g.intro = null;
      w.god = true;
      w.enemies.length = 0;
      r.focusOn(null);
      w.fx.length = 0;
      r.P.n = 0;
      // settle the arena
      for (let i = 0; i < 8; i++) r.frame(1 / 12, w);
      const settings = T.store.data.settings;
      const cover = w.arena.obs;
      const near = (list) => list.reduce((b, o) => (!b || Math.hypot(o.x, o.y) < Math.hypot(b.x, b.y) ? o : b), null);
      const P = w.player;
      const events = [];
      const fn = new Function("w", "r", "P", "cover", "near", "events", setup);
      const frames = fn(w, r, P, cover, near, events) || 3;
      r.resetCamera();
      r.consume(events, w, settings);
      for (let i = 0; i < frames; i++) r.frame(1 / 30, w);
      return { biome: w.arena.biome.id, particles: r.P.n, lines: r.lines.length };
    },
    { biome, setup },
  );
  await page.screenshot({ path: `${out}/${name}.png` });
  console.log(name, JSON.stringify(info));
}

await scene(
  "storm-arcs",
  "blossomMeadow",
  `
  const copper = cover.filter((o) => o.variant === 0 || o.variant === 2);
  if (!copper.length) throw new Error("no copper cover: " + JSON.stringify(cover.map((o) => o.variant)));
  const a = near(copper);
  P.x = a.x + 2.2; P.y = a.y + 1.4;
  const life = r.ambientLife || r.life || null;
  for (const k of Object.keys(r)) if (r[k] && typeof r[k].updateArcs === "function") { r[k].arcT = 0; r[k].updateArcs(0.016, w); r[k].arcT = 0; r[k].updateArcs(0.016, w); }
  return 1;
`,
);
for (const biome of ["blossomMeadow", "snowRidge", "mossBog", "starHall", "emberHill", "sunDunes"])
  await scene(
    `cover-hits-${biome}`,
    biome,
    `
  const sorted = [...cover].sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y)).slice(0, 4);
  const o = sorted[0];
  P.x = o.x + (o.r || o.w || 1) + 1.6; P.y = o.y + 0.6;
  for (const c of sorted) {
    const ex = c.x + (c.r || c.w || 1) + 0.05, ey = c.y;
    for (let i = 0; i < 4; i++) events.push({ k: "spark", x: ex, y: ey + (i - 1.5) * 0.3, w: "lanternGun", wall: true });
  }
  return 2;
`,
  );
await scene(
  "bog-splash",
  "mossBog",
  `
  const pool = near(w.arena.acid);
  P.x = pool.x; P.y = pool.y;
  events.push({ k: "land", x: P.x, y: P.y, ground: "acid" });
  events.push({ k: "boom", x: pool.x + 1.6, y: pool.y - 0.8, r: 1.8, kind: "pop" });
  return 2;
`,
);
await browser.close();
if (errors.length) {
  console.log("ERRORS", errors);
  process.exit(1);
}
console.log("PROBE: ok");
