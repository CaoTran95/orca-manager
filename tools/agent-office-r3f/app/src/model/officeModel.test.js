import {describe, expect, it} from "vitest";
import {buildOfficeModel} from "./officeModel.js";

const layout = {rooms: [
  {id: "orca-manager", name: "Orca Manager", kind: "hq", group: "hq", status: "active"},
  {id: "webapp", name: "Web", kind: "dept", group: "frontend", status: "active"},
  {id: "cron", name: "Cron", kind: "dept", group: "backend", status: "needs-confirmation"},
]};
const plans = {webapp: {cap: 4}, "orca-manager": {cap: 0}, cron: {cap: 3}, annex: {cap: 4}};
const ses = (repository, agent, bucket, feature = "alpha", task = "T1", updated = "2026-01-01") =>
  ({repository, agent, bucket, feature, task, updated});

function model(rows, extra) {
  return buildOfficeModel({orchestration: rows, manual: []}, layout, plans, extra);
}

describe("buildOfficeModel", () => {
  it("gán Lead + 2 worker và khớp cả id lẫn name", () => {
    const m = model([
      ses("webapp", "claude", "WORKING", "alpha", "T1", "2026-01-03"),
      ses("Web", "cursor", "WAITING", "alpha", "T2", "2026-01-02"),
      ses("webapp", "codex", "WORKING", "alpha", "T1", "2026-01-01"),
    ]);
    const room = m.byId.webapp;
    expect(room.slots.map((s) => s.def.k)).toEqual(["lead", "w0", "w1"]);
    expect(room.slots.map((s) => s.state)).toEqual(["working", "waiting", "working"]);
    expect(room.slots[0].row.agent).toBe("claude");
    expect(room.slots[1].row.agent).toBe("cursor");
    expect(room.slots[2].row.agent).toBe("codex");
  });

  it("tăng worker tới cap", () => {
    const rows = ["claude", "cursor", "codex", "claude", "cursor", "codex"].map((agent, i) =>
      ses("webapp", agent, "WORKING", "alpha", "T" + i, "2026-01-0" + (i + 1)));
    const room = model(rows).byId.webapp;
    expect(room.nW).toBe(4);
    expect(room.slots).toHaveLength(5);
    expect(room.slots.filter((s) => s.row).length).toBe(5);
  });

  it("đưa session lạ vào annex", () => {
    const m = model([ses("no-such-repo", "claude", "WORKING")]);
    expect(m.byId.annex).toBeTruthy();
    expect(m.byId.annex.name).toBe("Chưa phân phòng");
    expect(m.byId.annex.slots.some((s) => s.row && s.state === "working")).toBe(true);
  });

  it("đủ năm trạng thái và có trưởng dự án", () => {
    const m = model([
      ses("webapp", "claude", "WORKING", "alpha"),
      ses("webapp", "cursor", "WAITING", "alpha"),
      ses("cron", "codex", "WORKING", "beta"),
    ], {stale: false});
    const web = m.byId.webapp;
    expect(web.slots.some((s) => s.state === "working")).toBe(true);
    expect(web.slots.some((s) => s.state === "waiting")).toBe(true);
    expect(web.slots.some((s) => s.state === "idle")).toBe(true);
    expect(m.byId.cron.slots.every((s) => s.state === "offline")).toBe(true);
    expect(m.byId["orca-manager"].slots[0].state).toBe("coordinating");
    expect(m.directors).toHaveLength(2);
    expect(m.directors.every((d) => d.state === "coordinating")).toBe(true);
    const stale = model([ses("webapp", "claude", "INTERRUPTED", "alpha")], {stale: true});
    expect(stale.byId.webapp.slots[0].state).toBe("offline");
  });
});
