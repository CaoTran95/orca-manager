import {describe, expect, it} from "vitest";
import {nextAfter, pickIdle, poseFor} from "./behavior.js";

const home = {x: 1, z: 2, yaw: 0};
const ctx = {coffee: [{x: 5, z: 5}], lounge: [{x: 6, z: 1}], meeting: [{x: 3, z: 8}], chat: [{x: 4, z: 4}], dash: [{x: 9, z: 2}], walk: [{x: 7, z: 7}], lead: {seatOut: {x: 2, z: 3}, home}};

describe("behavior", () => {
  it("working, offline, coordinating về bàn", () => {
    for (const state of ["working", "offline", "coordinating"]) {
      const act = nextAfter({state, home, mode: "sit"}, ctx, () => 0);
      expect(act.type).toBe("desk");
      expect(act.dest).toBe(home);
    }
  });

  it("waiting lần lượt nhìn bàn, gặp lead, ra dashboard", () => {
    const agent = {state: "waiting", home, seatOut: {x: 1, z: 1}, wc: 0, mode: "stand"};
    expect(nextAfter(agent, ctx, () => 0).type).toBe("lookdesk");
    expect(nextAfter(agent, ctx, () => 0).type).toBe("visitlead");
    expect(nextAfter(agent, ctx, () => 0.1).type).toBe("dash");
  });

  it("idle chọn cà phê và pose đúng từng trạng thái", () => {
    const seq = [0.95, 0.01];
    let i = 0;
    const rng = () => seq[Math.min(i++, seq.length - 1)];
    const act = nextAfter({state: "idle", role: "w0", home, mode: "sit"}, ctx, rng);
    expect(act.type).toBe("coffee");
    expect(poseFor("working").screen).toBe(1);
    expect(poseFor("offline")).toMatchObject({slump: true, screen: 0});
    expect(poseFor("waiting").mode).toBe("stand");
    expect(poseFor("idle").mode).toBe("sit");
    expect(pickIdle({role: "lead", home}, ctx, () => 0.99).type).toBe("walk");
  });
});
