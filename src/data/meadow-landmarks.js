/** Coordinates shared by Blossom Meadow exterior landmarks and spatial ambience. */
export function meadowLandmarks(W, H) {
  return {
    windmill: { x: -4.8, z: -H - 3.9 },
    apiary: { x: W + 3.0, z: -4.8 },
    brook: { x: -W - 3.6, z: 2.2 },
    grove: { x: 4.8, z: H + 2.8 },
  };
}
