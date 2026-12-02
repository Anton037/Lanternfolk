/** Coordinates shared by the exterior models and the spatial ambience. */
export function yardLandmarks(W, H) {
  return {
    castingGantries: { x: -5.8, z: -H - 3.8 },
    tuningRack: { x: W + 2.8, z: -5.2 },
    kiln: { x: -W - 3.65, z: 2.4 },
    moldBench: { x: 5.2, z: H + 2.45 },
  };
}
