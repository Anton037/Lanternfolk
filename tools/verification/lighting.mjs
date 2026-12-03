import assert from "node:assert/strict";
import { chromium } from "playwright";
import { launchOptions } from "../browser.js";
const url = process.argv[2];
const browser = await chromium.launch(launchOptions());
try {
  const page = await browser.newPage();
  await page.goto(url);
  await page.waitForFunction(() => window.__riftTest?.probeLightShaft);
  for (const post of [false, true]) {
    const result = await page.evaluate((post) => window.__riftTest.probeLightShaft(post), post);
    console.log(JSON.stringify({ post, ...result }));
    assert.equal(result.glError, 0);
    const range = Math.max(...result.orbit) - Math.min(...result.orbit);
    assert.ok(result.orbit[0] > 4 && range <= 3, "The beam should stay visible and symmetric for a full orbit");
    assert.ok(result.depth[0] <= 1 && result.depth[1] > 2 && result.depth[1] < result.depth[2]);
    assert.ok(Math.abs(result.depth[2] - result.orbit[0]) <= 3);
    assert.ok(result.inside > 2, "The beam should remain visible when the camera enters the volume");
  }
  const shadow = await page.evaluate(() => window.__riftTest.probeDirectionalShadows());
  console.log(JSON.stringify({ shadow }));
  assert.equal(shadow.glError, 0);
  assert.ok(shadow.bigOnly + 10 < shadow.clear, "A solid prop should cast a shadow on an off-center receiver");
  assert.ok(Math.abs(shadow.overlap - shadow.bigOnly) <= 3, "An occluded caster should not add a second shadow");
  assert.ok(shadow.smallOnly + 5 < shadow.clear, "The smaller prop should cast when exposed to the sun");
  assert.ok(Math.abs(shadow.moved - shadow.clear) <= 3, "Moving the caster should clear its former shadow");
} finally {
  await browser.close();
}
