/* Quét src/glb/*.glb, ghi src/assets/catalog.json. Fail nếu thiếu nguồn/license hoặc license không phải CC0.
   Kích thước Kenney (k_*) nhân SK=2 — cùng hệ số Kenney.jsx. --check không ghi file, chỉ đối chiếu. */
import {readFileSync, writeFileSync, readdirSync, mkdirSync} from "node:fs";
import {dirname, join, basename} from "node:path";
import {fileURLToPath} from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const glbDir = join(root, "src", "glb");
const catalogPath = join(root, "src", "assets", "catalog.json");
const assetsPath = join(root, "src", "assets.js");
const check = process.argv.includes("--check");
const SK = 2;

function mul(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
    o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}
function apply(m, x, y, z) {
  return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
}
function compose(t = [0, 0, 0], q = [0, 0, 0, 1], s = [1, 1, 1]) {
  const [x, y, z, w] = q, x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, wx = w * x2, wy = w * y2, wz = w * z2;
  const m = [1 - (yy + zz), xy + wz, xz - wy, 0, xy - wz, 1 - (xx + zz), yz + wx, 0, xz + wy, yz - wx, 1 - (xx + yy), 0, t[0], t[1], t[2], 1];
  m[0] *= s[0]; m[1] *= s[0]; m[2] *= s[0];
  m[4] *= s[1]; m[5] *= s[1]; m[6] *= s[1];
  m[8] *= s[2]; m[9] *= s[2]; m[10] *= s[2];
  return m;
}
const IDENT = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];

function parseGlb(buf) {
  if (buf.readUInt32LE(0) !== 0x46546c67) throw new Error("không phải GLB");
  const length = buf.readUInt32LE(8);
  let off = 12, json = null;
  while (off + 8 <= length) {
    const n = buf.readUInt32LE(off), type = buf.readUInt32LE(off + 4);
    const data = buf.subarray(off + 8, off + 8 + n);
    if (type === 0x4e4f534a) json = JSON.parse(data.toString("utf8"));
    off += 8 + n;
  }
  if (!json) throw new Error("GLB thiếu JSON");
  return json;
}

function meshStats(json) {
  const acc = json.accessors || [];
  const nodes = json.nodes || [];
  const meshes = json.meshes || [];
  let tris = 0;
  const seen = new Set();
  const box = {min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity]};
  const addMesh = (mi, world) => {
    const mesh = meshes[mi];
    if (!mesh) return;
    if (!seen.has(mi)) {
      seen.add(mi);
      for (const p of mesh.primitives || []) {
        const ix = p.indices != null ? acc[p.indices] : null;
        const pos = acc[p.attributes?.POSITION];
        tris += ix ? ix.count / 3 : (pos ? pos.count / 3 : 0);
      }
    }
    for (const p of mesh.primitives || []) {
      const pos = acc[p.attributes?.POSITION];
      if (!pos?.min || !pos?.max) continue;
      const [ax, ay, az] = pos.min, [bx, by, bz] = pos.max;
      for (const x of [ax, bx]) for (const y of [ay, by]) for (const z of [az, bz]) {
        const q = apply(world, x, y, z);
        for (let i = 0; i < 3; i++) { box.min[i] = Math.min(box.min[i], q[i]); box.max[i] = Math.max(box.max[i], q[i]); }
      }
    }
  };
  const walk = (i, parent) => {
    const n = nodes[i] || {};
    const local = n.matrix || compose(n.translation, n.rotation, n.scale);
    const world = mul(parent, local);
    if (n.mesh != null) addMesh(n.mesh, world);
    for (const c of n.children || []) walk(c, world);
  };
  const roots = json.scenes?.[json.scene || 0]?.nodes || nodes.map((_, i) => i);
  for (const r of roots) walk(r, IDENT);
  if (!Number.isFinite(box.min[0])) return null;
  return {tris, box};
}

function noticeRows(text) {
  const rows = [];
  for (const line of text.split("\n")) {
    if (!line.startsWith("|")) continue;
    const cells = line.split("|").slice(1, -1).map((s) => s.trim());
    if (cells.length < 3 || /^file$/i.test(cells[0]) || cells[0].includes("---")) continue;
    rows.push({file: cells[0].replace(/`/g, ""), source: cells[1], license: cells[2], note: cells[3] || ""});
  }
  return rows;
}
function matchNotice(file, rows) {
  for (const row of rows) {
    if (row.file.includes("k_*.glb") && /^k_.*\.glb$/.test(file)) return row;
    if (row.file.includes("man.glb") && (file === "man.glb" || file === "skinA.png")) return row;
    if (row.file.includes("hCasual") && /^(hCasual|hFormal|hSuit|wCasual)\.glb$/.test(file)) return row;
  }
  return null;
}

const round = (n) => Math.round(n * 1000) / 1000;
const files = readdirSync(glbDir).filter((f) => f.endsWith(".glb")).sort();
const notices = noticeRows(readFileSync(join(glbDir, "NOTICE.md"), "utf8"));
const errors = [];
const assets = [];
for (const file of files) {
  const id = basename(file, ".glb");
  const notice = matchNotice(file, notices);
  if (!notice || !notice.source || !notice.license) errors.push(`${file}: thiếu nguồn hoặc license trong NOTICE.md`);
  else if (!/^CC0\b/i.test(notice.license)) errors.push(`${file}: license "${notice.license}" không phải CC0`);
  let stats;
  try { stats = meshStats(parseGlb(readFileSync(join(glbDir, file)))); }
  catch (err) { errors.push(`${file}: ${err.message}`); continue; }
  if (!stats) { errors.push(`${file}: không đọc được bbox`); continue; }
  const sk = id.startsWith("k_") ? SK : 1;
  const ext = [stats.box.max[0] - stats.box.min[0], stats.box.max[1] - stats.box.min[1], stats.box.max[2] - stats.box.min[2]];
  const json = parseGlb(readFileSync(join(glbDir, file)));
  assets.push({
    id, file,
    source: notice?.source || "",
    license: notice?.license || "",
    note: notice?.note || "",
    triangles: Math.round(stats.tris),
    bbox: {min: stats.box.min.map(round), max: stats.box.max.map(round)},
    scale: sk,
    meters: {x: round(ext[0] * sk), y: round(ext[1] * sk), z: round(ext[2] * sk)},
    rig: (json.skins || []).length > 0,
    clips: (json.animations || []).map((a) => a.name),
  });
}
if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}

const catalog = {
  scaleRule: "Kenney (k_*) nhân SK=2 ra mét; nhân vật giữ đơn vị glTF (runtime kéo về ~1.75m).",
  assets,
};
const catalogText = JSON.stringify(catalog, null, 2) + "\n";

const kenney = assets.filter((a) => a.id.startsWith("k_"));
const chars = ["hCasual", "hFormal", "hSuit", "wCasual", "man"];
const lines = ["/* Sinh bởi scripts/build-catalog.mjs — mỗi GLB/PNG nhúng data-URI khi build singlefile. */"];
for (const id of chars) lines.push(`import ${id} from "./glb/${id}.glb";`);
lines.push('import skinA from "./glb/skinA.png";');
for (const a of kenney) lines.push(`import ${a.id} from "./glb/${a.file}";`);
lines.push(`export const CHAR={${chars.join(",")}};`);
lines.push("export const SKIN_PNG=skinA;");
const kenneyPairs = kenney.map((a) => `${a.id.slice(2)}:${a.id}`).join(",");
lines.push(`export const KENNEY={${kenneyPairs}};`);
const assetsText = lines.join("\n") + "\n";

if (check) {
  const curC = readFileSync(catalogPath, "utf8");
  const curA = readFileSync(assetsPath, "utf8");
  const problems = [];
  if (curC !== catalogText) problems.push("catalog.json lệch so với src/glb (chạy npm run catalog)");
  if (curA !== assetsText) problems.push("assets.js lệch so với catalog (chạy npm run catalog)");
  const imported = [...curA.matchAll(/from "\.\/glb\/([^"]+)"/g)].map((m) => m[1]);
  for (const a of assets) if (!imported.includes(a.file)) problems.push(`assets.js thiếu ${a.file}`);
  for (const f of imported) if (f.endsWith(".glb") && !assets.some((a) => a.file === f)) problems.push(`assets.js import thừa ${f}`);
  if (problems.length) { console.error(problems.join("\n")); process.exit(1); }
  console.log(`check:assets ok — ${assets.length} GLB, mọi license CC0`);
} else {
  mkdirSync(dirname(catalogPath), {recursive: true});
  writeFileSync(catalogPath, catalogText);
  writeFileSync(assetsPath, assetsText);
  console.log(`catalog: ${assets.length} GLB -> src/assets/catalog.json`);
}
