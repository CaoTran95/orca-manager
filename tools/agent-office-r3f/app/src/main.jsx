import {createRoot} from "react-dom/client";
import {Suspense, useLayoutEffect, useRef} from "react";
import {Canvas, useThree} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import OfficeScene from "./office/OfficeScene.jsx";
import {bootOffice} from "./office/data.js";

const boot = bootOffice();
const cam = boot.camera;

function Sun({bounds}) {
  const light = useRef();
  const scene = useThree((s) => s.scene);
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cz = (bounds.minZ + bounds.maxZ) / 2;
  const half = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ) * 0.72 + 16;
  useLayoutEffect(() => {
    const l = light.current;
    if (!l) return;
    l.target.position.set(cx, 0, cz);
    l.target.updateMatrixWorld();
    scene.add(l.target);
    return () => scene.remove(l.target);
  }, [scene, cx, cz]);
  return <directionalLight ref={light} position={[cx - half * 0.45, half, cz + half * 0.35]} intensity={2.05} color={0xfff1dc} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-half} shadow-camera-right={half} shadow-camera-top={half} shadow-camera-bottom={-half} shadow-camera-near={2} shadow-camera-far={half * 6} shadow-bias={-0.0008} shadow-normalBias={0.08}/>;
}
if (boot.refresh > 0 && boot.dataJs) {
  setInterval(() => {
    const el = document.createElement("script");
    el.src = boot.dataJs + "?t=" + Date.now();
    el.onload = () => {
      if (window.__AGENT_MONITOR_DATA && window.__officeApply) window.__officeApply(window.__AGENT_MONITOR_DATA);
      el.remove();
    };
    el.onerror = () => el.remove();
    document.head.appendChild(el);
  }, boot.refresh * 1000);
}
function App() {
  const orbit = boot.orbit || {min: 8, max: 400};
  return <Canvas shadows dpr={[1, 1.5]} camera={{fov: 32, near: 0.4, far: 1400, position: cam.pos}} gl={{antialias: true, powerPreference: "high-performance"}} onCreated={({camera, gl}) => {
    camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
    let frames = 0, started = performance.now(), previous = started, frameTimes = [];
    const update = () => {
      const now = performance.now(), elapsed = Math.max(0.001, now - started), frameTime = now - previous; previous = now;
      frames++;
      frameTimes.push(frameTime); if (frameTimes.length > 600) frameTimes.shift();
      const sorted = [...frameTimes].sort((a,b)=>a-b), p95 = sorted[Math.max(0, Math.ceil(sorted.length * .95) - 1)] || 0;
      window.__RENDER_INFO = {drawCalls: gl.info.render.calls, triangles: gl.info.render.triangles, geometries: gl.info.memory.geometries, textures: gl.info.memory.textures, people: boot.world.agents.length, fps: frames * 1000 / elapsed, p95FrameMs: p95, sampleSeconds: elapsed / 1000};
      const el = document.getElementById("render-info"); if (el) el.textContent = JSON.stringify(window.__RENDER_INFO);
      requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
  }}>
    <color attach="background" args={[0xcfdde9]}/>
    <fog attach="fog" args={[0xd3e0ec, 120, 380]}/>
    <hemisphereLight args={[0xffffff, 0xb9b2a6, 1.05]}/>
    <Sun bounds={boot.world.bounds}/>
    <directionalLight position={[30, 24, -20]} intensity={0.45} color={0xdce8ff}/>
    <Suspense fallback={null}><OfficeScene boot={boot}/></Suspense>
    <OrbitControls target={cam.target} enableDamping minDistance={orbit.min} maxDistance={orbit.max} minPolarAngle={0.18} maxPolarAngle={Math.PI * 0.47}/>
  </Canvas>;
}
createRoot(document.getElementById("root")).render(<App/>);
