# Task: Văn phòng 3D cho agent monitor

- Status: completed
- Feature key: agent-monitor-office
- Created: 2026-10-27
- Updated: 2026-10-27
- Owner: AI / user

## Request

Tool hỗ trợ trong repo: mở lên thấy trạng thái thời gian thực của các agent đang làm việc, vẽ bằng đồ họa 3D trong một văn phòng, đủ các bộ phận và các vị trí.

## Repositories and worktrees

| Repo | baseRef | Branch | Worktree path | Status |
| --- | --- | --- | --- | --- |
| orca-manager | local `main` | `main` (SETUP, sửa Harness) | `/Users/android/orca/projects/Orca Manager` | completed |

Chỉ sửa script và tài liệu của Orca Manager. Không tạo/dừng agent, không sửa worktree nghiệp vụ.

## Tasks

| Task ID | Repo | Worktree | Worker/session | Depends on | Status | Evidence | Commit/MR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | orca-manager | main | local shell | none | DONE | `scripts/agent-monitor.sh --self-test` ok; `--office` ghi trang từ dữ liệu Orca thật; chụp Chrome headless thấy 17 phòng, người ngồi theo agent/trạng thái | chưa commit |

## Acceptance criteria

- [x] `scripts/agent-monitor.sh --office FILE [--watch N]` ghi trang HTML 3D, dữ liệu từ cùng nguồn với `--html`.
- [x] Phòng lấy từ `config/departments.yaml` + `config/repositories.yaml` (trụ sở, 15 phòng nghiệp vụ, workspace).
- [x] Người ngồi là session thật; ghế không có session để trống; trạng thái thể hiện bằng hoạt ảnh/màu.
- [x] Không thư viện ngoài, không server, chỉ đọc.
- [x] Self-test có kiểm tra layout, render, escape.

## Changes

- `tools/agent-office/` (mới: office.py, template.html, app.js, README.md): đọc layout từ config, sinh trang canvas 3D.
- `scripts/agent_monitor.py`: thêm `--office`, tái dùng đường ghi `--html`, thêm self-test.
- `docs/LEADER_PLAYBOOK.md`: mô tả cách dùng.

## Câu hỏi mở

- Chưa kiểm chứng trong trình duyệt nhúng của Orca (đã kiểm bằng Chrome headless).
- Trạng thái "waiting" và vai verifier/advisor/reporting chưa có dữ liệu thật để thấy hoạt ảnh; xếp ghế HQ theo agent claude.
