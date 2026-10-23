# Orchestration design — Run/Task/Dispatch, nested depth, callback

Trạng thái: **DRAFT chờ duyệt** (đã sửa theo yêu cầu: dùng trực tiếp skill Orca, không diễn đạt lại).

## 0. Nguyên tắc: skill Orca là nguồn duy nhất về cách điều phối

- Mọi agent điều phối (Director, Lead, Verifier, Advisor) **phải chạy `orca skills get orchestration` và đọc đủ** trước lần dispatch/chờ đầu tiên của phiên (không chỉ grep; bài học V8). Reference cần đọc theo "action gate" của skill: `orca skills get orchestration --reference references/<file>.md` (hoặc `--full`).
- Tài liệu này **không** chép lại vòng `check/ack`, accounting, retry, recovery, địa chỉ message, xử lý lỗi. Chỗ nào skill đã quy định ghi "**theo skill**" + tên reference. Khi skill đổi theo phiên bản Orca, hành vi đổi theo; tài liệu này chỉ giữ phần *đặc thù công ty* mà skill không có.
- Tuyệt đối không thay bằng subagent không phải Orca (Agent tool của Claude Code, v.v.) cho việc giao worker: skill cấm ("Never substitute a non-Orca subagent tool when Orca orchestration provenance was requested"). Đưa vào spec của mọi Lead/Director.
- Chỉ dùng động từ có trong `orca orchestration --help` (1.4.224) [V2]; không `dispatch --inject`, không `orchestration reset`, không `coordinator-start/stop` (retired).
- Hiệu lực chỉ sau khi bài test nested (Phase 0.5) đạt; đến lúc đó toàn bộ là đề xuất [P].

## 1. Phần đặc thù: ánh xạ vai trò ↔ Orca

| Vai trò | Terminal/Dispatch | Run mà vai trò **sở hữu** | Run mà vai trò là **worker** |
| --- | --- | --- | --- |
| Director (D0) | Claude do user mở trong workspace `project/<id>` | `R-dir` (`--objective "project <id> director"`) | — |
| Lead (D1) | `worker-start` từ Director | `R-lead` (`--objective "project <id> dept <dept>"`), tạo bằng `run-create` **trong terminal của Lead** | Dispatch trong `R-dir` |
| Advisor/Verifier (D1) | `worker-start` từ Director | không cần | Dispatch trong `R-dir` |
| Worker (D2) | `worker-start --run <R-lead>` từ Lead | không | Dispatch trong `R-lead` |

Hệ quả (theo skill): mỗi coordinator chỉ dùng Run của mình; không dặn tầng dưới dùng `--run` của tầng trên (`consumer_fenced`); `run-create` không reset depth, nên không dùng Run để lách [V4].

### 1.1 Lead là vai lai (worker + coordinator) — phần skill chỉ gợi ý

Skill phân hai vai (coordinator / dispatched worker) và chỉ nhắc thoáng "worker tạo Run con" [V7]. Với Lead, đề xuất:

- **Là worker của Director:** làm theo preamble Orca (heartbeat đúng nhịp, `ask` khi cần Director, `worker_done` đúng một lần với `--outcome`). **Đọc chỉ dẫn Director** bằng `check --terminal <handle của chính Lead>` ở mỗi checkpoint tự nhiên và ngay trước `worker_done` (theo skill `worker-contract.md`).
- **Là coordinator của `R-lead`:** vòng chuẩn theo skill, `check` thường (không `--terminal`) cho Run con.
- Lead chỉ gửi `worker_done` về Director **sau** khi mọi worker của `R-lead` đã settle và accounting xong (`worker-list --run <R-lead> --terminal-state reclaimable` = 0).
- Chưa kiểm cách hai luồng `check` phân biệt nhau trong cùng terminal [U1]; T-N1 phải xác nhận.

### 1.2 Làm việc nhiều giai đoạn với cùng một Lead

`worker_done` của Lead settle Dispatch hiện tại (ví dụ sau giai đoạn lập plan). Giao việc tiếp (Implementation Authorization, vòng sửa) **không** dùng `send` vào Dispatch đã settle (playbook: worker đã settle không nhận thêm) mà theo skill "Reuse after settlement" (`coordinator-loop.md`):

```text
orca orchestration worker-show --dispatch <dispatch_id> --json            # lấy handle terminal
orca orchestration worker-start --task <task_mới> --terminal <handle Lead> --worktree <worktree phòng> --json
```

Điều kiện: cùng agent, chọn trước khi ack `worker_done` của giai đoạn trước; nếu không còn việc tiếp thì `worker-retain/release` (theo skill). `R-lead` và ngữ cảnh Lead được giữ nếu dùng lại terminal; nếu release rồi tạo Lead mới thì mất ngữ cảnh ⇒ chỉ làm khi plan/spec đã nằm trong repo phòng để Lead mới đọc lại. Chưa kiểm [U8].

### 1.2b Quy tắc xác nhận bắt đầu lượt (rút từ test, V19)

`worker-start` trả `ready` không đảm bảo agent đã làm việc, và `turnStart` một mình không đủ (Claude trả `observed`, Cursor có thể trả `unsupported` dù chạy bình thường [V22]). Người dispatch **sau mỗi `worker-start`**:

1. `turnStart: observed` ⇒ tiếp tục vòng chuẩn.
2. Khác `observed` (kể cả `unsupported`) ⇒ chờ 60–90 giây rồi kiểm bằng chứng sống: `worker-show`/`worker-list` có `lastHeartbeatAt`, `activity=working`, hoặc liveness `live` ⇒ đã chạy, **không** can thiệp.
3. Chỉ khi vẫn không có heartbeat/activity **và** tail terminal còn nguyên prompt chưa gửi (`[Pasted text …]` trong khung nhập) ⇒ gửi **đúng một** `orca terminal send --terminal <handle worker> --enter`, ghi giờ + lý do vào task record và `log.md` (can thiệp thủ công, phạm vi hẹp).
4. Sau Enter vẫn không chạy ⇒ không gửi thêm; báo lên cấp trên (`escalation`/`ask`); không stop/abandon khi chưa có bằng chứng agent đã thoát (skill).

Đây là ngoại lệ có giới hạn và có căn cứ trong skill (xử lý "submit chưa xác nhận" ở `recovery-and-cleanup.md`), không phải quyền gõ chen vào worker đang chạy. `--wait-submit` chỉ dùng được khi gửi kèm `--text`.

### 1.3 Director kéo dài nhiều ngày

Skill yêu cầu coordinator chỉ kết thúc lượt khi mọi Dispatch đã settle và đã báo cáo từng Task. Director chạy cả dự án nhiều giai đoạn ⇒ đề xuất: mỗi *giai đoạn* (B, E, F, G) là một đợt dispatch; Director chỉ kết thúc lượt ở ranh giới giữa các giai đoạn (mọi Dispatch đợt đó đã settle, accounting = 0), báo user, rồi sang đợt kế. Trong đợt: `check --wait` luân phiên. Cách đan xen với input của user trong chat chưa kiểm [U4].

## 2. Phần đặc thù: luồng một dự án (chỉ nêu điểm khác skill)

```text
Director: run-create → worker-start --spec <Planning Request> --worktree <repo phòng> --agent claude --model <routing> --effort <routing>   (mỗi phòng một lần)
Director: check --wait (vòng theo skill)
Lead:     run-create → worker-start --run <R-lead> --spec <handoff> --agent cursor|codex   (xen kẽ theo AGENTS §5)
...
```

- Mỗi spec đủ 5 mục theo skill (Target, Change, Constraints, Ownership, Observable acceptance) + ID dự án/phòng/task + đường dẫn project record. Mẫu: `department-protocol.md`.
- Placement: Lead ở worktree repo phòng `feat/<id>` (D2 đã chốt); Worker ở worktree riêng; một writer mỗi worktree; `guard-dispatch.sh` trước mỗi dispatch. Worktree do script tạo (giữ rule baseRef verified), không dùng `new-child/new-top-level` mặc định.
- Chọn worker: giữ rule AGENTS §5; đếm theo Run của từng Lead; freebuff không nằm trong `--agent` [V3].
- Launch model/effort theo `model-routing.md`; luôn đối chiếu `launch.requested` vs `launch.effective`.

## 3. Phân cấp việc khi có sự kiện (phần đặc thù — hành vi chi tiết **theo skill**)

| Sự kiện (nhận bởi coordinator) | Hành vi chi tiết | Việc đặc thù công ty |
| --- | --- | --- |
| `worker_done` | theo skill (validate Dispatch, xử lý trước ack, accounting) | ghi `worker_result` + ID vào task record **trước ack**; Worker xong ≠ Lead xác nhận ≠ Verifier đạt |
| `question` | `reply` theo skill | vượt thẩm quyền (kiến trúc/contract/phạm vi): Lead `ask` lên Director; Director hỏi user, **không tự trả lời thay user** |
| `escalation` | theo skill | Lead→Director, Director→user; ghi `log.md` |
| `nested_worker_depth_exceeded` | theo skill/playbook: dừng, không lách | báo blocker lên Director→user; phương án hợp lệ (a)(b)(c) dưới đây |
| `consumer_fenced` | theo skill `worker-contract.md` | dừng, không retry; ghi nguyên nhân (dùng Run của tầng khác) |
| Worker failed/blocked, timeout, session recovery | theo skill `recovery-and-cleanup.md` | giới hạn nghiệp vụ **2 vòng sửa/phần** (rule AGENTS) ngoài circuit-break 3 lần của Orca; trạng thái ghi vào task record |
| Duplicate/replayed delivery | theo skill (`check` phát lại tới khi ack) | khóa idempotent theo `message_id/dispatch_id` ghi ở `log.md` để không làm lại việc đã làm |
| Khôi phục Director/Lead | `run-use`, `worker-list`, `check --peek` theo skill | nguồn sự thật: project record (commit) → `worker-list --run` → terminal; ID Run/Task/Dispatch ghi **ngay** khi tạo |

Phương án hợp lệ khi depth không cho phép (trình user duyệt, không tự quyết): (a) user nâng Nested worker depth trong app; (b) Lead chỉ-đọc và dừng ở plan, Director dispatch worker từ `R-dir` (mất tầng Lead→Worker); (c) chấp nhận "chưa có review độc lập" như playbook hiện nay. Không có phương án dùng đường vòng qua runtime.

## 4. Bảng tuân thủ skill (mỗi luật → thiết kế đáp ứng → trạng thái)

Trạng thái: **TEXT** = đáp ứng theo đối chiếu văn bản (chưa chạy thật) · **TEST** = cần bài test mới kết luận · **N/A**.

| Luật của skill | Đáp ứng trong thiết kế | TT |
| --- | --- | --- |
| Đọc đủ skill trước khi dispatch | §0, bắt buộc trong spec Director/Lead | TEXT |
| `worker-start` là đường thường; không `dispatch --inject` để lách | §0 | TEXT |
| Mỗi coordinator một Run; không dùng Run tầng khác | §1 | TEXT / TEST (T-N1b) |
| Tạo Run không reset depth; không lách | §1, §3 | TEXT / TEST (T-N1b) |
| Task spec 5 mục | §2 + mẫu protocol | TEXT |
| `worker_done` đúng một lần, `--outcome` tường minh, chỉ từ terminal được dispatch | §1.1 | TEXT / TEST |
| Đọc follow-up bằng `check --terminal <handle>`; `consumer_fenced` ⇒ dừng | §1.1 | TEXT / TEST |
| Ack sau khi xử lý; xử lý idempotent với replay | §3 | TEXT / TEST (O-07) |
| Accounting: reuse/retain/release; `reclaimable`=0 trước khi kết thúc lượt | §1.1, §1.3 | TEXT / TEST (O-01) |
| Timeout/rỗng = checkpoint; chỉ bằng chứng positive mới stop/abandon/retry | §3 → theo skill | TEXT |
| Release không thay bằng `terminal close` | §3 → theo skill | TEXT |
| Retry chỉ với `--retry-of` + `--task`, repeat placement; circuit-break 3 lần | §3 → theo skill | TEXT / TEST (O-06) |
| Mutation mất phản hồi ⇒ `request-show` + `--retry-request` | §3 → theo skill | TEXT / TEST (O-09) |
| Không dùng subagent không phải Orca | §0 | TEXT |
| Gửi chỉ dẫn worker đang chạy bằng `send --to dispatch:<id>`, không `terminal send` vào TUI | theo skill; `LEADER_PLAYBOOK` đã có | TEXT |
| Launch model/effort: `--effort` cần `--model`; so `requested` vs `effective` | `model-routing.md` | TEXT / TEST (T-N1) |
| Folder workspace/WSL/remote | **Ngoài phạm vi** (chỉ local worktree) | N/A |
| Lead vừa worker vừa coordinator | §1.1 — **suy luận, skill không mô tả trọn** | **TEST (T-N1)** |
| Terminal dùng lại cho Dispatch kế (`--terminal`) giữ `R-lead` | §1.2 | **TEST** |
| Director nhiều giai đoạn, kết thúc lượt ở ranh giới đợt | §1.3 | **TEST (T-N3)** |

## 5. Giới hạn runtime chưa xác minh (tổng hợp)

| ID | Nội dung | Test |
| --- | --- | --- |
| U1 | ~~D0→D1→D2 depth=2; Lead vai lai~~ **ĐÃ XÁC MINH [V15]**; còn mở: Director mở trong workspace dự án, hai luồng `check` cùng terminal Lead (chưa lẫn trong test) | T-N1 (xong) |
| U2 | `sonnet`+`high` **ĐÃ XÁC MINH [V16]**; `haiku`/effort khác/Cursor/Codex model chưa | T-N1 (một phần) |
| U3 | **ĐÃ XÁC MINH [V21]** cùng Run Director | T-N2 (xong) |
| U4 | Director chat + `check --wait`, kết thúc lượt giữa các đợt | T-N3 |
| U8 | Dùng lại terminal Lead (`--terminal`) giữ ngữ cảnh/`R-lead`; `run-use` phục hồi | T-N5 |

Nếu T-N1 thất bại ở U1: **dừng và báo blocker**, trình phương án (a)(b)(c) §3; không tự phá giới hạn runtime. Sau mỗi lần nâng cấp Orca: đọc lại skill (`orca skills get orchestration`) và chạy lại T-N1.
