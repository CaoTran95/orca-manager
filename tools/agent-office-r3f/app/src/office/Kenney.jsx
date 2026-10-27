/* Đồ nội thất Kenney (CC0): đặt theo tâm bbox, đáy y=0, nhân SK để ra kích thước người thật. */
import {useMemo} from "react";
import {useGLTF} from "@react-three/drei";
import * as THREE from "three";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {KENNEY} from "../assets.js";

export const SK=2;
const KCOL={chairDesk:{carpet:0x2c2f34,metalMedium:0x55595f},chairRounded:{wood:0x3a3f48},loungeSofa:{carpet:0x8aa08f,wood:0x8a6a48},loungeSofaLong:{carpet:0x8aa08f,wood:0x8a6a48},
  stoolBar:{carpet:0x5f8a62,wood:0xb98a5a},desk:{wood:0xdcbc90,metal:0x30343a},pottedPlant:{plant:0x3e8a4e,wood:0xc9805a,woodDark:0xa8664a},plantSmall1:{plant:0x3e8a4e,wood:0xc9805a,woodDark:0xa8664a},
  kitchenCabinet:{wood:0xe6e2da,woodDark:0xb98a5a,metal:0xbfc4ca},bookcaseOpen:{wood:0xdcbc90,woodDark:0xb98a5a},tableCoffee:{wood:0xdcbc90}};
const done=new Set();
function recolor(name,scene){if(done.has(name))return;done.add(name);const cols=KCOL[name];if(!cols)return;const seen=new Set();
  scene.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(mt=>{if(seen.has(mt))return;seen.add(mt);const c=cols[mt.name];if(c!=null)mt.color.setHex(c);});});}
export function Kenney({name,x=0,z=0,rot=0,y=0,s=1}){
  const {scene}=useGLTF(KENNEY[name]);
  const obj=useMemo(()=>{recolor(name,scene);const m=SU.clone(scene),b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3());m.position.set(-c.x,-b.min.y,-c.z);
    m.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});const g=new THREE.Group();g.add(m);return g;},[scene,name]);
  return <primitive object={obj} position={[x,y,z]} rotation-y={rot} scale={SK*s}/>;}
Object.values(KENNEY).forEach(u=>useGLTF.preload(u));
