// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.4.6",
    title: "Clearer combat and livelier biomes",
    items: [
      "Patterned windups, solid danger edges, and outlined hostile shots make busy fights easier to read.",
      "Auto-fire keeps the camera steady, and aim assist favors the enemy closest to your crosshair.",
      "The opening fight starts sooner, with a safe dash exercise and prompts that match your controls.",
      "Biome openings show local enemies sooner, Festival lamps glow on the clear, and Hot Wind breathes with Fire Burst charge.",
      "The Lantern Gun accents every fourth shot, and hits, blocks, and heavy impacts have distinct sounds.",
      "Locked weapons stay browseable, craft effects fit on short screens, and some defeats show an enemy counter.",
      "Reduced Motion steadies the camera, and the Journal and save import are easier to use with a keyboard.",
    ],
  },
  {
    version: "5.4.5",
    title: "Cleaner arenas and more reliable controls",
    items: [
      "Arena traps and timed floor vents are gone, and enemy bombs can still be shot to detonate them.",
      "Older saves receive a one-time refund for Trap Power purchases.",
      "Fixed shielded boss hits, Sand Dragon warnings, and burn damage getting weaker after a Wisp hit.",
      "Reward screens resume more reliably, and Emergency Shield keeps its remaining time while paused.",
      "Tablets support hardware keyboards, and touch layouts are edited in landscape.",
      "Music transitions are smoother, and important attack warnings are easier to hear in busy fights.",
    ],
  },
  {
    version: "5.4.4",
    title: "Smoother waves and a lighter load",
    items: [
      "The next arena gets ready while you browse crafts or shop at the Roadside Forge.",
      "The game loop rests on paused and settled reward screens.",
      "A smaller texture download keeps the painted surfaces and soft lighting.",
      "Auto-aim favors enemies you can damage during a Guardian's shield phase.",
      "Lantern Yard's ambience is a little easier to hear under its music.",
    ],
  },
  {
    version: "5.4.3",
    title: "Safer saves and lighter arena rendering",
    items: [
      "An older tab closing or going into the background no longer restores stale progress.",
      "Arenas reuse static scenery transforms and combine the meshes of moving props.",
    ],
  },
  {
    version: "5.4.2",
    title: "Clearer fights and smoother controls",
    items: [
      "Boss and trap warnings are easier to see against ice, sand, and marsh terrain.",
      "Fixed Fire Well and Ring Blade weapon interactions, Echo Shot cadence, and several boss relic rewards.",
      "Busy fights render more efficiently, and frame pacing adapts better to high-refresh displays.",
      "The HUD editor and Game Over controls work in portrait, with more reliable mouse, touch, and stylus input.",
      "Fight and boss music play at closer levels, with smoother transitions when pausing and resuming.",
      "Workshop purchases check for newer progress from other tabs, and imported saves show refund notices.",
      "Active runs stay open when another tab applies a game update.",
    ],
  },
];
