// Record every significant player-facing change in the release's "What's New" entry.
// Keep each item to one short sentence. The newest entry must match the game version,
// and tests/core.test.mjs checks that the list stays at NEWS_KEEP entries.
export const NEWS_KEEP = 5;
export const WHATS_NEW = [
  {
    version: "5.5.0",
    title: "Six-biome runs and distinct biome rosters",
    items: [
      "Normal runs now span all six areas across 42 waves: Lantern Yard first, the four wild regions in random order, and Star Hall as the finale before Endless.",
      "Every biome lasts 7 waves (with its Guardian on wave 7) and has its own 5 exclusive enemy types with zero overlap between biomes.",
      "Added six new area-native enemies: Lantern Moth, Frost Skater, Cinder Slinger, Sand Scarab, Sun Lancer, and Astral Orb.",
      "Removed wave events so every fight stays focused on each biome's own terrain, hazards, and foes.",
      "Biome hazards stay strictly in their home region, and the Endless Sand Winds mutator is now Swift Volleys.",
    ],
  },
  {
    version: "5.4.9",
    title: "Portal and combat fixes",
    items: [
      "Portals now boost the Ember Launcher's explosion as well as the shell impact.",
      "When a portal turns a Ring Blade, the return can hit enemies the blade already struck on its way out.",
      "Crowded shard drops combine at full value and leave room for spawn warnings.",
      "Damage and Guardian defeats stop when the Keeper's hull fails.",
    ],
  },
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
];
