/* Tick từng người trên navmesh. frozen = không chọn hành vi mới (đường đã có vẫn đi). */
import {findPath} from "./navmesh.js";
import {nextAfter, poseFor} from "./behavior.js";

function poseClass(state, mode) {
  if (mode === "walk") return "walk";
  if (state === "offline") return "off";
  if (state === "waiting") return "wait";
  if (state === "idle") return "idle";
  return "work";
}

function roomCtx(world, agent) {
  const lead = world.agents.find((a) => a.roomId === agent.roomId && a.lead && a !== agent);
  return {...world.ctx, lead: lead || null};
}

function go(sim, agent, act) {
  if (!act?.dest) return;
  if (act.type === "desk") {
    agent.mode = "sit";
    agent.x = agent.home.x; agent.z = agent.home.z; agent.yaw = agent.home.yaw;
    agent.path = null;
    agent.poseClass = poseClass(agent.state, "sit");
    agent.hold = sim.frozen ? 1e9 : 7 + sim.rng() * 8;
    sim.dirty = true;
    return;
  }
  const from = {x: agent.x, z: agent.z};
  const path = findPath(sim.world.nav, from, act.dest);
  if (!path || path.length < 2) {
    agent.hold = 4;
    return;
  }
  agent.path = path; agent.pi = 0; agent.mode = "walk"; agent.poseClass = "walk";
  agent.arrive = act.pose === "sit" ? "sit" : "stand";
  sim.dirty = true;
}

function arrive(sim, agent) {
  agent.path = null; agent.pi = 0;
  if (agent.arrive === "sit") {
    agent.mode = "sit";
    agent.poseClass = poseClass(agent.state, "sit");
  } else {
    agent.mode = "stand";
    agent.poseClass = agent.state === "waiting" ? "wait" : "wait";
  }
  agent.hold = sim.frozen ? 1e9 : 5 + sim.rng() * 7;
  sim.dirty = true;
}

export function createSim(world, {frozen = false, rng = Math.random} = {}) {
  const sim = {world, frozen, rng, dirty: false};
  sim.tick = (dt) => {
    const stepDt = Math.min(0.05, Math.max(0, dt));
    for (const agent of world.agents) {
      if (agent.mode === "walk" && agent.path) {
        const q = agent.path[agent.pi];
        if (!q) { arrive(sim, agent); continue; }
        const dx = q.x - agent.x, dz = q.z - agent.z, dist = Math.hypot(dx, dz), step = 1.15 * stepDt;
        if (dist > 0.02) agent.yaw = Math.atan2(dx, dz);
        if (dist <= step) {
          agent.x = q.x; agent.z = q.z; agent.pi++;
          if (agent.pi >= agent.path.length) arrive(sim, agent);
        } else if (dist > 0) {
          agent.x += (dx / dist) * step; agent.z += (dz / dist) * step;
        }
      } else if (!sim.frozen) {
        agent.hold -= stepDt;
        if (agent.hold <= 0) {
          const pose = poseFor(agent.state);
          if (agent.state === "working" || agent.state === "offline" || agent.state === "coordinating") {
            if (agent.mode !== "sit") go(sim, agent, {type: "desk", dest: agent.home});
            else agent.hold = 12;
          } else go(sim, agent, nextAfter(agent, roomCtx(world, agent), sim.rng));
          if (agent.mode === "sit") agent.screen = pose.screen;
        }
      }
    }
  };
  return sim;
}
