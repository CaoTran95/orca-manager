/* Một nhân viên: ngồi (chân xoay xương + tay mượn từ clip), đứng (Idle…), đi (Walk theo lộ trình). */
import {useMemo} from "react";
import {useFrame} from "@react-three/fiber";
import * as THREE from "three";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {PI,rnd,filterClip} from "./util.js";

const ARM_RE_W=/(Shoulder|UpperArm|LowerArm|Wrist|Hand|Index|Middle|Ring|Pinky|Thumb|Neck|Head|Chest|Torso)/,ARM_RE_M=/(Shoulder|Arm|Hand|Neck|Head)/;
const SIT_ARM={w:"Interact",m:"Working"};
const findClip=(clips,n)=>clips.find(c=>c.name===n||c.name.endsWith("|"+n));
function create(tpl,clips,o){
  const m=SU.clone(tpl.scene);m.updateMatrixWorld(true);
  if(!tpl.H){const b=new THREE.Box3().setFromObject(m,true);tpl.H=b.max.y-b.min.y;}
  const bones={};m.traverse(q=>{if(q.isBone)bones[q.name.replace(/\./g,"")]=q;});
  const g=new THREE.Group();g.add(m);g.scale.setScalar(1.75/tpl.H);g.position.set(o.drive?0:o.x,0,o.drive?0:o.z);g.rotation.y=o.drive?0:(o.yaw||0);
  const mix=new THREE.AnimationMixer(m),p={g,mix,mode:o.mode,path:o.path,pi:0,speed:o.speed||1.15,pause:false};
  if(o.mode==="sit"){
    const L=tpl.rig==="w"?{ul:["UpperLegL","UpperLegR"],ll:["LowerLegL","LowerLegR"],a:1.45,b:-1.45}:{ul:["LeftUpLeg","RightUpLeg"],ll:["LeftLeg","RightLeg"],a:1.5,b:-1.4};
    const arm=findClip(clips,SIT_ARM[tpl.rig]),act=mix.clipAction(filterClip(arm,tpl.rig==="w"?ARM_RE_W:ARM_RE_M));act.play();mix.update(o.t0!=null?o.t0:rnd(o.x+o.z)*0.8);act.paused=true;
    L.ul.forEach(n=>{if(bones[n])bones[n].rotateX(L.a);});L.ll.forEach(n=>{if(bones[n])bones[n].rotateX(L.b);});
    if(o.slump){const b=bones.Chest||bones.Spine||bones.Torso;if(b)b.rotateX(0.55);}p.pause=true;
  }else mix.clipAction(findClip(clips,o.mode==="walk"?"Walk":(o.clip||"Idle"))).play(),mix.update(rnd(o.x*3+o.z)*2);
  g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g,true);g.position.y-=bb.min.y;
  p.update=dt=>{
    if(o.drive){if(!p.pause)p.mix.update(dt);return;}
    if(p.mode==="walk"&&p.path){const q=p.path[(p.pi+1)%p.path.length],dx=q[0]-g.position.x,dz=q[1]-g.position.z,d=Math.hypot(dx,dz),s=p.speed*dt;
      if(d<=s){g.position.x=q[0];g.position.z=q[1];p.pi=(p.pi+1)%p.path.length;}
      else{g.position.x+=dx/d*s;g.position.z+=dz/d*s;const ty=Math.atan2(dx,dz);const da=((ty-g.rotation.y+PI)%(2*PI)+2*PI)%(2*PI)-PI;g.rotation.y+=da*Math.min(1,dt*7);}}
    if(!p.pause)mix.update(dt);};
  return p;}
export function Person({tpl,clips,x,z,yaw=0,mode="stand",clip,path,speed,t0,drive=false,slump=false}){
  const S=useMemo(()=>create(tpl,clips[tpl.rig],{x,z,yaw,mode,clip,path,speed,t0,drive,slump}),[tpl,mode,drive,slump]);
  useFrame((_,dt)=>S.update(Math.min(dt,0.05)));
  return <primitive object={S.g}/>;}
