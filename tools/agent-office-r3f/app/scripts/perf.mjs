import {existsSync} from "node:fs";
import {spawn} from "node:child_process";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const html = resolve(root, "dist/index.html");
if (!existsSync(html)) {
  console.error(JSON.stringify({error: "dist/index.html missing; run npm run build first"}));
  process.exit(1);
}
const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9222;
const browser = spawn(chrome, ["--headless=new", "--use-angle=metal", "--hide-scrollbars", "--window-size=1700,1100", `--remote-debugging-port=${port}`, "--no-first-run", "--no-default-browser-check", `file://${html}`], {stdio:"ignore"});
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let wsUrl;
for (let i = 0; i < 30 && !wsUrl; i++) { try { const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); wsUrl = pages.find(p => p.type === "page")?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(200); }
if (!wsUrl) { browser.kill("SIGTERM"); console.error(JSON.stringify({engine:"chrome-headless-metal", measured:false, error:"CDP unavailable"})); process.exit(1); }
await sleep(7200);
const ws = new WebSocket(wsUrl); await new Promise((resolve, reject) => { ws.onopen=resolve; ws.onerror=reject; });
let seq=0; const pending=new Map(); ws.onmessage=(e)=>{const m=JSON.parse(e.data);if(pending.has(m.id)){pending.get(m.id)(m);pending.delete(m.id);}};
const reply = await new Promise((resolve) => { const id=++seq; pending.set(id,resolve); ws.send(JSON.stringify({id,method:"Runtime.evaluate",params:{expression:"window.__RENDER_INFO",returnByValue:true}})); });
const info = reply?.result?.result?.value || null;
ws.close(); browser.kill("SIGTERM");
console.log(JSON.stringify({engine:"chrome-headless-metal-cdp", measured:Boolean(info), ...info}, null, 2));
if (!info || info.sampleSeconds < 5) process.exitCode=1;
