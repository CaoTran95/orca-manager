/* Xếp blueprint thành một tòa: vài dải phòng, hành lang nối, mỗi phòng một polygon riêng. */
import {BY_ID} from "../blueprints/index.js";

export const ROWS = [
  ["webapp", "ecommerce-backend", "marketing-backend", "android-app", "community-backend"],
  ["ai-backend", "mcp", "orca-manager", "meeting", "admin"],
  ["hermes-agent", "android-hardware-profile", "commerce-cronjob-backend", "rea", "hermes-qa-web"],
  ["hermes-profile-config", "hermes-admin-mcp", "hermes-agentic", "pantry", "lobby"],
];
const ZONES = ["meeting", "lobby", "pantry"];

function mapPoint(x, z, w, d, rot180) { return rot180 ? [w - x, d - z] : [x, z]; }

function xform(bp, ox, oz, rot180, options = {}) {
  const directorCount = bp.id === "orca-manager" ? Math.max(0, Math.min(16, options.directorCount || 0)) : 0;
  const cols = Math.min(4, Math.max(1, directorCount));
  const rowsN = Math.max(1, Math.ceil(Math.max(1, directorCount) / cols));
  const targetW = bp.id === "orca-manager" ? Math.max(bp.size.w, 4.4 + cols * 3.35) : bp.size.w;
  const targetD = bp.id === "orca-manager" ? Math.max(bp.size.d, 3.4 + Math.max(rowsN, 4) * 3.1) : bp.size.d;
  const sx = targetW / bp.size.w, sz = targetD / bp.size.d;
  const localPoint = ([x, z]) => [x * sx, z * sz];
  const mp = ([x, z]) => {
    const [lx, lz] = mapPoint(...localPoint([x, z]), targetW, targetD, rot180);
    return [lx + ox, lz + oz];
  };
  return {
    id: bp.id, shape: bp.shape, cap: bp.cap, kind: bp.kind,
    materials: bp.materials, lights: bp.lights, directorAnchors: bp.directorAnchors || [],
    w: targetW, d: targetD, ox, oz,
    poly: bp.polygon.map(mp),
    seats: (bp.seats || []).map((s) => {
      const [x, z] = mp([s.x, s.z]);
      return {...s, x, z, yaw: s.yaw + (rot180 ? Math.PI : 0)};
    }),
    decor: (bp.decor || []).map((item) => {
      const [x, z] = mp([item.x, item.z]);
      const destAt = item.destAt ? mp(item.destAt) : null;
      return {...item, x, z, yaw: (item.yaw || 0) + (rot180 ? Math.PI : 0), destAt};
    }),
    mezzanine: bp.mezzanine ? {y: bp.mezzanine.y, poly: bp.mezzanine.polygon.map(mp)} : null,
  };
}

function directorSeats(count, width, depth) {
  const out = [], cols = Math.min(4, Math.max(1, count));
  const rowsN = Math.max(1, Math.ceil(Math.max(1, count) / cols));
  const gapX = (width - 12) / (cols - 1 || 1), gapZ = (depth - 11) / (rowsN - 1 || 1);
  for (let i = 0; i < count; i++) {
    const col = i % cols, row = Math.floor(i / cols);
    out.push({role: "dir" + i, x: cols === 1 ? width / 2 : 6 + gapX * col, z: rowsN === 1 ? depth / 2 : 5.5 + gapZ * row, yaw: 0, director: true});
  }
  return out;
}

function closestDoor(poly, corridors) {
  let best = null, bd = 1e9;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    let d = 1e9;
    for (const c of corridors) {
      const cx = Math.max(c.minX, Math.min(c.maxX, x));
      const cz = Math.max(c.minZ, Math.min(c.maxZ, z));
      d = Math.min(d, Math.hypot(x - cx, z - cz));
    }
    if (d < bd) { bd = d; best = {x, z, a, b, i}; }
  }
  return best;
}

export function placeBuilding(ids, options = {}) {
  const have = new Set(ids);
  for (const z of ZONES) have.add(z);
  const gap = 0.14, corridor = 3.05;
  const rows = ROWS.map((row) => row.filter((id) => have.has(id) && BY_ID[id]).map((id) => {
    const bp = BY_ID[id];
    if (id !== "orca-manager") return bp;
    const n = Math.max(0, Math.min(16, options.directorCount || 0));
    const cols = Math.min(4, Math.max(1, n)), rowsN = Math.max(1, Math.ceil(Math.max(1, n) / cols));
    return {...bp, size: {w: Math.max(bp.size.w, 4.4 + cols * 3.35), d: Math.max(bp.size.d, 3.4 + Math.max(rowsN, 4) * 3.1)}, _directorCount: n};
  }));
  if (have.has("annex") && BY_ID.annex) rows[rows.length - 1] = rows[rows.length - 1].concat([BY_ID.annex]);
  const widths = rows.map((row) => row.reduce((s, b) => s + b.size.w, 0) + gap * Math.max(0, row.length - 1));
  const maxW = Math.max(1, ...widths);
  const corridors = [];
  const rooms = [];
  let z = 0;
  rows.forEach((row, ri) => {
    let x = (maxW - widths[ri]) / 2;
    let depth = 0;
    for (const bp of row) {
      const room = xform(bp, x, z, ri > 0, {directorCount: bp._directorCount || 0});
      if (bp.id === "orca-manager" && bp._directorCount) {
        room.seats.push(...directorSeats(bp._directorCount, room.w, room.d).map((s) => {
          const [lx, lz] = mapPoint(s.x, s.z, room.w, room.d, ri > 0);
          return {...s, x: lx + x, z: lz + z, yaw: s.yaw + (ri > 0 ? Math.PI : 0)};
        }));
      }
      rooms.push(room);
      x += bp.size.w + gap;
      depth = Math.max(depth, bp.size.d);
    }
    if (ri < rows.length - 1 && depth > 0) {
      corridors.push({minX: -1.8, maxX: maxW + 1.8, minZ: z + depth, maxZ: z + depth + corridor});
      z += depth + corridor;
    } else z += depth;
  });
  corridors.push({minX: -3.8, maxX: -1.7, minZ: -0.3, maxZ: z + 0.3});
  corridors.push({minX: maxW + 1.7, maxX: maxW + 3.8, minZ: -0.3, maxZ: z + 0.3});
  const bridges = [];
  for (const room of rooms) {
    room.door = closestDoor(room.poly, corridors);
    if (room.door) bridges.push({minX: room.door.x - 0.8, maxX: room.door.x + 0.8, minZ: room.door.z - 0.8, maxZ: room.door.z + 0.8});
  }
  return {rooms, corridors, bridges, bounds: {minX: -3.8, maxX: maxW + 3.8, minZ: -0.3, maxZ: z + 0.3, cx: maxW / 2, cz: z / 2}};
}

export function centroid(poly) {
  let x = 0, z = 0;
  for (const p of poly) { x += p[0]; z += p[1]; }
  return {x: x / poly.length, z: z / poly.length};
}
