/* Lưới đi được (trừ tường và vật cản) + A* + kéo thẳng những đoạn không cắt vật cản. */

export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}

export function distToPoly(x, z, poly) {
  let d = 1e9;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    let t = ((x - a[0]) * dx + (z - a[1]) * dz) / l2;
    t = Math.max(0, Math.min(1, t));
    d = Math.min(d, Math.hypot(x - (a[0] + dx * t), z - (a[1] + dz * t)));
  }
  return d;
}

function toLocal(x, z, box) {
  const dx = x - box.x, dz = z - box.z, c = Math.cos(box.yaw), s = Math.sin(box.yaw);
  return [dx * c - dz * s, dx * s + dz * c];
}
export function pointInBox(x, z, box) {
  const [lx, lz] = toLocal(x, z, box);
  return Math.abs(lx) <= box.hw && Math.abs(lz) <= box.hd;
}
export function segmentHitsBox(x0, z0, x1, z1, box) {
  const [ax, ay] = toLocal(x0, z0, box), [bx, by] = toLocal(x1, z1, box);
  const dx = bx - ax, dy = by - ay;
  let t0 = 0, t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [ax + box.hw, box.hw - ax, ay + box.hd, box.hd - ay];
  for (let i = 0; i < 4; i++) {
    if (Math.abs(p[i]) < 1e-12) { if (q[i] < 0) return false; continue; }
    const t = q[i] / p[i];
    if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
  }
  return true;
}
function hitsAny(x0, z0, x1, z1, obstacles) {
  for (const box of obstacles) if (segmentHitsBox(x0, z0, x1, z1, box)) return true;
  return false;
}
function inRect(x, z, r) { return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ; }

export function buildNavmesh({rooms, corridors, bridges, obstacles, cell = 0.45, pad = 0.6}) {
  let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
  const grow = (x, z) => { minX = Math.min(minX, x); minZ = Math.min(minZ, z); maxX = Math.max(maxX, x); maxZ = Math.max(maxZ, z); };
  for (const room of rooms) for (const p of room.poly) grow(p[0], p[1]);
  for (const r of corridors) { grow(r.minX, r.minZ); grow(r.maxX, r.maxZ); }
  minX -= pad; minZ -= pad; maxX += pad; maxZ += pad;
  const w = Math.max(1, Math.ceil((maxX - minX) / cell));
  const h = Math.max(1, Math.ceil((maxZ - minZ) / cell));
  const walk = new Uint8Array(w * h);
  const at = (i, j) => [minX + (i + 0.5) * cell, minZ + (j + 0.5) * cell];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [x, z] = at(i, j);
    let ok = corridors.some((r) => inRect(x, z, r)) || bridges.some((r) => inRect(x, z, r));
    if (!ok) {
      const room = rooms.find((rm) => pointInPoly(x, z, rm.poly));
      if (room) {
        const nearWall = distToPoly(x, z, room.poly) < 0.32;
        const nearDoor = room.door && Math.hypot(x - room.door.x, z - room.door.z) < 0.95;
        ok = !nearWall || nearDoor;
      }
    }
    if (ok && obstacles.some((box) => pointInBox(x, z, box))) ok = false;
    if (ok) walk[j * w + i] = 1;
  }
  return {cell, minX, minZ, w, h, walk, obstacles};
}

function idx(nav, i, j) { return j * nav.w + i; }
export function cellAt(nav, x, z) {
  const i = Math.floor((x - nav.minX) / nav.cell), j = Math.floor((z - nav.minZ) / nav.cell);
  if (i < 0 || j < 0 || i >= nav.w || j >= nav.h) return null;
  return [i, j];
}
export function walkableAt(nav, x, z) {
  const c = cellAt(nav, x, z);
  return !!c && nav.walk[idx(nav, c[0], c[1])] === 1 && !hitsAny(x, z, x, z, nav.obstacles);
}
function center(nav, i, j) { return {x: nav.minX + (i + 0.5) * nav.cell, z: nav.minZ + (j + 0.5) * nav.cell}; }

export function nearestWalk(nav, x, z, maxR = 6) {
  const c = cellAt(nav, x, z);
  if (!c) return null;
  if (nav.walk[idx(nav, c[0], c[1])]) return center(nav, c[0], c[1]);
  const lim = Math.ceil(maxR / nav.cell);
  let best = null, bd = 1e9;
  for (let dj = -lim; dj <= lim; dj++) for (let di = -lim; di <= lim; di++) {
    const i = c[0] + di, j = c[1] + dj;
    if (i < 0 || j < 0 || i >= nav.w || j >= nav.h || !nav.walk[idx(nav, i, j)]) continue;
    const p = center(nav, i, j);
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

function canStep(nav, a, b) {
  return !hitsAny(a.x, a.z, b.x, b.z, nav.obstacles);
}

export function findPath(nav, start, goal) {
  const s = nearestWalk(nav, start.x, start.z);
  const g = nearestWalk(nav, goal.x, goal.z);
  if (!s || !g) return null;
  const si = cellAt(nav, s.x, s.z), gi = cellAt(nav, g.x, g.z);
  const key = (i, j) => j * nav.w + i;
  const sk = key(si[0], si[1]), gk = key(gi[0], gi[1]);
  if (sk === gk) return smooth(nav, [s, g]);
  const open = [sk];
  const gScore = new Map([[sk, 0]]);
  const fScore = new Map([[sk, Math.hypot(s.x - g.x, s.z - g.z)]]);
  const prev = new Map();
  const inOpen = new Set([sk]);
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (open.length) {
    let bi = 0, bf = Infinity;
    for (let n = 0; n < open.length; n++) { const f = fScore.get(open[n]) ?? Infinity; if (f < bf) { bf = f; bi = n; } }
    const cur = open.splice(bi, 1)[0];
    inOpen.delete(cur);
    if (cur === gk) break;
    const ci = cur % nav.w, cj = (cur - ci) / nav.w;
    const cc = center(nav, ci, cj);
    for (const [di, dj] of dirs) {
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= nav.w || nj >= nav.h || !nav.walk[nj * nav.w + ni]) continue;
      const nk = key(ni, nj);
      const nc = center(nav, ni, nj);
      if (!canStep(nav, cc, nc)) continue;
      const tent = (gScore.get(cur) ?? Infinity) + Math.hypot(nc.x - cc.x, nc.z - cc.z);
      if (tent < (gScore.get(nk) ?? Infinity)) {
        prev.set(nk, cur);
        gScore.set(nk, tent);
        fScore.set(nk, tent + Math.hypot(nc.x - g.x, nc.z - g.z));
        if (!inOpen.has(nk)) { open.push(nk); inOpen.add(nk); }
      }
    }
  }
  if (!prev.has(gk) && sk !== gk) return null;
  const cells = [gk];
  let c = gk;
  while (c !== sk) { c = prev.get(c); if (c == null) return null; cells.push(c); }
  cells.reverse();
  const pts = cells.map((k) => { const i = k % nav.w, j = (k - i) / nav.w; return center(nav, i, j); });
  pts[0] = s; pts[pts.length - 1] = g;
  return smooth(nav, pts);
}

function lineClear(nav, a, b) {
  const dist = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(dist / (nav.cell * 0.45)));
  for (let i = 0; i <= n; i++) {
    const t = i / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    if (!walkableAt(nav, x, z)) return false;
  }
  return !hitsAny(a.x, a.z, b.x, b.z, nav.obstacles);
}
function smooth(nav, pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  let i = 0;
  while (i < pts.length - 1) {
    let j = pts.length - 1;
    for (; j > i + 1; j--) if (lineClear(nav, pts[i], pts[j])) break;
    out.push(pts[j]);
    i = j;
  }
  return out;
}

export function pathHitsObstacle(path, obstacles) {
  if (!path || path.length < 2) return false;
  for (let i = 1; i < path.length; i++) if (hitsAny(path[i - 1].x, path[i - 1].z, path[i].x, path[i].z, obstacles)) return true;
  return false;
}
