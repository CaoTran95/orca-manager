/* Tòa nhà từ blueprint: sàn đa giác, kính, thảm/gỗ, bàn ghế theo slot. */
import {useMemo, useRef} from "react";
import {useFrame} from "@react-three/fiber";
import * as THREE from "three";
import {Kenney} from "./Kenney.jsx";
import {Poly, Seg, Box, City, Reception, white, wood} from "./Architecture.jsx";
import {M} from "../lib/util.js";
import {centroid} from "./layout.js";

const FLOOR = {carpet: 0x5e636a, wood: 0xc9a36a, tile: 0xd5d3cc, marble: 0xe7e3da};

function Floor({pts, color, rough}) {
  const mat = useMemo(() => M(color, rough), [color, rough]);
  return <Poly pts={pts} depth={0.045} y={-0.045} mat={mat}/>;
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
  return <group>
    <Kenney name="desk" x={f.desk.x} z={f.desk.z} rot={f.desk.yaw}/>
    <Kenney name="computerScreen" x={f.screen.x} z={f.screen.z} rot={f.screen.yaw} y={0.76}/>
    <Kenney name="computerKeyboard" x={f.keyboard.x} z={f.keyboard.z} rot={f.keyboard.yaw} y={0.76}/>
    <Kenney name="chairDesk" x={seat.x} z={seat.z} rot={seat.yaw}/>
    {agent && <Glow agent={agent} x={f.screen.x} z={f.screen.z}/>}
  </group>;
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

function campus(b) {
  const x0 = b.minX - 1.5, z0 = b.minZ - 1.5, x1 = b.maxX + 1.5, z1 = b.maxZ + 1.5, k = 4.2;
  return [[x0 + k, z0], [x1 - k, z0], [x1, z0 + k], [x1, z1 - k], [x1 - k, z1], [x0 + k, z1], [x0, z1 - k], [x0, z0 + k]];
}

export default function BuildingView({world}) {
  const plate = useMemo(() => campus(world.bounds), [world]);
  const plateMat = useMemo(() => M(0xb7bbbe, 0.72), []);
  const agents = world.agents;
  const byId = Object.fromEntries(agents.map((a) => [a.id, a]));
  return <group>
    <City span={170}/>
    <Floor pts={plate} color={0xb7bbbe} rough={0.75}/>
    <Poly pts={plate} depth={0.4} y={-0.5} mat={plateMat}/>
    {plate.map((a, i) => {
      const b = plate[(i + 1) % plate.length];
      return <Seg key={"shell" + i} a={a} b={b} h={3.4} thick={0.16} glassWall gap={i === 0 ? {t: 0.5, w: 2.2} : undefined}/>;
    })}
    {world.corridors.map((c, i) => <Floor key={"c" + i} pts={[[c.minX, c.minZ], [c.maxX, c.minZ], [c.maxX, c.maxZ], [c.minX, c.maxZ]]} color={0xc8c6c0} rough={0.9}/>)}
    {world.rooms.map((room) => {
      const col = FLOOR[room.materials.floor] || 0xcfcfcf;
      const c = centroid(room.poly);
      return <group key={room.id}>
        <Floor pts={room.poly} color={col} rough={room.materials.floor === "wood" ? 0.55 : 0.94}/>
        {room.poly.map((a, i) => {
          const b = room.poly[(i + 1) % room.poly.length];
          const door = room.door && room.door.i === i;
          return <Seg key={i} a={a} b={b} h={room.mezzanine ? 3.45 : 2.7} glassWall={room.materials.wall === "glass"} gap={door ? {t: 0.5, w: 1.2} : undefined} mat={room.materials.wall === "solid" ? wood : white}/>;
        })}
        {room.mezzanine && <Poly pts={room.mezzanine.poly} depth={0.1} y={room.mezzanine.y} mat={wood}/>}
        {room.lights.map((light, i) => <pointLight key={i} position={[c.x, light.height || 2.7, c.z]} color={light.color} intensity={light.intensity} distance={16} decay={2}/>)}
        <Label text={room.name || room.id} x={room.door ? room.door.x : c.x} z={room.door ? room.door.z : c.z}/>
        {room.table && <Box s={[4.2, 0.08, 1.25]} p={[room.table.x, 0.76, room.table.z]} m={wood}/>}
        {room.reception && <Reception c={[room.reception.x, room.reception.z]}/>}
        {room.decor.map((item, i) => <Kenney key={i} name={item.prefab} x={item.x} z={item.z} rot={item.yaw || 0} s={item.s || 1} y={item.prefab === "kitchenCoffeeMachine" ? 0.9 : 0}/>)}
        {room.usedSeats.map((seat) => <Seat key={seat.role} seat={seat} agent={byId[seat.agentId]}/>)}
      </group>;
    })}
  </group>;
}
