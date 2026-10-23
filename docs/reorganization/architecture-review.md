# Architecture review — hệ thống Orca Manager hiện tại

Trạng thái: **DRAFT chờ duyệt** · Ngày audit: 2026-10-23 · Phạm vi: Phase 0 (chỉ đọc, chưa đổi Harness).

Ký hiệu dùng trong toàn bộ bộ tài liệu `docs/reorganization/`:
`[V#]` = đã xác minh (có bằng chứng, mục 2) · `[U#]` = chưa xác minh (mục 3) · `[P]` = đề xuất mới, chưa tồn tại.

## 1. Hệ thống hiện tại tóm tắt

Orca Manager V1 = một Claude **Leader** (ở `Orca Manager/main`) giao việc trực tiếp cho worker Cursor/Codex/Freebuff trong linked worktree `feat/<feature-key>`. Không có server/DB; chỉ Markdown + YAML + shell/Ruby/Python.

| Lớp | Thành phần | Quy mô |
| --- | --- | --- |
| Quy tắc | `AGENTS.md` (117 dòng, nguồn duy nhất), `CLAUDE.md`, `.cursor/rules/orca-manager.mdc` | 3 file |
| Vận hành | `docs/LEADER_PLAYBOOK.md` (149), `docs/ORCA_MANAGER_GUIDE.md` (343) | 2 file |
| Cấu hình | `config/repositories.yaml` (17 repo), `skill-registry.yaml` (12 skill), `task-ownership.yaml` | 3 file |
| Bản ghi | `docs/tasks/` (9 file: 6 task record + README/TEMPLATE/HANDOFF_TEMPLATE) | feature-centric |
| Script | `new-task`, `guard-dispatch`, `guard-harness`, `harness-status`, `sync-harness`, `integrate-harness`, `install-hooks`, `check-config`, `orca-status`, `agent-monitor` (+`agent_monitor.py` 2017 dòng, `monitor_html.py`), `ownership.rb`, 3 bộ `test-*.sh` | ~4200 dòng |
| Runtime | Hook `pre-commit`, `pre-merge-commit`, `commit-msg` cài ở common-dir | 3 hook |

Mô hình cốt lõi: **feature = một nhánh `feat/<key>` ở mọi repo liên quan + một task record**; Leader là điểm điều phối duy nhất; quyền ghi Harness chỉ ở `main`; worker bị cô lập khỏi checkout chính.

## 2. Sự kiện đã xác minh

| ID | Sự kiện | Bằng chứng |
| --- | --- | --- |
| V1 | Orca app + CLI `1.4.224` chạy, runtime reachable | `orca --version`, `orca status` (2026-10-23) |
| V2 | CLI có đủ động từ orchestration: `run-create/use/list/show`, `worker-start/show/read/stop/abandon/release/retain/list`, `check`, `send`, `reply`, `ask`, `task-*`, `gate-*`, `request-show`, `dispatch` | `orca orchestration --help` |
| V3 | `worker-start --agent` nhận: claude, codex, cursor, antigravity, muse, zcode, opencode, opencode2. **Không có freebuff.** `--model` là id provider mờ (opaque); `--effort` bắt buộc đi kèm `--model`; cả hai không dùng chung `--terminal`; phải so `launch.requested` với `launch.effective` | `worker-start --help`; skill `references/coordinator-loop.md` |
| V4 | Run chỉ là namespace + inbox, không lập lịch/đặt worker. Mỗi coordinator gắn một Run; dùng Run của tầng khác gây `consumer_fenced`; tạo Run mới **không** reset nested depth | skill `orchestration` (đọc đủ, bản `--full`, 814 dòng) |
| V5 | `check` trả FIFO delivery cũ nhất và phát lại tới khi `--ack`; `worker_done` tự settle Task/Dispatch; 3 lần wait rỗng → `worker-list`; completion accounting = reuse/retain/release; chỉ bằng chứng *positive* (exited) mới cho phép stop/abandon/retry | skill, mục Canonical loop + recovery |
| V6 | Retry bằng `--task <id> --retry-of <dispatch>`; sau 3 lần fail liên tiếp Task bị circuit-break; mutation lỗi phản hồi dùng `request-show` + `--retry-request` | skill `recovery-and-cleanup.md` |
| V7 | Địa chỉ `dispatch:<id>`, `run:<id>`, nhóm `@all/@cursor/...`: nhóm chỉ phủ Dispatch của **Run của người gửi**; worker tạo Run con chỉ gọi được worker của Run con, không gọi sibling | skill `messaging-and-gates.md` |
| V8 | Lần chạy `seller-chat-bot` (2026-10-23): Claude "trưởng dự án" bị `consumer_fenced`, "độ sâu run tối đa 1" ⇒ không giao được cursor/codex, tự làm hết, không có review độc lập; worker xóa `.serena/` | `docs/tasks/2026-10-22-seller-chat-bot.md` (worktree seller-chat-bot), dòng 288 |
| V9 | Nested worker depth là cài đặt trong app Orca (không đổi được bằng CLI); user đặt **2** ngày 2026-10-23. **Chưa có test sau khi đổi** | `docs/LEADER_PLAYBOOK.md` mục "Mô hình điều phối nhiều tầng" |
| V10 | Agent nạp chỉ dẫn theo **cwd** của worktree: Claude nạp CLAUDE.md, Codex nạp AGENTS.md, Cursor nạp `.cursor/rules` + CLAUDE.md + AGENTS.md; không agent nào đọc Harness ở main | `AGENTS.md` §1 (probe 2026-10-21) |
| V11 | Baseline kiểm thử: `check-config.sh` → `repos=17 skills=12 problems=0` (kèm 4 WARN owner `proposed`, 2 WARN chồng quyền); `test-guard.sh` 35/0; `test-new-task.sh` 32/0; `test-sync.sh` **treo khi chạy nền không TTY** (không có kết quả, xem validation-plan §1) | chạy 2026-10-23 |
| V12 | Hook ở common-dir **gọi `scripts/guard-harness.sh` của main lúc chạy** ⇒ sửa guard ở main có hiệu lực ngay với mọi worktree (blast radius lớn) | `AGENTS.md` §1 (guard), `harness-status.sh` |
| V13 | 5 worktree feature của Orca Manager đang tồn tại: `content-translation-ai`, `orca-manager-task-workflow`, `hermes-qa-support-tools`, `rea`, `seller-chat-bot` | `git worktree list` |
| V14 | Guard hiện tại chỉ cho `feat/*` ghi `docs/tasks/*`; không có khái niệm project/department/role | `scripts/guard-harness.sh` |
| V15 | **Chuỗi D0→D1→D2 chạy thật với depth=2**: Claude (Leader ở main) → Lead `claude·sonnet·high` (dispatch `depth:1`) → worker cursor/codex (`depth:2`); Lead tự `run-create` Run riêng, giao 2 worker, release, báo lên Director; kết quả khớp kiểm độc lập (`git`) | Task record `docs/tasks/2026-10-23-orch-nested-smoke.md` (worktree orch-nested-smoke), Run `run_c44590e9cb6e`/`run_2275645e7fc1` |
| V16 | `worker-start --agent claude --model sonnet --effort high` được nhận; `launch.effective` = `launch.requested` | receipt `worker-start` (2026-10-23) |
| V17 | Lead dùng lại terminal cho Dispatch mới bằng `worker-start --task|--spec --terminal <handle> --worktree path:<wt>` giữ nguyên `R-lead`; dispatch cũ thành `retained`; terminal dùng lại luôn `retained` khi release | cùng nguồn V15 |
| V18 | Lead dùng Run của Director bị `consumer_fenced` ("worker-start requires the coordinator terminal currently bound to the Task Run"); worker depth 2 chưa có Run riêng cũng nhận `consumer_fenced` | cùng nguồn V15 |
| V20 | **Giới hạn độ sâu đã quan sát thật**: worker depth 2 (có Run riêng) `worker-start` ⇒ `nested_worker_depth_exceeded`, message "Sub-worker dispatch is not permitted at depth 3 (max 2). Complete this task yourself.", `effectsApplied:false`, `nextSteps` gồm "Settings -> Orchestration -> Nested worker depth". Tạo Run riêng không né được | task record smoke, vòng 3 |
| V21 | **Lead↔Lead nhắn được**: Lead A `send --from <handle A> --to dispatch:<dispatch Lead B>` (cả hai là dispatch trong Run của Director) ⇒ `ok`, B nhận qua `check --terminal` (type `status`) | task record smoke, vòng 3 |
| V22 | Với worker Cursor, receipt `turnStart` có thể là `unsupported` dù agent chạy bình thường (lúc đó `worker-show` có heartbeat, activity=working, liveness=live). Với Claude là `observed`. Vì thế `turnStart` một mình không đủ chứng minh kẹt | task record smoke, vòng 3 |
| V19 | **`worker-start` có thể báo `ready` khi Cursor chưa bắt đầu lượt**: prompt dán vào khung nhập (`[Pasted text +82 lines]`, Cursor Agent v2026.10.22) nhưng không được gửi; receipt dừng ở `input_accepted`, không `turn_started`, liveness `unverifiable/missing_status`. Một `orca terminal send --terminal <h> --enter` gỡ được. `--wait-submit` đòi `--text` | cùng nguồn V15 |

## 3. Chưa xác minh (cần test, xem `validation-plan.md`)

| ID | Câu hỏi | Rủi ro nếu sai |
| --- | --- | --- |
| U1 | ~~Với depth = 2, chuỗi D0→D1→D2 chạy được?~~ **ĐÃ XÁC MINH [V15]** (Director là phiên Leader ở main; chưa thử Director mở trong workspace `project/<id>`) | — |
| U2 | ~~`sonnet high` được chấp nhận?~~ **ĐÃ XÁC MINH cho `sonnet`+`high` [V16]**; `haiku`, effort khác, Cursor/Codex model chưa kiểm | Không ép được model reporting worker |
| U3 | ~~Lead gọi `send --to dispatch:<id>` tới Lead khác?~~ **ĐÃ XÁC MINH [V21]** (cùng Run của Director). Chưa kiểm khi hai Lead thuộc hai Director/Run khác | — |
| U4 | Director tương tác (chat với user) dùng `check --wait` luân phiên có chặn input user không? | Giám sát và chat xung đột |
| U5 | Claude Code `permissions.deny` trong `.claude/settings.json` có áp dụng cho agent do `worker-start` khởi chạy ở cwd đó? Chặn được `Bash` ghi file? | Không ép được "Lead/Director không code" bằng kỹ thuật |
| U6 | Lead đọc song song một worktree trong khi worker ghi có an toàn (không khóa)? | Đọc file dở dang; cần worktree riêng cho Lead |
| U7 | Xác nhận gate bằng TTY (`/dev/tty`) có hoạt động khi user chạy `! cmd` trong phiên Claude? | Cơ chế chống tự phê duyệt yếu hơn dự kiến |
| U8 | Session recovery: Director/Lead khởi động lại có `run-use --id` lấy lại Run và nhận lại delivery chưa ack? | Mất trạng thái điều phối khi crash |

## 4. Bảng đánh giá thành phần

Quy ước: KEEP · REFACTOR · REPLACE (bằng Orca Orchestration chính thức) · REMOVE (đề xuất, cần user duyệt) · ADD.

### 4.1 Quy tắc và tài liệu

| Thành phần | Quyết định | Lý do / thay đổi |
| --- | --- | --- |
| `AGENTS.md` | **REFACTOR** | Giữ vai trò nguồn duy nhất. Thêm mục *Organization* (vai trò, depth, ma trận quyền) trỏ `config/organization.yaml`; viết lại mục "Leader/Worker" thành vai trò HQ operator + Director/Lead/Worker. Giữ nguyên Harness ownership, Worker Isolation, Safety, Request scope |
| `CLAUDE.md` | **REFACTOR** nhỏ | Hiện "Claude là Leader"; vai trò thật lấy từ spec/preamble (Director, Lead, Verifier...), mặc định ở `main` = HQ operator |
| `.cursor/rules/orca-manager.mdc` | **KEEP** (+1 dòng trỏ role) | Đã trỏ về AGENTS.md |
| `docs/LEADER_PLAYBOOK.md` | **REFACTOR** → tách | Phần "Kỷ luật orchestration" và "Mô hình nhiều tầng" **KEEP** (bài học thật, V8). Các đoạn mô tả lại vòng check/ack/release chép từ skill ⇒ **REPLACE** bằng "chạy `orca skills get orchestration`". Tách thành `HQ_PLAYBOOK`, `DIRECTOR_PLAYBOOK`, `LEAD_PLAYBOOK` |
| `docs/ORCA_MANAGER_GUIDE.md` | **KEEP** | Đúng và đang dùng. Mục 1 nhắc dashboard `~/Desktop/android/hermes/Orca Manager` ngoài repo: chưa xác minh còn tồn tại, nên đánh dấu |
| `README.md` | **REFACTOR** (Phase 7) | Cập nhật mô hình mới |
| `docs/tasks/*` (task cũ, TEMPLATE, HANDOFF_TEMPLATE) | **KEEP** | Là định dạng legacy, vẫn dùng cho feature-level; HANDOFF_TEMPLATE tái dùng cho Lead→Worker |

### 4.2 Cấu hình

| Thành phần | Quyết định | Lý do |
| --- | --- | --- |
| `config/repositories.yaml` | **KEEP** | Nguồn baseRef/status; phòng chỉ *tham chiếu* id repo. Ghi nhận: `commerce-cronjob-backend` còn `needs-confirmation` |
| `config/skill-registry.yaml` | **KEEP** | Phòng tham chiếu `(repo, skill id)`. Lưu ý: `id` **không duy nhất** (`bidu-workflow`, `bidu-debugging`, `create-page` xuất hiện 2 lần ở 2 repo) ⇒ khóa là cặp `(repo,id)` |
| `config/task-ownership.yaml` | **REFACTOR** (đóng băng) | Chỉ còn phục vụ `docs/tasks/` legacy + `harness_staging`. Quyền ghi project dùng quy tắc theo branch `project/<id>` (không cần registry) |
| `config/departments.yaml` | **ADD** | Đăng ký phòng: repo, phạm vi, skill, baseRef (qua repo), test, handoff, worker cho phép |
| `config/organization.yaml` | **ADD** | Vai trò, depth, ma trận quyền, từ vựng trạng thái |
| `config/model-routing.yaml` | **ADD** | Vai trò → agent/model/effort + fallback, tách khỏi logic |

### 4.3 Script

| Script | Quyết định | Lý do / thay đổi |
| --- | --- | --- |
| `new-task.sh` | **REFACTOR** | Tách `create_wt` + kiểm baseRef thành `scripts/lib/worktree.sh`; `new-task.sh` giữ nguyên hành vi (32 test hiện có là hợp đồng hồi quy); `project-new.sh` dùng lại thư viện |
| `guard-dispatch.sh` | **REFACTOR** | Giữ nguyên Worker Isolation. Thêm `--role` (`lead|worker|verifier|advisor`), `--project`; dispatch implementation chỉ khi project ở trạng thái `APPROVED/IMPLEMENTING` có bản ghi phê duyệt khớp hash plan |
| `guard-harness.sh` | **REFACTOR** (rủi ro cao, V12) | Thêm nhánh `project/<id>` ghi được đúng `projects/<id>/**`; không nới `feat/*`. Làm ở nhánh `harness/*` staging, chạy `test-guard.sh` mở rộng trước khi vào main |
| `ownership.rb` | **KEEP** | Chỉ cho `docs/tasks/`; project không dùng |
| `harness-status.sh` | **KEEP** (+ liệt kê worktree `project/*`) | Đọc-only, hữu ích |
| `sync-harness.sh` | **KEEP** | Rebase an toàn, đã test; áp dụng được cho `project/*` (chỉ cần kiểm lại điều kiện `feat/*` ở bước kiểm CLAUDE.md) |
| `integrate-harness.sh` | **KEEP** | Đường duy nhất để worker soạn Harness an toàn; dùng cho chính cuộc cải tổ nếu giao worker |
| `install-hooks.sh`, `check-config.sh` | **KEEP** / **REFACTOR** nhỏ | `check-config` thêm validate `departments/organization/model-routing` và chặn `opus` mặc định |
| `agent-monitor.sh` + `agent_monitor.py` + `monitor_html.py` | **KEEP** (+ cột Project/Dept/Role ở Phase 5) | Đọc-only, đã kiểm, gom nhiều Run; phụ thuộc schema CLI 1.4.224 nên cần test khi Orca nâng cấp. Không viết lại |
| `orca-status.sh` | **REMOVE** (đề xuất, Phase 7) | Trùng `agent-monitor.sh --once` và `orca worktree ps`; chỉ còn được nhắc ở playbook mục "Tối ưu token". Cần user duyệt vì đang có tài liệu trỏ tới |
| `test-guard.sh`, `test-new-task.sh`, `test-sync.sh` | **KEEP** + mở rộng | Là lưới an toàn hồi quy |
| Dispatch/monitoring tự chế | — | Repo **không** có runtime điều phối tự xây; không có gì để REPLACE ở script. Phần REPLACE chỉ là văn bản playbook chép lại skill |
| `scripts/project-new.sh`, `project-dept-add.sh`, `project-status.sh`, `project-gate.sh`, `project-archive.sh`, `lib/worktree.sh` | **ADD** | Xem `migration-plan.md` Phase 1–6 |

## 5. So sánh cũ ↔ mới

| Khía cạnh | V1 (hiện tại) | Mô hình mới [P] |
| --- | --- | --- |
| Đơn vị công việc | Feature + task record | **Dự án** (nhiều phòng) chứa task theo phòng |
| Người điều phối | Một Leader ở `main` | Director/dự án (D0) → Lead/phòng (D1) → Worker (D2) |
| Người user làm việc cùng | Leader chung cho mọi feature | Một Director riêng mỗi dự án, workspace riêng |
| Phân tích chuyên môn | Worker | Lead đọc source + viết plan; Worker thực thi |
| Phê duyệt | Quy ước trong playbook | Gate có bản ghi (`approvals/AP-*.md`), Director không tự duyệt |
| Kiểm định | Leader tự verify, tối đa 2 vòng sửa | Verifier độc lập (D1) + Lead xác nhận cấp phòng |
| Phối hợp liên repo | Leader tổng hợp | Lead↔Lead qua Contract + Decision Record |
| Model | Không cấu hình tập trung | `config/model-routing.yaml` |
| Trạng thái hoàn thành | `DONE` một mức | Tách 4 mức: worker xong / Lead xác nhận / Verifier đạt / Chủ dự án nghiệm thu |
| Giữ nguyên | Harness ownership, Worker Isolation, baseRef verified, Safety, Request scope, guard + hook + sync, monitor | (không đổi) |

## 6. Điểm yếu của V1 là lý do cải tổ (có bằng chứng)

1. **Leader nghẽn cổ chai + dễ làm thay**: V8 — khi không giao được worker, tầng giữa tự làm hết và không có review độc lập.
2. **Verify do chính người điều phối**: không có tầng độc lập (V1 chỉ "reviewer worker" khi phức tạp).
3. **Không có đơn vị dự án**: nhiều feature đồng thời dùng chung một Leader/memory index (V10: memory project dùng chung mọi worktree) ⇒ nguy cơ lẫn context.
4. **Phê duyệt chỉ là văn bản**: không có artefact kiểm tra được.
5. **Hạ tầng nested chưa kiểm chứng sau khi chỉnh cài đặt** (V9, U1).

## 7. Kết luận audit

- Không có thành phần nào cần xóa gấp; chỉ 1 đề xuất REMOVE (`orca-status.sh`) và nó để Phase 7.
- Phần lớn công sức là **ADD** (config + project record + 5 script nhỏ) và **REFACTOR có kiểm soát** hai script rủi ro (`guard-harness.sh`, `guard-dispatch.sh`) với lưới test sẵn có.
- Việc đầu tiên và bắt buộc trước mọi thứ: **test nested nhỏ** (validation-plan T-N1) để trả lời U1–U3 trước khi cam kết kiến trúc.
