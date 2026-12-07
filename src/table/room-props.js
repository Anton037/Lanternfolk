// The carved wooden pieces of the room around the table, painted like the folk (src/art/toy-kit.js): the table's
// turned legs and the frame and chain of the Keeper's hanging lantern. They are static and carved into one toy
// per room, so a phone draws them in a handful of meshes.
import { torus } from "../engine/geometry.js";
import { turned, smoothProfile, place, TAU } from "../art/toy-kit.js";

/** The table's four turned legs. */
export function carveTableLegs(toy) {
  for (const [x, z] of [
    [-7.6, -5.8],
    [7.6, -5.8],
    [-7.6, 5.4],
    [7.6, 5.4],
  ]) {
    const leg = turned(
      smoothProfile(
        [
          [0.42, 0],
          [0.38, 0.3],
          [0.3, 0.8],
          [0.48, 1.4],
          [0.32, 2.0],
          [0.36, 3.2],
          [0.5, 3.5],
          [0.5, 3.9],
        ],
        3,
      ),
      14,
    );
    toy.add("bare", place(leg, { x, y: -4.4, z }), 0x5e3a22);
  }
}

/** The hanging lantern: a long chain up into the dark, a ring, a roofed cap, a base ring and six bars. */
export function carveLantern(toy) {
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.06, 0],
          [0.06, 20],
        ],
        8,
      ),
      { y: 10.5, z: -1.4 },
    ),
    0x3a3036,
  );
  toy.add("brass", place(torus(0.5, 0.18, 8, 16), { y: 11.7, z: -1.4, s: 0.5 }), 0x3a3036);
  toy.add(
    "brass",
    place(
      turned(
        [
          [0.75, -0.08],
          [1.05, -0.12],
          [1.2, 0.0],
          [0.6, 0.45],
          [0.001, 0.75],
        ],
        20,
      ),
      { y: 10.9, z: -1.4 },
    ),
    0x5a4a3a,
  );
  toy.add(
    "brass",
    place(
      turned(
        smoothProfile(
          [
            [0.95, 0],
            [1.0, 0.1],
            [0.9, 0.22],
          ],
          2,
        ),
        20,
      ),
      { y: 8.2, z: -1.4 },
    ),
    0x5a4a3a,
  );
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    toy.add(
      "brass",
      place(
        turned(
          [
            [0.05, 0],
            [0.05, 2.7],
          ],
          6,
        ),
        { x: Math.cos(a) * 0.82, y: 8.3, z: -1.4 + Math.sin(a) * 0.82 },
      ),
      0x5a4a3a,
    );
  }
}
