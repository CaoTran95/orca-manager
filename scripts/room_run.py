#!/usr/bin/env python3
"""room-run: công cụ hỗ trợ phòng software-dev (không phải tầng điều phối).

Lệnh:
  start    KEY --repo ID=PATH [--repo ...] --request TEXT --ac FILE [--scope ID=p1,p2] [--tier T1] [--task-record F] [--apply]
  pack     KEY planner|evaluator [--sha SHA]
  gates    KEY REPO_ID [--sha SHA]              (chạy cổng cơ học; ghi runtime/gates)
  verdict  KEY FILE                              (kiểm định dạng + điều kiện PASS; ghi ledger)
  dispatch KEY ROLE --worktree PATH --spec FILE [--run-id RUN] [--terminal H] [--apply]
  reuse    KEY DISPATCH_ID --worktree PATH --spec FILE [--apply]   (thử tái dùng terminal; ghi kết quả)
  session  KEY DISPATCH_ID --state settled|interrupted|released
  release  KEY DISPATCH_ID [--apply]
  status   KEY
Biến môi trường: ORCA_BIN (mặc định orca), ORCA_ROOM_RUNTIME (mặc định /Users/android/orca/runtime/rooms).
"""
import argparse, datetime, glob, json, os, re, shlex, shutil, subprocess, sys, tempfile

MAIN = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROOM_DIR = os.path.join(MAIN, "rooms", "software-dev")
RUNTIME = os.environ.get("ORCA_ROOM_RUNTIME", "/Users/android/orca/runtime/rooms")
ORCA = os.environ.get("ORCA_BIN", "orca")
KEY_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
TIERS = {"T0", "T1", "T2"}
ROLES = {"planner", "generator", "evaluator"}
VERDICTS = {"PASS", "NEEDS_WORK", "NEEDS_REVIEW"}


def die(msg, code=1):
    print(f"room-run: {msg}", file=sys.stderr)
    sys.exit(code)


def now():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sh(args, cwd=None, timeout=None):
    p = subprocess.run(args, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    return p.returncode, p.stdout, p.stderr


def load_yaml(path):
    # room.yaml/gates chỉ dùng cấu trúc đơn giản; đọc bằng Ruby YAML (đã có trên máy, không thêm phụ thuộc).
    rc, out, err = sh(["ruby", "-ryaml", "-rjson", "-rdate", "-e", "puts JSON.generate(YAML.safe_load(File.read(ARGV[0]), permitted_classes: [Date]))", path])
    if rc != 0:
        die(f"không đọc được YAML {path}: {err.strip()}")
    return json.loads(out)


def ledger_path(key):
    return os.path.join(RUNTIME, "ledger", f"{key}.json")


def load_ledger(key):
    p = ledger_path(key)
    if not os.path.exists(p):
        die(f"chưa có ledger cho {key} (chạy start trước)")
    with open(p) as f:
        return json.load(f)


def save_ledger(led):
    p = ledger_path(led["key"])
    os.makedirs(os.path.dirname(p), exist_ok=True)
    tmp = p + ".tmp"
    with open(tmp, "w") as f:
        json.dump(led, f, ensure_ascii=False, indent=2)
    os.replace(tmp, p)


def room_pin():
    """SHA commit của main chứa định nghĩa phòng; từ chối nếu rooms/ có thay đổi chưa commit."""
    rc, out, _ = sh(["git", "-C", MAIN, "status", "--porcelain", "--", "rooms/software-dev"])
    if rc != 0 or out.strip():
        die("rooms/software-dev có thay đổi chưa commit; commit trên main trước khi pin")
    rc, out, _ = sh(["git", "-C", MAIN, "log", "-1", "--format=%H", "--", "rooms/software-dev"])
    sha = out.strip()
    if rc != 0 or not sha:
        die("không xác định được SHA pin của phòng")
    return sha


def room_cfg():
    return load_yaml(os.path.join(ROOM_DIR, "room.yaml"))


def git_head(path):
    rc, out, _ = sh(["git", "-C", path, "rev-parse", "HEAD"])
    return out.strip() if rc == 0 else None


def snapshot(key, sha):
    dst = os.path.join(RUNTIME, "rooms", key)
    if os.path.exists(dst):
        die(f"snapshot {dst} đã tồn tại (task đã start)")
    os.makedirs(dst)
    arch = subprocess.run(["git", "-C", MAIN, "archive", sha, "rooms/software-dev"], capture_output=True)
    if arch.returncode != 0:
        die("git archive thất bại")
    subprocess.run(["tar", "-x", "-C", dst], input=arch.stdout, check=True)
    return os.path.join(dst, "rooms", "software-dev")


def parse_ac(path):
    acs = []
    for line in open(path, encoding="utf-8"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        parts = [p.strip() for p in line.split("|")]
        if len(parts) < 3 or not re.match(r"^AC-\d+$", parts[0]) or parts[2] not in ("script", "evidence", "judgment"):
            die(f"dòng AC sai định dạng (cần: AC-01 | mô tả | script|evidence|judgment | cách kiểm): {line}")
        acs.append({"id": parts[0], "desc": parts[1], "type": parts[2], "check": parts[3] if len(parts) > 3 else ""})
    if not acs:
        die("file AC rỗng")
    return acs


def cmd_start(a):
    if not KEY_RE.match(a.key) or len(a.key) > 50:
        die("key phải kebab-case a-z0-9-, ≤ 50 ký tự")
    if a.tier not in TIERS:
        die("tier phải là T0|T1|T2 (T0 không dùng phòng)")
    if a.tier == "T0":
        die("T0 dùng workflow hiện tại (Leader dispatch trực tiếp), không start phòng")
    cfg = room_cfg()
    repos = {}
    for spec in a.repo or []:
        if "=" not in spec:
            die("--repo phải là ID=PATH")
        rid, path = spec.split("=", 1)
        if not os.path.isdir(path) or not git_head(path):
            die(f"repo {rid} không phải git repo: {path}")
        if not os.path.exists(os.path.join(ROOM_DIR, "gates", f"{rid}.yaml")):
            die(f"thiếu rooms/software-dev/gates/{rid}.yaml: không có cổng cơ học, không dispatch được")
        repos[rid] = {"path": path, "base_sha": git_head(path)}
    if not repos:
        die("cần ít nhất một --repo ID=PATH")
    acs = parse_ac(a.ac)
    scope = {}
    for s in a.scope or []:
        rid, paths = s.split("=", 1)
        scope[rid] = [p for p in paths.split(",") if p]
    for rid in repos:
        scope.setdefault(rid, load_yaml(os.path.join(ROOM_DIR, "gates", f"{rid}.yaml")).get("scope_default", []))
    plan = {"key": a.key, "tier": a.tier, "room_version": cfg["version"], "repos": repos, "scope": scope, "ac": len(acs)}
    if not a.apply:
        print(json.dumps({"dry_run": True, **plan}, ensure_ascii=False, indent=2))
        print("(thêm --apply để pin và ghi ledger)")
        return
    if os.path.exists(ledger_path(a.key)):
        die(f"ledger {a.key} đã tồn tại; không ghi đè")
    sha = room_pin()
    snap = snapshot(a.key, sha)
    os.makedirs(os.path.join(RUNTIME, "ledger"), exist_ok=True)
    rc, out, err = sh([ORCA, "orchestration", "run-create", "--objective", f"room software-dev task {a.key}", "--json"])
    run_id = None
    if rc == 0:
        m = re.search(r"run_[0-9a-f]{12}", out)
        run_id = m.group(0) if m else None
    if not run_id:
        die(f"không tạo được Run: {out or err}")
    with open(a.ac) as f:
        ac_text = f.read()
    request_file = os.path.join(RUNTIME, "ledger", f"{a.key}.request.txt")
    with open(request_file, "w") as f:
        f.write(a.request)
    led = {"key": a.key, "state": "PLAN", "tier": a.tier, "room_version": cfg["version"], "room_sha": sha,
           "snapshot": snap, "run_id": run_id, "request": a.request, "request_file": request_file,
           "ac": acs, "ac_source": ac_text, "repos": repos, "scope": scope, "head": {},
           "sessions": [], "gates": [], "verdicts": [], "fix_rounds": 0, "planner_runs": 0,
           "reuse_attempts": [], "escalations": [], "created_at": now(),
           "task_record": a.task_record or None}
    save_ledger(led)
    if a.task_record:
        with open(a.task_record, "a", encoding="utf-8") as f:
            f.write(f"\n## Room (software-dev)\n- Key: {a.key}\n- Tier: {a.tier}\n- room_version: {cfg['version']}\n- room_sha: {sha}\n- run_id: {run_id}\n- snapshot: {snap}\n")
    print(json.dumps({"started": a.key, "room_sha": sha, "run_id": run_id, "snapshot": snap}, ensure_ascii=False, indent=2))


def base_sha_of(led, rid):
    return led["repos"][rid]["base_sha"]


def cmd_pack(a):
    led = load_ledger(a.key)
    cfg = room_cfg()
    limit = cfg["pack"]["planner_max_bytes" if a.role == "planner" else "evaluator_max_bytes"]
    lines = []
    if a.role == "planner":
        lines.append(f"# Context pack — planner ({a.key})")
        lines.append(f"Yêu cầu gốc: {led['request_file']}")
        for rid, r in led["repos"].items():
            rc, br, _ = sh(["git", "-C", r["path"], "rev-parse", "--abbrev-ref", "HEAD"])
            lines.append(f"\n## Repo {rid}\n- path: {r['path']}\n- branch: {br.strip()}  head: {r['base_sha'][:12]}")
            rc, log, _ = sh(["git", "-C", r["path"], "log", "--oneline", "-8"])
            lines.append("- log gần nhất:\n" + log.rstrip())
            rc, files, _ = sh(["git", "-C", r["path"], "ls-files"])
            fl = files.splitlines()
            lines.append(f"- số file: {len(fl)}")
            words = [w for w in re.findall(r"[A-Za-z][A-Za-z_]{3,}", led["request"]) if w.lower() not in ("should", "must", "with", "that", "from")][:6]
            hits = []
            for w in words:
                rc, g, _ = sh(["git", "-C", r["path"], "grep", "-l", "-i", w])
                hits += g.splitlines()
            hits = sorted(set(hits))[:20]
            lines.append("- file khớp từ khóa (chỉ đường dẫn): " + (", ".join(hits) if hits else "không có"))
    else:
        sha = a.sha or None
        lines.append(f"# Acceptance pack — evaluator ({a.key})")
        lines.append("## AC\n" + led["ac_source"].rstrip())
        for rid, r in led["repos"].items():
            head = sha or led["head"].get(rid) or git_head(r["path"])
            lines.append(f"\n## Repo {rid}\n- head_sha: {head}\n- base_sha: {r['base_sha']}")
            rc, st, _ = sh(["git", "-C", r["path"], "diff", "--stat", r["base_sha"], head])
            lines.append("- diff --stat:\n" + st.rstrip())
            gf = sorted(glob.glob(os.path.join(RUNTIME, "gates", a.key, f"{head[:12]}*.json")))
            if gf:
                with open(gf[-1]) as f:
                    g = json.load(f)
                lines.append(f"- gate ({os.path.basename(gf[-1])}): ok={g['ok']} " + ", ".join(f"{c['id']}={c['status']}" for c in g["checks"]))
            else:
                lines.append("- gate: CHƯA CHẠY (không được dispatch Evaluator)")
        lines.append("\n## Bằng chứng runtime\n" + ("\n".join(sorted(glob.glob(os.path.join(RUNTIME, "evidence", a.key, "*")))) or "không có"))
    text = "\n".join(lines) + "\n"
    if len(text.encode()) > limit:
        text = text.encode()[:limit].decode(errors="ignore") + f"\n... [đã cắt, giới hạn {limit} byte]\n"
    out = os.path.join(RUNTIME, "packs", a.key, f"{a.role}.md")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print(out)
    print(f"bytes={len(text.encode())}", file=sys.stderr)


def cmd_gates(a):
    led = load_ledger(a.key)
    if a.repo_id not in led["repos"]:
        die(f"repo {a.repo_id} không thuộc task")
    r = led["repos"][a.repo_id]
    gcfg = load_yaml(os.path.join(ROOM_DIR, "gates", f"{a.repo_id}.yaml"))
    head = git_head(r["path"])
    if a.sha and a.sha != head:
        die(f"HEAD {head} khác sha yêu cầu {a.sha}: G-revision FAIL (không chạy cổng)")
    checks = []
    # G-revision: HEAD đã được nộp (sha ghi trong ledger head nếu có, hoặc sha truyền vào)
    checks.append({"id": "G-revision", "status": "PASS" if head else "FAIL", "detail": head})
    # G-clean: không có thay đổi chưa commit trong worktree
    rc, st, _ = sh(["git", "-C", r["path"], "status", "--porcelain"])
    checks.append({"id": "G-clean", "status": "PASS" if not st.strip() else "FAIL", "detail": st.strip()[:300]})
    # G-scope: file đổi so với base nằm trong scope được phép
    rc, names, _ = sh(["git", "-C", r["path"], "diff", "--name-only", r["base_sha"], head])
    allowed = led["scope"].get(a.repo_id, [])
    outside = [n for n in names.splitlines() if n not in allowed]
    checks.append({"id": "G-scope", "status": "PASS" if not outside else "FAIL", "detail": ("ngoài scope: " + ", ".join(outside)) if outside else ",".join(names.split())})
    logdir = os.path.join(RUNTIME, "gates", a.key, "logs")
    os.makedirs(logdir, exist_ok=True)
    for c in gcfg["commands"]:
        try:
            p = subprocess.run(shlex.split(c["cmd"]), cwd=r["path"], capture_output=True, text=True, timeout=c.get("timeout_s", 300))
            status = "PASS" if p.returncode == 0 else "FAIL"
            out = (p.stdout + p.stderr)
            code = p.returncode
        except subprocess.TimeoutExpired:
            status, out, code = "FAIL", "timeout", -1
        logf = os.path.join(logdir, f"{(head or 'x')[:12]}-{c['id']}.log")
        with open(logf, "w") as f:
            f.write(out)
        checks.append({"id": c["id"], "status": status, "exit": code, "log": logf, "tail": "\n".join(out.splitlines()[-30:]) if status == "FAIL" else "", "required": c.get("required", True)})
    ok = all(c["status"] == "PASS" for c in checks if c.get("required", True))
    rec = {"key": a.key, "repo": a.repo_id, "sha": head, "ok": ok, "checks": checks, "at": now()}
    gdir = os.path.join(RUNTIME, "gates", a.key)
    os.makedirs(gdir, exist_ok=True)
    path = os.path.join(gdir, f"{head[:12]}-{a.repo_id}.json")
    with open(path, "w") as f:
        json.dump(rec, f, ensure_ascii=False, indent=2)
    led["head"][a.repo_id] = head
    led["gates"].append({"repo": a.repo_id, "sha": head, "ok": ok, "file": path})
    save_ledger(led)
    print(json.dumps({"ok": ok, "file": path, "checks": [{k: c[k] for k in ("id", "status")} for c in checks]}, ensure_ascii=False, indent=2))
    sys.exit(0 if ok else 1)


def cmd_verdict(a):
    led = load_ledger(a.key)
    text = open(a.file, encoding="utf-8").read().splitlines()
    if not text:
        die("verdict rỗng")
    v = text[0].strip()
    problems = []
    if v not in VERDICTS:
        problems.append(f"dòng 1 không phải verdict hợp lệ: {v!r}")
    m = re.match(r"head_sha:\s*([0-9a-f]{7,40})", text[1].strip()) if len(text) > 1 else None
    if not m:
        problems.append("dòng 2 thiếu head_sha")
    sha = m.group(1) if m else None
    rows = {}
    quotes = {}
    for line in text[2:]:
        mm = re.match(r'\s*(AC-\d+)\s*\|\s*(PASS|FAIL|NEEDS_REVIEW)\s*\|\s*evidence:\s*"(.+?)"\s*\|', line)
        if mm:
            rows[mm.group(1)] = mm.group(2)
            quotes[mm.group(1)] = mm.group(3)
    expected = {x["id"] for x in led["ac"]}
    missing = expected - set(rows)
    if missing:
        problems.append("thiếu AC: " + ", ".join(sorted(missing)))
    # Bằng chứng phải trích được từ pack hoặc diff của các repo (so khớp sau khi chuẩn hoá khoảng trắng).
    corpus = []
    pack = os.path.join(RUNTIME, "packs", a.key, "evaluator.md")
    if os.path.exists(pack):
        corpus.append(open(pack, encoding="utf-8").read())
    for r in led["repos"].values():
        rc, dif, _ = sh(["git", "-C", r["path"], "diff", r["base_sha"], sha or led["head"].get(next(iter(led["repos"])))])
        corpus.append(dif)
    norm = re.sub(r"\s+", " ", "\n".join(corpus))
    ungrounded = [i for i, q in quotes.items() if re.sub(r"\s+", " ", q).strip() not in norm]
    if ungrounded:
        problems.append("bằng chứng không trích được từ pack/diff: " + ", ".join(sorted(ungrounded)))
    final = v
    if ungrounded and v != "NEEDS_REVIEW":
        final = "NEEDS_REVIEW"; problems.append("bằng chứng không kiểm chứng được → hạ thành NEEDS_REVIEW")
    if v == "PASS":
        if any(rows.get(i) != "PASS" for i in expected):
            final = "NEEDS_REVIEW"; problems.append("PASS nhưng có AC không PASS → hạ thành NEEDS_REVIEW")
        gate = [g for g in led["gates"] if sha and g["sha"].startswith(sha[:12]) and g["ok"]]
        if not gate:
            final = "NEEDS_REVIEW"; problems.append("PASS không có cổng cơ học đạt cho đúng head_sha → hạ thành NEEDS_REVIEW")
        if sha and any(sha != led["head"].get(rid) for rid in led["repos"]) and sha not in led["head"].values():
            final = "NEEDS_REVIEW"; problems.append("head_sha không khớp revision đã gate")
    if v not in VERDICTS or sha is None:
        print(json.dumps({"rejected": True, "problems": problems}, ensure_ascii=False, indent=2))
        sys.exit(2)
    rec = {"verdict": final, "raw": v, "head_sha": sha, "rows": rows, "problems": problems, "file": a.file, "at": now()}
    led["verdicts"].append(rec)
    save_ledger(led)
    print(json.dumps(rec, ensure_ascii=False, indent=2))
    sys.exit(0)


def active_sessions(led):
    return [s for s in led["sessions"] if s["state"] == "running"]


def _dispatch_cmd(led, a, role, cfg, extra):
    rc = cfg["roles"][role]
    if not os.path.isdir(a.worktree):
        die(f"worktree không tồn tại: {a.worktree}")
    spec_text = open(a.spec, encoding="utf-8").read()
    agent_def = os.path.join(led["snapshot"], "agents", f"{role}.md")
    header = (f"Đọc định nghĩa vai trò tại: {agent_def} (đường dẫn tuyệt đối, đọc trước khi làm).\n"
              f"Task: {led['key']} | tier {led['tier']} | room {led['room_version']}\n\n")
    cmd = [ORCA, "orchestration", "worker-start", "--run", a.run_id or led["run_id"], "--spec", header + spec_text,
           "--worktree", f"path:{a.worktree}", "--json", "--timeout-ms", str(cfg["limits"]["timeout_ms"][role])]
    if a.terminal:
        cmd += ["--terminal", a.terminal]
    else:
        cmd += ["--agent", rc["agent"], "--model", rc["model"]]
        if rc.get("effort"):
            cmd += ["--effort", rc["effort"]]
    return cmd


def cmd_dispatch(a):
    led = load_ledger(a.key)
    cfg = room_cfg()
    if a.role not in ROLES:
        die("role phải là planner|generator|evaluator")
    if a.role == "planner" and led["planner_runs"] >= 1 + cfg["limits"]["planner_reruns_max"]:
        die("Planner đã dùng hết lượt (mặc định 1 + tối đa 1 chạy lại có lý do)")
    if a.role == "evaluator" and sum(1 for x in led["sessions"] if x["role"] == "evaluator") >= cfg["tiers"][led["tier"]]["evaluator_runs_max"]:
        die("đã đạt evaluator_runs_max của tier; escalate lên user")
    if len(active_sessions(led)) >= cfg["limits"]["max_active_sessions"]:
        die("đã đạt max_active_sessions; chờ phiên khác settle")
    if a.role == "generator" and a.apply and not led.get("ac_approved"):
        die("chưa đồng bộ AC đã phê duyệt từ Planner (room-run ac-sync trước khi dispatch Generator)")
    if (a.override_agent or a.override_model) and not a.standin_reason:
        die("override agent/model chỉ dùng cho kiểm thử, bắt buộc --standin-reason")
    cmd = _dispatch_cmd(led, a, a.role, cfg, {})
    if a.override_agent or a.override_model:
        cmd = [c for c in cmd]
        i = cmd.index("--agent") if "--agent" in cmd else None
        if i is not None:
            cmd[i + 1] = a.override_agent or cmd[i + 1]
            cmd[i + 3] = a.override_model or cmd[i + 3]
            if "--effort" in cmd:
                j = cmd.index("--effort"); del cmd[j:j + 2]
    if not a.apply:
        print(json.dumps({"dry_run": True, "argv_preview": [c if i != len(cmd) - 2 else "<spec>" for i, c in enumerate(cmd)]}, ensure_ascii=False, indent=2))
        print("(thêm --apply để dispatch thật)")
        return
    rc, out, err = sh(cmd)
    try:
        d = json.loads(out)
    except Exception:
        die(f"worker-start trả không phải JSON: {(out or err)[:300]}")
    r = d.get("result") or {}
    state = r.get("state")
    sess = {"session_id": f"{led['key']}/{a.role}/{len([s for s in led['sessions'] if s['role']==a.role])+1:03d}",
            "role": a.role, "dispatch_id": r.get("dispatchId"), "task_id": r.get("taskId"),
            "terminal": (r.get("worker") or {}).get("agentTerminalHandle"),
            "launch_requested": (r.get("launch") or {}).get("requested"),
            "launch_effective": (r.get("launch") or {}).get("effective"),
            "state": "running" if state == "ready" else "failed", "orca_state": state,
            "failed_stage": r.get("failedStage"), "error": d.get("error", {}).get("message") if not d.get("ok") else None,
            "started_at": now(), "ended_at": None, "spec": a.spec,
            "standin": {"reason": a.standin_reason, "agent": a.override_agent, "model": a.override_model} if a.standin_reason else None}
    if sess["dispatch_id"] and not sess["terminal"]:
        rc2, out2, _ = sh([ORCA, "orchestration", "worker-show", "--dispatch", sess["dispatch_id"], "--json"])
        try:
            sess["terminal"] = json.loads(out2)["result"]["worker"].get("agentTerminalHandle")
        except Exception:
            sess["terminal"] = None
    if a.role == "planner":
        led["planner_runs"] += 1
    led["sessions"].append(sess)
    save_ledger(led)
    print(json.dumps(sess, ensure_ascii=False, indent=2))
    sys.exit(0 if sess["state"] == "running" else 1)


def cmd_reuse(a):
    """Thử tái dùng terminal của phiên đã settle qua Orca. Ghi kết quả để đo; thất bại => dùng reset có bàn giao."""
    led = load_ledger(a.key)
    src = next((s for s in led["sessions"] if s["dispatch_id"] == a.dispatch_id), None)
    if not src or not src.get("terminal"):
        die("không có terminal để tái dùng")
    cfg = room_cfg()
    a.terminal = src["terminal"]; a.run_id = led["run_id"]
    cmd = _dispatch_cmd(led, a, src["role"], cfg, {})
    if not a.apply:
        print(json.dumps({"dry_run": True, "terminal": a.terminal, "role": src["role"]}, ensure_ascii=False, indent=2))
        return
    rc, out, err = sh(cmd)
    try:
        d = json.loads(out)
    except Exception:
        d = {"ok": False, "error": {"message": (out or err)[:300]}}
    res = {"at": now(), "dispatch_id": a.dispatch_id, "terminal": a.terminal, "ok": bool(d.get("ok")),
           "error": (d.get("error") or {}).get("message")}
    led["reuse_attempts"].append(res)
    save_ledger(led)
    print(json.dumps(res, ensure_ascii=False, indent=2))
    sys.exit(0 if res["ok"] else 1)


def cmd_session(a):
    led = load_ledger(a.key)
    s = next((x for x in led["sessions"] if x["dispatch_id"] == a.dispatch_id), None)
    if not s:
        die("không có session")
    if s["state"] in ("settled", "released", "interrupted", "failed") and s["state"] != a.state:
        die(f"phiên đã kết thúc ở trạng thái {s['state']}; không ghi đè thành {a.state}")
    s["state"] = a.state
    s["ended_at"] = now()
    save_ledger(led)
    print(json.dumps(s, ensure_ascii=False, indent=2))


def _orca_result(cmd):
    rc, out, err = sh(cmd)
    try:
        d = json.loads(out)
    except Exception:
        d = {"ok": False, "error": {"message": (out or err)[:300]}}
    return d


def cmd_release(a):
    """worker-release chỉ dùng cho worker đã settled. Chỉ ghi ledger khi Orca xác nhận ok."""
    led = load_ledger(a.key)
    cmd = [ORCA, "orchestration", "worker-release", "--dispatch", a.dispatch_id, "--json"]
    if not a.apply:
        print(json.dumps({"dry_run": True, "argv": cmd}, ensure_ascii=False))
        return
    d = _orca_result(cmd)
    print(json.dumps(d, ensure_ascii=False))
    if not d.get("ok"):
        die(f"Orca từ chối release: {(d.get('error') or {}).get('message')}")
    for s in led["sessions"]:
        if s["dispatch_id"] == a.dispatch_id and s["state"] != "released":
            s["state"] = "released"; s["ended_at"] = now()
    save_ledger(led)


def cmd_stop(a):
    """Gián đoạn giữa chừng: worker-stop (fence dispatch + dừng terminal). Ghi 'interrupted' khi Orca xác nhận."""
    led = load_ledger(a.key)
    cmd = [ORCA, "orchestration", "worker-stop", "--dispatch", a.dispatch_id, "--json"]
    if not a.apply:
        print(json.dumps({"dry_run": True, "argv": cmd}, ensure_ascii=False))
        return
    d = _orca_result(cmd)
    print(json.dumps(d, ensure_ascii=False))
    if not d.get("ok"):
        die(f"Orca từ chối stop: {(d.get('error') or {}).get('message')}")
    for s in led["sessions"]:
        if s["dispatch_id"] == a.dispatch_id and s["state"] == "running":
            s["state"] = "interrupted"; s["ended_at"] = now()
    save_ledger(led)


def cmd_fix(a):
    led = load_ledger(a.key)
    cfg = room_cfg()
    limit = cfg["tiers"][led["tier"]]["max_fix_rounds"]
    if led["fix_rounds"] >= limit:
        die(f"đã đạt {limit} vòng sửa của tier {led['tier']}: dừng, escalate lên user (không tự thêm vòng)")
    led["fix_rounds"] += 1
    led.setdefault("fix_log", []).append({"round": led["fix_rounds"], "reason": a.reason, "at": now()})
    save_ledger(led)
    print(json.dumps({"fix_round": led["fix_rounds"], "limit": limit, "reason": a.reason}, ensure_ascii=False))


def cmd_status(a):
    led = load_ledger(a.key)
    summ = {k: led[k] for k in ("key", "state", "tier", "room_version", "room_sha", "run_id", "fix_rounds", "planner_runs")}
    summ["sessions"] = [{k: s.get(k) for k in ("session_id", "role", "state", "dispatch_id", "failed_stage")} for s in led["sessions"]]
    summ["gates"] = [{k: g[k] for k in ("repo", "sha", "ok")} for g in led["gates"]]
    summ["verdicts"] = [{k: v[k] for k in ("verdict", "head_sha")} for v in led["verdicts"]]
    summ["reuse_attempts"] = len(led["reuse_attempts"])
    print(json.dumps(summ, ensure_ascii=False, indent=2))


def _orca_status(dispatch_id):
    d = _orca_result([ORCA, "orchestration", "worker-show", "--dispatch", dispatch_id, "--json"])
    try:
        return d["result"]["dispatch"]["status"]
    except Exception:
        return None


def cmd_ac_sync(a):
    """Đồng bộ tiêu chí nghiệm thu đã được Planner phê duyệt vào ledger. Khóa sau khi Generator được dispatch."""
    import hashlib
    led = load_ledger(a.key)
    if any(s["role"] == "generator" for s in led["sessions"]):
        die("AC đã khóa: đã có Generator; thay đổi AC phải mở task mới")
    pl = next((x for x in led["sessions"] if x["dispatch_id"] == a.planner_dispatch and x["role"] == "planner"), None)
    if not pl:
        die("planner_dispatch không thuộc task này")
    if _orca_status(a.planner_dispatch) != "completed":
        die("Planner chưa hoàn thành trên Orca; không đồng bộ AC")
    text = open(a.file, encoding="utf-8").read()
    acs = parse_ac(a.file)
    led["ac"] = acs
    led["ac_source"] = text
    led["ac_approved"] = {"planner_dispatch": a.planner_dispatch, "sha256": hashlib.sha256(text.encode()).hexdigest(), "count": len(acs), "at": now()}
    save_ledger(led)
    print(json.dumps({"ac_approved": True, "count": len(acs), "ids": [x["id"] for x in acs], "planner_dispatch": a.planner_dispatch}, ensure_ascii=False, indent=2))


def cmd_confirm(a):
    """Xác nhận Generator hoàn thành mà không cần worker_done: Orca status completed + commit thật + sạch + đúng scope."""
    led = load_ledger(a.key)
    if a.repo_id not in led["repos"]:
        die(f"repo {a.repo_id} không thuộc task")
    r = led["repos"][a.repo_id]
    gen = next((x for x in led["sessions"] if x["dispatch_id"] == a.dispatch_id and x["role"] == "generator"), None)
    if not gen:
        die("dispatch không phải Generator của task này")
    problems = []
    st = _orca_status(a.dispatch_id)
    if st != "completed":
        problems.append(f"Orca status = {st} (cần completed)")
    head = git_head(r["path"])
    if not head or head == r["base_sha"]:
        problems.append("không có commit mới so với base")
    else:
        rc, _, _ = sh(["git", "-C", r["path"], "merge-base", "--is-ancestor", r["base_sha"], head])
        if rc != 0:
            problems.append("HEAD không nằm trên base")
    if a.expect_sha and a.expect_sha != head:
        problems.append(f"HEAD {head} khác sha Generator báo {a.expect_sha}")
    _, st_out, _ = sh(["git", "-C", r["path"], "status", "--porcelain"])
    if st_out.strip():
        problems.append("worktree không sạch sau khi Generator báo xong")
    _, names, _ = sh(["git", "-C", r["path"], "diff", "--name-only", r["base_sha"], head])
    files = names.split()
    allowed = led["scope"].get(a.repo_id, [])
    outside = [f for f in files if f not in allowed]
    if outside:
        problems.append("file ngoài scope: " + ", ".join(outside))
    rec = {"dispatch_id": a.dispatch_id, "repo": a.repo_id, "head": head, "files": files, "orca_status": st, "confirmed": not problems, "problems": problems, "at": now()}
    led.setdefault("completions", []).append(rec)
    if not problems:
        gen["state"] = "settled"; gen["ended_at"] = now()
    save_ledger(led)
    print(json.dumps(rec, ensure_ascii=False, indent=2))
    sys.exit(0 if not problems else 1)


def cmd_render(a):
    """Điền khuôn dispatch (rooms/software-dev/templates, lấy từ snapshot đã pin) từ ledger; không gọi LLM."""
    led = load_ledger(a.key)
    tpl_path = os.path.join(led["snapshot"], "templates", f"{a.template}.md")
    if not os.path.exists(tpl_path):
        die(f"không có khuôn {a.template} trong snapshot")
    rid = a.repo or next(iter(led["repos"]))
    if rid not in led["repos"]:
        die(f"repo {rid} không thuộc task")
    r = led["repos"][rid]
    req = open(led["request_file"], encoding="utf-8").read().strip() if led.get("request_file") and os.path.exists(led["request_file"]) else led.get("request", "")
    ac_text = led.get("ac_source", "").strip()
    done = []
    gcfg = load_yaml(os.path.join(led["snapshot"], "gates", f"{rid}.yaml"))
    for c in gcfg.get("commands", []):
        done.append("- " + c["cmd"])
    head = a.sha or led["head"].get(rid) or r["base_sha"]
    vals = {
        "KEY": led["key"], "REQUEST": req, "AC": ac_text, "REPOS": f"{rid} ({r['path']})",
        "SCOPE": ", ".join(led["scope"].get(rid, [])), "BASE": r["base_sha"], "HEAD": head,
        "DONE_CMDS": "\n".join(done), "PACK": a.pack or "", "SPEC": a.spec or "",
        "FAILED_GATE": a.failed_gate or "", "GATE_LOG": "",
    }
    if a.gate_log:
        vals["GATE_LOG"] = open(a.gate_log, encoding="utf-8").read()[-1500:]
    for kv in a.var or []:
        name, _, v = kv.partition("=")
        vals[name] = open(v[1:], encoding="utf-8").read() if v.startswith("@") else v
    text = open(tpl_path, encoding="utf-8").read()
    for name, val in vals.items():
        text = text.replace("{{" + name + "}}", val)
    left = sorted(set(re.findall(r"\{\{([A-Z_]+)\}\}", text)))
    if left:
        die("thiếu biến: " + ", ".join(left) + " (truyền bằng --var NAME=VAL|@FILE)")
    out_dir = os.path.join(RUNTIME, "handoff", led["key"])
    os.makedirs(out_dir, exist_ok=True)
    out = os.path.join(out_dir, f"{a.name or a.template}.md")
    with open(out, "w", encoding="utf-8") as f:
        f.write(text)
    print(out)


def main():
    ap = argparse.ArgumentParser(prog="room-run")
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("start"); s.add_argument("key"); s.add_argument("--repo", action="append"); s.add_argument("--request", required=True)
    s.add_argument("--ac", required=True); s.add_argument("--scope", action="append"); s.add_argument("--tier", default="T1")
    s.add_argument("--task-record"); s.add_argument("--apply", action="store_true"); s.set_defaults(f=cmd_start)
    p = sub.add_parser("pack"); p.add_argument("key"); p.add_argument("role"); p.add_argument("--sha"); p.set_defaults(f=cmd_pack)
    g = sub.add_parser("gates"); g.add_argument("key"); g.add_argument("repo_id"); g.add_argument("--sha"); g.set_defaults(f=cmd_gates)
    v = sub.add_parser("verdict"); v.add_argument("key"); v.add_argument("file"); v.set_defaults(f=cmd_verdict)
    d = sub.add_parser("dispatch"); d.add_argument("key"); d.add_argument("role"); d.add_argument("--worktree", required=True)
    d.add_argument("--spec", required=True); d.add_argument("--run-id"); d.add_argument("--terminal"); d.add_argument("--apply", action="store_true")
    d.add_argument("--override-agent"); d.add_argument("--override-model"); d.add_argument("--standin-reason"); d.set_defaults(f=cmd_dispatch)
    r = sub.add_parser("reuse"); r.add_argument("key"); r.add_argument("dispatch_id"); r.add_argument("--worktree", required=True)
    r.add_argument("--spec", required=True); r.add_argument("--apply", action="store_true"); r.set_defaults(f=cmd_reuse)
    se = sub.add_parser("session"); se.add_argument("key"); se.add_argument("dispatch_id"); se.add_argument("--state", required=True, choices=["settled", "interrupted", "released", "running", "failed"]); se.set_defaults(f=cmd_session)
    rl = sub.add_parser("release"); rl.add_argument("key"); rl.add_argument("dispatch_id"); rl.add_argument("--apply", action="store_true"); rl.set_defaults(f=cmd_release)
    sp = sub.add_parser("stop"); sp.add_argument("key"); sp.add_argument("dispatch_id"); sp.add_argument("--apply", action="store_true"); sp.set_defaults(f=cmd_stop)
    ac = sub.add_parser("ac-sync"); ac.add_argument("key"); ac.add_argument("--planner-dispatch", required=True); ac.add_argument("--file", required=True); ac.set_defaults(f=cmd_ac_sync)
    cf = sub.add_parser("confirm"); cf.add_argument("key"); cf.add_argument("repo_id"); cf.add_argument("dispatch_id"); cf.add_argument("--expect-sha"); cf.set_defaults(f=cmd_confirm)
    rd = sub.add_parser("render"); rd.add_argument("key"); rd.add_argument("template")
    rd.add_argument("--repo"); rd.add_argument("--sha"); rd.add_argument("--spec"); rd.add_argument("--pack")
    rd.add_argument("--failed-gate"); rd.add_argument("--gate-log"); rd.add_argument("--var", action="append"); rd.add_argument("--name")
    rd.set_defaults(f=cmd_render)
    fx = sub.add_parser("fix"); fx.add_argument("key"); fx.add_argument("--reason", required=True); fx.set_defaults(f=cmd_fix)
    st = sub.add_parser("status"); st.add_argument("key"); st.set_defaults(f=cmd_status)
    a = ap.parse_args()
    a.f(a)


if __name__ == "__main__":
    main()
