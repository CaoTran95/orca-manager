import {createRoot} from "react-dom/client";
import {Suspense, useEffect, useLayoutEffect, useRef} from "react";
import {Canvas, useThree} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import * as THREE from "three";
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
  return <directionalLight ref={light} position={[cx - half * 0.55, half * 0.92, cz + half * 0.28]} intensity={1.88} color={0xfff3e2} castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-half} shadow-camera-right={half} shadow-camera-top={half} shadow-camera-bottom={-half} shadow-camera-near={2} shadow-camera-far={half * 6} shadow-bias={-0.0016} shadow-normalBias={0.2}/>;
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
function ShotBridge() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls);
  useEffect(() => {
    window.__frameShot = (name) => {
      const shot = boot.world.shots[name];
      if (!shot?.pos || !shot?.target) return false;
      camera.position.set(shot.pos[0], shot.pos[1], shot.pos[2]);
      camera.lookAt(shot.target[0], shot.target[1], shot.target[2]);
      if (controls?.target) {
        const damp = controls.enableDamping;
        controls.enableDamping = false;
        controls.target.set(shot.target[0], shot.target[1], shot.target[2]);
        controls.update();
        controls.enableDamping = damp;
      }
      return true;
    };
    return () => { delete window.__frameShot; };
  }, [camera, controls]);
  return null;
}
function App() {
  const orbit = boot.orbit || {min: 8, max: 400};
  return <Canvas shadows dpr={[1, 1.5]} camera={{fov: 32, near: 0.4, far: 1400, position: cam.pos}} gl={{antialias: true, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.02}} onCreated={({camera, gl}) => {
    camera.lookAt(cam.target[0], cam.target[1], cam.target[2]);
    gl.shadowMap.type = THREE.PCFSoftShadowMap;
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
    <color attach="background" args={[0xd4dee8]}/>
    <fog attach="fog" args={[0xd5e0ea, 210, 520]}/>
    <hemisphereLight args={[0xf7f8f6, 0x8a8176, 0.78]}/>
    <Sun bounds={boot.world.bounds}/>
    <directionalLight position={[30, 24, -20]} intensity={0.24} color={0xd5e2f4}/>
    <Suspense fallback={null}><OfficeScene boot={boot}/></Suspense>
    <OrbitControls makeDefault target={cam.target} enableDamping minDistance={orbit.min} maxDistance={orbit.max} minPolarAngle={0.18} maxPolarAngle={Math.PI * 0.47}/>
    <ShotBridge/>
  </Canvas>;
}
createRoot(document.getElementById("root")).render(<App/>);
