const MEDAL_NAMES = ["", "Bronze", "Silver", "Gold"],
  // Ember King runs a tight crater arena (par 65 s)
  // Sand Dragon hunts alone (no escorts), putting its par just under Ice Crystal's 70 s.
  // Explicit par keeps medal timings clear across all six guardians.
  // silver and gold thresholds were never actually chosen.
  PAR = { stormWarden: 60, iceCrystal: 70, mossQueen: 75, starHeart: 85, emberKing: 65, sandDragon: 68 };

/* 3.39.0: the par time of a boss at the current threat (the end screen shows it with the medal) */
function bossPar(id, hpMul = 1) {
  return (PAR[id] || 70) * Math.max(0.5, hpMul || 1);
}

/* 0 for no medal (an unknown time), else 1 to 3. `damage` is what the drone lost in the fight, `maxHp` its hull, `hpMul` the
   hull factor of the threat level (1 at Standard) */
function bossMedal(id, secs, damage, maxHp = 100, hpMul = 1) {
  if (secs == null || !Number.isFinite(secs) || secs < 0) return 0;
  const par = bossPar(id, hpMul),
    hits = Math.max(0, damage || 0);
  if (hits <= 0 && secs <= par) return 3;
  if (hits <= 0 || (secs <= par * 1.5 && hits <= 0.25 * maxHp)) return 2;
  return 1;
}

export { bossMedal, bossPar, MEDAL_NAMES };
