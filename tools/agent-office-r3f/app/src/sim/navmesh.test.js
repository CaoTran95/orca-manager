import {describe, expect, it} from "vitest";
import {buildNavmesh, findPath, pathHitsObstacle, segmentHitsBox} from "./navmesh.js";

describe("navmesh", () => {
  it("đường vòng qua bàn, không cắt vật cản", () => {
    const desk = {x: 5, z: 5, yaw: 0.4, hw: 1.3, hd: 0.9};
    const rooms = [{id: "r", poly: [[0, 0], [10, 0], [10, 10], [0, 10]], door: {x: 5, z: 0.2}}];
    const nav = buildNavmesh({rooms, corridors: [], bridges: [], obstacles: [desk], cell: 0.4});
    const path = findPath(nav, {x: 1.2, z: 5}, {x: 8.6, z: 5});
    expect(path && path.length).toBeGreaterThan(1);
    expect(segmentHitsBox(1.2, 5, 8.6, 5, desk)).toBe(true);
    expect(pathHitsObstacle(path, [desk])).toBe(false);
  });
});
