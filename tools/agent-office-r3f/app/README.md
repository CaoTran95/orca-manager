# Agent Office (R3F)

React Three Fiber + drei, build ra **một** file `dist/index.html` chạy offline (GLB/PNG nhúng data-URI).

```bash
cd tools/agent-office-r3f/app
npm install      # lần đầu
npm run build    # -> dist/index.html (~7.7MB)
npm run dev      # phát triển
```
Mở `dist/index.html` bằng trình duyệt. `#shot=overview|hero|ceo|large|typing|close` hoặc `#room=<id>` chọn góc; có `#shot=` thì thời gian mô phỏng đóng băng.

```bash
npm run shots      # build + payload cố định + evidence/batch3
npm run compare    # histogram / độ sáng / mật độ cạnh
npm run perf       # draw call và fps qua CDP
```

Phiên bản đã ghim: react 19.3.1, three 0.170.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, vite 6.3.5, vite-plugin-singlefile 2.2.0.

## Cấu trúc
- `src/office/Architecture.jsx` — sàn đa giác, tường kính (`Seg`), thảm, lễ tân cong, nền thành phố.
- `src/office/Kenney.jsx` — nội thất Kenney (CC0), đổi màu theo vật liệu.
- `src/office/OfficeScene.jsx` — bố cục phòng + lớp người.
- `src/lib/outfits.js` — mẫu nhân vật (đổi màu trang phục nữ/nam).
- `src/lib/Person.jsx` — ngồi (xoay xương + tay mượn từ clip), đứng, đi theo lộ trình.
- `src/assets.js` — danh sách GLB/PNG.

Asset: Kenney Furniture Kit 2.0, Quaternius Animated Man + Ultimate Modular Women (đều CC0; xem `../preview/*/LICENSE*`).

## Chưa làm
Tối ưu draw call xuống dưới ngân sách gốc 300 (hiện còn trần 1971). Vòng screenshot: `npm run shots`.
