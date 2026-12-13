// Chapter two: Snow Ridge. Gusting snowfields the Hare digs into, cracked paper to stomp through, icicle caves
// and steam vents, ending on the Frost Owl's summit.
import { page } from "./build.js";

/**
 * Gusts sweep down the ridge (toward the left) in a steady rhythm: calm, a short warning breath, then the gust.
 * zones: [[x0, x1, phase]] where the wind blows.
 */
function gusts(zones, { period = 3.6, warn = 0.7, len = 1.3, power = 30 } = {}) {
  return (t, x) => {
    for (const [x0, x1, ph] of zones) {
      if (x < x0 || x > x1) continue;
      const c = (t + ph) % period;
      if (c < 0.7) return 0;
      if (c < 0.7 + warn) return -4;
      if (c < 0.7 + warn + len) return -power;
      return 0;
    }
    return 0;
  };
}

function windySteps() {
  const p = page(222, 22);
  p.ground(0, 22, 3).at(3, 3, "P").at(8, 3, "1").arc(12, 5, 18, 5, 3, 1);
  // the first wall only the Hare's charged leap clears
  p.ground(22, 58, 8).at(24, 8, "2").arc(22, 10, 26, 13, 3, 1.5);
  p.at(33, 8, "f");
  // a crack over a hidden pocket: stomp through for the lost page
  p.clear(44, 3, 52, 8).block(44, 6, 52, 8, "C").ground(44, 52, 3);
  p.at(48, 3, "L").arc(45, 4, 50, 4, 3, 0.5);
  p.at(54, 8, "K");
  // the first gusting snowfield
  p.ground(58, 64, 8).at(59, 8, "3");
  p.ink(64, 68).ground(68, 76, 8).at(72, 8, "f").arc(64, 11, 67, 11, 2, 1);
  p.ink(76, 80).ground(80, 92, 8).arc(76, 11, 79, 11, 2, 1).at(86, 11, "g");
  p.ink(92, 96).ground(96, 104, 8).arc(92, 11, 95, 11, 2, 1);
  // down into the icicle cave
  p.ground(104, 108, 6).ground(108, 136, 4).row(108, 136, 3, "I");
  p.block(110, 10, 134, 22, "R").at(112, 9, "i").at(118, 9, "i").at(124, 9, "i").at(130, 9, "i");
  p.at(106, 6, "K").at(109, 4, "4").at(121, 4, "f").arc(113, 5, 131, 5, 6, 0.5);
  // snow puffs roll snowballs along the flat
  p.ground(136, 150, 4).at(147, 4, "n").at(140, 7, "g");
  // the second snowfield, gusting harder
  p.ground(150, 156, 4).at(152, 4, "K");
  p.ink(156, 160)
    .ground(160, 168, 4)
    .at(164, 4, "f")
    .ink(168, 172)
    .ground(172, 182, 4)
    .at(178, 4, "n")
    .arc(156, 7, 171, 7, 5, 1.5);
  // the last climb: a crack floor and a high cliff
  p.ground(182, 222, 4).ground(190, 222, 11).at(186, 4, "5").arc(184, 7, 188, 9, 3, 1);
  p.at(198, 11, "f").at(205, 15, "g").at(216, 11, "F");
  return {
    id: "2-1",
    chapter: 2,
    name: "Windy Steps",
    forms: ["fox", "crane", "hare"],
    theme: "snow",
    map: p.rows(),
    wind: gusts([
      [58, 104, 0],
      [150, 182, 1.6],
    ]),
    signs: {
      1: {
        text: ["Hare: 3 (or Q / E).", "Hold Down, then Jump: a big leap."],
        touch: ["Tap Hare to refold.", "Hold Down, then Jump: a big leap."],
      },
      2: { text: ["Hare: Act in the air to stomp.", "Cracked paper gives way."] },
      3: { text: ["Gusts! Crouch as the Hare to dig in.", "The Crane is light: it gets blown back."] },
      4: { text: ["Icicles fall when you pass under.", "Don't stop beneath them."] },
      5: { text: ["A cliff for the Hare's big leap."] },
    },
  };
}

function icicleCliffs() {
  const p = page(206, 30);
  // a high start: the crane glides down the long drops
  p.ground(0, 16, 20).at(3, 20, "P").at(8, 20, "1").at(13, 20, "f");
  p.ground(16, 26, 12).ink(26, 30).ground(30, 40, 12).arc(16, 18, 26, 15, 5, 1);
  p.at(34, 12, "s").at(38, 16, "g");
  // steam vents lift the crane past a frost wall
  p.ground(40, 46, 12).ink(46, 58).draft(48, 50, 2, 28).block(54, 2, 58, 26, "R").ground(58, 74, 22);
  p.at(52, 25, "g").at(60, 22, "K").at(63, 22, "2").at(70, 22, "v");
  // the drop through cracked shelves: stomp, stomp, down to the lost page
  p.clear(74, 3, 90, 22).ground(74, 90, 3).block(74, 16, 90, 18, "C").block(74, 8, 90, 10, "C");
  p.at(77, 18, "g").at(85, 18, "g").at(79, 10, "f").at(82, 3, "L").arc(76, 4, 80, 4, 3, 0.5);
  // a wall on the far side: the only way down is through the shelves
  p.block(90, 8, 92, 30, "R");
  p.ground(90, 104, 3).at(92, 3, "K").at(96, 3, "3").at(101, 3, "n");
  // the icicle gallery on ice
  p.ground(104, 140, 4).row(104, 140, 3, "I").block(106, 9, 138, 30, "R");
  for (let x = 108; x < 138; x += 4) p.at(x, 8, "i");
  p.at(115, 4, "f").at(130, 4, "f").arc(108, 5, 136, 5, 8, 0.3);
  // crows over the ink, and a climb of ledges to the summit path
  p.ink(140, 160).at(143, 2, "o").at(148, 2, "o").at(153, 2, "o").at(150, 9, "r").arc(141, 6, 158, 6, 5, 1.5);
  p.ground(160, 172, 4).at(162, 4, "K").ledge(164, 170, 7).ledge(160, 166, 10).ledge(166, 172, 13).at(169, 14, "g");
  p.ground(172, 206, 16)
    .at(176, 16, "s")
    .at(184, 16, "v")
    .at(190, 20, "r")
    .at(195, 16, "f")
    .at(201, 16, "F")
    .arc(178, 19, 188, 19, 4, 1);
  return {
    id: "2-2",
    chapter: 2,
    name: "Icicle Cliffs",
    forms: ["fox", "crane", "hare"],
    theme: "snow",
    map: p.rows(),
    wind: gusts(
      [
        [90, 104, 0.4],
        [172, 206, 2],
      ],
      { power: 26 },
    ),
    signs: {
      1: { text: ["Use every fold now.", "Refold mid-jump: it catches your fall."] },
      2: { text: ["Three cracked shelves below.", "Stomp through each one."] },
      3: { text: ["A dash: in the air as the Fox, Act.", "A dash that hits can dash again."] },
    },
  };
}

function owlSummit() {
  const p = page(48, 22);
  p.ground(0, 48, 3).at(3, 3, "P").at(12, 3, "D");
  // two old pine branches the owl perches on: one-way, so any form can hop up through them from below
  p.ledge(15, 20, 8).ledge(38, 43, 8);
  return {
    id: "2-B",
    chapter: 2,
    name: "The Owl's Summit",
    forms: ["fox", "crane", "hare"],
    theme: "snow",
    boss: "owl",
    dusk: true,
    map: p.rows(),
    arena: {
      x0: 13,
      x1: 47,
      floor: 3,
      perches: [
        [17.5, 9],
        [40.5, 9],
      ],
      plats2: [
        [23, 7, 4],
        [33, 7, 4],
      ],
    },
  };
}

export const CHAPTER2 = { id: 2, name: "Snow Ridge", levels: [windySteps(), icicleCliffs(), owlSummit()] };
