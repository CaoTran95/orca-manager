/* Tòa nhà từ blueprint: sàn đa giác, kính, thảm/gỗ, bàn ghế theo slot. */
import {useMemo, useRef} from "react";
import {useFrame} from "@react-three/fiber";
import * as THREE from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {Kenney, KenneyInstances} from "./Kenney.jsx";
import {Poly, Seg, Box, City, Reception, white, wood, frame, floorMaterial} from "./Architecture.jsx";
import {centroid} from "./layout.js";
import {M} from "../lib/util.js";

const ROOM_TOP = 0.02, CORRIDOR_TOP = -0.015, PODIUM_TOP = -0.05, TERRACE_TOP = -0.16;
const SOLID_SILL = 1.15;
const PLANTS = new Set(["pottedPlant", "plantSmall1", "plantSmall2"]);
const panelMat = M(0xe6e2da, 0.72);
const planterMat = M(0xf3f0e8, 0.68);

function mergeParts(parts) {
  const list = parts.filter(Boolean);
  return list.length ? mergeGeometries(list) : null;
}

function clusterProps(world) {
  const rugs = [], dividers = [], planters = [];
  const seen = new Set();
  for (const room of world.rooms) {
    const seats = room.usedSeats || [];
    if (seats.length >= 2) {
      let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (const s of seats) {
        minX = Math.min(minX, s.x); maxX = Math.max(maxX, s.x);
        minZ = Math.min(minZ, s.z); maxZ = Math.max(maxZ, s.z);
      }
      rugs.push({
        x: (minX + maxX) / 2, z: (minZ + maxZ) / 2,
        w: (maxX - minX) + 2.7, d: Math.max(2.7, (maxZ - minZ) + 2.5),
      });
      for (const a of seats) {
        let best = null, bd = 1e9;
        for (const b of seats) {
          if (a === b) continue;
          const d = Math.hypot(b.x - a.x, b.z - a.z);
          if (d < bd) { bd = d; best = b; }
        }
        if (!best || bd < 1.45 || bd > 3.25) continue;
        const dx = best.x - a.x, dz = best.z - a.z;
        if (Math.min(Math.abs(dx), Math.abs(dz)) > 0.9) continue;
        const key = [a.x, a.z, best.x, best.z].map((n) => n.toFixed(2)).sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        dividers.push({x: (a.x + best.x) / 2, z: (a.z + best.z) / 2, dx, dz});
      }
    }
    const plants = (room.decor || []).filter((it) => it.prefab === "pottedPlant" || it.prefab === "plantSmall1");
    if (!plants.length) continue;
    const xs = plants.map((p) => p.x), zs = plants.map((p) => p.z);
    const span = Math.max(...xs) - Math.min(...xs);
    planters.push({
      x: xs.reduce((s, v) => s + v, 0) / xs.length,
      z: Math.min(...zs) - 0.15,
      w: Math.max(1.7, Math.min(span + 0.9, 7.5)),
    });
  }
  return {rugs, dividers, planters};
}

function Rugs({items}) {
  const geo = useMemo(() => mergeParts(items.map((r) => {
    const g = new THREE.BoxGeometry(Math.max(1.4, r.w), 0.015, Math.max(1.4, r.d));
    g.translate(r.x, 0.03, r.z);
    return g;
  })), [items]);
  if (!geo) return null;
  return <mesh geometry={geo} material={floorMaterial("rug")} receiveShadow/>;
}
function Dividers({items}) {
  const geo = useMemo(() => mergeParts(items.map((d) => {
    const theta = Math.atan2(-d.dz, d.dx);
    const g = new THREE.BoxGeometry(0.045, 1.08, 1.02);
    g.rotateY(theta);
    g.translate(d.x, 0.56, d.z);
    return g;
  })), [items]);
  if (!geo) return null;
  return <mesh geometry={geo} material={panelMat} receiveShadow/>;
}
function Planters({items}) {
  const geo = useMemo(() => mergeParts(items.map((p) => {
    const g = new THREE.BoxGeometry(p.w, 0.4, 0.46);
    g.translate(p.x, 0.2, p.z);
    return g;
  })), [items]);
  if (!geo) return null;
  return <mesh geometry={geo} material={planterMat} receiveShadow/>;
}

function Floor({pts, kind, top}) {
  const mat = floorMaterial(kind);
  const depth = 0.05;
  return <Poly pts={pts} depth={depth} y={top - depth} mat={mat} uvScale={1}/>;
}

function Glow({agent, x, z}) {
  const ref = useRef();
  useFrame(() => {
    const mat = ref.current?.material;
    if (!mat) return;
    const on = agent.state === "working" || agent.state === "coordinating";
    const off = agent.state === "offline";
    mat.emissiveIntensity = off ? 0 : on ? 1.7 : 0.18;
    mat.emissive.set(on ? "#9ad7ff" : "#000000");
    mat.color.set(off ? "#242424" : on ? "#d7f1ff" : "#c9c2b6");
  });
  return <mesh ref={ref} position={[x, 1.18, z]}>
    <boxGeometry args={[0.72, 0.42, 0.05]}/>
    <meshStandardMaterial color={"#d7f1ff"} emissive={"#9ad7ff"} emissiveIntensity={1.2} roughness={0.3}/>
  </mesh>;
}

function Seat({seat, agent}) {
  const f = seat.furn;
  if (!f) return null;
  return agent ? <Glow agent={agent} x={f.screen.x} z={f.screen.z}/> : null;
}

function Label({text, x, z}) {
  const map = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 512; c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(255,252,246,.94)"; g.fillRect(0, 0, 512, 128);
    g.fillStyle = "#2a2622"; g.font = "600 52px system-ui,sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(String(text).slice(0, 22), 256, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, [text]);
  return <mesh position={[x, 1.7, z]} rotation-x={-0.35}>
    <planeGeometry args={[2.1, 0.52]}/><meshBasicMaterial map={map} transparent/>
  </mesh>;
}

function campus(b, pad, k) {
  const x0 = b.minX - pad, z0 = b.minZ - pad, x1 = b.maxX + pad, z1 = b.maxZ + pad;
  return [[x0 + k, z0], [x1 - k, z0], [x1, z0 + k], [x1, z1 - k], [x1 - k, z1], [x0 + k, z1], [x0, z1 - k], [x0, z0 + k]];
}

export default function BuildingView({world}) {
  const plate = useMemo(() => campus(world.bounds, 1.6, 4.2), [world]);
  const terrace = useMemo(() => campus(world.bounds, 4.8, 6), [world]);
  const corridors = useMemo(() => world.corridors.map((c) => [[c.minX, c.minZ], [c.maxX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ]]), [world]);
  const hole = useMemo(() => {
    const b = world.bounds;
    return {minX: b.minX - 12, maxX: b.maxX + 12, minZ: b.minZ - 12, maxZ: b.maxZ + 12};
  }, [world]);
  const agents = world.agents;
  const byId = Object.fromEntries(agents.map((a) => [a.id, a]));
  const furniture = useMemo(() => { const out={desk:[],computerScreen:[],computerKeyboard:[],chairDesk:[]}; for(const room of world.rooms) for(const seat of room.usedSeats||[]){const f=seat.furn;if(!f)continue;out.desk.push({...f.desk,s:1});out.computerScreen.push({...f.screen,y:0.76,s:1});out.computerKeyboard.push({...f.keyboard,y:0.76,s:1});out.chairDesk.push({x:seat.x,z:seat.z,rot:seat.yaw,s:1});} return out; },[world]);
  const extra = useMemo(() => clusterProps(world), [world]);
  const plantGroups = useMemo(() => {
    const g = {};
    for (const room of world.rooms) for (const item of room.decor || []) {
      if (!PLANTS.has(item.prefab)) continue;
      (g[item.prefab] ||= []).push({x: item.x, z: item.z, rot: item.yaw || 0, s: (item.s || 1) * 1.45});
    }
    return g;
  }, [world]);
  return <group>
    <City hole={hole}/>
    <Floor pts={terrace} kind="terrace" top={TERRACE_TOP}/>
    <Floor pts={plate} kind="concrete" top={PODIUM_TOP}/>
    {plate.map((a, i) => {
      const b = plate[(i + 1) % plate.length];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      return <group key={"shell" + i}>
        <Seg a={a} b={b} h={3.25} thick={0.16} glassWall gap={i === 0 ? {t: 0.5, w: 2.2} : undefined}/>
        <Box s={[L + 0.25, 0.28, 0.5]} p={[(a[0] + b[0]) / 2, 3.4, (a[1] + b[1]) / 2]} r={-Math.atan2(dz, dx)} m={frame}/>
      </group>;
    })}
    {corridors.map((pts, i) => <Floor key={"c" + i} pts={pts} kind="corridor" top={CORRIDOR_TOP}/>)}
    {world.rooms.map((room) => {
      const solid = room.materials.wall === "solid";
      const c = centroid(room.poly);
      return <group key={room.id}>
        <Floor pts={room.poly} kind={room.materials.floor || "carpet"} top={ROOM_TOP}/>
        {room.poly.map((a, i) => {
          const b = room.poly[(i + 1) % room.poly.length];
          const door = room.door && room.door.i === i;
          return <Seg key={i} a={a} b={b} h={room.mezzanine ? 3.35 : 2.45} glassWall sill={solid ? SOLID_SILL : 0.5} gap={door ? {t: 0.5, w: 1.2} : undefined} mat={solid ? wood : white}/>;
        })}
        {room.mezzanine && <Poly pts={room.mezzanine.poly} depth={0.1} y={room.mezzanine.y} mat={wood}/>}
        {room.lights.map((light, i) => <pointLight key={i} position={[c.x, light.height || 2.7, c.z]} color={light.color} intensity={(light.intensity || 0.4) * 0.75} distance={16} decay={2}/>)}
        <Label text={room.name || room.id} x={room.door ? room.door.x : c.x} z={room.door ? room.door.z : c.z}/>
        {room.table && <Box s={[4.2, 0.08, 1.25]} p={[room.table.x, 0.76, room.table.z]} m={wood}/>}
        {room.reception && <Reception c={[room.reception.x, room.reception.z]}/>}
        {room.decor.map((item, i) => PLANTS.has(item.prefab) ? null : <Kenney key={i} name={item.prefab} x={item.x} z={item.z} rot={item.yaw || 0} s={item.s || 1} y={item.prefab === "kitchenCoffeeMachine" ? 0.9 : 0}/>)}
        {room.usedSeats.map((seat) => <Seat key={seat.role} seat={seat} agent={byId[seat.agentId]}/>)}
      </group>;
    })}
    {Object.entries(furniture).map(([name,items])=><KenneyInstances key={name} name={name} items={items}/>)}
    {Object.entries(plantGroups).map(([name, items]) => <KenneyInstances key={name} name={name} items={items}/>)}
    <Rugs items={extra.rugs}/><Dividers items={extra.dividers}/><Planters items={extra.planters}/>
  </group>;
}
