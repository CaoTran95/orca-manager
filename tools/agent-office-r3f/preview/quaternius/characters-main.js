import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import wCasual from "./glb/wCasual.glb";import wFormal from "./glb/wFormal.glb";import wSuit from "./glb/wSuit.glb";import wWorker from "./glb/wWorker.glb";import man from "./glb/man.glb";
import skinA from "./glb/skinA.png";import skinB from "./glb/skinB.png";import skinC from "./glb/skinC.png";
const cv=document.getElementById("cv"),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xdfe8ee);
const camera=new THREE.PerspectiveCamera(28,1,0.1,100);camera.position.set(0,1.5,11);
const controls=new OrbitControls(camera,cv);controls.target.set(0,0.85,0);controls.enableDamping=true;controls.update();
scene.add(new THREE.HemisphereLight(0xffffff,0xcfc2ae,1.0));const sun=new THREE.DirectionalLight(0xfff3e0,2.1);sun.position.set(3,7,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:5,bottom:-3,near:1,far:30});scene.add(sun);
const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshStandardMaterial({color:0xcfc8bb,roughness:1}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;scene.add(fl);
const load=b=>new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej));
const tl=new THREE.TextureLoader();
function smoothGeo(g){const s=g.clone(),p=s.attributes.position,idx=s.index,n=idx?idx.count:p.count,key=new Map(),acc=[];
  const K=i=>Math.round(p.getX(i)*1e4)+"_"+Math.round(p.getY(i)*1e4)+"_"+Math.round(p.getZ(i)*1e4),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3(),ids=[];
  for(let i=0;i<p.count;i++){const k=K(i);let e=key.get(k);if(!e){e=acc.length;key.set(k,e);acc.push(new THREE.Vector3());}ids.push(e);}
  for(let f=0;f<n;f+=3){const a=idx?idx.getX(f):f,b=idx?idx.getX(f+1):f+1,c=idx?idx.getX(f+2):f+2;A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);C.fromBufferAttribute(p,c);
    N.copy(B).sub(A).cross(C.clone().sub(A));acc[ids[a]].add(N);acc[ids[b]].add(N);acc[ids[c]].add(N);}
  const nm=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){N.copy(acc[ids[i]]).normalize();nm[i*3]=N.x;nm[i*3+1]=N.y;nm[i*3+2]=N.z;}
  s.setAttribute("normal",new THREE.BufferAttribute(nm,3));return s;}
const SKIN=[0xf2c9a5,0xe0a981,0xc98b63,0x9a6342,0x6e4430],HAIR=[0x2a1d14,0x5a3a22,0xb98a4a,0x1a1a1f,0x8a3b2a];
const people=[];let smooth=true;
function make(gl,clipsFrom,{x,clip,skin=0,hair=0,hue=0,tex}){const m=SU.clone(gl.scene);
  m.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.frustumCulled=false;
    if(tex){const t=tl.load(tex);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;o.material=new THREE.MeshStandardMaterial({map:t,roughness:0.85});}
    else{const mt=o.material.clone();const n=mt.name||"";
      if(/^Skin/.test(n))mt.color.setHex(SKIN[skin]);else if(/^Hair/.test(n))mt.color.setHex(HAIR[hair]);else if(hue&&!/Eye|Black|White/.test(n))mt.color.offsetHSL(hue,0,0);
      mt.roughness=0.85;mt.metalness=0;mt.flatShading=false;o.material=mt;}
    o.userData.orig=o.geometry;o.userData.smooth=smoothGeo(o.geometry);o.geometry=o.userData.smooth;});
  m.updateMatrixWorld(true);m.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
  const h=new THREE.Box3().setFromObject(m,true),H=h.max.y-h.min.y;const g=new THREE.Group();g.add(m);g.scale.setScalar(1.75/H);g.position.set(x,0,0);g.rotation.y=-0.25*Math.sign(x);scene.add(g);
  const mix=new THREE.AnimationMixer(m),c=clipsFrom.animations.find(a=>a.name.endsWith("|"+clip)||a.name===clip);mix.clipAction(c).play();mix.update(Math.random()*2);people.push({mix,m});}
(async()=>{
const [c,f,s,w,mn]=await Promise.all([wCasual,wFormal,wSuit,wWorker,man].map(load));
make(c,c,{x:-4.4,clip:"Idle_Neutral",skin:0,hair:2});
make(f,f,{x:-2.9,clip:"Wave",skin:1,hair:1});
make(s,c,{x:-1.4,clip:"Idle_Neutral",skin:2,hair:3});
make(w,c,{x:0.1,clip:"Interact",skin:3,hair:0});
make(c,c,{x:1.6,clip:"Walk",skin:4,hair:3,hue:0.45});
make(mn,mn,{x:3.1,clip:"Idle",tex:skinA});
make(mn,mn,{x:4.6,clip:"Walk",tex:skinB});
document.getElementById("load").remove();window.__ready=true;
})();
const btn=document.getElementById("sm");btn.onclick=()=>{smooth=!smooth;btn.textContent="Làm mượt: "+(smooth?"bật":"tắt");people.forEach(p=>p.m.traverse(o=>{if(o.isMesh)o.geometry=smooth?o.userData.smooth:o.userData.orig;}));};
if(location.hash.includes("flat"))btn.click();
const clock=new THREE.Clock();(function loop(){requestAnimationFrame(loop);const dt=Math.min(0.05,clock.getDelta());people.forEach(p=>p.mix.update(dt));controls.update();renderer.render(scene,camera);})();
function rs(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener("resize",rs);rs();
