#!/usr/bin/env ruby
# Read-only: kiểm tra organization.yaml, departments.yaml, model-routing.yaml (chỉ đọc file, không gọi Orca).
#   check-org.rb [--config DIR]     DIR mặc định = <repo>/config
# In mỗi vấn đề một dòng "ORG <CODE> <chi tiết>"; "ORGWARN ..." là cảnh báo (không làm fail).
# Exit 0 = không có vấn đề; 1 = có vấn đề; 2 = lỗi sử dụng/đọc file.
require "yaml"
require "date"

dir = File.expand_path("../config", __dir__)
args = ARGV.dup
while (a = args.shift)
  if a == "--config" then dir = File.expand_path(args.shift.to_s)
  else warn "usage: #{$0} [--config DIR]"; exit 2 end
end

def load(dir, name)
  YAML.safe_load_file(File.join(dir, name), permitted_classes: [Date])
rescue StandardError => e
  warn "ORG READ #{name}: #{e.message}"; exit 2
end

org  = load(dir, "organization.yaml")
dep  = load(dir, "departments.yaml")
mr   = load(dir, "model-routing.yaml")
repo = load(dir, "repositories.yaml")
reg  = load(dir, "skill-registry.yaml")

bad = 0
err  = ->(code, msg) { puts "ORG #{code} #{msg}"; bad += 1 }
warn_ = ->(code, msg) { puts "ORGWARN #{code} #{msg}" }

REQUIRED_ROLES = %w[project_director department_lead technical_advisor verifier worker reporting_worker].freeze
MODEL_ROLES    = %w[project_director department_lead technical_advisor verifier reporting_worker].freeze
SIGNOFF        = %w[worker_result lead_confirmed verifier owner].freeze

# ---- model-routing ----
defaults = mr["defaults"].is_a?(Hash) ? mr["defaults"] : {}
policy   = mr["policy"].is_a?(Hash) ? mr["policy"] : {}
forbid   = Array(policy["forbid_models"]).map { |m| m.to_s.downcase }
efforts  = Array(policy["valid_efforts"])
err.("ROUTING_EFFORTS", "policy.valid_efforts thiếu") if efforts.empty?
MODEL_ROLES.each { |r| err.("ROUTING_MISSING_ROLE", "defaults.#{r}") unless defaults[r].is_a?(Hash) }
defaults.each do |role, d|
  next unless d.is_a?(Hash)
  err.("ROUTING_AGENT", "#{role}: thiếu agent") if d["agent"].to_s.empty?
  m = d["model"]
  err.("ROUTING_FORBIDDEN_MODEL", "#{role}: model #{m.inspect} bị cấm mặc định (policy.forbid_models)") if m && forbid.include?(m.to_s.downcase)
  err.("ROUTING_EFFORT_NO_MODEL", "#{role}: effort cần đi kèm model (Orca: --effort yêu cầu --model)") if d["effort"] && m.nil?
  err.("ROUTING_BAD_EFFORT", "#{role}: effort #{d["effort"].inspect} không hợp lệ") if d["effort"] && !efforts.include?(d["effort"].to_s)
end
w = mr["workers"].is_a?(Hash) ? mr["workers"] : {}
cat = w["catalog"].is_a?(Hash) ? w["catalog"] : {}
rot = Array(w["rotation"])
err.("ROUTING_ROTATION_EMPTY", "workers.rotation rỗng") if rot.empty?
err.("ROUTING_CURSOR_FIRST", "rotation[0] phải là cursor (worker ưu tiên đầu tiên), hiện #{rot.first.inspect}") unless rot.first == "cursor"
rot.each do |a|
  err.("ROUTING_ROTATION_UNKNOWN", "rotation #{a}: không có trong catalog") unless cat[a]
  err.("ROUTING_ROTATION_UNDISPATCHABLE", "rotation #{a}: dispatchable=false (không dispatch có giám sát được)") if cat[a].is_a?(Hash) && cat[a]["dispatchable"] != true
end
Array(w["fallback_chain"]).each { |a| err.("ROUTING_FALLBACK_UNKNOWN", "fallback #{a}: không có trong catalog") unless cat[a] }
err.("ROUTING_FREEBUFF", "freebuff phải dispatchable=false") if cat["freebuff"].is_a?(Hash) && cat["freebuff"]["dispatchable"] == true
wm = w["models"].is_a?(Hash) ? w["models"] : {}
wm.each do |k, m|
  next err.("ROUTING_MODEL_ENTRY", "workers.models.#{k} không phải object") unless m.is_a?(Hash)
  err.("ROUTING_MODEL_AGENT", "workers.models.#{k}: agent #{m["agent"].inspect} không có trong catalog") unless m["agent"] == "claude" || cat[m["agent"]]
  err.("ROUTING_MODEL_ID", "workers.models.#{k}: thiếu model") if m["model"].to_s.empty?
  err.("ROUTING_FORBIDDEN_MODEL", "workers.models.#{k}: model #{m["model"].inspect} bị cấm") if forbid.include?(m["model"].to_s.downcase)
  me = m["max_effort"]
  err.("ROUTING_BAD_EFFORT", "workers.models.#{k}: max_effort #{me.inspect} không hợp lệ") if me && !efforts.include?(me.to_s)
end
sel = mr["selection"].is_a?(Hash) ? mr["selection"] : {}
(Array(sel["order"]) + Array(sel["cheap_models"])).uniq.each { |k| err.("ROUTING_SELECTION_UNKNOWN", "selection tham chiếu #{k} không có trong workers.models") unless wm[k] }
Array(mr["overrides"]).each_with_index do |o, i|
  next err.("ROUTING_OVERRIDE", "overrides[#{i}] không phải object") unless o.is_a?(Hash)
  %w[scope role reason approved_by].each { |k| err.("ROUTING_OVERRIDE_FIELD", "overrides[#{i}] thiếu #{k}") if o[k].to_s.empty? }
end

# ---- organization ----
roles = org["roles"].is_a?(Hash) ? org["roles"] : {}
maxd = org.dig("orchestration", "max_depth")
err.("ORG_MAX_DEPTH", "orchestration.max_depth=#{maxd.inspect}: phải là số nguyên 1..2 (không tạo depth 3)") unless maxd.is_a?(Integer) && maxd.between?(1, 2)
REQUIRED_ROLES.each { |r| err.("ORG_MISSING_ROLE", r) unless roles[r].is_a?(Hash) }
roles.each do |rid, r|
  next unless r.is_a?(Hash)
  d = r["depth"]
  err.("ORG_DEPTH", "#{rid}: depth #{d.inspect} ngoài 0..#{maxd.inspect}") unless d.is_a?(Integer) && d >= 0 && (!maxd.is_a?(Integer) || d <= maxd)
  sb = r["spawned_by"]
  err.("ORG_SPAWNED_BY", "#{rid}: spawned_by #{sb.inspect} không tồn tại") unless sb == "user" || roles.key?(sb.to_s)
  if sb != "user" && roles[sb.to_s].is_a?(Hash) && d.is_a?(Integer) && roles[sb.to_s]["depth"].is_a?(Integer)
    err.("ORG_DEPTH_ORDER", "#{rid}: depth #{d} phải lớn hơn depth của #{sb} (#{roles[sb.to_s]["depth"]})") unless d > roles[sb.to_s]["depth"] || (rid == "reporting_worker" && d >= roles[sb.to_s]["depth"])
  end
  mrole = r["model_role"]
  err.("ORG_MODEL_ROLE", "#{rid}: model_role #{mrole} không có trong model-routing defaults") if mrole && !defaults.key?(mrole.to_s)
  err.("ORG_SOURCE_EDIT", "#{rid}: chỉ worker được may_edit_source") if r["may_edit_source"] == true && rid != "worker"
  err.("ORG_WORKER_EDIT", "worker phải may_edit_source=true") if rid == "worker" && r["may_edit_source"] != true
  err.("ORG_APPROVE", "#{rid}: không vai agent nào được may_approve (chỉ user duyệt)") if r["may_approve"] == true
end
err.("ORG_SIGNOFF", "signoff_levels phải đúng #{SIGNOFF.inspect}") unless org["signoff_levels"] == SIGNOFF
%w[INTAKE PLANNING PLAN_REVIEW APPROVED IMPLEMENTING DEPT_REVIEW VERIFYING ACCEPTANCE DONE].each { |s| err.("ORG_STATE", "project_states thiếu #{s}") unless Array(org["project_states"]).include?(s) }
err.("ORG_GATES", "approval_gates phải gồm plan, change, acceptance") unless %w[plan change acceptance].all? { |g| Array(org["approval_gates"]).include?(g) }

# ---- departments ----
repos = Array(repo["repositories"]).map { |x| [x["id"], x] }.to_h
skills = Array(reg["skills"]).map { |k| [k["repo"], k["id"]] }
dd = dep["defaults"].is_a?(Hash) ? dep["defaults"] : {}
depts = Array(dep["departments"])
ids = depts.map { |x| x["id"] }
ids.group_by { |i| i }.select { |_, v| v.size > 1 }.each_key { |k| err.("DEPT_DUPID", k) }
dispatchable = cat.select { |_, v| v.is_a?(Hash) && v["dispatchable"] == true }.keys
covered = []
depts.each do |x|
  id = x["id"].to_s
  m = dd.merge(x)
  err.("DEPT_ID", "id thiếu hoặc sai định dạng: #{id.inspect}") unless id =~ /\A[a-z0-9]+(-[a-z0-9]+)*\z/
  rs = Array(x["repos"])
  err.("DEPT_NO_REPO", "#{id}: repos rỗng") if rs.empty?
  rs.each do |rid|
    r = repos[rid]
    if r.nil? then err.("DEPT_UNKNOWN_REPO", "#{id}: repo #{rid} không có trong repositories.yaml"); next end
    covered << rid
    err.("DEPT_MANAGER_REPO", "#{id}: repo #{rid} (kind #{r["kind"]}) không phải repo nghiệp vụ") if %w[manager workspace].include?(r["kind"])
  end
  st = x["status"].to_s
  err.("DEPT_STATUS", "#{id}: status #{st.inspect} (active|needs-confirmation|inactive)") unless %w[active needs-confirmation inactive].include?(st)
  if st == "active"
    rs.each { |rid| r = repos[rid]; err.("DEPT_ACTIVE_UNVERIFIED", "#{id}: active nhưng repo #{rid} có status #{r["status"].inspect} (cần verified)") if r && r["status"] != "verified" }
  end
  Array(x["skills"]).each do |s|
    pair = s.is_a?(Hash) ? [s["repo"], s["id"]] : [nil, s]
    err.("DEPT_UNKNOWN_SKILL", "#{id}: skill #{pair.inspect} không có trong skill-registry") unless skills.include?(pair)
    err.("DEPT_SKILL_REPO", "#{id}: skill #{pair.inspect} không thuộc repo của phòng") if pair[0] && !rs.include?(pair[0])
  end
  %w[scope spec_plan_process test_process].each { |k| err.("DEPT_FIELD", "#{id}: thiếu #{k}") if m[k].to_s.strip.empty? }
  err.("DEPT_FIELD", "#{id}: thiếu handoff_conditions") if Array(m["handoff_conditions"]).empty?
  Array(m["allowed_workers"]).each { |a| err.("DEPT_WORKER", "#{id}: allowed_workers #{a} không dispatch được (catalog)") unless dispatchable.include?(a) }
  err.("DEPT_WORKER", "#{id}: allowed_workers rỗng") if Array(m["allowed_workers"]).empty?
end
repos.each do |rid, r|
  next if %w[manager workspace].include?(r["kind"]) || covered.include?(rid)
  warn_.("DEPT_UNCOVERED", "repo #{rid} chưa thuộc phòng nào")
end

puts "orgcheck: roles=#{roles.size} departments=#{depts.size} overrides=#{Array(mr["overrides"]).size} problems=#{bad}"
exit(bad.zero? ? 0 : 1)
