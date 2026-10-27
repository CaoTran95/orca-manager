/* Cảnh văn phòng: blueprint + người theo slot. __officeApply cập nhật trạng thái tại chỗ. */
import {useEffect, useMemo, useRef, useState} from "react";
import {useFrame} from "@react-three/fiber";
import {useGLTF} from "@react-three/drei";
import {CHAR} from "../assets.js";
import {buildTemplates} from "../lib/outfits.js";
import {Person} from "../lib/Person.jsx";
import BuildingView from "./BuildingView.jsx";
import {applyPayload, buildWorld} from "./world.js";
import {createSim} from "../sim/sim.js";
import {slotSummary} from "./data.js";

function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

function Walker({agent, tpl, clips}) {
  const ref = useRef();
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    g.position.x = agent.x;
    g.position.z = agent.z;
    const s = Math.min(1, (g.userData.age = (g.userData.age || 0) + dt) / 0.4);
    g.scale.setScalar(1 - (1 - s) ** 3);
    const da = Math.atan2(Math.sin(agent.yaw - g.rotation.y), Math.cos(agent.yaw - g.rotation.y));
    g.rotation.y += da * Math.min(1, dt * 8);
  });
  const sit = agent.poseClass === "work" || agent.poseClass === "off" || agent.poseClass === "idle";
  const mode = agent.poseClass === "walk" ? "walk" : sit ? "sit" : "stand";
  return <group ref={ref} position={[agent.x, 0, agent.z]} scale={0.01}>
    <Person tpl={tpl} clips={clips} x={0} z={0} drive slump={agent.poseClass === "off"} mode={mode}/>
  </group>;
}

export default function OfficeScene({boot}) {
  const G = {hCasual: useGLTF(CHAR.hCasual), hFormal: useGLTF(CHAR.hFormal), hSuit: useGLTF(CHAR.hSuit), wCasual: useGLTF(CHAR.wCasual), man: useGLTF(CHAR.man)};
  const [T, setT] = useState(null);
  const [rev, setRev] = useState(0);
  const world = boot.world;
  const sim = useMemo(() => createSim(world, {frozen: boot.frozen}), [world, boot.frozen]);
  useEffect(() => {
    let ok = true;
    buildTemplates(G).then((t) => {
      if (!ok) return;
      setT(t);
      window.__ready = true;
      document.getElementById("load")?.remove();
    });
    const paint = () => { const sub = document.getElementById("hud-sub"); if (sub) sub.textContent = slotSummary(world.model); };
    paint();
    window.__officeApply = (data) => {
      const patched = applyPayload(world, boot.layout, data);
      if (!patched) {
        const fresh = buildWorld(boot.layout, data);
        Object.assign(world, {model: fresh.model, rooms: fresh.rooms, corridors: fresh.corridors, bridges: fresh.bridges, bounds: fresh.bounds, obstacles: fresh.obstacles, nav: fresh.nav, ctx: fresh.ctx, agents: fresh.agents, shots: fresh.shots});
      }
      paint();
      setRev((n) => n + 1);
    };
    return () => { ok = false; delete window.__officeApply; };
  }, [world, boot.layout]);
  useFrame((_, dt) => {
    sim.tick(Math.min(dt, 0.05));
    if (sim.dirty) { sim.dirty = false; setRev((n) => n + 1); }
  }, -1);
  const clips = {w: G.wCasual.animations, m: G.man.animations};
  const pool = useMemo(() => {
    if (!T) return null;
    const {W, M: Mn} = T;
    /* Nam ở chỉ số 1, 4, 7 — world.js outfitGender dùng cùng bảng này cho #shot=typing. */
    return [W.navy, Mn.white, W.grey, W.beige, Mn.blue, W.black, W.blouse, Mn.pink, W.dress, W.walkA, W.walkB];
  }, [T]);
  return <group>
    <BuildingView world={world}/>
    {pool && world.agents.map((agent) => {
      const tpl = agent.role === "ceo" ? pool[5] : pool[hash(agent.id) % pool.length];
      return <Walker key={agent.id + ":" + agent.poseClass} agent={agent} tpl={tpl} clips={clips}/>;
    })}
  </group>;
}
