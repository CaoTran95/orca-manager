# Migration plan — chuyển đổi theo phase

Trạng thái: **DRAFT chờ duyệt**. Không phase nào được bắt đầu khi chưa có duyệt **riêng cho phase đó**.

## 0. Nguyên tắc chung

**Trạng thái duyệt:** sau test nested (Phase 0.5 xong, 2026-10-23) user trả lời "làm hết 3 bước" gồm cả bước duyệt thiết kế ⇒ bộ thiết kế ghi nhận là **đã duyệt ở mức thiết kế**. Phase 1 trở đi **chưa bắt đầu**: mỗi phase vẫn cần user duyệt riêng (Request scope).

- Harness chỉ sửa ở `Orca Manager/main` hoặc nhánh `harness/<topic>` đã được main duyệt trong `harness_staging` rồi `integrate-harness.sh` (fast-forward có xác nhận) [rule hiện có]. Phase có sửa `guard-*.sh` **bắt buộc** đi đường staging vì hook gọi guard của main lúc chạy [V12].
- Ưu tiên **ADD**; mọi quy trình V1 (feature + `docs/tasks`) vẫn chạy song song tới Phase 7. Không đổi/xóa task record, worktree, nhánh hiện có.
- Mỗi phase: một nhóm commit nhỏ + tag `reorg/phase-N-start` trước khi bắt đầu để rollback.
- Mỗi phase kết thúc bằng: `scripts/check-config.sh`, `scripts/test-guard.sh`, `scripts/test-new-task.sh`, `scripts/test-sync.sh` đều xanh (baseline: 35/32 pass, V11).
- Không đồng bộ Harness mới sang `feat/*` hiện có trừ khi user yêu cầu (sync-harness `--check` trước).

## 1. Quyết định cần user chốt trước/trong migration

| # | Quyết định | Khuyến nghị | Ảnh hưởng |
| --- | --- | --- | --- |
| D1 | Nơi lưu project record | **ĐÃ CHỐT (user)**: `projects/<id>/` trên nhánh `project/<id>` lưu kế hoạch tổng + nhiệm vụ; **spec/plan riêng của từng phòng ghi trong repo phòng** (worktree `feat/<id>`). Đường dẫn/định dạng **do harness của phòng quy định** (vd. speckit: Lead vốn đã lập spec/plan theo quy trình đó); Harness trung tâm không áp đường dẫn riêng. Project record chỉ giữ **con trỏ** (path + commit SHA + hash) tới spec/plan của phòng | Phase 2–3; guard mở rộng cho `project/*` |
| D2 | `cwd` của Lead | **ĐÃ CHỐT (user)**: Lead chạy ở **worktree repo phòng** (tự nạp CLAUDE.md/AGENTS.md phòng [V10]); được chạy lệnh (test/build/đọc) nhưng hạn chế tối đa, chỉ khi cần; **không sửa source** (giải thích: chỉ chạy lệnh, ghi duy nhất file spec/plan của phòng). Không dùng `permissions.deny` (không sở hữu cấu hình repo phòng) ⇒ cưỡng chế bằng spec + kiểm diff + Verifier | Phase 3–4 |
| D3 | Gom repo → phòng | **ĐÃ CHỐT (user)**: mỗi repo một phòng (department id = repo id trong `repositories.yaml`) | Phase 1 |
| D4 | Verifier | một Verifier cấp dự án (D1) + Lead xác nhận cấp phòng | Phase 6 |
| D5 | Cơ chế chống tự phê duyệt | `project-gate.sh` đòi TTY/`--confirm` + Verifier kiểm AP | Phase 6, hiệu lực phụ thuộc U7 |
| D6 | Pilot | dự án nhỏ **chỉ docs** ở repo sandbox riêng (không repo nghiệp vụ thật) | Phase 7 |

## Phase 0 — Audit (đã xong ở lượt này)

- Phạm vi: đọc toàn bộ Harness, skill `orchestration` đủ, khả năng CLI, chạy baseline test.
- File thay đổi: **chỉ** `docs/reorganization/*.md` (8 file mới, chưa commit).
- Dependency: không. Rủi ro: không (chỉ tài liệu).
- Nghiệm thu: user duyệt bộ tài liệu thiết kế và các quyết định D1–D6.
- Test: tài liệu tự tham chiếu đúng (không lệnh bịa); baseline đã ghi ở `architecture-review.md` §2.
- Rollback: xóa thư mục `docs/reorganization/` (chưa commit) hoặc `git revert` nếu đã commit.

## Phase 0.5 — Test nested nhỏ — **ĐÃ CHẠY 2026-10-23** (kết quả: task record `docs/tasks/2026-10-23-orch-nested-smoke.md` trên `feat/orch-nested-smoke`; U1, U2(sonnet·high), U3 đạt; giới hạn độ sâu quan sát thật)

- Mục đích: trả lời U1–U3, U5–U6, U8 bằng **một** thử nghiệm đọc-chỉ, chi phí nhỏ. Mô tả đầy đủ ở `validation-plan.md` T-N1…T-N5.
- File thay đổi: một task record `docs/tasks/<ngày>-orch-nested-smoke.md` (tạo bằng `new-task.sh`, chỉ repo `orca-manager`) + worktree `feat/orch-nested-smoke`.
- Rủi ro: tốn token (1 Lead Sonnet·High + 2 worker nhỏ); worktree thừa (giữ lại, không xóa, theo rule).
- Nghiệm thu: bảng kết quả U1…U8 PASS/FAIL ghi vào task record; nếu U1 FAIL ⇒ dừng, trình phương án (a)(b)(c) trong `orchestration-design.md` §3.
- Rollback: không có thay đổi Harness; không cần.

## Phase 1 — Organization & department registry — **ĐÃ LÀM 2026-10-23** (thêm `scripts/check-org.rb` + `scripts/test-config.sh` thay cho phần "test-config" dự kiến; xem commit Phase 1; tag mốc `reorg/phase-1-start`)

- Phạm vi: định nghĩa tổ chức và phòng dưới dạng cấu hình; chưa đổi hành vi script ngoài việc validate.
- File: **ADD** `config/organization.yaml`, `config/departments.yaml`, `config/model-routing.yaml`; **REFACTOR** `scripts/check-config.sh` (validate 3 file mới, chặn `opus` mặc định, kiểm repo/skill tham chiếu tồn tại); mở rộng `scripts/test-*.sh` hoặc thêm `scripts/test-config.sh` với fixtures hợp lệ/hỏng.
- Dependency: D3; kết quả T-N1 về alias model (để điền `model-routing`).
- Rủi ro: gom phòng sai; trùng/nhầm skill id (khóa `(repo,id)`). Giảm: chỉ *tham chiếu* repo/skill, không sao chép.
- Nghiệm thu: `check-config.sh` xanh trên cấu hình thật, đỏ trên fixtures hỏng (sai id repo, thiếu role, `opus` ở defaults, repo `needs-confirmation` không được đánh `active` mà không cờ).
- Test: `scripts/test-config.sh` (mới) + baseline 3 bộ test.
- Rollback: `git revert` commit Phase 1 (chỉ file mới + một script validate); tag `reorg/phase-1-start`.

## Phase 2 — Project workspace & Director

- Phạm vi: tạo dự án = workspace + record; Director chạy được và bị giới hạn.
- File: **ADD** `scripts/lib/worktree.sh` (tách từ `new-task.sh`), `scripts/project-new.sh`, `scripts/project-status.sh`, `templates/project/*` (PROJECT, requirements, plan, task, contract, DR, AP, VR, final), `docs/DIRECTOR_PLAYBOOK.md`; **REFACTOR** `scripts/new-task.sh` (dùng lib, hành vi giữ nguyên), `scripts/guard-harness.sh` (cho `project/<id>` ghi `projects/<id>/**`), `scripts/harness-status.sh` (liệt kê project); **ADD** `.claude/settings.json` (deny ghi ngoài `projects/**`) nếu D2/U5 đạt; **REFACTOR** `AGENTS.md`, `CLAUDE.md` (mục Organization).
- Dependency: Phase 1; D1.
- Rủi ro: **cao nhất** — sửa guard ảnh hưởng mọi worktree ngay lập tức [V12]; refactor `new-task.sh` có thể phá 32 test. Giảm: làm ở `harness/project-workspace` staging; thêm test guard cho `project/*` (cho phép đúng path, chặn `docs/tasks/`, `scripts/`, `.git`, symlink, project khác); `integrate-harness.sh` đã bắt buộc `check-config` + `test-guard`.
- Nghiệm thu: `project-new.sh demo --depts <a>` (dry-run in kế hoạch; `--apply` tạo worktree `project/demo` + `projects/demo/`), Director ghi được `projects/demo/`, bị guard chặn khi ghi file Harness; `new-task.sh` không đổi hành vi.
- Test: mở rộng `test-guard.sh` (kịch bản project), `test-new-task.sh` (hồi quy), `test-project-new.sh` (Orca giả qua `ORCA_BIN`, cùng mẫu `test-new-task.sh`).
- Rollback: tag `reorg/phase-2-start`; `git revert` commit tích hợp (fast-forward ⇒ revert dễ); worktree `project/demo` do script tạo **không xóa tự động**, chỉ báo user.

## Phase 3 — Department Lead & planning protocol

- Phạm vi: Lead chạy giai đoạn B (plan), chưa implementation.
- File: **ADD** `scripts/project-dept-add.sh` (tạo worktree phòng `feat/<id>` từ baseRef verified, dùng lib), `docs/LEAD_PLAYBOOK.md`, `templates/project/planning-request.md`, `plan-submission.md`, spec 5 mục; **REFACTOR** `scripts/guard-dispatch.sh` (`--role lead`, kiểm phòng thuộc dự án, read-only task).
- Dependency: Phase 2; T-N1 (U1, U2) đạt; D2.
- Rủi ro: Lead sửa source (U5/U6); tạo worktree ở repo `needs-confirmation`. Giảm: `project-dept-add.sh` dừng ở `needs-confirmation`; kiểm `git status` phòng trước/sau; dispatch Lead với "chỉ-đọc".
- Nghiệm thu: với dự án demo 1 phòng, Lead nộp `plan.md` đủ 10 mục; `git status` repo phòng không đổi.
- Test: `test-guard-dispatch.sh` (role/project), dry-run `project-dept-add.sh` với Orca giả; T-N4.
- Rollback: tag; revert; worktree phòng giữ lại (báo user), không xóa.

## Phase 4 — Nested Worker dispatch & lifecycle

- Phạm vi: Lead dispatch Cursor/Codex trên Run của Lead; xử lý đủ callback.
- File: **ADD** `docs/ORCHESTRATION.md` (CHỈ phần đặc thù công ty, từ `orchestration-design.md` §1–§3; mọi việc skill đã quy định thì trỏ `orca skills get orchestration`, không chép lại); **REPLACE** các đoạn chép lại skill trong playbook bằng tham chiếu skill; thêm vào spec Director/Lead luật "đọc đủ skill" và "không dùng subagent ngoài Orca"; mẫu handoff có Project/Dept/Task ID, bảng task record; **REFACTOR** `guard-dispatch.sh` (`--role worker --project`: yêu cầu AP khớp hash).
- Dependency: Phase 3; T-N1 (D1→D2 depth); T-N5 (recovery).
- Rủi ro: `consumer_fenced`/depth; duplicate event bỏ sót; terminal worker không release. Giảm: bảng callback `orchestration-design.md` §3; kiểm `worker-list --terminal-state reclaimable` = 0 cuối mỗi task.
- Nghiệm thu: pilot chỉ-docs: Lead giao 2 worker (cursor, codex) xen kẽ, đúng 2 `worker_done`, accounting về 0 reclaimable, ID ghi đủ vào task record, không chuyển `DONE` chỉ nhờ worker.
- Test: T-N1, T-N2(phần depth), T-N5; kịch bản lỗi: depth vượt, `consumer_fenced`, duplicate delivery.
- Rollback: dừng Run bằng `worker-stop/abandon` theo bằng chứng positive; revert script; không `orchestration reset` khi chưa user cho phép.

## Phase 5 — Cross-department coordination

- Phạm vi: contract/DR giữa các Lead; monitor theo project.
- File: **ADD** templates `contracts/`, `decisions/`; **REFACTOR** `scripts/agent_monitor.py` (cột/bộ lọc Project/Dept/Role, đọc objective Run), `check-config.sh`; `project-gate.sh --check-contracts` (không APPROVED khi còn DRAFT/CONFLICT).
- Dependency: Phase 4; kết quả U3 (cách Lead↔Lead liên lạc).
- Rủi ro: sửa `agent_monitor.py` 2017 dòng có thể gây regress; schema CLI đổi giữa phiên bản. Giảm: thay đổi nhỏ có cờ, giữ output cũ mặc định, chạy `--once`/`--json` so sánh trước/sau.
- Nghiệm thu: dự án demo 2 phòng thống nhất một contract; monitor lọc đúng theo project; mâu thuẫn contract chặn APPROVED.
- Test: `test-contracts.sh` (fixtures), snapshot `agent-monitor.sh --json` trước/sau.
- Rollback: tag; revert; monitor có cờ nên tắt được.

## Phase 6 — Independent verification & approval gates

- Phạm vi: Verifier, `AP-*`, chặn tự phê duyệt, 4 mức xác nhận.
- File: **ADD** `scripts/project-gate.sh` (ghi AP, hash plan, TTY/`--confirm`), `docs/VERIFIER_PLAYBOOK.md`, templates `VR`, `AP`; **REFACTOR** `guard-dispatch.sh` (`--role verifier`: không phải cùng terminal/agent-session với worker implement), `project-status.sh` (in 4 mức).
- Dependency: Phase 4–5; D4, D5; U7.
- Rủi ro: chống tự phê duyệt chỉ ở mức phát hiện; Verifier chạy build trong worktree làm bẩn `git status`. Giảm: Verifier kiểm AP/hash; ghi `git status` trước/sau; ghi rõ giới hạn.
- Nghiệm thu: thử "agent tự ghi AP" ⇒ `project-status.sh`/Verifier báo FAIL; FAIL trả đúng phòng; 2 vòng sửa; `DONE` bị từ chối khi thiếu một mức.
- Test: `test-gate.sh`, kịch bản giả mạo AP (T-V4), Verifier FAIL→sửa→PASS.
- Rollback: tag; revert; không có thay đổi dữ liệu nghiệp vụ.

## Phase 7 — E2E test & dọn dẹp migration

- Phạm vi: chạy pilot đầy đủ A→H, hoàn thiện tài liệu, dọn.
- File: **REFACTOR** `README.md`, `AGENTS.md` (hợp nhất), `LEADER_PLAYBOOK.md` (tách xong), `docs/tasks/README.md`; **ADD** `project-archive.sh`, `projects/INDEX.md`; **REMOVE** (cần user duyệt riêng) `scripts/orca-status.sh` + cập nhật các nơi trỏ tới; chuyển `docs/reorganization/*` thành tài liệu chuẩn (`docs/architecture/`) hoặc giữ làm lịch sử.
- Dependency: Phase 1–6 xanh; D6.
- Rủi ro: dọn xóa nhầm thứ đang dùng. Giảm: xóa chỉ sau `rg` xác nhận không còn tham chiếu và user duyệt; không xóa task record/worktree cũ.
- Nghiệm thu: một dự án pilot chạy trọn A–H theo `validation-plan.md` §3 (E2E-1) với bằng chứng, user nghiệm thu; toàn bộ bộ test xanh.
- Test: E2E-1/E2E-2, hồi quy toàn bộ.
- Rollback: tag `reorg/phase-7-start`; revert từng commit dọn; script bị REMOVE khôi phục từ git.

## 2. Rủi ro dữ liệu / worktree / task hiện có

| Rủi ro | Mức | Biện pháp |
| --- | --- | --- |
| Sửa guard ở main ảnh hưởng ngay 5 worktree feature + mọi commit [V12] | Cao | staging branch, mở rộng test trước, kiểm `harness-status.sh`; giữ nguyên hành vi `feat/*` (35 test) |
| `feat/*` đang chạy không có Harness mới | Thấp | Không sync trừ khi user yêu cầu; `sync-harness.sh --check` trước |
| Task record cũ (`docs/tasks`) bị ảnh hưởng | Thấp | Không sửa; `ownership.rb` giữ nguyên; `task-ownership.yaml` đóng băng, không xóa |
| Hai nguồn trạng thái (V1 vs project) gây nhầm | Trung bình | Feature cũ giữ V1 đến khi xong; dự án mới chỉ dùng project record; `AGENTS.md` ghi rõ phạm vi áp dụng |
| Chi phí token 3 tầng Sonnet·High | Trung bình | đo ở T-N1; giới hạn số Lead đồng thời; dùng script cho trạng thái (rule tối ưu token) |
| Lead/Director sửa source vì tiện [V8] | Cao | spec + deny rules [U5] + kiểm diff phòng + Verifier đối chiếu; ghi rõ là cưỡng chế yếu |
| Agent tự phê duyệt | Trung bình | xem `project-lifecycle.md` §5 |
| Nested depth chưa từng chạy thật [V9] | Cao | Phase 0.5 bắt buộc trước Phase 1 |
| Memory Claude dùng chung nhiều dự án [V10] | Thấp | Không đưa trạng thái vào memory |
| `.serena/` bị worker xóa [V8] | Thấp | Đã trong AGENTS safety; thêm vào ownership "không chạm" trong handoff mẫu |

## 3. Thứ tự đề xuất và điểm dừng

`Duyệt thiết kế → Phase 0.5 (test nested) → [dừng, báo kết quả] → Phase 1 → [duyệt] → Phase 2 → … → Phase 7`.
Sau mỗi phase dừng, báo kết quả + bằng chứng, chờ duyệt phase kế (Request scope).
