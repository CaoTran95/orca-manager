#!/usr/bin/env bash
# Kiểm thử scripts/check-org.rb trên bản sao cấu hình tạm bị làm hỏng có chủ đích. Không chạm config thật, không gọi Orca.
# Dùng: scripts/test-config.sh   (exit 0 = mọi case đạt)
set -uo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
pass=0; fail=0
ok(){ echo "[PASS] $1"; pass=$((pass+1)); }
ko(){ echo "[FAIL] $1"; fail=$((fail+1)); }

# mutate <file> <ruby code với biến d = nội dung YAML>  -> tạo thư mục cấu hình $tmp/cfg từ config thật
mutate(){
  rm -rf "$tmp/cfg"; cp -R config "$tmp/cfg"
  MFILE="$tmp/cfg/$1" MCODE="$2" ruby -ryaml -rdate -e '
    d=YAML.safe_load_file(ENV["MFILE"],permitted_classes:[Date]); eval(ENV["MCODE"]); File.write(ENV["MFILE"],d.to_yaml)'
}
# expect_fail <tên> <file> <code> <MÃ ORG mong đợi>
expect_fail(){
  mutate "$2" "$3"
  out=$(ruby scripts/check-org.rb --config "$tmp/cfg" 2>&1); rc=$?
  if [ $rc -eq 1 ] && printf '%s' "$out" | grep -q "ORG $4"; then ok "$1 -> $4"; else ko "$1 (rc=$rc, mong $4): $(printf '%s' "$out" | head -3 | tr '\n' ' ')"; fi
}
expect_pass(){
  mutate "$2" "$3"
  out=$(ruby scripts/check-org.rb --config "$tmp/cfg" 2>&1); rc=$?
  if [ $rc -eq 0 ]; then ok "$1"; else ko "$1 (rc=$rc): $(printf '%s' "$out" | head -3 | tr '\n' ' ')"; fi
}

out=$(ruby scripts/check-org.rb 2>&1); rc=$?
[ $rc -eq 0 ] && ok "cấu hình thật hợp lệ" || ko "cấu hình thật hợp lệ (rc=$rc): $out"

# ---- departments ----
expect_fail "phòng trỏ repo không tồn tại"      departments.yaml 'd["departments"][0]["repos"]=["khong-co"]' DEPT_UNKNOWN_REPO
expect_fail "phòng active nhưng repo chưa verified" departments.yaml 'x=d["departments"].find{|y|y["id"]=="commerce-cronjob-backend"}; x["status"]="active"' DEPT_ACTIVE_UNVERIFIED
expect_fail "skill không có trong registry"     departments.yaml 'd["departments"][0]["skills"]=[{"repo"=>"android-app","id"=>"khong-co"}]' DEPT_UNKNOWN_SKILL
expect_fail "skill thuộc repo khác"             departments.yaml 'd["departments"][1]["skills"]=[{"repo"=>"android-app","id"=>"r8-analyzer"}]' DEPT_SKILL_REPO
expect_fail "trùng id phòng"                    departments.yaml 'd["departments"][1]["id"]=d["departments"][0]["id"]' DEPT_DUPID
expect_fail "phòng dùng repo trụ sở"            departments.yaml 'd["departments"][0]["repos"]=["orca-manager"]' DEPT_MANAGER_REPO
expect_fail "status phòng sai"                  departments.yaml 'd["departments"][0]["status"]="ready"' DEPT_STATUS
expect_fail "worker cho phép là freebuff"       departments.yaml 'd["departments"][0]["allowed_workers"]=["freebuff"]' DEPT_WORKER
expect_fail "thiếu scope"                       departments.yaml 'd["departments"][0].delete("scope")' DEPT_FIELD
expect_pass "repo chưa có phòng chỉ cảnh báo"   departments.yaml 'd["departments"].delete_at(0)'

# ---- model-routing ----
expect_fail "opus ở defaults"                   model-routing.yaml 'd["defaults"]["department_lead"]["model"]="opus"' ROUTING_FORBIDDEN_MODEL
expect_fail "effort không có model"             model-routing.yaml 'd["defaults"]["verifier"]["model"]=nil' ROUTING_EFFORT_NO_MODEL
expect_fail "effort không hợp lệ"               model-routing.yaml 'd["defaults"]["verifier"]["effort"]="ultra"' ROUTING_BAD_EFFORT
expect_fail "thiếu role định tuyến"             model-routing.yaml 'd["defaults"].delete("verifier")' ROUTING_MISSING_ROLE
expect_fail "rotation không bắt đầu bằng cursor" model-routing.yaml 'd["workers"]["rotation"]=["codex","cursor"]' ROUTING_CURSOR_FIRST
expect_fail "rotation chứa agent không dispatch" model-routing.yaml 'd["workers"]["rotation"]=["cursor","freebuff"]' ROUTING_ROTATION_UNDISPATCHABLE
expect_fail "freebuff dispatchable"             model-routing.yaml 'd["workers"]["catalog"]["freebuff"]["dispatchable"]=true' ROUTING_FREEBUFF
expect_fail "override thiếu reason"             model-routing.yaml 'd["overrides"]=[{"scope"=>{"department"=>"android-app"},"role"=>"worker","approved_by"=>"user"}]' ROUTING_OVERRIDE_FIELD
expect_fail "model worker effort vượt thang"   model-routing.yaml 'd["workers"]["models"]["codex_terra"]["max_effort"]="ultra"' ROUTING_BAD_EFFORT
expect_fail "selection tham chiếu bậc lạ"      model-routing.yaml 'd["selection"]["order"]<<"ghost"' ROUTING_SELECTION_UNKNOWN
expect_fail "model worker là opus"             model-routing.yaml 'd["workers"]["models"]["haiku"]["model"]="opus"' ROUTING_FORBIDDEN_MODEL
expect_pass "haiku cho reporting_worker hợp lệ"  model-routing.yaml 'd["defaults"]["reporting_worker"]["model"]="haiku"'

# ---- organization ----
expect_fail "max_depth = 3"                     organization.yaml 'd["orchestration"]["max_depth"]=3' ORG_MAX_DEPTH
expect_fail "thiếu vai trò Lead"                organization.yaml 'd["roles"].delete("department_lead")' ORG_MISSING_ROLE
expect_fail "vai agent được duyệt"              organization.yaml 'd["roles"]["project_director"]["may_approve"]=true' ORG_APPROVE
expect_fail "Director được sửa source"          organization.yaml 'd["roles"]["project_director"]["may_edit_source"]=true' ORG_SOURCE_EDIT
expect_fail "worker không được sửa source"      organization.yaml 'd["roles"]["worker"]["may_edit_source"]=false' ORG_WORKER_EDIT
expect_fail "depth vượt max_depth"              organization.yaml 'd["roles"]["worker"]["depth"]=3' ORG_DEPTH
expect_fail "model_role không tồn tại"          organization.yaml 'd["roles"]["verifier"]["model_role"]="khong-co"' ORG_MODEL_ROLE
expect_fail "signoff_levels sai"                organization.yaml 'd["signoff_levels"]=["worker_result","owner"]' ORG_SIGNOFF
expect_fail "spawned_by không tồn tại"          organization.yaml 'd["roles"]["worker"]["spawned_by"]="khong-co"' ORG_SPAWNED_BY

echo "pass=$pass fail=$fail"
[ "$fail" -eq 0 ]
