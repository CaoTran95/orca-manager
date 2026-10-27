/* Mẫu nhân vật: đổi màu trang phục (nữ theo bộ phận, nam theo bảng màu + tô đỉnh). */
import * as THREE from "three";
import * as SU from "three/examples/jsm/utils/SkeletonUtils.js";
import {smoothGeo} from "./util.js";
import {SKIN_PNG} from "../assets.js";

export const SKIN=[0xf2c9a5,0xe0a981,0xc98b63,0x9a6342,0x6e4430];
function womanColor(model,part,mat,o){
  if(/^Skin/.test(mat))return SKIN[o.skin];
  if(/^Hair/.test(mat)||(model==="Formal"&&part==="head"&&mat==="Red"))return o.hair;
  if(mat==="Brown"||mat==="DarkBrown")return null;
  if(part==="feet")return o.shoes;
  if(model==="Suit"){if(part==="body")return mat==="White"?o.blouse:o.jacket;if(part==="legs")return o.legs;}
  if(model==="Casual"){if(part==="body")return o.blouse;if(part==="legs")return o.legs;}
  if(model==="Formal"){if(mat==="Gold")return o.belt;return o.dress;}
  return null;}
export function womanTpl(gl,model,o){const m=SU.clone(gl.scene);
  m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;x.frustumCulled=false;const part=(x.name.split("_")[1]||"").toLowerCase();
    const mats=Array.isArray(x.material)?x.material:[x.material];
    const nm=mats.map(mt=>{const c=mt.clone(),hex=womanColor(model,part,mt.name,o);if(hex!=null)c.color.setHex(hex);c.roughness=0.8;c.metalness=0;return c;});
    x.material=Array.isArray(x.material)?nm:nm[0];x.geometry=smoothGeo(x.geometry);});
  return {scene:m,rig:"w",H:null};}
function paletteTex(map){return new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.drawImage(im,0,0);const d=g.getImageData(0,0,32,32),px=d.data;
  for(let i=0;i<px.length;i+=4)for(const [from,to] of map){const fr=(from>>16)&255,fg=(from>>8)&255,fb=from&255;if(Math.abs(px[i]-fr)<4&&Math.abs(px[i+1]-fg)<4&&Math.abs(px[i+2]-fb)<4){px[i]=(to>>16)&255;px[i+1]=(to>>8)&255;px[i+2]=to&255;break;}}
  g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.flipY=false;t.colorSpace=THREE.SRGBColorSpace;res(t);};im.src=SKIN_PNG;});}
export async function manTpl(gl,o){const m=SU.clone(gl.scene),tx=await paletteTex([[0x73a7c4,o.shirt],[0x1560bd,o.pants],[0xffd19f,o.skin],[0x7c5823,o.hair]]);
  const skinLin=new THREE.Color(o.skin),shoeLin=new THREE.Color(o.shoes),shirtLin=new THREE.Color(o.shirt);
  m.traverse(x=>{if(!x.isMesh)return;x.castShadow=true;x.frustumCulled=false;
    const g=x.geometry.clone(),n=g.attributes.position.count,col=new Float32Array(n*3).fill(1),names=x.skeleton?x.skeleton.bones.map(b=>b.name):[],si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    for(let i=0;i<n;i++){let bi=0,bw=-1;for(let k=0;k<4;k++){const w=sw.getComponent(i,k);if(w>bw){bw=w;bi=si.getComponent(i,k);}}const bn=names[bi]||"";
      let tint=null;if(/Foot|Toe/.test(bn))tint=shoeLin;else if(o.longSleeve&&/ForeArm/.test(bn))tint=shirtLin;
      if(tint){col[i*3]=tint.r/skinLin.r;col[i*3+1]=tint.g/skinLin.g;col[i*3+2]=tint.b/skinLin.b;}}
    g.setAttribute("color",new THREE.BufferAttribute(col,3));x.material=new THREE.MeshStandardMaterial({map:tx,roughness:0.85,vertexColors:true});x.geometry=smoothGeo(g);});
  return {scene:m,rig:"m",H:null};}

/* bộ trang phục dùng trong cảnh */
export async function buildTemplates(G){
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
  return {W,M:Mn};}
