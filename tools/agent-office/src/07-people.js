/* ===== 07-people: nhân vật, tư thế, máy trạng thái hành vi ===== */
var PEOPLE={};
var POSE_BASE={hy:0.72,tx:0,nx:0,ny:0,aLx:0,aLz:-0.06,fLx:-0.08,aRx:0,aRz:0.06,fRx:-0.08,lLx:0,kLx:0,lRx:0,kRx:0};
var SITTING={sit:1,type:1,sleep:1,read:1,sittalk:1};
function tagSprite(){var c=document.createElement("canvas");c.width=320;c.height=72;var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
  var s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false}));s.renderOrder=15;s.scale.set(2.5,0.56,1);s.userData.canvas=c;s.userData.noPick=1;return s;}
function drawTag(s,text,color){var c=s.userData.canvas,g=c.getContext("2d");g.clearRect(0,0,c.width,c.height);g.fillStyle="rgba(8,13,20,.88)";g.strokeStyle=cssHex(color);g.lineWidth=3;
  g.beginPath();if(g.roundRect)g.roundRect(3,3,c.width-6,c.height-6,16);else g.rect(3,3,c.width-6,c.height-6);g.fill();g.stroke();
  g.fillStyle="#eef3f7";g.font="bold 30px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";var tx=text;while(g.measureText(tx).width>c.width-24&&tx.length>3)tx=tx.slice(0,-2);g.fillText(tx===text?text:tx+"…",c.width/2,c.height/2+2);s.material.map.needsUpdate=true;}
function gCap(r,l){return geo("cap"+r+"_"+l,function(){return new THREE.CapsuleGeometry(r,l,6,14);});}
function role3d(role){return role==="ceo"?0x1d2330:role==="dir"?0x262e3d:role==="lead"?0x2b3342:0x2f3a4d;}
function makePerson(slot,info){
  var seed=hash(slot.id),irisC=[0x3b2a1a,0x2d4a6b,0x2f5a3a,0x4a3322][(seed>>7)%4],skin=[0xdcaa7e,0xc48f62,0xa56b44,0x77492c,0xe3b996][seed%5],hair=[0x1c1410,0x3a2518,0x6b4a2a,0x111827,0xa0522d,0xa88a4e][(seed>>3)%6];
  var G=new THREE.Group(),p={id:slot.id,slot:slot,seed:seed,G:G,info:info,x:info.wx,z:info.wz,yaw:info.yaw,ty:info.yaw,mode:"sit",act:null,path:[],pi:0,timer:0,hold:3+rnd(seed)*8,ph:rnd(seed)*6,
    cur:{},tgt:{},speed:1.25+rnd(seed+3)*0.3,lastBase:null,wc:0,gTimer:12+rnd(seed+9)*20,shirtM:null,tag:null,halo:null,role:slot.def.dir?"dir":slot.def.ceo?"ceo":slot.def.lead?"lead":"worker",pop:0};
  p.shirtM=new THREE.MeshStandardMaterial({color:0x888888,roughness:0.75});
  var pants=std(role3d(p.role,0),0.8),skinM=std(skin,0.62),hairM=std(hair,0.55),shoeM=std(0x14181f,0.5),soleM=std(0xe8e8e8,0.7);
  var hip=new THREE.Group();hip.position.y=0.72;G.add(hip);
  var tr=new THREE.Group();hip.add(tr);
  /* thân: ngực + eo + hông bo tròn, vai tròn, cổ áo */
  var chest=put(tr,gCap(0.14,0.2),p.shirtM,0,0.37,0);chest.scale.set(1.32,1,0.84);
  var waist=put(tr,gCap(0.12,0.08),p.shirtM,0,0.17,0);waist.scale.set(1.2,1,0.82);
  var pelv=put(tr,gSph(0.15,14),pants,0,0.03,0);pelv.scale.set(1.2,0.75,0.82);
  box(tr,0.37,0.035,0.215,0,0.1,0,std(0x1a1f27,0.5),false);
  [-1,1].forEach(function(sx){put(tr,gSph(0.07,12),p.shirtM,sx*0.215,0.5,0);});
  var collar=put(tr,gCyl(0.075,0.09,0.04,14),std(0xf4f6f8,0.7),0,0.585,0.005);
  if(p.role==="ceo"||p.role==="dir"){box(tr,0.045,0.26,0.02,0,0.38,0.108,std(p.role==="ceo"?0x9c2b2b:0x2b4f9c,0.5),false);}
  else{var badge=box(tr,0.07,0.095,0.012,0.09,0.36,0.109,std(0xf4f6f8,0.5),false);box(tr,0.07,0.025,0.013,0.09,0.395,0.11,std(0x2b7fff,0.5),false);}
  var neck=new THREE.Group();neck.position.set(0,0.56,0);tr.add(neck);
  cyl(neck,0.05,0.058,0.1,0,0.04,0,skinM,true,12);
  /* đầu: elip, tai, mắt, mày, mũi, miệng, tóc */
  var head=new THREE.Group();head.position.set(0,0.2,0);neck.add(head);
  var skull=put(head,gSph(0.135,20),skinM,0,0,0);skull.scale.set(0.94,1.1,1);
  var jaw=put(head,gSph(0.1,14),skinM,0,-0.045,0.02);jaw.scale.set(1.0,0.9,0.95);
  [-1,1].forEach(function(sx){var e=put(head,gSph(0.028,8),skinM,sx*0.128,-0.005,0);e.scale.set(0.5,1,0.8);
    var w=put(head,gSph(0.03,10),std(0xfafafa,0.35),sx*0.052,0.015,0.112,false);w.scale.set(1,0.75,0.5);
    var ir=put(head,gSph(0.015,8),std(irisC,0.3),sx*0.052,0.015,0.125,false);ir.scale.set(1,1,0.5);put(head,gSph(0.0075,6),std(0x0a0a0a,0.3),sx*0.052,0.015,0.131,false);
    var br=box(head,0.06,0.011,0.012,sx*0.052,0.058,0.125,hairM,false);br.rotation.z=-sx*0.12;});
  var nose=put(head,gSph(0.017,8),skinM,0,-0.02,0.133);nose.scale.set(0.8,1.1,0.9);
  box(head,0.05,0.008,0.01,0,-0.077,0.124,std(0x8a3a3a,0.5),false);
  var cap=put(head,geo("hc",function(){return new THREE.SphereGeometry(0.145,20,14,0,Math.PI*2,0,Math.PI*0.56);}),hairM,0,0.012,-0.012);cap.scale.set(0.96,1.1,1.04);
  var hs=(seed>>5)%5;
  if(hs===0){var bk=put(head,gSph(0.14,14),hairM,0,-0.01,-0.045);bk.scale.set(0.92,1.02,0.78);}
  else if(hs===1){var fr=put(head,gSph(0.09,12),hairM,0.03,0.085,0.05);fr.scale.set(1.2,0.4,0.85);var bk2=put(head,gSph(0.14,14),hairM,0,-0.02,-0.05);bk2.scale.set(0.92,1.0,0.75);}
  else if(hs===2){var lg=put(head,gSph(0.15,14),hairM,0,-0.09,-0.06);lg.scale.set(0.98,1.5,0.7);[-1,1].forEach(function(sx){var sd=put(head,gSph(0.07,10),hairM,sx*0.115,-0.02,0.0);sd.scale.set(0.5,1.5,1);});}
  else if(hs===3){put(head,gSph(0.06,10),hairM,0,0.15,-0.06);var bk3=put(head,gSph(0.14,14),hairM,0,0.0,-0.04);bk3.scale.set(0.92,1.0,0.8);}
  else{var bk4=put(head,gSph(0.135,14),hairM,0,-0.005,-0.035);bk4.scale.set(0.93,1.05,0.8);}
  if(hs!==2&&(seed>>9)%4===0){var gl=std(0x222831,0.4,0.3);[-1,1].forEach(function(sx){var r=put(head,geo("gl",function(){return new THREE.TorusGeometry(0.034,0.0055,6,16);}),gl,sx*0.052,0.015,0.136,false);});box(head,0.03,0.006,0.006,0,0.02,0.138,gl,false);}
  function arm(sx){var a=new THREE.Group();a.position.set(sx*0.235,0.5,0);tr.add(a);
    put(a,gCap(0.055,0.17),p.shirtM,0,-0.14,0);
    var f=new THREE.Group();f.position.y=-0.28;a.add(f);
    put(f,gSph(0.05,10),skinM,0,0,0);put(f,gCap(0.044,0.15),skinM,0,-0.13,0);
    var hand=put(f,gSph(0.052,10),skinM,0,-0.275,0.005);hand.scale.set(0.9,1.2,0.7);
    var th=put(f,gCap(0.014,0.03),skinM,sx*-0.04,-0.26,0.025);th.rotation.z=sx*0.5;
    return{a:a,f:f};}
  var aL=arm(-1),aR=arm(1);
  function leg(sx){var l=new THREE.Group();l.position.set(sx*0.095,0,0);hip.add(l);put(l,gCap(0.077,0.2),pants,0,-0.17,0);
    var k=new THREE.Group();k.position.y=-0.34;l.add(k);put(k,gSph(0.064,10),pants,0,0,0);put(k,gCap(0.06,0.2),pants,0,-0.16,0);
    var sh=put(k,gSph(0.065,12),shoeM,0,-0.335,0.045);sh.scale.set(0.95,0.7,1.85);box(k,0.115,0.018,0.235,0,-0.372,0.05,soleM,false);return{l:l,k:k};}
  var lL=leg(-1),lR=leg(1);
  p.j={hip:hip,tr:tr,neck:neck,aL:aL.a,fL:aL.f,aR:aR.a,fR:aR.f,lL:lL.l,kL:lL.k,lR:lR.l,kR:lR.k};
  p.cup=new THREE.Group();cyl(p.cup,0.05,0.04,0.1,0,-0.31,0.06,std(0xffffff,0.5),false,10);cyl(p.cup,0.04,0.04,0.02,0,-0.26,0.06,std(0x6b3f23,0.5),false,10);p.cup.visible=false;aR.f.add(p.cup);
  p.tablet=new THREE.Group();box(p.tablet,0.2,0.28,0.015,0,-0.3,0.07,std(0x161c24,0.4,0.4),false);box(p.tablet,0.17,0.24,0.004,0,-0.3,0.08,screenMat("chart",1.2),false);p.tablet.rotation.x=0.4;p.tablet.visible=false;aL.f.add(p.tablet);
  for(var k in POSE_BASE){p.cur[k]=POSE_BASE[k];p.tgt[k]=POSE_BASE[k];}
  p.halo=new THREE.Mesh(new THREE.OctahedronGeometry(0.13),new THREE.MeshBasicMaterial({color:0x5fd68a}));p.halo.scale.set(0.8,1.3,0.8);p.halo.position.y=2.15;p.halo.userData.noPick=1;G.add(p.halo);
  if(p.role!=="worker"){p.tag=tagSprite();p.tag.position.y=2.65;G.add(p.tag);}
  G.traverse(function(o){if(o.isMesh&&!o.userData.noPick)o.userData.person=p;});
  G.position.set(p.x,0,p.z);G.rotation.y=p.yaw;root.add(G);return p;
}
function applyAngles(p){var c=p.cur,j=p.j;j.hip.position.y=c.hy;j.tr.rotation.x=c.tx;j.neck.rotation.set(c.nx,c.ny,0);
  j.aL.rotation.set(c.aLx,0,c.aLz);j.fL.rotation.x=c.fLx;j.aR.rotation.set(c.aRx,0,c.aRz);j.fR.rotation.x=c.fRx;
  j.lL.rotation.x=c.lLx;j.kL.rotation.x=c.kLx;j.lR.rotation.x=c.lRx;j.kR.rotation.x=c.kRx;}
function setPose(p,name,t){var g=p.tgt,ph=p.ph;for(var k in POSE_BASE)g[k]=POSE_BASE[k];var s=Math.sin(ph);
  if(SITTING[name]){g.hy=0.5;g.lLx=g.lRx=-1.5;g.kLx=g.kRx=1.5;g.tx=0.05;g.aLx=-0.35;g.fLx=-0.9;g.aRx=-0.35;g.fRx=-0.9;g.ny=Math.sin(t*0.4+p.seed)*0.2;}
  switch(name){
    case "walk":g.lLx=s*0.7;g.lRx=-s*0.7;g.kLx=Math.max(0,-s)*0.9;g.kRx=Math.max(0,s)*0.9;g.aLx=-s*0.55;g.aRx=s*0.55;g.hy=0.72+Math.abs(Math.cos(ph))*0.03;g.tx=0.05;break;
    case "stand":g.ny=Math.sin(t*0.5+p.seed)*0.2;break;
    case "type":g.tx=0.12;g.aLx=-0.78;g.fLx=-0.95+Math.sin(t*13+p.seed)*0.08;g.aRx=-0.78;g.fRx=-0.95+Math.cos(t*11+p.seed)*0.08;g.nx=0.12;g.ny=Math.sin(t*0.7+p.seed)*0.08;break;
    case "sleep":g.tx=0.5;g.nx=0.6;g.aLx=-0.55;g.fLx=-0.4;g.aRx=-0.55;g.fRx=-0.4;g.ny=0.1;break;
    case "read":g.tx=-0.05;g.aLx=-0.85;g.fLx=-1.3;g.aRx=-0.5;g.fRx=-1.0+Math.sin(t*0.6)*0.1;g.nx=0.35;break;
    case "sittalk":g.aRx=-0.8+Math.sin(t*3+p.seed)*0.3;g.fRx=-0.9+Math.sin(t*3.4)*0.3;g.ny=Math.sin(t*0.9+p.seed)*0.3;break;
    case "readstand":g.aLx=-0.85;g.fLx=-1.3;g.aRx=-0.5;g.fRx=-1.0;g.nx=0.35;break;
    case "talk":g.ny=Math.sin(t*0.9+p.seed)*0.28;g.aRx=-0.8+Math.sin(t*3+p.seed)*0.35;g.fRx=-0.9+Math.sin(t*3.4)*0.3;g.nx=Math.sin(t*2.2)*0.06;break;
    case "present":g.aRx=-1.55+Math.sin(t*4)*0.16;g.fRx=-0.2;g.aLx=-0.3;g.fLx=-0.6;g.ny=-0.1;break;
    case "point":g.aRx=-1.6;g.fRx=-0.05;g.nx=-0.05;g.aLx=-0.2;break;
    case "coffee":g.aRx=-0.55;g.fRx=-1.7-Math.max(0,Math.sin(t*0.9+p.seed))*0.3;g.nx=Math.max(0,Math.sin(t*0.9+p.seed))*-0.12;g.ny=Math.sin(t*0.6+p.seed)*0.2;break;
    case "wave":g.aRz=2.7;g.fRx=-0.3+Math.sin(t*6)*0.5;g.ny=0.1;break;
    case "dash":g.aLx=-0.7;g.fLx=-1.9;g.aRx=-0.7;g.fRx=-1.9;g.nx=-0.12;break;
  }
  p.cup.visible=(name==="coffee");p.tablet.visible=(name==="read"||name==="readstand");
}
/* ---- định tuyến ---- */
function roomAt(x,z){var best=null;Object.keys(PLAN).forEach(function(k){var s=PLAN[k];if(x>=s.x&&x<=s.x+s.w&&z>=s.z&&z<=s.z+s.d)best=s;});
  if(!best)ZONES.forEach(function(s){if(x>=s.x&&x<=s.x+s.w&&z>=s.z&&z<=s.z+s.d)best=s;});return best;}
function bestDoor(sp,x,z){var b=sp.doors[0],bd=1e9;sp.doors.forEach(function(d){var n=NAV.nodes[d.door],dd=Math.abs(n[0]-x)+Math.abs(n[1]-z);if(dd<bd){bd=dd;b=d;}});return b;}
function route(p,dest){
  var A=roomAt(p.x,p.z),B=roomAt(dest.x,dest.z),w=[];
  if(A&&B&&A===B){w.push({x:dest.x,z:dest.z});return w;}
  var sn,en;
  if(A){var d1=bestDoor(A,dest.x,dest.z),i1=NAV.nodes[d1.inner],o1=NAV.nodes[d1.door];w.push({x:i1[0],z:i1[1]},{x:o1[0],z:o1[1]});sn=d1.door;}else sn=nearestNav(p.x,p.z);
  var d2=B?bestDoor(B,p.x,p.z):null;en=B?d2.door:nearestNav(dest.x,dest.z);
  navPath(sn,en).forEach(function(id){var n=NAV.nodes[id];w.push({x:n[0],z:n[1]});});
  if(B){var i2=NAV.nodes[d2.inner];w.push({x:i2[0],z:i2[1]});}
  w.push({x:dest.x,z:dest.z});return w;
}
function seatOut(p){var f=[Math.sin(p.info.yaw),Math.cos(p.info.yaw)],sd=[Math.cos(p.info.yaw),-Math.sin(p.info.yaw)];return{x:p.info.wx+sd[0]*1.0-f[0]*0.2,z:p.info.wz+sd[1]*1.0-f[1]*0.2};}
/* ---- hành vi ---- */
function startAct(p,a){
  if(p.act&&p.act.free)p.act.free();p.act=a;p.timer=a.dur||0;
  var from=(p.mode==="sit"||(p.act&&p.mode==="act"&&SITTING[a.pose]))?seatOut(p):null;
  var wp=route(p,a.dest);if(p.mode==="sit"&&!a.noExit&&(Math.abs(p.x-a.dest.x)+Math.abs(p.z-a.dest.z)>1.2))wp.unshift(seatOut(p));
  p.path=wp.filter(function(q){return Math.abs(q.x-p.x)+Math.abs(q.z-p.z)>0.05;});p.pi=0;
  if(p.path.length){p.mode="walk";}else arriveAct(p);
}
function arriveAct(p){var a=p.act;if(!a){p.mode="sit";return;}p.ty=a.dest.yaw;p.mode=(a.type==="desk")?"sit":"act";if(a.type==="desk"){p.act=null;p.x=p.info.wx;p.z=p.info.wz;p.ty=p.info.yaw;}}
function goHome(p){startAct(p,{type:"desk",dest:{x:p.info.wx,z:p.info.wz,yaw:p.info.yaw},pose:"type"});}
function pick(list){var tot=0;list.forEach(function(l){tot+=l[1];});var r=Math.random()*tot;for(var i=0;i<list.length;i++){r-=list[i][1];if(r<=0)return list[i][0];}return list[0][0];}
function freeSpot(arr){var f=arr.filter(function(d){return !d.taken;});return f.length?f[Math.floor(Math.random()*f.length)]:null;}
function pickIdle(p){
  var lead=p.role==="lead"||p.role==="ceo",opts=[["coffee",3],["lounge",lead?0.8:2],["chat",3],["board",lead?3:1.2],["dash",1.5],["meeting",lead?3:1.5],["read",2],["walk",2]];
  var kind=pick(opts),a=null,d;
  if(kind==="coffee"){d=freeSpot(DEST.coffee)||DEST.coffee[0];if(d)a={type:"coffee",dest:d,pose:"coffee",dur:7+Math.random()*4};}
  else if(kind==="lounge"){d=freeSpot(DEST.lounge);if(d){d.taken=1;a={type:"lounge",dest:d,pose:"sit",dur:12+Math.random()*14,free:function(){d.taken=0;}};}}
  else if(kind==="meeting"){d=freeSpot(DEST.meeting);if(d){d.taken=1;a={type:"meeting",dest:d,pose:"sittalk",dur:14+Math.random()*12,free:function(){d.taken=0;}};}}
  else if(kind==="chat"&&DEST.chat.length){d=DEST.chat[Math.floor(Math.random()*DEST.chat.length)];var k=d.n++%2?1:-1;
    var cx=d.x+k*0.5,cz=d.z;a={type:"chat",dest:{x:cx,z:cz,yaw:Math.atan2(-k,0)},pose:"talk",dur:8+Math.random()*7,free:function(){d.n=Math.max(0,d.n-1);}};}
  else if(kind==="board"&&DEST.board[p.slot.room.id]){d=DEST.board[p.slot.room.id];a={type:"board",dest:d,pose:"present",dur:8+Math.random()*5};}
  else if(kind==="dash"&&DEST.dash.length){d=DEST.dash[Math.floor(Math.random()*DEST.dash.length)];a={type:"dash",dest:d,pose:"dash",dur:6+Math.random()*5};}
  else if(kind==="walk"){var n=NAV.nodes[Math.floor(Math.random()*NAV.nodes.length)];a={type:"walk",dest:{x:n[0],z:n[1],yaw:Math.random()*6},pose:"stand",dur:1.2+Math.random()*2};}
  if(!a)a={type:"read",dest:{x:p.info.wx,z:p.info.wz,yaw:p.info.yaw},pose:"read",dur:10+Math.random()*8,noExit:true,sit:true};
  if(kind==="read")a={type:"read",dest:{x:p.info.wx,z:p.info.wz,yaw:p.info.yaw},pose:"read",dur:10+Math.random()*8,noExit:true};
  startAct(p,a);
}
function nextAfter(p){var st=p.slot.state;
  if(st==="working"||st==="offline"||st==="coordinating"){goHome(p);return;}
  if(st==="waiting"){var c=p.wc++%3;
    if(c===0){var o=seatOut(p);startAct(p,{type:"lookdesk",dest:{x:o.x,z:o.z,yaw:p.info.yaw},pose:"stand",dur:7+Math.random()*6});}
    else if(c===1){var ld=slotById(p.slot.room.id+":lead"),lp=ld&&PEOPLE[ld.id];
      if(lp&&lp!==p)startAct(p,{type:"visitlead",dest:{x:lp.info.wx+0.9,z:lp.info.wz+1.9,yaw:Math.PI},pose:"talk",dur:5+Math.random()*3});else startAct(p,{type:"dash",dest:DEST.dash[0]||{x:p.x,z:p.z,yaw:0},pose:"dash",dur:6});}
    else{var dd=DEST.dash[Math.floor(Math.random()*DEST.dash.length)];if(dd)startAct(p,{type:"dash",dest:dd,pose:"dash",dur:6+Math.random()*4});else goHome(p);}
    return;}
  if(Math.random()<0.3&&!(p.mode==="sit")){goHome(p);p.hold=6+Math.random()*10;return;}
  pickIdle(p);
}
function baseChanged(p,st){
  if(p.act&&p.act.free)p.act.free();
  if(st==="idle"){p.hold=1+Math.random()*5;if(p.mode!=="sit"){p.act=null;nextAfter(p);}return;}
  if(st==="waiting"){p.wc=0;nextAfter(p);return;}
  if(!(p.mode==="sit")){goHome(p);}else{p.act=null;}
}
function updatePerson(p,dt,t){
  var st=p.slot.state;if(p.lastBase!==st){p.lastBase=st;baseChanged(p,st);}
  var pose="stand";
  if(p.mode==="sit"){
    pose=st==="offline"?"sleep":(st==="working"||st==="coordinating")?"type":"sit";
    if(st==="idle"){pose="read";p.hold-=dt;if(p.hold<=0){nextAfter(p);}}
    if(st==="waiting"){p.hold-=dt;if(p.hold<=0){p.hold=0;nextAfter(p);}}
    if(st==="working"||st==="coordinating"){p.gTimer-=dt;
      if(p.gTimer<=0){p.gTimer=22+Math.random()*25;
        if(p.role==="dir"||p.role==="ceo"){var hub=ROOMS3D["orca-manager"]&&ROOMS3D["orca-manager"].hubPos;if(hub)startAct(p,{type:"gesture",dest:{x:hub.x+(p.role==="ceo"?-1.2:(p.seed%3-1)*0.8),z:hub.z+(p.role==="ceo"?-1.2:1.5),yaw:p.role==="ceo"?0:Math.PI},pose:"point",dur:6+Math.random()*3});}
        else if(p.role==="lead"&&DEST.board[p.slot.room.id]&&p.slot.room.cnt.working>1)startAct(p,{type:"board",dest:DEST.board[p.slot.room.id],pose:"present",dur:8+Math.random()*4});}}
  }else if(p.mode==="walk"){
    pose="walk";var q=p.path[p.pi];if(!q){arriveAct(p);}else{var dx=q.x-p.x,dz=q.z-p.z,dist=Math.sqrt(dx*dx+dz*dz),step=p.speed*dt;
      p.ty=Math.atan2(dx,dz);if(dist<=step){p.x=q.x;p.z=q.z;p.pi++;if(p.pi>=p.path.length)arriveAct(p);}else{p.x+=dx/dist*step;p.z+=dz/dist*step;p.ph+=step*3.6;}}
  }else if(p.mode==="act"){
    var a=p.act;pose=a?a.pose:"stand";p.timer-=dt;
    if(a&&a.type==="board"&&p.slot.state==="working"&&p.role==="lead")pose="present";
    if(p.timer<=0){var fin=p.act;if(fin&&fin.free)fin.free();p.act=null;nextAfter(p);}
  }
  setPose(p,pose,t);
  var k=Math.min(1,dt*9),c=p.cur,g=p.tgt;for(var key in c)c[key]+=(g[key]-c[key])*k;applyAngles(p);
  p.yaw+=angDiff(p.yaw,p.ty)*Math.min(1,dt*7);
  var sitAdj=0;if(p.mode==="sit"||SITTING[pose])sitAdj=0;
  p.G.position.set(p.x,0,p.z);p.G.rotation.y=p.yaw;
  var cs=STATE_CSS[st];p.halo.visible=st!=="idle";if(p.halo.visible){p.halo.material.color.set(cs);p.halo.rotation.y=t*2;p.halo.position.y=2.15+Math.sin(t*2.4+p.seed)*0.06;}
  var pop=p.pop;if(pop<1){p.pop=Math.min(1,pop+dt*3);p.G.scale.setScalar(Math.max(0.01,p.pop));}
}
function refreshPerson(p){
  var s=p.slot,a=s.row?agentOf(s.row):(s.def.prefer||"-");
  var col=s.def.dir?s.project.color:AGENT_COL[a];p.shirtM.color.setHex(col);
  p.shirtM.emissive.setHex(s.state==="offline"?0x000000:col);p.shirtM.emissiveIntensity=s.state==="working"||s.state==="coordinating"?0.12:0.02;
  if(p.tag){var txt=s.def.ceo?"TỔNG GIÁM ĐỐC":s.def.dir?"TDA · "+s.project.key:"TRƯỞNG PHÒNG";drawTag(p.tag,txt,s.def.dir?s.project.color:s.def.ceo?0xe8c15a:AGENT_COL[a]);}
  p.G.visible=!(s.room&&s.room.pending)&&passFilter(s);
}
function passFilter(s){if(prefs.filter!=="all"&&s.state!==prefs.filter)return false;
  if(prefs.group!=="all"&&s.room&&s.room.group!==prefs.group&&!s.def.dir&&!s.def.ceo)return false;
  if(UI&&UI.project&&!s.def.ceo){if(s.def.dir)return s.project.key===UI.project.key;return !!(s.row&&s.row.feature===UI.project.key);}return true;}
var UI=null;
function syncPeople(model){
  Object.keys(PEOPLE).forEach(function(id){var p=PEOPLE[id];if(p.dead)return;});
  model.rooms.forEach(function(room){var R=ROOMS3D[room.id];if(!R)return;
    room.slots.forEach(function(sl){var info=R.seatInfo[sl.id];if(!info)return;var p=PEOPLE[sl.id];
      if(p&&p.R!==R){root.remove(p.G);delete PEOPLE[sl.id];p=null;}
      if(!p){p=makePerson(sl,info);p.R=R;PEOPLE[sl.id]=p;}
      p.slot=sl;p.info=info;refreshPerson(p);setScreenState(info.mats,sl.state);});});
  /* trưởng dự án: ghế mở theo số project đang chạy */
  var R2=ROOMS3D["orca-manager"],used={};
  if(R2&&R2.dirSeats){model.directors.forEach(function(dr,i){var ds=R2.dirSeats[i];if(!ds)return;used[i]=1;
    var info={wx:ds.wx,wz:ds.wz,yaw:ds.yaw,mats:ds.mats};dr.room=model.byId["orca-manager"];var p=PEOPLE[dr.id];
    if(!p||p.info.wx!==info.wx||p.info.wz!==info.wz){if(p)root.remove(p.G);p=makePerson(dr,info);p.R=R2;PEOPLE[dr.id]=p;}
    p.slot=dr;p.info=info;if(!ds.used){ds.used=true;ds.pop=0;}ds.group.visible=true;refreshPerson(p);setScreenState(ds.mats,"coordinating");});
    R2.dirSeats.forEach(function(ds,i){if(!used[i]){ds.used=false;ds.group.visible=false;}});
    Object.keys(PEOPLE).forEach(function(id){if(id.indexOf("dir:")===0&&!model.directors.some(function(d){return d.id===id;})){root.remove(PEOPLE[id].G);delete PEOPLE[id];}});}
  R2&&R2.dirSeats&&R2.dirSeats.forEach(function(ds){if(ds.used&&ds.pop<1){ds.pop=Math.min(1,ds.pop+0.05);ds.group.scale.setScalar(Math.max(0.02,ds.pop));}else if(ds.used)ds.group.scale.setScalar(1);});
}
function allPersonMeshes(){var out=[];Object.keys(PEOPLE).forEach(function(id){var p=PEOPLE[id];if(!p.G.visible)return;p.G.traverse(function(o){if(o.isMesh&&o.userData.person)out.push(o);});});return out;}
