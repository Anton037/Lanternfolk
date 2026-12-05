import test from "node:test";
import assert from "node:assert/strict";
import { devPanelWanted } from "../src/ui/dev-flag.js";

test("the developer panel opens only with ?dev or #dev", () => {
  assert.equal(devPanelWanted("", ""), false);
  assert.equal(devPanelWanted("?developer", ""), false);
  assert.equal(devPanelWanted("?dev", ""), true);
  assert.equal(devPanelWanted("?x=1&dev", ""), true);
  assert.equal(devPanelWanted("?dev=1", ""), true);
  assert.equal(devPanelWanted("", "#dev"), true);
});
