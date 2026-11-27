Goal:
Sửa lỗi cổng cơ học của task {{KEY}} ở repo {{REPOS}}. Commit thay đổi trên branch hiện tại.

Context:
Lỗi (gate {{FAILED_GATE}} tại {{HEAD}}), trích log:
{{GATE_LOG}}

Spec gốc (đường dẫn): {{SPEC}}

Constraints:
- Chỉ sửa trong phạm vi: {{SCOPE}}
- Không sửa test để làm chúng pass. Sửa đúng nguyên nhân trong code.
- Không mở rộng tính năng ngoài lỗi này.

Approval Boundaries:
- Được phép: đọc, sửa trong phạm vi, chạy lệnh kiểm tra, commit.
- Phải dừng và hỏi trước: mọi thay đổi ngoài phạm vi, xóa file, thêm dependency.

Done:
Các lệnh sau đều thoát 0:
{{DONE_CMDS}}
Điều kiện dừng: nếu lệnh Done vẫn thất bại sau hai lần sửa, dừng và báo log lỗi. Không lặp tiếp.

Output:
Một dòng: `head_sha: <sha>`. Không báo cáo dài.

Agentic notice: prompt này dành cho tool agentic có quyền sửa file và chạy lệnh. Kiểm tra phạm vi, quyền và điều kiện dừng trước khi chạy. Đường dẫn và quyền phải khớp với project thực tế.
