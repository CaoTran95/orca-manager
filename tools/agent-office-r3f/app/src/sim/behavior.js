/* Máy trạng thái từng người — cùng ý nextAfter / pickIdle của tools/agent-office/src/07-people.js. */

export function poseFor(state) {
  if (state === "offline") return {mode: "sit", slump: true, screen: 0};
  if (state === "waiting") return {mode: "stand", slump: false, screen: 0.35};
  if (state === "working" || state === "coordinating") return {mode: "sit", slump: false, screen: 1};
  return {mode: "sit", slump: false, screen: 0.15};
}

function weighted(list, rng) {
  let tot = 0;
  for (const item of list) tot += item[1];
  let r = rng() * tot;
  for (const [k, w] of list) { r -= w; if (r <= 0) return k; }
  return list[0][0];
}
function spot(arr, rng) {
  if (!arr || !arr.length) return null;
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function pickIdle(agent, ctx, rng = Math.random) {
  const lead = agent.role === "lead" || agent.role === "ceo";
  const kind = weighted([["coffee", 3], ["lounge", lead ? 0.8 : 2], ["chat", 3], ["meeting", lead ? 3 : 1.5], ["walk", 2]], rng);
  if (kind === "coffee" && ctx.coffee?.length) return {type: "coffee", pose: "stand", dest: ctx.coffee[0]};
  if (kind === "lounge" && ctx.lounge?.length) return {type: "lounge", pose: "sit", dest: spot(ctx.lounge, rng)};
  if (kind === "meeting" && ctx.meeting?.length) return {type: "meeting", pose: "sit", dest: spot(ctx.meeting, rng)};
  if (kind === "chat" && ctx.chat?.length) return {type: "chat", pose: "stand", dest: spot(ctx.chat, rng)};
  if (kind === "walk" && ctx.walk?.length) return {type: "walk", pose: "stand", dest: spot(ctx.walk, rng)};
  return {type: "read", pose: "sit", dest: agent.home};
}

export function nextAfter(agent, ctx, rng = Math.random) {
  const st = agent.state;
  if (st === "working" || st === "offline" || st === "coordinating") return {type: "desk", pose: "type", dest: agent.home};
  if (st === "waiting") {
    const c = (agent.wc || 0) % 3;
    agent.wc = (agent.wc || 0) + 1;
    if (c === 0) return {type: "lookdesk", pose: "stand", dest: agent.seatOut};
    if (c === 1 && ctx.lead && ctx.lead !== agent) return {type: "visitlead", pose: "talk", dest: ctx.lead.seatOut || ctx.lead.home};
    return {type: "dash", pose: "stand", dest: (ctx.dash && ctx.dash.length) ? spot(ctx.dash, rng) : agent.home};
  }
  if (rng() < 0.3 && agent.mode !== "sit") return {type: "desk", pose: "type", dest: agent.home, hold: true};
  return pickIdle(agent, ctx, rng);
}
