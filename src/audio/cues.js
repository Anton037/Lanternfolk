/* A tiny mailbox from the cosmetic render code (boss weather, fleeing critters, water) to the soundscape.
   The renderer drops a cue where something visible happens; audio/place.js picks them up on its next tick and
   plays a matching sound there. Nothing here touches the simulation, so it never changes a run. */
const queue = [];
const MAX = 12;
const now = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

export function soundCue(id, x = 0, z = 0, g = 1) {
  if (queue.length < MAX) queue.push({ id, x, z, g, t: now() });
}

/* the cues of the last second (older ones were dropped while the sound was paused or muted) */
export function takeSoundCues() {
  if (!queue.length) return queue;
  const fresh = now() - 1000;
  return queue.splice(0, queue.length).filter((c) => c.t >= fresh);
}

/* Slow visual levels the soundscape follows (Blossom Meadow's breeze, 0..1); 0 when the renderer switched it off. */
const levels = Object.create(null);
export function setSoundLevel(id, value) {
  levels[id] = value;
}
export function soundLevel(id) {
  return levels[id] || 0;
}
