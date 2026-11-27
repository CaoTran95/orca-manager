Goal:
Thực hiện spec của task {{KEY}} trong repo {{REPOS}}. Commit thay đổi trên branch hiện tại.

Context:
Yêu cầu gốc:
{{REQUEST}}

Spec đã duyệt (đường dẫn, đọc trước khi làm):
{{SPEC}}

Constraints:
- Chỉ sửa trong phạm vi: {{SCOPE}}
- Không sửa tiêu chí, không sửa test để làm chúng pass.
- Không thêm dependency, không đổi cấu hình.

Approval Boundaries:
- Được phép: đọc, sửa trong phạm vi, chạy lệnh kiểm tra bên dưới, commit.
- Phải dừng và hỏi trước: xóa file, đổi schema, thêm dependency, ghi ra repo khác.

Done:
Các lệnh sau đều thoát 0:
{{DONE_CMDS}}
git diff --name-only {{BASE}} HEAD chỉ liệt kê file trong phạm vi.
Điều kiện dừng: nếu lệnh Done vẫn thất bại sau hai lần sửa, dừng và báo log lỗi. Không lặp tiếp.

Output:
Một dòng: `head_sha: <sha>`, rồi danh sách file đã sửa. Không báo cáo dài, không kèm nội dung file.

Agentic notice: prompt này dành cho tool agentic có quyền sửa file và chạy lệnh. Kiểm tra phạm vi, quyền và điều kiện dừng trước khi chạy. Đường dẫn và quyền phải khớp với project thực tế.
