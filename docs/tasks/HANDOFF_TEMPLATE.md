# Task Handoff: <TASK-ID> — <mục tiêu một dòng>

Gửi cho worker (Codex/Cursor/Freebuff). Giữ ngắn; không dán lịch sử feature.

- Feature: <feature-key> | Task: <TASK-ID> | Depends on: <task-id hoặc none>
- Repo: <repo id trong config/repositories.yaml>
- Worktree: <path tuyệt đối> (branch `feat/<feature-key>`)
- baseRef: <baseRef của repo trong config/repositories.yaml, status verified>
  Đã xác minh: repo, branch, path, `git status` sạch/ghi chú thay đổi sẵn có.
- Giai đoạn giao lần này: <GĐ0 (mặc định cho lần giao đầu) | tên giai đoạn kế tiếp, kèm lý do được phép (user đã duyệt / worker đã khai báo đủ điều kiện)>

## Tuân thủ Harness của repo (BẮT BUỘC, giữ nguyên mục này; repo không có Harness: thay cả mục và dòng "Giai đoạn giao lần này" bằng một dòng "Harness repo: không có")
- Worker tự đọc và tuân thủ TOÀN BỘ Harness của repo/worktree được giao (CLAUDE.md, AGENTS.md, rules, skills, workflow, quy ước commit/test/verify). Leader không nhúng hay diễn giải quy trình repo ở đây.
- Quy trình repo xung đột với handoff này thì quy trình repo thắng; báo Leader chỗ xung đột.
- Gate/duyệt nào repo yêu cầu (vd. duyệt plan, test viết trước) thì worker DỪNG tại gate và báo Leader (escalation); không tự vượt, không coi im lặng là đã duyệt.
- GĐ0 (mặc định lần giao đầu của task nghiệp vụ): chỉ đọc Harness repo, khai báo quy trình/mode/gate sẽ áp dụng + kế hoạch, rồi DỪNG báo Leader. KHÔNG sửa production code, không commit.
- Chỉ làm đúng giai đoạn ghi ở trên. Giai đoạn kế tiếp là lần giao riêng.

## Phạm vi được sửa
- <thư mục/file/module>

## Acceptance criteria
- [ ] <tiêu chí kiểm chứng được>

## Contract / dependency
- <API contract, task phụ thuộc, hoặc none>

## Skill/rule phải đọc (path trong worktree trên)
- <path từ config/skill-registry.yaml, đã xác minh tồn tại> | hoặc guidance: AGENTS.md, CLAUDE.md
- Phải áp dụng skill/rule trên; nêu trong báo cáo đã dùng gì. Không tạo/sửa/sao chép skill. Nếu thiếu skill, dùng code + tài liệu có sẵn và báo thiếu.

## Không được làm
- Sửa Harness của Orca Manager (AGENTS.md, CLAUDE.md, config/, scripts/, playbook, templates, management skills). Thấy Harness lỗi: báo Leader, không tự sửa.
- Sửa ngoài phạm vi; reset/force-push/xóa worktree; merge vào branch bảo vệ; commit .env/credential.
- Đổi kiến trúc hoặc API contract: dừng và escalate.
- Gặp vấn đề ngoài phạm vi/lỗi ngoài danh sách đã nêu: DỪNG và báo nguyên văn; không tự đổi thiết kế, không báo hoàn thành khi thiếu bằng chứng (lệnh đã chạy + exit code + log).

## Test/build bắt buộc
- `<lệnh>` (nếu không chạy được, nêu lý do)

## Báo cáo (<= 15 dòng)
1. Trạng thái: succeeded | failed | blocked
2. Files changed (danh sách)
3. Lệnh test/build + kết quả thật (pass/fail, số test)
4. Commit hash (nếu commit)
5. Rủi ro/blocker/quyết định cần Leader duyệt
6. Tuân thủ Harness repo: quy trình/mode đã áp dụng; gate đã qua + path bằng chứng trong worktree; gate đang chờ duyệt (không có thì ghi "none")
