/* ===== 05-props: đồ đạc, bàn ghế, tường kính, cây, rack, bảng, sofa... ===== */
var DEG=Math.PI/180;
function planeGeo(w,h){return geo("p"+w+"_"+h,function(){return new THREE.PlaneGeometry(w,h);});}
function plant(g,x,z,s){s=s||1;var gr=[0x3f7d4e,0x4f9560,0x2f6b43,0x5da36c],pm=std([0xc9805a,0xf1ece2,0x4a4f57][hash(x+"|"+z)%3],0.7);
  cyl(g,0.24*s,0.17*s,0.42*s,x,0.21*s,z,pm,true,14);cyl(g,0.215*s,0.215*s,0.02,x,0.425*s,z,std(0x4a3a2c,1),false,12);
  for(var i=0;i<9;i++){var a=i/9*Math.PI*2+rnd(x*3+z+i)*0.6,lean=0.3+rnd(i+x)*0.35,lf=put(g,gSph(0.2*s,8),std(gr[i%4],0.8),x+Math.cos(a)*0.12*s,(0.78+rnd(i*5+z)*0.3)*s,z+Math.sin(a)*0.12*s);
    lf.scale.set(0.5,1.7,0.28);lf.rotation.order="YXZ";lf.rotation.y=Math.PI/2-a;lf.rotation.x=lean;}}
function sofa(g,x,z,rotDeg,color,len){len=len||2.2;var gp=new THREE.Group();gp.position.set(x,0,z);gp.rotation.y=rotDeg*DEG;g.add(gp);
  var base=mixHex(color,0xe8dfce,0.4),m=std(base,0.95),cu=std(mixHex(base,0xffffff,0.18),0.95),lg=std(0x8a6a48,0.5);
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){cyl(gp,0.03,0.022,0.14,c[0]*(len/2-0.14),0.07,c[1]*0.34,lg,false,6);});
  box(gp,len,0.22,0.9,0,0.25,0,m);box(gp,len,0.5,0.2,0,0.6,-0.35,m);box(gp,0.2,0.34,0.9,-len/2+0.1,0.44,0,m);box(gp,0.2,0.34,0.9,len/2-0.1,0.44,0,m);
  var n=Math.max(1,Math.round((len-0.4)/0.95)),cw=(len-0.4)/n;for(var i=0;i<n;i++){box(gp,cw-0.03,0.14,0.66,-len/2+0.2+cw*(i+0.5),0.42,0.08,cu,false);box(gp,cw-0.05,0.34,0.12,-len/2+0.2+cw*(i+0.5),0.65,-0.22,cu,false);}
  var pl=box(gp,0.34,0.3,0.1,len/2-0.5,0.62,-0.12,std(mixHex(color,0xffffff,0.5),0.9),false);pl.rotation.set(-0.25,0.25,0.1);return gp;}
function table(g,x,z,w,d,h,color,round){h=h||0.74;var m=std(mixHex(color||0xc9b48a,0xd9bf98,0.5),0.5),st=std(0x23272e,0.45,0.6);
  if(round){cyl(g,w/2,w/2,0.05,x,h,z,m,true,28);cyl(g,0.05,0.07,h,x,h/2,z,st);cyl(g,0.32,0.32,0.03,x,0.015,z,st,false,20);}
  else{box(g,w,0.05,d,x,h,z,m);[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(c){box(g,0.045,h,0.045,x+c[0]*(w/2-0.07),h/2,z+c[1]*(d/2-0.07),st,false);});}}
function stool(g,x,z,color){cyl(g,0.2,0.19,0.05,x,0.64,z,std(0xc9a47a,0.6),true,18);cyl(g,0.025,0.025,0.62,x,0.31,z,std(0x23272e,0.4,0.6),false,6);cyl(g,0.17,0.17,0.02,x,0.01,z,std(0x23272e,0.4,0.6),false,12);}
function rack(g,x,z,rotDeg,accent){var gp=new THREE.Group();gp.position.set(x,0,z);gp.rotation.y=rotDeg*DEG;g.add(gp);
  box(gp,0.75,2.1,0.9,0,1.05,0,std(0x3a4049,0.4,0.55));box(gp,0.7,2.0,0.02,0,1.05,0.455,std(0x2a2f36,0.5,0.4),false);var lm=ledMats();
  for(var r=0;r<7;r++){box(gp,0.62,0.12,0.02,0,0.3+r*0.26,0.46,std(0x14181f,0.4,0.5),false);
    for(var k=0;k<5;k++){box(gp,0.04,0.04,0.02,-0.24+k*0.1,0.3+r*0.26,0.475,lm[(r+k)%3],false);}}}
function board(g,x,z,rotDeg,w,h,kind,y,glowc){y=y||1.55;var gp=new THREE.Group();gp.position.set(x,y,z);gp.rotation.y=rotDeg*DEG;g.add(gp);
  box(gp,w+0.1,h+0.1,0.07,0,0,0,std(0xf2efe8,0.5,0.1),false);
  var sm=screenMat(kind,kind==="checks"||kind==="idea"?0.75:1.1),pl=new THREE.Mesh(planeGeo(w,h),sm);pl.position.z=0.04;gp.add(pl);pl.userData.noPick=0;
  return gp;}
function shelf(g,x,z,rotDeg,w,color,items){var gp=new THREE.Group();gp.position.set(x,0,z);gp.rotation.y=rotDeg*DEG;g.add(gp);
  var wood=std(hash(x+"|"+z)%2?0xc49a68:0xf1ede4,0.6),bk=[0xd9c3a0,0xa9b8a0,0xc77d5e,0x6f8aa6,0xefe6d6,0x8c7a6b,0xe0b45a,0x9aa7b4];
  box(gp,w,2.0,0.4,0,1.0,0,wood);box(gp,w-0.1,1.92,0.04,0,1.0,-0.17,std(0xe6dfd2,0.7),false);
  for(var s=0;s<4;s++){box(gp,w-0.08,0.035,0.38,0,0.35+s*0.5,0.02,wood,false);
    for(var i=0;i<Math.floor(w/0.35);i++){if(rnd(i*3+s+x)<0.18)continue;box(gp,0.22,0.22+rnd(i+s*3)*0.14,0.26,-w/2+0.25+i*0.34,0.48+s*0.5,0.02,std(bk[Math.floor(rnd(i*7+s*13+x)*bk.length)],0.7),false);}}
  return gp;}
function workbench(g,x,z,rotDeg,w,color){var gp=new THREE.Group();gp.position.set(x,0,z);gp.rotation.y=rotDeg*DEG;g.add(gp);
  table(gp,0,0,w,0.9,0.85,0xd9bf98);
  for(var i=0;i<Math.floor(w/0.45);i++){box(gp,0.3,0.015,0.22,-w/2+0.3+i*0.42,0.885,0.05,std(0xb9bec4,0.4,0.6),false);var sc=box(gp,0.3,0.2,0.012,-w/2+0.3+i*0.42,0.99,-0.05,std(0x23272e,0.4,0.4),false);sc.rotation.x=-0.25;}
  box(gp,0.5,0.25,0.3,w/2-0.5,1.05,-0.2,std(0xe8e4dc,0.4,0.3));box(gp,0.4,0.18,0.01,w/2-0.5,1.05,-0.04,glowMat(0x7bd88f,1.0),false);return gp;}
function holo(g,x,z,color,s){s=s||1;var gp=new THREE.Group();gp.position.set(x,0,z);g.add(gp);
  cyl(gp,0.7*s,0.85*s,0.5,0,0.25,0,std(0xf0ede6,0.35,0.15));cyl(gp,0.62*s,0.62*s,0.03,0,0.52,0,std(mixHex(color,0xffffff,0.45),0.4),false);
  var ring=new THREE.Mesh(new THREE.TorusGeometry(0.7*s,0.03*s,8,40),std(0xc9a45a,0.3,0.8));ring.position.y=1.3*s;ring.rotation.x=Math.PI/2;gp.add(ring);ANIM.spin.push({o:ring,ax:"z",sp:1.2});
  var core=new THREE.Mesh(new THREE.IcosahedronGeometry(0.3*s,1),std(mixHex(color,0xffffff,0.2),0.25,0.4,color,0.35));core.position.y=1.3*s;gp.add(core);ANIM.spin.push({o:core,ax:"y",sp:0.8});
  return gp;}
function clock(g,x,z,rotDeg,color){var gp=new THREE.Group();gp.position.set(x,2.0,z);gp.rotation.y=rotDeg*DEG;g.add(gp);
  cyl(gp,0.7,0.7,0.08,0,0,0,std(0xf7f4ee,0.5),false,32).rotation.x=Math.PI/2;
  var rg=new THREE.Mesh(new THREE.TorusGeometry(0.7,0.04,8,40),std(0x23272e,0.4,0.6));rg.position.z=0.04;gp.add(rg);
  var hand=box(gp,0.04,0.5,0.02,0,0.25,0.07,std(0x23272e,0.4),false);var h2=new THREE.Group();h2.position.z=0.07;gp.add(h2);h2.add(hand);hand.position.set(0,0.25,0);ANIM.spin.push({o:h2,ax:"z",sp:-0.6});}
function easel(g,x,z,color){var gp=new THREE.Group();gp.position.set(x,0,z);g.add(gp);box(gp,0.9,0.7,0.05,0,1.2,0,std(0xfbfaf6,0.8));
  [[-0.35,0.3],[0.35,0.3],[0,-0.35]].forEach(function(l){cyl(gp,0.02,0.02,1.4,l[0]*0.4,0.7,l[1]*0.4,std(0xb58a5a),false,6);});box(gp,0.5,0.4,0.02,0,1.2,0.04,std(mixHex(color,0xffffff,0.55),0.9),false);}
function robot(g,x,z,color){var gp=new THREE.Group();gp.position.set(x,0,z);g.add(gp);
  box(gp,0.6,0.7,0.4,0,0.9,0,std(0xdfe6ee,0.4,0.3));box(gp,0.46,0.36,0.36,0,1.45,0,std(0xdfe6ee,0.4,0.3));box(gp,0.32,0.12,0.02,0,1.46,0.19,glowMat(color,2),false);
  box(gp,0.18,0.55,0.18,-0.42,0.9,0,std(0xaab4be,0.5,0.5));box(gp,0.18,0.55,0.18,0.42,0.9,0,std(0xaab4be,0.5,0.5));box(gp,0.2,0.5,0.2,-0.15,0.35,0,std(0xaab4be,0.5,0.5));box(gp,0.2,0.5,0.2,0.15,0.35,0,std(0xaab4be,0.5,0.5));
  cyl(gp,0.03,0.03,0.25,0,1.75,0,std(0xaab4be),false,6);put(gp,gSph(0.07,8),glowMat(color,2),0,1.9,0,false);ANIM.spin.push({o:gp,ax:"y",sp:0.4});}
function netHub(g,x,z,color){var gp=new THREE.Group();gp.position.set(x,1.5,z);g.add(gp);cyl(g,0.4,0.5,1.0,x,0.5,z,std(0xf0ede6,0.35,0.15));
  put(gp,gSph(0.2,12),std(mixHex(color,0xffffff,0.3),0.3,0.2,color,0.4),0,0,0,false);var orb=new THREE.Group();gp.add(orb);
  for(var i=0;i<5;i++){var a=i/5*Math.PI*2,sx=Math.cos(a)*0.75,sz=Math.sin(a)*0.75;put(orb,gSph(0.09,8),std(i%2?0xe0b45a:mixHex(color,0xffffff,0.3),0.4,0.3),sx,(i%2?0.2:-0.2),sz,false);box(orb,0.02,0.02,0.75,sx/2,0,sz/2,std(0xb9bec4,0.4,0.6),false).rotation.y=-a+Math.PI/2;}
  ANIM.spin.push({o:orb,ax:"y",sp:0.9});}
function dbCyl(g,x,z,color){for(var i=0;i<3;i++){cyl(g,0.4,0.4,0.28,x,0.2+i*0.34,z,std(0x3a4049,0.4,0.5));cyl(g,0.41,0.41,0.025,x,0.3+i*0.34,z,std(mixHex(color,0xffffff,0.2),0.4,0.2,color,0.8),false);}}
function hazard(g,x,z,w,d){var t=canvasTex(128,128,function(c){c.fillStyle="#2a2410";c.fillRect(0,0,128,128);c.fillStyle="#f0c46a";for(var i=-4;i<8;i++){c.beginPath();c.moveTo(i*24,0);c.lineTo(i*24+14,0);c.lineTo(i*24+14-128,128);c.lineTo(i*24-128,128);c.fill();}});
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w/1.2,d/1.2);var m=new THREE.Mesh(planeGeo(w,d),new THREE.MeshStandardMaterial({map:t,transparent:true,opacity:0.5,roughness:0.9}));m.rotation.x=-Math.PI/2;m.position.set(x,0.03,z);g.add(m);}
/* bàn + màn hình + ghế. seat = {x,z,yaw} (vị trí người ngồi, hệ tọa độ phòng) */
function deskSet(g,seat,opt){opt=opt||{};var big=!!opt.big,W=opt.W||(big?2.1:1.5),Dp=big?0.95:0.75,col=opt.accent||0x35e0ff,hs=hash(seat.x+"|"+seat.z);
  var dg=new THREE.Group();dg.position.set(seat.x+Math.sin(seat.yaw)*0.78,0,seat.z+Math.cos(seat.yaw)*0.78);dg.rotation.y=seat.yaw;g.add(dg);
  var top=std(big?0x7b5a3c:[0xe6d1ae,0xf4f1eb,0xd5b88e][hs%3],0.55),steel=std(0x23272e,0.45,0.6),alu=std(0xbfc4ca,0.35,0.7);
  box(dg,W,0.045,Dp,0,0.76,0,top);
  [-1,1].forEach(function(sx){var lx=sx*(W/2-0.07);box(dg,0.04,0.74,0.04,lx,0.37,Dp/2-0.07,steel,false);box(dg,0.04,0.74,0.04,lx,0.37,-(Dp/2-0.07),steel,false);box(dg,0.035,0.035,Dp-0.1,lx,0.06,0,steel,false);box(dg,0.035,0.035,Dp-0.1,lx,0.72,0,steel,false);});
  box(dg,W-0.24,0.26,0.02,0,0.52,0.3,std(0xdcd6ca,0.7),false);
  var mats=[],mons=big&&W>2.5?3:big?2:1;
  for(var i=0;i<mons;i++){var mx=mons===1?0:(i-(mons-1)/2)*0.62;
    box(dg,0.04,0.2,0.03,mx,0.88,0.17,alu,false);box(dg,0.22,0.015,0.14,mx,0.79,0.15,alu,false);
    box(dg,0.58,0.36,0.025,mx,1.13,0.18,std(0x0f1216,0.4,0.3));
    var sm=screenMat(opt.kind||"code",1.1),pl=new THREE.Mesh(planeGeo(0.55,0.33),sm);pl.position.set(mx,1.13,0.18-0.015);pl.rotation.y=Math.PI;dg.add(pl);mats.push(sm);}
  box(dg,0.4,0.015,0.13,0,0.79,-0.2,std(0xe9e7e2,0.5),false);box(dg,0.06,0.015,0.1,0.32,0.79,-0.2,std(0xe9e7e2,0.5),false);
  box(dg,0.72,0.006,0.34,0,0.787,-0.2,std(mixHex(col,0xffffff,0.55),0.95),false);
  if(rnd(seat.x*13+seat.z)>0.45)cyl(dg,0.05,0.045,0.1,-W/2+0.22,0.84,-0.1,std([0xffffff,0xe0a58a,0x9ec1e8][hs%3],0.5),false,10);
  var nb=box(dg,0.2,0.02,0.28,W/2-0.28,0.8,-0.15,std([0xf7f3ea,0xd9b36a,0x9fb7a4][(hs>>2)%3],0.8),false);nb.rotation.y=0.3;
  if(big||rnd(hs)>0.6){cyl(dg,0.05,0.04,0.08,W/2-0.2,0.82,0.12,std(0xc9805a,0.7),false,10);put(dg,gSph(0.07,8),std(0x4f9560,0.8),W/2-0.2,0.92,0.12,false);}
  var chair=new THREE.Group();chair.position.set(seat.x,0,seat.z);chair.rotation.y=seat.yaw;g.add(chair);
  var cm=std(big?0x8a5a3a:[0x3b4350,0x5d6f86,0xb36a4d,0x4f6b5a,0x8a8f98][hs%5],0.8),bs=std(0x23272e,0.4,0.6);
  cyl(chair,0.03,0.03,0.38,0,0.22,0,bs,false,8);cyl(chair,0.27,0.27,0.03,0,0.04,0,bs,false,5);
  box(chair,0.48,0.09,0.46,0,0.43,0,cm);var bk=box(chair,0.44,0.5,0.06,0,0.76,-0.25,cm);bk.rotation.x=-0.08;
  if(big)box(chair,0.3,0.14,0.06,0,1.1,-0.27,cm);
  [-1,1].forEach(function(sx){box(chair,0.035,0.03,0.26,sx*0.26,0.6,-0.04,bs,false);box(chair,0.03,0.17,0.03,sx*0.26,0.52,0.06,bs,false);});
  return{mats:mats,dg:dg,chair:chair};}
function setScreenState(mats,state){mats.forEach(function(m){
  if(state==="working"){m.emissive.setHex(0xffffff);m.emissiveIntensity=1.45;}
  else if(state==="coordinating"){m.emissive.setHex(0xe6d3ff);m.emissiveIntensity=1.35;}
  else if(state==="waiting"){m.emissive.setHex(0xffd486);m.emissiveIntensity=0.85;}
  else if(state==="offline"){m.emissive.setHex(0x000000);m.emissiveIntensity=0;}
  else{m.emissive.setHex(0x6a86a8);m.emissiveIntensity=0.32;}});}
/* tường: sill trắng thấp + gỗ sồi + kính mờ viền + cột thép đen; gaps = [{a,b}] đoạn cửa theo trục chạy */
var GLASS=null,FROST=null;
function glassMat(){return GLASS||(GLASS=new THREE.MeshStandardMaterial({color:0xcfe6f5,roughness:0.06,metalness:0.1,transparent:true,opacity:0.18,depthWrite:false}));}
function frostMat(){return FROST||(FROST=new THREE.MeshStandardMaterial({color:0xffffff,roughness:0.6,transparent:true,opacity:0.55,depthWrite:false}));}
function wallRun(g,horiz,fixed,len,gaps,accent,style,full){
  var gs=(gaps||[]).slice().sort(function(a,b){return a.a-b.a;}),segs=[],cur=0;
  gs.forEach(function(gp){if(gp.a>cur)segs.push([cur,gp.a]);cur=gp.b;});if(cur<len)segs.push([cur,len]);
  var sillH=style==="open"?0.42:0.9,sillM=std(0xf3efe7,0.7),wood=std(0xbf955f,0.5),post=std(0x2a2d33,0.4,0.6);
  segs.forEach(function(s){var L=s[1]-s[0],c=(s[0]+s[1])/2;
    if(horiz){box(g,L,sillH,0.14,c,sillH/2,fixed,sillM);box(g,L,0.04,0.17,c,sillH+0.02,fixed,wood,false);
      if(style!=="open"){box(g,L,1.9,0.04,c,sillH+0.97,fixed,glassMat(),false);box(g,L,0.32,0.045,c,sillH+0.55,fixed,frostMat(),false);}}
    else{box(g,0.14,sillH,L,fixed,sillH/2,c,sillM);box(g,0.17,0.04,L,fixed,sillH+0.02,c,wood,false);
      if(style!=="open"){box(g,0.04,1.9,L,fixed,sillH+0.97,c,glassMat(),false);box(g,0.045,0.32,L,fixed,sillH+0.55,c,frostMat(),false);}}
    [s[0],s[1]].forEach(function(p){if(style!=="open")(horiz?box(g,0.07,2.8,0.07,p,1.4,fixed,post,false):box(g,0.07,2.8,0.07,fixed,1.4,p,post,false));});});
}
function floorMesh(g,w,d,tex,color){var t=floorTex(tex,color,w,d),m=new THREE.Mesh(planeGeo(w,d),new THREE.MeshStandardMaterial({map:t,roughness:tex==="marble"?0.3:tex==="tile"?0.4:tex==="wood"?0.55:0.9,metalness:0.02}));
  m.rotation.x=-Math.PI/2;m.position.set(w/2,0.01,d/2);m.receiveShadow=true;g.add(m);return m;}
