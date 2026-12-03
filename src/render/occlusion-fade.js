// Picks who tall cover should never hide: the player plus the nearest few enemies (or the boss) around them.
// The stylized shader dithers flagged cover between the camera and each target (see uFadeTargets).

const NEAR_ENEMY = 9;
const PLAYER_R = 1.15;

export function updateOcclusionTargets(renderer, world) {
  const out = renderer.scene.fadeTargets;
  if (!out) return;
  out.fill(0);
  const player = world?.player;
  if (!player || !player.alive) return;
  out[0] = player.x;
  out[1] = 0.75;
  out[2] = player.y;
  out[3] = PLAYER_R;
  let n = 1;
  const boss = world.boss;
  if (boss && !boss.dead && Math.hypot(boss.x - player.x, boss.y - player.y) < NEAR_ENEMY + 4) {
    out[4] = boss.x;
    out[5] = 1.4;
    out[6] = boss.y;
    out[7] = Math.max(1.6, (boss.r || 1) * 1.6);
    n = 2;
  }
  // Insertion-pick the closest remaining enemies without allocating.
  const best = renderer._fadePick || (renderer._fadePick = [null, null, null]);
  const bestD = renderer._fadePickD || (renderer._fadePickD = [0, 0, 0]);
  const slots = 4 - n;
  for (let i = 0; i < slots; i++) {
    best[i] = null;
    bestD[i] = NEAR_ENEMY * NEAR_ENEMY;
  }
  for (const e of world.enemies || []) {
    if (e.dead || e === boss) continue;
    const dx = e.x - player.x,
      dz = e.y - player.y,
      d = dx * dx + dz * dz;
    if (d >= bestD[slots - 1]) continue;
    let k = slots - 1;
    while (k > 0 && bestD[k - 1] > d) {
      best[k] = best[k - 1];
      bestD[k] = bestD[k - 1];
      k--;
    }
    best[k] = e;
    bestD[k] = d;
  }
  for (let i = 0; i < slots; i++) {
    const e = best[i];
    if (!e) break;
    const o = n * 4;
    out[o] = e.x;
    out[o + 1] = 0.6;
    out[o + 2] = e.y;
    out[o + 3] = Math.max(0.8, (e.r || 0.5) * 1.8);
    n++;
  }
}
