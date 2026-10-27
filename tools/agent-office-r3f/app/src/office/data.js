/* Đọc placeholder office.py tiêm vào index.html. Thiếu / chưa thay thì dùng demo để mở file://. */
import {DEMO_LAYOUT, demoPayload} from "../model/demo.js";
import {buildWorld} from "./world.js";

function isPlaceholder(text) {
  return text.length > 5 && text.charCodeAt(0) === 95 && text.charCodeAt(1) === 95 && text.slice(2, 5) === "R3F";
}
function parseEl(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  const text = el.textContent.trim();
  if (!text || isPlaceholder(text)) return null;
  try { return JSON.parse(text); }
  catch { return null; }
}

export function bootOffice() {
  const layout = parseEl("office-layout") || DEMO_LAYOUT;
  const payload = parseEl("office-data") || demoPayload();
  const refreshN = Number(window.__OFFICE_REFRESH__);
  const refresh = Number.isFinite(refreshN) ? refreshN : 0;
  const rawJs = window.__OFFICE_DATA_JS__ || "";
  const dataJs = rawJs && !isPlaceholder(String(rawJs)) ? String(rawJs) : "";
  const world = buildWorld(layout, payload);
  const params = new URLSearchParams(String(location.hash || "").replace(/^#/, ""));
  const shotName = params.get("shot") || (location.hash.includes("close") ? "close" : "");
  const roomId = params.get("room");
  let camera = world.shots.overview;
  let shot = "overview";
  if (shotName && world.shots[shotName]) { camera = world.shots[shotName]; shot = shotName; }
  else if (roomId && world.shots.byRoom[roomId]) { camera = world.shots.byRoom[roomId]; shot = "room"; }
  const frozen = Boolean(shotName) || location.hash.includes("close");
  return {layout, payload, refresh, dataJs, world, shot, frozen, camera, orbit: world.shots.orbit};
}

export function slotSummary(model) {
  const n = {working: 0, waiting: 0, idle: 0, offline: 0, coordinating: 0};
  for (const room of model.rooms) for (const sl of room.slots) n[sl.state] = (n[sl.state] || 0) + 1;
  return `${model.rooms.length} phòng · ${model.stats.sessions} session · ${n.working} làm · ${n.waiting} chờ · ${n.idle} rảnh · ${n.offline} offline · ${n.coordinating} điều phối`;
}
