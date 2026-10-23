# Organization model — sơ đồ tổ chức và quyền hạn

Trạng thái: **DRAFT chờ duyệt** · Ký hiệu `[V#]/[U#]/[P]` xem `architecture-review.md`.
Mọi nội dung ở đây là **đề xuất [P]** trừ chỗ có `[V#]`.

## 1. Sơ đồ

```text
                         Chủ dự án (user)
                               │  chỉ làm việc với Director; duyệt tại các gate
                               ▼
  ┌─────────────────────────────────────────────────────────────┐
  │ Trụ sở `headquarters` = repo Orca Manager (main)             │
  │  config: organization · departments · model-routing ·        │
  │          repositories · skill-registry                        │
  │  HQ operator (Claude ở main): tạo dự án, bảo trì Harness      │
  └───────────────┬─────────────────────────────────────────────┘
                  │ project-new.sh  → workspace project/<id>
                  ▼
        ┌───────────────────────────┐          depth 0
        │ Giám đốc dự án (Director) │  Claude Sonnet·High
        └──┬────────┬────────┬──────┘
           │        │        │          Run của Director
   ┌───────▼──┐ ┌───▼────┐ ┌─▼──────────┐ ┌──────────┐
   │ Lead     │ │ Lead   │ │ Technical  │ │ Verifier │   depth 1
   │ phòng A  │ │ phòng B│ │ Advisor    │ │ độc lập  │   Claude Sonnet·High
   └──┬───┬───┘ └──┬─────┘ └────────────┘ └──────────┘
      │   │ Run của Lead A    │ Run của Lead B
   ┌──▼┐ ┌▼──┐          ┌────▼┐
   │W1 │ │W2 │          │ W1  │                                depth 2
   │cur│ │cdx│          │ cur │   Cursor ưu tiên → Codex → xen kẽ
   └───┘ └───┘          └─────┘
```

Phối hợp ngang giữa Lead A ↔ Lead B: qua **Contract + Decision Record** (file canonical) và message best-effort [U3].

## 2. Vai trò

Identifier cố định (dùng trong YAML, task record, preamble).

| Role id | Tên | Depth | Model·Effort | Khởi tạo bởi | Số lượng/dự án |
| --- | --- | --- | --- | --- | --- |
| `headquarters` | Trụ sở (repo, không phải agent) | — | — | — | 1 |
| `hq_operator` | Claude ở `Orca Manager/main` (SETUP/MONITOR) | 0 | user chọn | user | 1 phiên |
| `project_director` | Giám đốc dự án | 0 | Sonnet·High | **user mở** trong workspace dự án | 1 |
| `department_lead` | Trưởng phòng | 1 | Sonnet·High | Director (`worker-start`) | 1 / phòng tham gia |
| `technical_advisor` | Cố vấn kỹ thuật | 1 | Sonnet·High | Director, theo nhu cầu | 0..n (mỗi lần gọi một Task) |
| `verifier` | Kiểm định viên độc lập | 1 | Sonnet·High | Director | 1 / lượt kiểm định |
| `worker` | Nhân viên | 2 | Cursor → Codex (xen kẽ) | Lead (`worker-start` trên Run của Lead) | tùy |
| `reporting_worker` | Báo cáo/tóm tắt (tùy chọn) | 1 hoặc 2 | Haiku·Low | Director hoặc Lead | 0..n |

Không dùng Opus mặc định. Depth tối đa 2; không tạo depth 3 [V4, V9].
Director do user mở nên model/effort do user đặt (`/model`, `/effort`) — Harness chỉ **ghi và kiểm** (project-status in cảnh báo nếu khác routing), không ép được [U2].

## 3. Quyền hạn — ma trận

`R` đọc · `W` ghi · `—` cấm · `A` được ghi qua script/lệnh đã định · `✓` được

| Hành động | Director | Lead | Advisor | Verifier | Worker | User |
| --- | --- | --- | --- | --- | --- | --- |
| Đọc project record | R | R | R | R | R (phần task của mình) | R |
| Ghi `projects/<id>/` — requirements, plan tổng hợp, decisions, log | W | — | — | — | — | — |
| Ghi `projects/<id>/departments/<dept>/` (plan, sign-off, report) | — | W (chỉ phòng mình) | — | — | — | — |
| Ghi `projects/<id>/verification/` | — | — | — | W | — | — |
| Commit trong workspace dự án | ✓ (duy nhất) | — | — | — | — | — |
| Đọc source repo phòng | không cần | R | R | R | R/W (worktree được giao) | R |
| **Sửa source repo phòng** | **—** | **—** | **—** | **—** | **W** (phạm vi + ownership được giao) | — |
| Tạo/sửa Harness | — | — | — | — | chỉ ở `harness/*` được duyệt | duyệt |
| Tạo worktree phòng | A (`project-dept-add.sh`) | — | — | — | — | — |
| Dispatch worker | — | ✓ (Run của Lead) | — | — | — | — |
| Dispatch Lead / Advisor / Verifier | ✓ (Run của Director) | — | — | — | — | — |
| Phê duyệt kế hoạch (G1) / nghiệm thu (G3) / thay đổi contract đã đóng băng | **—** (chỉ trình + ghi lại) | — | — | — | — | **✓ duy nhất** |
| Xác nhận chuyên môn cấp phòng | — | ✓ | — | — | — | — |
| Phán quyết PASS/FAIL/BLOCKED | — | — | — | ✓ | — | — |
| Merge/push | — | — | — | — | — | duyệt (giữ rule hiện tại) |
| Đặt `DONE` cho dự án | — | — | — | — | — | ✓ (Director chỉ ghi sau khi có AP nghiệm thu) |

### 3.1 Điều cấm cứng theo vai trò (đưa vào spec và `AGENTS.md`)

**Director không:** lập trình, sửa file ngoài `projects/<id>/`, thay Lead phân tích source sâu, làm task chuyên môn "vì nhỏ", tự phê duyệt, tự đánh dấu DONE. Chỉ được: đọc báo cáo/trạng thái, chạy script trạng thái, ghi quyết định, dispatch D1.

**Lead không:** sửa file source trong repo phòng (kể cả sửa nhỏ), tự merge/push, dispatch ngoài Run của mình, tạo Run để vượt depth, đổi contract đã đóng băng một mình. Lead chạy ở worktree repo phòng (user chốt D2): *được* chạy lệnh đọc/test/build nhưng chỉ khi thật cần, hạn chế tối đa. Lead *được* ghi spec/plan của phòng trong repo phòng **theo harness của phòng** (vd. speckit) và artefact quản trị trong project record (handoff/sign-off) — là deliverable của vai trò, không phải source. Lead ghi spec/plan trước khi dispatch worker để giữ quy tắc một writer mỗi worktree.

**Advisor không:** sửa code, phê duyệt thay thẩm quyền, ghi ngoài báo cáo tư vấn.

**Verifier không:** sửa kết quả đang kiểm; không dùng cùng phiên/terminal với worker đã implement; không là cùng agent+session với Lead đã ký xác nhận phòng đó.

**Worker không:** mở rộng phạm vi, tự merge, sửa Harness, ghi ngoài worktree được giao, giao việc tiếp (là depth 2, lá của cây).

### 3.2 Mức độ cưỡng chế (trung thực)

| Điều cấm | Cơ chế | Mạnh/yếu |
| --- | --- | --- |
| Ghi Harness ở nhánh không phải main | `guard-harness.sh` + hook (đã có, 35 test) [V11] | Mạnh (trừ bypass cố ý) |
| Worker ghi vào checkout chính | `guard-dispatch.sh` (đã có) | Mạnh trước dispatch |
| Ghi ngoài `projects/<id>/` trong workspace dự án | guard mở rộng cho `project/<id>` [P] | Mạnh tại commit; chỉ Director commit |
| Director/Lead sửa source repo phòng | spec + `permissions.deny` ở workspace dự án [U5] + kiểm `git status`/diff phòng trước/sau Task của Lead + Verifier đối chiếu | **Trung bình** — không có sandbox; Bash ghi file vẫn lách được. Phát hiện chứ không chặn tuyệt đối |
| Agent tự phê duyệt | `project-gate.sh` đòi xác nhận TTY của user [U7] + Verifier kiểm AP có trích dẫn nguyên văn lời user + hash plan | Trung bình; xem `project-lifecycle.md` §5 |
| Depth > 2 | Orca chặn (`nested_worker_depth_exceeded`) [V4] | Mạnh (runtime) |

Điểm yếu còn lại được ghi trong rủi ro `migration-plan.md`; không tuyên bố "đã cưỡng chế" khi chưa test.

## 4. Phòng chuyên môn (`department`)

Một phòng ≠ một repo. Khai báo trong `config/departments.yaml` [P] (schema tối thiểu):

```yaml
version: 1
departments:
  - id: commerce-backend            # Department ID duy nhất
    name: Commerce Backend
    scope: "API thương mại, đơn hàng, thanh toán"      # phạm vi chuyên môn
    repos: [ecommerce-backend, marketing-backend]        # id trong repositories.yaml (baseRef lấy ở đó)
    harness_rules: [AGENTS.md, CLAUDE.md, .cursor/rules/] # đường dẫn trong repo, Lead phải đọc
    skills:                                              # khóa (repo, skill id) trong skill-registry.yaml
      - {repo: ecommerce-backend, id: bidu-workflow}
    spec_plan_process: "Theo harness của phòng (vd. speckit); không đường dẫn cố định ở Harness trung tâm"
    test_process: "Lệnh test/build bắt buộc theo repo (tham chiếu AGENTS.md của repo)"
    handoff_conditions:                                  # điều kiện Lead được ký sign-off
      - code review xong bởi worker khác loại với worker implement
      - test/build pass có bằng chứng
      - không thay đổi ngoài ownership
    allowed_workers: [cursor, codex]                     # freebuff chỉ khi user chỉ định
    model_overrides: {}                                  # rỗng = dùng model-routing.yaml
    status: active
```

Quy tắc: `baseRef` **không** lặp trong phòng — luôn lấy từ `repositories.yaml` (một nguồn). Phòng tham chiếu repo `needs-confirmation` ⇒ `project-dept-add.sh` dừng và hỏi user (rule hiện có). Quy tắc chuyên môn thuộc repo của phòng; Harness chỉ trỏ tới, **không sao chép** domain skill [rule hiện có].

**Đã chốt (user): mỗi repo là một phòng.** Department id = repo id trong `repositories.yaml` (`android-app`, `ecommerce-backend`, `marketing-backend`, `community-backend`, `commerce-cronjob-backend`, `ai-backend`, `mcp`, `admin`, `webapp`, `hermes-agent`, `hermes-profile-config`, `hermes-admin-mcp`, `hermes-qa-web`, `android-hardware-profile`, `rea`...; `orca-manager` và `hermes-agentic` loại khỏi danh sách phòng nghiệp vụ trừ khi user nêu). Sơ đồ `repos:` trong schema luôn có đúng 1 phần tử. Vẫn giữ khả năng mở rộng sang phòng nhiều repo sau này.

## 5. Bốn mức xác nhận (không thay thế nhau)

| Mức | Ai | Điều kiện | Lưu ở |
| --- | --- | --- | --- |
| 1. Worker hoàn thành | Worker | `worker_done --outcome succeeded` hợp lệ đúng Dispatch | task record `worker_result` |
| 2. Trưởng phòng xác nhận | Lead | Review + test + build + ownership đạt, có bằng chứng | `departments/<d>/signoff.md` |
| 3. Kiểm định viên thông qua | Verifier | PASS có bằng chứng đối chiếu requirement + contract | `verification/VR-*.md` |
| 4. Chủ dự án nghiệm thu | User | Trích dẫn xác nhận rõ ràng | `approvals/AP-*.md` |

`DONE` của dự án chỉ khi cả 4 mức đã đạt cho mọi phần trong phạm vi.
