# Task: Agent Office v2 — nâng cấp đồ họa 3D (R3F + glTF)

- Status: in-progress
- Feature key: agent-office-r3f
- Created: 2026-10-27
- Updated: 2026-10-27
- Owner: AI / user

## Request

Nâng cấp văn phòng 3D của agent monitor: bỏ phụ thuộc hình khối nguyên thủy, dùng model glTF + animation clip thật; mỗi phòng khác hình dạng/phong cách; mỗi nhân viên có bàn ghế riêng và hành vi idle/work/walk/meeting độc lập; phòng tổng giám đốc tự mở rộng workstation; tối ưu hiệu năng; có vòng kiểm chứng bằng screenshot so với ảnh tham chiếu.

Kế hoạch đã được user duyệt ngày 2026-10-27: phương án A (React Three Fiber + drei + Vite, build ra một file HTML offline), asset CC0.

## Repositories and worktrees

| Repo | baseRef | Branch | Worktree path | Status |
| --- | --- | --- | --- | --- |
| orca-manager | local `main` | `main` (sửa Harness tool) | `/Users/android/orca/projects/Orca Manager` | ready |

Chỉ sửa `tools/` và tài liệu của Orca Manager. Không đụng worktree nghiệp vụ. Bản v1 (`tools/agent-office/`, vanilla Three.js r149) giữ nguyên làm fallback; v2 dựng ở thư mục riêng `tools/agent-office-r3f/`.

## Tasks

| Task ID | Repo | Worktree | Worker/session | Depends on | Status | Evidence | Commit/MR |
| --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | orca-manager | main | local shell | none | DONE | Cài skill `ui-ux-pro-max` (28b3b8d) và `superdesign` (f9f05cd) vào `~/.claude/skills`; kiểm tra license CC0 từng gói asset | |
| T2 | orca-manager | main | local shell | T1 | REVIEW | `tools/agent-office-r3f/app`: Vite 6 + R3F 9.8.2 + drei 10.7.9, `npm run build` ra `dist/index.html` 7.7MB (gzip 1.9MB) mở được từ file://, chụp Chrome headless (Metal) cho cảnh giống preview; chưa ghép vào `office.py` | |
| T3 | orca-manager | main | local shell | T1 | TODO | Thư viện asset glTF: catalog.json, prefab bàn ghế có neo, nhân vật + clip | |
| T4 | orca-manager | main | local shell | T2, T3 | TODO | Blueprint phòng + navmesh + máy trạng thái hành vi | |
| T5 | orca-manager | main | local shell | T4 | TODO | Phòng CEO mở rộng slot theo dữ liệu `directors` | |
| T6 | orca-manager | main | local shell | T4 | TODO | Tối ưu: instancing, LOD, ngân sách draw call/tam giác | |
| T7 | orca-manager | main | local shell | T4 | TODO | Vòng screenshot (shot list, seed cố định, so sánh ảnh tham chiếu) | |

Status: TODO, READY, IN_PROGRESS, REVIEW, DONE, BLOCKED, FAILED, WAITING_APPROVAL.

## Acceptance criteria

- [ ] Mở một file HTML offline (không CDN, không server), dữ liệu từ cùng nguồn với `--office` hiện tại.
- [ ] Không dựng đồ đạc/nhân vật chính bằng Box/Cylinder/Sphere; dùng model glTF kèm texture PBR.
- [ ] Mỗi phòng khác hình dạng, kích thước, phong cách (blueprint riêng).
- [ ] Mỗi nhân viên có bàn ghế riêng, animation clip thật, hành vi độc lập, đi bằng navmesh không xuyên bàn.
- [ ] Phòng CEO tự thêm workstation khi có project mới.
- [ ] Đạt ngân sách: dưới 300 draw call, dưới 1.5 triệu tam giác, 60fps trên Apple Silicon (đo bằng `renderer.info`).
- [ ] Screenshot thật so với ảnh tham chiếu của user; bằng chứng lưu trong task.
- [ ] Mọi asset có license ghi trong `catalog.json`, chỉ dùng CC0 (hoặc đã được user duyệt).

## Rủi ro / quyết định

- Chưa có ảnh tham chiếu từ user; T7 bị chặn đến khi có.
- Chrome chặn nạp `.glb` từ `file://`: asset nhúng data-URI, ngân sách file 15–25MB.
- Chụp headless bằng SwiftShader chậm/treo; chuyển sang `--use-angle=metal`.
- Skill `superdesign` chạy `npx --yes @superdesign/cli@latest` (không ghim phiên bản) và yêu cầu đăng nhập superdesign.dev, gửi ngữ cảnh thiết kế lên dịch vụ của họ. Không dùng cho việc 3D này; chỉ chạy khi user đồng ý.
- Bản thử "ấm áp" bằng primitive ở `tools/agent-office/src/` (chưa commit) làm headless treo, nguyên nhân chưa rõ; coi là bản thử, không phát triển tiếp.
- Mixamo không cho phân phối lại asset thô: không dùng trừ khi user duyệt.

## Evidence

- T1 (2026-10-27): skill `ui-ux-pro-max` (28b3b8d, MIT, script cục bộ, đã chạy thử `search.py`) và `superdesign` (f9f05cd, MIT) cài vào `~/.claude/skills`.
- Asset CC0 đã xác minh trên trang nguồn và tải thử: Kenney Furniture Kit 2.0 (140 GLB: desk, chairDesk, computerScreen, laptop, sofa, bookcase, kitchen, plant, rug, wall/door/window...; 5.1MB) và Kenney Mini Characters 1.0 (12 nhân vật GLB, clip: idle, walk, sprint, sit, interact-right/left, pick-up, emote-yes/no...; 2.4MB). Phong cách low-poly cách điệu, không phải photoreal.
- Quaternius (CC0) chỉ có FBX/OBJ/Blend, tải qua thư mục Google Drive, không tải tự động được; cần user tải tay hoặc dùng Blender chuyển glTF.
- Pipeline chuyển FBX→GLB đã kiểm chứng (2026-10-27): `gdown` tải pack Quaternius Animated Man (CC0) từ Google Drive, `FBX2glTF` v0.9.7 (BSD-3) chuyển ra GLB 0.7MB, 41 xương, clip Idle/Walk/Run/Jump/Punch/Death/Working; render thử đúng hình và animation (`tools/agent-office-r3f/preview/preview-quaternius.html`). Thiếu clip ngồi gõ phím.
- Preview mặt bằng đa giác theo ảnh tham chiếu (2026-10-27): `tools/agent-office-r3f/preview/preview-office-plan.html` — kiến trúc tham số + Kenney + Quaternius, ~27 người ngồi/đi/đứng; chụp Chrome headless (Metal) thấy đúng bố cục. Chưa đo hiệu năng, chưa nối dữ liệu agent.
- T2 (2026-10-27): R3F app dựng được, 620 module, 0 lỗ hổng npm; còn thiếu: đo hiệu năng, nối `office.py`/dữ liệu thật.
- Chưa chép asset vào repo; đang ở thư mục tạm, chuyển vào `tools/agent-office-r3f/assets-src/` khi bắt đầu T3.
