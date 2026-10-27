# Task: Agent Office v2 — nâng cấp đồ họa 3D (R3F + glTF)

- Status: in-progress
- Feature key: agent-office-r3f
- Created: 2026-10-27
- Updated: 2026-10-28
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
| T3 | orca-manager | harness/agent-office-r3f | cursor | T1 | REVIEW | `npm run check:assets`: 30 GLB, mọi license CC0; `src/assets/catalog.json` + `assets.js` sinh từ catalog | |
| T4 | orca-manager | harness/agent-office-r3f | cursor | T2, T3 | REVIEW | Đợt 1 + vòng sửa 1: 21 blueprint, navmesh seed mọi phòng (13 test), camera cả tòa, `#room=`. CEO slot theo directors là T5 | |
| T5 | orca-manager | harness/agent-office-r3f | worker Codex | T4 | REVIEW | `fb13dd5`: CEO workstation động 0..16, layout/navmesh rebuild theo `directors`, 19 test pass | |
| T6 | orca-manager | harness/agent-office-r3f | worker Codex | T4 | REVIEW | `361ef46`: renderer telemetry + `npm run perf`; đo thật nhưng chưa đạt ngân sách, ghi rõ blocker/điểm nghẽn | |
| T7 | orca-manager | harness/agent-office-r3f | worker Cursor | T4, T6 | REVIEW | `npm run shots` → `evidence/batch3`; checklist 4 đạt / 10 một phần / 1 không; perf 1924 calls, 57.9 fps | |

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

- Ảnh tham chiếu đã có ở `tools/agent-office-r3f/evidence/reference/reference.png` (nén 176 màu, 1264×848, 498KB). T7 không còn chặn vì thiếu ảnh.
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
- T3+T4 đợt 1 (2026-10-27, worktree `harness/agent-office-r3f`): catalog 30 GLB CC0 (`npm run catalog` / `check:assets`). Model thuần `src/model/officeModel.js` (schema `__LAYOUT__`/`__DATA__` giữ nguyên). 21 blueprint khác hình. Navmesh A* không xuyên bàn. `render_office_r3f` + `scripts/agent-monitor.sh --office-engine r3f` (mặc định v1).
- Lệnh (sau vòng sửa 1): `npm test` → 4 files, 13 tests pass; `npm run check:assets` → 30 GLB CC0; `npm run build` → một `dist/index.html` ~7.8MB (không commit dist); `scripts/agent-monitor.sh --self-test` → ok. `scripts/check-config.sh` problems=0 (cảnh báo uncommitted/owner proposed có sẵn trên staging).
- Phòng → hình: webapp L; ecommerce-backend hộp kính; marketing-backend open-alcove; android-app ngũ giác; community-backend chữ U; commerce-cronjob-backend nêm (pending → offline); ai-backend bát giác; mcp thang; admin mũi tên kép; orca-manager lục giác gỗ; hermes-agent chữ T; android-hardware-profile khuyết; rea thoi; hermes-qa-web chữ thập; hermes-profile-config hình bình hành; hermes-admin-mcp mũi tên; hermes-agentic loft + gác lửng; meeting lục giác dài; lobby quạt; pantry chữ L gương; annex hiên (chỉ khi session không khớp repo).
- Ảnh vòng sửa 1: `tools/agent-office-r3f/evidence/batch1/{overview,room-webapp,room-ceo,close}.png` (1700×913, mỗi file ≤400KB, đã cắt dải trống đáy của Chrome headless). Nguồn: `scripts/agent-monitor.sh --office /tmp/office-r3f-live.html --office-engine r3f` với payload thật (HUD: 17 phòng, 76 session, 4 làm, 45 rảnh, 3 offline). Hash: mặc định (toàn tòa), `#room=webapp`, `#room=orca-manager`, `#shot=close`. Lệnh chụp: Chrome `--headless=new --use-angle=metal --hide-scrollbars --window-size=1700,1000 --virtual-time-budget=70000`.
- Vòng sửa 1: sàn phòng / hành lang / bệ tách độ cao + polygonOffset; UV theo mét, mipmap, anisotropy 8; camera `frameOverview` theo bbox và `#room=<id>`; thành phố, sân thượng, sương, đường phố; tường đặc thành bệ gỗ 1.15m + kính; navmesh seed trên mọi blueprint (13 test).
- R3F-B2 (2026-10-28, worker): T5 nối `model.directors` vào phòng `orca-manager`, lưới 0..16 workstation, rebuild layout/navmesh khi số director đổi; test N=0/1/4/8/12/16 và route đều pass (19 tests). Tư thế ngồi bỏ clip Interact/Working, đặt xương tay về bàn phím và có dao động gõ nhẹ.
- R3F-B2 perf baseline/headless Metal: `npm run perf` đo thật `drawCalls=2564`, `triangles=348662`, `geometries=1596`, `textures=412`, `people=55`, `fps=14.88` (Chrome dừng sample ở `0.94s`). Chưa đạt ngân sách `<300 draw calls`/`60fps`; chưa tuyên bố tối ưu đạt, điểm nghẽn là nhiều mesh glTF/kiến trúc và headless Metal throughput. Console còn PropertyBinding WristR/Body khi mượn clip wCasual cho hSuit — không làm vỡ cảnh.
- R3F-B2 sửa vòng 1 (2026-10-28): pose ngồi dùng aim world-space hai xương tới khuỷu/cổ tay trên bàn phím, không phụ thuộc trục Euler; test clearance director seat yêu cầu nằm trong polygon và cách tường >0.7. Ảnh `evidence/batch2/{ceo-0,ceo-4,ceo-12,ceo-16,overview,typing-male,typing-female}.png`, mỗi file <400KB; lệnh sinh payload/chụp dùng `render_office_r3f`, Chrome Metal `--window-size=1900,1200 --virtual-time-budget=120000`, sau đó resize/quantize PNG.
- T6 đo trước/sau bằng CDP WebSocket thời gian thật (mẫu sau 6.04s): trước `2564 calls / 348662 tris / 1596 geometries / 412 textures / 14.88 fps`; sau gom 160 city boxes thành geometry/material dùng chung `2511 calls / 349934 tris / 1543 geometries / 412 textures / 57.99 fps / p95 21.8ms`. Đạt gần 60fps nhưng chưa đạt `<300 calls`, `<1.5M tris`; điểm nghẽn còn lại là mesh nội thất/glTF và người, chưa bịa số.
- R3F-B2 vòng cuối (2026-10-28): InstancedMesh theo mesh con cho desk/chair/screen/keyboard giảm tiếp `2511 -> 1971 draw calls`; triangles `349934`, geometries `1543`, textures `412`, CDP thực `58.25 fps`, p95 `24.3ms`, sample `6.09s`. Tắt castShadow cho nội thất/người và chỉnh sun shadow `1024²`, bias `-0.002`, normalBias `0.16`; ảnh overview/CEO/typing chụp lại, không thấy lỗi hiển thị mới. Chưa đạt `<600`/`<300 draw calls`; điểm nghẽn còn lại là mesh con của decor/kiến trúc và 55 người skinned, không tiếp tục mở rộng sau vòng cuối.
- T7 (2026-10-28): ảnh tham chiếu `evidence/reference/reference.png` + checklist trong `evidence/reference/README.md`. `npm run shots` dựng trang bằng `render_office_r3f` (payload cố định, 12 feature WORKING → 12 trưởng dự án), Chrome `--headless=new --use-angle=metal`, viewport 1700×1000. Shot: `overview`, `hero` (`#shot=hero`, cao phía trước cụm bàn webapp), `ceo`, `room` (sảnh, phòng lớn), `typing` (nữ+nam ngồi). Ảnh: `evidence/batch3/before/` (trước), `evidence/batch3/round1/` (vòng 1, sương quá dày), `evidence/batch3/{overview,hero,ceo,room,typing,compare-hero}.png` (vòng 2). `compare-shots.mjs`: trước histogramL1 0.288 / brightnessΔ +0.038 / edgeΔ −0.106; vòng 2 histogramL1 0.301 / brightnessΔ +0.033 / edgeΔ −0.039. Proxy này không có nghĩa "giống".
- T7 checklist nhìn ảnh (4 đạt / 10 một phần / 1 không): đạt khung trắng, cột đen, sàn xám sáng, ghế đen. Một phần: mặt bằng nhiều phòng chứ không một sàn, thảm dưới cụm bàn, bàn gỗ một màn hình, vách hộp, quầy cong (chỉ ở `room.png`), phòng kính, cửa gỗ phẳng, ánh sáng còn ít bóng, thành phố hộp trong sương, người low-poly thưa. Không: bồn cây dài.
- T7 perf sau chỉnh (CDP 6.13s, demo payload): draw calls `1924` (trần 1971), triangles `350498`, fps `57.89`, p95 `22.5ms`. Cây gom InstancedMesh nên calls giảm dù thêm thảm/vách/bồn (mỗi thứ một mesh). Không bật castShadow nội thất. Chưa đạt ngân sách gốc `<300` calls.
