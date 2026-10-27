/* Layout khớp config/ (khi trang mở thẳng, chưa có office.py tiêm dữ liệu). */
export const DEMO_LAYOUT = {rooms: [
  {id: "orca-manager", name: "Orca Manager", kind: "hq", group: "hq", status: "active"},
  {id: "android-app", name: "bithumb-fashion-android-app", kind: "dept", group: "android", status: "active"},
  {id: "ecommerce-backend", name: "bidu-ecommerce-backend", kind: "dept", group: "backend", status: "active"},
  {id: "marketing-backend", name: "bidu-marketing-backend", kind: "dept", group: "backend", status: "active"},
  {id: "community-backend", name: "bithumb-fashion-backend", kind: "dept", group: "backend", status: "active"},
  {id: "commerce-cronjob-backend", name: "bidu-commerce-cronjob-backend", kind: "dept", group: "backend", status: "needs-confirmation"},
  {id: "ai-backend", name: "bidu-ai-backend", kind: "dept", group: "ai-backend", status: "active"},
  {id: "mcp", name: "bidu-mcp", kind: "dept", group: "backend", status: "active"},
  {id: "admin", name: "bidu-admin", kind: "dept", group: "frontend", status: "active"},
  {id: "webapp", name: "bidu-ecommerce-webapp", kind: "dept", group: "frontend", status: "active"},
  {id: "hermes-agent", name: "bidu-hermes-agent", kind: "dept", group: "ai-agent", status: "active"},
  {id: "android-hardware-profile", name: "Android-Hardware-Profile", kind: "dept", group: "android", status: "active"},
  {id: "hermes-profile-config", name: "profile-config", kind: "dept", group: "ai-agent-profiles", status: "active"},
  {id: "hermes-admin-mcp", name: "bidu-admin-mcp", kind: "dept", group: "mcp", status: "active"},
  {id: "hermes-qa-web", name: "qa-support-web", kind: "dept", group: "frontend", status: "active"},
  {id: "rea", name: "REA", kind: "dept", group: "reverse-engineering", status: "active"},
  {id: "hermes-agentic", name: "Hermes Agentic", kind: "workspace", group: "workspace", status: "active"},
]};

const row = (repository, agent, bucket, feature, task, updated) => ({repository, agent, bucket, feature, task, updated, origin: "orchestration"});

export function demoPayload() {
  const orchestration = [
    row("bidu-ecommerce-webapp", "claude", "WORKING", "agent-office-r3f", "T4", "2026-10-27T10:00:00"),
    row("webapp", "cursor", "WORKING", "agent-office-r3f", "T4", "2026-10-27T09:30:00"),
    row("bidu-ecommerce-webapp", "codex", "WAITING", "agent-office-r3f", "T3", "2026-10-27T09:00:00"),
    row("bidu-ai-backend", "claude", "WORKING", "agent-office-r3f", "T4", "2026-10-27T10:00:00"),
    row("bithumb-fashion-android-app", "cursor", "WAITING", "shop", "T1", "2026-10-27T08:00:00"),
    row("qa-support-web", "codex", "WORKING", "qa", "T2", "2026-10-27T07:00:00"),
  ];
  return {generated_at: "2026-10-27T10:00:00+07:00", summary: {total: orchestration.length}, orchestration, manual: [], warnings: [], sources: {}};
}
