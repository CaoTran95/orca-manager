import {createRoot} from "react-dom/client";
import {Suspense} from "react";
import {Canvas} from "@react-three/fiber";
import {OrbitControls} from "@react-three/drei";
import * as THREE from "three";
import OfficeScene from "./office/OfficeScene.jsx";

const close=location.hash.includes("close");
function App(){return <Canvas shadows dpr={[1,2]} camera={{fov:30,near:0.5,far:600,position:close?[-4,9,20]:[6,33,41]}} gl={{powerPreference:"high-performance"}}>
  <color attach="background" args={[0xcfdde9]}/><fog attach="fog" args={[0xd3e0ec,110,360]}/>
  <hemisphereLight args={[0xffffff,0xb9b2a6,0.95]}/>
  <directionalLight position={[-28,52,38]} intensity={2.3} color={0xfff1dc} castShadow shadow-mapSize={[4096,4096]} shadow-camera-left={-34} shadow-camera-right={34} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-near={10} shadow-camera-far={140} shadow-bias={-0.0003} shadow-normalBias={0.03}/>
  <directionalLight position={[30,20,-20]} intensity={0.45} color={0xdce8ff}/>
  <Suspense fallback={null}><OfficeScene/></Suspense>
  <OrbitControls target={close?[-3,0.8,6]:[1,0,0.5]} enableDamping maxPolarAngle={Math.PI*0.47}/>
</Canvas>;}
createRoot(document.getElementById("root")).render(<App/>);
