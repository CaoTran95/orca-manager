/* Proxy yếu giữa ảnh tham chiếu và hero shot: histogram, độ sáng, mật độ cạnh.
   Nội dung hai ảnh khác nhau nên các số không có nghĩa "giống". Checklist nhìn ảnh nằm ở report.checklist nếu đã chấm. */
import {readFileSync, writeFileSync, existsSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";

const [refArg, heroArg, outArg] = process.argv.slice(2);
if (!refArg || !heroArg) {
  console.error("usage: node scripts/compare-shots.mjs <reference.png> <hero.png> [report.json]");
  process.exit(1);
}
const reference = resolve(refArg);
const hero = resolve(heroArg);
const out = resolve(outArg || fileURLToPath(new URL("../../evidence/batch3/report.json", import.meta.url)));
if (!existsSync(reference) || !existsSync(hero)) {
  console.error(JSON.stringify({error: "missing image", reference, hero}));
  process.exit(1);
}

const py = `
from PIL import Image
import json, sys

def stats(path):
    im = Image.open(path).convert("RGB")
    im.thumbnail((180, 180))
    w, h = im.size
    pix = list(im.getdata())
    bins = [0] * 48
    bright = 0.0
    edges = 0
    n = w * h
    def lum(p):
        return 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]
    for i, p in enumerate(pix):
        bins[p[0] // 16] += 1
        bins[16 + p[1] // 16] += 1
        bins[32 + p[2] // 16] += 1
        bright += lum(p)
        if (i % w) + 1 < w:
            if abs(lum(p) - lum(pix[i + 1])) > 18:
                edges += 1
        if (i // w) + 1 < h:
            if abs(lum(p) - lum(pix[i + w])) > 18:
                edges += 1
    return {"bins": bins, "brightness": bright / n / 255.0, "edgeDensity": edges / (n * 2), "sample": [w, h]}

a = stats(sys.argv[1])
b = stats(sys.argv[2])
dist = sum(abs(x - y) for x, y in zip(a["bins"], b["bins"]))
norm = (sum(a["bins"]) + sum(b["bins"])) or 1
print(json.dumps({
    "histogramL1": dist / norm,
    "reference": {"brightness": a["brightness"], "edgeDensity": a["edgeDensity"], "sample": a["sample"]},
    "hero": {"brightness": b["brightness"], "edgeDensity": b["edgeDensity"], "sample": b["sample"]},
    "brightnessDelta": b["brightness"] - a["brightness"],
    "edgeDelta": b["edgeDensity"] - a["edgeDensity"],
}))
`;
const run = spawnSync("python3", ["-c", py, reference, hero], {encoding: "utf8"});
if (run.status !== 0) {
  console.error(run.stderr || run.stdout);
  process.exit(run.status || 1);
}
const metrics = JSON.parse(run.stdout);
let checklist = null;
if (existsSync(out)) {
  try { checklist = JSON.parse(readFileSync(out, "utf8")).checklist ?? null; }
  catch { checklist = null; }
}
const report = {
  note: "histogramL1, brightness và edgeDensity là proxy yếu vì hai ảnh khác nội dung. Chấm giống/không bằng checklist nhìn ảnh.",
  reference,
  hero,
  ...metrics,
};
if (checklist) report.checklist = checklist;
writeFileSync(out, JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
