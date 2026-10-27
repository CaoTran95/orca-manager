import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {GLB,skinA} from "./assets.js";

const PI=Math.PI,SK=2;
const hash=location.hash;
const renderer=new THREE.WebGLRenderer({canvas:document.getElementById("cv"),antialias:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=0.95;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xcfdde9);scene.fog=new THREE.Fog(0xd3e0ec,110,360);
const camera=new THREE.PerspectiveCamera(30,1,0.5,600);
const close=hash.includes("close");
camera.position.set(...(close?[-4,9,20]:[6,33,41]));
const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(...(close?[-3,0.8,6]:[1,0,0.5]));controls.enableDamping=true;controls.maxPolarAngle=PI*0.47;controls.update();
scene.add(new THREE.HemisphereLight(0xffffff,0xb9b2a6,0.95));
const sun=new THREE.DirectionalLight(0xfff1dc,2.3);sun.position.set(-28,52,38);sun.castShadow=true;sun.shadow.mapSize.set(4096,4096);
Object.assign(sun.shadow.camera,{left:-34,right:34,top:30,bottom:-30,near:10,far:140});sun.shadow.bias=-0.0003;sun.shadow.normalBias=0.03;sun.target.position.set(1,0,0);scene.add(sun,sun.target);
const fillL=new THREE.DirectionalLight(0xdce8ff,0.45);fillL.position.set(30,20,-20);scene.add(fillL);

/* ---------- vật liệu ---------- */
const M=(c,r=0.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const white=M(0xf3f1ec,0.6),wood=M(0xc99a62,0.55),darkMetal=M(0x2b2e33,0.5,0.6),frame=M(0xeceff1,0.45,0.2);
const glass=new THREE.MeshStandardMaterial({color:0xbfe0f5,roughness:0.05,metalness:0.2,transparent:true,opacity:0.14,depthWrite:false});
function tex(w,h,draw,rep){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep,rep);return t;}
function rnd(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
const concreteT=tex(512,512,(g,w,h)=>{g.fillStyle="#cfd1d2";g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${rnd(i)>0.5?"255,255,255":"90,90,95"},${0.05+rnd(i+1)*0.06})`;g.fillRect(rnd(i*3)*w,rnd(i*7)*h,2+rnd(i)*3,2+rnd(i+2)*3);}
  g.strokeStyle="rgba(80,82,86,.28)";g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();},1/4);
const carpetT=tex(256,256,(g,w,h)=>{g.fillStyle="#5d6168";g.fillRect(0,0,w,h);for(let i=0;i<3500;i++){g.fillStyle=`rgba(${rnd(i)>0.5?"255,255,255":"0,0,0"},0.07)`;g.fillRect(rnd(i*3)*w,rnd(i*5)*h,2,2);}},1/2);
function shadow(o){o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true;}});return o;}
function addBox(w,h,d,x,y,z,mat,rotY=0,parent=scene,cast=true){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.rotation.y=rotY;m.castShadow=cast;m.receiveShadow=true;parent.add(m);return m;}

/* ---------- mặt bằng đa giác ---------- */
const PLATE=[[-18,-6],[-10,-14],[13,-14],[20,-6],[20,8],[10,15],[-12,15],[-18,7]];
function shapeOf(pts){const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));s.closePath();return s;}
function flatPoly(pts,depth,y,mat,cast=false){const g=new THREE.ExtrudeGeometry(shapeOf(pts),{depth,bevelEnabled:false});g.rotateX(-PI/2);const m=new THREE.Mesh(g,mat);m.position.y=y;m.receiveShadow=true;m.castShadow=cast;scene.add(m);return m;}
function offsetPoly(pts,d){const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cz=pts.reduce((a,p)=>a+p[1],0)/pts.length;return pts.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,L=Math.hypot(dx,dz);return[p[0]+dx/L*d,p[1]+dz/L*d];});}
flatPoly(offsetPoly(PLATE,3.2),0.5,-0.54,M(0xd9d6cf,0.8));        /* mái sân thượng bao quanh */
flatPoly(PLATE,0.55,-0.56,M(0xb8bbbd,0.7));                         /* sàn kết cấu */
const floorMat=new THREE.MeshStandardMaterial({map:concreteT,roughness:0.55});
flatPoly(PLATE,0.02,-0.02,floorMat);
/* tường kính bao quanh */
function seg(ax,az,bx,bz,o={}){const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz),g=new THREE.Group();g.position.set((ax+bx)/2,0,(az+bz)/2);g.rotation.y=-Math.atan2(dz,dx);scene.add(g);
  const h=o.h||2.8,th=o.thick||0.12,mat=o.mat||white,gl=o.glass;
  const pieces=o.gap?[[-L/2,-L/2+o.gap.t*L-o.gap.w/2],[-L/2+o.gap.t*L+o.gap.w/2,L/2]]:[[-L/2,L/2]];
  pieces.forEach(([a,b])=>{const l=b-a;if(l<0.05)return;const c=(a+b)/2;
    if(gl){addBox(l,0.5,th,c,0.25,0,mat,0,g);addBox(l,h-0.5,0.035,c,0.5+(h-0.5)/2,0,glass,0,g,false);addBox(l,0.07,th,c,h,0,o.frame||frame,0,g);
      const n=Math.max(1,Math.round(l/1.6));for(let i=0;i<=n;i++)addBox(0.06,h,0.1,a+l*i/n,h/2,0,o.mull||darkMetal,0,g,false);}
    else addBox(l,h,th,c,h/2,0,mat,0,g);});
  if(o.gap){const dc=-L/2+o.gap.t*L,w=o.gap.w,door=new THREE.Group();door.position.set(dc-w/2,0,0);door.rotation.y=-1.25;g.add(door);addBox(w-0.04,2.1,0.05,w/2,1.05,0,wood,0,door);}
  return g;}
for(let i=0;i<PLATE.length;i++){const a=PLATE[i],b=PLATE[(i+1)%PLATE.length];
  seg(a[0],a[1],b[0],b[1],{h:3.3,glass:true,thick:0.28,mat:frame,frame:frame,mull:M(0x34373d,0.5,0.6)});}
/* dải khung trắng rộng trên mép (parapet) */
for(let i=0;i<PLATE.length;i++){const a=PLATE[i],b=PLATE[(i+1)%PLATE.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
  addBox(L+0.3,0.3,0.55,(a[0]+b[0])/2,3.45,(a[1]+b[1])/2,frame,-Math.atan2(dz,dx));}

/* ---------- thảm ---------- */
function roundRect(cx,cz,w,d,r){const s=new THREE.Shape(),x0=-w/2,y0=-d/2;s.moveTo(x0+r,y0);s.lineTo(x0+w-r,y0);s.quadraticCurveTo(x0+w,y0,x0+w,y0+r);s.lineTo(x0+w,y0+d-r);s.quadraticCurveTo(x0+w,y0+d,x0+w-r,y0+d);s.lineTo(x0+r,y0+d);s.quadraticCurveTo(x0,y0+d,x0,y0+d-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);
  const g=new THREE.ExtrudeGeometry(s,{depth:0.025,bevelEnabled:false});g.rotateX(-PI/2);const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({map:carpetT,roughness:0.95}));m.position.set(cx,0,cz);m.receiveShadow=true;scene.add(m);}
roundRect(-2,10.2,10.8,7.6,1.4);roundRect(8,9.1,6.6,6.4,1.4);roundRect(-12.5,-11,8,3.4,0.6);

/* ---------- nền thành phố ---------- */
(function city(){const road=M(0x6f7479,0.95);const ground=new THREE.Mesh(new THREE.PlaneGeometry(900,900),M(0x8d9298,1));ground.rotation.x=-PI/2;ground.position.y=-30;ground.receiveShadow=false;scene.add(ground);
  const winT=tex(128,128,(g,w,h)=>{g.fillStyle="#aebfce";g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=rnd(x*7+y*3)>0.25?"#d8e8f5":"#7f93a6";g.fillRect(x*32+4,y*32+5,24,22);}},1);
  const cols=[0xffffff,0xf1f4f7,0xe2e8ee,0xd5dde5];let n=0;
  for(let i=0;i<150;i++){const a=rnd(i*3+1)*PI*2,r=62+rnd(i*5+2)*190,w=9+rnd(i)*20,d=9+rnd(i+9)*20,h=22+rnd(i*7+3)*90;
    const x=Math.cos(a)*r*1.25+1,z=Math.sin(a)*r;if(Math.abs(x)<34&&Math.abs(z)<30)continue;
    const wt=winT.clone();wt.needsUpdate=true;wt.repeat.set(Math.max(1,Math.round(w/5)),Math.max(1,Math.round(h/5)));const mat=new THREE.MeshStandardMaterial({color:cols[i%cols.length],map:wt,roughness:0.4,metalness:0.2});
    const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);b.position.set(x,h/2-30,z);b.castShadow=false;scene.add(b);n++;}
  /* đường phố sát tòa nhà */
  const st=new THREE.Mesh(new THREE.PlaneGeometry(500,9),road);st.rotation.x=-PI/2;st.position.set(0,-0.6,46);scene.add(st);
  const st2=new THREE.Mesh(new THREE.PlaneGeometry(9,500),road);st2.rotation.x=-PI/2;st2.position.set(-40,-0.6,0);scene.add(st2);})();

/* ---------- nạp asset ---------- */
const load=b=>new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej));
const G={};
const KCOL={chairDesk:{carpet:0x2c2f34,metalMedium:0x55595f},chairRounded:{wood:0x3a3f48},loungeSofa:{carpet:0x8aa08f,wood:0x8a6a48},loungeSofaLong:{carpet:0x8aa08f,wood:0x8a6a48},
  stoolBar:{carpet:0x5f8a62,wood:0xb98a5a},desk:{wood:0xdcbc90,metal:0x30343a},pottedPlant:{plant:0x3e8a4e,wood:0xc9805a,woodDark:0xa8664a},plantSmall1:{plant:0x3e8a4e,wood:0xc9805a,woodDark:0xa8664a},plantSmall2:{plant:0x3e8a4e,wood:0xc9805a},
  kitchenCabinet:{wood:0xe6e2da,woodDark:0xb98a5a,metal:0xbfc4ca},bookcaseOpen:{wood:0xdcbc90,woodDark:0xb98a5a},tableCoffee:{wood:0xdcbc90}};
function recolor(){Object.keys(KCOL).forEach(k=>{const gl=G["k_"+k];if(!gl)return;const seen=new Set();gl.scene.traverse(o=>{if(!o.isMesh)return;(Array.isArray(o.material)?o.material:[o.material]).forEach(mt=>{if(seen.has(mt))return;seen.add(mt);const c=KCOL[k][mt.name];if(c!=null)mt.color.setHex(c);});});});}
function kenney(name,x,z,rotY=0,y=0,s=1){const gl=G["k_"+name],m=SU.clone(gl.scene),b=new THREE.Box3().setFromObject(m),c=b.getCenter(new THREE.Vector3());m.position.set(-c.x,-b.min.y,-c.z);
  const g=new THREE.Group();g.add(m);g.position.set(x,y,z);g.rotation.y=rotY;g.scale.setScalar(SK*s);shadow(g);scene.add(g);return g;}
/* ---------- nhân vật ---------- */
function smoothGeo(g){if(g.userData.sm)return g.userData.sm;const s=g.clone(),p=s.attributes.position,idx=s.index,n=idx?idx.count:p.count,key=new Map(),acc=[],ids=[];
  const K=i=>Math.round(p.getX(i)*1e4)+"_"+Math.round(p.getY(i)*1e4)+"_"+Math.round(p.getZ(i)*1e4),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3();
  for(let i=0;i<p.count;i++){const k=K(i);let e=key.get(k);if(e===undefined){e=acc.length;key.set(k,e);acc.push(new THREE.Vector3());}ids.push(e);}
  for(let f=0;f<n;f+=3){const a=idx?idx.getX(f):f,b=idx?idx.getX(f+1):f+1,c=idx?idx.getX(f+2):f+2;A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);C.fromBufferAttribute(p,c);N.copy(B).sub(A).cross(C.clone().sub(A));acc[ids[a]].add(N);acc[ids[b]].add(N);acc[ids[c]].add(N);}
  const nm=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){N.copy(acc[ids[i]]).normalize();nm[i*3]=N.x;nm[i*3+1]=N.y;nm[i*3+2]=N.z;}
  s.setAttribute("normal",new THREE.BufferAttribute(nm,3));g.userData.sm=s;return s;}
const SKIN=[0xf2c9a5,0xe0a981,0xc98b63,0x9a6342,0x6e4430];
function womanColor(model,part,mat,o){
  if(/^Skin/.test(mat))return SKIN[o.skin];
  if(/^Hair/.test(mat)||(model==="Formal"&&part==="head"&&mat==="Red"))return o.hair;
  if(mat==="Brown"||mat==="DarkBrown")return null;
  if(part==="feet")return o.shoes;
  if(model==="Suit"){if(part==="body")return mat==="White"?o.blouse:o.jacket;if(part==="legs")return o.legs;}
  if(model==="Casual"){if(part==="body")return o.blouse;if(part==="legs")return o.legs;}
  if(model==="Formal"){if(mat==="Gold")return o.belt;return o.dress;}
  return null;}
function womanTpl(gl,model,o){const m=SU.clone(gl.scene);
  m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;x.frustumCulled=false;const part=(x.name.split("_")[1]||"").toLowerCase();
    const mats=Array.isArray(x.material)?x.material:[x.material];const nm=mats.map(mt=>{const c=mt.clone(),hex=womanColor(model,part,mt.name,o);if(hex!=null)c.color.setHex(hex);c.roughness=0.8;c.metalness=0;return c;});x.material=Array.isArray(x.material)?nm:nm[0];x.geometry=smoothGeo(x.geometry);});
  return {scene:m,rig:"w",H:null};}
function paletteTex(map){return new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.drawImage(im,0,0);const d=g.getImageData(0,0,32,32),px=d.data;
  for(let i=0;i<px.length;i+=4)for(const [from,to] of map){const fr=(from>>16)&255,fg=(from>>8)&255,fb=from&255;if(Math.abs(px[i]-fr)<4&&Math.abs(px[i+1]-fg)<4&&Math.abs(px[i+2]-fb)<4){px[i]=(to>>16)&255;px[i+1]=(to>>8)&255;px[i+2]=to&255;break;}}
  g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;res(t);};im.src=skinA;});}
async function manTpl(gl,o){const m=SU.clone(gl.scene),tx=await paletteTex([[0x73a7c4,o.shirt],[0x1560bd,o.pants],[0xffd19f,o.skin],[0x7c5823,o.hair]]);
  const skinLin=new THREE.Color(o.skin),shoeLin=new THREE.Color(o.shoes),shirtLin=new THREE.Color(o.shirt);
  m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;x.frustumCulled=false;
    const g=x.geometry.clone(),n=g.attributes.position.count,col=new Float32Array(n*3).fill(1),names=x.skeleton?x.skeleton.bones.map(b=>b.name):[],si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    for(let i=0;i<n;i++){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>bw){bw=w;bi=si.getComponent(i,k);}}const bn=names[bi]||"";
      let tint=null;if(/Foot|Toe/.test(bn))tint=shoeLin;else if(o.longSleeve&&/ForeArm/.test(bn))tint=shirtLin;
      if(tint){col[i*3]=tint.r/skinLin.r;col[i*3+1]=tint.g/skinLin.g;col[i*3+2]=tint.b/skinLin.b;}}
    g.setAttribute("color",new THREE.BufferAttribute(col,3));x.material=new THREE.MeshStandardMaterial({map:tx,roughness:0.85,vertexColors:true});x.geometry=smoothGeo(g);});
  return {scene:m,rig:"m",H:null};}
function filterClip(clip,re){return new THREE.AnimationClip(clip.name,clip.duration,clip.tracks.filter(t=>re.test(t.name)));}
const ARM_RE_W=/(Shoulder|UpperArm|LowerArm|Wrist|Hand|Index|Middle|Ring|Pinky|Thumb|Neck|Head|Chest|Torso)/,ARM_RE_M=/(Shoulder|Arm|Hand|Neck|Head)/;
const people=[];
function spawn(tpl,x,z,yaw,mode,o={}){const m=SU.clone(tpl.scene);m.updateMatrixWorld(true);
  if(!tpl.H){const b=new THREE.Box3().setFromObject(m,true);tpl.H=b.max.y-b.min.y;}
  const bones={};m.traverse(q=>{if(q.isBone)bones[q.name.replace(/\./g,"")]=q;});
  const g=new THREE.Group();g.add(m);g.scale.setScalar(1.75/tpl.H);g.position.set(x,0,z);g.rotation.y=yaw;scene.add(g);
  const p={g,m,bones,tpl,mode,mix:new THREE.AnimationMixer(m),speed:o.speed||1.15,path:o.path,pi:0,wait:0,osc:Math.random()*6,ts:0.9+rnd(x*7+z)*0.25};
  const clips=tpl.rig==="w"?CLIPS.w:CLIPS.m;
  if(mode==="sit"){const legs=tpl.rig==="w"?{ul:["UpperLegL","UpperLegR"],ll:["LowerLegL","LowerLegR"],a:1.45,b:-1.45}:{ul:["LeftUpLeg","RightUpLeg"],ll:["LeftLeg","RightLeg"],a:1.5,b:-1.4};
    p.legs=legs;legs.ul.concat(legs.ll).forEach(n=>{bones[n].userData.rest=bones[n].quaternion.clone();});
    const armClip=(tpl.rig==="w"?CLIPS.w:CLIPS.m).find(c=>c.name.endsWith(tpl.rig==="w"?SIT_ARM_W:SIT_ARM_M));
    const fc=filterClip(armClip,tpl.rig==="w"?ARM_RE_W:ARM_RE_M);const act=p.mix.clipAction(fc);act.play();p.mix.update(o.t0!=null?o.t0:rnd(x+z)*0.8);act.paused=!o.live;p.act=act;}
  else{const c=clips.find(c=>c.name.endsWith("|"+(o.clip||"Idle"))||c.name===(o.clip||"Idle"));p.mix.clipAction(c).play();p.mix.update(Math.random()*2);}
  if(mode==="sit")poseLegs(p);
  /* chạm đất */
  g.updateMatrixWorld(true);const bb=new THREE.Box3().setFromObject(g,true);g.position.y-=bb.min.y;
  people.push(p);return p;}
function poseLegs(p){const l=p.legs,b=p.bones;l.ul.forEach(n=>{b[n].quaternion.copy(b[n].userData.rest);b[n].rotateX(l.a);});l.ll.forEach(n=>{b[n].quaternion.copy(b[n].userData.rest);b[n].rotateX(l.b);});}
let CLIPS={w:[],m:[]};const SIT_ARM_W="Interact",SIT_ARM_M="Working";

/* ---------- bàn làm việc ---------- */
function workstation(x,z,yaw,tplFn,o={}){const f=[Math.sin(yaw),Math.cos(yaw)];
  kenney("desk",x+f[0]*0.9,z+f[1]*0.9,yaw);
  kenney("computerScreen",x+f[0]*1.15,z+f[1]*1.15,yaw+PI,0.76);
  kenney("computerKeyboard",x+f[0]*0.78,z+f[1]*0.78,yaw+PI,0.76);
  kenney("computerMouse",x+f[0]*0.78+f[1]*0.42,z+f[1]*0.78-f[0]*0.42,yaw+PI,0.76);
  kenney("chairDesk",x,z,yaw,0);
  if(tplFn)spawn(tplFn(),x,z,yaw,"sit",o);}

(async()=>{
  const names=Object.keys(GLB);await Promise.all(names.map(async n=>{G[n]=await load(GLB[n]);}));
  recolor();CLIPS.w=G.wCasual.animations;CLIPS.m=G.man.animations;
  /* mẫu nhân vật */
  const W={
    navy:womanTpl(G.hSuit,"Suit",{skin:0,hair:0x3a2518,jacket:0x1f2a44,blouse:0xf4f4f2,legs:0x1f2a44,shoes:0x14161b}),
    grey:womanTpl(G.hSuit,"Suit",{skin:1,hair:0xb98a4a,jacket:0x8a8f98,blouse:0xa9c8e8,legs:0x6b707a,shoes:0x22252b}),
    beige:womanTpl(G.hSuit,"Suit",{skin:4,hair:0x2a1d14,jacket:0xcdb89a,blouse:0xf4f4f2,legs:0x4a3a2c,shoes:0x2a1d14}),
    black:womanTpl(G.hSuit,"Suit",{skin:2,hair:0x1a1a1f,jacket:0x2a2c31,blouse:0xd9a7b0,legs:0x2a2c31,shoes:0x14161b}),
    dress:womanTpl(G.hFormal,"Formal",{skin:2,hair:0x1a1a1f,dress:0x7a2234,belt:0xc9a45a,shoes:0x14161b}),
    blouse:womanTpl(G.hCasual,"Casual",{skin:3,hair:0x2a1d14,blouse:0xf6f3ee,legs:0x2b2f38,shoes:0x14161b}),
    walkA:womanTpl(G.wCasual,"Casual",{skin:0,hair:0xb98a4a,blouse:0xf6f3ee,legs:0x2b2f38,shoes:0x14161b}),
    walkB:womanTpl(G.wCasual,"Casual",{skin:1,hair:0x5a3a22,blouse:0xa9c8e8,legs:0x1f2a44,shoes:0x14161b})};
  const Mn={
    white:await manTpl(G.man,{shirt:0xf2f2ef,pants:0x30343b,skin:0xffd19f,hair:0x4a2f1a,shoes:0x14161b,longSleeve:true}),
    blue:await manTpl(G.man,{shirt:0x9dbbe0,pants:0x1f2a44,skin:0xc68a5e,hair:0x14110f,shoes:0x3a2518,longSleeve:true}),
    pink:await manTpl(G.man,{shirt:0xd9a7b0,pants:0xb7a584,skin:0xe3b48a,hair:0x6b4a2a,shoes:0x3a2518,longSleeve:false})};
  const pool=[()=>W.navy,()=>Mn.white,()=>W.grey,()=>W.beige,()=>Mn.blue,()=>W.black,()=>W.blouse,()=>Mn.pink,()=>W.dress];let pi=0;const next=()=>pool[(pi++)%pool.length]();

  /* khu làm việc phía trên trái */
  [-15.5,-12.4,-9.3].forEach(x=>workstation(x,-11.3,0,next));
  /* các phòng riêng bên trái */
  const rooms=[[-5.6,-1.8],[-1.8,2.2],[2.2,6.4]];
  rooms.forEach(([z0,z1],i)=>{seg(-12,z0,-12,z1,{h:2.7,glass:true,gap:{t:0.5,w:1.05},mat:white});if(i)seg(-18,z0,-12,z0,{h:2.7,thick:0.14});
    const zc=(z0+z1)/2;workstation(-16.7,zc,PI/2,next);kenney("pottedPlant",-12.8,z0+0.6,0,0,1.2);kenney("bookcaseOpen",-17.7,z1-0.7,PI/2,0,1.0);});
  seg(-18,6.4,-12,6.4,{h:2.7,thick:0.14});
  /* lễ tân: quầy cong + tường logo */
  const C=[-5,0.2];
  (function reception(){const R1=2.2,R2=3.0,th0=0.18*PI,th1=0.82*PI,pts=[];for(let i=0;i<=24;i++){const t=th0+(th1-th0)*i/24;pts.push([C[0]+R2*Math.cos(t),C[1]+R2*Math.sin(t)]);}for(let i=24;i>=0;i--){const t=th0+(th1-th0)*i/24;pts.push([C[0]+R1*Math.cos(t),C[1]+R1*Math.sin(t)]);}
    flatPoly(pts,1.05,0,M(0xd9b98a,0.55),true);const top=flatPoly(pts,0.05,1.05,white,true);top.scale.set(1,1,1);
    const wallG=new THREE.CylinderGeometry(4.2,4.2,3.0,48,1,true,PI-1.0,2.0);const wall=new THREE.Mesh(wallG,new THREE.MeshStandardMaterial({color:0xcf9f68,roughness:0.55,side:THREE.DoubleSide}));wall.position.set(C[0],1.5,C[1]);wall.castShadow=true;wall.receiveShadow=true;scene.add(wall);
    const lt=tex(512,200,(g,w,h)=>{g.fillStyle="rgba(0,0,0,0)";g.clearRect(0,0,w,h);g.fillStyle="#fffaf0";g.font="bold 76px system-ui,sans-serif";g.textAlign="center";g.fillText("ORCA",w/2,92);g.font="600 44px system-ui,sans-serif";g.fillText("AI HQ",w/2,150);});
    const lg=new THREE.Mesh(new THREE.PlaneGeometry(3.4,1.35),new THREE.MeshBasicMaterial({map:lt,transparent:true}));lg.position.set(C[0],1.7,C[1]-4.2+0.05);scene.add(lg);
    kenney("laptop",C[0],C[1]+1.1,PI,1.05,0.7);spawn(W.black,C[0],C[1]-0.5,0,"stand",{clip:"Idle"});})();
  /* cụm bàn A (giữa trước) và B (phải) */
  [-1,0,1].forEach(c=>[0,1].forEach(r=>{if(c===1&&r===1)return;workstation(-2+c*2.1,8.2+r*3.5,0,next);}));
  [-0.5,0.5].forEach(c=>[0,1].forEach(r=>workstation(8+c*2.1,7+r*3.5,0,next)));
  /* planter dài + cây */
  [[-8.5,12.6,0],[2.2,13.2,0],[12.5,12.6,0]].forEach(([x,z],i)=>{addBox(4.8,0.6,0.8,x,0.3,z,white);for(let k=0;k<4;k++)kenney(k%2?"plantSmall1":"pottedPlant",x-1.8+k*1.2,z,rnd(k+i)*6,0.6,1.25);});
  /* pantry */
  for(let i=0;i<6;i++)kenney("kitchenCabinet",1.5+i*0.86,-13.3,0,0,1);kenney("kitchenCoffeeMachine",3.2,-13.3,0,0.9,1);kenney("kitchenFridgeLarge",7.7,-13.2,0,0,1.0);
  addBox(3.8,0.95,1.1,4.6,0.475,-10.6,white);addBox(4.0,0.06,1.3,4.6,0.97,-10.6,wood);[0,1,2,3].forEach(k=>kenney("stoolBar",3.2+k*0.95,-9.5,0,0,1));
  spawn(W.walkB,6.2,-11.6,0,"stand",{clip:"Idle"});spawn(Mn.blue,3.0,-9.4,PI,"stand",{clip:"Idle"});
  /* lounge */
  kenney("loungeSofaLong",14,-10.8,PI/2,0,1.0);kenney("loungeSofa",11.2,-8.2,0,0,1);kenney("tableCoffee",12.6,-10.2,0,0,1);kenney("pottedPlant",13.4,-6.8,0,0,1.4);kenney("lampRoundFloor",14.8,-7.2,0,0,1.2);
  /* phòng họp kính */
  seg(12,-3.6,12,4,{h:2.9,glass:true,gap:{t:0.5,w:1.1},mat:white});seg(12,-3.6,19.98,-3.6,{h:2.9,glass:true,mat:white});seg(12,4,19.98,4,{h:2.9,glass:true,mat:white});
  addBox(4.4,0.07,1.3,16.4,0.76,0.2,wood);[-1.9,1.9].forEach(dx=>addBox(0.08,0.76,1.1,16.4+dx,0.38,0.2,darkMetal));
  [0,1,2].forEach(i=>{const x=15+i*1.4;kenney("chairRounded",x,-1.05,0,0,1.15);kenney("chairRounded",x,1.45,PI,0,1.15);});
  [[15,-1.05,0,W.grey],[16.4,-1.05,0,Mn.white],[17.8,-1.05,0,W.dress],[15,1.45,PI,Mn.blue],[16.4,1.45,PI,W.beige]].forEach(([x,z,yaw,t])=>spawn(t,x,z,yaw,"sit",{t0:0.2}));
  const sc=tex(512,288,(g,w,h)=>{g.fillStyle="#f4f6f8";g.fillRect(0,0,w,h);g.fillStyle="#2f7bd0";[60,110,150,200,240].forEach((v,i)=>g.fillRect(40+i*36,h-30-v*0.9,24,v*0.9));g.fillStyle="#1b2430";g.font="bold 26px sans-serif";g.fillText("Q4 Roadmap",30,40);},1);
  const scr=new THREE.Mesh(new THREE.PlaneGeometry(3.6,2.0),new THREE.MeshBasicMaterial({map:sc}));scr.position.set(19.85,1.7,0.2);scr.rotation.y=-PI/2;scene.add(scr);
  spawn(W.walkA,18.7,0.2,-PI/2,"stand",{clip:"Interact"});
  /* bổ sung chi tiết: cây quanh tường, máy in, giá sách, thảm lounge */
  [[-16.5,-12],[-14,-13],[-16.8,8.5],[-14.8,12.5],[-9,14],[5,14],[15.8,12],[18.2,7],[18.5,-4.8],[10.5,-13],[12.8,-12.8],[-0.4,-6],[-7.6,-2],[6,-1.5],[-11,6]].forEach((p,i)=>kenney(i%3?"pottedPlant":"plantSmall1",p[0],p[1],rnd(i)*6,0,i%3?1.5:1.7));
  addBox(0.9,1.1,0.7,10.4,0.55,-13.2,white);addBox(0.9,0.08,0.7,10.4,1.14,-13.2,darkMetal);addBox(0.5,0.4,0.1,10.4,1.4,-13.2,M(0x9fb7c9,0.4));
  kenney("bookcaseOpen",-6.2,-13.4,0,0,1.15);kenney("bookcaseOpen",-4.9,-13.4,0,0,1.15);kenney("bookcaseOpen",-3.6,-13.4,0,0,1.15);
  addBox(5.2,0.03,3.4,12.6,0.03,-9.4,M(0xe6dfd2,1));
  /* người đi lại */
  const route=(pts)=>({path:pts});
  spawn(W.walkA,-8,4.2,0,"walk",route([[-8,4.2],[4,4.2],[4,-6.5],[-8,-6.5]]));
  spawn(Mn.white,10.5,3,0,"walk",route([[10.5,3],[10.5,13.5],[1.5,13.5],[1.5,3]]));
  spawn(W.walkB,11,0.8,0,"walk",route([[11,0.8],[11,-6],[3,-6],[3,-4],[11,-4]]));
  spawn(Mn.pink,-3.5,15.5-4.7,0,"walk",route([[-3.5,6],[8,6],[8,5],[-3.5,5]]));
  document.getElementById("load").remove();window.__ready=true;
})();

const clock=new THREE.Clock();
function stepWalk(p,dt){const q=p.path[(p.pi+1)%p.path.length],dx=q[0]-p.g.position.x,dz=q[1]-p.g.position.z,d=Math.hypot(dx,dz),s=p.speed*dt;
  if(d<=s){p.g.position.x=q[0];p.g.position.z=q[1];p.pi=(p.pi+1)%p.path.length;}else{p.g.position.x+=dx/d*s;p.g.position.z+=dz/d*s;const ty=Math.atan2(dx,dz);let da=((ty-p.g.rotation.y+PI)%(2*PI)+2*PI)%(2*PI)-PI;p.g.rotation.y+=da*Math.min(1,dt*7);}}
(function loop(){requestAnimationFrame(loop);const dt=Math.min(0.05,clock.getDelta());
  people.forEach(p=>{if(p.mode==="walk"&&!p.act){if(!p.walkInit){const c=(p.tpl.rig==="w"?CLIPS.w:CLIPS.m).find(c=>c.name.endsWith("|Walk")||c.name==="Walk");p.mix.stopAllAction();p.mix.clipAction(c).play();p.walkInit=1;}stepWalk(p,dt);}
    p.mix.update(dt*(p.mode==="walk"?1:p.mode==="sit"&&p.act&&!p.act.paused?1:0.0001)+(p.mode==="stand"?dt:0));
    if(p.mode==="sit"){poseLegs(p);}});
  controls.update();renderer.render(scene,camera);})();
function rs(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener("resize",rs);rs();
