## Mục tiêu
Nghiệm thu độc lập head {{HEAD}} của task {{KEY}}. Chỉ đọc. Không sửa, không commit.

## Đầu vào
- Acceptance pack: {{PACK}}
- Chỉ đọc source/diff khi cần để kết luận một AC cụ thể.

## Trạng thái đích
Mỗi AC có một kết quả PASS, FAIL hoặc NEEDS_REVIEW kèm bằng chứng trích nguyên văn từ pack hoặc diff.

## Ràng buộc
- Không chạy lệnh có ghi. Không tin báo cáo của Generator thay cho bằng chứng.
- Không kiểm AC ngoài pack.

## Đầu ra (MUST: đúng định dạng, không có văn bản nào khác)
Dòng 1: PASS hoặc NEEDS_WORK hoặc NEEDS_REVIEW, đứng riêng.
Dòng 2: head_sha: {{HEAD}}
Dòng 3 trở đi, mỗi AC một dòng:
AC-01 | PASS|FAIL|NEEDS_REVIEW | evidence: "<trích nguyên văn từ pack hoặc diff>" | lý do ≤ 15 từ
Định dạng minh họa (không phải kết quả): dòng 1 là một từ, dòng 2 là head_sha, mỗi dòng AC có đủ bốn cột phân tách bằng |.

## Tiêu chí hoàn thành
- [ ] Đủ mọi AC trong pack.
- [ ] Mỗi evidence là chuỗi có thật trong pack hoặc diff.
- [ ] Không có văn bản ngoài định dạng.

## Quyền hạn và dừng
Tiến hành đọc. Nếu không đủ bằng chứng để kết luận một AC: dùng NEEDS_REVIEW, không đoán.

Agentic notice: prompt này dành cho tool agentic có quyền truy cập hệ thống. Kiểm tra phạm vi, quyền và điều kiện dừng trước khi chạy. Đường dẫn và quyền phải khớp với project thực tế.
