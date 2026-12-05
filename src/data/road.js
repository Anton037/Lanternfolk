// The Lantern Road: the branching map of every land, the stops along it, the two goal fights of each land, the
// Guardian choices (rekindle the lantern or take its flame), the rift that grows or fades with those choices, the
// three endings, and what the road remembers from one journey to the next (core/road.js runs it).

// Every land is seven steps: step 1 is the arrival fight, steps 2-6 are chosen on the map, step 7 is the Guardian.
// A step is also the run's wave number, so enemy scaling, omens, saves and the Guardian waves work as before.

// The kinds of stop on the map. `fight` kinds start a fight; the others are peaceful stops in the arena.
export const STOP_KINDS = {
  fight: { name: "Skirmish", fight: true, desc: "A fight in the land. Choose a craft after." },
  rift: {
    name: "Rift-touched fight",
    fight: true,
    desc: "Tougher enemies, more elites. Win a better craft choice (an extra card, no Commons) and extra shards.",
  },
  lamps: { name: "Lantern goal", fight: true, goal: true, desc: "" },
  hold: { name: "Holding goal", fight: true, goal: true, desc: "" },
  sprite: { name: "Lantern Sprite", desc: "Rest to heal, or take a spark for Fire Burst and a reroll. No fight." },
  tinker: { name: "Wandering Tinker", desc: "Buy a keepsake with this run's shards. No fight." },
  shrine: {
    name: "Wishing Shrine",
    desc: "A keepsake for free, but the wish has a price, and the rift grows. No fight.",
    found: "shrine",
  },
  treasure: {
    name: "Forgotten Cache",
    desc: "Pick one of four crafts, Rare or better, and gather the shards left behind. No fight.",
    found: "treasure",
  },
  mystery: { name: "Unknown path", desc: "Anything could wait down this path.", found: "mystery" },
  guardian: { name: "Guardian", fight: true, desc: "The land's Guardian waits here." },
};

// Map discoveries: new kinds of stop the road shows from the next journey on, and what reveals them
export const DISCOVERIES = [
  { id: "shrine", name: "Wishing Shrines", how: "Calm your first Guardian." },
  { id: "treasure", name: "Forgotten Caches", how: "Reach the third land of a journey." },
  { id: "mystery", name: "Unknown Paths", how: "Calm five Guardians, over any number of journeys." },
];

// Each land's two goal fights. lamps: light the lanterns by standing beside them while the land fights back;
// once all are lit the rift there closes and the enemies left fade. hold: last until the timer runs out.
export const LAND_GOALS = {
  blossomMeadow: {
    lamps: {
      name: "Wake the Hive Lanterns",
      desc: "Stand by three lanterns among the hives until they glow. Then the swarm scatters.",
      color: 0xffc86a,
    },
    hold: {
      name: "Hold the Orchard",
      desc: "Keep the orchard until the evening bells ring out. The swarm keeps coming until they do.",
      secs: 40,
    },
  },
  snowRidge: {
    lamps: {
      name: "Light the Cairn Lamps",
      desc: "Stand by three cairn lamps on the ridge until they burn. Then the frost spirits flee.",
      color: 0x9fe0ff,
    },
    hold: {
      name: "Weather the Blizzard",
      desc: "Hold your ground until the blizzard blows itself out.",
      secs: 42,
    },
  },
  mossBog: {
    lamps: {
      name: "Rekindle the Will-o'-Lamps",
      desc: "Stand by three will-o'-lamps until they glow green-gold. Then the bog goes quiet.",
      color: 0xc8f07a,
    },
    hold: {
      name: "Hold the Island",
      desc: "Stay alive on the island until the morning mist lifts.",
      secs: 44,
    },
  },
  emberHill: {
    lamps: {
      name: "Bank the Forge Braziers",
      desc: "Stand by three braziers until they burn steady. Then the forge spirits cool.",
      color: 0xff9a4a,
    },
    hold: {
      name: "Wait for the Lava to Cool",
      desc: "Hold out until the lava crusts over and the hill falls quiet.",
      secs: 44,
    },
  },
  sunDunes: {
    lamps: {
      name: "Light the Sundial Beacons",
      desc: "Stand by three glass beacons until they blaze. Then the dune raiders scatter.",
      color: 0xffe08a,
    },
    hold: {
      name: "Outlast the Sandstorm",
      desc: "Keep your footing until the sandstorm passes.",
      secs: 46,
    },
  },
  starHall: {
    lamps: {
      name: "Relight the Star Lamps",
      desc: "Stand by three fallen star lamps until they shine. Then the rift-light retreats.",
      color: 0xc9b2ff,
    },
    hold: {
      name: "Hold the Hall",
      desc: "Hold the hall until the falling stars settle.",
      secs: 46,
    },
  },
};
export const LAMP_COUNT = 3;
export const LAMP_RADIUS = 1.9;
export const LAMP_SECS = 2.6;

// The Guardian choice after each Guardian is calmed. Rekindle: a gentle boon and the rift fades.
// Take its flame: a strong boon, but the rift grows, later lands get harsher, and the land stays dim.
export const GUARDIAN_CHOICES = {
  blossomStag: {
    kindle: {
      name: "Spring's Welcome",
      desc: "+15 max HP and heal fully. Lantern Sprites appear more often.",
      apply: (s) => (s.maxHp += 15),
    },
    take: { name: "Antler Crown", desc: "+14% weapon damage.", apply: (s) => (s.dmgMul *= 1.14) },
  },
  iceCrystal: {
    kindle: {
      name: "Frost Friend",
      desc: "Dash comes back 12% sooner.",
      apply: (s) => (s.dashCd = Math.max(0.8, s.dashCd * 0.88)),
    },
    take: {
      name: "Crystal Heart",
      desc: "+12% critical hit chance.",
      apply: (s) => (s.crit = Math.min(0.95, s.crit + 0.12)),
    },
  },
  mossQueen: {
    kindle: { name: "Queen's Blessing", desc: "Heal 0.8 HP every second.", apply: (s) => (s.regen += 0.8) },
    take: { name: "Spore Crown", desc: "+14% fire rate.", apply: (s) => (s.rateMul *= 1.14) },
  },
  emberKing: {
    kindle: {
      name: "Hearth Warmth",
      desc: "Take 8% less damage.",
      apply: (s) => (s.armor = Math.min(0.6, (s.armor || 0) + 0.08)),
    },
    take: { name: "Forge Fire", desc: "+16% weapon damage.", apply: (s) => (s.dmgMul *= 1.16) },
  },
  sandDragon: {
    kindle: {
      name: "Dragon's Dream",
      desc: "+10% move speed and shards come from farther away.",
      apply: (s) => {
        s.speed *= 1.1;
        s.magnet *= 1.3;
      },
    },
    take: {
      name: "Sunfire Scale",
      desc: "+25% critical damage and +8% fire rate.",
      apply: (s) => {
        s.critMul += 0.5;
        s.rateMul *= 1.08;
      },
    },
  },
  starHeart: {
    kindle: { name: "Close the Sky", desc: "Give the last flame back to the sky.", apply: () => {} },
    take: { name: "Keep the Star", desc: "Keep the Star Heart's light for yourself.", apply: () => {} },
  },
};

// Applies a journey's Guardian boons ("blossomStag:kindle", ...) to the computed stats (World.recomputeStats)
export function applyBoons(stats, boons) {
  if (!boons || !boons.length) return stats;
  for (const key of boons) {
    const [guardian, way] = key.split(":");
    GUARDIAN_CHOICES[guardian]?.[way]?.apply(stats);
  }
  stats.maxHp = Math.round(stats.maxHp);
  return stats;
}

// The rift: 0 is calm, 6 is torn wide. It starts at 1 and grows with every flame taken and every shrine wish, and
// fades with every lantern rekindled. Each level above the start makes enemies 6% tougher (and a calm rift 6% softer) and fills later maps with rift-touched
// fights instead of quiet stops.
export const RIFT_START = 1;
export const RIFT_MAX = 6;
export const RIFT_HP = 0.06;
export const riftHpMul = (level) => 1 + RIFT_HP * Math.max(-RIFT_START, level);
export const RIFT_WORDS = ["Calm", "Quiet", "Restless", "Torn", "Raging", "Wild", "Wide open"];

// The three endings, chosen by how many of the five land Guardians were rekindled and what the Keeper does with
// the Star Heart. Each one is its own short tale; the Journal counts the endings found.
export const ENDINGS = {
  dawn: {
    name: "The Long Dawn",
    pages: [
      {
        id: "ending_dawn_1",
        art: "close",
        text: "You lift the last flame and give it back to the sky. One by one, every Guardian you spared sends its light along the tear to meet it.",
      },
      {
        id: "ending_dawn_2",
        art: "riftline",
        text: "The tear closes into a line of lanterns from one land to the next, and the Guardians keep them lit together: the Riftline.",
      },
      {
        id: "ending_dawn_3",
        art: "camp",
        text: "At the camp at the edge of the world, the Stag, the Queen and the Dragon come to sit by your fire. Nobody has to keep watch alone again.",
      },
    ],
  },
  lantern: {
    name: "The Line of Lanterns",
    pages: [
      {
        id: "ending_1",
        art: "close",
        text: "Lantern by lantern the tear knits shut, until all that is left of it is a line of little lights across the sky.",
      },
      {
        id: "ending_2",
        art: "riftline",
        text: "The six lands can see each other's lanterns now. People begin to call that line of light the Riftline.",
      },
      {
        id: "ending_3",
        art: "camp",
        text: "And the Keeper walks home to the camp at the edge of the world, where a warm fire has been waiting all along.",
      },
    ],
  },
  ember: {
    name: "The Ember Crown",
    pages: [
      {
        id: "ending_ember_1",
        art: "fall",
        text: "You close your hand around the Star Heart, and every flame you took burns together in your lantern, bright as a new sun.",
      },
      {
        id: "ending_ember_2",
        art: "keeper",
        text: "The tear seals behind you, but the lands stay dim and far apart. Their lanterns answer to only one Keeper now.",
      },
      {
        id: "ending_ember_3",
        art: "lands",
        text: "Somewhere, a Guardian without its flame watches the sky and waits for a Keeper who might bring it back.",
      },
    ],
  },
};

// Which ending: Close the Sky with every land Guardian rekindled is the Long Dawn; keeping the star after taking
// most flames is the Ember Crown; everything else is the Line of Lanterns.
export function endingFor(boons) {
  const ways = Object.fromEntries((boons || []).map((key) => key.split(":")));
  const land = Object.keys(ways).filter((g) => g !== "starHeart");
  const kindled = land.filter((g) => ways[g] === "kindle").length;
  const taken = land.filter((g) => ways[g] === "take").length;
  if (ways.starHeart === "kindle" && kindled >= 5) return "dawn";
  if (ways.starHeart === "take" && taken >= 3) return "ember";
  return "lantern";
}

// What a land's Guardian says when the Keeper meets it again on a later journey, after rekindling (or taking)
// its flame the last time. A Guardian whose flame was taken comes back 15% tougher; one that was rekindled lends
// the Keeper a full Fire Burst before the fight.
export const GUARDIAN_MEMORY = {
  blossomStag: {
    kindle:
      "The Blossom Stag lowers its crown in greeting. It remembers your kindness, and petals swirl into your lantern.",
    take: "The Blossom Stag's eyes burn with a grudge. It remembers the Keeper who took its flame.",
  },
  iceCrystal: {
    kindle: "The Ice Crystal chimes softly as you come near. It remembers you, and the cold feels gentler.",
    take: "The Ice Crystal splits the air with a shriek of frost. It remembers its stolen light.",
  },
  mossQueen: {
    kindle: "The Moss Queen hums an old lullaby. She remembers the Keeper who gave her lantern back.",
    take: "The Moss Queen's grove bristles with thorns. She has not forgotten what you took.",
  },
  emberKing: {
    kindle: "The Ember King raises his hammer in salute. Old friends meet again at the forge.",
    take: "The Ember King's forge roars white-hot. He remembers the flame you carried off.",
  },
  sandDragon: {
    kindle: "The Sand Dragon stirs and smiles in its sleep. It dreamed you would come back.",
    take: "The Sand Dragon wakes with a furious roar. It remembers the thief of its sunfire.",
  },
  starHeart: {
    kindle: "The Star Heart pulses warmly, as if it recognised the hand that gave it back to the sky.",
    take: "The Star Heart flares in alarm. It remembers being held too tightly.",
  },
};
export const GRUDGE_HP = 1.15;

// The Guardian page after the choice. Rekindled pages are data/story.js GUARDIAN_FALLEN; these are the taken ones.
export const GUARDIAN_TAKEN = {
  blossomStag:
    "You take the Stag's flame into your own lantern. The blossoms close, the windmill stops, and the meadow stays in shadow behind you.",
  iceCrystal:
    "You take the Crystal's cold fire for yourself. The ridge goes dark and silent, and the snow keeps falling.",
  mossQueen:
    "You take the Queen's green light. The fireflies scatter into the dark, and the bog sighs and sinks a little deeper.",
  emberKing:
    "You take the Ember King's fire. The forge goes cold, the hammers fall still, and your lantern burns fierce and hot.",
  sandDragon:
    "You take the Dragon's sunfire. The glass lantern on the dune stays dark, and the dunes drift on in the dusk.",
  starHeart: "You close your hand around the Star Heart.",
};

// A line on the map when the rift has grown, so the change shows where the Keeper is going
export const RIFT_ARRIVAL = [
  "",
  "",
  "",
  "Rift-light hangs thick over this land. Word of a Keeper who takes flames has run ahead of you.",
  "The rift tears wide over this land. Its creatures are restless, and fewer friends wait by the road.",
  "The sky here is torn almost open. Every path seems to lead through rift-light.",
  "The sky here is torn almost open. Every path seems to lead through rift-light.",
];
