/* Vòng chụp cố định: build dist, render_office_r3f với payload đóng băng, Chrome Metal.
   Shot: overview, hero, ceo (12 trưởng dự án), large, typing (nữ+nam ngồi gõ). */
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from "node:fs";
import {spawn, spawnSync} from "node:child_process";
import {tmpdir} from "node:os";
import {dirname, resolve} from "node:path";
import {fileURLToPath} from "node:url";

const appRoot = fileURLToPath(new URL("..", import.meta.url));
const repoRoot = resolve(appRoot, "../../..");
const reference = resolve(appRoot, "../evidence/reference/reference.png");
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const arg = (name, fallback) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : fallback;
};
const outDir = resolve(arg("--out", resolve(appRoot, "../evidence/batch3")));
const skipBuild = process.argv.includes("--skip-build");
const port = Number(arg("--port", "9333"));
const VIEW_W = 1700;
const VIEW_H = 1000;

const FEATURES = ["atlas", "borealis", "cedar", "delta", "ember", "fjord", "granite", "harbor", "iris", "juniper", "kelp", "lumen"];
const ROOMS = ["webapp", "ecommerce-backend", "marketing-backend", "android-app", "community-backend", "ai-backend", "admin", "hermes-agent", "mcp", "rea", "hermes-qa-web", "hermes-agentic"];
const AGENTS = ["claude", "cursor", "codex"];

function payload() {
  const orchestration = [];
  FEATURES.forEach((feature, i) => {
    const repository = ROOMS[i % ROOMS.length];
    orchestration.push({
      repository, agent: AGENTS[i % AGENTS.length], bucket: "WORKING",
      feature, task: "T7", updated: "2026-10-28T02:00:00", origin: "orchestration",
    });
  });
  for (const repository of ["webapp", "ecommerce-backend", "marketing-backend", "android-app"]) {
    for (let k = 0; k < 4; k++) {
      orchestration.push({
        repository, agent: AGENTS[k % AGENTS.length], bucket: "WORKING",
        feature: "atlas", task: "T7", updated: "2026-10-28T02:00:00", origin: "orchestration",
      });
    }
  }
  return {
    generated_at: "2026-10-28T02:00:00+07:00",
    summary: {total: orchestration.length},
    orchestration, manual: [], warnings: [], sources: {},
  };
}

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {stdio: "inherit", ...opts});
  if (r.status !== 0) process.exit(r.status || 1);
}

if (!skipBuild) run("npm", ["run", "build"], {cwd: appRoot});
if (!existsSync(resolve(appRoot, "dist/index.html"))) {
  console.error("dist/index.html missing");
  process.exit(1);
}

const work = mkdtempSync(resolve(tmpdir(), "office-shots-"));
const pagePath = resolve(work, "page.html");
const renderPy = `
import json, os, sys
sys.path.insert(0, os.path.join(${JSON.stringify(repoRoot)}, "tools", "agent-office"))
from office import render_office_r3f, load_layout
layout = load_layout(${JSON.stringify(repoRoot)})
payload = json.loads(sys.argv[1])
page = render_office_r3f(payload, 0, "shots.data.js", layout)
with open(sys.argv[2], "w", encoding="utf-8") as fh:
    fh.write(page)
print("rooms", len(layout.get("rooms") or []), "bytes", len(page))
`;
run("python3", ["-c", renderPy, JSON.stringify(payload()), pagePath]);

mkdirSync(outDir, {recursive: true});
const userData = resolve(work, "chrome");
const browser = spawn(chrome, [
  "--headless=new", "--use-angle=metal", "--hide-scrollbars",
  `--window-size=${VIEW_W},${VIEW_H + 87}`,
  "--force-device-scale-factor=1",
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userData}`,
  "--no-first-run", "--no-default-browser-check", "--disable-extensions",
  "--allow-file-access-from-files",
  "about:blank",
], {stdio: "ignore"});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
function shutdown(code) {
  try { ws?.close(); } catch {}
  try { browser.kill("SIGTERM"); } catch {}
  try { rmSync(work, {recursive: true, force: true}); } catch {}
  process.exit(code);
}
process.on("SIGINT", () => shutdown(1));

let wsUrl;
for (let i = 0; i < 40 && !wsUrl; i++) {
  try {
    const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    wsUrl = pages.find((p) => p.type === "page")?.webSocketDebuggerUrl;
  } catch { /* chrome still starting */ }
  if (!wsUrl) await sleep(200);
}
if (!wsUrl) {
  console.error("CDP unavailable");
  shutdown(1);
}
ws = new WebSocket(wsUrl);
await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
let seq = 0;
const pending = new Map();
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("CDP timeout " + method)), 30000);
    pending.set(id, (m) => { clearTimeout(t); resolve(m.result || {}); });
    ws.send(JSON.stringify({id, method, params}));
  });
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {expression, returnByValue: true});
  return result.result?.value;
}

await send("Emulation.setDeviceMetricsOverride", {width: VIEW_W, height: VIEW_H, deviceScaleFactor: 1, mobile: false});
const url = "file://" + pagePath + "#shot=overview";
await send("Page.navigate", {url});
let ready = false;
for (let i = 0; i < 90 && !ready; i++) {
  ready = await evaluate("Boolean(window.__ready && window.__frameShot)");
  if (!ready) await sleep(1000);
}
if (!ready) {
  const load = await evaluate("document.getElementById('load') ? document.getElementById('load').textContent : ''");
  console.error("scene not ready", load);
  shutdown(1);
}
await sleep(600);

const SHOTS = [
  ["overview", "overview.png"],
  ["hero", "hero.png"],
  ["ceo", "ceo.png"],
  ["large", "room.png"],
  ["typing", "typing.png"],
];
for (const [name, file] of SHOTS) {
  const ok = await evaluate(`window.__frameShot(${JSON.stringify(name)})`);
  if (!ok) {
    console.error("missing shot", name);
    shutdown(1);
  }
  await sleep(700);
  const cap = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
    captureBeyondViewport: false,
    clip: {x: 0, y: 0, width: VIEW_W, height: VIEW_H, scale: 1},
  });
  const dest = resolve(outDir, file);
  writeFileSync(dest, Buffer.from(cap.data, "base64"));
  console.log("shot", name, dest, cap.data.length);
}

const post = `
from PIL import Image
import os, sys
out, ref = sys.argv[1], sys.argv[2]
def shrink(path):
    im = Image.open(path)
    # headless đôi khi chừa dải trống đáy: cắt nếu dải cuối gần như một màu và khác vùng phía trên
    rgb = im.convert("RGB")
    w, h = rgb.size
    px = rgb.load()
    def row_span(y):
        cols = [px[x, y] for x in range(0, w, 8)]
        return max(max(c) - min(c) for c in zip(*cols))
    cut = h
    if h > 200 and row_span(h - 1) < 8:
        y = h - 1
        while y > int(h * 0.7) and row_span(y) < 8:
            y -= 1
        if h - y > 12 and h - y < 160:
            cut = y + 1
            rgb = rgb.crop((0, 0, w, cut))
    path_out = path
    raw = os.path.join(os.path.dirname(path), "._raw.png")
    if rgb.size != im.size:
        rgb.save(path, optimize=True)
    n = os.path.getsize(path)
    colors = 192
    while n > 500 * 1024 and colors >= 64:
        rgb.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)
        n = os.path.getsize(path)
        colors -= 32
    print(os.path.basename(path), rgb.size, n)

for name in ("overview.png", "hero.png", "ceo.png", "room.png", "typing.png"):
    shrink(os.path.join(out, name))
hero = Image.open(os.path.join(out, "hero.png")).convert("RGB")
ref_im = Image.open(ref).convert("RGB")
H = 560
def fit(im):
    w = max(1, round(im.width * H / im.height))
    return im.resize((w, H), Image.Resampling.LANCZOS)
a, b = fit(ref_im), fit(hero)
gap = 8
canvas = Image.new("RGB", (a.width + gap + b.width, H + 28), (244, 244, 242))
from PIL import ImageDraw
draw = ImageDraw.Draw(canvas)
draw.text((8, 6), "reference", fill=(30, 30, 30))
draw.text((a.width + gap + 8, 6), "hero", fill=(30, 30, 30))
canvas.paste(a, (0, 28))
canvas.paste(b, (a.width + gap, 28))
dest = os.path.join(out, "compare-hero.png")
colors = 128
canvas.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(dest, optimize=True)
n = os.path.getsize(dest)
while n > 500 * 1024 and colors > 48:
    colors -= 24
    canvas.quantize(colors=colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.FLOYDSTEINBERG).save(dest, optimize=True)
    n = os.path.getsize(dest)
print("compare-hero", canvas.size, n, "colors", colors)
`;
run("python3", ["-c", post, outDir, reference]);
run("node", [resolve(appRoot, "scripts/compare-shots.mjs"), reference, resolve(outDir, "hero.png"), resolve(outDir, "report.json")]);
try { ws.close(); } catch {}
try { browser.kill("SIGTERM"); } catch {}
try { rmSync(work, {recursive: true, force: true}); } catch {}
console.log("shots written", outDir);
