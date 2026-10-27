/* Dựng toàn bộ văn phòng. Bố cục lấy từ preview-office-plan (đơn vị mét). */
import {useEffect,useMemo,useState} from "react";
import {useGLTF} from "@react-three/drei";
import {CHAR} from "../assets.js";
import {PI,rnd} from "../lib/util.js";
import {buildTemplates} from "../lib/outfits.js";
import {Person} from "../lib/Person.jsx";
import {Kenney} from "./Kenney.jsx";
import {Plate,Seg,Carpet,Reception,City,Box,white,wood,darkMetal} from "./Architecture.jsx";
import {M} from "../lib/util.js";

function Workstation({x,z,yaw,tpl,clips,t0}){const f=[Math.sin(yaw),Math.cos(yaw)];
  return <group>
    <Kenney name="desk" x={x+f[0]*0.9} z={z+f[1]*0.9} rot={yaw}/>
    <Kenney name="computerScreen" x={x+f[0]*1.15} z={z+f[1]*1.15} rot={yaw+PI} y={0.76}/>
    <Kenney name="computerKeyboard" x={x+f[0]*0.78} z={z+f[1]*0.78} rot={yaw+PI} y={0.76}/>
    <Kenney name="computerMouse" x={x+f[0]*0.78+f[1]*0.42} z={z+f[1]*0.78-f[0]*0.42} rot={yaw+PI} y={0.76}/>
    <Kenney name="chairDesk" x={x} z={z} rot={yaw}/>
    {tpl&&<Person tpl={tpl} clips={clips} x={x} z={z} yaw={yaw} mode="sit" t0={t0}/>}
  </group>;}

export default function OfficeScene(){
  const G={hCasual:useGLTF(CHAR.hCasual),hFormal:useGLTF(CHAR.hFormal),hSuit:useGLTF(CHAR.hSuit),wCasual:useGLTF(CHAR.wCasual),man:useGLTF(CHAR.man)};
  const [T,setT]=useState(null);
  useEffect(()=>{let ok=true;buildTemplates(G).then(t=>{if(ok){setT(t);window.__ready=true;document.getElementById("load")?.remove();}});return()=>{ok=false;};},[]);
  const clips={w:G.wCasual.animations,m:G.man.animations};
  const people=useMemo(()=>{if(!T)return null;const {W,M:Mn}=T,pool=[W.navy,Mn.white,W.grey,W.beige,Mn.blue,W.black,W.blouse,Mn.pink,W.dress];let pi=0;const next=()=>pool[(pi++)%pool.length];return {W,Mn,next};},[T]);
  return <group>
    <City/><Plate/>
    <Carpet x={-2} z={10.2} w={10.8} d={7.6}/><Carpet x={8} z={9.1} w={6.6} d={6.4}/><Carpet x={-12.5} z={-11} w={8} d={3.4} r={0.6}/>
    <Reception/>
    {/* phòng riêng bên trái */}
    {[[-5.6,-1.8],[-1.8,2.2],[2.2,6.4]].map(([z0,z1],i)=><group key={i}>
      <Seg a={[-12,z0]} b={[-12,z1]} h={2.7} glassWall gap={{t:0.5,w:1.05}}/>
      {i>0&&<Seg a={[-18,z0]} b={[-12,z0]} h={2.7} thick={0.14}/>}
      <Kenney name="pottedPlant" x={-12.8} z={z0+0.6} s={1.2}/><Kenney name="bookcaseOpen" x={-17.7} z={z1-0.7} rot={PI/2}/>
    </group>)}
    <Seg a={[-18,6.4]} b={[-12,6.4]} h={2.7} thick={0.14}/>
    {/* phòng họp kính */}
    <Seg a={[12,-3.6]} b={[12,4]} h={2.9} glassWall gap={{t:0.5,w:1.1}}/><Seg a={[12,-3.6]} b={[19.98,-3.6]} h={2.9} glassWall/><Seg a={[12,4]} b={[19.98,4]} h={2.9} glassWall/>
    <Box s={[4.4,0.07,1.3]} p={[16.4,0.76,0.2]} m={wood}/>
    {[-1.9,1.9].map(dx=><Box key={dx} s={[0.08,0.76,1.1]} p={[16.4+dx,0.38,0.2]} m={darkMetal}/>)}
    {[0,1,2].map(i=><group key={i}><Kenney name="chairRounded" x={15+i*1.4} z={-1.05} s={1.15}/><Kenney name="chairRounded" x={15+i*1.4} z={1.45} rot={PI} s={1.15}/></group>)}
    {/* pantry + lounge + bổ sung */}
    {Array.from({length:6},(_,i)=><Kenney key={i} name="kitchenCabinet" x={1.5+i*0.86} z={-13.3}/>)}
    <Kenney name="kitchenCoffeeMachine" x={3.2} z={-13.3} y={0.9}/><Kenney name="kitchenFridgeLarge" x={7.7} z={-13.2}/>
    <Box s={[3.8,0.95,1.1]} p={[4.6,0.475,-10.6]} m={white}/><Box s={[4.0,0.06,1.3]} p={[4.6,0.97,-10.6]} m={wood}/>
    {[0,1,2,3].map(k=><Kenney key={k} name="stoolBar" x={3.2+k*0.95} z={-9.5}/>)}
    <Kenney name="loungeSofaLong" x={14} z={-10.8} rot={PI/2}/><Kenney name="loungeSofa" x={11.2} z={-8.2}/><Kenney name="tableCoffee" x={12.6} z={-10.2}/><Kenney name="lampRoundFloor" x={14.8} z={-7.2} s={1.2}/>
    <Box s={[5.2,0.03,3.4]} p={[12.6,0.03,-9.4]} m={M(0xe6dfd2,1)} cast={false}/>
    {[[-6.2],[-4.9],[-3.6]].map(([x],i)=><Kenney key={i} name="bookcaseOpen" x={x} z={-13.4} s={1.15}/>)}
    <Box s={[0.9,1.1,0.7]} p={[10.4,0.55,-13.2]} m={white}/><Box s={[0.9,0.08,0.7]} p={[10.4,1.14,-13.2]} m={darkMetal}/>
    {[[-8.5,12.6],[2.2,13.2],[12.5,12.6]].map(([x,z],i)=><group key={i}><Box s={[4.8,0.6,0.8]} p={[x,0.3,z]} m={white}/>
      {[0,1,2,3].map(k=><Kenney key={k} name={k%2?"plantSmall1":"pottedPlant"} x={x-1.8+k*1.2} z={z} rot={rnd(k+i)*6} y={0.6} s={1.25}/>)}</group>)}
    {[[-16.5,-12],[-14,-13],[-16.8,8.5],[-14.8,12.5],[-9,14],[5,14],[15.8,12],[18.2,7],[18.5,-4.8],[10.5,-13],[12.8,-12.8],[-0.4,-6],[-7.6,-2],[6,-1.5],[-11,6]].map((p,i)=>
      <Kenney key={i} name={i%3?"pottedPlant":"plantSmall1"} x={p[0]} z={p[1]} rot={rnd(i)*6} s={i%3?1.5:1.7}/>)}
    {people&&<PeopleLayer P={people} clips={clips}/>}
  </group>;}

function PeopleLayer({P,clips}){const {W,Mn,next}=P;
  const rows=[];
  [-15.5,-12.4,-9.3].forEach(x=>rows.push([x,-11.3,0]));
  [[-5.6,-1.8],[-1.8,2.2],[2.2,6.4]].forEach(([z0,z1])=>rows.push([-16.7,(z0+z1)/2,PI/2]));
  [-1,0,1].forEach(c=>[0,1].forEach(r=>{if(!(c===1&&r===1))rows.push([-2+c*2.1,8.2+r*3.5,0]);}));
  [-0.5,0.5].forEach(c=>[0,1].forEach(r=>rows.push([8+c*2.1,7+r*3.5,0])));
  return <group>
    {rows.map(([x,z,yaw],i)=><Workstation key={i} x={x} z={z} yaw={yaw} tpl={next()} clips={clips}/>)}
    {[[15,-1.05,0,W.grey],[16.4,-1.05,0,Mn.white],[17.8,-1.05,0,W.dress],[15,1.45,PI,Mn.blue],[16.4,1.45,PI,W.beige]].map(([x,z,yaw,t],i)=><Person key={i} tpl={t} clips={clips} x={x} z={z} yaw={yaw} mode="sit" t0={0.2}/>)}
    <Person tpl={W.black} clips={clips} x={-5} z={-0.3} mode="stand" clip="Idle"/>
    <Person tpl={W.walkB} clips={clips} x={6.2} z={-11.6} mode="stand" clip="Idle"/><Person tpl={Mn.blue} clips={clips} x={3} z={-9.4} yaw={PI} mode="stand" clip="Idle"/>
    <Person tpl={W.walkA} clips={clips} x={18.7} z={0.2} yaw={-PI/2} mode="stand" clip="Interact"/>
    <Person tpl={W.walkA} clips={clips} x={-8} z={4.2} mode="walk" path={[[-8,4.2],[4,4.2],[4,-6.5],[-8,-6.5]]}/>
    <Person tpl={Mn.white} clips={clips} x={10.5} z={3} mode="walk" path={[[10.5,3],[10.5,13.5],[1.5,13.5],[1.5,3]]}/>
    <Person tpl={W.walkB} clips={clips} x={11} z={0.8} mode="walk" path={[[11,0.8],[11,-6],[3,-6],[3,-4],[11,-4]]}/>
    <Person tpl={Mn.pink} clips={clips} x={-3.5} z={6} mode="walk" path={[[-3.5,6],[8,6],[8,5],[-3.5,5]]}/>
  </group>;}
