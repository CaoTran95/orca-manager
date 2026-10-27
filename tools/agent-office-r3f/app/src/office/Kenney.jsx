/* Đồ nội thất Kenney (CC0): đặt theo tâm bbox, đáy y=0, nhân SK để ra kích thước người thật. */
import {useLayoutEffect, useMemo, useRef} from "react";
import {useGLTF} from "@react-three/drei";
import * as THREE from "three";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {KENNEY} from "../assets.js";

export const SK=2;
const KCOL={chairDesk:{carpet:0x2c2f34,metalMedium:0x55595f},chairRounded:{wood:0x3a3f48},loungeSofa:{carpet:0x8aa08f,wood:0x8a6a48},loungeSofaLong:{carpet:0x8aa08f,wood:0x8a6a48},
  stoolBar:{carpet:0x5f8a62,wood:0xb98a5a},desk:{wood:0xe4cba2,metal:0x2a2e33},pottedPlant:{plant:0x3f7d49,wood:0xf1ece4,woodDark:0xc4b8a8},plantSmall1:{plant:0x3f7d49,wood:0xf1ece4,woodDark:0xc4b8a8},
  kitchenCabinet:{wood:0xe6e2da,woodDark:0xb98a5a,metal:0xbfc4ca},bookcaseOpen:{wood:0xdcbc90,woodDark:0xb98a5a},tableCoffee:{wood:0xdcbc90}};
const done=new Set();
function recolor(name,scene){if(done.has(name))return;done.add(name);const cols=KCOL[name];if(!cols)return;const seen=new Set();
  scene.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(mt=>{if(seen.has(mt))return;seen.add(mt);const c=cols[mt.name];if(c!=null)mt.color.setHex(c);});});}
export function Kenney({name,x=0,z=0,rot=0,y=0,s=1}){
  const {scene}=useGLTF(KENNEY[name]);
  const obj=useMemo(()=>{recolor(name,scene);const m=SU.clone(scene),b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3());m.position.set(-c.x,-b.min.y,-c.z);
    m.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});const g=new THREE.Group();g.add(m);return g;},[scene,name]);
  return <primitive object={obj} position={[x,y,z]} rotation-y={rot} scale={SK*s}/>;}
export function KenneyInstances({name, items=[]}){
  const {scene}=useGLTF(KENNEY[name]);
  const refs=useRef([]);
  const specs=useMemo(()=>{scene.updateMatrixWorld(true);recolor(name,scene);const b=new THREE.Box3().setFromObject(scene),c=b.getCenter(new THREE.Vector3()),out=[];scene.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);g.translate(-c.x,-b.min.y,-c.z);g.scale(SK,SK,SK);out.push({geometry:g,material:o.material});});return out;},[scene,name]);
  useLayoutEffect(()=>{const q=new THREE.Quaternion(),m=new THREE.Matrix4();specs.forEach((s,j)=>{const mesh=refs.current[j];if(!mesh)return;items.forEach((it,i)=>{q.setFromAxisAngle(new THREE.Vector3(0,1,0),it.rot||0);m.compose(new THREE.Vector3(it.x||0,it.y||0,it.z||0),q,new THREE.Vector3(it.s||1,it.s||1,it.s||1));mesh.setMatrixAt(i,m);});mesh.instanceMatrix.needsUpdate=true;});},[specs,items]);
  return <>{specs.map((s,i)=><instancedMesh key={i} ref={el=>{refs.current[i]=el}} args={[s.geometry,s.material,items.length]} castShadow={false} receiveShadow/>)}</>;
}
Object.values(KENNEY).forEach(u=>useGLTF.preload(u));
