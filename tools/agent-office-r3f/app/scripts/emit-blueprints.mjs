/* Ghi một JSON blueprint cho mỗi repo/khu. Polygon là mét, cửa mặc định ở cạnh +z. */
import {mkdirSync, writeFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "src", "blueprints");
const R = (n) => Math.round(n * 100) / 100;

function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], zi = poly[i][1], xj = poly[j][0], zj = poly[j][1];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / ((zj - zi) || 1e-9) + xi) inside = !inside;
  }
  return inside;
}
function distEdge(x, z, poly) {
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
const poly = (pts) => pts.map(([x, z]) => [R(x), R(z)]);

const SHAPES = {
  L: (w, d) => { const t = Math.min(w, d) * 0.46; return poly([[0, 0], [w, 0], [w, t], [t, t], [t, d], [0, d]]); },
  "L-mirror": (w, d) => { const t = Math.min(w, d) * 0.42; return poly([[0, 0], [w - t, 0], [w - t, d - t], [w, d - t], [w, d], [0, d]]); },
  "glass-box": (w, d) => poly([[0, 0], [w, 0], [w, d], [0, d]]),
  "open-alcove": (w, d) => poly([[0, 0], [w, 0], [w, d * 0.62], [w * 0.7, d * 0.62], [w * 0.7, d], [w * 0.28, d], [w * 0.28, d * 0.62], [0, d * 0.62]]),
  pentagon: (w, d) => poly([[w * 0.5, 0], [w, d * 0.38], [w * 0.8, d], [w * 0.2, d], [0, d * 0.38]]),
  U: (w, d) => { const t = w * 0.3, b = d * 0.42; return poly([[0, 0], [w, 0], [w, d], [w - t, d], [w - t, b], [t, b], [t, d], [0, d]]); },
  wedge: (w, d) => poly([[0, 0], [w, 0], [w * 0.72, d], [0, d * 0.78]]),
  octagon: (w, d) => { const i = Math.min(w, d) * 0.22; return poly([[i, 0], [w - i, 0], [w, i], [w, d - i], [w - i, d], [i, d], [0, d - i], [0, i]]); },
  trapezoid: (w, d) => poly([[w * 0.16, 0], [w * 0.84, 0], [w, d], [0, d]]),
  chevron: (w, d) => poly([[0, 0], [w * 0.72, 0], [w, d * 0.5], [w * 0.72, d], [0, d], [w * 0.26, d * 0.5]]),
  hex: (w, d) => { const i = w * 0.24; return poly([[i, 0], [w - i, 0], [w, d * 0.5], [w - i, d], [i, d], [0, d * 0.5]]); },
  "long-hex": (w, d) => { const i = w * 0.1; return poly([[i, 0], [w - i, 0], [w, d * 0.5], [w - i, d], [i, d], [0, d * 0.5]]); },
  T: (w, d) => { const s = w * 0.34, bar = d * 0.38; return poly([[(w - s) / 2, 0], [(w + s) / 2, 0], [(w + s) / 2, d - bar], [w, d - bar], [w, d], [0, d], [0, d - bar], [(w - s) / 2, d - bar]]); },
  notch: (w, d) => poly([[0, 0], [w * 0.68, 0], [w, d * 0.32], [w, d], [0, d]]),
  diamond: (w, d) => poly([[w * 0.5, 0], [w, d * 0.5], [w * 0.5, d], [0, d * 0.5]]),
  cross: (w, d) => { const a = 0.3; return poly([[w * a, 0], [w * (1 - a), 0], [w * (1 - a), d * a], [w, d * a], [w, d * (1 - a)], [w * (1 - a), d * (1 - a)], [w * (1 - a), d], [w * a, d], [w * a, d * (1 - a)], [0, d * (1 - a)], [0, d * a], [w * a, d * a]]); },
  parallelogram: (w, d) => poly([[w * 0.22, 0], [w, 0], [w * 0.78, d], [0, d]]),
  arrow: (w, d) => poly([[0, d * 0.22], [w * 0.62, d * 0.22], [w * 0.62, 0], [w, d * 0.5], [w * 0.62, d], [w * 0.62, d * 0.78], [0, d * 0.78]]),
  loft: (w, d) => poly([[0, 0], [w, 0], [w, d * 0.6], [w * 0.62, d * 0.6], [w * 0.62, d], [0, d]]),
  fan: (w, d) => poly([[w * 0.08, 0], [w * 0.92, 0], [w, d], [0, d]]),
  porch: (w, d) => poly([[w * 0.12, 0], [w * 0.88, 0], [w, d * 0.22], [w, d], [0, d], [0, d * 0.22]]),
};

function seatsFor(spec, polygon, w, d) {
  if (spec.kind === "zone") return [];
  const roles = spec.id === "orca-manager" ? ["ceo", "ver", "adv", "rep"] : ["lead", ...Array.from({length: spec.cap}, (_, i) => "w" + i)];
  const door = [w / 2, d + 3];
  let best = [];
  for (const sep of [1.9, 1.7, 1.5, 1.35]) {
    for (const margin of [1.25, 1.05, 0.85]) {
      const cands = [];
      for (let x = 0.8; x < w - 0.8; x += 0.4) for (let z = 0.8; z < d - 0.8; z += 0.4) {
        if (!pointInPoly(x, z, polygon) || distEdge(x, z, polygon) < margin) continue;
        const yaw = Math.atan2(door[0] - x, door[1] - z);
        const dx = Math.sin(yaw), dz = Math.cos(yaw);
        const desk = [x + dx * 0.95, z + dz * 0.95];
        const back = [x - dx * 0.85, z - dz * 0.85];
        if (!pointInPoly(desk[0], desk[1], polygon) || !pointInPoly(back[0], back[1], polygon)) continue;
        if (distEdge(back[0], back[1], polygon) < 0.35) continue;
        cands.push({x, z, yaw, score: Math.hypot(x - door[0], z - door[1])});
      }
      cands.sort((a, b) => b.score - a.score);
      const chosen = [];
      for (const c of cands) {
        if (chosen.some((p) => Math.hypot(p.x - c.x, p.z - c.z) < sep)) continue;
        chosen.push({role: roles[chosen.length], x: R(c.x), z: R(c.z), yaw: R(c.yaw)});
        if (chosen.length === roles.length) return chosen;
      }
      if (chosen.length > best.length) best = chosen;
    }
  }
  return best;
}

function decor(spec, polygon) {
  const put = (prefab, x, z, extra = {}) => {
    if (!pointInPoly(x, z, polygon)) return null;
    return {prefab, x: R(x), z: R(z), yaw: extra.yaw || 0, s: extra.s || 1, block: extra.block || null, dest: extra.dest || null, destAt: extra.destAt || null};
  };
  const w = spec.w, d = spec.d, list = [];
  const add = (item) => { if (item) list.push(item); };
  if (spec.kind === "zone" && spec.id === "pantry") {
    for (let i = 0; i < 4; i++) add(put("kitchenCabinet", 1.2 + i * 0.9, 1.1, {block: [0.7, 0.55]}));
    add(put("kitchenCoffeeMachine", 2.2, 1.15, {block: [0.4, 0.4], dest: "coffee", destAt: [2.2, 2.15]}));
    add(put("kitchenFridgeLarge", w - 1.3, 1.3, {block: [0.7, 0.7]}));
    for (let i = 0; i < 3; i++) add(put("stoolBar", 2 + i * 1.1, d * 0.55, {dest: "chat", destAt: [2 + i * 1.1, d * 0.55 + 0.7]}));
    add(put("loungeSofa", w * 0.62, d * 0.72, {yaw: Math.PI, dest: "lounge", destAt: [w * 0.62, d * 0.72 - 1]}));
    add(put("tableCoffee", w * 0.62, d * 0.58));
    add(put("pottedPlant", w - 1.2, d - 1.2, {s: 1.3}));
    return list;
  }
  if (spec.kind === "zone" && spec.id === "meeting") {
    for (let i = 0; i < 3; i++) {
      add(put("chairRounded", w * 0.3 + i * 1.6, d * 0.32, {dest: "meeting", destAt: [w * 0.3 + i * 1.6, d * 0.32]}));
      add(put("chairRounded", w * 0.3 + i * 1.6, d * 0.68, {yaw: Math.PI, dest: "meeting", destAt: [w * 0.3 + i * 1.6, d * 0.68]}));
    }
    add(put("pottedPlant", 1.2, 1.2, {s: 1.2}));
    return list;
  }
  if (spec.kind === "zone" && spec.id === "lobby") {
    add(put("loungeSofaLong", w * 0.72, d * 0.35, {yaw: Math.PI / 2, dest: "lounge", destAt: [w * 0.72 - 1.2, d * 0.35]}));
    add(put("loungeSofa", w * 0.55, d * 0.62, {dest: "lounge", destAt: [w * 0.55, d * 0.62 + 1.1]}));
    add(put("tableCoffee", w * 0.62, d * 0.48));
    add(put("lampRoundFloor", w * 0.82, d * 0.7, {s: 1.2}));
    add(put("pottedPlant", 1.4, d * 0.3, {s: 1.4}));
    add(put("pottedPlant", 1.4, d * 0.7, {s: 1.5}));
    add(put("bookcaseOpen", w - 1.1, d * 0.5, {yaw: -Math.PI / 2, block: [0.45, 0.9]}));
    return list;
  }
  add(put("pottedPlant", 1.3, 1.5, {s: 1.25}));
  add(put("plantSmall1", w - 1.4, 1.6, {s: 1.2}));
  if (w > 11) add(put("bookcaseOpen", 1.15, d * 0.45, {yaw: Math.PI / 2, block: [0.45, 0.9]}));
  if (spec.shape === "loft") add(put("lampRoundFloor", w * 0.4, d * 0.78, {s: 1.15}));
  return list;
}

const SPECS = [
  {id: "webapp", shape: "L", cap: 4, kind: "room", floor: "carpet", wall: "glass", accent: "#b58cff", light: "#f0e9ff", mw: 1.02, md: 1.08},
  {id: "ecommerce-backend", shape: "glass-box", cap: 5, kind: "room", floor: "wood", wall: "glass", accent: "#e0b56a", light: "#fff1dc", mw: 0.92, md: 0.92},
  {id: "marketing-backend", shape: "open-alcove", cap: 4, kind: "room", floor: "carpet", wall: "glass", accent: "#ff6fb1", light: "#ffe4f1", mw: 1.28, md: 0.82},
  {id: "android-app", shape: "pentagon", cap: 5, kind: "room", floor: "carpet", wall: "glass", accent: "#5fd68a", light: "#e5fff0", mw: 1, md: 1},
  {id: "community-backend", shape: "U", cap: 4, kind: "room", floor: "wood", wall: "solid", accent: "#6ea8ff", light: "#e7f0ff", mw: 1.05, md: 1.02},
  {id: "commerce-cronjob-backend", shape: "wedge", cap: 3, kind: "room", floor: "tile", wall: "glass", accent: "#f0c46a", light: "#fff6df", mw: 0.78, md: 1.22},
  {id: "ai-backend", shape: "octagon", cap: 5, kind: "room", floor: "tile", wall: "glass", accent: "#35e0ff", light: "#e5fbff", mw: 1, md: 1},
  {id: "mcp", shape: "trapezoid", cap: 4, kind: "room", floor: "tile", wall: "glass", accent: "#35c7c7", light: "#e4fafa", mw: 0.96, md: 1.04},
  {id: "admin", shape: "chevron", cap: 4, kind: "room", floor: "carpet", wall: "glass", accent: "#8aa0ff", light: "#ecefff", mw: 1.04, md: 0.96},
  {id: "orca-manager", shape: "hex", cap: 0, kind: "room", floor: "wood", wall: "solid", accent: "#e8c15a", light: "#fff4d2", mw: 1.15, md: 1.05, size: [15, 13]},
  {id: "hermes-agent", shape: "T", cap: 4, kind: "room", floor: "carpet", wall: "glass", accent: "#7be07b", light: "#e9ffe9", mw: 1.06, md: 1.08},
  {id: "android-hardware-profile", shape: "notch", cap: 5, kind: "room", floor: "wood", wall: "solid", accent: "#ff9a4a", light: "#fff0e4", mw: 1.08, md: 0.98},
  {id: "rea", shape: "diamond", cap: 3, kind: "room", floor: "tile", wall: "glass", accent: "#ff5a6e", light: "#ffe8eb", mw: 1.05, md: 1.05},
  {id: "hermes-qa-web", shape: "cross", cap: 4, kind: "room", floor: "carpet", wall: "glass", accent: "#ff6b6b", light: "#ffecec", mw: 1.1, md: 1.1},
  {id: "hermes-profile-config", shape: "parallelogram", cap: 3, kind: "room", floor: "carpet", wall: "glass", accent: "#a0a8ff", light: "#eeeefe", mw: 1.12, md: 0.9},
  {id: "hermes-admin-mcp", shape: "arrow", cap: 3, kind: "room", floor: "tile", wall: "glass", accent: "#c27bff", light: "#f6e9ff", mw: 1.15, md: 0.92},
  {id: "hermes-agentic", shape: "loft", cap: 4, kind: "room", floor: "wood", wall: "glass", accent: "#4cc2b6", light: "#e5fffb", mw: 1.08, md: 1.06, mezzanine: true},
  {id: "meeting", shape: "long-hex", cap: 0, kind: "zone", floor: "wood", wall: "glass", accent: "#7aa7ff", light: "#eaf1ff", size: [14.5, 9]},
  {id: "lobby", shape: "fan", cap: 0, kind: "zone", floor: "marble", wall: "glass", accent: "#d9c7a2", light: "#fffaf0", size: [16.5, 11]},
  {id: "pantry", shape: "L-mirror", cap: 0, kind: "zone", floor: "wood", wall: "solid", accent: "#ffb454", light: "#fff3e0", size: [13, 10.5]},
  {id: "annex", shape: "porch", cap: 4, kind: "room", floor: "carpet", wall: "glass", accent: "#9aa7b4", light: "#eef2f5", mw: 0.95, md: 0.95},
];

mkdirSync(outDir, {recursive: true});
const imports = [];
const fails = [];
SPECS.forEach((spec, i) => {
  const [w, d] = spec.size || [R((6.6 + (spec.cap > 0 ? spec.cap : 4) * 1.45) * spec.mw), R((5.8 + (spec.cap > 0 ? spec.cap : 4) * 1.2) * spec.md)];
  spec.w = w; spec.d = d;
  const polygon = SHAPES[spec.shape](w, d);
  const seats = seatsFor(spec, polygon, w, d);
  const need = spec.kind === "zone" ? 0 : (spec.id === "orca-manager" ? 4 : 1 + spec.cap);
  if (seats.length < need) fails.push(`${spec.id} seats ${seats.length}/${need} (${w}x${d} ${spec.shape})`);
  let mezzanine = null;
  if (spec.mezzanine) mezzanine = {y: 2.2, polygon: poly([[0.4, d * 0.62], [w * 0.58, d * 0.62], [w * 0.58, d - 0.4], [0.4, d - 0.4]])};
  const doc = {
    id: spec.id, shape: spec.shape, cap: spec.cap, kind: spec.kind,
    size: {w, d},
    materials: {floor: spec.floor, wall: spec.wall, accent: spec.accent},
    lights: [{type: "point", color: spec.light, intensity: spec.id === "orca-manager" ? 0.9 : 0.55, height: 2.7}],
    polygon, seats,
    directorAnchors: spec.id === "orca-manager" ? [] : undefined,
    decor: decor(spec, polygon).filter(Boolean),
    mezzanine,
  };
  if (doc.directorAnchors === undefined) delete doc.directorAnchors;
  writeFileSync(join(outDir, spec.id + ".json"), JSON.stringify(doc, null, 2) + "\n");
  imports.push(`import b${i} from "./${spec.id}.json";`);
});
const index = `${imports.join("\n")}\nexport const BLUEPRINTS=[${SPECS.map((_, i) => "b" + i).join(",")}];\nexport const BY_ID=Object.fromEntries(BLUEPRINTS.map(b=>[b.id,b]));\n`;
writeFileSync(join(outDir, "index.js"), index);
if (fails.length) { console.error(fails.join("\n")); process.exit(1); }
console.log(`blueprints: ${SPECS.length}`);
