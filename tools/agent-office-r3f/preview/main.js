import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {GLB,COLORMAP} from "./assets.js";

const cv=document.getElementById("cv");
const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.9;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xdfe8ee);
const camera=new THREE.PerspectiveCamera(32,1,0.1,100);
const hash=location.hash;camera.position.set(...(hash.includes("close")?[3.3,1.6,4.6]:[10.5,7.2,10.2]));
const controls=new OrbitControls(camera,cv);controls.target.set(...(hash.includes("close")?[2.6,0.3,2.1]:[4,0,3.1]));controls.maxPolarAngle=Math.PI*0.48;controls.enableDamping=true;controls.update();
scene.add(new THREE.HemisphereLight(0xffffff,0xcfc2ae,0.85));
const sun=new THREE.DirectionalLight(0xfff3e0,1.5);sun.position.set(6,11,9);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:1,far:40});sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.02;sun.target.position.set(4,0,3);scene.add(sun,sun.target);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(80,80),new THREE.MeshStandardMaterial({color:0xb9cba6,roughness:1}));ground.rotation.x=-Math.PI/2;ground.position.y=-0.02;ground.receiveShadow=true;scene.add(ground);

const mgr=new THREE.LoadingManager();mgr.setURLModifier(u=>/colormap\.png$/.test(u)?COLORMAP:u);
const loader=new GLTFLoader(mgr),cache={};
function load(name){return cache[name]||(cache[name]=new Promise((res,rej)=>{const u=GLB[name];loader.parse(u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength),"",res,rej);}));}
function shadows(o){o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});}
/* đặt model: tâm bbox (x,z) về điểm đích, đáy y=0 */
async function place(name,x,z,rotY=0,y=0,s=1){const gl=await load(name),m=SU.clone(gl.scene);const b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3());
  m.position.set(-c.x,-b.min.y,-c.z);const g=new THREE.Group();g.add(m);g.position.set(x,y,z);g.rotation.y=rotY;g.scale.setScalar(s);shadows(g);scene.add(g);return g;}
const W=8,D=6,PI=Math.PI;
const jobs=[];
for(let i=0;i<W;i++)for(let j=0;j<D;j++)jobs.push(place("floorFull",i+0.5,j+0.5));
/* tường sau + tường trái (mặt cắt mở để thấy bên trong) */
for(let i=0;i<W;i++)jobs.push(place(i===1||i===3||i===5?"wallWindow":i===7?"wallDoorway":"wall",i+0.5,0,0));
for(let j=0;j<D;j++)jobs.push(place(j===2||j===4?"wallWindow":"wall",0,j+0.5,PI/2));
jobs.push(place("wallCorner",0.27,0.27,0));
/* khu làm việc */
const desks=[[1.5,2.2],[2.7,2.2],[3.9,2.2],[1.5,4.0],[2.7,4.0]];
desks.forEach(([x,z],i)=>{jobs.push(place("desk",x,z,0));jobs.push(place("computerScreen",x,z-0.1,PI,0.38));jobs.push(place("computerKeyboard",x,z+0.05,PI,0.38));jobs.push(place("computerMouse",x+0.22,z+0.05,PI,0.38));jobs.push(place("chairDesk",x,z-0.55,PI));});
jobs.push(place("laptop",3.9,4.0,0.4,0));jobs.push(place("desk",3.9,4.0,0));jobs.push(place("chairRounded",3.9,3.45,PI));
jobs.push(place("bookcaseOpen",0.25,1.3,PI/2));jobs.push(place("bookcaseClosedWide",0.25,2.9,PI/2));jobs.push(place("pottedPlant",0.4,5.5,0));jobs.push(place("plantSmall1",3.3,2.15,0,0.38));jobs.push(place("books",4.2,2.2,0.3,0.38));
/* lounge */
jobs.push(place("rugRound",6.4,4.3,0,0.055,2.4));jobs.push(place("loungeSofaLong",6.4,5.4,PI,0.05));jobs.push(place("tableCoffee",6.4,4.4,0,0.05));jobs.push(place("loungeChairRelax",5.2,4.5,PI/2));
jobs.push(place("lampRoundFloor",7.55,5.5,0));jobs.push(place("pottedPlant",7.6,3.2,0));jobs.push(place("speaker",5.0,5.6,0));jobs.push(place("lampSquareTable",5.0,4.55,0,0.0));
/* bếp / pantry dọc tường sau */
[5.2,5.65,6.1,6.55].forEach(x=>jobs.push(place("kitchenCabinet",x,0.3,0)));jobs.push(place("kitchenCoffeeMachine",5.65,0.3,0,0.45));jobs.push(place("kitchenFridgeLarge",7.2,0.35,0));
jobs.push(place("televisionModern",4.5,0.12,0,0.5));jobs.push(place("cabinetTelevision",4.5,0.2,0));

/* nhân vật */
const chars=[];
async function person(file,x,z,rotY,clip,extra){const gl=await load(file),m=SU.clone(gl.scene);const g=new THREE.Group();g.add(m);g.position.set(x,0,z);g.rotation.y=rotY;shadows(g);scene.add(g);
  const mix=new THREE.AnimationMixer(m),acts={};gl.animations.forEach(a=>acts[a.name]=mix.clipAction(a));const p={g,mix,acts,cur:null,t:Math.random()*3,...extra};play(p,clip);mix.update(Math.random()*2);chars.push(p);return p;}
function play(p,name,fade=0.25){const a=p.acts[name];if(!a||p.cur===a)return;a.reset().fadeIn(fade).play();if(p.cur)p.cur.fadeOut(fade);p.cur=a;p.clip=name;}
const SEATY=0.0;
const people=[
  ["char-male-a",1.5,2.2-0.55,0,"sit"],["char-female-b",2.7,2.2-0.55,0,"sit"],["char-male-c",3.9,2.2-0.55,0,"sit"],["char-female-d",1.5,4.0-0.55,0,"sit"],["char-male-e",2.7,4.0-0.55,0,"sit"],
  ["char-female-f",6.4,5.3,PI,"sit"]
];
people.forEach(a=>jobs.push(person(...a)));
/* người đi lại: đi tới máy cà phê, uống, rồi đi về lounge */
const route=[{x:4.6,z:2.8},{x:5.65,z:1.0,act:"interact-right",dur:3},{x:6.9,z:2.2},{x:5.4,z:3.2,act:"idle",dur:2.5},{x:4.6,z:2.8}];
jobs.push(person("char-male-b",4.6,2.8,0,"walk",{route,ri:1,wait:0,speed:0.7}).then(p=>p));
jobs.push(person("char-female-a",3.4,3.2,-PI/2,"idle"));
Promise.all(jobs).then(()=>{document.getElementById("load").style.opacity=0;setTimeout(()=>document.getElementById("load").remove(),500);window.__ready=true;});

const clock=new THREE.Clock();
function step(dt){chars.forEach(p=>{p.mix.update(dt);if(!p.route)return;
  if(p.wait>0){p.wait-=dt;if(p.wait<=0){p.ri=(p.ri+1)%p.route.length;play(p,"walk");}return;}
  const q=p.route[p.ri],dx=q.x-p.g.position.x,dz=q.z-p.g.position.z,d=Math.hypot(dx,dz),s=p.speed*dt;
  if(d<=s){p.g.position.x=q.x;p.g.position.z=q.z;if(q.act){p.wait=q.dur;play(p,q.act);p.g.rotation.y=q.z<2?PI:0;}else p.ri=(p.ri+1)%p.route.length;}
  else{p.g.position.x+=dx/d*s;p.g.position.z+=dz/d*s;const ty=Math.atan2(dx,dz);let da=((ty-p.g.rotation.y+PI)%(2*PI)+2*PI)%(2*PI)-PI;p.g.rotation.y+=da*Math.min(1,dt*8);}});}
function resize(){const w=innerWidth,h=innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
addEventListener("resize",resize);resize();
(function loop(){requestAnimationFrame(loop);step(Math.min(0.05,clock.getDelta()));controls.update();renderer.render(scene,camera);})();
