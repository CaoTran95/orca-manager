import {describe, expect, it} from "vitest";
import * as THREE from "three";
import {BLUEPRINTS} from "../blueprints/index.js";
import {placeBuilding} from "./layout.js";
import {buildWorld, frameOverview} from "./world.js";
import {DEMO_LAYOUT, demoPayload} from "../model/demo.js";
import {findPath, pathHitsObstacle, pointInPoly, distToPoly} from "../sim/navmesh.js";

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

describe("camera", () => {
  it("overview chứa đủ bốn góc tòa nhà", () => {
    const {bounds} = placeBuilding(BLUEPRINTS.filter((b) => b.kind !== "zone").map((b) => b.id));
    const shot = frameOverview(bounds, 32, 16 / 9);
    const camera = new THREE.PerspectiveCamera(32, 16 / 9, 0.4, 2000);
    camera.position.set(shot.pos[0], shot.pos[1], shot.pos[2]);
    camera.lookAt(shot.target[0], shot.target[1], shot.target[2]);
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    for (const [x, z] of [[bounds.minX, bounds.minZ], [bounds.maxX, bounds.minZ], [bounds.maxX, bounds.maxZ], [bounds.minX, bounds.maxZ]]) {
      const v = new THREE.Vector3(x, 0, z).project(camera);
      expect(Math.abs(v.x), `${x},${z}`).toBeLessThan(0.92);
      expect(Math.abs(v.y), `${x},${z}`).toBeLessThan(0.92);
    }
    expect(shot.maxDist).toBeGreaterThan(shot.minDist);
  });

  it("có hero, ceo, phòng lớn và cận cảnh nữ+nam", () => {
    const world = buildWorld(DEMO_LAYOUT, demoPayload());
    for (const key of ["overview", "hero", "ceo", "large", "typing"]) {
      const s = world.shots[key];
      expect(s?.pos, key).toHaveLength(3);
      expect(s?.target, key).toHaveLength(3);
      for (const n of [...s.pos, ...s.target]) expect(Number.isFinite(n), key).toBe(true);
    }
    const hero = world.shots.hero;
    expect(hero.pos[1]).toBeGreaterThan(6);
    expect(hero.pos[2]).toBeLessThan(hero.target[2]);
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

  it.each([0, 1, 4, 8, 12, 16])("CEO layout N=%i has isolated desks and a route", (n) => {
    const orchestration = Array.from({length: n}, (_, i) => ({repository: "bidu-ecommerce-webapp", agent: "cursor", bucket: "WORKING", feature: "project-" + i, task: "T5", updated: "2026-10-28T10:00:00"}));
    const world = buildWorld(DEMO_LAYOUT, {orchestration, manual: []});
    const room = world.rooms.find((r) => r.id === "orca-manager");
    const desks = world.obstacles.filter((o) => o.hw === 0.78);
    expect(world.model.directors).toHaveLength(n);
    expect(room.usedSeats.filter((s) => s.director)).toHaveLength(n);
    expect(new Set(room.usedSeats.filter((s) => s.director).map((s) => `${s.x},${s.z}`)).size).toBe(n);
    for (const seat of room.usedSeats.filter((s) => s.director)) {
      expect(pointInPoly(seat.x, seat.z, room.poly)).toBe(true);
      expect(distToPoly(seat.x, seat.z, room.poly)).toBeGreaterThan(0.7);
    }
    for (const seat of room.usedSeats.filter((s) => s.director)) {
      expect(desks.some((d) => Math.abs(d.x - seat.furn.desk.x) < 0.01 && Math.abs(d.z - seat.furn.desk.z) < 0.01)).toBe(true);
      const start = world.agents.find((a) => a.id === seat.agentId);
      expect(start).toBeTruthy();
      expect(findPath(world.nav, start.seatOut, world.ctx.walk[0])).toBeTruthy();
    }
  });
});
