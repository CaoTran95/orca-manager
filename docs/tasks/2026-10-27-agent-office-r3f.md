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
| T3 | orca-manager | `harness/agent-office-r3f` worktree | cursor · run_52632bb33e02 / task_b328ba1b248a / dispatch ctx_f87d0a9e2ebd / term_4a3d96ea | T1 | REVIEW | catalog.json + `check:assets` (30 GLB, toàn CC0) PASS; Leader chạy lại độc lập | 0d00f29 |
| T4 | orca-manager | `harness/agent-office-r3f` worktree | cursor · cùng dispatch đợt 1 (+ vòng sửa 1/2 qua terminal) | T2, T3 | REVIEW | Leader chạy lại: npm test 13/13, build 7.8MB, self-test ok, check-config problems=0, guard-harness OK; tự chụp từ `--office-engine r3f` dữ liệu thật (17 phòng, 76 session): toàn cảnh + `#room=orca-manager`; chưa làm: ghế trưởng dự án (T5), hiệu năng (T6), ảnh tham chiếu (T7) | b8b4eea 613c665 aa06418 d6e3acb + sửa 4220f10 5eff130 25b776b 2bb314c |
| T5 | orca-manager | `harness/agent-office-r3f` worktree | codex · run_52632bb33e02 / task_6dea9afa6abd / dispatch ctx_b37393162ea1 | T4 | REVIEW | Leader tự chụp phòng CEO với 12 và 16 trưởng dự án: đủ chỗ, không chồng, trong sàn phòng; layout test N=0..16; tư thế gõ đã hướng tay về bàn (chưa đặt đúng lên bàn phím); npm test 19/19, build, self-test, check-config, guard PASS | fb13dd5 361ef46 13b2885 |
| T6 | orca-manager | `harness/agent-office-r3f` worktree | codex · cùng dispatch đợt 2 | T4 | REVIEW (KHÔNG đạt ngân sách draw call) | `npm run perf` (Chrome Metal + CDP, 6s thật): trước 2564 draw calls / 14.9 fps (đo ảo, không đáng tin); sau 1971 draw calls, 349934 triangles, 1543 geometries, 412 textures, 58 fps thật, p95 20-24ms. Ngân sách <300 draw call CHƯA đạt; đã làm: instancing bàn/ghế/màn hình/bàn phím, gộp thành phố, tắt bóng nội thất/người; chưa làm: dùng chung texture (412), gộp tường/kính/cột, gộp mesh người skinned, instancing decor | 4ad7ac8 9bc9ee5 2bb50d7 |
| T7 | orca-manager | `harness/agent-office-r3f` worktree | cursor · run_52632bb33e02 / task_c17834abb04d / dispatch ctx_29894df03164 | T4 | REVIEW (công cụ đạt, độ giống ảnh tham chiếu CHƯA đạt) | Leader chạy lại độc lập: npm test 20/20, build, check:assets, self-test, check-config problems=0, guard OK; `npm run perf` 1924 draw calls, 350k tri, 57.9 fps thật (p95 19.8ms) — không tệ hơn đợt 2. Đã có `npm run shots`, `evidence/reference` + checklist 15 mục (4 đạt / 10 một phần / 1 không), 2 vòng chỉnh có ảnh trước/sau (vòng 1 sương quá dày, vòng 2 ổn). Leader xem compare-hero: hero là khung nhìn vào vùng sàn trống với vách kính và vài bàn, KHÔNG gần bố cục/độ giàu chi tiết của ảnh tham chiếu; checklist tự chấm hơi rộng tay (vd. 'mặt bằng đa giác' là nhiều phòng rời, không một sàn liền); thảm đậm làm phòng CEO gần như đen ở toàn cảnh | 1184a7f a7e09e3 b6b3614 |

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

- Đợt 3 review (Leader, 2026-10-28): công cụ vòng chụp + đối chiếu đạt; chất lượng hình ảnh so với ảnh tham chiếu mới ở mức 'một phần': thiếu bồn cây dài, vách bàn bọc nỉ, nhiều màn hình, cụm bàn dày, quầy lễ tân và phòng họp trong cùng khung, cây/chi tiết dày, bóng tiếp xúc (nội thất đang tắt bóng để giữ draw call), nền thành phố thật. Bản `preview-office-plan` (một sàn đa giác liền, 27 người) trông gần ảnh hơn bản campus 17 phòng. Khoảng cách còn lại chủ yếu do asset CC0 low-poly + ngân sách draw call, không phải lỗi mã.

- Đợt 2 review (Leader, 2026-10-28): báo cáo Codex lần 1 ghi succeeded nhưng thiếu ảnh batch2, tư thế gõ còn dang tay, chưa tối ưu thật. Hai vòng sửa (2/2) đã dùng: tư thế + ảnh + đo CDP đạt; T6 chỉ giảm 2564 -> 1971 draw call (-23%), còn xa <300. fps thật 58 (p95 ~20ms) trên máy dev Apple Silicon nên chưa thấy vấn đề hiệu năng cảm nhận được, nhưng ngân sách draw call chưa đạt; cần tác vụ tối ưu sâu riêng (T6b) nếu user muốn: dùng chung texture, gộp tĩnh theo phòng, gộp mesh người.

- Đợt 2 (2026-10-28): user chọn giữ ở nhánh, tích hợp main sau cùng; giao T5+T6 cho Codex (xen kẽ sau Cursor). Terminal Cursor đã `worker-release` (đợt 1 được nhận). Dispatch ctx_b37393162ea1, worker `live`. T7 (ảnh tham chiếu) giao sau khi đợt 2 xong; ảnh tham chiếu của user: `/var/folders/v7/lwpqphdn0hg7z047w8168bwm0000gn/T/orca-paste-1793091815381-7f74e8bf-9b23-40d3-a3af-5fdc49052334.png` (sẽ chép vào repo làm reference ở T7).

- Review đợt 1 (Leader, 2026-10-27): vòng đầu bị trả lại vì z-fighting sàn, vệt UV, camera mặc định quá sát, mất nền thành phố, tường gỗ đặc che nội thất, test navmesh mỏng, ảnh evidence dùng dữ liệu mẫu. Vòng sửa 1/2 (qua `terminal send`) đã khắc phục cả 7 mục; Leader xác nhận bằng ảnh tự chụp (overview + room-ceo). Còn tồn đọng: tay người ngồi giơ lên vì mượn clip `Interact` (cần clip ngồi gõ), nhãn phòng chồng lên viền kính, các phòng xếp lưới dày nên nội thất nhỏ ở toàn cảnh.

- Dispatch đợt 1 (2026-10-27): user duyệt staging `harness/agent-office-r3f` (commit 4fdcb94 ở main); worktree `/Users/android/orca/workspaces/Orca Manager/harness-agent-office-r3f`; `scripts/guard-dispatch.sh --kind harness` OK. Lần 1 dispatch ctx_59c873346a18 lỗi `agent-trust-workspace` (Cursor hỏi tin cậy thư mục); user xác nhận Trust, Leader giải phóng terminal lỗi (`worker-release`) rồi giao lại `--task task_b328ba1b248a --retry-of`. Dispatch hiện tại ctx_f87d0a9e2ebd, worker liveness `live`.

- T1 (2026-10-27): skill `ui-ux-pro-max` (28b3b8d, MIT, script cục bộ, đã chạy thử `search.py`) và `superdesign` (f9f05cd, MIT) cài vào `~/.claude/skills`.
- Asset CC0 đã xác minh trên trang nguồn và tải thử: Kenney Furniture Kit 2.0 (140 GLB: desk, chairDesk, computerScreen, laptop, sofa, bookcase, kitchen, plant, rug, wall/door/window...; 5.1MB) và Kenney Mini Characters 1.0 (12 nhân vật GLB, clip: idle, walk, sprint, sit, interact-right/left, pick-up, emote-yes/no...; 2.4MB). Phong cách low-poly cách điệu, không phải photoreal.
- Quaternius (CC0) chỉ có FBX/OBJ/Blend, tải qua thư mục Google Drive, không tải tự động được; cần user tải tay hoặc dùng Blender chuyển glTF.
- Pipeline chuyển FBX→GLB đã kiểm chứng (2026-10-27): `gdown` tải pack Quaternius Animated Man (CC0) từ Google Drive, `FBX2glTF` v0.9.7 (BSD-3) chuyển ra GLB 0.7MB, 41 xương, clip Idle/Walk/Run/Jump/Punch/Death/Working; render thử đúng hình và animation (`tools/agent-office-r3f/preview/preview-quaternius.html`). Thiếu clip ngồi gõ phím.
- Preview mặt bằng đa giác theo ảnh tham chiếu (2026-10-27): `tools/agent-office-r3f/preview/preview-office-plan.html` — kiến trúc tham số + Kenney + Quaternius, ~27 người ngồi/đi/đứng; chụp Chrome headless (Metal) thấy đúng bố cục. Chưa đo hiệu năng, chưa nối dữ liệu agent.
- T2 (2026-10-27): R3F app dựng được, 620 module, 0 lỗ hổng npm; còn thiếu: đo hiệu năng, nối `office.py`/dữ liệu thật.
- Chưa chép asset vào repo; đang ở thư mục tạm, chuyển vào `tools/agent-office-r3f/assets-src/` khi bắt đầu T3.
