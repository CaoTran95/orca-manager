# Model routing — chọn model và worker

Trạng thái: **DRAFT chờ duyệt** · cấu hình tập trung ở `config/model-routing.yaml` [P], đổi được mà không sửa logic điều phối.

## 1. Quy tắc mặc định (theo yêu cầu)

| Vai trò | Agent | Model | Effort | Ghi chú |
| --- | --- | --- | --- | --- |
| Giám đốc dự án | claude | `sonnet` | `high` | do **user mở**; Harness chỉ ghi/kiểm, không ép được (U2) |
| Trưởng phòng | claude | `sonnet` | `high` | dispatch bởi Director |
| Cố vấn kỹ thuật | claude | `sonnet` | `high` | |
| Kiểm định viên | claude | `sonnet` | `high` | |
| Worker chính | cursor | (kế thừa cấu hình Cursor) | (kế thừa) | ưu tiên số 1 |
| Worker bổ sung / fallback | codex | (kế thừa) hoặc theo task | `medium`/`high` | review & security ⇒ high; implement ⇒ medium |
| Reporting worker | claude | `haiku` | `low` | chỉ tóm tắt/báo cáo, không quyết định |
| Opus | — | không dùng mặc định | — | chỉ qua override có `reason` do user duyệt |

Alias (`sonnet`, `haiku`) thay vì id phiên bản để không bị cũ [yêu cầu "không cố định tên phiên bản"]. Skill chỉ minh họa alias `opus` ở ví dụ nên hiệu lực của `sonnet/haiku` **chưa xác minh** [U2]: T-N1 phải đọc `launch.effective`; nếu alias bị từ chối, routing chuyển sang id do Orca/harness thực sự liệt kê (kiểm bằng lệnh thật, không đoán).

### 1b. Cập nhật 2026-11-03 (v2): phân công model theo bậc

| Bậc | Agent/model | Reasoning | Dùng cho |
| --- | --- | --- | --- |
| Leader | claude `sonnet` (5.5) | high | quản lý, kế hoạch, điều phối, giám sát, nghiệm thu, escalation |
| `cursor_auto` | cursor `auto` | kế thừa | worker triển khai code chính |
| `codex_terra` | codex `gpt-6.1-terra` | ≤ medium | code, sửa bug, research |
| `codex_luna` | codex `gpt-5.6-luna` / `gpt-6-luna` | low–medium | task đơn giản, code theo spec, test, xử lý dữ liệu |
| `haiku` | claude `haiku` (5.5) | low | cơ học, thu bằng chứng, chuẩn hóa dữ liệu |

Nguyên tắc: ưu tiên Cursor Auto → Codex → Haiku theo độ khó, chi phí, khả năng thực thi; model rẻ chỉ khi có hướng dẫn rõ, PASS/FAIL kiểm chứng được, rủi ro thấp; worker ngoài phạm vi phải báo lại; Claude review/nghiệm thu/escalation; tối ưu tổng chi phí hoàn thành. Thay thế quy tắc xen kẽ cursor/codex ở mục 4. Không đổi kiến trúc tổ chức; chỉ áp dụng cho task mới. Model id đã thấy trong `~/.codex/models_cache.json` và `cursor-agent --list-models` (2026-11-03); `launch.effective` của Haiku/Luna/Terra qua `worker-start` CHƯA kiểm, phải đọc khi dispatch lần đầu.

## 2. Schema `config/model-routing.yaml`

```yaml
version: 1
defaults:
  project_director:   {agent: claude, model: sonnet, effort: high, managed_by: user}
  department_lead:    {agent: claude, model: sonnet, effort: high}
  technical_advisor:  {agent: claude, model: sonnet, effort: high}
  verifier:           {agent: claude, model: sonnet, effort: high}
  reporting_worker:   {agent: claude, model: haiku,  effort: low}
workers:
  rotation: [cursor, codex]          # xen kẽ; AGENTS §5 giữ nguyên
  catalog:
    cursor:   {model: null, effort: null}           # null = kế thừa cấu hình agent
    codex:    {model: null, effort: {implement: medium, review: high, security: high}}
    freebuff: {dispatchable: false, when: [user_requested, primary_unavailable]}
  fallback_chain: [cursor, codex, freebuff]
overrides:                                           # theo department hoặc project; có reason + approved_by
  # - {scope: {department: android}, role: worker, agent: codex, reason: "...", approved_by: user}
policy:
  forbid_models: [opus]              # check-config.sh fail nếu xuất hiện ở defaults; override cần reason
  verify_effective_launch: true      # ghi launch.requested vs launch.effective vào task record
```

## 3. Thứ tự phân giải

`override theo task (user chỉ định)` → `override theo project/department` → `defaults` → (không có) báo lỗi cấu hình. Không phân giải theo "công nghệ repo" (AGENTS: không gán cứng agent theo loại repo). Ghi `requested` và `effective` vào task record cho mọi worker [V3].

## 4. Chọn worker (giữ nguyên rule hiện có, đưa vào config)

1. Phiên worker đang sống phù hợp ⇒ dùng lại (không tính là worker mới).
2. Worker mới: chọn theo `selection.order` (mục 1b), không xen kẽ; Run đã có worker sống thì dùng lại phiên đó.
3. Agent lỗi/không sẵn ⇒ `fallback_chain`; ghi lý do vào task record; quay lại vòng xoay khi hết lỗi.
4. `freebuff` ngoài danh sách `--agent` [V3]: không dispatch có giám sát; chỉ khi user chỉ định hoặc cả hai agent kia không khả dụng; giao qua terminal và đi kèm `guard-dispatch.sh`. Tách rõ trong báo cáo: "không có giám sát Orca".
5. Review độc lập cấp phòng: worker review **khác agent** với worker implement khi có thể (cursor↔codex).
6. Một worktree một writer tại một thời điểm.

## 5. Kiểm tra thực tế (không tin cấu hình)

| Việc | Cách |
| --- | --- |
| Alias/effort hợp lệ | T-N1: `worker-start ... --model sonnet --effort high`, đọc `launch.effective` |
| Cursor/Codex nhận model/effort nào | `orca orchestration worker-start --help` chỉ nói "opaque id"; không đoán, để `null` cho đến khi user đặt |
| Model của Director | `project-status.sh` đọc cấu hình phiên nếu có; không có thì chỉ nhắc user `/model sonnet`, `/effort high` |
| Cấu hình hợp lệ | `check-config.sh`: schema, role đủ, không có `forbid_models` ở defaults |
| Drift khi nâng Orca/harness | chạy lại T-N1 sau mỗi lần nâng cấp Orca |

## 6. Điều chưa biết

- Cách Orca phản ánh model khi cài đặt "agent tab" của user ghi đè (`worker-start` ghi chú "How the worker runs follows the user's own setting for new agent tabs"); phải đọc `launch.effective` thay vì suy.
- Giới hạn chi phí/token của Sonnet·High ở 3 tầng song song (nhiều Lead): chưa đo; đặt ngân sách theo T-N1 trước khi chạy dự án thật.
