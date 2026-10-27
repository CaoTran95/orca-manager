/* Kiến trúc dựng tham số: sàn đa giác, tường kính, vách, thảm, lễ tân cong, nền thành phố. */
import {useMemo} from "react";
import * as THREE from "three";
import {mergeGeometries} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {PI,rnd,canvasTex,M} from "../lib/util.js";

export const white=M(0xf4f2ec,0.62),wood=M(0xc9a06a,0.55),darkMetal=M(0x1a1c20,0.48,0.35),frame=M(0xf7f8f6,0.4,0.12),mullion=M(0x14161a,0.45,0.4);
const glass=new THREE.MeshStandardMaterial({color:0xc5d4e2,roughness:0.08,metalness:0.12,transparent:true,opacity:0.2,depthWrite:false});
export const PLATE=[[-18,-6],[-10,-14],[13,-14],[20,-6],[20,8],[10,15],[-12,15],[-18,7]];

export const Box=({s,p,r=0,m,cast=false,receive=true})=>(
  <mesh position={p} rotation-y={r} castShadow={cast} receiveShadow={receive} material={m}><boxGeometry args={s}/></mesh>);

const shapeOf=pts=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(p[0],-p[1]):s.moveTo(p[0],-p[1]));s.closePath();return s;};
export function Poly({pts,depth,y=0,mat,cast=false,uvScale=0}){
  const geo=useMemo(()=>{
    const g=new THREE.ExtrudeGeometry(shapeOf(pts),{depth,bevelEnabled:false});
    g.rotateX(-PI/2);
    if(uvScale>0){
      const pos=g.attributes.position,uv=g.attributes.uv;
      for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)*uvScale,pos.getZ(i)*uvScale);
      uv.needsUpdate=true;
    }
    return g;
  },[pts,depth,uvScale]);
  return <mesh geometry={geo} position-y={y} material={mat} castShadow={cast} receiveShadow/>;}
const offsetPoly=(pts,d)=>{const cx=pts.reduce((a,p)=>a+p[0],0)/pts.length,cz=pts.reduce((a,p)=>a+p[1],0)/pts.length;return pts.map(p=>{const dx=p[0]-cx,dz=p[1]-cz,L=Math.hypot(dx,dz);return[p[0]+dx/L*d,p[1]+dz/L*d];});};

/* đoạn tường: đặc hoặc kính (sill + kính + khung + cột), có thể có ô cửa với cánh cửa gỗ mở */
export function Seg({a,b,h=2.8,thick=0.12,glassWall=false,gap,mat=white,frameMat=frame,mull=darkMetal,sill=0.5}){
  const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);
  const pieces=gap?[[-L/2,-L/2+gap.t*L-gap.w/2],[-L/2+gap.t*L+gap.w/2,L/2]]:[[-L/2,L/2]];
  const sillH=Math.min(Math.max(0.2,sill),h-0.35);
  return <group position={[(a[0]+b[0])/2,0,(a[1]+b[1])/2]} rotation-y={-Math.atan2(dz,dx)}>
    {pieces.map(([p0,p1],i)=>{const l=p1-p0;if(l<0.05)return null;const c=(p0+p1)/2;
      if(!glassWall)return <Box key={i} s={[l,Math.min(h,1.2),thick]} p={[c,Math.min(h,1.2)/2,0]} m={mat}/>;
      const n=Math.max(1,Math.round(l/1.6));
      return <group key={i}>
        <Box s={[l,sillH,thick]} p={[c,sillH/2,0]} m={mat}/>
        <Box s={[l,h-sillH,0.035]} p={[c,sillH+(h-sillH)/2,0]} m={glass} cast={false}/>
        <Box s={[l,0.07,thick]} p={[c,h,0]} m={frameMat}/>
        {Array.from({length:n+1},(_,k)=><Box key={k} s={[0.08,h,0.12]} p={[p0+l*k/n,h/2,0]} m={mull} cast={false}/>)}
      </group>;})}
    {gap&&<group position={[-L/2+gap.t*L-gap.w/2,0,0]} rotation-y={-1.25}><Box s={[gap.w-0.04,2.1,0.05]} p={[gap.w/2,1.05,0]} m={wood}/></group>}
  </group>;}

export function Plate(){
  const concrete=useMemo(()=>canvasTex(512,512,(g,w,h)=>{g.fillStyle="#cfd1d2";g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){g.fillStyle=`rgba(${rnd(i)>0.5?"255,255,255":"90,90,95"},${0.05+rnd(i+1)*0.06})`;g.fillRect(rnd(i*3)*w,rnd(i*7)*h,2+rnd(i)*3,2+rnd(i+2)*3);}
    g.strokeStyle="rgba(80,82,86,.28)";g.lineWidth=2;g.strokeRect(1,1,w-2,h-2);g.beginPath();g.moveTo(w/2,0);g.lineTo(w/2,h);g.moveTo(0,h/2);g.lineTo(w,h/2);g.stroke();},1/4),[]);
  const roof=useMemo(()=>offsetPoly(PLATE,3.2),[]);
  const floorMat=useMemo(()=>new THREE.MeshStandardMaterial({map:concrete,roughness:0.55}),[concrete]);
  return <group>
    <Poly pts={roof} depth={0.5} y={-0.54} mat={M(0xd9d6cf,0.8)}/>
    <Poly pts={PLATE} depth={0.55} y={-0.56} mat={M(0xb8bbbd,0.7)}/>
    <Poly pts={PLATE} depth={0.02} y={-0.02} mat={floorMat}/>
    {PLATE.map((a,i)=>{const b=PLATE[(i+1)%PLATE.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);return <group key={i}>
      <Seg a={a} b={b} h={3.3} thick={0.28} glassWall mat={frame} mull={mullion}/>
      <Box s={[L+0.3,0.3,0.55]} p={[(a[0]+b[0])/2,3.45,(a[1]+b[1])/2]} r={-Math.atan2(dz,dx)} m={frame}/></group>;})}
  </group>;}

export function Carpet({x,z,w,d,r=1.4}){
  const geo=useMemo(()=>{const s=new THREE.Shape(),x0=-w/2,y0=-d/2;s.moveTo(x0+r,y0);s.lineTo(x0+w-r,y0);s.quadraticCurveTo(x0+w,y0,x0+w,y0+r);s.lineTo(x0+w,y0+d-r);s.quadraticCurveTo(x0+w,y0+d,x0+w-r,y0+d);s.lineTo(x0+r,y0+d);s.quadraticCurveTo(x0,y0+d,x0,y0+d-r);s.lineTo(x0,y0+r);s.quadraticCurveTo(x0,y0,x0+r,y0);
    const g=new THREE.ExtrudeGeometry(s,{depth:0.025,bevelEnabled:false});g.rotateX(-PI/2);return g;},[w,d,r]);
  const mat=useMemo(()=>new THREE.MeshStandardMaterial({map:canvasTex(256,256,(g,W,H)=>{g.fillStyle="#5d6168";g.fillRect(0,0,W,H);for(let i=0;i<3500;i++){g.fillStyle=`rgba(${rnd(i)>0.5?"255,255,255":"0,0,0"},0.07)`;g.fillRect(rnd(i*3)*W,rnd(i*5)*H,2,2);}},1/2),roughness:0.95}),[]);
  return <mesh geometry={geo} material={mat} position={[x,0,z]} receiveShadow/>;}

/* quầy lễ tân cong + tường gỗ cong có logo */
export function Reception({c=[-5,0.2]}){
  const {counter,top,wallGeo,logo}=useMemo(()=>{const R1=2.2,R2=3.0,t0=0.18*PI,t1=0.82*PI,pts=[];
    for(let i=0;i<=24;i++){const t=t0+(t1-t0)*i/24;pts.push([c[0]+R2*Math.cos(t),c[1]+R2*Math.sin(t)]);}
    for(let i=24;i>=0;i--){const t=t0+(t1-t0)*i/24;pts.push([c[0]+R1*Math.cos(t),c[1]+R1*Math.sin(t)]);}
    const mk=d=>{const g=new THREE.ExtrudeGeometry(shapeOf(pts),{depth:d,bevelEnabled:false});g.rotateX(-PI/2);return g;};
    const lt=canvasTex(512,200,(g,w)=>{g.clearRect(0,0,w,200);g.fillStyle="#fffaf0";g.font="bold 76px system-ui,sans-serif";g.textAlign="center";g.fillText("ORCA",w/2,92);g.font="600 44px system-ui,sans-serif";g.fillText("AI HQ",w/2,150);});
    return {counter:mk(1.05),top:mk(0.05),wallGeo:new THREE.CylinderGeometry(4.2,4.2,3.0,48,1,true,PI-1.0,2.0),logo:lt};},[c]);
  return <group>
    <mesh geometry={counter} material={M(0xd9b98a,0.55)} castShadow receiveShadow/>
    <mesh geometry={top} position-y={1.05} material={white} castShadow receiveShadow/>
    <mesh geometry={wallGeo} position={[c[0],1.5,c[1]]} castShadow receiveShadow><meshStandardMaterial color={0xcf9f68} roughness={0.55} side={THREE.DoubleSide}/></mesh>
    <mesh position={[c[0],1.7,c[1]-4.2+0.05]}><planeGeometry args={[3.4,1.35]}/><meshBasicMaterial map={logo} transparent/></mesh>
  </group>;}

/* nền thành phố: tòa nhà có cửa sổ, ngầm trong sương */
function drawFloor(kind){
  return (g,w,h)=>{
    if(kind==="wood"){
      g.fillStyle="#d4cfc4";g.fillRect(0,0,w,h);
      for(let i=0;i<700;i++){
        g.fillStyle=`rgba(${70+Math.floor(rnd(i)*40)},${62+Math.floor(rnd(i+4)*30)},48,${0.04+rnd(i+8)*0.06})`;
        g.fillRect((rnd(i*3)*(w-4)), (rnd(i*5)*(h-3)), 2+rnd(i+2)*4, 2);
      }
      return;
    }
    if(kind==="tile"||kind==="marble"){
      g.fillStyle=kind==="marble"?"#e7e3da":"#d5d3cc";g.fillRect(0,0,w,h);
      g.strokeStyle=kind==="marble"?"rgba(150,140,130,.55)":"rgba(120,118,112,.7)";g.lineWidth=3;g.strokeRect(2,2,w-4,h-4);
      return;
    }
    const base=kind==="rug"?"#3e444c":kind==="carpet"?"#d7d8d4":kind==="corridor"?"#ddd9d0":kind==="terrace"?"#e6e1d8":"#d9dad6";
    g.fillStyle=base;g.fillRect(0,0,w,h);
    const specks=kind==="rug"||kind==="carpet"?2200:900;
    const speck=kind==="rug"?0.1:0.05;
    for(let i=0;i<specks;i++){g.fillStyle=`rgba(${rnd(i+kind.length)>0.5?"255,255,255":"20,20,24"},${speck})`;g.fillRect(rnd(i*3)*w,rnd(i*7)*h,2,2);}
  };
}
const floorCache=new Map();
export function floorMaterial(kind){
  if(floorCache.has(kind))return floorCache.get(kind);
  const map=canvasTex(256,256,drawFloor(kind),1);
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;map.magFilter=THREE.LinearFilter;map.anisotropy=8;
  const under=kind==="rug"?-8:kind==="concrete"||kind==="terrace"?4:kind==="corridor"?1:-3;
  const mat=new THREE.MeshStandardMaterial({
    map,color:0xffffff,roughness:kind==="wood"?0.62:kind==="rug"?0.96:0.86,metalness:0,
    polygonOffset:true,polygonOffsetFactor:under,polygonOffsetUnits:under,
  });
  floorCache.set(kind,mat);return mat;
}

/* nền thành phố quanh lỗ của tòa nhà: tháp sát sân thượng, chìm trong sương */
export function City({span=34,hole}){
  const box=hole||{minX:-span,maxX:span,minZ:-span*0.85,maxZ:span*0.85};
  const winT=useMemo(()=>canvasTex(128,128,(g,w,h)=>{g.fillStyle="#aebfce";g.fillRect(0,0,w,h);for(let y=0;y<4;y++)for(let x=0;x<4;x++){g.fillStyle=rnd(x*7+y*3)>0.25?"#d8e8f5":"#7f93a6";g.fillRect(x*32+4,y*32+5,24,22);}},1),[]);
  const list=useMemo(()=>{const out=[],cols=[0xffffff,0xf1f4f7,0xe2e8ee,0xd5dde5];
    const cx=(box.minX+box.maxX)/2,cz=(box.minZ+box.maxZ)/2,r0=Math.hypot(box.maxX-box.minX,box.maxZ-box.minZ)/2+6;
    for(let i=0;i<160;i++){const a=rnd(i*3+1)*PI*2,r=r0+rnd(i*5+2)*200,w=9+rnd(i)*18,d=9+rnd(i+9)*18,h=16+rnd(i*7+3)*64;
      const x=cx+Math.cos(a)*r*1.08,z=cz+Math.sin(a)*r;
      if(x>box.minX&&x<box.maxX&&z>box.minZ&&z<box.maxZ)continue;
      out.push({x,z,w,d,h,c:cols[i%cols.length]});}return out;},[box.minX,box.maxX,box.minZ,box.maxZ]);
  const city = useMemo(() => {
    const gs = list.map((b) => { const g = new THREE.BoxGeometry(b.w, b.h, b.d); g.translate(b.x, b.h / 2 - 30, b.z); return g; });
    return mergeGeometries(gs, false);
  }, [list]);
  const cityMat = useMemo(() => new THREE.MeshStandardMaterial({color:0xd6e0e8, map:winT, roughness:0.55, metalness:0.1}), [winT]);
  const cx=(box.minX+box.maxX)/2,cz=(box.minZ+box.maxZ)/2,gw=Math.max(900,(box.maxX-box.minX)+520);
  return <group>
    <mesh rotation-x={-PI/2} position={[cx,-30,cz]}><planeGeometry args={[gw,gw]}/><meshStandardMaterial color={0xb7c0c8} roughness={1}/></mesh>
    <mesh geometry={city} material={cityMat}/>
    <mesh rotation-x={-PI/2} position={[cx,-0.55,box.maxZ+5]}><planeGeometry args={[box.maxX-box.minX+40,8]}/><meshStandardMaterial color={0x6f7479} roughness={0.95}/></mesh>
    <mesh rotation-x={-PI/2} position={[box.minX-5,-0.55,cz]}><planeGeometry args={[8,box.maxZ-box.minZ+40]}/><meshStandardMaterial color={0x6f7479} roughness={0.95}/></mesh>
  </group>;}
