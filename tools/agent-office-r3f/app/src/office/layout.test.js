import {describe, expect, it} from "vitest";
import {BLUEPRINTS} from "../blueprints/index.js";
import {placeBuilding} from "./layout.js";
import {buildWorld} from "./world.js";
import {DEMO_LAYOUT, demoPayload} from "../model/demo.js";
import {findPath, pathHitsObstacle} from "../sim/navmesh.js";

describe("blueprints", () => {
  it("mỗi phòng một hình và đủ ghế theo cap", () => {
    const shapes = BLUEPRINTS.map((b) => b.shape);
    expect(new Set(shapes).size).toBe(shapes.length);
    expect(shapes.length).toBeGreaterThanOrEqual(20);
    for (const b of BLUEPRINTS) {
      if (b.kind === "zone") continue;
      const need = b.id === "orca-manager" ? 4 : 1 + b.cap;
      expect(b.seats.length, b.id).toBeGreaterThanOrEqual(need);
      expect(b.materials.floor).toBeTruthy();
      expect(b.lights.length).toBeGreaterThan(0);
    }
    expect(BLUEPRINTS.find((b) => b.id === "hermes-agentic").mezzanine).toBeTruthy();
    expect(BLUEPRINTS.find((b) => b.id === "orca-manager").directorAnchors).toEqual([]);
  });

  it("các phòng không chồng bbox", () => {
    const {rooms} = placeBuilding(BLUEPRINTS.filter((b) => b.kind !== "zone").map((b) => b.id));
    for (let i = 0; i < rooms.length; i++) for (let j = i + 1; j < rooms.length; j++) {
      const a = rooms[i], b = rooms[j];
      const overlap = a.ox < b.ox + b.w - 0.02 && b.ox < a.ox + a.w - 0.02 && a.oz < b.oz + b.d - 0.02 && b.oz < a.oz + a.d - 0.02;
      expect(overlap, `${a.id} x ${b.id}`).toBe(false);
    }
  });
});

describe("world routes", () => {
  it("đi từ phòng làm tới pantry không xuyên bàn", () => {
    const world = buildWorld(DEMO_LAYOUT, demoPayload());
    expect(world.model.rooms.length).toBe(DEMO_LAYOUT.rooms.length);
    const shapes = new Set(world.rooms.map((r) => r.shape));
    expect(shapes.size).toBe(world.rooms.length);
    const start = world.agents.find((a) => a.roomId === "webapp");
    const goal = world.ctx.coffee[0];
    expect(start && goal).toBeTruthy();
    const path = findPath(world.nav, start.seatOut, goal);
    expect(path && path.length).toBeGreaterThan(1);
    expect(pathHitsObstacle(path, world.obstacles)).toBe(false);
    for (const agent of world.agents) if (agent.path) expect(pathHitsObstacle(agent.path, world.obstacles)).toBe(false);
  });
});
