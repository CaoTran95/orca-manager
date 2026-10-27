# Preview Kenney (CC0)

Bản xem thử hướng asset Kenney: Furniture Kit 2.0 + Mini Characters 1.0 (CC0, xem LICENSE-*.txt).
Mở `preview.html` bằng trình duyệt (offline). Kéo để xoay, cuộn để zoom.

Build lại: cần `three@0.170` và `esbuild` (cài ngoài repo), rồi `python3 build.py preview.html`.
Chưa phải bản v2 chính thức; chỉ để quyết định hướng phong cách (task agent-office-r3f).

## Quaternius Animated Man (CC0) — chuyển FBX → GLB
`preview-quaternius.html`: 4 nhân vật tỉ lệ thật, clip Idle / Walk / Run / Working (xem `quaternius/`).
Pipeline đã kiểm chứng: `gdown --folder <Drive pack>` → `FBX2glTF --binary --input X.fbx --output X` (v0.9.7, BSD-3, bản x64 chạy qua Rosetta) → GLB 0.7MB, 41 xương, 7 clip. Texture không nhúng sẵn, gắn từ PNG kèm theo (`flipY=false`, sRGB).
Lưu ý: clip `Working` là tư thế quỳ/cúi (sửa gì đó), không phải ngồi gõ phím; cần clip ngồi gõ riêng.

## Nhân vật nam/nữ nhiều trang phục — `preview-characters.html`
Ultimate Modular Women (Quaternius, CC0): bộ Casual, Formal (váy), Suit, Worker; vật liệu màu đơn có tên (Skin, Hair_*, …) nên đổi da/tóc/áo bằng code. 24 clip (Idle_Neutral, Walk, Run, Interact, Wave…). Bộ Suit/Worker (Humanoid Rig) không kèm clip, dùng chung clip của Casual (cùng xương; có vài cảnh báo track `Body`/`PTL` không tìm thấy, vô hại).
Làm mượt: tính lại pháp tuyến theo vị trí đỉnh (`smoothGeo` trong `quaternius/characters-main.js`); có nút bật/tắt để so sánh. Làm mượt được shading, không làm tròn silhouette.
Pack Animated Women/Men: Google Drive chặn tải tự động (quota), chưa lấy được.

## Trang phục công sở — `preview-office-wear.html`
Nữ: đổi màu theo bộ phận (Suit: vest + sơ mi + quần + giày; Formal: váy; Casual: sơ mi trắng + quần tây). Nam: đổi bảng màu 32x32 (sơ mi, quần, da, tóc) + tô màu đỉnh theo xương (giày ở bàn chân, tay áo dài ở cẳng tay). Đã hoán đổi mesh giày của Suit bằng giày của Casual để tránh lỗi méo khi dùng chung clip.
Giới hạn: nam không có áo vest/cà vạt (mesh gốc là áo thun), tay áo dài chỉ là tô màu. Bộ Suit lỗi hình với clip `Idle_Neutral` khi mượn từ Casual; dùng `Idle`.

## Mặt bằng đa giác theo ảnh tham chiếu — `preview-office-plan.html`
Kiến trúc dựng tham số (không phải hộp rời): mặt bằng 8 cạnh (ExtrudeGeometry), tường kính khung trắng + cột thép đen, sàn bê tông, thảm bo góc, quầy lễ tân cong + tường gỗ cong có logo, phòng riêng có cửa gỗ, phòng họp kính, pantry, lounge, bồn cây; nền là các tòa nhà có cửa sổ + sân thượng bao quanh. Đồ nội thất Kenney (đổi màu theo vật liệu), nhân vật Quaternius nam/nữ trang phục công sở.
Người ngồi: xoay xương đùi/cẳng chân (nữ Humanoid Rig: +1.45/−1.45; nam Mixamo: +1.5/−1.4), tay mượn từ clip Interact (nữ) / Working (nam) đã lọc chỉ giữ track tay-cổ-đầu. Người đi lại/đứng dùng clip Walk/Idle.
Thêm `#close` vào URL để xem cận cảnh. Mã nguồn ở `office/`.
Chưa đo hiệu năng (draw call, fps), chưa nối dữ liệu agent thật.
