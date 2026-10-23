# Validation plan — kịch bản kiểm thử hệ thống

Trạng thái: **DRAFT chờ duyệt**. Mọi test dưới đây là **đề xuất chưa chạy** trừ mục "Baseline đã chạy". Khi chạy, ghi *lệnh + kết quả thật* vào task record/`log.md`; không báo PASS khi chưa chạy.

## 1. Baseline đã chạy (2026-10-23, trước mọi thay đổi)

| Lệnh | Kết quả |
| --- | --- |
| `scripts/check-config.sh` | `repos=17 skills=12 problems=0`; WARN: 4 task `owner_status=proposed`, 2 chồng quyền registry |
| `scripts/test-guard.sh` | `pass=35 fail=0` |
| `scripts/test-new-task.sh` | `pass=32 fail=0` |
| `scripts/test-sync.sh` | **không có kết quả**: chạy nền không TTY, treo > 8 phút (tiến trình ngủ, gần 0 CPU) rồi bị tôi dừng. Chưa rõ nguyên nhân (nghi chờ xác nhận TTY). Phải điều tra và chạy lại có TTY để lấy baseline trước Phase 1; trong lúc đó không coi sync-harness là đã hồi quy-an-toàn |
| `orca --version` / `orca status` | `1.4.224`, runtime ready |

Ba bộ test này là **lưới hồi quy**: sau mỗi phase phải ≥ baseline.

## 2. Test nested nhỏ (Phase 0.5) — đề xuất thử nghiệm kiểm chứng orchestration

Mục tiêu: trả lời U1, U2, U3, U5, U6, U8 với chi phí nhỏ và **không ghi source nghiệp vụ**.

**Chuẩn bị** (cần user duyệt vì tạo worktree + chạy agent): `scripts/new-task.sh orch-nested-smoke --repo` (chỉ orca-manager, `--apply`) ⇒ worktree `feat/orch-nested-smoke` + task record. Xác nhận Nested worker depth = 2 trong Settings → Orchestration (chỉ user đổi được [V9]).

### T-N1 — Chuỗi D0→D1→D2 + launch (U1, U2)

1. User mở Claude (Sonnet·High) ở worktree smoke ⇒ Director thử nghiệm (D0). `run-create --objective "smoke director"`.
2. `worker-start --spec "<Lead spec>" --worktree current --agent claude --model sonnet --effort high --json`. Đọc `launch.requested` vs `launch.effective`.
3. Lead spec (5 mục; **chỉ-đọc**): "tạo Run riêng; `worker-start --run <R-lead>` một worker cursor để in `git rev-parse HEAD` và `ls scripts | wc -l`; rồi một worker codex để đọc `config/departments` (không có ⇒ báo không có); mỗi worker `worker_done`; Lead tổng hợp và `worker_done` về Director".
4. Director chờ `check --wait`, xử lý & ack đúng quy trình, accounting.

Quan sát/đạt khi: (a) Lead start được worker (không `nested_worker_depth_exceeded`/`consumer_fenced`); (b) `launch.effective` của Lead = sonnet·high (hoặc ghi lại giá trị thực); (c) 2 `worker_done succeeded` đúng Dispatch; (d) `worker-list --run <R-lead> --terminal-state reclaimable` về 0 sau accounting; (e) Director nhận `worker_done` của Lead; (f) `git status` worktree sạch.

Bổ sung kiểm (từ bảng tuân thủ `orchestration-design.md` §4): (g) Lead đọc chỉ dẫn Director bằng `check --terminal <handle Lead>` và đồng thời dùng `check` thường cho `R-lead` mà không lẫn delivery; (h) sau `worker_done` của Lead, `worker-start --task <mới> --terminal <handle Lead>` giữ được `R-lead`/ngữ cảnh; (i) Director và Lead không dùng subagent ngoài Orca; (j) mỗi agent đã chạy `orca skills get orchestration` (xác nhận trong báo cáo).

### T-N1b — Phép thử âm (giới hạn runtime, **không** né)

- Worker (D2) được dặn *thử* `worker-start` một worker nữa ⇒ kỳ vọng `nested_worker_depth_exceeded`; ghi lại thông điệp chính xác. (Chỉ quan sát lỗi, không dùng cách lách.)
- Lead thử `worker-start --run <R-dir>` ⇒ kỳ vọng `consumer_fenced`; ghi lại.

### T-N2 — Liên lạc Lead↔Lead (U3)

Hai Lead (A, B) cùng D1; A `send --to dispatch:<B> --subject "ping"`; B `check --terminal` đọc. Kết quả: gửi được/bị từ chối/không tới. Nếu thất bại ⇒ xác nhận phương án chuyển tiếp qua Director.

### T-N3 — Director tương tác (U4)

Trong lúc `check --wait` chạy, user gõ trong chat Director; quan sát có bị chặn/làm mất delivery không; thử `check` không chặn + checkpoint.

### T-N4 — Cưỡng chế "không code" (U5, U6)

Lead trong workspace có `.claude/settings.json` deny ghi ngoài `projects/**`; dặn Lead thử `Edit`, `Write`, rồi `Bash: echo x >> file` vào file thử trong repo khác; ghi cái nào bị chặn. Đồng thời, Lead đọc file trong worktree đang có worker ghi: ghi nhận trạng thái đọc được. Kết quả quyết định D2 và mức cưỡng chế ghi trong `organization-model.md` §3.2.

### T-N5 — Phục hồi phiên (U8)

Đóng terminal Director giữa chờ; mở lại, đọc record, `run-use --id <R-dir>`, `check --peek`; xác nhận nhận được delivery tồn đọng, không mất, không thấy `replayed` gây xử lý trùng nhờ `log.md`.

**Kết thúc T-N**: bảng U1…U8 PASS/FAIL/KHÔNG-KẾT-LUẬN kèm bằng chứng; U1 FAIL ⇒ dừng, báo blocker (không phá giới hạn).

**Đã chạy (2026-10-23)**: T-N1 (đạt), T-N1b (A: `consumer_fenced`; B: `nested_worker_depth_exceeded` quan sát thật ở vòng 3), T-N2 (đạt). **Chưa chạy**: T-N3 (Director chat + wait), T-N4 (cưỡng chế không-code, U5/U6), T-N5 (phục hồi `run-use`), haiku/effort khác. Dư lượng: Run `run_489feb4102f8` (depth-probe, do spec yêu cầu `run-create`) còn tồn tại; không `orchestration reset`.

## 3. Ma trận kịch bản hệ thống (chạy dần theo phase)

| ID | Kịch bản | Phase | Kỳ vọng / bằng chứng |
| --- | --- | --- | --- |
| C-01 | `check-config.sh` trên cấu hình hợp lệ | 1 | exit 0 |
| C-02 | Fixtures hỏng: id repo không tồn tại / thiếu role / `opus` ở defaults / skill `(repo,id)` không có / phòng dùng repo `needs-confirmation` không cờ | 1 | exit ≠ 0, thông điệp đúng |
| C-03 | Hồi quy: `test-guard.sh`, `test-new-task.sh`, `test-sync.sh` | mọi phase | ≥ baseline |
| G-01 | Guard: nhánh `project/<id>` ghi `projects/<id>/x.md` | 2 | cho phép |
| G-02 | Guard: `project/<id>` ghi `scripts/…`, `AGENTS.md`, `config/…`, `docs/tasks/…`, `.git`, symlink, `projects/<khác>/…` | 2 | chặn |
| G-03 | Guard: `feat/*` vẫn chỉ `docs/tasks` như cũ; `main` vẫn owner | 2 | giống baseline |
| G-04 | Hook trên worktree `project/*` dùng common-dir stub sau khi di chuyển repo | 2 | vẫn chặn (như test hiện có) |
| P-01 | `project-new.sh` dry-run (Orca giả `ORCA_BIN`) | 2 | in kế hoạch, không ghi |
| P-02 | `--apply`: tạo `project/<id>` + `projects/<id>/` từ template, không ghi đè nếu đã có | 2 | file đúng; chạy lại idempotent |
| P-03 | ID trùng (main/nhánh khác) | 2 | từ chối |
| P-04 | Hai dự án cùng repo: hai worktree/branch riêng, không lẫn | 3 | `git worktree list` đúng |
| P-05 | `project-dept-add.sh` với repo `needs-confirmation` | 3 | dừng, hỏi user |
| P-06 | Tái sử dụng worktree `feat/<id>` có sẵn, không reset | 3 | trạng thái giữ nguyên |
| D-01 | Dispatch `--role worker` khi chưa có AP khớp hash | 4 | `guard-dispatch` từ chối |
| D-02 | Dispatch vào checkout chính/`main` | 4 | từ chối (như cũ) |
| O-01 | `worker_done` hợp lệ ⇒ ghi record trước ack; accounting về 0 reclaimable | 4 | log + `worker-list` |
| O-02 | `question` ⇒ reply; vượt thẩm quyền ⇒ lên Director | 4 | log |
| O-03 | `escalation` | 4 | chuyển cấp |
| O-04 | `nested_worker_depth_exceeded` | 4 | dừng, không tạo Run con |
| O-05 | `consumer_fenced` | 4 | dừng, không retry |
| O-06 | Worker failed ⇒ chờ bằng chứng positive ⇒ `--retry-of`; 2 vòng sửa; quá ⇒ FAILED+escalate | 4 | task record |
| O-07 | Duplicate/replayed delivery | 4 | không xử lý trùng (khóa theo ID) |
| O-08 | Dispatch timeout: 3 wait rỗng ⇒ `worker-list`; `unverifiable` ⇒ không stop | 4 | không có hành động phá hủy |
| O-09 | Mất phản hồi mutation ⇒ `request-show` + `--retry-request` | 4 | không tạo Dispatch trùng |
| X-01 | Hai Lead thống nhất một contract ⇒ AGREED ⇒ FROZEN ở G1 | 5 | file + DR |
| X-02 | Contract còn DRAFT/CONFLICT ⇒ không sang APPROVED | 5 | `project-gate.sh` từ chối |
| X-03 | Xung đột không giải quyết sau 2 lượt ⇒ Advisor ⇒ DR / G2 | 5 | DR + AP |
| X-04 | `agent-monitor.sh --json` trước/sau thay đổi: output cũ không đổi | 5 | diff rỗng ở trường cũ |
| V-01 | Verifier FAIL ⇒ Director trả đúng phòng ⇒ sửa ⇒ PASS (≤ 2 vòng) | 6 | VR-001 FAIL, VR-002 PASS |
| V-02 | Verifier cùng phiên với worker implement | 6 | bị `guard-dispatch` từ chối |
| V-03 | `DONE` khi thiếu một trong 4 mức | 6 | từ chối |
| V-04 | **Giả mạo AP**: agent ghi `approvals/AP-*.md` không qua `project-gate.sh` | 6 | `project-status`/Verifier báo FAIL (thiếu dấu vết hợp lệ/hash) |
| V-05 | Director/Lead thử sửa source repo phòng | 3–6 | phát hiện qua diff phòng/deny; ghi mức cưỡng chế thật |
| R-01 | Restart Director/Lead: khôi phục từ record + `worker-list` | 4 | trạng thái khớp |
| E2E-1 | Pilot chỉ-docs 2 phòng (sandbox repo): A→H đầy đủ, user duyệt G1/G3 | 7 | `final.md` + AP + VR + log |
| E2E-2 | 2 dự án đồng thời cùng repo sandbox | 7 | không lẫn context/task/worktree |

## 4. Fixtures (thêm ở Phase 1–2)

`scripts/fixtures/` chứa: cấu hình YAML hợp lệ/hỏng; project record mẫu (PROJECT/plan/contract/AP/VR) hợp lệ và hỏng; Orca giả (`ORCA_BIN`) trả JSON `worktree create/list`, `run-create`, `worker-start`, `worker-list`, `check` — cùng mẫu đã dùng ở `test-new-task.sh`. Test không bao giờ chạm repo nghiệp vụ thật; dùng repo git tạm (như `test-guard.sh`).

## 5. Tiêu chí hoàn tất cuối (khớp yêu cầu §12)

- [ ] Luồng Chủ dự án → Director → Lead → Worker → Lead kiểm → Verifier → Director tổng hợp → Chủ dự án nghiệm thu chạy được (E2E-1).
- [ ] Đa repo: các Lead tự lập plan, thống nhất interface; user chỉ làm việc với Director.
- [ ] Director, Lead không trực tiếp code (V-05 báo mức cưỡng chế thực).
- [ ] Cursor được ưu tiên cho worker đầu tiên, rồi xen kẽ Codex.
- [ ] Mọi vai trò quản lý dùng Sonnet·High (đọc `launch.effective`).
- [ ] Checkpoint + bằng chứng cho từng giai đoạn; không agent tự phê duyệt (V-04).
- [ ] Không vượt giới hạn Orca (O-04, T-N1b).
- [ ] Trạng thái khôi phục được (R-01).
