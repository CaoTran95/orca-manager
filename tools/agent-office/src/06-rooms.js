/* ===== 06-rooms: dựng từng phòng, khu chung, vỏ tòa nhà ===== */
var ROOMS3D={},ZONES3D={},DIRSEATS=[];
var THEMES={
  frontend:{top:"code",desk:"code",props:[["board",.985,.55,-90,3.2,1.8,"sticky",1.6],["board",.015,.55,90,2.6,1.5,"idea",1.6],["sofa",.3,.93,180,0x5b4d8a,2],["easel",.7,.9],["plant",.08,.95],["plant",.94,.95]]},
  commerce:{top:"dash",desk:"chart",props:[["shelf",.04,.72,90,2.6,0x3a3226,[0xffc24b,0xff8a5c,0x6ea8ff]],["shelf",.04,.4,90,2.6,0x3a3226,[0xffc24b,0xff8a5c,0x6ea8ff]],["table",.7,.9,2.2,0.8,0x8a7655],["board",.985,.6,-90,3,1.6,"chart",1.6],["plant",.08,.95],["plant",.94,.95]]},
  marketing:{top:"chart",desk:"idea",props:[["board",.015,.3,90,2.2,1.4,"idea",1.7],["board",.985,.3,-90,2.2,1.4,"sticky",1.7],["table",.5,.72,1.6,1.6,0xe8d9c0,true],["easel",.5,.45],["plant",.5,.96]]},
  lab:{top:"code",desk:"code",props:[["board",.985,.5,-90,2.8,1.6,"idea",1.6],["holo",.5,.9],["plant",.07,.95],["plant",.95,.95]]},
  android:{top:"checks",desk:"code",props:[["workbench",.5,.62,0,3.4],["shelf",.5,.975,180,2.6,0x1f3a30,[0x5fd68a,0x6ea8ff,0xff8a5c]],["board",.015,.82,90,2.4,1.4,"checks",1.6],["plant",.07,.96],["plant",.94,.96]]},
  community:{top:"chat",desk:"chat",props:[["sofa",.22,.92,180,0x3d5a8a,2.2],["sofa",.72,.92,180,0x3d5a8a,2.2],["table",.47,.92,1.0,0.6,0xcfd6e6],["board",.985,.55,-90,3,1.7,"chat",1.6],["plant",.06,.6],["plant",.94,.96]]},
  ai:{top:"code",desk:"code",props:[["rack",.93,.3,-90],["rack",.93,.45,-90],["rack",.93,.6,-90],["holo",.45,.9],["board",.015,.5,90,3,1.8,"chart",1.7]]},
  mcp:{top:"chart",desk:"hex",props:[["rack",.92,.5,-90],["rack",.92,.7,-90],["net",.22,.88],["board",.015,.5,90,2.6,1.5,"chart",1.6]]},
  dashboard:{top:"dash",desk:"chart",props:[["board",.5,.985,180,3.4,1.5,"dash",1.8],["table",.5,.65,1.2,1.2,0xcfd6e6,true],["plant",.07,.95],["plant",.93,.95]]},
  cron:{top:"schedule",desk:"schedule",props:[["clock",.985,.35,-90],["board",.015,.5,90,2.4,1.4,"schedule",1.6],["plant",.9,.95]]},
  reverse:{top:"hex",desk:"hex",props:[["board",.015,.5,90,2.6,1.5,"hex",1.6],["board",.985,.5,-90,2.6,1.5,"hex",1.6],["bench",.5,.9,0,2.4],["shelf",.14,.975,180,1.6,0x2c1620,[0xff5a6e,0x6b7782]]]},
  botlab:{top:"chat",desk:"code",props:[["robot",.5,.88],["board",.985,.5,-90,2.8,1.6,"code",1.6],["holo",.18,.9],["plant",.94,.95]]},
  hardware:{top:"code",desk:"chart",props:[["workbench",.5,.55,0,3.6],["workbench",.5,.8,0,3.6],["shelf",.5,.985,180,3,0x3a2a1c,[0xff9a4a,0x6b7782,0x5fd68a]],["board",.985,.4,-90,2.4,1.4,"idea",1.6]]},
  config:{top:"gear",desk:"code",props:[["board",.015,.5,90,2.4,1.4,"gear",1.6],["board",.985,.5,-90,2.4,1.4,"code",1.6],["plant",.07,.95],["plant",.93,.95]]},
  adminmcp:{top:"db",desk:"db",props:[["db",.15,.9],["db",.3,.9],["rack",.93,.6,-90],["board",.015,.5,90,2.4,1.4,"db",1.6]]},
  qa:{top:"checks",desk:"code",props:[["board",.5,.985,180,3.2,1.6,"checks",1.8],["table",.5,.68,1.3,0.8,0xd6cfc0],["plant",.07,.96],["plant",.93,.96]]}
};
function seatLayout(plan,nW,w,d){
  var s=[{x:w/2,z:1.2,yaw:0,big:true}],k=0,i,n;
  if(plan.variant==="rows"){var rows=nW>3?2:1,per=Math.ceil(nW/rows);
    for(var r=0;r<rows;r++){n=Math.min(per,nW-k);var zz=rows===1?5.4:4.7+r*3.0;for(i=0;i<n;i++,k++)s.push({x:w*(i+1)/(n+1),z:zz+0.78,yaw:Math.PI});}}
  else if(plan.variant==="pods"){var pods=Math.ceil(nW/2),cols=Math.max(1,Math.min(pods,Math.floor((w-1)/3.4)));
    for(var p=0;p<pods;p++){var cx=w*((p%cols)+1)/(cols+1),zz2=5.2+Math.floor(p/cols)*2.8;
      if(k<nW){s.push({x:cx-1.2,z:zz2,yaw:Math.PI/2});k++;}if(k<nW){s.push({x:cx+1.2,z:zz2,yaw:-Math.PI/2});k++;}}}
  else{var west=Math.ceil(nW/2),east=nW-west;
    for(i=0;i<west;i++)s.push({x:1.35,z:4.8+i*2.2,yaw:Math.PI/2});for(i=0;i<east;i++)s.push({x:w-1.35,z:4.8+i*2.2,yaw:-Math.PI/2});}
  return s;
}
function addProp(g,p,w,d,accent,R){var x=p[1]*w,z=p[2]*d,t=p[0];
  if(t==="board"){var gp=board(g,x,z,p[3],p[4],p[5],p[6],p[7],accent);
    if(/idea|checks|sticky|gear|schedule|db/.test(p[6])&&!R.boardSpot){var n=[Math.sin(p[3]*DEG),Math.cos(p[3]*DEG)];R.boardSpot={x:x+n[0]*1.4,z:z+n[1]*1.4,yaw:Math.atan2(-n[0],-n[1])};}}
  else if(t==="rack")rack(g,x,z,p[3],accent);else if(t==="shelf")shelf(g,x,z,p[3],p[4],p[5],p[6]);
  else if(t==="sofa")sofa(g,x,z,p[3],p[4],p[5]);else if(t==="plant")plant(g,x,z,p[3]);
  else if(t==="table")table(g,x,z,p[3],p[4],0.74,p[5],p[6]);else if(t==="holo")holo(g,x,z,accent,0.9);
  else if(t==="bench")workbench(g,x,z,p[3],p[4]);else if(t==="workbench")workbench(g,x,z,p[3],p[4]);
  else if(t==="clock")clock(g,x,z,p[3],accent);else if(t==="easel")easel(g,x,z,accent);else if(t==="robot")robot(g,x,z,accent);
  else if(t==="net")netHub(g,x,z,accent);else if(t==="db")dbCyl(g,x,z,accent);}
/* phần chung: sàn, tường kính, viền neon, cửa, nhãn */
function roomShell(plan,id,name,opts){
  var w=plan.w,d=plan.d,g=new THREE.Group();g.position.set(plan.x,0,plan.z);root.add(g);
  var R={id:id,group:g,plan:plan,seatInfo:{},boardSpot:null,pending:!!opts.pending};
  R.floor=floorMesh(g,w,d,plan.tex,plan.floorN);R.floor.userData.roomId=id;
  var style=opts.style||["glass","glass","open"][hash(id)%3],door=plan.doorX,dh=1.25;
  var nG=[],sG=[];if(plan.band!==1)nG.push({a:door-dh,b:door+dh});
  if(plan.band===1)sG.push({a:door-dh,b:door+dh});if(plan.band===2)sG.push({a:w*0.3-dh,b:w*0.3+dh});
  if(opts.entrance)sG.push({a:w/2-2.6,b:w/2+2.6});
  wallRun(g,true,0,w,nG,plan.accent,style);wallRun(g,true,d,w,sG,plan.accent,style);wallRun(g,false,0,d,[],plan.accent,style);wallRun(g,false,w,d,[],plan.accent,style);
  var rm=new THREE.MeshBasicMaterial({color:plan.accent});R.rimMat=rm;
  [[w/2,0.2,w-0.4,0.1],[w/2,d-0.2,w-0.4,0.1]].forEach(function(a){box(g,a[2],0.03,a[3],a[0],0.03,a[1],rm,false);});
  [[0.2,d/2,0.1,d-0.4],[w-0.2,d/2,0.1,d-0.4]].forEach(function(a){box(g,a[2],0.03,a[3],a[0],0.03,a[1],rm,false);});
  R.label=labelSprite();R.label.position.set(plan.x+w/2,2.7,plan.z+d+0.4);scene.add(R.label);
  var ls=Math.min(7.6,Math.max(5.2,w*0.5));R.label.scale.set(ls,ls*0.3125,1);
  R.name=name;return R;
}
function rugUnder(g,seats,w,d,accent){var x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;seats.forEach(function(s){x0=Math.min(x0,s.x);x1=Math.max(x1,s.x);z0=Math.min(z0,s.z);z1=Math.max(z1,s.z);});
  var rw=Math.min(w-1.4,x1-x0+3.2),rd=Math.min(d-3.2,z1-z0+3.0),cx=(x0+x1)/2,cz=(z0+z1)/2+0.4;
  box(g,rw,0.02,rd,cx,0.02,cz,std(mixHex(accent,0xf2ede2,0.78),1),false);box(g,rw-0.5,0.022,rd-0.5,cx,0.021,cz,std(mixHex(accent,0xf7f3ea,0.9),1),false);}
function floorLamp(g,x,z){cyl(g,0.15,0.15,0.03,x,0.015,z,std(0x23272e,0.4,0.6),false,12);cyl(g,0.018,0.018,1.5,x,0.77,z,std(0x23272e,0.4,0.6),false,6);
  cyl(g,0.15,0.2,0.26,x,1.62,z,std(0xf7efe0,0.8,0,0xffd9a0,0.5),false,14);}
function buildRoom(room){
  var plan=room.plan,w=plan.w,d=plan.d,R=roomShell(plan,room.id,room.name,{pending:room.pending});R.room=room;R.nW=room.nW;
  var th=THEMES[plan.theme]||THEMES.lab;
  if(room.id==="orca-manager"){buildCEO(R,room);return R;}
  var seats=seatLayout(plan,room.nW,w,d),g=R.group;
  seats.forEach(function(s,i){var sl=room.slots[i];if(!sl)return;
    var ds=deskSet(g,s,{big:i===0,accent:plan.accent,kind:i===0?th.top:th.desk});
    R.seatInfo[sl.id]={seat:s,wx:plan.x+s.x,wz:plan.z+s.z,yaw:s.yaw,mats:ds.mats,big:i===0};});
  rugUnder(g,seats,w,d,plan.accent);
  box(g,0.5,0.08,0.03,w/2,0.86,2.6,std(0xf4f0e8,0.5),false);box(g,0.3,0.015,0.032,w/2,0.86,2.6,std(plan.accent,0.5),false);
  floorLamp(g,w-0.8,d-0.8);
  var topKind=th.top;board(g,w/2,0.14,0,Math.min(3.6,w*0.5),1.05,topKind,2.15,plan.accent);
  th.props.forEach(function(p){addProp(g,p,w,d,plan.accent,R);});
  if(!R.boardSpot)R.boardSpot={x:w*0.5,z:2.8,yaw:Math.PI};
  DEST.board[room.id]={x:plan.x+R.boardSpot.x,z:plan.z+R.boardSpot.z,yaw:R.boardSpot.yaw};
  if(room.pending){hazard(g,w/2,d*0.55,w-1.5,d*0.5);var dk=new THREE.Mesh(planeGeo(w,d),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.5,depthWrite:false}));dk.rotation.x=-Math.PI/2;dk.position.set(w/2,0.06,d/2);dk.userData.noPick=1;g.add(dk);}
  return R;
}
function buildCEO(R,room){
  var plan=R.plan,g=R.group,w=plan.w,d=plan.d,A=plan.accent;
  /* tường sau: bản đồ điều phối, logo, hai dashboard */
  board(g,w/2,0.14,0,7.4,2.3,"map",2.45,A);board(g,w/2-6.2,0.14,0,2.6,1.6,"logo",2.1,A);board(g,w/2+6.2,0.14,0,2.6,1.6,"dash",2.1,A);
  box(g,w-1,2.9,0.05,w/2,1.45,0.06,std(0x8a6a48,0.55),false);for(var sl=0;sl<14;sl++)box(g,0.05,2.9,0.06,1+sl*(w-2)/13,1.45,0.075,std(0x6f5236,0.6),false);
  /* thảm tròn có viền logo + trung tâm điều phối */
  cyl(g,4.3,4.3,0.03,w/2,0.02,6.2,std(0xece4d4,1),false,40);cyl(g,3.6,3.6,0.035,w/2,0.022,6.2,std(mixHex(A,0xf3ecdc,0.78),1),false,40);var ringm=new THREE.Mesh(new THREE.TorusGeometry(4.3,0.05,8,64),std(0xc9a45a,0.35,0.7));ringm.rotation.x=Math.PI/2;ringm.position.set(w/2,0.05,6.2);g.add(ringm);
  holo(g,w/2,5.3,A,1.1);R.hubPos={x:plan.x+w/2,y:1.7,z:plan.z+5.3};
  /* bàn tổng giám đốc */
  var ceoSeat={x:w/2,z:1.15,yaw:0};var ds=deskSet(g,ceoSeat,{big:true,W:3.6,accent:A,kind:"dash",chair:0xe8c15a});
  R.seatInfo[room.slots[0].id]={seat:ceoSeat,wx:plan.x+ceoSeat.x,wz:plan.z+ceoSeat.z,yaw:0,mats:ds.mats,big:true};
  box(g,0.9,0.08,0.03,w/2,0.88,2.7,std(0xf4f0e8,0.5),false);box(g,0.6,0.015,0.032,w/2,0.88,2.7,std(0xc9a45a,0.4,0.7),false);
  /* tổ hỗ trợ: Verifier, Advisor, Reporting */
  [[14.9],[16.8],[18.7]].forEach(function(p,i){var s={x:p[0],z:1.15,yaw:0},sl=room.slots[i+1],dd=deskSet(g,s,{big:false,accent:A,kind:i===0?"checks":i===1?"chart":"idea"});
    R.seatInfo[sl.id]={seat:s,wx:plan.x+s.x,wz:plan.z+s.z,yaw:0,mats:dd.mats};});
  /* ghế trưởng dự án: dựng sẵn 8, hiện theo số project đang chạy */
  R.dirSeats=[];for(var i=0;i<8;i++){var col=i%4,row=Math.floor(i/4),s2={x:6.4+col*3.4,z:(row?10.6:7.8),yaw:Math.PI};
    var dg=new THREE.Group();dg.visible=false;g.add(dg);var ds2=(function(){var save=g;return deskSetInto(dg,s2,A);})();
    R.dirSeats.push({seat:s2,wx:plan.x+s2.x,wz:plan.z+s2.z,yaw:Math.PI,group:dg,mats:ds2.mats,pop:0,used:false});}
  /* khu tiếp khách */
  sofa(g,2.2,4.4,90,0xb07a52,2.4);sofa(g,2.2,8.4,90,0xb07a52,2.4);table(g,3.6,6.4,0.8,1.6,0.45,0xcfa77a);box(g,3.2,0.02,4.6,3.2,0.02,6.4,std(0xe8dfcf,1),false);plant(g,1.0,11.8,1.2);plant(g,19,11.6,1.2);plant(g,19,5.2,1);
  shelf(g,0.35,10.2,90,2.4,0,0);
  DEST.board[room.id]={x:plan.x+w/2,z:plan.z+3.4,yaw:0};
  DEST.dirseat=R.dirSeats;
}
function deskSetInto(dg,seat,accent){var tmp=new THREE.Group();var r=deskSet(tmp,seat,{big:false,accent:accent,kind:"chart"});
  while(tmp.children.length)dg.add(tmp.children[0]);return r;}
/* ---- khu chung ---- */
function buildZone(zn){
  var R=roomShell(zn,zn.id,zn.name,{entrance:zn.id==="lobby",style:"glass"}),g=R.group,w=zn.w,d=zn.d,A=zn.accent,P=zn;
  var wx=function(x){return zn.x+x;},wz=function(z){return zn.z+z;};
  if(zn.id==="meeting"){
    var T=new THREE.Mesh(gCyl(1,1,0.1,40),std(0xd9bf98,0.4,0.05));T.scale.set(3.2,1,1.45);T.position.set(w/2,0.76,6.0);T.castShadow=T.receiveShadow=true;g.add(T);
    cyl(g,0.5,0.7,0.74,w/2,0.37,6.0,std(0x23272e,0.4,0.6));
    box(g,12,0.02,7.6,w/2,0.02,6.0,std(0xe6e0d2,1),false);
    for(var i=0;i<10;i++){var a=i/10*Math.PI*2,sx=w/2+Math.cos(a)*3.9,sz=6.0+Math.sin(a)*2.2,yaw=Math.atan2(w/2-sx,6.0-sz);
      var ch=new THREE.Group();ch.position.set(sx,0,sz);ch.rotation.y=yaw;g.add(ch);var cm=std([0x6f8aa6,0xc9a27a,0x8a9a8a,0xb36a4d][i%4],0.8);box(ch,0.48,0.08,0.48,0,0.43,0,cm);box(ch,0.46,0.56,0.07,0,0.74,-0.25,cm);cyl(ch,0.03,0.03,0.38,0,0.22,0,std(0x151a22),false,8);
      DEST.meeting.push({x:wx(sx),z:wz(sz),yaw:yaw});}
    board(g,w/2,0.14,0,7.2,2.2,"dash",2.4,A);board(g,0.14,6,90,3.2,1.8,"chart",1.9,A);board(g,w-0.14,6,-90,3.2,1.8,"checks",1.9,A);
    plant(g,1,11,1.1);plant(g,w-1,11,1.1);
    DEST.board.meeting={x:wx(w/2),z:wz(2.2),yaw:0};
  }else if(zn.id==="lobby"){
    box(g,w,3.6,0.1,w/2,1.8,0.1,std(0xf1ede4,0.7),false);box(g,w,0.12,0.14,w/2,0.06,0.12,std(0xbf955f,0.5),false);board(g,w/2,0.16,0,9,3.0,"logo",2.4,A);
    var rd=new THREE.Group();rd.position.set(w/2,0,5.2);g.add(rd);box(rd,6.4,0.95,1.2,0,0.48,0,std(0xbf955f,0.5));box(rd,6.5,0.06,1.4,0,0.98,0,std(0xf4f1ea,0.35,0.1));
    box(rd,6.0,0.5,0.03,0,0.6,0.62,std(0x8a6a48,0.5),false);box(rd,1.2,0.5,0.03,-1.6,1.3,-0.2,screenMat("dash",1.1),false);box(rd,1.2,0.5,0.03,1.6,1.3,-0.2,screenMat("chart",1.1),false);
    for(var k=0;k<3;k++){var gx=w/2-3+k*3;box(g,0.12,1.1,0.9,gx-0.5,0.55,10.2,std(0xc9ced3,0.35,0.7));box(g,0.12,1.1,0.9,gx+0.5,0.55,10.2,std(0xc9ced3,0.35,0.7));box(g,0.04,0.03,0.7,gx-0.45,1.12,10.2,glowMat(0x7bd88f,1.2),false);box(g,0.04,0.03,0.7,gx+0.45,1.12,10.2,glowMat(0x7bd88f,1.2),false);}
    [[2.4,3.4],[w-2.4,3.4]].forEach(function(p,i){sofa(g,p[0],p[1],i?-90:90,i?0x7a8fa6:0xb07a52,2.2);plant(g,p[0],p[1]+2.2,1.2);DEST.lounge.push({x:wx(p[0]+(i?-0.1:0.1)),z:wz(p[1]),yaw:i?-Math.PI/2:Math.PI/2});});
    box(g,7,0.02,4.4,w/2,0.02,8.4,std(0xe8dfcf,1),false);DEST.chat.push({x:wx(w/2),z:wz(8.4),n:0},{x:wx(w/2-4),z:wz(7.4),n:0});DEST.lobby.push({x:wx(w/2),z:wz(8.8),yaw:Math.PI});
  }else if(zn.id==="pantry"){
    var bar=new THREE.Group();bar.position.set(w/2,0,1.1);g.add(bar);box(bar,8.4,1.0,0.8,0,0.5,0,std(0xa77d52,0.5));box(bar,8.6,0.06,1.0,0,1.02,0.1,std(0xf4f1ea,0.3));
    box(bar,0.9,0.65,0.6,-2.2,1.38,0.05,std(0x1a1f27,0.35,0.6));box(bar,0.5,0.22,0.02,-2.2,1.45,0.37,glowMat(0xffb454,1.6),false);box(bar,0.9,1.9,0.8,3.2,0.95,-0.0,std(0xcfd6dc,0.3,0.6));
    for(var s=0;s<5;s++)stool(g,w/2-3.4+s*1.7,2.5);
    DEST.coffee.push({x:wx(w/2-2.2),z:wz(2.4),yaw:Math.PI,n:0},{x:wx(w/2-0.6),z:wz(2.4),yaw:Math.PI,n:0});DEST.chat.push({x:wx(w/2+2.4),z:wz(3.2),n:0});
    board(g,w/2+3,0.14,0,3,1.7,"dash",2.0,A);
    box(g,6.4,0.02,5.2,6,0.02,9,std(0xe8dfcf,1),false);sofa(g,3,8,90,0xb07a52,2.4);sofa(g,9,8,-90,0x7d9a86,2.4);table(g,6,8,1.0,1.8,0.42,0xcfa77a);sofa(g,6,11.6,180,0xc9a27a,2.4);
    DEST.lounge.push({x:wx(3.1),z:wz(7.4),yaw:Math.PI/2},{x:wx(3.1),z:wz(8.6),yaw:Math.PI/2},{x:wx(8.9),z:wz(7.4),yaw:-Math.PI/2},{x:wx(8.9),z:wz(8.6),yaw:-Math.PI/2},{x:wx(5.4),z:wz(11.4),yaw:Math.PI},{x:wx(6.6),z:wz(11.4),yaw:Math.PI});
    plant(g,1,4.6,1.2);plant(g,w-1,4.6,1.2);plant(g,1,12,1.1);plant(g,w-1,12,1.1);
    var lamp=function(x,z){cyl(g,0.025,0.025,1.7,x,0.85,z,std(0x23272e,0.4,0.6),false,6);put(g,gSph(0.2,10),std(0xf7efe0,0.8,0,0xffd9a0,0.6),x,1.8,z,false);};lamp(1.5,6);lamp(w-1.5,6);
  }
  R.zone=true;return R;
}
/* ---- vỏ tòa nhà, hành lang, vỉa hè, totem ---- */
function tree(g,x,z,sc){sc=sc||1;cyl(g,0.12*sc,0.17*sc,2.0*sc,x,1.0*sc,z,std(0x6f5236,0.9),true,8);
  [[0,3.0,0,1.5],[0.6,2.5,0.3,1.1],[-0.6,2.6,-0.2,1.15],[0.1,3.7,0.1,1.0]].forEach(function(c,i){put(g,gSph(c[3]*sc,12),std([0x5f9a5e,0x4d8a52,0x6aa86a,0x58935a][i%4],0.9),x+c[0]*sc,c[1]*sc,z+c[2]*sc);});}
function buildShell(hasAnnex){
  var g=new THREE.Group();root.add(g);var maxX=hasAnnex?96:BW;
  var gp=new THREE.Mesh(planeGeo(600,600),new THREE.MeshStandardMaterial({color:0x9fb88a,roughness:1}));gp.rotation.x=-Math.PI/2;gp.position.set(BW/2,-0.5,BD/2);gp.receiveShadow=true;g.add(gp);
  box(g,maxX+8,0.4,BD+8,maxX/2,-0.3,BD/2,std(0xd9d4ca,0.8),false);box(g,maxX+6,0.5,BD+6,maxX/2,-0.26,BD/2,std(0xe6e1d7,0.7),false);
  var pv=new THREE.Mesh(planeGeo(6,16),new THREE.MeshStandardMaterial({map:floorTex("tile","#d6d0c4",6,16),roughness:0.7}));pv.rotation.x=-Math.PI/2;pv.position.set(40,-0.04,BD+11);pv.receiveShadow=true;g.add(pv);
  [[-6,-6],[-6,BD+6],[maxX+6,-6],[maxX+6,BD+6],[BW/2-24,-7],[BW/2+24,-7],[BW/2-24,BD+8],[BW/2+24,BD+8],[-7,BD/2],[maxX+7,BD/2],[20,-8],[58,-8],[10,BD+9],[68,BD+9]].forEach(function(t,i){tree(g,t[0],t[1],0.9+rnd(i*3)*0.5);});
  var cm=std(0xe0d9cb,0.5);
  [[0,13,maxX,4],[0,30,maxX,4]].forEach(function(c){var m=new THREE.Mesh(planeGeo(c[2],c[3]),new THREE.MeshStandardMaterial({map:floorTex("tile","#d9d2c4",c[2],c[3]),roughness:0.4,metalness:0.02}));m.rotation.x=-Math.PI/2;m.position.set(c[0]+c[2]/2,0.012,c[1]+c[3]/2);m.receiveShadow=true;g.add(m);});
  var am=new THREE.Mesh(planeGeo(4,13),new THREE.MeshStandardMaterial({map:floorTex("tile","#d9d2c4",4,13),roughness:0.4,metalness:0.02}));am.rotation.x=-Math.PI/2;am.position.set(AISLE_X,0.012,23.5);am.receiveShadow=true;g.add(am);
  var lm=std(0xc9a45a,0.35,0.7);
  [13.35,16.65,30.35,33.65].forEach(function(z){box(g,maxX,0.015,0.05,maxX/2,0.03,z,lm,false);});
  box(g,0.05,0.015,13,36.35,0.03,23.5,lm,false);box(g,0.05,0.015,13,39.65,0.03,23.5,lm,false);
  /* màn hình thông tin trong hành lang */
  [[16,13.7,0],[58,13.7,0],[22,33.3,180],[54,33.3,180]].forEach(function(t,i){var tg=new THREE.Group();tg.position.set(t[0],0,t[1]);tg.rotation.y=t[2]*DEG;g.add(tg);
    box(tg,1.7,2.3,0.12,0,1.15,0,std(0xf2efe8,0.4,0.2));var pl=new THREE.Mesh(planeGeo(1.5,2.0),screenMat(i%2?"chart":"dash",1.1));pl.position.set(0,1.2,0.065);tg.add(pl);
    DEST.dash.push({x:t[0],z:t[1]+(t[2]?-1.5:1.5),yaw:t[2]?0:Math.PI});});
  [[6,15],[30,15],[46,15],[72,15],[8,32],[40,32],[66,32],[76,32],[19,15],[53,15],[26,32],[58,32]].forEach(function(p){plant(g,p[0],p[1]+(rnd(p[0])>0.5?1.4:-1.4),1.3);});
  [[12,15.2],[36,15.2],[64,31.2],[44,31.2]].forEach(function(p){sofa(g,p[0],p[1],0,0xb07a52,1.8);});
  DEST.chat.push({x:20,z:15,n:0},{x:50,z:15,n:0},{x:66,z:32,n:0},{x:12,z:32,n:0},{x:AISLE_X,z:23.5,n:0});
  var sg=labelSprite();sg.position.set(BW/2,7,BD+3);sg.scale.set(8.5,2.66,1);scene.add(sg);drawLabel(sg,"ORCA MANAGER HQ","AI Agents · Command Center",0xc9a45a,false);
  return g;
}
function ensureRoom(room){
  var R=ROOMS3D[room.id];
  if(R&&(R.nW!==room.nW||R.pending!==room.pending)){R.removed=true;scene.remove(R.label);root.remove(R.group);disposeGroup(R.group);R=null;delete ROOMS3D[room.id];}
  if(!R){R=buildRoom(room);R.room=room;ROOMS3D[room.id]=R;}
  R.room=room;return R;
}
function disposeGroup(g){g.traverse(function(o){if(o.isMesh&&o.material&&o.material.map&&o.material.map.userData&&o.material.map.userData.own)o.material.map.dispose();});}
