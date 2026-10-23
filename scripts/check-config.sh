#!/usr/bin/env bash
# Read-only: kiểm tra YAML, baseRef/status, repo resolve qua Orca, skill path tồn tại,
# rule lỗi thời (mặc định develop/main), cấu hình tổ chức (check-org.rb) và guard hooks.
set -euo pipefail
cd "$(dirname "$0")/.."
ruby -ryaml -rjson -rdate -e '
L=->(f){YAML.safe_load_file(f,permitted_classes:[Date])}
r=L.("config/repositories.yaml"); s=L.("config/skill-registry.yaml")
paths=JSON.parse(`orca repo list --json`)["result"]["repos"].map{|x|[x["displayName"],x["path"]]}.to_h
ids=r["repositories"].map{|x|[x["id"],x]}.to_h
bad=0
r["repositories"].each{|x|
  (puts "NOREPO #{x["name"]}";bad+=1) unless paths[x["name"]]
  (puts "BADREF #{x["id"]}: thiếu baseRef";bad+=1) if x["baseRef"].to_s.empty?
  (puts "BADSTATUS #{x["id"]}: #{x["status"].inspect}";bad+=1) unless %w[verified needs-confirmation].include?(x["status"])
  (puts "LEGACY #{x["id"]}: còn base_branch";bad+=1) if x.key?("base_branch")}
(d=ids.keys.group_by{|i|i}.select{|_,v|v.size>1}).each{|k,_|puts "DUPID #{k}";bad+=1}
# Rule lỗi thời: mặc định/fallback develop-main ngoài config (task record cũ được bỏ qua).
stale=/fallback[^\n]{0,20}origin\/main|ưu tiên `?origin\/develop|origin\/develop hoặc origin\/main|newest origin\/develop|Dùng `origin\/develop` nếu/i
(%w[CLAUDE.md AGENTS.md .cursor/rules/orca-manager.mdc docs/LEADER_PLAYBOOK.md docs/ORCA_MANAGER_GUIDE.md docs/tasks/README.md docs/tasks/TEMPLATE.md docs/tasks/HANDOFF_TEMPLATE.md]).each{|f|
  File.readlines(f).each_with_index{|l,i| (puts "STALE #{f}:#{i+1}: #{l.strip[0,80]}";bad+=1) if l=~stale}}
s["skills"].each{|k|
  x=ids[k["repo"]] or (puts "UNKNOWN repo #{k["repo"]}";bad+=1;next)
  base=paths[x["name"]] or next
  ([k["path"]]+(k["also_at"]||[])).each{|p| (puts "MISSING #{k["repo"]}:#{p}";bad+=1) unless File.exist?(File.join(base,p))}}
# Tổ chức: organization/departments/model-routing (scripts/check-org.rb, chỉ đọc file)
oc=`ruby scripts/check-org.rb 2>&1`
oc.lines.reject{|l|l.start_with?("orgcheck:")}.each{|l| puts l.strip}
bad+=oc.lines.count{|l|l.start_with?("ORG ")}
(puts "ORG check-org.rb không chạy được";bad+=1) unless $?.exitstatus<=1
# Ownership registry + xung đột claim giữa các feature (ownership.rb)
vo=`ruby scripts/ownership.rb validate 2>&1`; puts vo unless vo.empty?
bad+=vo.lines.count{|l|l.start_with?("OWNERS")}
co=`ruby scripts/ownership.rb conflicts 2>&1`
co.lines.each{|l| puts "OWNERSHIP "+l.strip; bad+=1 if l.start_with?("ERROR")}
# Guard hooks: không dùng core.hooksPath (path tuyệt đối sẽ mất hiệu lực khi di chuyển repo); stub nằm ở common-dir/hooks.
hp=`git config --get core.hooksPath`.strip
(puts "HOOKS core.hooksPath=#{hp.inspect} còn đặt; chạy scripts/install-hooks.sh";bad+=1) unless hp.empty?
`git worktree list --porcelain`.lines.grep(/\Aworktree /).map{|l|l.sub("worktree ","").strip}.each{|w|
  hd=`git -C "#{w}" rev-parse --path-format=absolute --git-path hooks`.strip
  %w[pre-commit pre-merge-commit commit-msg].each{|h| f=File.join(hd,h)
    (puts "HOOKFILE #{w}: thiếu guard #{h}";bad+=1) unless File.executable?(f) && File.read(f).include?("orca-manager-guard")}}
# Worker Isolation: main không được có thay đổi lạ (dấu hiệu worker ghi thẳng vào main)
dirty=`git status --porcelain`.lines.map(&:strip).reject{|l|l=~/\A\?\? \.serena\//}
dirty.each{|l| puts "WARN main có thay đổi chưa commit: #{l} (nếu do worker: vi phạm Worker Isolation, báo user)"}
puts "repos=#{r["repositories"].size} skills=#{s["skills"].size} problems=#{bad}"
exit(bad.zero? ? 0 : 1)'
