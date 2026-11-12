# Task: Xây dựng phòng chuyên gia AI thường trực trong ORCA bằng MausBot

- Status: REVIEW
- Feature key: mausbot-expert-room
- Created: 2026-11-11
- Updated: 2026-11-12
- Owner: AI / user

## Request

Nghiên cứu và triển khai một phòng chuyên gia AI thường trực trong ORCA bằng các Bot thường trực của MausBot, sử dụng nguyên bản 100% skills và tài nguyên từ năm repository upstream do người dùng chỉ định: MarketingSkills, Web Asset Generator, JTBD Skills, Jobs to Be Done Claude Skill và Interview to JTBD. Phải nghiên cứu đầy đủ cấu trúc, dependencies, scripts, references, assets, hướng dẫn, phiên bản/commit, giấy phép và khả năng tương thích; thiết kế ánh xạ skill → Bot dựa trên năng lực thực tế; khảo sát CLI/API/quyền MausBot; triển khai chỉ khi đủ quyền và điều kiện an toàn; kiểm thử skill, huy động đa dự án, session/worktree độc lập, bàn giao và tái sử dụng. Không sửa skill gốc, không bypass xác thực, không tuyên bố đạt 100% khi còn thiếu kiểm chứng.

## Repositories and worktrees

| Repo | baseRef | Branch | Worktree path | Status |
| --- | --- | --- | --- | --- |
| Orca Manager | main | feat/mausbot-expert-room | /Users/android/orca/workspaces/Orca Manager/mausbot-expert-room | ready |
| research-lab | main | feat/mausbot-expert-room | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | ready |

## Tasks

| Task ID | Repo | Worktree | Worker/session | Depends on | Status | Evidence | Commit/MR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_a9a4c619-104c-4392-9d4f-8f7291dd69b1 · dispatch ctx_276b7de8f83c | none | DONE | Giai đoạn 0: harness tối thiểu; research-only/read-only; không sửa file; worker_done succeeded | |
| T2 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_08a4ea18-cfdb-4598-871b-4fed34d7174d · dispatch ctx_d0c372b4623d | T1 | DONE | `ecommerce/reports/t2-upstream-openmausbot-inventory.md`; 5 repo pinned/inventoried; OpenMausBot read-only checks PASS; apply/runtime compatibility BLOCKED/NOT_TESTED | |
| T3 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_a6f693b1-1b4a-47c5-80f7-bd32877945fe · dispatch ctx_c829e9a5b051 | T2 | DONE | `ecommerce/reports/t3-expert-room-design.md`, `ecommerce/fixtures/t3-disposable-team.yaml`; dry-run exit 0, check exit 6, no mutation; native tool narrowing blocker documented | |
| T4 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_a6f693b1-1b4a-47c5-80f7-bd32877945fe · dispatch ctx_4c18eb93b8f5 | T3 | DONE | `ecommerce/vendor/openmausbot-upstreams/2026-11-12`, `ecommerce/fixtures/t4-vendored-complete-team.yaml`, `ecommerce/reports/t4-vendored-upstreams.md`; 956 paths/66 entrypoints; dry-run 0, check 6 | |
| T5 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_a6f693b1-1b4a-47c5-80f7-bd32877945fe · dispatch ctx_ee3e80bd4b51 | T4 | DONE | `ecommerce/reports/t5-live-apply.md`; exact fixture applied once; 8 created, 0 changed/deleted; post-state 12 bots/1 room; runtime skill execution NOT_TESTED | |
| T6 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_a6f693b1-1b4a-47c5-80f7-bd32877945fe · dispatch ctx_5f9927524d59 | T5 | DONE | Runtime matrix `ecommerce/reports/t6-runtime-validation.md`: 58 PASS, 7 BLOCKED, 1 NOT_TESTED, 0 FAIL; post-state unchanged | |
| T7 | research-lab | /Users/android/orca/workspaces/research-lab/mausbot-expert-room | codex · term_a6f693b1-1b4a-47c5-80f7-bd32877945fe · dispatch ctx_d2e9bd0370e2 | T6 | DONE | `ecommerce/reports/t7-dependency-isolation.md`; calculator PASS, Pillow asset scripts PASS in temp, isolation NOT_TESTED by CLI contract | |

## Acceptance criteria

- [ ] Worker hoàn tất Giai đoạn 0, nêu rõ harness/mode/gate và kế hoạch; chưa sửa production code.
- [ ] Nghiên cứu đầy đủ năm repository upstream, provenance commit/giấy phép/tài nguyên/dependencies và bảng skill → Bot → kiểm thử.
- [ ] Xác minh thực tế CLI/API/quyền MausBot; không bypass Admin/auth và phân biệt PASS, BLOCKED, NOT_TESTED.
- [ ] Chỉ triển khai cấu hình/tích hợp được phép, bảo toàn skill nguyên bản và có hướng dẫn cài đặt/cập nhật/huy động.
- [ ] Có bằng chứng kiểm thử runtime và kiểm thử session/worktree đa dự án; phần chưa hoàn tất được nêu rõ.

## Plan

- [ ] Giai đoạn 0: đọc harness repo và xác định quyền.
- [ ] Nghiên cứu upstream và MausBot.
- [ ] Thiết kế phòng chuyên gia và kế hoạch tích hợp.
- [ ] Xin/ghi nhận gate nếu cần, rồi triển khai phần đủ điều kiện.
- [ ] Kiểm thử, review độc lập và nghiệm thu.

## Progress

### 2026-11-11

- Đã làm: Xác minh Orca Manager là repo manager; baseRef `main` verified; chưa có task trùng.
- Bằng chứng/command: `scripts/check-config.sh` → `problems=0`; `git status --short --branch` → `main...origin/main [ahead 2]`.
- Kết quả: Tạo task record; chưa triển khai code hay thay đổi skill upstream.
- Việc tiếp theo: Worker Codex hoàn tất Giai đoạn 0 trong research-lab; sau đó review kế hoạch trước khi cho phép nghiên cứu/triển khai tiếp.

### 2026-11-11 17:11 ICT

- Đã làm: Tạo worktree research-lab `/Users/android/orca/workspaces/research-lab/mausbot-expert-room` từ `main`; guard dispatch business PASS; tạo Run `run_45dde2bbb183`; giao T1 cho Codex.
- Bằng chứng/command: `orca orchestration worker-start ... --json` → `task_650020d18f87`, `ctx_276b7de8f83c`, `term_a9a4c619-104c-4392-9d4f-8f7291dd69b1`, `turn_started`.
- Kết quả: T1 đang IN_PROGRESS; chưa có production change.
- Việc tiếp theo: Chờ `worker_done`/escalation; review bằng chứng và cập nhật gate.

### 2026-11-11 17:16 ICT

- Đã làm: Xác minh tên CLI đúng là `openmausbot` (không phải `mausbot`).
- Bằng chứng/command: `openmausbot --version` → `0.1.152`; `openmausbot status --json` → environment `Androids-Mac-mini.local`; `openmausbot doctor --json` → `ok: true`, endpoint `http://127.0.0.1:8799`, app `openmausbot`; `openmausbot bots --json` → 6 Bot hiện có; `openmausbot team apply --help` → hỗ trợ YAML/JSON và `--dry-run`/`--check`.
- Kết quả: CLI và server dùng được cho kiểm tra; chưa chứng minh quyền ghi/Admin, chưa chạy `team apply`, chưa cài skill hay tạo Bot mới.
- Việc tiếp theo: Xác định nguồn/commit/licence và toàn bộ tài nguyên của 5 upstream repo; sau đó kiểm tra quyền MausBot bằng dry-run/check hợp lệ trước mọi apply.

### 2026-11-12

- Đã làm: Review Giai đoạn 0 đạt; xác nhận server OpenMausBot hiện hữu không phải blocker cho nghiên cứu. Guard dispatch research-lab PASS.
- Bằng chứng/command: `orca orchestration check` → worker_done `ctx_276b7de8f83c`, outcome `succeeded`; `openmausbot --version` → `0.1.152`; `openmausbot doctor --json` → `ok: true`.
- Kết quả: Mở T2 để inventory upstream và xác minh capability read-only; chưa apply/cài đặt/tạo Bot.
- Việc tiếp theo: Worker thu provenance, license, full skill/resource inventory và raw CLI/API/auth evidence; báo rõ BLOCKED/NOT_TESTED.

### 2026-11-12 08:25 ICT

- Đã làm: Review T2 report trong research-lab; đọc 129 dòng report, kiểm tra worktree và `git diff --check`.
- Bằng chứng/command: `ecommerce/reports/t2-upstream-openmausbot-inventory.md`; `git status --short --branch` → chỉ untracked report; `git diff --check` → không có lỗi; worker_done `ctx_d0c372b4623d` → `succeeded`.
- Kết quả: Inventory/provenance 5 upstream repo và read-only OpenMausBot discovery đạt trong phạm vi T2. Chưa có runtime skill compatibility, team apply, Bot/room creation hoặc production change.
- Việc tiếp theo: Thiết kế mapping skill → Bot; cần fixture/quyền được duyệt để test `team apply --dry-run`/`--check` và runtime loading.

### 2026-11-12 08:35 ICT

- Đã làm: Giao T3 để thiết kế mapping skill → Bot và fixture `team apply`; cả hai lần khởi chạy đều bị Orca chặn ở `agent-update-prompt` trước khi worker nhận task.
- Bằng chứng/command: `orca orchestration worker-start` → `failedStage: agent_readiness`, `lastError: Agent startup blocked: agent-update-prompt`; `worker-release` → `state: released` cho `ctx_914d6aa1d485` và `ctx_bdab18b28368`.
- Kết quả: T3 FAILED do lỗi điều phối; không có mutation MausBot và không có file T3.
- Việc tiếp theo: Không báo hoàn tất mapping/triển khai; cần retry sau khi Orca agent launch hoạt động hoặc user chỉ định phiên worker đang sống để tiếp tục.

### 2026-11-12 08:55 ICT

- Đã làm: Review T3 report/fixture; kiểm tra 93 dòng report, schema, mapping, raw dry-run/check evidence và `git diff --check`.
- Bằng chứng/command: `ecommerce/reports/t3-expert-room-design.md`; `ecommerce/fixtures/t3-disposable-team.yaml`; dry-run exit 0; check exit 6; không có Bot/room/channel mutation; worker_done `ctx_c829e9a5b051` → `succeeded`.
- Kết quả: Thiết kế đề xuất 5 specialist Bot theo source và 1 coordinator; T3 đạt trong phạm vi design/disposable validation. Fixture chỉ chứa skill mẫu, chưa phải complete install; native tool narrowing với Codex chưa tương thích.
- Việc tiếp theo: Chưa được apply thật. Cần snapshot/fixture disposable được duyệt, complete fixture cho toàn bộ entrypoint, và chiến lược engine/tool allowlist đã kiểm chứng trước deployment.

### 2026-11-12 10:20 ICT

- Đã làm: User yêu cầu tiếp tục; reuse terminal Codex đã hoàn tất T3 để giao T4.
- Bằng chứng/command: `orca orchestration worker-start --terminal term_a6f693b1-1b4a-47c5-80f7-bd32877945fe` → `task_1b3152442548`, `ctx_4c18eb93b8f5`, `input_accepted` + `turn_started`.
- Kết quả: T4 đang chạy; chỉ chuẩn bị vendor/fixture và dry-run/check, chưa apply live.
- Việc tiếp theo: Chờ worker_done; verify vendor provenance, full skill counts, fixture paths and raw dry-run/check evidence.

### 2026-11-12 10:35 ICT

- Đã làm: Review T4 report/vendor/fixture; kiểm tra counts, stable paths, content/mode parity và diff checks; lưu artifact thành commit `b9c0af5` ở research-lab.
- Bằng chứng/command: T4 report → 956 tracked paths, 66 `SKILL.md`; `openmausbot team apply ... --dry-run` → exit 0; `--check` → exit 6; `git diff --check` → sạch; commit `b9c0af5`.
- Kết quả: Tất cả upstream tree và tài nguyên tracked đã được vendored nguyên bản theo commit pin; fixture đầy đủ có thể parse/read. Chưa apply live, chưa tạo Bot/room thật.
- Việc tiếp theo: Chuẩn bị kế hoạch apply cuối và xác nhận auth/snapshot/rollback boundary; chỉ sau đó mới xem xét mutation có approval.

### 2026-11-12 11:17 ICT

- Đã làm: User authorized proceeding; captured preflight state and reran T4 fixture dry-run; dispatched T5 to apply only the exact fixture and verify post-state.
- Bằng chứng/command: preflight `bots --json` → 6 existing bots; `channels --json` → `[]`; dry-run → 8 resources to create, 0 change/delete; worker `ctx_ee3e80bd4b51`, `input_accepted` + `turn_started`.
- Kết quả: Live apply đang chạy qua worker; không chạy `--prune`, `--rotate-secrets`, job, message, access, token, service hoặc install.
- Việc tiếp theo: Chờ worker_done; kiểm tra resource names/IDs và runtime caveat, rồi báo cáo rõ PASS/BLOCKED.

### 2026-11-12 11:19 ICT

- Đã làm: Review T5 deployment report and post-state; lưu report thành commit `fdf581b` ở research-lab.
- Bằng chứng/command: exact `openmausbot team apply ...t4-vendored-complete-team.yaml` → `Applied: 8 created, 0 changed, 0 deleted`; preflight 6 bots/0 channels; post-state 12 bots/1 channel; room ID `19c3eff1-c289-461f-ab2a-708fb1aeb887`.
- Kết quả: Phòng `T4 Vendored Expert Room` và 6 Bot chuyên gia/coordinator đã tồn tại live. Không chạy job/message/access/token/service/install. Skill loading/execution vẫn `NOT_TESTED`; channel có tự tạo active metadata task `New task`, chưa được chỉnh sửa.
- Việc tiếp theo: Kiểm thử runtime từng skill và huy động session/worktree độc lập, nhưng phải dùng test cases an toàn và không tuyên bố runtime PASS khi chưa có bằng chứng.

### 2026-11-12 14:01 ICT

- Đã làm: Giao T6 kiểm thử runtime toàn bộ 66 entrypoint bằng dữ liệu tổng hợp, không side effect; yêu cầu phân loại từng skill và ghi raw evidence.
- Bằng chứng/command: worker `ctx_5f9927524d59`, terminal `term_a6f693b1-1b4a-47c5-80f7-bd32877945fe`, `input_accepted` + `turn_started`.
- Kết quả: T6 đang chạy; chưa có kết quả runtime.
- Việc tiếp theo: Chờ worker_done; review ma trận 66 dòng và xác minh post-state không có mutation ngoài task metadata cần thiết của runtime test.

### 2026-11-12 15:05 ICT

- Đã làm: T6 report reviewed and committed as `3d709d9` in research-lab; matrix covers all 66 entrypoints.
- Bằng chứng/command: `ecommerce/reports/t6-runtime-validation.md` → 58 PASS, 7 BLOCKED, 1 NOT_TESTED, 0 FAIL; post-state 12 bots/1 room; `git diff --check` sạch.
- Kết quả: T6 DONE trong phạm vi smoke test; stronger loader/dependency and multi-session/worktree proof remains.
- Việc tiếp theo: T7 dependency-specific temp checks and session/project isolation.

### 2026-11-12 15:14 ICT

- Đã làm: Giao T7 bằng cách reuse worker terminal; kiểm thử dependency-specific trong temp và session/project isolation theo giới hạn runtime.
- Bằng chứng/command: worker `ctx_d2e9bd0370e2`, terminal `term_a6f693b1-1b4a-47c5-80f7-bd32877945fe`, `input_accepted` + `turn_started`.
- Kết quả: T7 đang chạy; không apply/config/resource mutation.
- Việc tiếp theo: Chờ report T7 và verify cleanup/post-state.

### 2026-11-12 15:20 ICT

- Đã làm: Review T7 report; dependency-specific tests and cleanup evidence verified; report committed as `dc225c6` in research-lab.
- Bằng chứng/command: JTBD calculator → `completed`, 2 synthetic records; Pillow 11.3.0/checker exit 0; favicon 7 files and OG 3 files validated in `/tmp`, cleanup PASS; `openmausbot help run` shows no cwd/worktree/project selector.
- Kết quả: T7 DONE. Multi-project/worktree reuse is `NOT_TESTED`, not inferred, because supported CLI requires sending a job and lacks an isolation selector.
- Việc tiếp theo: Nghiệm thu với caveat; không tuyên bố 100% do loader trace và isolation còn chưa chứng minh.

### 2026-11-12 15:30 ICT

- Đã làm: Tạo project Git riêng trong Orca tại `/Users/android/orca/projects/OpenMausBot Expert Room`; sau đó xác định đây là checkout rỗng, không phải nơi lưu tài liệu chính.
- Bằng chứng: repo cũ `88918f4c-dce6-4191-91bc-9db6b961d6ea`, project `repo:88918f4c-dce6-4191-91bc-9db6b961d6ea`; chưa có nội dung triển khai.
- Kết quả: Không dùng project rỗng này làm nguồn chính.

### 2026-11-12 15:45 ICT

- Đã làm: Tạo repo nguồn có version control tại `/Users/android/Desktop/android/hermes/mausbot-expert-room`, sao chép nguyên bản vendor/fixtures/reports từ research-lab, thêm README vận hành và commit `f63641b` (`docs: add OpenMausBot expert room source materials`).
- Bằng chứng/command: `git status --short --branch` → `## main`; `orca repo list --json` → repo ID `0dc6a58c-89b7-4572-bb00-04caac3f2984`; `orca project list --json` → project `repo:0dc6a58c-89b7-4572-bb00-04caac3f2984`, display name `mausbot-expert-room`.
- Nội dung chính: 956 path upstream đã pin commit, 66 entrypoint `SKILL.md`, fixture triển khai, báo cáo T2–T7 và README hướng dẫn cập nhật; live room vẫn là resource MausBot riêng.
- Giới hạn: `/Users/android/Desktop/android/hermes` là thư mục nằm trong repo cha có nội dung khác, nên không init Git ở thư mục cha; repo chuyên dụng con là biện pháp cô lập để không gom nhầm dữ liệu. Project cũ rỗng vẫn còn đăng ký vì CLI hiện chưa cung cấp thao tác xoá repo trực tiếp.
- Việc tiếp theo: Dùng project `repo:0dc6a58c-89b7-4572-bb00-04caac3f2984` làm nguồn chính; chỉ dọn project cũ khi có thao tác Orca được xác nhận và không ảnh hưởng repo khác.

### 2026-11-12 08:45 ICT

- Đã làm: Sau khi user cập nhật Codex, kiểm tra Orca runtime `ready/reachable` và guard worktree PASS; retry T3 với prompt rút gọn.
- Bằng chứng/command: `orca orchestration worker-start ...` → `task_c6e3de14e8df`, `ctx_c829e9a5b051`, `term_a6f693b1-1b4a-47c5-80f7-bd32877945fe`, stages `input_accepted` và `turn_started`.
- Kết quả: T3 đã thực sự bắt đầu; chưa có kết quả triển khai.
- Việc tiếp theo: Chờ worker_done/escalation và kiểm tra report/fixture bằng máy.

## Changes

- Chưa có thay đổi production.

## Validation

~~~text
Command: scripts/check-config.sh
Result: problems=0; 4 ownership warnings đã tồn tại, không liên quan task này.
~~~

## Decisions and notes

- Quyết định: bắt đầu bằng nghiên cứu và Giai đoạn 0; không suy đoán MausBot có API/team apply nếu chưa khảo sát runtime.
- Lý do: yêu cầu cấm bypass xác thực và cấm tuyên bố hỗ trợ 100% khi chưa kiểm chứng.

## Handoff

- Commits:
- Remote/MR:
- Untracked hoặc local changes:
- Blockers: `team apply --dry-run`/`--check` và runtime loading chưa test vì chưa có disposable fixture/quyền mutation; server remote/Tailscale chưa được xác minh.
- Next step: Review thiết kế phòng chuyên gia; chỉ triển khai sau khi có fixture/quyền và approval phù hợp.
