# Task: Xây dựng Expert Factory nhận GitHub repo và sinh Bot chuyên gia

- Status: IN_PROGRESS
- Feature key: mausbot-expert-factory
- Created: 2026-11-12
- Updated: 2026-11-12
- Owner: AI / user

## Request

Xây dựng cơ chế để khi người dùng đưa một GitHub repository vào, hệ thống phân tích
đầy đủ cấu trúc, skills, scripts, dependencies, references, assets, license và quy
trình của repo; sau đó tạo hồ sơ chuyên gia, mapping tài nguyên nguyên bản, fixture
MausBot và quy trình log để Bot thường trực có thể được huy động vào các phòng/dự án.
Không sửa nội dung upstream và không tự apply Bot mới khi chưa qua kiểm tra an toàn.

## Repositories and worktrees

| Repo | baseRef | Branch | Worktree path | Status |
| --- | --- | --- | --- | --- |
| mausbot-expert-room (Orca repo `0dc6a58c-89b7-4572-bb00-04caac3f2984`) | main | `mausbot-expert-factory` | `/Users/android/orca/workspaces/mausbot-expert-room/mausbot-expert-factory` | ready |

## Tasks

| Task ID | Repo | Worktree | Worker/session | Depends on | Status | Evidence | Commit/MR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | mausbot-expert-room | `/Users/android/orca/workspaces/mausbot-expert-room/mausbot-expert-factory` | codex · `term_5fd0be16-a6c1-43ef-810d-8ff3759ea009` · dispatch `ctx_7794665de9ef` | none | DONE | Read-only audit: cấu trúc, safety gates, portability issue và phase plan đã báo cáo qua orchestration | |
| T2 | mausbot-expert-room | `/Users/android/orca/workspaces/mausbot-expert-room/mausbot-expert-factory` | codex · `term_ab476841-2bfb-4203-859c-7747cee35993` · dispatch `ctx_385eab1d04ed` | T1 | REVIEW | Local factory committed as `bd567b6`; 3 tests PASS; direct GitHub URL remains intentionally BLOCKED | `expert_factory/`, `tests/` | `bd567b6` |
| T3 | mausbot-expert-room | `/Users/android/orca/workspaces/mausbot-expert-room/mausbot-expert-factory` | codex · `term_c2ae1d0b-7834-48a1-a872-91b89d9edb34` · dispatch `ctx_40c60adba648` | T2 | IN_PROGRESS | Close GitHub URL gap with explicit safe acquisition and self-contained artifact | |

## Acceptance criteria

- [ ] Có workflow nhận GitHub URL và pin commit/version trước khi phân tích.
- [ ] Phân tích và inventory đủ tài nguyên repo; không viết lại hoặc sửa skill upstream.
- [ ] Sinh profile Bot, mapping skill/resource và fixture MausBot có thể kiểm tra.
- [ ] Có dry-run/check, approval gate và không apply live ngoài phạm vi được duyệt.
- [ ] Có engagement log cho từng lần Bot được huy động từ phòng/dự án.
- [ ] Có kiểm thử thực tế và báo cáo rõ PASS/BLOCKED/NOT_TESTED; không tuyên bố 100% khi chưa chứng minh.

## Plan

- [ ] Giai đoạn 0: đọc harness, kiểm tra mode/gate và lập kế hoạch.
- [ ] Thiết kế pipeline onboarding GitHub → inventory → profile → fixture.
- [ ] Implement trong worktree feature.
- [ ] Test bằng repo fixture và kiểm tra không làm thay đổi upstream vendor.
- [ ] Review độc lập và bàn giao.

## Progress

### 2026-11-12

- Đã làm: Tạo worktree Orca riêng từ `main` tại `/Users/android/orca/workspaces/mausbot-expert-room/mausbot-expert-factory`.
- Bằng chứng/command: `orca worktree create --repo id:0dc6a58c-89b7-4572-bb00-04caac3f2984 --name mausbot-expert-factory --base-branch main --no-parent --setup inherit --json` → `ok: true`, HEAD `5e057d5`.
- Kết quả: Sẵn sàng cho Giai đoạn 0; chưa giao worker và chưa sửa repo Hermes main.

### 2026-11-12 16:32 ICT

- Đã làm: Tạo Run `run_8b798aa66fe8`, task `task_d267326c40c1` và giao Giai đoạn 0 cho Codex trong worktree feature.
- Bằng chứng/command: `orca orchestration worker-start ... --worktree path:/Users/android/orca/workspaces/mausbot-expert-room/mausbot-expert-factory --json` → `state: ready`, `input_accepted`, terminal `term_5fd0be16-a6c1-43ef-810d-8ff3759ea009`.
- Kết quả: T1 IN_PROGRESS; worker bị giới hạn đọc kế hoạch, không được sửa file hoặc apply live.
- Việc tiếp theo: Chờ phase-0 report rồi review trước khi cho phép implementation.

### 2026-11-12 16:35 ICT

- Đã làm: Review phase-0 report từ worker `ctx_7794665de9ef`.
- Bằng chứng: Worker xác nhận 956 tracked paths/66 entrypoints, fixture/profile/log hiện có; live apply, production execution và isolation vẫn chưa được chứng minh. Hard-coded fixture paths là portability gap cần giải quyết.
- Kết quả: T1 DONE; đủ điều kiện giao T2 implementation trong worktree feature, vẫn giữ approval gate trước live apply.
- Việc tiếp theo: Dispatch T2 để xây pipeline onboarding và test local/read-only.

### 2026-11-12 16:35 ICT — dispatch T2

- Đã làm: Giao T2 cho Codex trong cùng worktree feature, với phạm vi implementation và test local/read-only.
- Bằng chứng/command: `orca orchestration worker-start ... --task task_b414618d91ee ... --json` → `state: ready`, `input_accepted`, terminal `term_ab476841-2bfb-4203-859c-7747cee35993`.
- Kết quả: T2 IN_PROGRESS; cấm live apply, external jobs/messages, auth bypass và secret persistence.
- Việc tiếp theo: Review commit và chạy lại toàn bộ validation sau khi worker báo cáo.

### 2026-11-12 16:38 ICT

- Đã làm: Review T2 commit `bd567b6` và chạy lại `python3 -m unittest discover -v`, `compileall`.
- Bằng chứng: 3 tests PASS; local factory tạo inventory/profile/fixture/engagement log; worktree sạch. Khi input GitHub URL trực tiếp, CLI trả `BLOCKED` có chủ đích vì chưa có acquisition.
- Kết quả: T2 ở REVIEW, chưa nghiệm thu theo yêu cầu URL GitHub trực tiếp.
- Việc tiếp theo: Giao T3 bổ sung acquisition tạm thời, pin revision và artifact tự chứa; vẫn giữ explicit safety gate.

### 2026-11-12 16:39 ICT — dispatch T3

- Đã làm: Giao T3 cho Codex để xử lý acquisition GitHub explicit và artifact tự chứa.
- Bằng chứng/command: `orca orchestration worker-start ... --task task_ebaa8cb29167 ... --json` → `state: ready`, `input_accepted`, terminal `term_c2ae1d0b-7834-48a1-a872-91b89d9edb34`.
- Kết quả: T3 IN_PROGRESS; vẫn cấm live apply, external jobs/messages và credential persistence.
- Việc tiếp theo: Review commit, chạy test và kiểm tra URL thật sau khi worker báo cáo.

## Changes

- Chưa có thay đổi trong worktree feature.

## Validation

~~~text
Command: orca worktree create ...
Result: OK; isolated worktree created from Hermes main.
~~~

## Decisions and notes

- Quyết định: Expert Factory là pipeline mở rộng; 6 Bot hiện tại chỉ là seed/reference.
- Lý do: Năng lực Bot phải được sinh từ repo GitHub thực tế, không giới hạn vào danh sách vai trò cố định.
- Bảo vệ: Phân tích và dry-run trước; apply live cần approval riêng.

## Handoff

- Commits: Chưa có.
- Remote/MR: Chưa có.
- Untracked hoặc local changes: Chưa có.
- Blockers: Chưa xác định; chờ Giai đoạn 0.
- Next step: Dispatch worker theo quy trình Orca.
