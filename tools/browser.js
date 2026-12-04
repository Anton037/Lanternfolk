// Shared Chromium backend selection for browser checks and optional analysis tools.
export function launchArgs() {
  const mode = process.env.RIFT_RENDERER || "auto";
  if (mode === "swiftshader")
    return ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"];
  if (mode === "gpu") return ["--ignore-gpu-blocklist", "--enable-gpu"];
  if (mode !== "auto") throw new Error(`Unknown RIFT_RENDERER: ${mode}`);
  return ["--ignore-gpu-blocklist", "--enable-gpu", "--enable-unsafe-swiftshader"];
}
export function launchOptions(extraArgs = []) {
  const opts = { args: [...launchArgs(), ...extraArgs] };
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    opts.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
  }
  return opts;
}
// A clear message when Playwright's Chromium is missing, instead of every browser test failing on its own.
// It tries one real launch, so a headless-shell-only install (CI) counts as present.
export async function missingChromiumHint() {
  const { chromium } = await import("playwright");
  try {
    await (await chromium.launch(launchOptions())).close();
    return null;
  } catch (err) {
    const message = String(err?.message || err);
    if (!/Executable doesn't exist|ENOENT|Failed to launch/i.test(message)) return null;
    return (
      `${message.split("\n")[0]}\n` +
      "Run `npx playwright install chromium`, or set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to an existing Chromium."
    );
  }
}
