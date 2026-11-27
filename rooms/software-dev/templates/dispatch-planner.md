## Mục tiêu
Lập spec cho task {{KEY}} và xác nhận tiêu chí nghiệm thu. Chỉ đọc, không sửa file.

## Bối cảnh
Yêu cầu gốc (không được diễn giải lại):
{{REQUEST}}

Tiêu chí nghiệm thu hiện có (đã đưa vào ledger; không tự thêm bớt):
{{AC}}

Repo và worktree: {{REPOS}}

## Trạng thái đích
Spec gồm: thay đổi cần làm, rủi ro, và các kiểm tra cần chạy. Spec không được mâu thuẫn với tiêu chí ở trên.

## Phạm vi
- Chỉ làm việc trong: {{SCOPE}}
- Không đụng: mọi file ngoài phạm vi, cấu hình, lockfile.

## Ràng buộc
- Chỉ làm những gì được yêu cầu. Không thêm tính năng hay file ngoài spec.
- Không chạy lệnh có ghi.

## Tiêu chí hoàn thành
- [ ] Spec có đủ mục: thay đổi, rủi ro, kiểm tra.
- [ ] Nêu rõ tiêu chí nào đã kiểm được từ đường dẫn hoặc kết quả đọc file.
- [ ] Nếu có điểm không rõ: ghi vào open_questions, không tự quyết.

## Quyền hạn và điều kiện dừng
- Tiến hành đọc và phân tích trong phạm vi. Mỗi file chỉ đọc một lần.
- Dừng khi spec đủ mục, hoặc khi gặp điểm cần người quyết định (ghi vào open_questions, không tự chọn).
- Dừng và hỏi trước khi làm bất kỳ việc gì ngoài phạm vi.

## Bằng chứng
Báo kết luận kèm đường dẫn file đã đọc. Không gửi lại nội dung file.

Agentic notice: prompt này dành cho tool agentic có quyền truy cập hệ thống. Kiểm tra phạm vi, quyền và điều kiện dừng trước khi chạy. Đường dẫn và quyền phải khớp với project thực tế.
