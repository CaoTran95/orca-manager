# Department protocol — giao tiếp và bàn giao liên phòng

Trạng thái: **DRAFT chờ duyệt** · Toàn bộ là đề xuất [P]; cơ chế message dùng `send/ask/reply/check` có thật [V2, V7].

## 1. Nguyên tắc

1. **File là nguồn sự thật, message chỉ là thông báo.** Message Orca là hàng đợi bền vững nhưng gửi thành công chỉ chứng minh *đã enqueue*, không chứng minh đã đọc [skill messaging]; và gửi tới Lead khác chưa xác minh [U3]. Mọi thỏa thuận ghi vào `contracts/` + `decisions/`; message chỉ trỏ tới path + hash.
2. Mỗi bàn giao có **người gửi, người nhận, artefact, điều kiện chấp nhận**; nhận mà thiếu thì trả lại, không tự suy.
3. Lead chỉ ghi vào `departments/<dept>/` của mình; Director ghi phần còn lại; Verifier ghi `verification/`. Không ai sửa file của vai khác — cần sửa thì gửi yêu cầu.
4. Phạm vi sửa theo *ownership*: mỗi file nguồn chỉ thuộc một task tại một thời điểm (`ownership:` trong task record); hai task chồng ownership ⇒ Lead tuần tự hóa hoặc chia lại trước khi dispatch.
5. Không có tin nhắn "chốt rồi giao" tới user khi chưa cần (Request scope); câu hỏi mở ghi vào tài liệu.

## 2. Chuỗi bàn giao chuẩn

| # | Từ → Đến | Tên | Artefact | Điều kiện chấp nhận |
| --- | --- | --- | --- | --- |
| H1 | Director → Lead | Planning Request | `departments/<d>/planning-request.md` + spec 5 mục | Nêu requirement liên quan, AC gốc, phòng khác tham gia, hạn chế (read-only; **không sửa source**) |
| H2 | Lead → Director | Plan Submission | `departments/<d>/plan.md` | Đủ mục §3; dependency & rủi ro; có test strategy; không thiếu contract đã nhắc |
| H3 | Lead ↔ Lead | Contract Proposal / Agreement | `contracts/<name>.md` + `decisions/DR-*.md` | Cả hai Lead ghi `agreed_by` ⇒ `AGREED` |
| H4 | Director → user | Plan Review Package | `plan.md` (tổng hợp) | Hash các plan phòng + contract; user duyệt ⇒ `AP` G1 |
| H5 | Director → Lead | Implementation Authorization | `departments/<d>/implementation-authorization.md` | Trích `AP-NNN` + hash plan + contract `FROZEN`; chỉ Director ra |
| H6 | Lead → Worker | Handoff | `HANDOFF_TEMPLATE.md` (có sẵn) + `Project/Dept/Task ID`, đường dẫn project record, skill paths, ownership | `guard-dispatch.sh` OK; worker báo ≤ 15 dòng |
| H7 | Worker → Lead | Worker report | `worker_done` + report trong repo/task record | `outcome` tường minh, lệnh+kết quả thật |
| H8 | Lead → Director | Department Sign-off | `departments/<d>/signoff.md` | Checklist §5 đạt, bằng chứng đính kèm |
| H9 | Director → Verifier | Verification Request | spec 5 mục + danh sách AC + path bằng chứng | Verifier **không** nhận kết luận trước của Lead làm bằng chứng duy nhất |
| H10 | Verifier → Director | Verification Report | `verification/VR-NNN.md` | PASS/FAIL/BLOCKED, mỗi AC có bằng chứng tự thu thập |
| H11 | Director → user | Acceptance Package | `reports/final.md` | Tham chiếu VR PASS; user nghiệm thu ⇒ `AP` G3 |

## 3. Nội dung bắt buộc của `plan.md` phòng (H2)

1. Phạm vi & mapping AC (AC-x → hạng mục)
2. Hiện trạng đã đọc (file/path, đánh dấu **đã xác minh** vs **giả định**)
3. Phân tích tác động & phương án (nêu phương án bỏ)
4. Spec triển khai (module, API/event, migration, dữ liệu)
5. Task breakdown: ID, phạm vi, ownership, dependency, loại worker đề xuất, effort ước lượng
6. Phụ thuộc liên phòng + contract tham chiếu
7. Rủi ro (bảo mật/dữ liệu/rollout/rollback)
8. Test strategy + lệnh bắt buộc + điều kiện runtime
9. Điều kiện bàn giao (theo `departments.yaml`)
10. Câu hỏi mở

## 4. Phối hợp liên phòng và giải quyết xung đột

```text
Lead A phát hiện phụ thuộc vào B
  → ghi Contract Proposal (DRAFT) + gửi message tới B (best-effort) + `contracts/` commit bởi Director
  → B xem, phản hồi: ACCEPT | COUNTER (kèm thay đổi) | REJECT (kèm lý do)
  → vòng thương lượng tối đa 2 lượt
  → AGREED (cả hai ký)  →  FREEZE khi G1 duyệt
  → không đồng thuận sau 2 lượt: CONFLICT → Director
Director: ra hạn chế/gọi Advisor (Task riêng, chỉ-đọc, báo cáo có căn cứ: phương án, đánh đổi, khuyến nghị)
  → quyết định trong thẩm quyền được ủy quyền? DR + thông báo : trình user (G2 nếu đã sau G1)
```

- **Decision Record** `DR-NNN.md`: bối cảnh, lựa chọn đã xét, quyết định, người quyết, bằng chứng, ngày, ảnh hưởng tới contract/task.
- Không implementation khi còn contract quan trọng ở `DRAFT/CONFLICT` (yêu cầu gốc) — `project-gate.sh` kiểm khi sang APPROVED.
- Sau FROZEN, đổi contract = Change Request qua Director; nếu đổi interface đã được user duyệt ⇒ G2.
- Cập nhật Director: mọi DR/blocker gửi `escalation`/`worker_done` tương ứng và ghi `log.md`.
- Liên lạc Lead↔Lead: thử `send --to dispatch:<id>`; nếu Orca từ chối (U3 không đạt) thì chuyển tiếp qua Director (đổi người nhận về `run:<R-dir>`); **không** đổi thỏa thuận file.

## 5. Điều kiện ký Sign-off của Lead (H8)

Tất cả phải đúng, mỗi mục có lệnh/đường dẫn bằng chứng:

- [ ] Mọi task phòng có `worker_result: succeeded` và Dispatch ID khớp.
- [ ] `git diff --stat <baseRef>...HEAD` của worktree phòng nằm trong `ownership` (không tràn).
- [ ] Code review do worker **khác agent** với worker implement (bằng chứng: report path).
- [ ] Test/build/lint theo `test_process` của phòng — kết quả thật; thiếu môi trường ⇒ `BLOCKED`, không báo pass (rule hiện có).
- [ ] Contract liên phòng đã đối chiếu (consumer/provider).
- [ ] Không thay đổi Harness, không file ngoài phạm vi, không `.env/credential`.
- [ ] Danh sách thay đổi chưa commit/untracked đã xử lý hoặc ghi rõ.
- [ ] Lead xác nhận *chính mình không sửa source* (kèm `git status` phòng sạch ngoài phần worker commit).

## 6. Vòng sửa

Verifier FAIL ⇒ Director trả **đúng Lead/phòng** kèm danh sách phát hiện (id, bằng chứng, tiêu chí đúng); Lead giao worker; tối đa **2 vòng/phần** (rule hiện có). Quá 2 vòng ⇒ `FAILED/BLOCKED` + escalate user. Mỗi vòng ghi vào task record + `log.md`.

## 7. Tình huống đặc biệt

| Tình huống | Xử lý |
| --- | --- |
| Phòng chưa có skill nghiệp vụ | dùng guidance sẵn có, ghi thiếu; **không tự tạo skill** (rule hiện có) |
| Repo phòng `needs-confirmation` baseRef | dừng, hỏi user, ghi quyết định vào task/PROJECT.md |
| Phát hiện lỗi Harness | Change Request trong project record + báo user; **không sửa** ở workspace/worktree dự án |
| Worker bị blocker kiến trúc | `ask` Lead → Lead quyết trong thẩm quyền hoặc `ask` Director |
| Hai phòng cần cùng một file | một phòng sở hữu; phòng kia yêu cầu qua contract; không sửa song song |
| Dự án chỉ một phòng | vẫn đủ H1–H11; contract liên phòng rỗng |
