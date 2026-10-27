import * as THREE from "three";
import {GLTFLoader} from "three/examples/jsm/loaders/GLTFLoader.js";
import {OrbitControls} from "three/examples/jsm/controls/OrbitControls.js";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import wCasual from "./glb/wCasual.glb";import wFormal from "./glb/wFormal.glb";import wSuit from "./glb/wSuit.glb";import man from "./glb/man.glb";
import skinA from "./glb/skinA.png";
const cv=document.getElementById("cv"),renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const scene=new THREE.Scene();scene.background=new THREE.Color(0xdfe8ee);
const camera=new THREE.PerspectiveCamera(26,1,0.1,100);camera.position.set(0,1.4,12.5);
const controls=new OrbitControls(camera,cv);controls.target.set(0,0.85,0);controls.enableDamping=true;controls.update();
scene.add(new THREE.HemisphereLight(0xffffff,0xcfc2ae,1.0));const sun=new THREE.DirectionalLight(0xfff3e0,2.1);sun.position.set(3,7,6);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:5,bottom:-3,near:1,far:30});scene.add(sun);
const fl=new THREE.Mesh(new THREE.PlaneGeometry(40,40),new THREE.MeshStandardMaterial({color:0xcfc8bb,roughness:1}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;scene.add(fl);
const load=b=>new Promise((res,rej)=>new GLTFLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),"",res,rej));
function smoothGeo(g){const s=g.clone(),p=s.attributes.position,idx=s.index,n=idx?idx.count:p.count,key=new Map(),acc=[],ids=[];
  const K=i=>Math.round(p.getX(i)*1e4)+"_"+Math.round(p.getY(i)*1e4)+"_"+Math.round(p.getZ(i)*1e4),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3();
  for(let i=0;i<p.count;i++){const k=K(i);let e=key.get(k);if(e===undefined){e=acc.length;key.set(k,e);acc.push(new THREE.Vector3());}ids.push(e);}
  for(let f=0;f<n;f+=3){const a=idx?idx.getX(f):f,b=idx?idx.getX(f+1):f+1,c=idx?idx.getX(f+2):f+2;A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);C.fromBufferAttribute(p,c);N.copy(B).sub(A).cross(C.clone().sub(A));acc[ids[a]].add(N);acc[ids[b]].add(N);acc[ids[c]].add(N);}
  const nm=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){N.copy(acc[ids[i]]).normalize();nm[i*3]=N.x;nm[i*3+1]=N.y;nm[i*3+2]=N.z;}
  s.setAttribute("normal",new THREE.BufferAttribute(nm,3));return s;}
const SKIN=[0xf2c9a5,0xe0a981,0xc98b63,0x9a6342,0x6e4430];
/* nữ: ánh xạ (bộ phận, vật liệu) -> màu theo outfit */
function womanColor(model,part,mat,o){
  if(/^Skin/.test(mat))return SKIN[o.skin];
  if(/^Hair/.test(mat)||(model==="Formal"&&part==="head"&&mat==="Red"))return o.hair;
  if(mat==="Brown"||mat==="DarkBrown")return null;
  if(part==="feet")return o.shoes;
  if(model==="Suit"){if(part==="body")return mat==="White"?o.blouse:o.jacket;if(part==="legs")return o.legs;}
  if(model==="Casual"){if(part==="body")return o.blouse;if(part==="legs")return o.legs;}
  if(model==="Formal"){if(mat==="Gold")return o.belt;return o.dress;}
  return null;}
const people=[];let smooth=true;
let CASUAL_FEET=null;
function dressWoman(gl,model,o){const m=SU.clone(gl.scene);
  m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;x.frustumCulled=false;const part=(x.name.split("_")[1]||"").toLowerCase();
    if(model==="Suit"&&part==="feet"&&CASUAL_FEET){x.geometry=CASUAL_FEET.geometry;x.material=CASUAL_FEET.material.map?CASUAL_FEET.material:x.material;}
    const mats=Array.isArray(x.material)?x.material:[x.material];const nm=mats.map(mt=>{const c=mt.clone(),hex=womanColor(model,part,mt.name,o);if(hex!=null)c.color.setHex(hex);c.roughness=0.8;c.metalness=0;return c;});x.material=Array.isArray(x.material)?nm:nm[0];
    x.userData.orig=x.geometry;x.userData.smooth=smoothGeo(x.geometry);x.geometry=x.userData.smooth;});
  return m;}
/* nam: bảng màu 32x32 + tô đỉnh cho giày và tay áo dài */
function paletteTex(map){return new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.drawImage(im,0,0);const d=g.getImageData(0,0,32,32),px=d.data;
  for(let i=0;i<px.length;i+=4)for(const [from,to] of map){const fr=(from>>16)&255,fg=(from>>8)&255,fb=from&255;if(Math.abs(px[i]-fr)<4&&Math.abs(px[i+1]-fg)<4&&Math.abs(px[i+2]-fb)<4){px[i]=(to>>16)&255;px[i+1]=(to>>8)&255;px[i+2]=to&255;break;}}
  g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;res(t);};im.src=skinA;});}
async function dressMan(gl,o){const m=SU.clone(gl.scene),tex=await paletteTex([[0x73a7c4,o.shirt],[0x1560bd,o.pants],[0xffd19f,o.skin],[0x7c5823,o.hair]]);
  const skinLin=new THREE.Color(o.skin),shoeLin=new THREE.Color(o.shoes),shirtLin=new THREE.Color(o.shirt);
  m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;x.frustumCulled=false;
    const g=x.geometry.clone(),n=g.attributes.position.count,col=new Float32Array(n*3).fill(1),names=x.skeleton?x.skeleton.bones.map(b=>b.name):[],si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    for(let i=0;i<n;i++){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>bw){bw=w;bi=si.getComponent(i,k);}}const bn=names[bi]||"";
      let tint=null;if(/Foot|Toe/.test(bn))tint=shoeLin;else if(o.longSleeve&&/ForeArm/.test(bn))tint=shirtLin;
      if(tint){col[i*3]=tint.r/skinLin.r;col[i*3+1]=tint.g/skinLin.g;col[i*3+2]=tint.b/skinLin.b;}}
    g.setAttribute("color",new THREE.BufferAttribute(col,3));
    x.material=new THREE.MeshStandardMaterial({map:tex,roughness:0.85,vertexColors:true});
    x.userData.orig=g;x.userData.smooth=smoothGeo(g);x.geometry=x.userData.smooth;});
  return m;}
function stand(m,x,clipsFrom,clip){m.updateMatrixWorld(true);m.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.update();});
  const h=new THREE.Box3().setFromObject(m,true),H=h.max.y-h.min.y,g=new THREE.Group();g.add(m);g.scale.setScalar(1.75/H);g.position.set(x,0,0);g.rotation.y=-0.2*Math.sign(x);scene.add(g);
  const mix=new THREE.AnimationMixer(m),c=clipsFrom.animations.find(a=>a.name.endsWith("|"+clip)||a.name===clip);mix.clipAction(c).play();mix.update(Math.random()*2);people.push({mix,m});}
(async()=>{const [c,f,s,mn]=await Promise.all([wCasual,wFormal,wSuit,man].map(load));c.scene.traverse(o=>{if(o.isMesh&&/_Feet$/.test(o.name))CASUAL_FEET=o;});
  stand(dressWoman(s,"Suit",{skin:0,hair:0x3a2518,jacket:0x1f2a44,blouse:0xf4f4f2,legs:0x1f2a44,shoes:0x14161b}),-5.2,c,"Idle");
  stand(dressWoman(s,"Suit",{skin:1,hair:0xb98a4a,jacket:0x8a8f98,blouse:0xa9c8e8,legs:0x6b707a,shoes:0x22252b}),-3.75,c,"Interact");
  stand(dressWoman(f,"Formal",{skin:2,hair:0x1a1a1f,dress:0x7a2234,belt:0xc9a45a,shoes:0x14161b}),-2.3,f,"Wave");
  stand(dressWoman(c,"Casual",{skin:3,hair:0x2a1d14,blouse:0xf6f3ee,legs:0x2b2f38,shoes:0x14161b}),-0.85,c,"Walk");
  stand(dressWoman(s,"Suit",{skin:4,hair:0x2a1d14,jacket:0xcdb89a,blouse:0xf4f4f2,legs:0x4a3a2c,shoes:0x2a1d14}),0.6,c,"Idle");
  stand(await dressMan(mn,{shirt:0xf2f2ef,pants:0x30343b,skin:0xffd19f,hair:0x4a2f1a,shoes:0x14161b,longSleeve:true}),2.15,mn,"Idle");
  stand(await dressMan(mn,{shirt:0x9dbbe0,pants:0x1f2a44,skin:0xc68a5e,hair:0x14110f,shoes:0x3a2518,longSleeve:true}),3.7,mn,"Walk");
  stand(await dressMan(mn,{shirt:0xd9a7b0,pants:0xb7a584,skin:0xe3b48a,hair:0x6b4a2a,shoes:0x3a2518,longSleeve:false}),5.25,mn,"Idle");
  document.getElementById("load").remove();window.__ready=true;
  const btn=document.getElementById("sm");btn.onclick=()=>{smooth=!smooth;btn.textContent="Làm mượt: "+(smooth?"bật":"tắt");people.forEach(p=>p.m.traverse(o=>{if(o.isMesh)o.geometry=smooth?o.userData.smooth:o.userData.orig;}));};
})();
const clock=new THREE.Clock();(function loop(){requestAnimationFrame(loop);const dt=Math.min(0.05,clock.getDelta());people.forEach(p=>p.mix.update(dt));controls.update();renderer.render(scene,camera);})();
function rs(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener("resize",rs);rs();
