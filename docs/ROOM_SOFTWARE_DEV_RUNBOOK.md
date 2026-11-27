# Runbook: phòng Software Development (PILOT)

Tài liệu này là quy trình tiếp nhận task khi người dùng yêu cầu dùng phòng Software Development. Trạng thái: **pilot** (`rooms/software-dev/room.yaml`). Không thay đổi kiến trúc ở đây.

## 1. Nhận diện
Kích hoạt khi người dùng nói một trong các cụm: "dùng phòng Software Development", "chạy trong phòng software-dev", "room software-dev". Không yêu cầu người dùng mô tả lại kiến trúc, model, vai trò hay workflow: mọi thứ lấy từ `rooms/software-dev/` và runbook này.

Thông tin cần có từ người dùng: (a) yêu cầu task, (b) repo đích (id trong `config/repositories.yaml`), (c) tiêu chí nghiệm thu nếu có. Tier mặc định **T1**; dùng T0 cho việc nhỏ không cần phòng, T2 cho việc phức tạp (sprint contract).

## 2. Chuẩn bị repo và worktree
- Repo: chỉ dùng entry `status: verified` trong `config/repositories.yaml`. Thiếu hoặc chưa verified: dừng và hỏi người dùng.
- Repo Worktree: tái dùng worktree đang có (`orca worktree list --json`) nếu cùng repo; chỉ tạo mới khi chưa có, bằng `orca worktree create --repo id:<id> --name <tên> --base-branch <baseRef> --json` với `baseRef` lấy đúng từ config. Không reset hay ghi đè worktree có sẵn.
- Manager Worktree: nơi điều phối; theo quy ước `docs/tasks/` của feature.

## 3. Bắt đầu phòng (task record trước khi triển khai)
```
scripts/room-run.sh start <key> --repo <repo-id>=<worktree-path> --request "<yêu cầu>" --ac <file-AC-nháp> --tier T1 --apply
```
- `<key>`: kebab-case chữ thường (ví dụ `add-subtract-2026-11`).
- File AC nháp: `ID | mô tả | script|evidence|judgment | cách kiểm`. Ghi rõ đây là bản nháp; bản duyệt đến ở bước 5.
- Room được pin theo commit SHA; định nghĩa đang chạy không đổi khi `room.yaml` đổi sau đó.

## 4. Planner (Claude Sonnet, leaf)
1. `P=$(scripts/room-run.sh render <key> dispatch-planner --repo <repo-id>)` → khuôn Planner đã điền từ ledger.
2. `scripts/room-run.sh dispatch <key> planner --worktree <wt> --spec "$P" --apply`.
3. Chờ `orca orchestration worker-show --dispatch <id> --json` có `status: completed`. Lấy kết quả từ `worker-read --source transcript` hoặc `worker_done`, lưu spec vào `runtime/rooms/handoff/<key>/spec.md`.
4. Lưu danh sách AC đã duyệt vào file, rồi đồng bộ vào ledger:
   `scripts/room-run.sh ac-sync <key> --planner-dispatch <id> --file <file-AC-duyệt>`
   Đây là bước bắt buộc: Generator không được dispatch nếu chưa có `ac_approved`. Sau khi Generator được dispatch, AC bị khóa.
5. `scripts/room-run.sh session <key> <id> --state settled` rồi `release --apply`.

Planner chạy một lần mặc định; chạy lại chỉ khi cần và tối đa 1 lần (`planner_reruns_max`).

## 5. Generator (Codex GPT-6 Luna, medium)
1. `G=$(scripts/room-run.sh render <key> dispatch-generator --repo <repo-id> --spec runtime/rooms/handoff/<key>/spec.md)`, rồi `scripts/room-run.sh dispatch <key> generator --worktree <wt> --spec "$G" --apply`.
2. Chờ `status: completed` trên Orca. **Không phụ thuộc `worker_done`**: Codex có thể không gửi.
3. Xác nhận bằng bằng chứng cơ học:
   `scripts/room-run.sh confirm <key> <repo-id> <dispatch-id> [--expect-sha <sha Codex báo>]`
   Lệnh kiểm: Orca `completed`, có commit mới trên base, HEAD nằm trên base, worktree sạch, file thay đổi nằm trong scope. Thất bại thì không tiếp tục; xem `problems` trong kết quả.

## 6. Cổng cơ học và vòng sửa
1. `scripts/room-run.sh gates <key> <repo-id> --sha <head>`.
2. Gate FAIL: `scripts/room-run.sh fix <key> --reason "<gate nào, lỗi gì>"`. Render khuôn sửa lỗi kèm log gate (vòng sửa tối đa theo tier, T1 = 2):
   `F=$(scripts/room-run.sh render <key> dispatch-generator-fix --repo <repo-id> --sha <head> --failed-gate G-test --gate-log runtime/rooms/gates/<key>/logs/<sha12>-G-test.log --spec <spec>)`
   rồi dispatch Generator với `$F`. Quay lại bước 5.
3. Gate PASS: sang bước 7. Evaluator không được chạy khi gate FAIL.

## 7. Evaluator (Claude Haiku, không effort)
1. `scripts/room-run.sh pack <key> evaluator --sha <head>` → lấy đường dẫn pack. Render `E=$(scripts/room-run.sh render <key> dispatch-evaluator --repo <repo-id> --sha <head> --pack <pack>)`, rồi dispatch `evaluator --spec "$E"`.
2. Chờ `completed`, lấy đầu ra từ transcript, lưu thành file verdict.
3. `scripts/room-run.sh verdict <key> <file>`. Helper kiểm định dạng, head_sha, gate và việc bằng chứng trích được từ pack/diff.
   - `rejected`: gửi một lượt sửa định dạng qua terminal của Evaluator (`orca terminal send` + `wait tui-idle`), không dispatch lại. Nếu vẫn sai, escalate.
   - `NEEDS_WORK`: quay lại vòng sửa (bước 6) nếu còn lượt.
   - `NEEDS_REVIEW`: báo người dùng, không tự chốt PASS.
   - `PASS`: chỉ hợp lệ cho đúng head hiện tại. Nếu head đổi sau đó, phải nghiệm thu lại.
4. Evaluator tối đa 3 lượt mỗi task (T1).

## 8. Kết thúc
- Đóng mọi phiên: `session --state settled` rồi `release --apply`. Phiên bị gián đoạn: `stop --apply`.
- Báo người dùng: verdict, head_sha, gate, số vòng sửa, đường dẫn ledger `runtime/rooms/ledger/<key>.json`.
- Không đưa thay đổi vào repo nghiệp vụ nếu người dùng chưa duyệt.

## Khuôn dispatch (Prompt Master)
- Nguồn: skill `prompt-master` (`~/.claude/skills/prompt-master`). Khuôn trong `rooms/software-dev/templates/` là bản đã áp dụng nguyên tắc của skill: Template M cho Claude (Planner, Evaluator), Template N cho Codex (Generator), có cảnh báo agentic khi agent có quyền sửa file hoặc chạy lệnh.
- Không gọi LLM riêng để tối ưu prompt. Khuôn được điền bằng `room-run render` từ ledger: yêu cầu gốc, AC đã duyệt, scope, lệnh kiểm từ `gates/`. Không ai gõ lại các trường này, nên không đổi yêu cầu hay tiêu chí.
- Khuôn được lấy từ snapshot đã pin khi task start. Muốn đổi khuôn thì sửa `templates/` trên `main` và start task mới.
- Evaluator: khuôn có sẵn định dạng đầu ra bắt buộc, vì lần E2E đầu Haiku đã trả văn xuôi.
- Mọi quyền hạn và model vẫn theo `room.yaml`. Khuôn không thay đổi chúng.

## Giới hạn cố định (T1)
- `max_active_sessions` 3; `max_fix_rounds` 2; `evaluator_runs_max` 3; `planner_reruns_max` 1.
- Timeout: planner 15 phút, generator 30 phút, evaluator 10 phút.

## Đã biết (chưa phải blocker)
- Codex không luôn gửi `worker_done`: dùng `confirm`.
- Haiku đôi khi trả văn xuôi: helper từ chối an toàn; sửa một lượt qua terminal.
- Số liệu token/chi phí chưa ghi tự động.
- Sandbox vẫn được đăng ký trong Orca, chưa có lệnh gỡ.
