/* Ghép model + blueprint + navmesh + người. Không phụ thuộc React. */
import {buildOfficeModel} from "../model/officeModel.js";
import {placeBuilding, centroid} from "./layout.js";
import {BY_ID} from "../blueprints/index.js";
import {buildNavmesh, findPath, nearestWalk} from "../sim/navmesh.js";
import {poseFor, pickIdle} from "../sim/behavior.js";

export function plansFromBlueprints() {
  const plans = {};
  for (const b of Object.values(BY_ID)) if (b.kind !== "zone") plans[b.id] = {cap: b.cap};
  return plans;
}

const DESK = {hw: 0.78, hd: 0.48}, CHAIR = {hw: 0.38, hd: 0.36};

export function seatFurniture(seat) {
  const dx = Math.sin(seat.yaw), dz = Math.cos(seat.yaw);
  return {
    desk: {x: seat.x + dx * 0.95, z: seat.z + dz * 0.95, yaw: seat.yaw, ...DESK},
    chair: {x: seat.x, z: seat.z, yaw: seat.yaw, ...CHAIR},
    screen: {x: seat.x + dx * 1.12, z: seat.z + dz * 1.12, yaw: seat.yaw + Math.PI},
    keyboard: {x: seat.x + dx * 0.78, z: seat.z + dz * 0.78, yaw: seat.yaw + Math.PI},
  };
}

function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function mulberry(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function poseClass(state, mode) {
  if (mode === "walk") return "walk";
  if (state === "offline") return "off";
  if (state === "waiting") return "wait";
  if (state === "idle") return "idle";
  return "work";
}

function makeAgent(sl, seat, nav, ctx) {
  seat.agentId = sl.id;
  const pose = poseFor(sl.state);
  const home = {x: seat.x, z: seat.z, yaw: seat.yaw};
  const back = {x: seat.x - Math.sin(seat.yaw) * 0.85, z: seat.z - Math.cos(seat.yaw) * 0.85};
  const snapped = nearestWalk(nav, back.x, back.z) || back;
  const agent = {
    id: sl.id, state: sl.state, role: sl.def.k, lead: !!sl.def.lead, roomId: sl.room.id,
    home, seatOut: {x: snapped.x, z: snapped.z, yaw: seat.yaw},
    x: home.x, z: home.z, yaw: home.yaw, mode: pose.mode,
    poseClass: poseClass(sl.state, pose.mode), screen: pose.screen, slump: pose.slump,
    path: null, pi: 0, hold: 8 + (hash(sl.id) % 7), wc: 0, arrive: "stand",
  };
  if (sl.state === "waiting") {
    agent.x = agent.seatOut.x; agent.z = agent.seatOut.z; agent.mode = "stand"; agent.poseClass = "wait";
  }
  if (sl.state === "idle" && hash(sl.id) % 5 === 0) {
    const act = pickIdle(agent, ctx, mulberry(hash(sl.id) || 1));
    const path = act?.dest && findPath(nav, agent.seatOut, act.dest);
    if (path && path.length > 1) {
      agent.mode = "walk"; agent.poseClass = "walk"; agent.path = path; agent.pi = 0;
      agent.x = path[0].x; agent.z = path[0].z; agent.arrive = act.pose === "sit" ? "sit" : "stand";
    }
  }
  return agent;
}

export function buildWorld(layout, payload, options = {}) {
  const plans = options.plans || plansFromBlueprints();
  const model = buildOfficeModel(payload, layout, plans, options);
  const placed = placeBuilding(model.rooms.map((r) => r.id), {directorCount: model.directors?.length || 0});
  const obstacles = [];
  for (const room of placed.rooms) {
    const logical = model.byId[room.id];
    room.name = logical?.name || room.id;
    if (logical) {
      room.usedSeats = logical.slots.map((sl, i) => room.seats.find((s) => s.role === sl.def.k) || room.seats[i]).filter(Boolean);
      if (room.id === "orca-manager") {
        const directorSeats = room.seats.filter((s) => s.director);
        room.usedSeats.push(...directorSeats);
      }
    } else room.usedSeats = [];
    for (const seat of room.usedSeats) {
      const furn = seatFurniture(seat);
      seat.furn = furn;
      obstacles.push(furn.desk, furn.chair);
    }
    for (const item of room.decor) if (item.block) obstacles.push({x: item.x, z: item.z, yaw: item.yaw || 0, hw: item.block[0] / 2, hd: item.block[1] / 2});
    if (room.id === "meeting") {
      const c = centroid(room.poly);
      room.table = c;
      obstacles.push({x: c.x, z: c.z, yaw: 0, hw: 2.1, hd: 0.65});
    }
    if (room.id === "lobby") {
      const c = centroid(room.poly);
      room.reception = c;
      obstacles.push({x: c.x, z: c.z, yaw: 0, hw: 2.3, hd: 1.5});
    }
  }
  const nav = buildNavmesh({rooms: placed.rooms, corridors: placed.corridors, bridges: placed.bridges, obstacles});
  const ctx = {coffee: [], lounge: [], meeting: [], chat: [], dash: [], walk: []};
  for (const room of placed.rooms) for (const item of room.decor) {
    if (!item.dest || !item.destAt || !ctx[item.dest]) continue;
    const p = nearestWalk(nav, item.destAt[0], item.destAt[1]);
    if (p) ctx[item.dest].push({x: p.x, z: p.z, yaw: item.yaw || 0});
  }
  for (const c of placed.corridors) {
    const p = nearestWalk(nav, (c.minX + c.maxX) / 2, (c.minZ + c.maxZ) / 2);
    if (p) ctx.walk.push({x: p.x, z: p.z, yaw: 0});
  }
  ctx.dash = ctx.walk.slice(0, 3);
  const agents = [];
  for (const room of model.rooms) {
    const geom = placed.rooms.find((r) => r.id === room.id);
    if (!geom) continue;
    room.slots.forEach((sl, i) => {
      const seat = geom.usedSeats[i];
      if (!seat) return;
      agents.push(makeAgent(sl, seat, nav, ctx));
    });
  }
  const hq = placed.rooms.find((r) => r.id === "orca-manager");
  const hqModel = model.byId["orca-manager"];
  if (hq && hqModel) model.directors.forEach((dir, i) => {
    const seat = hq.usedSeats[4 + i];
    if (seat) agents.push(makeAgent({id: dir.id, state: "coordinating", def: dir.def, room: hqModel}, seat, nav, ctx));
  });
  const shots = shotList(placed, agents);
  return {model, rooms: placed.rooms, corridors: placed.corridors, bridges: placed.bridges, bounds: placed.bounds, obstacles, nav, ctx, agents, shots};
}

/* Camera nhìn từ trên-chéo sao cho cả bbox nằm trong khung (fov dọc, tỉ lệ cửa sổ). */
export function frameOverview(bounds, fovDeg = 32, aspect = 16 / 9) {
  const dx = Math.max(4, bounds.maxX - bounds.minX);
  const dz = Math.max(4, bounds.maxZ - bounds.minZ);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const vFov = (fovDeg * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const elev = (50 * Math.PI) / 180;
  const half = 0.5 * Math.hypot(dx * 1.16, dz * 1.16);
  const dist = half / Math.sin(Math.min(hFov, vFov) / 2);
  return {
    pos: [cx, Math.sin(elev) * dist, cz + Math.cos(elev) * dist],
    target: [cx, 0.2, cz],
    minDist: 1.5,
    maxDist: dist * 2.4,
  };
}

function roomShot(room) {
  if (!room) return null;
  const c = centroid(room.poly);
  const dist = Math.max(room.w || 8, room.d || 8) * 0.92 + 1.5;
  return {pos: [c.x + dist * 0.28, dist * 0.78, c.z + dist * 0.82], target: [c.x, 0.55, c.z]};
}

/* Khớp thứ tự pool trong OfficeScene: nam ở chỉ số 1, 4, 7. CEO luôn mẫu nữ (pool[5]). */
const OUTFIT_POOL = 11;
const MALE_OUTFIT = new Set([1, 4, 7]);
export function outfitGender(agent) {
  if (!agent) return "f";
  if (agent.role === "ceo") return "f";
  return MALE_OUTFIT.has(hash(agent.id) % OUTFIT_POOL) ? "m" : "f";
}

/* Cao, phía trước kính, nhìn xuống cụm bàn (webapp: thảm + cây + hàng ghế). */
function heroShot(placed) {
  const room = placed.rooms.find((r) => r.id === "webapp")
    || placed.rooms.find((r) => (r.usedSeats || []).length)
    || placed.rooms[0];
  if (!room) return {pos: [8, 11, -8], target: [8, 0.4, 4]};
  const seats = room.usedSeats?.length ? room.usedSeats : (room.seats || []);
  const anchor = seats.length ? seats : [centroid(room.poly)];
  const cx = anchor.reduce((s, p) => s + p.x, 0) / anchor.length;
  const cz = anchor.reduce((s, p) => s + p.z, 0) / anchor.length;
  const frontZ = Math.min(...room.poly.map((p) => p[1]));
  const leftX = Math.min(...room.poly.map((p) => p[0]));
  const rightX = Math.max(...room.poly.map((p) => p[0]));
  const midX = (leftX + rightX) / 2;
  return {
    pos: [midX + (rightX - leftX) * 0.62, 18.2, frontZ - 15.5],
    target: [cx + (rightX - leftX) * 0.45, 0.15, cz + 8.5],
  };
}

function typingShot(agents) {
  const sit = agents.filter((a) => a.mode === "sit");
  const pool = sit.length >= 2 ? sit : agents;
  let tight = null, tightD = 1e9, loose = null, looseD = 1e9;
  for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
    const a = pool[i], b = pool[j];
    if (outfitGender(a) === outfitGender(b) || a.roomId !== b.roomId) continue;
    const face = Math.sin(a.yaw) * Math.sin(b.yaw) + Math.cos(a.yaw) * Math.cos(b.yaw);
    if (face < 0.45) continue;
    const d = Math.hypot(a.x - b.x, a.z - b.z);
    if (d < looseD) { looseD = d; loose = [a, b]; }
    const typing = (a.state === "working" || a.state === "coordinating") && (b.state === "working" || b.state === "coordinating");
    if (typing && d < 5.5 && d < tightD) { tightD = d; tight = [a, b]; }
  }
  const pair = tight || loose;
  if (!pair) {
    const a = pool[0];
    return a ? {pos: [a.x + Math.cos(a.yaw) * 2.4, 1.7, a.z - Math.sin(a.yaw) * 2.4], target: [a.x, 0.95, a.z]} : {pos: [0, 2, 4], target: [0, 1, 0]};
  }
  const [a, b] = pair;
  const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  const yaw = (a.yaw + b.yaw) / 2;
  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  return {
    pos: [mx + fx * 4.1 - fz * 1.15, 2.45, mz + fz * 4.1 + fx * 1.15],
    target: [mx, 1.02, mz],
  };
}

function shotList(placed, agents) {
  const overview = frameOverview(placed.bounds);
  const byRoom = {};
  for (const room of placed.rooms) byRoom[room.id] = roomShot(room);
  const focus = agents.find((a) => a.state === "working") || agents.find((a) => a.mode === "sit") || agents[0];
  const directorFocus = agents.filter((a) => a.id.startsWith("dir:"));
  const closeOf = (a) => a ? {pos: [a.x + Math.cos(a.yaw) * 2.15, 2.15, a.z - Math.sin(a.yaw) * 2.15], target: [a.x, 0.9, a.z]} : null;
  const big = placed.rooms.filter((r) => r.id !== "orca-manager").sort((a, b) => b.w * b.d - a.w * a.d)[0];
  return {
    overview,
    hero: heroShot(placed),
    ceo: byRoom["orca-manager"] || overview,
    large: roomShot(big) || byRoom.meeting || overview,
    typing: typingShot(agents),
    byRoom,
    orbit: {min: overview.minDist, max: overview.maxDist},
    room1: byRoom.webapp,
    room2: byRoom["orca-manager"],
    room3: byRoom.pantry || byRoom["ai-backend"],
    close: closeOf(focus) || {pos: [0, 2, 4], target: [0, 1, 0]},
    closeDirector: closeOf(directorFocus[0]), closeDirector2: closeOf(directorFocus[1]),
  };
}

export function applyPayload(world, layout, payload) {
  const next = buildOfficeModel(payload, layout, plansFromBlueprints());
  const same = next.rooms.length === world.model.rooms.length && next.rooms.every((r) => world.model.byId[r.id]);
  if (!same) return null;
  // Geometry and navmesh depend on director count, so refresh the complete
  // world when the CEO roster changes (the payload contract remains intact).
  if (next.directors.length !== world.model.directors.length) {
    const fresh = buildWorld(layout, payload);
    Object.assign(world, fresh);
    world.dirty = true;
    return world;
  }
  let dirty = false;
  const live = new Set();
  for (const room of next.rooms) {
    const geom = world.rooms.find((r) => r.id === room.id);
    room.slots.forEach((sl, i) => {
      live.add(sl.id);
      const seat = geom?.usedSeats?.[i];
      let agent = world.agents.find((a) => a.id === sl.id);
      if (!agent && seat) { world.agents.push(makeAgent(sl, seat, world.nav, world.ctx)); dirty = true; return; }
      if (!agent) return;
      if (agent.state !== sl.state) {
        agent.state = sl.state;
        const pose = poseFor(sl.state);
        agent.screen = pose.screen;
        agent.slump = pose.slump;
        if (agent.mode !== "walk") {
          const pc = poseClass(sl.state, pose.mode);
          if (pc !== agent.poseClass) { agent.poseClass = pc; agent.mode = pose.mode; dirty = true; }
        }
      }
    });
  }
  const before = world.agents.length;
  world.agents = world.agents.filter((a) => live.has(a.id));
  if (world.agents.length !== before) dirty = true;
  world.model = next;
  world.dirty = dirty;
  return world;
}
