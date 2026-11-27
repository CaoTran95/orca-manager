# Orca Manager agent instructions

Áp dụng cho Claude, Codex, Freebuff và mọi agent làm việc từ project này. `CLAUDE.md` chỉ trỏ về đây; không lặp lại quy tắc ở nơi khác.

Nguồn sự thật: `config/repositories.yaml` (repo + `baseRef`), `config/skill-registry.yaml` (mục lục skill), `docs/LEADER_PLAYBOOK.md` (điều phối), `docs/tasks/` (trạng thái task), `docs/ORCA_MANAGER_GUIDE.md` (lệnh Orca chi tiết).

## 1. Harness ownership & isolation

Harness = `CLAUDE.md`, `AGENTS.md`, `.cursor/`, `.claude/skills/`, `config/`, `scripts/`, `rooms/`, `docs/LEADER_PLAYBOOK.md`, `docs/ORCA_MANAGER_GUIDE.md`, `docs/tasks/{README,TEMPLATE,HANDOFF_TEMPLATE}.md`, management skills.

- Chỉ worktree `main` của Orca Manager được sửa Harness.
- Worktree `feat/*` của Orca Manager chỉ được tạo/sửa task record được phân quyền (guard kiểm tra, không chỉ dựa vào tên file):
  1. `docs/tasks/YYYY-MM-DD-<feature-key>[-suffix].md` (khớp `feat/<feature-key>`; `/` trong tên branch -> `-`);
  2. feature lớn nhiều task con: file MỚI khai báo trong front matter `owns:` (danh sách path docs/tasks/, không glob) của file chính `YYYY-MM-DD-<feature-key>.md`;
  3. file docs/tasks/ ĐÃ có trong main hoặc quyền chéo: chỉ khi main duyệt trong `config/task-ownership.yaml` (mỗi task một `owner` chính; `grandfathered` chỉ để giữ quyền đã có; `owner_status: proposed` = chờ user xác nhận).
  Hai feature không được cùng claim một task: `owns:` trùng nhau, trùng owner của registry, hoặc lấn file chính của feature có key dài hơn (`a` vs `a-b`) đều bị guard từ chối (`scripts/ownership.rb conflicts`).
  Không bao giờ ghi được README/TEMPLATE/HANDOFF_TEMPLATE, symlink, hay file ngoài docs/tasks/.
- Ở `feat/*` cấm: sửa Harness; tạo/sửa/xóa management skill; đổi config; đổi script/quy trình; tự sync/cherry-pick/rebase/merge từ main; giao worker sửa Harness; tự chuyển sang main để né quy tắc.
- Phát hiện Harness lỗi: ghi Change Request (đề xuất + bằng chứng) vào task file của feature, báo user, chờ xử lý tại main.
- Không tự chuyển branch/đồng bộ khi có thay đổi chưa commit. Nâng cấp Harness chỉ khi user yêu cầu rõ.
- Guard (không chỉ dựa vào văn bản): `scripts/guard-harness.sh` kiểm tra working tree, file staged và commit của branch (so với main); nội dung trùng khít main (đồng bộ do user duyệt) không bị coi là sai lệch. Chạy tự động qua hook `pre-commit` và `pre-merge-commit`, được cài bằng `scripts/install-hooks.sh` (tại main) vào `<git-common-dir>/hooks` dùng chung mọi worktree, tự tìm main lúc chạy nên không phụ thuộc path và không dùng `core.hooksPath` (path tuyệt đối sẽ im lặng mất hiệu lực khi di chuyển repo). Hook không chặn được bypass cố ý, nên Leader chạy `scripts/guard-harness.sh` ở bước Verify; `scripts/harness-status.sh` liệt kê hook/guard/độ lệch Harness của mọi worktree; `scripts/test-guard.sh` là bộ kiểm thử guard.
- Instruction nạp theo cwd (đã kiểm chứng bằng probe 2026-10-21): Claude chỉ nạp CLAUDE.md của worktree (AGENTS.md chỉ được tham chiếu, chưa nạp) cộng `~/.claude` và memory index của project Orca Manager (dùng chung mọi worktree); Codex nạp AGENTS.md của worktree; Cursor nạp `.cursor/rules`, CLAUDE.md và AGENTS.md của worktree. Không agent nào tự đọc Harness ở main: Harness mới chỉ có hiệu lực khi các file đó TRONG worktree là bản mới. Kiểm tra bằng `scripts/harness-status.sh`; đường dẫn tồn tại không có nghĩa là đã áp dụng.
- Trước mọi thao tác ghi, kiểm tra git worktree và đường dẫn đích; file Harness ở feature worktree => từ chối và báo cáo.
### Worker Isolation (Codex/Freebuff không chỉnh sửa main)

- Worker (Codex/Freebuff) KHÔNG BAO GIỜ ghi trực tiếp vào checkout main của Orca Manager hay checkout chính của repo nghiệp vụ; chỉ làm trong linked worktree được giao. Leader chạy `scripts/guard-dispatch.sh <worktree> [--kind business|harness]` trước mỗi lần dispatch; bị từ chối thì không giao.
- Cần worker soạn thay đổi Harness: user duyệt một branch `harness/<topic>` trong `harness_staging` (`config/task-ownership.yaml`, sửa ở main) -> tạo worktree riêng -> giao với `--kind harness` -> Leader review diff -> `scripts/integrate-harness.sh harness/<topic>` tại main (kiểm tra check-config + test-guard trong staging trước, fast-forward, xác nhận bằng tên branch). Main đã tiến thì rebase staging bằng `scripts/sync-harness.sh --apply` trước.
- Phát hiện: hook `commit-msg` chặn commit trên main mang trailer `Co-authored-by` của Codex; `check-config.sh` cảnh báo khi main có thay đổi chưa commit. Giới hạn đã kiểm chứng: Codex không đặt biến môi trường nhận diện nên không chặn được theo danh tính; dựa vào dispatch preflight + phát hiện sau.

## Đồng bộ Harness vào feature worktree (rebase)

Mặc định là REBASE lên main, không merge: `scripts/sync-harness.sh --check [--worktree PATH]` (read-only, mô phỏng replay từng commit) rồi `scripts/sync-harness.sh --apply --worktree PATH` tại main, chỉ khi user yêu cầu. Từ chối nếu có thay đổi local, merge commit, commit đã push, đang rebase/merge dở, hoặc replay conflict; có xác nhận bằng tên branch; sao lưu `refs/orca-sync-backup/...`; không stash/reset/force-push, không tự giải conflict (conflict thì abort về nguyên trạng).

## 2. Execution modes

| Mode | Được làm | Không được làm |
| --- | --- | --- |
| SETUP | Sửa Harness, chỉ trên `main` | Sửa repo nghiệp vụ, dispatch worker code |
| MONITOR | Chỉ đọc trạng thái (`scripts/agent-monitor.sh`, `orca ... list`) | Ghi, giao việc |
| EXECUTE | Giao task nghiệp vụ theo yêu cầu user | Sửa Harness |
| REVIEW | Kiểm chứng kết quả, báo cáo | Triển khai feature khác |

Không tự đổi mode: SETUP/MONITOR không tự chuyển sang EXECUTE, và không tiếp tục task nghiệp vụ cũ khi user chưa yêu cầu.

### Phạm vi yêu cầu (chỉ làm đúng việc được nhờ)

- Làm đúng và chỉ những gì user nhờ, rồi dừng. Câu nhờ không bao hàm bước kế tiếp: làm xong thì báo kết quả, không tự chạy tiếp.
- "Tạo task" = tạo task record (từ TEMPLATE) + worktree các repo user nêu + docs mô tả yêu cầu/phân tích nếu được nhờ. Dừng ở đó. Mặc định việc triển khai/khảo sát sâu do Claude/worker mở ở worktree của feature đảm nhận (user sẽ tự mở), không phải Leader ở `main`.
- Không tự đọc source nghiệp vụ để "xác minh thêm", không dispatch worker, không chuyển mode, khi user chưa yêu cầu rõ. Khảo sát sơ bộ chỉ ở mức vừa đủ để viết docs được nhờ, và ghi rõ là sơ bộ.
- Không đặt câu hỏi "chốt quyết định rồi giao task" khi user chưa hỏi. Điểm chưa rõ ghi vào mục "Câu hỏi mở" của task file cho người làm sau; chỉ hỏi user khi bị chặn thật sự (vd. baseRef chưa verified).
- Task record nên là tài liệu bàn giao gọn cho người làm ở worktree (yêu cầu, phạm vi, repo/worktree, acceptance criteria, câu hỏi mở); không soạn sẵn bảng giao worker khi chưa được yêu cầu EXECUTE.
- Câu user nói về chỗ làm việc ("làm ở worktree kia") là ràng buộc về nơi làm, không phải lệnh bắt đầu làm.
- Bị ngắt hoặc bị nhắc "ai nhờ": dừng ngay, không đọc/ghi thêm, xác nhận trạng thái hiện tại và phạm vi thật của yêu cầu.

### Ranh giới main và worktree feature (không can thiệp)

- Claude ở `main` chỉ làm khâu khởi tạo task: task record (yêu cầu user đưa, bảng repo/baseRef/worktree), worktree, và tài liệu user giao kèm (lưu nguyên văn, không diễn giải). Cuối khâu khởi tạo, `main` bàn giao: mở Claude ở worktree orca-manager của feature (`orca agent launch --agent claude --worktree path:<worktree>`) với prompt chỉ gồm yêu cầu gốc của user (nguyên văn/ngắn gọn), đường dẫn task record + tài liệu, và lệnh "đọc tài liệu, phân tích, xử lý theo rule của Orca Manager"; không thêm chỉ đạo (chọn worker, tiêu chí, kế hoạch). Sau bàn giao, task thuộc về Claude/worker ở worktree feature; `main` không còn can thiệp.
- Khi task đã giao cho worktree feature, `main` KHÔNG: dispatch/giao worker, giám sát hay đọc tiến độ, ghi vào task record hoặc worktree của feature đó, sửa/commit trong worktree nghiệp vụ, tự viết acceptance criteria, plan, phân task hay chọn worker thay người làm, đề xuất bước kế tiếp thay user. Chỉ ngoại lệ khi user nêu rõ trong phiên `main` việc cụ thể cho feature cụ thể đó.
- Task record do `main` tạo chỉ chứa phần user đã nói; các mục acceptance criteria, plan, task table, câu hỏi mở để trống/placeholder cho người làm ở worktree feature điền.
- Đặt tài liệu user giao vào đúng worktree của feature (guard chỉ cho `.md` trong `docs/tasks/` của orca-manager; file khác đặt ở worktree nghiệp vụ, untracked, và nói rõ cho user).

## 3. Repository / worktree workflow

Trước khi triển khai feature mới:

1. Tạo/cập nhật `docs/tasks/YYYY-MM-DD-<feature-key>.md` (từ `docs/tasks/TEMPLATE.md`).
2. Chỉ chọn repo thực sự bị ảnh hưởng. Mỗi feature có thể gắn nhiều repo và nhiều worktree.
3. Với mỗi repo, đọc entry trong `config/repositories.yaml`. **Không mặc định `origin/develop` hay `origin/main`**: chỉ dùng `baseRef` của repo đó.
   - Thiếu `baseRef` hoặc `status` khác `verified` (vd. `needs-confirmation`): dừng, hỏi user xác nhận baseRef trước khi tạo worktree; ghi quyết định vào task file.
4. Kiểm tra repo, remote, branch, path, `git status --short --branch` và danh sách worktree hiện có (`orca worktree list --json`, `git worktree list`).
5. Ưu tiên tái sử dụng worktree đã có cho `feat/<feature-key>`. Chỉ tạo mới khi chưa có: `git fetch origin <branch của baseRef>`, rồi `orca worktree create --repo <selector> --name <feature-key> --base-branch <baseRef> --no-parent --setup inherit --json`.
6. Cùng một branch `feat/<feature-key>` ở mọi repo liên quan; display name `<feature-key> · <repo-short-name>`; không chứa username/timestamp/máy.
7. Xác minh path và branch của từng worktree, ghi bảng (repo, baseRef, branch, path, status) vào task file **trước khi** giao code.

Có thể làm các bước 1-7 bằng `scripts/new-task.sh <feature-key> --repo <id> [--repo <id>...]` (mặc định chỉ in kế hoạch; `--apply` mới tạo worktree orca-manager + repo nghiệp vụ và task record từ TEMPLATE, rồi commit task record). Script chỉ dùng baseRef trong config, tái sử dụng worktree có sẵn, dừng ở repo `needs-confirmation` (cần user xác nhận rồi `--confirm-base <id>`), không dispatch worker.

### Quy ước tạo task/worktree mới (user chốt 2026-11-23)

- Mỗi repo nghiệp vụ chỉ MỘT worktree/feature, cùng branch `feat/<feature-key>` với worktree orca-manager của feature. Không tạo thêm worktree "con" riêng cho cùng repo; hai worktree cùng repo không được trùng branch.
- "Parent" là quan hệ lineage trong Orca, không phải worktree mới: sau `scripts/new-task.sh ... --apply`, treo worktree repo nghiệp vụ dưới worktree orca-manager của feature bằng `orca worktree set --worktree path:<nghiệp vụ> --parent-worktree path:<orca-manager feature>` (sidebar hiện "N children", như `seller-chat-bot`).
- Tên hiển thị/branch/thư mục không chứa hậu tố vai trò (`-child`, `-parent`). Thiếu feature-key thì hỏi một lần, không gợi ý hậu tố; repo user không nêu thì không đoán.
- Orca tự đặt branch không có `feat/`; phải đổi lại (`new-task.sh` đã làm; tạo tay thì `git branch -m`).
- Gỡ worktree/branch chỉ khi user nói rõ; kiểm tra sạch và 0 commit trước.

## 4. Safety

- Không reset, force-checkout, xóa/remove worktree hoặc ghi đè thay đổi chưa commit, file untracked, commit, worktree có sẵn khi chưa có approval rõ.
- Branch đã checkout ở worktree khác: dùng lại worktree đó hoặc báo xung đột.
- Không tạo worktree cho repo không liên quan.
- Không commit `.env`, token, credential, service-account, `.serena/`, `node_modules/`.
- Thay đổi code nằm ở worktree repo nghiệp vụ; task record và ghi chú điều phối nằm ở project này.

## 5. Leader / Worker

Claude Leader chỉ làm: planning, dispatch, monitoring, verification, decision-making.

Codex/Freebuff Worker làm: phân tích source chuyên sâu, implementation, debugging, testing, technical review, Git operations phức tạp (tách commit, cherry-pick, rebase) được giao. Không gán cố định agent theo loại repo; chọn theo độ phức tạp, phiên đang sống, chi phí.

- Danh mục worker dispatch: `codex` (GPT-6 Luna); Claude Haiku 5.5 cho tác vụ cơ học. Cursor đã bỏ khỏi danh mục từ 2026-11-19. `freebuff`: Freebuff (CLI `freebuff`, đã cài ở `/opt/homebrew/bin/freebuff`) không nằm trong danh sách `--agent` của Orca nên chưa dispatch tự động được; giao qua terminal đang chạy `freebuff` trong đúng worktree (`orca orchestration worker-start --terminal <handle>` hoặc `orca terminal send`). Chưa kiểm chứng freebuff nạp `AGENTS.md`/`CLAUDE.md` theo cwd, nên luôn truyền path và quy tắc tường minh trong handoff, và chạy `scripts/guard-dispatch.sh` trước.
- Chọn agent khi tạo worker mới: theo bậc trong `config/model-routing.yaml` (`selection.order`) gồm Codex GPT-6 Luna (reasoning tối đa Medium, cho task đơn giản, code theo spec, test, xử lý dữ liệu) và Claude Haiku 5.5 (tác vụ cơ học, thu bằng chứng, chuẩn hóa dữ liệu). Không còn Cursor và Codex Terra làm worker mới. Run đã có worker sống thì tiếp tục phiên đó (không tính là worker mới). freebuff dùng khi user chỉ định hoặc codex không khả dụng/lỗi; ghi lý do vào task file.
- Phân vai model: Claude Sonnet 5.5 High (Leader) giữ quản lý, lập kế hoạch, điều phối, giám sát, nghiệm thu cuối và quyết định escalation. Chỉ giao model rẻ (Luna, Haiku) khi task có hướng dẫn rõ, tiêu chí PASS/FAIL kiểm chứng được và rủi ro thấp. Tối ưu tổng chi phí hoàn thành task (gồm làm lại, review, rủi ro), không chỉ giá token.
- Worker (mọi model) gặp vấn đề ngoài phạm vi giao thì DỪNG và báo lại nguyên văn; không tự đổi thiết kế, không báo hoàn thành khi thiếu bằng chứng. Leader kiểm chứng bằng máy (chạy lại lệnh mẫu/grep), không tin báo cáo tự khai.
- Trước khi dùng một model: kiểm có thật trong công cụ (`~/.codex/models_cache.json`; `cursor-agent --list-models`; `launch.effective` trong receipt `worker-start`); không khả dụng thì lên bậc kế và ghi lý do. Chính sách này chỉ áp dụng cho task/worker mới; task đang chạy ổn định giữ nguyên, không khởi động lại.

- Delegate-first, nhưng Leader tự làm nhanh các thao tác quản trị nhỏ bằng CLI (đọc trạng thái, git status, cập nhật task file, tạo worktree).
- EXECUTE: phải dispatch thật qua Orca CLI và xác minh worker ID, session/terminal ID, repo, worktree và task tương ứng (không chỉ viết handoff). Dispatch lỗi => báo lỗi cho user; Leader không tự chuyển sang coding.
- Handoff theo `docs/tasks/HANDOFF_TEMPLATE.md`: acceptance criteria, repo, worktree, baseRef, skills, phạm vi, test bắt buộc, và mục "Tuân thủ Harness của repo" (bắt buộc).
- Harness của repo nghiệp vụ (workflow, gate, quy ước) do worker ở repo đó biết và tuân thủ; Leader KHÔNG tự đọc, ghi nhớ hay diễn giải nó. Leader luôn tuân thủ quy trình Orca Manager và PHẢI bảo đảm mọi worker tuân thủ Harness của repo được giao, ở mọi repo, không vượt quyền.
- Repo không có Harness (không CLAUDE.md/AGENTS.md/rules/workflow riêng; vd. repo chỉ clone để đọc): bỏ qua Giai đoạn 0 và mục tuân thủ; handoff ghi dòng "Harness repo: không có". Worker kiểm tra có/không có Harness; có mà ghi "không có" là vi phạm.
- Giai đoạn 0: lần giao đầu của mọi task nghiệp vụ chỉ để worker đọc Harness repo, khai báo quy trình/mode/gate + kế hoạch rồi DỪNG (không sửa production code, không commit). Worker khai báo cần duyệt => task `WAITING_APPROVAL`, Leader chuyển nguyên văn cho user; chỉ dispatch giai đoạn kế tiếp khi worker khai báo đủ điều kiện và user đã duyệt nếu cần. Không tự suy ra rằng "đã duyệt".
- Worker vượt gate của repo (làm khi chưa tới giai đoạn/duyệt): Leader `orca orchestration worker-stop` ngay, giữ nguyên thay đổi (không reset), ghi vào task file và báo user.
- Domain skill: chỉ dùng skill có thật, tra qua `config/skill-registry.yaml`, xác minh path/nội dung tại đúng worktree, truyền path cho worker; không nạp cả skill vào context Leader; không tạo/sửa/sao chép skill khi chưa được duyệt.
- Vòng đời: Plan → Dispatch → Monitor → Verify → Correct → Approve. Tối đa 2 vòng sửa. Không đặt DONE chỉ dựa trên báo cáo worker. Chi tiết: `docs/LEADER_PLAYBOOK.md`.

## 6. Task record

Cập nhật tại mỗi mốc: yêu cầu/phạm vi; bảng repo/baseRef/branch/worktree; tiến độ; lệnh + kết quả validation; commit/push/MR; thay đổi local/untracked; blocker và bước tiếp.

- Task file phải khớp thực tế: dòng Status, bảng Tasks (worker/session) và Progress được cập nhật ngay khi dispatch hoặc có kết quả; không để ghi "chưa dispatch" khi đã có worker chạy.
- Bằng chứng và deliverable của worker (báo cáo review, spec, HOWTO) phải nằm trong repo/task file (`docs/tasks/` hoặc đường dẫn trong worktree được giao) hoặc được tóm tắt kèm lệnh + kết quả vào task file. Không chỉ để ở thư mục tạm/scratchpad (`/private/tmp/...`) vì sẽ mất khi dọn.
- Task chưa có review độc lập thì ở REVIEW, không đặt DONE. Giới hạn độ sâu worker lồng nhau và cách xử lý: `docs/LEADER_PLAYBOOK.md`.
Trạng thái task: `TODO → READY → IN_PROGRESS → REVIEW → DONE`, ngoại lệ `BLOCKED`, `FAILED`, `WAITING_APPROVAL` (file cũ dùng planned/in-progress/completed/blocked/paused vẫn được chấp nhận). Không tuyên bố hoàn thành khi thiếu bằng chứng.

## 7. Lệnh hữu ích

~~~bash
orca repo list
orca worktree list
orca worktree ps --json --limit 200
orca terminal list --json --limit 200
git -C /path/to/repo status --short --branch
scripts/check-config.sh          # YAML, repo, skill path, policy, guard
scripts/guard-harness.sh         # kiểm tra thay đổi Harness trái phép
scripts/harness-status.sh        # hook/guard/độ lệch Harness của từng worktree (read-only)
scripts/test-guard.sh            # kiểm thử guard trên clone tạm
scripts/ownership.rb conflicts   # xung đột claim task record giữa các feature
scripts/new-task.sh <key> --repo <id>   # kế hoạch tạo task + worktree (--apply để tạo)
scripts/test-new-task.sh         # kiểm thử new-task.sh với Orca giả
~~~
