/** Coordinates shared by Storm Court exterior landmarks and spatial ambience. */
export function stormLandmarks(W, H) {
  return {
    lightningGantry: { x: -4.8, z: -H - 3.9 },
    chimeRack: { x: W + 3.0, z: -4.8 },
    stormDynamo: { x: -W - 3.6, z: 2.2 },
    vaneTerrace: { x: 4.8, z: H + 2.8 },
  };
}
