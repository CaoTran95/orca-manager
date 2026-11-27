# Orca Manager V1 — Leader playbook

Quy tắc ràng buộc nằm ở `AGENTS.md` (nguồn duy nhất); playbook này mô tả cách vận hành. Không xây thêm server, DB hay web app.

## Vai trò và mode

- **Claude Leader**: planning, dispatch, monitoring, verification, decision-making. Delegate-first; tự làm nhanh các thao tác quản trị nhỏ bằng CLI (đọc trạng thái, `git status`, cập nhật task file, tạo/tái sử dụng worktree).
- **Codex/Freebuff Worker**: phân tích source chuyên sâu, implementation, debugging, testing, technical review, Git phức tạp được giao. Không gán cứng agent theo loại repo.
- **Mode** (user quyết định, không tự đổi): SETUP (sửa Harness, chỉ ở `main`), MONITOR (chỉ đọc), EXECUTE (giao task nghiệp vụ), REVIEW (kiểm chứng, không triển khai feature khác).
- **Harness ownership**: Harness chỉ sửa ở Orca Manager/main. Ở `feat/*` chỉ ghi `docs/tasks/` của chính feature; lỗi Harness => ghi Change Request vào task file, báo user, chờ main xử lý. Guard: `scripts/guard-harness.sh`.

## Nguồn sự thật

| Cần biết | Xem ở |
| --- | --- |
| Repo, base branch | `config/repositories.yaml` |
| Skill nào ở repo nào | `config/skill-registry.yaml` (chỉ là mục lục) |
| Trạng thái feature/task | `docs/tasks/YYYY-MM-DD-<feature-key>.md` |
| Worktree/terminal/agent thực tế | `orca worktree list/ps --json`, `orca terminal list --json` |
| Agent gần thời gian thực | `scripts/agent-monitor.sh --once` hoặc `--watch 5` |
| Cách dùng orchestration | `orca skills get orchestration`, `orca skills get orca-cli` |

Skill vận hành dùng bản chính thức của Orca (`orchestration`, `orca-cli`); không tạo skill quản trị trùng lặp. Domain skill thuộc repo nghiệp vụ: không tạo/sửa/sao chép.

## Quy trình một feature

1. **Intake**: ghi yêu cầu, acceptance criteria, repo bị ảnh hưởng vào task file (từ TEMPLATE.md). Chia task theo repo, đánh dấu dependency và task chạy song song.
2. **Chuẩn bị worktree** (theo AGENTS.md mục 3; có thể dùng `scripts/new-task.sh <key> --repo <id>` rồi thêm `--apply`): đọc `baseRef` + `status` của từng repo trong `config/repositories.yaml` (không mặc định develop/main; thiếu hoặc chưa `verified` => hỏi user trước). Kiểm tra repo, remote, branch, path, `git status`, `orca worktree list --json`; ưu tiên tái sử dụng worktree của `feat/<feature-key>`; chỉ tạo mới khi chưa có: `git fetch origin <branch của baseRef>` rồi
   `orca worktree create --repo <selector> --name <feature-key> --base-branch <baseRef> --no-parent --setup inherit --json`
   Ghi repo/baseRef/branch/path/status vào bảng worktree **trước khi** giao code.
3. **Chọn worker**: phiên đang sống có thể tiếp tục (`orca terminal list --json`) thì dùng lại. Tạo worker mới thì chọn theo `config/model-routing.yaml` (`workers.models`, `selection`): Codex GPT-6 Luna (Low/Medium) cho task đơn giản, code theo spec, test, xử lý dữ liệu; Haiku 5.5 cho tác vụ cơ học, thu bằng chứng, chuẩn hóa dữ liệu. Thứ tự ưu tiên Codex Luna → Haiku tùy độ khó, chi phí, khả năng thực thi. Cursor đã bỏ từ 2026-11-19. Chỉ giao model rẻ khi có hướng dẫn rõ + PASS/FAIL kiểm chứng được + rủi ro thấp; handoff ghi dòng "gặp vấn đề ngoài phạm vi thì dừng và báo lại, không đổi thiết kế". Truyền `--model/--effort` theo bảng, kiểm model khả dụng trước (`~/.codex/models_cache.json`) và đọc `launch.effective`. Leader tự review, nghiệm thu, quyết định escalation. `freebuff` dùng khi user chỉ định hoặc codex không khả dụng, giao qua terminal đang chạy `freebuff` trong đúng worktree (`--terminal <handle>`), ghi lý do vào task file. Không gán cứng agent theo công nghệ. Một worktree chỉ một worker ghi tại một thời điểm.
4. **Tra skill**: lấy skill từ registry theo repo + loại task, kiểm tra file tồn tại trong worktree được giao (`test -f "<worktree>/<path>"`), ghi path vào handoff. Chỉ truyền path, không đọc nội dung vào context Leader. Chưa xác minh Codex/Cursor tự nhận skill giống nhau nên luôn truyền path tường minh.
5. **Giao việc** bằng `docs/tasks/HANDOFF_TEMPLATE.md` (trước đó chạy `scripts/guard-dispatch.sh <worktree>`; worker không bao giờ làm ở checkout main/primary):
   - Giao có giám sát: `orca orchestration run-create --objective "<feature>" --json`, rồi `orca orchestration worker-start --spec "<handoff>" --worktree path:<path> --agent codex --json` (theo bậc ở bước 3); chờ bằng `orca orchestration check --wait --types worker_done,escalation,question --json`.
   - Giao đơn giản/không giám sát: dùng `orca-cli` (terminal tới phiên có sẵn bằng `orca terminal send`).
   Không khởi chạy trùng: kiểm tra `orca worktree ps --json` và `orca orchestration worker-list` trước.
   **Tuân thủ Harness repo (repo nào có Harness; repo không có Harness thì ghi dòng "Harness repo: không có" và bỏ qua GĐ0)**: handoff phải giữ nguyên mục "Tuân thủ Harness của repo" và nêu "Giai đoạn giao lần này". Lần giao đầu của task nghiệp vụ luôn là Giai đoạn 0 (worker đọc Harness repo, khai báo quy trình/gate + kế hoạch, DỪNG; không sửa production code). Leader không đọc hay diễn giải quy trình repo; khi worker khai báo cần duyệt thì đặt `WAITING_APPROVAL` và chuyển nguyên văn cho user. Chạy `scripts/guard-dispatch.sh <worktree> --handoff <file-spec>` để kiểm tra spec có mục bắt buộc.
   **Xác minh dispatch thật** (chỉ ở EXECUTE): sau khi giao, đối chiếu `orca orchestration worker-list` / `orca terminal list --json` để có worker ID, session/terminal ID, repo, worktree và task khớp với task table; ghi vào task file. Dispatch lỗi => báo lỗi cho user kèm output; Leader không tự chuyển sang coding.
6. **Theo dõi theo checkpoint** (không đọc log liên tục): khi có `worker_done`/escalation, hoặc khi người dùng yêu cầu. Trạng thái agent lấy bằng `scripts/agent-monitor.sh` (một lần hoặc `--watch 5`), không đọc log và không gọi AI cho mỗi lần refresh. Đọc kết quả giới hạn: `orca orchestration worker-read` / `orca terminal read` với giới hạn nhỏ. Timeout/empty không phải thất bại; không stop/retry khi chưa có bằng chứng tiến trình đã thoát.
7. **Verify**: xem bên dưới. Chưa đạt -> gửi chỉnh sửa cụ thể bằng `orchestration send` (worker đang chạy có giám sát) hoặc `terminal send` (chỉ khi giao đơn giản không giám sát) thay vì tự sửa.
8. **Approve & báo cáo**: cập nhật task file, tổng hợp tiến độ/test/blocker/quyết định cần người dùng duyệt.

## Mô hình điều phối nhiều tầng và giới hạn Orca

- Hai mô hình: (a) Leader ở `main` giao thẳng worker (độ sâu 1); (b) Leader giao cho một Claude chạy ở worktree feature, Claude đó tự giao codex (độ sâu 2). (a) chỉ khi user yêu cầu rõ ngay trong phiên `main` cho một feature cụ thể. Mặc định cho task mới: `main` chỉ khởi tạo task (record + worktree + tài liệu) rồi dừng; user mở Claude ở worktree feature và đó là mô hình (b) (xem AGENTS.md, "Ranh giới main và worktree feature").
- Orca giới hạn **Nested worker depth** (Settings → Orchestration trong app Orca; không đổi được bằng CLI). Đã đặt **2** (2026-10-23, user xác nhận) để (b) chạy được. Không nâng lên 3+: thêm tầng tự giao việc làm khó theo dõi, tốn chi phí, khó quy trách nhiệm; worker chỉ implement/review, không điều phối. Tạo Run mới không reset độ sâu của người gọi.
- Lỗi `nested_worker_depth_exceeded` / `Sub-worker dispatch is not permitted at depth N`: kiểm tra cài đặt trên, không né bằng cách tạo run con. Chưa thể nâng => người ở tầng đó tự làm và ghi rõ "chưa có review độc lập", hoặc Leader giao reviewer từ run của Leader.
- Lỗi `consumer_fenced`: một terminal đang hành động thay cho phiên khác (vd. gọi `worker-start` trên Run do Leader tạo). Mỗi tầng tạo và dùng Run của chính mình (`run-create` rồi `worker-start --run`), không dùng Run của tầng trên.
- Sau khi đổi cài đặt, kiểm bằng một worker nhỏ (vd. review chỉ đọc) trước khi giao việc lớn.
- Task chưa có review độc lập thì ở REVIEW, chưa DONE.

### Kỷ luật orchestration (rút từ lần chạy seller-chat-bot, 2026-10-23)

- Đọc ĐẦY ĐỦ `orca skills get orchestration` trước khi dispatch lần đầu; không chỉ grep. Thiếu bước này dẫn tới các lỗi bên dưới.
- Giao việc: `run-create` rồi `worker-start --spec`, mỗi lần một Task/attempt. Spec có đủ năm mục: đích, thay đổi, ràng buộc, quyền sở hữu, tiêu chí nghiệm thu quan sát được.
- Mỗi terminal điều phối gắn một Run duy nhất. Không dặn tầng dưới dùng `--run` của tầng trên (gây `consumer_fenced`); tầng dưới tạo Run riêng (cần Nested worker depth đủ).
- Nhận kết quả: dùng `check --wait` theo vòng lặp chuẩn và ACK delivery sau khi xử lý. Không ack thì Orca phát lại tin cũ (`replayed=True`), tin `worker_done`/`question` mới bị kẹt phía sau và bị bỏ sót. Sau khi nhận `worker_done`, đối chiếu đúng dispatch/task/outcome rồi mới coi là xong.
- Gửi chỉ dẫn cho worker đang chạy bằng `orchestration send` (hàng đợi bền vững, worker đọc ở điểm kiểm tra); không `terminal send` vào TUI của worker đang làm việc (không theo chuẩn, Orca có thể ghi nhận "takeover").
- Completion accounting sau `worker_done`: chọn đúng một việc cho worker đó: dùng lại terminal, `worker-retain` hoặc `worker-release`. Kiểm bằng `worker-list --terminal-state reclaimable` (phải về 0). Worker retained do `user_takeover` (user đang dùng phiên chat) thì giữ nguyên, không release.
- Không tin "xong" của worker: kiểm `git status` và chạy lệnh kiểm tra độc lập; đối chiếu `worker-list` với `scripts/agent-monitor.sh` để chắc worker chạy thật.

## Delegate → Verify → Correct → Approve

Chỉ đặt DONE khi đủ bằng chứng theo acceptance criteria. Lời báo "xong" của worker không đủ.

Kiểm tra tối thiểu, ưu tiên rẻ trước:
- `git -C <worktree> status --short --branch` và `git diff --stat <base>...HEAD` (đúng repo/branch, đúng phạm vi).
- Chạy lại lệnh test/build chính trong handoff (tự chạy hoặc yêu cầu output thật); ghi lệnh + kết quả.
- Đọc diff chọn lọc ở file rủi ro cao (contract/API, migration, security), không đọc toàn bộ source.
- Tuân thủ Harness repo: báo cáo worker có mục 6 (quy trình đã áp dụng, gate đã qua + path bằng chứng, gate chờ duyệt) và bằng chứng tồn tại thật (`test -f`, `git status`). Thiếu khai báo/bằng chứng = chưa tuân thủ: vòng sửa, hoặc `worker-stop` ngay nếu worker đang vượt gate. Leader chỉ kiểm có/không có bằng chứng, không đánh giá nội dung quy trình repo.
- Tương thích API/dependency giữa các repo trước khi chuyển REVIEW -> DONE.
- Có runtime verification khi acceptance yêu cầu.

Đi sai hướng: gửi hướng dẫn ngắn nêu điều sai + tiêu chí đúng. Thay đổi kiến trúc hoặc contract -> WAITING_APPROVAL và hỏi người dùng.

## Trạng thái

`TODO → READY → IN_PROGRESS → REVIEW → DONE`; ngoại lệ: `BLOCKED`, `FAILED`, `WAITING_APPROVAL`.
(Task file cũ dùng planned/in-progress/completed/blocked/paused; V1 chấp nhận cả hai, ưu tiên bộ mới ở mục task bên trong file.)

## Khởi động lại / resume

1. Đọc task file của feature (`docs/tasks/`), bảng worktree và task table.
2. Đối chiếu thực tế: `scripts/agent-monitor.sh --once`, hoặc trực tiếp `orca worktree list --json` (path/branch còn tồn tại?), `git status` từng worktree, `orca terminal list --json` / `orca orchestration worker-list` (worker còn sống? session id).
3. Chỉ phân tích lại phần lệch trạng thái; ghi chênh lệch vào task file rồi tiếp tục.

## Theo dõi agent trong Terminal

`scripts/agent-monitor.sh` là dashboard read-only, giao diện tối, trong Terminal. Không tạo server, không gọi AI mỗi lần refresh, không tạo/dừng agent, không sửa worktree và không đổi task.

Cài giao diện tương tác một lần: `python3.11 -m pip install -r scripts/requirements-agent-monitor.txt` (gói `textual`). Không có Textual thì script in một khung chữ.

```bash
scripts/agent-monitor.sh
scripts/agent-monitor.sh --once
scripts/agent-monitor.sh --watch 5
scripts/agent-monitor.sh --all
scripts/agent-monitor.sh --feature <feature-key>
scripts/agent-monitor.sh --detail
scripts/agent-monitor.sh --json
scripts/agent-monitor.sh --html ~/.cache/orca-manager/agent-monitor.html [--watch 5]
scripts/agent-monitor.sh --office ~/.cache/orca-manager/agent-office.html --watch 5
```

Giao diện HTML (chỉ đọc, không server): `--html FILE` ghi một trang HTML; thêm `--watch 5` thì ghi lại mỗi 5 giây (kèm file `.data.js` cạnh đó); trang tự nạp dữ liệu mới không cần reload (giữ bộ lọc, vị trí cuộn) và báo khi dữ liệu cũ. `<meta refresh>` và `location.reload` không hoạt động trong trình duyệt nhúng của Orca nên không dùng. Mở trong Orca (đã kiểm chứng trình duyệt nhúng mở được file://): `orca tab create --url file://$HOME/.cache/orca-manager/agent-monitor.html --worktree path:<đường dẫn Orca Manager>`.


Văn phòng 3D (chỉ đọc, cùng nguồn dữ liệu và cơ chế làm mới như `--html`): `--office FILE [--watch 5]` (mã ở `tools/agent-office/`, xem README ở đó) ghi trang văn phòng 3D bằng Three.js nhúng sẵn (chạy offline, không CDN). Mỗi repo trong `config/departments.yaml` và `config/repositories.yaml` là một phòng; mỗi session thật là một người ngồi ở ghế đúng vai (Lead = claude, Worker = cursor/codex; trụ sở có Operator, Director, Verifier, Advisor, Reporting). Đang làm thì gõ phím, chờ thì giơ tay, bị ngắt/không rõ thì xám; mặc định chỉ hiện session đang làm hoặc chờ, ô kiểm "Hiện cả session đã xong / không rõ" hiện hết. Kéo để xoay, Shift+kéo để dịch, cuộn để thu phóng, bấm người/ghế để xem chi tiết. Ghế trống nghĩa là không có session nào xếp vào vai đó, không bịa người. Mở trong Orca giống trang `--html` (`orca tab create --url file://$HOME/.cache/orca-manager/agent-office.html ...`).

Không truyền chế độ thì dashboard mở trên terminal và tự làm mới mỗi 5 giây, không in chồng bảng. `--once` in một ảnh tĩnh. `--json` xuất một object có `summary`, `orchestration` và `manual`. `--watch` cùng `--json`, hoặc khi stdout không phải terminal, in từng dòng/khung rồi lặp lại.

Mặc định chỉ hiện session đang hoạt động hoặc cần chú ý. Trong dashboard: `/` tìm, ô Repo và Feature để lọc, `s` chuyển trạng thái, `a` hiện cả session đã hoàn thành, `esc` xóa lọc, `q` thoát. Chọn một dòng để xem panel chi tiết. `--all` và `--feature` đặt bộ lọc ban đầu. `--detail` chỉ thêm session id ở bản chữ dự phòng; dashboard và `--once` luôn có panel chi tiết.

Mỗi dòng có Agent, Repo, Feature/Task, Worktree (khi terminal đủ rộng) và Activity. Ba trạng thái tách riêng: Activity của agent, Terminal (CONNECTED / DISCONNECTED / UNKNOWN) và Task. Cảnh báo và lỗi CLI chỉ nằm ở Diagnostics, không nằm trong bảng. Terminal còn kết nối không được tính là agent đang chạy. Thiếu dữ liệu thì Activity là `UNKNOWN`, không phải Working, IDLE hay DONE.

Summary đếm Sessions, Working, Waiting, Completed, Interrupted/Unknown. Mỗi lần refresh gọi `worktree ps`, `terminal list`, `run-list` và `worker-list` một vòng. Khi `worker-list` đã phủ mọi Run thì không gọi lại theo từng Run. `task-list` chỉ gọi cho Run có worker. `worktree list` và `repo list` chỉ gọi khi `worktree ps` không đủ để gắn repo.

## Giới hạn Leader

Hạn chế implement nghiệp vụ, debug lỗi đơn giản, đọc toàn bộ source, tải log lớn. Giao worker; chỉ kéo bằng chứng ngắn. Không tự reset, force push, xóa worktree, merge vào branch bảo vệ, hay chỉnh checkout chính của repo nghiệp vụ.

## Retry, escalation và phê duyệt

- Tối đa **2 vòng sửa** cho mỗi task: mỗi vòng nêu phần không đạt + tiêu chí đúng + phạm vi được sửa. Sau vòng 2 vẫn lỗi -> `FAILED`/`BLOCKED`, escalate cho người dùng kèm bằng chứng.
- Phần phức tạp (security, migration, contract liên repo) giao reviewer độc lập (worker/agent khác với người implement) và chỉ nhận báo cáo ngắn.
- Cần người dùng duyệt (`WAITING_APPROVAL`) trước: merge/push, baseRef chưa verified, thay đổi kiến trúc hay API contract, xóa/reset worktree, tạo worktree mới ở repo `needs-confirmation`, bổ sung domain skill. Leader không tự push hay merge.

## Tối ưu token

- Thu thập trạng thái bằng script/CLI, không dùng AI: `scripts/agent-monitor.sh --once`, `scripts/orca-status.sh [feature-key]`, `scripts/check-config.sh`, `git status/diff --stat`.
- Chỉ đọc phần cần cho quyết định hiện tại; worker đọc source và skill. Báo cáo worker <= 15 dòng; log dài lưu file và truyền path.
- Tiếp tục phiên worker đang sống (`orca terminal list`) thay vì khởi động lại; không phân tích lại feature khi task file còn hợp lệ.
- Không bỏ test/review để tiết kiệm token.

## Kiểm tra cấu hình

`scripts/check-config.sh` (read-only): YAML hợp lệ, trường baseRef/status của từng repo, mọi repo resolve qua Orca, mọi skill path tồn tại, không còn rule lỗi thời (mặc định develop/main), hooks guard đã bật. Chạy sau khi sửa Harness.
`scripts/guard-harness.sh` (read-only): ở feature worktree báo file Harness bị sửa/commit trái phép; chạy qua hook và ở bước Verify (hook không chặn được bypass cố ý). `scripts/harness-status.sh`: hook/guard/độ lệch Harness từng worktree. `scripts/test-guard.sh`: kiểm thử guard trên clone tạm (chạy sau khi sửa guard). Cài hook: `scripts/install-hooks.sh` tại main.

Feature lớn nhiều task con: file mới khai báo `owns:` trong front matter của file chính (`---\nowns:\n  - docs/tasks/<ngày>-<tên>.md\n---`); file đã có trong main hoặc quyền chéo do main duyệt trong `config/task-ownership.yaml` (mỗi task một owner). Guard từ chối khai báo `owns:` trùng claim của feature/registry khác; kiểm tra bằng `scripts/ownership.rb conflicts`. Leader ở feature worktree chỉ khai báo `owns:` trong file chính của mình, không tự sửa registry.

## Đồng bộ Harness sang feature worktree

Feature worktree không tự sync; Harness mới chỉ có hiệu lực khi CLAUDE.md/AGENTS.md trong chính worktree là bản mới (đã kiểm chứng: Claude/Codex/Cursor nạp theo cwd). Kiểm tra bằng `scripts/harness-status.sh` và `scripts/sync-harness.sh --check`. Đồng bộ bằng REBASE qua `scripts/sync-harness.sh --apply --worktree <path>` tại main, chỉ khi user yêu cầu, dừng agent đang ghi trước. Worktree có thay đổi local thì user commit/xử lý trước; không stash/rebase/merge thay user.

## Roadmap (chưa triển khai)

- V2: đồng bộ Base.vn MCP; quét/cập nhật registry định kỳ; Orca Automations theo lịch.
- V3: điều phối theo sự kiện/giám sát liên tục; dashboard riêng nếu Orca chưa đủ.

## Bài học từ lần dispatch thực tế (Hermes T2, 2026-10-21)

- **Follow-up sau `worker_done`**: worker đã settle không nhận thêm qua `orchestration send`. Gửi vòng sửa vào terminal worker đang sống: `orca terminal send --terminal <handle> --enter --text "<yêu cầu sửa cụ thể>"`, chờ `orca terminal wait --terminal <handle> --for tui-idle`, rồi đọc kết quả giới hạn bằng `orca terminal read --terminal <handle> --limit 40`. Ack delivery cũ bằng `orchestration check --ack <delivery_id>`. Tính vào giới hạn 2 vòng sửa; ghi vòng vào task file.
- **Worktree thiếu môi trường chạy test** (ví dụ `.venv`): không cài/tạo venv trong repo và không để worker tự cài. Tìm môi trường sẵn có của cùng repo (`ls -d <workspaces>/<repo>/*/.venv`), chỉ cho worker dùng để chạy (không sửa), nêu rõ đường dẫn trong yêu cầu sửa. Không có môi trường phù hợp -> `BLOCKED`, ghi lý do, hỏi người dùng; không báo test pass khi chưa chạy.

## Phòng Software Development (pilot)
Khi người dùng yêu cầu dùng phòng Software Development, làm theo `docs/ROOM_SOFTWARE_DEV_RUNBOOK.md` (tiếp nhận, Planner, Generator, cổng cơ học, Evaluator, kết thúc). Định nghĩa phòng: `rooms/software-dev/`; công cụ hỗ trợ: `scripts/room-run.sh`.
