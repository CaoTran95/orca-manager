import {describe, expect, it} from "vitest";
import {BLUEPRINTS} from "../blueprints/index.js";
import {centroid} from "../office/layout.js";
import {seatFurniture} from "../office/world.js";
import {buildNavmesh, findPath, pathHitsObstacle, segmentHitsBox} from "./navmesh.js";

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashId(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function obstaclesOf(bp) {
  const boxes = [];
  for (const seat of bp.seats || []) {
    const furn = seatFurniture(seat);
    boxes.push(furn.desk, furn.chair);
  }
  for (const item of bp.decor || []) {
    if (item.block) boxes.push({x: item.x, z: item.z, yaw: item.yaw || 0, hw: item.block[0] / 2, hd: item.block[1] / 2});
  }
  if (bp.id === "meeting") {
    const c = centroid(bp.polygon);
    boxes.push({x: c.x, z: c.z, yaw: 0, hw: 2.1, hd: 0.65});
  }
  if (bp.id === "lobby") {
    const c = centroid(bp.polygon);
    boxes.push({x: c.x, z: c.z, yaw: 0, hw: 2.3, hd: 1.5});
  }
  return boxes;
}
function navOf(bp) {
  const doorEdge = bp.polygon[0];
  const next = bp.polygon[1];
  const door = {x: (doorEdge[0] + next[0]) / 2, z: (doorEdge[1] + next[1]) / 2};
  const obstacles = obstaclesOf(bp);
  const nav = buildNavmesh({
    rooms: [{id: bp.id, poly: bp.polygon, door}],
    corridors: [],
    bridges: [{minX: door.x - 0.8, maxX: door.x + 0.8, minZ: door.z - 0.8, maxZ: door.z + 0.8}],
    obstacles,
  });
  return {nav, obstacles};
}
function walkSamples(nav) {
  const pts = [];
  for (let j = 0; j < nav.h; j += 2) for (let i = 0; i < nav.w; i += 2) {
    if (nav.walk[j * nav.w + i]) pts.push({x: nav.minX + (i + 0.5) * nav.cell, z: nav.minZ + (j + 0.5) * nav.cell});
  }
  return pts;
}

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

  it("mọi blueprint: đường ngẫu nhiên (seed) không cắt bàn ghế", () => {
    expect(BLUEPRINTS.length).toBeGreaterThanOrEqual(20);
    for (const bp of BLUEPRINTS) {
      const {nav, obstacles} = navOf(bp);
      const samples = walkSamples(nav);
      expect(samples.length, bp.id).toBeGreaterThan(4);
      const rand = mulberry(20261027 ^ hashId(bp.id));
      let routed = 0;
      for (let n = 0; n < 24 && routed < 6; n++) {
        const a = samples[Math.floor(rand() * samples.length)];
        const b = samples[Math.floor(rand() * samples.length)];
        if (Math.hypot(a.x - b.x, a.z - b.z) < 1.4) continue;
        const path = findPath(nav, a, b);
        if (!path || path.length < 2) continue;
        expect(pathHitsObstacle(path, obstacles), bp.id).toBe(false);
        routed++;
      }
      expect(routed, bp.id).toBeGreaterThanOrEqual(4);
    }
  });
});
