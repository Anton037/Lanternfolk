// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.4.8",
    title: "Wave events worth chasing",
    items: [
      "Light the Lantern Festival route for shards and Fire Burst, with a hull repair for lighting every lantern.",
      "Snow Wind ice refills dashes, and Sandstorm whirlwinds can be dispersed for rewards.",
      "Firefly nectar repairs hull and boosts speed through mud. Star Paths reward warps with faster fire and stronger warped shots.",
      "Hot Wind makes Fire Burst charge faster and reach farther. Falling Stars hit wider and drop more shards.",
      "Gold Carts glide over obstacles, offer a bigger jackpot, and can leave without holding up a wave.",
      "Lethal burns end attacks on time, beams follow changing cover, and landings sound like the ground underneath them.",
      "Crystal Towers have split prism emitters. Chip damage has gentler feedback, and Second Chance has its own sound.",
    ],
  },
  {
    version: "5.4.7",
    title: "Refined Guardians and clearer encounters",
    items: [
      "Ember King is now a walking kiln, with a timed hammer strike, readable charge warning, and slag that ignites after its warning.",
      "Ice Crystal, Moss Queen, Star Heart, Sand Dragon, and several constructs have more distinct silhouettes.",
      "Snow Wind, Fireflies, and Sandstorm have their own ambience during play.",
      "Older shards collect smoothly, and attack effects clear when arena layouts change.",
      "The Journal loads the panel you open, with keyboard navigation and a complete area guide.",
      "Reduced Motion softens combat camera effects and boss defeat flashes.",
    ],
  },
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
];
