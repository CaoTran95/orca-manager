#!/usr/bin/env bash
# Kiểm thử room-run bằng Orca CLI GIẢ và repo tạm. Không chạm Orca thật, worker thật hay repo nghiệp vụ.
# Dùng: scripts/test-room-run.sh   (exit 1 nếu có FAIL)
set -uo pipefail
SRC=$(cd "$(dirname "$0")/.." && pwd -P)
T=$(mktemp -d "${TMPDIR:-/tmp}/roomrun-test.XXXXXX"); trap 'rm -rf "$T"' EXIT
pass=0; fail=0
ok(){ if [ "$2" = 1 ]; then pass=$((pass+1)); echo "[PASS] $1"; else fail=$((fail+1)); echo "[FAIL] $1"; fi; }
chk(){ local n=$1; shift; if "$@" >/dev/null 2>&1; then ok "$n" 1; else ok "$n" 0; fi; }
nchk(){ local n=$1; shift; if "$@" >/dev/null 2>&1; then ok "$n" 0; else ok "$n" 1; fi; }

# Orca giả: ghi lại lệnh, trả JSON cố định.
cat > "$T/orca" <<'FAKE'
#!/usr/bin/env bash
echo "$*" >> "$ORCA_FAKE_LOG"
case "$2" in
  run-create) echo '{"ok":true,"result":{"run":{"id":"run_0123456789ab"}}}' ;;
  worker-start)
    if echo "$*" | grep -q -- "--terminal term_bad"; then echo '{"ok":false,"error":{"message":"Terminal term_bad is not running a recognized agent."}}'; exit 1; fi
    if [ -n "${ORCA_FAKE_NOHANDLE:-}" ]; then echo '{"ok":true,"result":{"dispatchId":"ctx_nh'$RANDOM'","taskId":"task_fake","state":"ready","launch":{"requested":{},"effective":{"agent":"claude","model":"haiku","effort":null}}}}'; else echo '{"ok":true,"result":{"dispatchId":"ctx_fake'$RANDOM'","taskId":"task_fake","state":"ready","stage":"input_accepted","turnStart":"observed","launch":{"requested":{},"effective":{"agent":"claude","model":"haiku","effort":null}},"worker":{"agentTerminalHandle":"term_fake"}}}'; fi ;;
  worker-show) echo '{"ok":true,"result":{"dispatch":{"status":"completed"},"worker":{"agentTerminalHandle":"term_shown"}}}' ;;
  worker-release)
    if [ -n "${ORCA_FAKE_REJECT_RELEASE:-}" ]; then echo '{"ok":false,"error":{"code":"dispatch_inactive","message":"ready; only settled can release"}}'; exit 1; fi
    echo '{"ok":true,"result":{"state":"released"}}' ;;
  worker-stop) echo '{"ok":true,"result":{"state":"stopped"}}' ;;
esac
FAKE
chmod +x "$T/orca"; export ORCA_BIN="$T/orca" ORCA_FAKE_LOG="$T/orca.log" ORCA_ROOM_RUNTIME="$T/rt"; : > "$ORCA_FAKE_LOG"
R="$SRC/scripts/room-run.sh"

# Repo nghiệp vụ tạm (id sandbox có gates trong rooms/software-dev/gates/sandbox.yaml)
mkdir -p "$T/repo" && cd "$T/repo" && git init -q -b main && git config user.email t@t && git config user.name t
printf 'def add(a, b):\n    return a + b\n' > calc.py
printf 'import unittest\nfrom calc import add\nclass T(unittest.TestCase):\n    def test_add(self):\n        self.assertEqual(add(2, 3), 5)\n' > test_calc.py
git add -A && git commit -qm base && BASE=$(git rev-parse HEAD)
printf 'AC-01 | add returns sum | script | unittest test_add\nAC-02 | bool rejected | evidence | runtime\n' > "$T/ac.txt"
cd "$SRC"

# 1. dry-run start không ghi gì
rm -rf "$T/rt"; "$R" start k1 --repo sandbox="$T/repo" --request "r" --ac "$T/ac.txt" >/dev/null 2>&1; nchk "1 dry-run start không ghi ledger" test -e "$T/rt/ledger/k1.json"
# 2. start --apply cần rooms/ đã commit: kiểm trạng thái pin
if [ -z "$(git -C "$SRC" status --porcelain -- rooms/software-dev)" ]; then
  "$R" start k1 --repo sandbox="$T/repo" --request "Cộng hai số" --ac "$T/ac.txt" --apply >/dev/null 2>&1
  chk "2 start --apply tạo ledger" test -s "$T/rt/ledger/k1.json"
  chk "3 snapshot pin có agents/ và room.yaml" test -f "$T/rt/rooms/k1/rooms/software-dev/agents/evaluator.md"
  chk "4 ledger ghi room_sha và run_id" python3 -c "import json,sys;d=json.load(open('$T/rt/ledger/k1.json'));assert len(d['room_sha'])==40 and d['run_id'].startswith('run_')"
else
  ok "2-4 start --apply (BỎ QUA: rooms/ chưa commit — commit trước khi chạy test)" 0
fi
# 5. repo thiếu gates bị từ chối
mkdir -p "$T/other" && git -C "$T/other" init -q && git -C "$T/other" -c user.email=t@t -c user.name=t commit -q --allow-empty -m x
nchk "5 repo không có gates bị từ chối" "$R" start k9 --repo other="$T/other" --request r --ac "$T/ac.txt"

# 6-7. dispatch dry-run: haiku không có --effort; generator có --effort medium
printf 'spec\n' > "$T/spec.md"
"$R" dispatch k1 evaluator --worktree "$T/repo" --spec "$T/spec.md" > "$T/d-eval.txt" 2>&1
nchk "6 evaluator (haiku) dry-run không có --effort" grep -q -- "--effort" "$T/d-eval.txt"
"$R" dispatch k1 generator --worktree "$T/repo" --spec "$T/spec.md" > "$T/d-gen.txt" 2>&1
chk "7 generator dry-run có --effort medium" grep -q -- "medium" "$T/d-gen.txt"

# 8. gates: tất cả PASS trên HEAD đúng
cd "$T/repo" && printf 'def add(a, b):\n    if isinstance(a, bool) or isinstance(b, bool): raise TypeError("numbers only")\n    return a + b\n' > calc.py && git commit -qam "add guard" && GOOD=$(git rev-parse HEAD); cd "$SRC"
chk "8 gates PASS khi scope và test đạt" "$R" gates k1 sandbox --sha "$GOOD"
# 9. gates FAIL khi file ngoài scope
cd "$T/repo" && echo "x" > secret.txt && git add secret.txt && git commit -qm "out of scope" && BAD=$(git rev-parse HEAD); cd "$SRC"
nchk "9 gates FAIL khi đổi file ngoài scope" "$R" gates k1 sandbox --sha "$BAD"

# 10. verdict PASS hợp lệ khi gate PASS trên đúng sha (dùng GOOD: ghi lại gate cho GOOD)
cd "$T/repo" && git reset -q --hard "$GOOD" && cd "$SRC" && "$R" gates k1 sandbox --sha "$GOOD" >/dev/null 2>&1
printf 'PASS\nhead_sha: %s\nAC-01 | PASS | evidence: "def add(a, b):"\nAC-02 | PASS | evidence: "raise TypeError"\n' "$GOOD" > "$T/v-pass.txt"
chk "10 verdict PASS hợp lệ được chấp nhận" "$R" verdict k1 "$T/v-pass.txt"
# 11. verdict PASS mà có AC không PASS → không được PASS
printf 'PASS\nhead_sha: %s\nAC-01 | PASS | evidence: "def add(a, b):"\nAC-02 | FAIL | evidence: "x"\n' "$GOOD" > "$T/v-bad.txt"
"$R" verdict k1 "$T/v-bad.txt" > "$T/vb.json" 2>&1
nchk "11 PASS với AC FAIL bị hạ cấp" grep -q '"verdict": "PASS"' "$T/vb.json"
# 12. verdict PASS trên sha không có gate đạt → hạ NEEDS_REVIEW
printf 'PASS\nhead_sha: %s\nAC-01 | PASS | evidence: "a"\nAC-02 | PASS | evidence: "b"\n' "$BAD" > "$T/v-nogate.txt"
"$R" verdict k1 "$T/v-nogate.txt" > "$T/vn.json" 2>&1
chk "12 PASS không có gate đạt bị hạ NEEDS_REVIEW" grep -q '"verdict": "NEEDS_REVIEW"' "$T/vn.json"
# 12b. evidence có dấu ngoặc kép bên trong vẫn được phân tích đúng (AC không bị coi là thiếu)
printf 'PASS\nhead_sha: %s\nAC-01 | PASS | evidence: "def add(a, b):" | ok\nAC-02 | PASS | evidence: "raise TypeError("numbers only")" | ok\n' "$GOOD" > "$T/v-quote.txt"
"$R" verdict k1 "$T/v-quote.txt" > "$T/vq.json" 2>&1
chk "12b evidence có dấu nháy kép vẫn đủ AC" grep -q '"verdict": "PASS"' "$T/vq.json"
# 13. verdict định dạng sai bị từ chối
printf 'OK\nhead_sha: %s\n' "$GOOD" > "$T/v-fmt.txt"
nchk "13 verdict sai định dạng bị từ chối" "$R" verdict k1 "$T/v-fmt.txt"

# 14-15. giới hạn phiên: tối đa 3 phiên running; planner tối đa 2 lượt
"$R" dispatch k1 planner --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1; "$R" dispatch k1 planner --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
nchk "14 planner không quá 1+1 lượt" "$R" dispatch k1 planner --worktree "$T/repo" --spec "$T/spec.md" --apply
PD1=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k1.json'))['sessions'] if s['role']=='planner'][0]['dispatch_id'])")
"$R" ac-sync k1 --planner-dispatch "$PD1" --file "$T/ac.txt" >/dev/null 2>&1
"$R" dispatch k1 generator --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
nchk "15 không vượt max_active_sessions=3" "$R" dispatch k1 evaluator --worktree "$T/repo" --spec "$T/spec.md" --apply

# 16. session settled + release (apply) cập nhật trạng thái
DID=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k1.json'))['sessions'] if s['role']=='generator'][0]['dispatch_id'])")
"$R" session k1 "$DID" --state settled >/dev/null 2>&1; "$R" release k1 "$DID" --apply >/dev/null 2>&1
chk "16 release cập nhật ledger = released" python3 -c "import json;d=json.load(open('$T/rt/ledger/k1.json'));assert [s for s in d['sessions'] if s['dispatch_id']=='$DID'][0]['state']=='released'"
# 17. reuse thất bại được ghi nhận (fake orca từ chối terminal term_bad)
python3 - "$T/rt/ledger/k1.json" <<'PY'
import json,sys
p=sys.argv[1]; d=json.load(open(p))
d["sessions"].append({"session_id":"k1/generator/999","role":"generator","dispatch_id":"ctx_bad","terminal":"term_bad","state":"settled"})
json.dump(d,open(p,"w"))
PY
"$R" reuse k1 ctx_bad --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
chk "17 reuse thất bại được ghi vào reuse_attempts" python3 -c "import json;d=json.load(open('$T/rt/ledger/k1.json'));assert d['reuse_attempts'] and d['reuse_attempts'][-1]['ok'] is False"
# 18. pack evaluator không vượt giới hạn byte và có trạng thái gate
"$R" pack k1 evaluator --sha "$GOOD" > "$T/pack.out" 2>/dev/null
chk "18 pack evaluator có trạng thái gate và AC" grep -q "gate (" "$(cat "$T/pack.out")"
# 19. pack planner không chứa nội dung file (chỉ đường dẫn)
"$R" pack k1 planner > "$T/pp.out" 2>/dev/null
nchk "19 pack planner không nhúng nội dung source" grep -q "def add" "$(cat "$T/pp.out")"
# 20. start từ chối key sai định dạng và tier T0
nchk "20 key sai định dạng bị từ chối" "$R" start "Bad_Key" --repo sandbox="$T/repo" --request r --ac "$T/ac.txt" --apply

# 21-22. vòng sửa: T1 tối đa 2 vòng; vòng thứ 3 bị từ chối
"$R" start k2 --repo sandbox="$T/repo" --request "r2" --ac "$T/ac.txt" --apply >/dev/null 2>&1
"$R" fix k2 --reason "gate G-test FAIL" >/dev/null 2>&1; "$R" fix k2 --reason "evaluator NEEDS_WORK" >/dev/null 2>&1
chk "21 vòng sửa thứ 2 được ghi" python3 -c "import json;assert json.load(open('$T/rt/ledger/k2.json'))['fix_rounds']==2"
nchk "22 vòng sửa thứ 3 bị từ chối (T1 max 2)" "$R" fix k2 --reason x

# 23. evaluator không vượt evaluator_runs_max=3 (mỗi lượt settle trước khi lượt sau)
for i in 1 2 3; do
  "$R" dispatch k2 evaluator --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
  D=$(python3 -c "import json;print(json.load(open('$T/rt/ledger/k2.json'))['sessions'][-1]['dispatch_id'])")
  "$R" session k2 "$D" --state settled >/dev/null 2>&1
done
nchk "23 evaluator không vượt evaluator_runs_max=3" "$R" dispatch k2 evaluator --worktree "$T/repo" --spec "$T/spec.md" --apply

# 24-25. gate FAIL khi test đỏ (scope đúng): exit != 0 và ghi ok=false
cd "$T/repo" && git reset -q --hard "$GOOD" && printf 'def add(a, b):\n    return a - b\n' > calc.py && git commit -qam "broken" && BROKEN=$(git rev-parse HEAD); cd "$SRC"
nchk "24 gate G-test FAIL khi test đỏ (exit != 0)" "$R" gates k2 sandbox --sha "$BROKEN"
chk "25 gate FAIL được ghi vào ledger với ok=false" python3 -c "import json;d=json.load(open('$T/rt/ledger/k2.json'));assert d['gates'][-1]['ok'] is False and d['gates'][-1]['sha']=='$BROKEN'"

# 26-27. gián đoạn và phục hồi: phiên interrupted không chiếm slot, dispatch lại được, ledger giữ phiên cũ
"$R" dispatch k2 planner --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
PD2=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k2.json'))['sessions'] if s['role']=='planner'][0]['dispatch_id'])")
"$R" ac-sync k2 --planner-dispatch "$PD2" --file "$T/ac.txt" >/dev/null 2>&1
"$R" session k2 "$PD2" --state settled >/dev/null 2>&1
"$R" dispatch k2 generator --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
GD=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k2.json'))['sessions'] if s['role']=='generator'][-1]['dispatch_id'])")
"$R" session k2 "$GD" --state interrupted >/dev/null 2>&1
chk "26 phiên interrupted không chiếm slot; dispatch lại được" "$R" dispatch k2 generator --worktree "$T/repo" --spec "$T/spec.md" --apply
chk "27 ledger giữ phiên interrupted" python3 -c "import json;d=json.load(open('$T/rt/ledger/k2.json'));assert any(s['state']=='interrupted' and s['dispatch_id']=='$GD' for s in d['sessions'])"

# 28. terminal lấy từ worker-show khi worker-start không trả handle
ORCA_FAKE_NOHANDLE=1 "$R" dispatch k2 generator --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
chk "28 terminal lấy từ worker-show" python3 -c "import json;d=json.load(open('$T/rt/ledger/k2.json'));assert d['sessions'][-1]['terminal']=='term_shown'"

# 29. không ghi đè trạng thái đã kết thúc (settled -> interrupted bị từ chối)
SD=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k2.json'))['sessions'] if s['state']=='settled'][0]['dispatch_id'])")
nchk "29 không ghi đè phiên settled thành interrupted" "$R" session k2 "$SD" --state interrupted

# 30. Orca từ chối release (worker đang chạy) => ledger KHÔNG ghi released
"$R" dispatch k2 generator --worktree "$T/repo" --spec "$T/spec.md" --apply >/dev/null 2>&1
RD=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k2.json'))['sessions'] if s['role']=='generator'][-1]['dispatch_id'])")
ORCA_FAKE_REJECT_RELEASE=1 nchk "30a release bị Orca từ chối thì lệnh thất bại" "$R" release k2 "$RD" --apply
chk "30b ledger vẫn running khi Orca từ chối release" python3 -c "import json;d=json.load(open('$T/rt/ledger/k2.json'));assert [s for s in d['sessions'] if s['dispatch_id']=='$RD'][0]['state']=='running'"

# 31. stop --apply: Orca xác nhận => ledger interrupted
"$R" stop k2 "$RD" --apply >/dev/null 2>&1
chk "31 stop xác nhận => ledger interrupted" python3 -c "import json;d=json.load(open('$T/rt/ledger/k2.json'));assert [s for s in d['sessions'] if s['dispatch_id']=='$RD'][0]['state']=='interrupted'"

# 32. bằng chứng không trích được từ pack/diff => PASS bị hạ NEEDS_REVIEW
printf 'PASS\nhead_sha: %s\nAC-01 | PASS | evidence: "dòng không tồn tại trong pack" | x\nAC-02 | PASS | evidence: "raise TypeError("numbers only")" | ok\n' "$GOOD" > "$T/v-ungr.txt"
"$R" verdict k1 "$T/v-ungr.txt" > "$T/vu.json" 2>&1
chk "32 evidence không trích được => NEEDS_REVIEW" grep -q '"verdict": "NEEDS_REVIEW"' "$T/vu.json"

# 33. Generator bị từ chối khi chưa đồng bộ AC từ Planner
"$R" start k3 --repo sandbox="$T/repo" --request "r3" --ac "$T/ac.txt" --apply >/dev/null 2>&1
nchk "33 generator bị từ chối khi chưa ac-sync" "$R" dispatch k3 generator --worktree "$T/repo" --spec "$T/spec.md" --apply

# 34. ac-sync từ chối khi planner_dispatch không thuộc task
nchk "34 ac-sync từ chối planner_dispatch lạ" "$R" ac-sync k3 --planner-dispatch ctx_unknown --file "$T/ac.txt"

# 35. confirm: Generator hoàn thành (status completed + commit sạch đúng scope) => ghi completion
GL=$(python3 -c "import json;print([s for s in json.load(open('$T/rt/ledger/k2.json'))['sessions'] if s['role']=='generator'][-1]['dispatch_id'])")
chk "35 confirm Generator hoàn thành ghi completion" "$R" confirm k2 sandbox "$GL"
chk "35b completion được ghi vào ledger" python3 -c "import json;d=json.load(open('$T/rt/ledger/k2.json'));assert d['completions'][-1]['confirmed'] is True"

# 36. confirm từ chối khi sha báo cáo không khớp HEAD thật
nchk "36 confirm từ chối khi sha không khớp" "$R" confirm k2 sandbox "$GL" --expect-sha deadbeef

# 37-39. khuôn dispatch: render từ snapshot đã pin, không còn placeholder, lấy log gate đúng
"$R" start k4 --repo sandbox="$T/repo" --request "Yêu cầu render" --ac "$T/ac.txt" --apply >/dev/null 2>&1
printf 'FAILED (failures=1): TypeError not raised\n' > "$T/gatelog.txt"
EV=$("$R" render k4 dispatch-evaluator --sha "$GOOD" --pack "$T/pack.out" 2>/dev/null)
chk "37 render evaluator có head_sha và không còn placeholder" grep -q "head_sha" "$EV"
nchk "37b không còn {{ trong khuôn đã render" grep -q "{{" "$EV"
FX=$("$R" render k4 dispatch-generator-fix --sha "$GOOD" --failed-gate G-test --gate-log "$T/gatelog.txt" --spec "$T/spec.md" 2>/dev/null)
chk "38 render fix đưa đúng log gate vào spec" grep -q "TypeError not raised" "$FX"
nchk "39 khuôn không tồn tại bị từ chối" "$R" render k4 khong-co-khuon

echo; echo "room-run tests: $pass PASS, $fail FAIL"
[ "$fail" -eq 0 ]
