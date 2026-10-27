import {existsSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const html = resolve(root, "dist/index.html");
if (!existsSync(html)) {
  console.error(JSON.stringify({error: "dist/index.html missing; run npm run build first"}));
  process.exit(1);
}
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const result = spawnSync(chrome, ["--headless=new", "--use-angle=metal", "--hide-scrollbars", "--window-size=1700,1100", "--virtual-time-budget=12000", "--dump-dom", `file://${html}`], {encoding: "utf8", maxBuffer: 20 * 1024 * 1024});
const dump = String(result.stdout || "") + String(result.stderr || "");
const match = dump.match(/<pre id="render-info"[^>]*>(\{.*?\})<\/pre>/s);
let info = null;
try { info = match ? JSON.parse(match[1].replaceAll("&quot;", '"')) : null; } catch {}
console.log(JSON.stringify({engine: "chrome-headless-metal", measured: Boolean(info), ...info}, null, 2));
if (!info) process.exitCode = 1;
