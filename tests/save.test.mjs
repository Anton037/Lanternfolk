// Save integrity, validation, recovery and cross-tab synchronization: real-store tests with isolated in-memory storage.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const pkg = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url)));
globalThis.__RL_VERSION__ = pkg.version;
globalThis.__RL_BUILD__ = pkg.riftline.build;
const entries = new Map();
let blocked = false;
globalThis.localStorage = {
  get length() {
    return entries.size;
  },
  key: (i) => [...entries.keys()][i] ?? null,
  getItem: (k) => entries.get(k) ?? null,
  setItem(k, v) {
    if (blocked) throw new Error("storage full");
    entries.set(k, String(v));
  },
  removeItem: (k) => entries.delete(k),
};
const { SaveStore, SAVE_KEY, SAVE_TEXT_LIMIT, newSave, cleanRun } = await import("../src/core/save.js");
const reset = (raw) => {
  entries.clear();
  blocked = false;
  if (raw) entries.set(SAVE_KEY, raw);
};

test("current IDs preserve boss progress, medals, records and repeated run kills", () => {
  const raw = newSave();
  raw.stats.bosses = { emberKing: 4, sandDragon: 2 };
  raw.stats.medals = { emberKing: { medal: 3, secs: 48, damage: 0 } };
  raw.milestones = { emberKing: true };
  raw.seen = { tutorial: true, tip_dash: true };
  raw.run = {
    v: 1,
    seed: 731,
    weapon: "lanternGun",
    wave: 19,
    hp: 100,
    bossKills: ["emberKing", "sandDragon", "emberKing"],
    takenBy: { emberKing: 12 },
    hitLog: [{ src: "emberKing", dmg: 12 }],
  };
  raw.history = [{ weapon: "lanternGun", killer: "emberKing", wave: 19 }];
  reset(JSON.stringify(raw));
  const store = new SaveStore();
  assert.deepEqual(store.data.stats.bosses, { emberKing: 4, sandDragon: 2 });
  assert.equal(store.data.stats.medals.emberKing.medal, 3);
  assert.equal(store.data.milestones.emberKing, true);
  assert.deepEqual(store.data.seen, { tutorial: true, tip_dash: true });
  assert.deepEqual(store.data.run.bossKills, ["emberKing", "sandDragon", "emberKing"]);
  assert.equal(store.data.run.hitLog[0].src, "emberKing");
  assert.equal(store.data.run.takenBy.emberKing, 12);
  assert.equal(store.data.history[0].killer, "emberKing");
  assert.deepEqual(cleanRun(raw.run).bossKills, store.data.run.bossKills);
  store.data.stats.bosses.emberKing++;
  store.save("test");
  const written = JSON.parse(entries.get(SAVE_KEY));
  assert.equal(written.stats.bosses.emberKing, 5);
  assert.deepEqual(written.run.bossKills, ["emberKing", "sandDragon", "emberKing"]);
  assert.equal(written.history[0].killer, "emberKing");
  assert.deepEqual(new SaveStore().data, store.data, "reload is idempotent and keeps all progress");
});

test("progress, settings, and frame rate limits survive a store round-trip and settings reset", () => {
  reset();
  const store = new SaveStore();
  store.data.shards = 1234;
  store.data.settings.music = 0.2;
  store.data.settings.performanceOverlay = true;
  store.data.settings.frameRate = 120;
  store.save("test");
  const loaded = new SaveStore();
  assert.equal(loaded.data.shards, 1234);
  assert.equal(loaded.data.settings.music, 0.2);
  assert.equal(loaded.data.settings.performanceOverlay, true);
  assert.equal(loaded.data.settings.frameRate, 120);
  loaded.resetSettings();
  assert.equal(new SaveStore().data.shards, 1234);
  assert.deepEqual(new SaveStore().data.settings, newSave().settings);

  for (const frameRate of [30, 60, 120, true, 59, "120", null]) {
    const raw = newSave();
    raw.settings = { ...raw.settings, frameRate };
    reset(JSON.stringify(raw));
    const s = new SaveStore();
    assert.equal(s.data.settings.frameRate, [30, 60, 120].includes(frameRate) ? frameRate : 60);
  }
});

test("an older build preserves unknown data written by a future build", () => {
  const future = { ...newSave(), ver: "99.0.0", shards: 77, cosmetics: { trail: "future" } };
  reset(JSON.stringify(future));
  const store = new SaveStore();
  store.data.shards++;
  store.save("test");
  const saved = JSON.parse(entries.get(SAVE_KEY));
  assert.equal(saved.shards, 78);
  assert.deepEqual(saved.cosmetics, future.cosmetics);
});

test("save reads and imports discard reserved record keys and preserve valid progress", () => {
  const progress = newSave();
  progress.shards = 42;
  progress.stats.medals = Object.fromEntries([
    ["__proto__", { medal: 1, secs: 60 }],
    ["constructor", { medal: 1, secs: 60 }],
    ["invalidBoss", { medal: {}, secs: [] }],
    ["emberKing", { medal: 2, secs: 51 }],
  ]);
  progress.run = { v: 1, seed: 2, weapon: ["lanternGun"], wave: 5, hp: 100 };
  const text = JSON.stringify(progress);
  reset(text);
  const store = new SaveStore();
  const imported = store.parse(text);
  assert.equal(imported.ok, true);
  for (const data of [store.data, imported.data]) {
    assert.equal(data.shards, 42);
    assert.equal(Object.getPrototypeOf(data.stats.medals), Object.prototype);
    assert.deepEqual(data.stats.medals, { emberKing: { medal: 2, secs: 51, damage: 0 } });
    assert.equal(data.run, null);
  }
  assert.deepEqual(store.parse(text.padEnd(SAVE_TEXT_LIMIT + 1)), { ok: false });
  assert.equal(entries.get(SAVE_KEY), text);
});

test("corrupt saves are backed up, or held untouched when storage is full", () => {
  const broken = '{"v":1,"game":"riftline","shards":';
  reset(broken);
  const recovered = new SaveStore();
  recovered.save("test");
  assert.ok([...entries].some(([k, v]) => k.startsWith(SAVE_KEY + ".backup-") && v === broken));
  reset(broken);
  blocked = true;
  const held = new SaveStore();
  blocked = false;
  held.save("test");
  assert.equal(entries.get(SAVE_KEY), broken);
  assert.equal(held.storageOk, false);
});

test("a failed corrupt-save backup preserves the existing recovery copies", () => {
  const broken = '{"v":1,';
  reset(broken);
  for (let i = 1; i <= 3; i++) entries.set(`${SAVE_KEY}.backup-${i}`, `backup ${i}`);
  const previous = [...entries];
  blocked = true;
  try {
    const held = new SaveStore();
    assert.equal(held.held, true);
    assert.deepEqual([...entries], previous);
  } finally {
    blocked = false;
  }
});

test("confirmed import and reset recover held saves; failed replacements preserve progress", () => {
  const broken = '{"v":1,"game":"riftline","shards":';
  for (const reason of ["import", "reset"]) {
    reset(broken);
    blocked = true;
    const store = new SaveStore();
    const previous = store.data;
    const imported = store.parse(JSON.stringify({ ...newSave(), shards: 77 }));
    const replace = () => (reason === "reset" ? store.reset() : store.restore(imported));
    assert.equal(replace(), false);
    assert.equal(store.data, previous);
    assert.equal(entries.get(SAVE_KEY), broken);
    blocked = false;
    assert.equal(replace(), true);
    assert.equal(store.storageOk, true);
    assert.equal(new SaveStore().data.shards, reason === "reset" ? 0 : 77);
    store.data.shards++;
    store.save("test");
    assert.equal(new SaveStore().data.shards, reason === "reset" ? 1 : 78);
  }
});

test("shared progress is refreshed before a local purchase even before the storage event arrives", () => {
  reset(JSON.stringify({ ...newSave(), shards: 80 }));
  const shop = new SaveStore();
  const run = new SaveStore();
  run.data.shards = 121;
  run.save("run-end");
  assert.equal(shop.syncForeign(), true);
  shop.data.shards -= 21;
  shop.data.workshop.healthCoat = 1;
  shop.save("workshop");
  const settled = new SaveStore().data;
  assert.equal(settled.shards, 100);
  assert.equal(settled.workshop.healthCoat, 1);
});

test("a stale pagehide preserves shared progress and a cleared checkpoint", () => {
  const initial = newSave();
  initial.shards = 30;
  initial.run = { v: 1, seed: 731, weapon: "lanternGun", wave: 2, hp: 100 };
  initial.seen.tutorial = true;
  reset(JSON.stringify(initial));
  const finishingTab = new SaveStore();
  const staleTab = new SaveStore();
  finishingTab.data.shards = 120;
  finishingTab.data.stats.kills = 25;
  finishingTab.data.run = null;
  finishingTab.data.settings.music = 0.3;
  finishingTab.data.seen.tutorial = false;
  finishingTab.save("run-end");

  staleTab.data.settings.sfx = 0.5;
  staleTab.save("pagehide");
  const saved = new SaveStore().data;
  assert.equal(saved.shards, 120);
  assert.equal(saved.stats.kills, 25);
  assert.equal(saved.run, null);
  assert.equal(saved.settings.music, 0.3);
  assert.equal(saved.settings.sfx, 0.5);
  assert.equal(saved.seen.tutorial, undefined);
});

test("a new checkpoint survives synchronization with a different tab's purchase", () => {
  const initial = newSave();
  initial.shards = 90;
  reset(JSON.stringify(initial));
  const shop = new SaveStore();
  const run = new SaveStore();
  shop.data.shards = 30;
  shop.data.workshop.healthCoat = 1;
  shop.save("workshop");

  run.data.run = { v: 1, seed: 731, weapon: "lanternGun", wave: 3, hp: 100 };
  run.data.seen.tip_enemy_hedgehog = true;
  run.save("wave");
  const saved = new SaveStore().data;
  assert.equal(saved.shards, 30);
  assert.equal(saved.workshop.healthCoat, 1);
  assert.equal(saved.run.wave, 3);
  assert.equal(saved.seen.tip_enemy_hedgehog, true);
});

test("unusable save identities are backed up before autosave replaces them", () => {
  for (const data of [[], {}, { ...newSave(), game: "other" }, { ...newSave(), v: 2 }]) {
    const raw = JSON.stringify(data);
    reset(raw);
    const store = new SaveStore();
    store.save("test");
    assert.ok([...entries].some(([k, v]) => k.startsWith(SAVE_KEY + ".backup-") && v === raw));
  }
});

test("corrupt-save backups remain readable after reload and oversized stat maps are bounded", () => {
  reset("{not valid json");
  const first = new SaveStore();
  assert.ok(first.corruptBackupKey);
  first.save("fresh");
  // Simulate a subsequent page load where in-memory corruptBackupRaw is null and only storage backups exist.
  const reloaded = new SaveStore();
  assert.equal(reloaded.corruptBackupRaw, null);
  const backups = reloaded.listBackups();
  assert.ok(backups.length >= 1);
  assert.equal(typeof backups[0].key, "string");
  assert.equal(reloaded.getBackup(backups[0].key), "{not valid json");

  const huge = newSave();
  huge.run = { v: 1, seed: 1, weapon: "lanternGun", wave: 5, hp: 50, dmgSrc: {}, takenBy: {}, bossKills: [] };
  for (let i = 0; i < 120; i++) {
    huge.stats.bosses[`fake_${i}`] = i;
    huge.run.dmgSrc[`src_${i}`] = i;
    huge.run.takenBy[`hit_${i}`] = i;
  }
  for (let i = 0; i < 400; i++) huge.run.bossKills.push("blossomStag");
  const parsed = reloaded.parse(JSON.stringify(huge));
  assert.equal(parsed.ok, true);
  assert.ok(Object.keys(parsed.data.stats.bosses).length <= 64);
  assert.ok(Object.keys(parsed.data.run.dmgSrc).length <= 64);
  assert.ok(Object.keys(parsed.data.run.takenBy).length <= 64);
  assert.ok(parsed.data.run.bossKills.length <= 256);
});

test("save parser strips reserved prototype keys and bounds seen and future-version kept maps", () => {
  const store = new SaveStore();
  const future = newSave();
  future.ver = "9.0.0";
  future.seen = {};
  for (let i = 0; i < 180; i++) future.seen[`tip_custom_${i}`] = true;
  future.weapons = { lanternGun: true };
  for (let i = 0; i < 90; i++) future.weapons[`futureWeapon_${i}`] = true;
  future.run = ["not-an-object"];

  // Inject reserved keys directly into raw JSON text so JSON.parse encounters them verbatim.
  const raw = JSON.stringify(future).replace(
    '"weapons":{',
    '"weapons":{"__proto__":{"polluted":true},"constructor":"bad","prototype":"bad",',
  );
  const parsed = store.parse(raw);
  assert.equal(parsed.ok, true);
  assert.equal({}.polluted, undefined);
  assert.ok(Object.keys(parsed.data.seen).length <= 128);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.data.weapons, "prototype"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.data.weapons, "constructor"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.data.weapons, "__proto__"), false);
  assert.equal(parsed.kept.run, undefined);
  assert.ok(parsed.kept.weapons);
  assert.ok(Object.keys(parsed.kept.weapons).length <= 64);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.kept.weapons, "prototype"), false);
  assert.equal(Object.prototype.hasOwnProperty.call(parsed.kept.weapons, "constructor"), false);
});

test("weapon mastery: three goals per weapon, Hard clears kept per weapon and rebuilt from history", async () => {
  const { milestones } = await import("../src/data/progression.js");
  const { weaponOrder } = await import("../src/data/weapons.js");
  const mastery = milestones.filter((m) => m.mastery);
  assert.equal(mastery.length, weaponOrder.length * 3);
  assert.equal(new Set(milestones.map((m) => m.id)).size, milestones.length, "milestone ids are unique");
  const raw = newSave();
  raw.stats.bestBy = { sparkWand: 16 };
  raw.stats.clearsBy = { sparkWand: 1 };
  raw.milestones = { mastery_sparkWand_1: true };
  raw.history = [
    {
      t: 1,
      weapon: "sparkWand",
      threat: 2,
      wave: 42,
      outcome: "win",
      endless: false,
      time: 3000,
      kills: 900,
      shards: 500,
      killer: "",
      build: [],
    },
  ];
  reset(JSON.stringify(raw));
  const store = new SaveStore();
  const save = store.data;
  assert.equal(save.milestones.mastery_sparkWand_1, true, "claimed mastery goals survive a reload");
  assert.equal(save.stats.hardBy.sparkWand, 2, "a Hard 2 clear in the history counts for mastery");
  const ready = (id) => milestones.find((m) => m.id === id).test(save);
  assert.ok(ready("mastery_sparkWand_2") && ready("mastery_sparkWand_3"));
  assert.ok(!ready("mastery_lanternGun_1"));
});

test("saves from before Blossom Meadow keep their Storm Court records under the new ids", () => {
  const old = newSave();
  old.stats.bosses = { stormWarden: 3, mossQueen: 1 };
  old.stats.medals = { stormWarden: { medal: 2, secs: 40, damage: 10 } };
  old.milestones = { stormWarden: true };
  old.seen = { tip_enemy_sparkMoth: true, tip_loss_thunderMortar: true, tip_enemy_hedgehog: true };
  old.history = [];
  reset(JSON.stringify(old));
  const data = new SaveStore().data;
  assert.deepEqual(data.stats.bosses, { blossomStag: 3, mossQueen: 1 });
  assert.equal(data.stats.medals.blossomStag.medal, 2);
  assert.equal(data.milestones.blossomStag, true);
  assert.equal(data.seen.tip_enemy_bumbleBee, true);
  assert.equal(data.seen.tip_loss_acornLobber, true);
  assert.equal(data.seen.tip_enemy_hedgehog, true);
  assert.equal(JSON.stringify(data).includes("storm"), false);
});
