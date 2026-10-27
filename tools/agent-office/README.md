# Agent Office

Văn phòng 3D chỉ đọc cho agent monitor. Mỗi repo trong `config/` là một phòng; người ngồi là vị trí biên chế (Lead = claude, Worker = cursor/codex) và làm việc khi có session thật. Three.js nhúng sẵn trong file HTML sinh ra, chạy offline, không CDN, không server.

## Chạy

```bash
scripts/agent-monitor.sh --office ~/.cache/orca-manager/agent-office.html --watch 5
orca tab create --url file://$HOME/.cache/orca-manager/agent-office.html --worktree path:<đường dẫn Orca Manager>
```

Camera có hai chế độ, đổi bằng nút "Camera" trên thanh công cụ (nhớ trong sessionStorage). Quay quanh: kéo để xoay, Shift+kéo để dịch, cuộn để thu phóng. Tự do: WASD hoặc mũi tên để đi, Q/E hạ/nâng, Shift chạy nhanh, kéo chuột để nhìn, cuộn để tiến/lùi; bấm phòng hoặc người thì camera bay tới. Mã ở `src/09-ui.js` (`FREE`, `stepFree`, `setMode`).

Mở thẳng một phòng: thêm `#room=<id repo>` vào URL (ví dụ `#room=ai-backend`). `scripts/agent-monitor.sh` thu thập dữ liệu, gọi `office.render_office()` rồi ghi `agent-office.html` + `agent-office.data.js`; trang nạp lại `.data.js` mỗi N giây, không reload.

## Cấu trúc

| File | Vai trò |
| --- | --- |
| `office.py` | `load_layout(root)` đọc `config/departments.yaml` + `config/repositories.yaml` thành danh sách phòng; `render_office()` ghép template + Three.js + `src/*.js` thành một file. |
| `template.html` | HUD, CSS, panel. Placeholder: `__LAYOUT__`, `__DATA__`, `__THREE__`, `__APP_JS__`. |
| `vendor/three.min.js` | Three.js r149 (bản UMD cuối còn build sẵn), giấy phép MIT ở `vendor/THREE-LICENSE.txt`. |
| `src/01-core.js` | hằng số, tiện ích, tùy chọn lưu trong sessionStorage |
| `src/02-plan.js` | mặt bằng (`PLAN`, `ZONES`), đồ thị đường đi (`NAV`), điểm đến chung (`DEST`) |
| `src/03-model.js` | session thật -> phòng, biên chế (slot), dự án, số liệu |
| `src/04-gfx.js` | renderer, ánh sáng, vật liệu, texture canvas, nhãn |
| `src/05-props.js` | bàn ghế, rack, bảng, sofa, tường kính |
| `src/06-rooms.js` | dựng phòng theo theme, phòng CEO, khu chung (sảnh, họp, pantry), vỏ tòa nhà |
| `src/07-people.js` | nhân vật, tư thế, máy trạng thái hành vi |
| `src/08-flow.js` | đường giao việc từ trung tâm điều phối xuống phòng |
| `src/09-ui.js` | camera, chọn/hover, panel, bộ lọc, vòng lặp |

Các file `src/` được nối theo thứ tự `SRC_ORDER` trong `office.py` và bọc trong một IIFE, nên chia sẻ chung phạm vi. Tránh đặt tên trùng (đã từng trùng `clock`).

## Quy ước dữ liệu

- Chỉ đọc: không tạo/dừng agent, không sửa worktree hay task.
- Phòng khớp theo `id` repo; repo chưa có trong `PLAN` nhưng có session hoạt động vào phòng "Chưa phân phòng" (`annex`). Thêm repo mới: thêm một dòng vào `PLAN` (vị trí, theme, `variant`, `cap`).
- Vị trí biên chế: Lead + 2 worker (cursor, codex), tăng tới `cap` khi có thêm session hoạt động. Không có session thì người đó "rảnh" (đi pha cà phê, lounge, họp nhỏ, bảng trắng, trò chuyện), không bịa session.
- Trưởng dự án: mỗi feature đang có session hoạt động là một ghế trong phòng Orca Manager (tối đa 8). Đường sáng từ trung tâm điều phối tới các phòng của dự án đó.
- Trạng thái: `working` (gõ máy), `waiting` (đứng cạnh bàn, gặp trưởng phòng, xem dashboard), `idle`, `offline` (session bị ngắt/không rõ khi bật "Hiện session đã xong / không rõ", hoặc phòng chờ xác nhận baseRef), `coordinating` (Tổng giám đốc, trưởng dự án).
- Offline trong số liệu = session bị ngắt/không rõ hoặc phòng `needs-confirmation`; không phải số terminal.

## Kiểm tra

```bash
scripts/agent-monitor.sh --self-test
scripts/agent-monitor.sh --office /tmp/o.html
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader \
  --window-size=1600,950 --virtual-time-budget=10000 --enable-logging=stderr --screenshot=/tmp/o.png file:///tmp/o.html#room=orca-manager
```
Lỗi JS hiện ở stderr dòng `CONSOLE`. Chụp headless không chờ camera trượt xong nên có thể ra ảnh giữa chừng.

## Hạn chế đã biết

- Người đi xuyên bàn trong phòng (chưa tránh vật cản trong phòng).
- Chưa kiểm chứng trong trình duyệt nhúng của Orca (đã kiểm bằng Chrome headless/SwiftShader).
- Chưa có dữ liệu thật cho trạng thái `waiting`, nên cảnh đó mới thấy qua mã.
- Vai Verifier/Advisor/Reporting ở trụ sở xếp theo agent claude vì Orca chưa ghi vai vào dữ liệu.

## Ý tưởng tiếp

- Nhấp vào dự án để chạy hoạt ảnh gói việc bay xuống phòng; tên người ngồi theo task.
- Né vật cản trong phòng; bố trí lại cho repo mới tự động.
