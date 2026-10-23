# Project lifecycle — từ tiếp nhận đến nghiệm thu

Trạng thái: **DRAFT chờ duyệt** · Tất cả là đề xuất [P]; phần dựa trên cơ chế đã có ghi `[V#]`.
Ký hiệu giai đoạn A–H khớp yêu cầu gốc.

## 1. Đơn vị "Dự án" và workspace

- **Project ID** = kebab-case duy nhất (`^[a-z0-9]+(-[a-z0-9]+)*$`, ≤ 50 ký tự; trùng với `feature-key` cũ để tái dùng `feat/<id>` [V14]). `project-new.sh` kiểm trùng với `projects/*` ở main, mọi nhánh `project/*`/`feat/*`.
- **Workspace dự án** = linked worktree của Orca Manager, branch `project/<id>` từ `main`, display name `project · <id>`. Director chạy ở đây ⇒ nạp CLAUDE.md/AGENTS.md của chính worktree [V10]. Mỗi dự án một worktree ⇒ không lẫn context/task/worktree giữa dự án (nhiều dự án chạy đồng thời).
- **Worktree phòng** = `feat/<project-id>` ở từng repo của phòng, từ `baseRef verified` [rule hiện có]; tạo bởi `project-dept-add.sh` (tái dùng worktree có sẵn, không reset/xóa).
- Quyền ghi trong workspace dự án: chỉ `projects/<id>/**` (guard mở rộng [P]); chỉ Director commit.

### 1.1 Cấu trúc project record

```text
projects/<id>/
  PROJECT.md              # front matter: id, title, status, director, departments[], created, approvals{}
  requirements.md         # yêu cầu gốc (nguyên văn), phạm vi, ngoài phạm vi, acceptance criteria (AC-1..)
  plan.md                 # kế hoạch tổng hợp + hash các plan phòng (Director)
  departments/<dept>/
    planning-request.md   # Director → Lead
    plan.md               # CON TRỎ tới spec/plan thật nằm trong repo phòng theo harness phòng (path + commit SHA + hash) + tóm tắt gửi Director
    implementation-authorization.md
    signoff.md            # Lead xác nhận cấp phòng + bằng chứng
  contracts/<name>.md     # API/event schema, ownership, dependency (DRAFT→AGREED→FROZEN)
  decisions/DR-NNN.md     # Decision Record
  approvals/AP-NNN.md     # phê duyệt của user (gate)
  tasks/<TASK-ID>.md      # task record (mục 6)
  verification/VR-NNN.md  # báo cáo Verifier
  reports/final.md        # báo cáo cuối (Director)
  log.md                  # nhật ký thay đổi append-only: sự kiện, ID Run/Task/Dispatch, delivery đã xử lý
```

Mọi deliverable nằm trong repo (không chỉ scratchpad) [rule hiện có]. Sau nghiệm thu, `project-archive.sh` chép `projects/<id>/` vào `main` (một thư mục, không xung đột) và sinh `projects/INDEX.md`; `main` giữ **lịch sử**, nhánh `project/<id>` giữ **trạng thái sống**. Danh sách dự án đang chạy lấy từ `git worktree list` + `project-status.sh` (đọc-only), không có registry thứ hai để lệch [P].

## 2. Máy trạng thái dự án

```text
INTAKE → PLANNING → PLAN_REVIEW ──(user duyệt G1)──► APPROVED → IMPLEMENTING → DEPT_REVIEW → VERIFYING
   ▲          ▲          │ user yêu cầu sửa                         ▲   │ Lead không ký      │ FAIL (tối đa 2 vòng/phần)
   │          └──────────┘                                           └───┴───── sửa ◄─────────┤
                                                                                              │ PASS
                                                                                              ▼
                                                                              ACCEPTANCE ──(user nghiệm thu G3)──► DONE
Ngoại lệ ở bất kỳ trạng thái: BLOCKED · PAUSED · CANCELLED (user quyết); FAILED (quá 2 vòng sửa) ⇒ escalate user
```

Trạng thái task giữ từ vựng hiện có `TODO/READY/IN_PROGRESS/REVIEW/DONE/BLOCKED/FAILED/WAITING_APPROVAL` [V—AGENTS §6]; trạng thái *dự án* là tập mới ở trên.

| Chuyển | Ai được thực hiện | Điều kiện kiểm được |
| --- | --- | --- |
| INTAKE→PLANNING | Director | `requirements.md` đủ AC; danh sách phòng; worktree phòng sẵn sàng (`ready`) |
| PLANNING→PLAN_REVIEW | Director | Mọi Lead đã nộp `plan.md` + contract liên phòng `AGREED`, không còn mâu thuẫn mở |
| PLAN_REVIEW→APPROVED | **User** (G1) | `AP-NNN` loại `plan` có hash `plan.md` hiện tại |
| APPROVED→IMPLEMENTING | Director | Có AP khớp hash; Director gửi Implementation Authorization từng phòng |
| IMPLEMENTING→DEPT_REVIEW | Lead (từng phòng) | Mọi task worker `succeeded` |
| DEPT_REVIEW→VERIFYING | Director | Mọi phòng có `signoff.md` đạt |
| VERIFYING→ACCEPTANCE | Director | `VR` PASS gần nhất bao phủ mọi AC |
| ACCEPTANCE→DONE | **User** (G3) | `AP-NNN` loại `acceptance` |

## 3. Giai đoạn A–H

| GĐ | Nội dung | Chủ trì | Artefact / bằng chứng | Checkpoint |
| --- | --- | --- | --- | --- |
| **A** Tiếp nhận | User chạy `project-new.sh <id> --depts a,b` (hoặc nhờ HQ operator), mở Claude ở workspace; Director làm rõ yêu cầu, xác định phòng. Câu hỏi mở ghi vào `requirements.md` (không hỏi "chốt rồi giao" khi chưa cần — Request scope) | Director + user | `requirements.md`, `PROJECT.md` | User xác nhận phạm vi |
| **B** Phân tích & lập plan | Director dispatch Planning Request cho từng Lead; Lead đọc harness/AGENTS/skills phòng, đọc source, viết `plan.md` (tác động, spec, dependency, rủi ro, test, thứ tự). Có thể dùng worker **chỉ-đọc** cho research (Run của Lead) | Lead | `departments/<d>/plan.md` | Mỗi Lead `worker_done` + plan commit bởi Director |
| **C** Phối hợp liên phòng | Lead↔Lead thống nhất API/event/ownership → contract + DR. Mâu thuẫn không giải quyết trong 2 vòng ⇒ Director gọi Advisor (`department-protocol.md` §4) | Lead (+Advisor) | `contracts/*.md`, `decisions/*.md` | Không còn contract ở DRAFT/CONFLICT |
| **D** Phê duyệt kế hoạch | Director tổng hợp: phân tích, kế hoạch từng phòng, contracts, phụ thuộc, rủi ro, test, AC, thứ tự; trình user. User yêu cầu sửa ⇒ trả đúng Lead, quay PLANNING | Director → **User** | `plan.md` (tổng hợp), `AP` loại `plan` | **G1**: không implementation trước AP |
| **E** Triển khai | Director cấp Implementation Authorization; Lead chia task, dispatch Cursor/Codex; các phòng song song; dependency liên phòng theo contract đóng băng | Lead | task records, commit trong worktree phòng, báo cáo worker ≤ 15 dòng | Heartbeat/`worker_done`; blocker lên Director |
| **F** Kiểm tra cấp phòng | Lead tổ chức code review (worker khác loại với người implement), test, build, runtime test khi cần, security check, validation theo harness phòng. Không đạt ⇒ giao lại worker | Lead | `departments/<d>/signoff.md` (lệnh + kết quả thật) | Lead ký ⇒ bàn giao Director |
| **G** Kiểm định toàn dự án | Director dispatch Verifier (D1, độc lập): đối chiếu yêu cầu, deliverable, contract, bằng chứng, tương thích liên phòng | Verifier | `verification/VR-NNN.md` PASS/FAIL/BLOCKED | FAIL ⇒ Director trả đúng phòng; lặp tới khi AC xác minh |
| **H** Nghiệm thu | Director tổng hợp `reports/final.md` trình user | Director → **User** | `AP` loại `acceptance`, `final.md` | **G3**: chỉ khi user chấp nhận ⇒ DONE |

## 4. Quản lý nhiều dự án đồng thời

- Cách ly: workspace riêng, branch `feat/<id>` riêng ở mỗi repo, Run riêng (`R-dir`, `R-lead-*` có objective chứa ID), project record riêng. Khóa ghi duy nhất là *worktree* ⇒ quy tắc "một worktree một writer" vẫn đủ.
- Hai dự án cùng chạm một repo ⇒ hai worktree/branch khác nhau; xung đột chỉ xuất hiện ở lúc merge (do user duyệt như hiện nay).
- Memory của Claude dùng chung cho cả project Orca Manager (V10): không đặt trạng thái dự án vào memory; trạng thái chỉ ở project record.
- `project-status.sh` tổng hợp mọi dự án (đọc `PROJECT.md` từng worktree).

## 5. Gate và phê duyệt

| Gate | Khi nào | Bản ghi `AP-NNN` gồm |
| --- | --- | --- |
| G1 `plan` | Trước implementation | tham chiếu hash `plan.md`, danh sách contract đóng băng, **trích nguyên văn** lời duyệt của user, thời điểm |
| G2 `change` | Đổi contract/kiến trúc/phạm vi sau G1 | CR được duyệt, hash mới |
| G3 `acceptance` | Cuối dự án | tham chiếu VR PASS cuối + final.md |
| Gate sẵn có | push/merge, baseRef chưa verified, xóa/reset worktree, domain skill | giữ như `LEADER_PLAYBOOK` — `WAITING_APPROVAL` |

Chống tự phê duyệt (trung thực): không thể cấm tuyệt đối một agent ghi file. Biện pháp xếp lớp: (1) vai trò Director/Lead/Worker cấm ghi `approvals/`; chỉ `project-gate.sh` ghi AP; (2) script đòi gõ tên dự án/gate trên `/dev/tty` hoặc `--confirm` chỉ truyền sau khi user duyệt trong phiên — mẫu đã dùng ở `integrate-harness.sh` [V—scripts] nhưng hiệu lực khi user chạy qua `! cmd` chưa kiểm [U7]; (3) `guard-dispatch.sh --role worker` từ chối dispatch implementation nếu thiếu AP khớp hash; (4) Verifier phải kiểm AP có trích dẫn lời user và hash khớp, FAIL nếu không; (5) commit `approvals/` kèm Director nhưng dấu vết ở `log.md` + git. Kết quả là *phát hiện được* hơn là *không thể làm giả*.

## 6. Task record (bản ghi mỗi task)

Một file `projects/<id>/tasks/<TASK-ID>.md`, front matter YAML (mở rộng từ `docs/tasks/TEMPLATE.md`) + thân Markdown:

```yaml
project: <id>
department: <dept>
task_id: <TASK-ID>            # nội bộ, ví dụ CB-03
owner: <role>/<ten>           # lead của phòng
worker: {harness: cursor, agent_session: <terminal handle|null>}
orca: {run_id: , task_id: , dispatch_id: , session_id: }     # ghi NGAY khi có, không để "chưa dispatch" khi worker đã chạy
launch: {requested: {}, effective: {}}
base: {ref: origin/develop, commit_sha: }
worktree: /Users/android/orca/workspaces/...
status: TODO|READY|IN_PROGRESS|REVIEW|DONE|BLOCKED|FAILED|WAITING_APPROVAL
signoff: {worker_result: pending, lead_confirmed: pending, verifier: pending, owner: pending}
scope: [paths]                # phạm vi sửa
ownership: [paths]            # file worker sở hữu (không chồng với task khác)
deliverables: []
evidence: {tests: [], review: []}     # lệnh + kết quả thật, hoặc đường dẫn trong repo
approvals: [AP-001]
```

`DONE` của task = `lead_confirmed` ∧ (nếu thuộc AC) `verifier=pass`; `DONE` dự án = cả bốn mức [organization-model §5].

## 7. Khôi phục & kiểm tra được

Mọi trạng thái đọc lại được từ: project record (git) + `worker-list --run` + `agent-monitor.sh`. Resume theo `orchestration-design.md` §4. Hoàn tác thay đổi: tất cả ghi bằng commit nhỏ trên `project/<id>` ⇒ `git revert`; không xóa worktree/nhánh (rule an toàn).
