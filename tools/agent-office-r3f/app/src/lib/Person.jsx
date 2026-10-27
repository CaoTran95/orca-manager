/* Một nhân viên: ngồi (chân xoay xương + tay mượn từ clip), đứng (Idle…), đi (Walk theo lộ trình). */
import {useMemo} from "react";
import {useFrame} from "@react-three/fiber";
import * as THREE from "three";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {PI,rnd} from "./util.js";

const ARM_RE_W=/(Shoulder|UpperArm|LowerArm|Wrist|Hand|Index|Middle|Ring|Pinky|Thumb|Neck|Head|Chest|Torso)/,ARM_RE_M=/(Shoulder|Arm|Hand|Neck|Head)/;
const findClip=(clips,n)=>clips.find(c=>c.name===n||c.name.endsWith("|"+n));
function aimBone(bone, child, target, parent) {
  if (!bone || !child || !parent) return;
  const origin = new THREE.Vector3(), childPos = new THREE.Vector3(); bone.getWorldPosition(origin); child.getWorldPosition(childPos);
  const direction = target.clone().sub(origin).normalize();
  const currentDirection = childPos.sub(origin).normalize();
  if (!direction.lengthSq() || !currentDirection.lengthSq()) return;
  const current = new THREE.Quaternion(); bone.getWorldQuaternion(current);
  const world = new THREE.Quaternion().setFromUnitVectors(currentDirection, direction).multiply(current);
  const inv = new THREE.Quaternion(); parent.getWorldQuaternion(inv).invert();
  bone.quaternion.copy(inv.multiply(world));
}
function typingPose(bones, rig, g, m) {
  const names = rig === "w"
    ? {ul:["UpperArmL","UpperArmR"], ll:["LowerArmL","LowerArmR"], h:["HandL","HandR"], chest:"Chest"}
    : {ul:["LeftArm","RightArm"], ll:["LeftForeArm","RightForeArm"], h:["LeftHand","RightHand"], chest:"Spine2"};
  m.updateMatrixWorld(true);
  const aim = (side) => {
    const upper = bones[names.ul[side ? 1 : 0]], lower = bones[names.ll[side ? 1 : 0]];
    if (!upper || !lower) return;
    const shoulder = new THREE.Vector3(); upper.getWorldPosition(shoulder);
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(g.quaternion), forward = new THREE.Vector3(0, 0, 1).applyQuaternion(g.quaternion), sign = side ? 1 : -1;
    const elbow = shoulder.clone().addScaledVector(right, sign * 0.14).addScaledVector(forward, 0.28); elbow.y -= 0.25;
    const wrist = shoulder.clone().addScaledVector(right, sign * 0.24).addScaledVector(forward, 0.7); wrist.y -= 0.43;
    aimBone(upper, lower, elbow, upper.parent); m.updateMatrixWorld(true);
    const hand = bones[names.h[side ? 1 : 0]] || lower.children[0];
    aimBone(lower, hand, wrist, lower.parent);
  };
  aim(0); aim(1);
  if (bones[names.chest]) bones[names.chest].rotation.x = 0.13;
  return {left: bones[names.ll[0]], right: bones[names.ll[1]]};
}
function create(tpl,clips,o){
  const m=SU.clone(tpl.scene);m.updateMatrixWorld(true);
  if(!tpl.H){const b=new THREE.Box3().setFromObject(m,true);tpl.H=b.max.y-b.min.y;}
  const bones={};m.traverse(q=>{if(q.isBone)bones[q.name.replace(/\./g,"")]=q;if(q.isMesh)q.castShadow=false;});
  const g=new THREE.Group();g.add(m);g.scale.setScalar(1.75/tpl.H);g.position.set(o.drive?0:o.x,0,o.drive?0:o.z);g.rotation.y=o.drive?0:(o.yaw||0);
  const mix=new THREE.AnimationMixer(m),p={g,mix,mode:o.mode,path:o.path,pi:0,speed:o.speed||1.15,pause:false};
  if(o.mode==="sit"){
    const L=tpl.rig==="w"?{ul:["UpperLegL","UpperLegR"],ll:["LowerLegL","LowerLegR"],a:1.45,b:-1.45}:{ul:["LeftUpLeg","RightUpLeg"],ll:["LeftLeg","RightLeg"],a:1.5,b:-1.4};
    L.ul.forEach(n=>{if(bones[n])bones[n].rotateX(L.a);});L.ll.forEach(n=>{if(bones[n])bones[n].rotateX(L.b);});
    p.typing = typingPose(bones, tpl.rig, g, m);
    if(o.slump){const b=bones.Chest||bones.Spine||bones.Torso;if(b)b.rotateX(0.55);}p.pause=true;
  }else mix.clipAction(findClip(clips,o.mode==="walk"?"Walk":(o.clip||"Idle"))).play(),mix.update(rnd(o.x*3+o.z)*2);
  g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g,true);g.position.y-=bb.min.y;
  p.update=dt=>{
    if(o.drive){if(!p.pause)p.mix.update(dt);return;}
    if(p.mode==="walk"&&p.path){const q=p.path[(p.pi+1)%p.path.length],dx=q[0]-g.position.x,dz=q[1]-g.position.z,d=Math.hypot(dx,dz),s=p.speed*dt;
      if(d<=s){g.position.x=q[0];g.position.z=q[1];p.pi=(p.pi+1)%p.path.length;}
      else{g.position.x+=dx/d*s;g.position.z+=dz/d*s;const ty=Math.atan2(dx,dz);const da=((ty-g.rotation.y+PI)%(2*PI)+2*PI)%(2*PI)-PI;g.rotation.y+=da*Math.min(1,dt*7);}}
    if(!p.pause)mix.update(dt);
    if (p.mode === "sit" && p.typing) {
      p.phase = (p.phase || 0) + dt * 5;
      const tap = Math.sin(p.phase) * 0.035;
      if (p.typing.left) p.typing.left.rotation.x += tap;
      if (p.typing.right) p.typing.right.rotation.x -= tap;
    }
  };
  return p;}
export function Person({tpl,clips,x,z,yaw=0,mode="stand",clip,path,speed,t0,drive=false,slump=false}){
  const S=useMemo(()=>create(tpl,clips[tpl.rig],{x,z,yaw,mode,clip,path,speed,t0,drive,slump}),[tpl,mode,drive,slump]);
  useFrame((_,dt)=>S.update(Math.min(dt,0.05)));
  return <primitive object={S.g}/>;}
