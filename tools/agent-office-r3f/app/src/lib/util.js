import * as THREE from "three";
export const PI=Math.PI;
export function rnd(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);}
/* pháp tuyến mượt theo vị trí đỉnh (giữ nguyên skinning/UV); cache trên geometry nguồn */
export function smoothGeo(g){if(g.userData.sm)return g.userData.sm;const s=g.clone(),p=s.attributes.position,idx=s.index,n=idx?idx.count:p.count,key=new Map(),acc=[],ids=[];
  const K=i=>Math.round(p.getX(i)*1e4)+"_"+Math.round(p.getY(i)*1e4)+"_"+Math.round(p.getZ(i)*1e4),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3(),N=new THREE.Vector3();
  for(let i=0;i<p.count;i++){const k=K(i);let e=key.get(k);if(e===undefined){e=acc.length;key.set(k,e);acc.push(new THREE.Vector3());}ids.push(e);}
  for(let f=0;f<n;f+=3){const a=idx?idx.getX(f):f,b=idx?idx.getX(f+1):f+1,c=idx?idx.getX(f+2):f+2;A.fromBufferAttribute(p,a);B.fromBufferAttribute(p,b);C.fromBufferAttribute(p,c);N.copy(B).sub(A).cross(C.clone().sub(A));acc[ids[a]].add(N);acc[ids[b]].add(N);acc[ids[c]].add(N);}
  const nm=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){N.copy(acc[ids[i]]).normalize();nm[i*3]=N.x;nm[i*3+1]=N.y;nm[i*3+2]=N.z;}
  s.setAttribute("normal",new THREE.BufferAttribute(nm,3));g.userData.sm=s;return s;}
export function filterClip(clip,re){return new THREE.AnimationClip(clip.name,clip.duration,clip.tracks.filter(t=>re.test(t.name)));}
export function canvasTex(w,h,draw,rep){const c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep,rep);return t;}
export const M=(c,r=0.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
