// Shared geometry for collision tests and map placement.
function circlesClear(x, y, radius, spots) {
  return spots.every((spot) => (spot.x - x) ** 2 + (spot.y - y) ** 2 >= (radius + spot.r) ** 2);
}

function featureRadius(feature) {
  return Math.max(feature.r ?? 0.8, feature.grow?.to ?? 0);
}

function segmentHitsBox(x0, y0, x1, y1, minX, minY, maxX, maxY) {
  let tMin = 0,
    tMax = 1;
  const dx = x1 - x0,
    dy = y1 - y0;
  if (dx === 0) {
    if (x0 < minX || x0 > maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (minX - x0) * inv,
      t2 = (maxX - x0) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }
  if (dy === 0) {
    if (y0 < minY || y0 > maxY) return false;
  } else {
    const inv = 1 / dy;
    let t1 = (minY - y0) * inv,
      t2 = (maxY - y0) * inv;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    if (t1 > tMin) tMin = t1;
    if (t2 < tMax) tMax = t2;
    if (tMin > tMax) return false;
  }
  return true;
}
function hitsObstacle(obs, x, y, pad) {
  for (let ob of obs)
    if (ob.t === "c") {
      if (Math.hypot(x - ob.x, y - ob.y) < ob.r + pad) return true;
    } else if (Math.abs(x - ob.x) < ob.w + pad && Math.abs(y - ob.y) < ob.h + pad) return true;
  return false;
}
// Entry distance along a unit ray; parallel slabs are handled without division by zero.
function rayBoxEntry(x, y, dx, dy, minX, minY, maxX, maxY) {
  let near = 0,
    far = Infinity;
  if (Math.abs(dx) < 1e-12) {
    if (x < minX || x > maxX) return Infinity;
  } else {
    const a = (minX - x) / dx,
      b = (maxX - x) / dx;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  if (Math.abs(dy) < 1e-12) {
    if (y < minY || y > maxY) return Infinity;
  } else {
    const a = (minY - y) / dy,
      b = (maxY - y) / dy;
    near = Math.max(near, Math.min(a, b));
    far = Math.min(far, Math.max(a, b));
  }
  return near <= far ? near : Infinity;
}

export { circlesClear, featureRadius, segmentHitsBox, hitsObstacle, rayBoxEntry };
