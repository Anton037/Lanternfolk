// Combat limits and tuning shared by the World systems.
export function rlCacheShards(world, value) {
  return Math.round(value * Math.max(1, world.stats.cacheValue || 1));
}

export const MAX_PLAYER_BULLETS = 420;
