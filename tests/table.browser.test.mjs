// Plays the built game (work/test-dist, built by `npm test` / `npm run e2e`) in Chromium, served under a sub-path
// like GitHub Pages: a fresh journey from the title to the first duel, a card dragged onto a lane, a turn ended,
// the duel resumed after a reload, a Guardian duel, a won duel's reward pick, and the offline install. Any page error or console error fails.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { serve } from "../tools/serve.js";
import { launchOptions } from "../tools/browser.js";

const DIST = path.resolve("work/test-dist");
const BASE = "/any-folder/";
const VIEW = { width: 640, height: 400 };
let server, url, browser;

before(async () => {
  assert.ok(fs.existsSync(path.join(DIST, "index.html")), "build first: node build.js --test");
  ({ server, url } = await serve(DIST, 0, { base: BASE }));
  browser = await chromium.launch(launchOptions());
});
after(async () => {
  await browser?.close();
  server?.close();
});

async function open(context, query = "") {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(`page error: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  // fast animations keep the test short; the saved setting is what a player can pick in Settings
  await page.addInitScript(() => {
    if (!localStorage.getItem("lanternfolk.save.v1"))
      localStorage.setItem("lanternfolk.save.v1", JSON.stringify({ settings: { speed: 2, master: 0 } }));
  });
  await page.goto(url + query);
  return { page, errors };
}

const game = (page, fn, arg) => page.evaluate(fn, arg);
const duelReady = (page, timeout = 90000) =>
  page.waitForFunction(
    () => {
      const d = window.__lanternfolk?.duel;
      return d && !d.busy && d.state.phase === "you" && !document.querySelector("#pages > *");
    },
    null,
    { timeout },
  );

/** Turn every open story page until `done` holds (title, tutorial and land pages all advance with a click). */
async function turnPages(page, done, timeout = 90000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await game(page, done)) return;
    const button = page.locator("#pages button").first();
    if (await button.isVisible().catch(() => false)) await button.click({ timeout: 2000 }).catch(() => {});
    else if (await page.locator("#pages > *").count()) await page.mouse.click(VIEW.width / 2, VIEW.height / 2);
    await page.waitForTimeout(400);
  }
  throw new Error("story pages did not lead on");
}

/** Drag the first playable card from the hand onto a free lane with the mouse, as a player would. */
async function playACard(page) {
  const move = await game(page, () => {
    const d = window.__lanternfolk.duel;
    const LANE_X = [-3.45, -1.15, 1.15, 3.45];
    for (let i = 0; i < d.state.you.hand.length; i++) {
      const lanes = d.playableLanes(i).filter((l) => !d.state.you.board[l]);
      if (!lanes.length || d.state.you.hand[i].cost.snuff || d.state.you.hand[i].cost.page) continue;
      const p = d.hand[i].root.position;
      return {
        from: d.ts.toScreen(p.x, p.y + 0.3, p.z - 0.3),
        to: d.ts.toScreen(LANE_X[lanes[0]], 0.2, 1.35),
        id: d.state.you.hand[i].id,
      };
    }
    return null;
  });
  if (!move) return null;
  await page.mouse.move(move.from.x, move.from.y);
  await page.mouse.down();
  for (let k = 1; k <= 8; k++)
    await page.mouse.move(
      move.from.x + ((move.to.x - move.from.x) * k) / 8,
      move.from.y + ((move.to.y - move.from.y) * k) / 8,
    );
  await page.mouse.up();
  return move.id;
}

test("a new journey reaches the first duel, plays a turn and resumes after a reload", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context);
  await page.getByRole("button", { name: "Begin the journey" }).click({ timeout: 60000 });
  // the opening story, then the land's map: pick the first stop on the road
  await turnPages(page, () => !!window.__lanternfolk.map?.choices?.length && window.__lanternfolk.table.view === "map");
  const stop = await game(page, () => {
    const { map, table } = window.__lanternfolk;
    const q = map.toTable(map.run.map.nodes[map.choices[0]]);
    return table.toScreen(q.x, 0.42, q.z);
  });
  await page.mouse.click(stop.x, stop.y);
  // the first duel teaches with two pages first
  await turnPages(page, () => {
    const d = window.__lanternfolk.duel;
    return d && !d.busy && d.state.phase === "you" && !document.querySelector("#pages > *");
  });
  const before = await game(page, () => window.__lanternfolk.duel.state.you.board.filter(Boolean).length);
  const played = await playACard(page);
  assert.ok(played, "the opening hand has a card to play");
  await duelReady(page);
  assert.equal(await game(page, () => window.__lanternfolk.duel.state.you.board.filter(Boolean).length), before + 1);

  await game(page, () => window.__lanternfolk.duel.tryEnd());
  await page.waitForFunction(() => window.__lanternfolk.duel.state.turn >= 2, null, { timeout: 90000 });
  await duelReady(page);
  const turn = await game(page, () => window.__lanternfolk.duel.state.turn);

  // the duel in progress is saved: a reload offers to continue and sits back down at the same turn
  await page.reload();
  await page.getByRole("button", { name: "Continue the journey" }).click({ timeout: 60000 });
  await turnPages(page, () => !!window.__lanternfolk.duel && !window.__lanternfolk.duel.busy);
  assert.equal(await game(page, () => window.__lanternfolk.duel.state.turn), turn);
  assert.ok(await game(page, (id) => window.__lanternfolk.duel.state.you.board.some((c) => c && c.id === id), played));
  assert.deepEqual(errors, []);
  await context.close();
});

test("a Guardian sits down at the table and its duel plays", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?duel=blossomStag");
  await turnPages(page, () => {
    const d = window.__lanternfolk.duel;
    return d && !d.busy && d.state.phase === "you" && !document.querySelector("#pages > *");
  });
  assert.ok(await game(page, () => !!window.__lanternfolk.duel.state.foe.guardian));
  await game(page, () => window.__lanternfolk.duel.tryEnd());
  await page.waitForFunction(
    () => window.__lanternfolk.duel.state.turn >= 2 || window.__lanternfolk.duel.state.result,
    null,
    {
      timeout: 90000,
    },
  );
  assert.deepEqual(errors, []);
  await context.close();
});

test("a won duel goes on to the reward pick, its caption and Take nothing in view", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?duel=meadowBees");
  await turnPages(page, () => {
    const d = window.__lanternfolk.duel;
    return d && !d.busy && d.state.phase === "you" && !document.querySelector("#pages > *");
  });
  const played = await playACard(page);
  assert.ok(played, "the opening hand has a card to play");
  await duelReady(page);
  // make this strike the last one: the lane ahead is open and the Wick has one spark left
  await game(page, () => {
    const { state } = window.__lanternfolk.duel;
    const lane = state.you.board.findIndex(Boolean);
    state.you.board[lane].strike = 3;
    state.foe.board[lane] = null;
    state.foe.wick = 1;
    window.__lanternfolk.duel.tryEnd();
  });
  const skip = page.getByRole("button", { name: "Take nothing" });
  await skip.waitFor({ state: "visible", timeout: 90000 });
  await page.waitForFunction(
    () => {
      const c = document.querySelector(".hud-caption");
      return c && c.classList.contains("on") && c.textContent.includes("The Wayfarer offers three") && c.offsetParent;
    },
    null,
    { timeout: 10000 },
  );
  await skip.click();
  await page.waitForFunction(() => window.__duelResult === true, null, { timeout: 30000 });
  assert.deepEqual(errors, []);
  await context.close();
});

test("held upright, the game asks to be turned sideways and the table comes back when it is", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const { page, errors } = await open(context);
  const card = page.locator(".turn-device");
  await card.waitFor({ state: "visible", timeout: 60000 });
  assert.match(await card.innerText(), /Turn your device sideways/);
  await page.setViewportSize({ width: 844, height: 390 });
  await card.waitFor({ state: "hidden", timeout: 10000 });
  await page.getByRole("button", { name: "Begin the journey" }).waitFor({ timeout: 60000 });
  assert.deepEqual(errors, []);
  await context.close();
});

test("the game installs for offline play and opens without a network", async () => {
  const context = await browser.newContext({ viewport: VIEW });
  const { page, errors } = await open(context, "?offline");
  await page.getByRole("button", { name: "Begin the journey" }).waitFor({ timeout: 60000 });
  const installed = async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    return !!reg?.active && (await caches.keys()).some((k) => k.startsWith("lanternfolk:"));
  };
  for (let i = 0; i < 120 && !(await game(page, installed)); i++) await page.waitForTimeout(500);
  assert.ok(await game(page, installed), "the service worker installed the game");
  // every precached file is there, including the sound banks and the textures
  const cached = await game(page, async () => {
    const keys = await caches.keys();
    const c = await caches.open(keys.find((k) => k.startsWith("lanternfolk:")));
    return (await c.keys()).map((r) => new URL(r.url).pathname);
  });
  for (const f of [
    "audio/foley.wav",
    "audio/instruments.mp3",
    "audio/room.mp3",
    "textures/surface-atlas.webp",
    "index.html",
  ])
    assert.ok(cached.includes(BASE + f), `${f} is cached (${cached.join(", ")})`);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "Begin the journey" }).waitFor({ timeout: 60000 });
  assert.deepEqual(errors, []);
  await context.close();
});
