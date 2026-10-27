import {createRoot} from "react-dom/client";
import {Suspense} from "react";
import {Canvas} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import OfficeScene from "./office/OfficeScene.jsx";
import {bootOffice} from "./office/data.js";

const boot = bootOffice();
const cam = boot.camera;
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
  return <Canvas shadows dpr={[1, 1.5]} camera={{fov: 32, near: 0.2, far: 900, position: cam.pos}} gl={{powerPreference: "high-performance"}}>
    <color attach="background" args={[0xcfdde9]}/>
    <fog attach="fog" args={[0xd3e0ec, 140, 420]}/>
    <hemisphereLight args={[0xffffff, 0xb9b2a6, 0.95]}/>
    <directionalLight position={[-40, 70, 48]} intensity={2.1} color={0xfff1dc} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-70} shadow-camera-right={70} shadow-camera-top={60} shadow-camera-bottom={-60} shadow-camera-near={10} shadow-camera-far={180} shadow-bias={-0.0004} shadow-normalBias={0.04}/>
    <directionalLight position={[30, 24, -20]} intensity={0.4} color={0xdce8ff}/>
    <Suspense fallback={null}><OfficeScene boot={boot}/></Suspense>
    <OrbitControls target={cam.target} enableDamping maxPolarAngle={Math.PI * 0.48}/>
  </Canvas>;
}
createRoot(document.getElementById("root")).render(<App/>);
