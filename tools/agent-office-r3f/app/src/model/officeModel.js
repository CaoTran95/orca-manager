/* Session thật + layout -> phòng, slot, trưởng dự án. Cùng quy tắc tools/agent-office/src/03-model.js.
   repository khớp id phòng hoặc name (v1 chỉ khớp name). */

const ORDER = {WORKING: 0, WAITING: 1, INTERRUPTED: 2, UNKNOWN: 3, COMPLETED: 4};
const AGENTS = new Set(["claude", "codex", "cursor", "-"]);
export const PROJECT_COLORS = [0x4cc2b6, 0xff7ab8, 0xffc24b, 0x7aa7ff, 0xb58cff, 0x7be07b, 0xff8a5c, 0x5fe0ff];

export function bucket(r) { return (r.bucket || r.agent_status || "UNKNOWN").toString().toUpperCase(); }
export function agentOf(r) { const a = (r.agent || "-").toString().toLowerCase(); return AGENTS.has(a) ? a : "-"; }
export function live(r) { const b = bucket(r); return b === "WORKING" || b === "WAITING"; }
export function flattenRows(payload) { return [...(payload?.orchestration || []), ...(payload?.manual || [])]; }

function hash(s) { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function rank(a, b) {
  const d = (ORDER[bucket(a)] ?? 9) - (ORDER[bucket(b)] ?? 9);
  if (d) return d;
  return String(b.updated || "").localeCompare(String(a.updated || ""));
}
function slotDefs(roomId, nW) {
  if (roomId === "orca-manager") return [
    {k: "ceo", role: "Tổng giám đốc (Operator)", prefer: "claude", lead: 1, ceo: 1},
    {k: "ver", role: "Verifier", prefer: "claude"},
    {k: "adv", role: "Technical Advisor", prefer: "claude"},
    {k: "rep", role: "Reporting Worker", prefer: "claude"},
  ];
  const defs = [{k: "lead", role: "Trưởng phòng", prefer: "claude", lead: 1}];
  const pf = ["cursor", "codex"];
  for (let i = 0; i < nW; i++) defs.push({k: "w" + i, role: "Nhân viên " + (i + 1) + (i < 2 ? " · " + pf[i] : ""), prefer: i < 2 ? pf[i] : "-"});
  return defs;
}

export function buildOfficeModel(payload, layout, plans, options = {}) {
  const stale = !!options.stale;
  const rows = flattenRows(payload);
  const byIdKey = {}, byName = {};
  for (const r of layout?.rooms || []) {
    byIdKey[String(r.id).toLowerCase()] = r.id;
    if (r.name) byName[String(r.name).toLowerCase()] = r.id;
  }
  const roomOf = (row) => {
    const key = (row.repository || "").trim().toLowerCase();
    return byIdKey[key] || byName[key] || null;
  };
  const by = {}, orphan = [];
  for (const row of rows) {
    const id = roomOf(row);
    if (id) (by[id] = by[id] || []).push(row);
    else orphan.push(row);
  }
  const specs = (layout?.rooms || []).filter((r) => plans[r.id]);
  if (orphan.some(live) && plans.annex) specs.push({id: "annex", name: "Chưa phân phòng", kind: "workspace", group: "other", status: "active"});
  const rooms = specs.map((sp) => {
    const list = (sp.id === "annex" ? orphan : (by[sp.id] || [])).slice().sort(rank);
    const plan = plans[sp.id];
    const liveN = list.filter(live).length;
    const nW = sp.id === "orca-manager" ? 0 : clamp(Math.max(2, liveN - 1), 2, plan.cap);
    const room = {id: sp.id, name: sp.name, kind: sp.kind, group: sp.group, status: sp.status, plan, rows: list, nW, slots: [], pending: sp.status !== "active"};
    const defs = slotDefs(room.id, nW);
    const used = {};
    room.slots = defs.map((df) => ({id: sp.id + ":" + df.k, def: df, room, row: null, state: "idle"}));
    for (const pass of [1, 2]) {
      for (const st of room.slots) {
        if (st.row) continue;
        for (let i = 0; i < list.length; i++) {
          if (used[i]) continue;
          const a = agentOf(list[i]);
          if (!live(list[i]) && !stale) continue;
          const ok = pass === 1 ? st.def.prefer === a : (!st.def.lead || a === "-" || a === "claude");
          if (ok) { used[i] = 1; st.row = list[i]; break; }
        }
      }
    }
    for (const st of room.slots) {
      const b = st.row ? bucket(st.row) : null;
      st.state = room.pending ? "offline" : !st.row ? "idle" : b === "WORKING" ? "working" : b === "WAITING" ? "waiting" : (b === "INTERRUPTED" || b === "UNKNOWN") ? "offline" : "idle";
    }
    room.cnt = {working: 0, waiting: 0, idle: 0, offline: 0, coordinating: 0, rows: list.length};
    for (const st of room.slots) room.cnt[st.state]++;
    return room;
  });
  const byId = {};
  for (const r of rooms) byId[r.id] = r;
  const pm = {};
  for (const row of rows.filter(live)) {
    const f = row.feature;
    if (!f || f === "-") continue;
    const p = pm[f] = pm[f] || {key: f, rows: [], rooms: {}, working: 0, waiting: 0};
    p.rows.push(row);
    p.rooms[roomOf(row) || "annex"] = 1;
    if (bucket(row) === "WORKING") p.working++; else p.waiting++;
  }
  const projects = Object.keys(pm).map((k) => {
    const p = pm[k];
    p.roomIds = Object.keys(p.rooms);
    p.color = PROJECT_COLORS[hash(k) % PROJECT_COLORS.length];
    return p;
  }).sort((a, b) => b.working - a.working || (a.key < b.key ? -1 : 1));
  const hq = byId["orca-manager"];
  // CEO room has a real workstation for every active project lead. Keep this
  // bounded so a malformed payload cannot grow the scene without limit.
  const directors = projects.slice(0, 16).map((p, i) => ({
    id: "dir:" + p.key, def: {k: "dir" + i, role: "Trưởng dự án", dir: 1}, room: hq || null, row: p.rows[0], project: p, state: "coordinating",
  }));
  if (hq && projects.length && hq.slots[0] && hq.slots[0].state === "idle") {
    hq.slots[0].state = "coordinating";
    hq.cnt.idle--;
    hq.cnt.coordinating++;
  }
  const st = {rooms: rooms.length, roster: 0, working: 0, waiting: 0, idle: 0, offline: 0, coordinating: 0, projects: projects.length, tasks: 0, busyRooms: 0, claude: 0, codex: 0, cursor: 0, unknown: 0, sessions: rows.length};
  const tk = {};
  for (const r of rooms) {
    for (const s of r.slots) { st.roster++; st[s.state]++; }
    if (r.cnt.working || r.cnt.waiting) st.busyRooms++;
  }
  for (const row of rows.filter(live)) {
    if (row.task && row.task !== "-") tk[row.task] = 1;
    const a = agentOf(row);
    st[a === "-" ? "unknown" : a]++;
  }
  st.tasks = Object.keys(tk).length;
  st.directors = directors.length;
  st.working += st.coordinating + directors.length;
  st.roster += directors.length;
  return {rows, rooms, byId, projects, directors, stats: st};
}
