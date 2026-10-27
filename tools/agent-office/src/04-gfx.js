/* ===== 04-gfx: renderer, ánh sáng, vật liệu, texture canvas, hình khối cơ bản ===== */
var stageEl=document.getElementById("stage"),cv=document.getElementById("cv");
var scene,camera,renderer,sun,root;
var ANIM={scroll:[],leds:[],spin:[],tick:[]};
var GEO={},MAT={},TEXC={};
function initGfx(){
  renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:"high-performance"});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));
  renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xd6e4ef);scene.fog=new THREE.FogExp2(0xdbe7f0,0.0016);
  camera=new THREE.PerspectiveCamera(30,1,1,700);
  scene.add(new THREE.HemisphereLight(0xfff6ea,0xb9a88f,0.9));
  scene.add(new THREE.AmbientLight(0xffffff,0.3));
  sun=new THREE.DirectionalLight(0xfff0d8,1.55);sun.position.set(-30,80,70);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);var sc=sun.shadow.camera;sc.left=-75;sc.right=75;sc.top=60;sc.bottom=-60;sc.near=20;sc.far=220;sun.shadow.bias=-0.0006;sun.shadow.radius=3;sun.shadow.normalBias=0.04;
  sun.target.position.set(BW/2,0,BD/2);scene.add(sun,sun.target);
  var fill=new THREE.DirectionalLight(0xd5e4ff,0.35);fill.position.set(70,40,-30);scene.add(fill);
  root=new THREE.Group();scene.add(root);
}
function geo(k,mk){return GEO[k]||(GEO[k]=mk());}
function gBox(w,h,d){return geo("b"+w+"_"+h+"_"+d,function(){return new THREE.BoxGeometry(w,h,d);});}
function gCyl(rt,rb,h,s){return geo("c"+rt+"_"+rb+"_"+h+"_"+s,function(){return new THREE.CylinderGeometry(rt,rb,h,s||18);});}
function gSph(r,s){return geo("s"+r+"_"+s,function(){return new THREE.SphereGeometry(r,s||16,s?Math.round(s*0.75):12);});}
function std(color,rough,metal,emis,ei){var k=[color,rough,metal,emis,ei].join("|");
  return MAT[k]||(MAT[k]=new THREE.MeshStandardMaterial({color:color,roughness:rough==null?0.75:rough,metalness:metal||0,emissive:emis||0,emissiveIntensity:ei==null?1:ei}));}
function glowMat(color,ei){return std(0x000000,1,0,color,ei==null?1.6:ei);}
function put(parent,g,m,x,y,z,sh){var me=new THREE.Mesh(g,m);me.position.set(x,y,z);me.castShadow=sh!==false;me.receiveShadow=true;parent.add(me);return me;}
function box(parent,w,h,d,x,y,z,m,sh){return put(parent,gBox(w,h,d),m,x,y,z,sh);}
function cyl(parent,rt,rb,h,x,y,z,m,sh,seg){return put(parent,gCyl(rt,rb,h,seg),m,x,y,z,sh);}
function canvasTex(w,h,draw,srgb){var c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
  var t=new THREE.CanvasTexture(c);if(srgb!==false)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;return t;}
function glowTex(){return TEXC.glow||(TEXC.glow=canvasTex(64,64,function(g,w,h){var r=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);r.addColorStop(0,"rgba(255,255,255,1)");r.addColorStop(0.35,"rgba(255,255,255,.35)");r.addColorStop(1,"rgba(255,255,255,0)");g.fillStyle=r;g.fillRect(0,0,w,h);}));}
function glow(parent,x,y,z,color,size,op){var m=new THREE.SpriteMaterial({map:glowTex(),color:color,transparent:true,opacity:(op==null?0.7:op)*0.4,blending:THREE.AdditiveBlending,depthWrite:false});
  var s=new THREE.Sprite(m);s.position.set(x,y,z);s.scale.set(size,size,1);s.userData.noPick=1;parent.add(s);return s;}
/* texture màn hình / bảng. Loại có chu kỳ 128px để cuộn liền mạch. */
function screenTex(kind){
  if(TEXC[kind])return TEXC[kind];
  var scroll=(kind==="code"||kind==="hex"||kind==="chat");
  var t=canvasTex(256,scroll?256:160,function(g,w,h){
    var pal=["#5fd68a","#6ea8ff","#f0c46a","#ff7ab8","#9aa7b4","#35e0ff"],R=function(i){return rnd(i*7.13+kind.length);};
    g.fillStyle=kind==="hex"?"#07120c":kind==="checks"?"#f4f7f4":kind==="sticky"?"#3b2f26":kind==="idea"?"#fbf6ea":kind==="map"?"#06121f":kind==="gear"?"#161a33":kind==="schedule"?"#201b0c":"#0c1624";g.fillRect(0,0,w,h);
    if(kind==="code"||kind==="chat"){for(var rep=0;rep<2;rep++)for(var i=0;i<16;i++){var y=rep*128+i*8+3,x=10+Math.floor(R(i)*3)*14,len=30+R(i+20)*150;g.fillStyle=kind==="chat"?(i%3?"#27415f":"#1d6b58"):pal[Math.floor(R(i+5)*pal.length)];
      if(kind==="chat"){g.fillStyle=i%2?"#27415f":"#1d6b58";var bx=i%2?100:10;g.fillRect(bx,y-1,110+R(i)*40,6);}else g.fillRect(x,y,len,4);}}
    else if(kind==="hex"){g.font="9px monospace";for(var rep2=0;rep2<2;rep2++)for(var r2=0;r2<16;r2++){var s="";for(var c2=0;c2<22;c2++)s+="0123456789ABCDEF".charAt(Math.floor(R(r2*31+c2)*16))+(c2%2?" ":"");g.fillStyle=r2%5?"#2fd27a":"#7dffb3";g.fillText(s,6,rep2*128+r2*8+8);}}
    else if(kind==="chart"||kind==="dash"){g.strokeStyle="#1d2e44";for(var i=0;i<6;i++){g.beginPath();g.moveTo(10,20+i*24);g.lineTo(w-10,20+i*24);g.stroke();}
      for(var b=0;b<10;b++){var bh=20+R(b)*80;g.fillStyle=b%3?"#2f7bd0":"#35e0ff";g.fillRect(16+b*22,h-20-bh,14,bh);}
      g.strokeStyle="#f0c46a";g.lineWidth=2;g.beginPath();for(var p=0;p<10;p++){var py=h-30-R(p+9)*90;p?g.lineTo(23+p*22,py):g.moveTo(23,py);}g.stroke();
      g.fillStyle="#5fd68a";g.font="bold 16px sans-serif";g.fillText(kind==="dash"?"LIVE":"KPI",14,16);}
    else if(kind==="checks"){g.fillStyle="#17202a";g.font="bold 13px sans-serif";g.fillText("TEST PLAN",12,18);for(var i=0;i<7;i++){var y=34+i*18;g.strokeStyle="#6b7782";g.strokeRect(14,y-10,11,11);if(i<5||i===6){g.strokeStyle="#1f9d55";g.lineWidth=2;g.beginPath();g.moveTo(16,y-4);g.lineTo(19,y);g.lineTo(25,y-9);g.stroke();g.lineWidth=1;}g.fillStyle="#cfd6dc";g.fillRect(34,y-6,60+R(i)*110,5);}}
    else if(kind==="sticky"){var cols=["#ffd84a","#ff8ab5","#7be0ff","#9cf08a","#ffb061"];for(var gy=0;gy<4;gy++)for(var gx=0;gx<6;gx++){g.fillStyle=cols[Math.floor(R(gx*5+gy)*cols.length)];g.save();g.translate(14+gx*40,12+gy*36);g.rotate((R(gx+gy*9)-0.5)*0.15);g.fillRect(0,0,32,28);g.restore();}}
    else if(kind==="idea"){g.strokeStyle="#7aa7ff";g.lineWidth=2;var nodes=[[128,80],[50,40],[205,38],[48,125],[210,122],[128,140]];nodes.forEach(function(n,i){if(i){g.beginPath();g.moveTo(128,80);g.lineTo(n[0],n[1]);g.stroke();}});
      nodes.forEach(function(n,i){g.fillStyle=["#ff6fb1","#ffc24b","#35e0ff","#7be07b","#b58cff","#ff8a5c"][i];g.beginPath();g.arc(n[0],n[1],i?16:22,0,7);g.fill();});}
    else if(kind==="map"){g.fillStyle="#173a5e";for(var y=0;y<20;y++)for(var x=0;x<44;x++){var v=Math.sin(x*0.5+1)*Math.cos(y*0.7)+Math.sin(x*0.17+y*0.3);if(v>0.35){g.fillRect(8+x*5.4,10+y*6.4,3,3);}}
      g.strokeStyle="#ffd56a";g.lineWidth=1.5;[[60,70,150,50],[150,50,210,95],[60,70,120,120],[120,120,200,110]].forEach(function(a){g.beginPath();g.moveTo(a[0],a[1]);g.quadraticCurveTo((a[0]+a[2])/2,Math.min(a[1],a[3])-30,a[2],a[3]);g.stroke();});
      g.fillStyle="#ffd56a";[[60,70],[150,50],[210,95],[120,120],[200,110]].forEach(function(p){g.beginPath();g.arc(p[0],p[1],4,0,7);g.fill();});}
    else if(kind==="gear"){g.strokeStyle="#a0a8ff";g.lineWidth=5;[[70,80,34],[150,60,24],[196,110,30]].forEach(function(c){g.beginPath();g.arc(c[0],c[1],c[2],0,7);g.stroke();g.setLineDash([6,8]);g.lineWidth=9;g.beginPath();g.arc(c[0],c[1],c[2]+6,0,7);g.stroke();g.setLineDash([]);g.lineWidth=5;});}
    else if(kind==="schedule"){g.fillStyle="#f0c46a";g.font="bold 15px monospace";for(var i=0;i<7;i++){g.fillText(("0"+(i*3)).slice(-2)+":00  ●  job-"+(10+i),14,26+i*18);}g.strokeStyle="#f0c46a";g.beginPath();g.arc(214,40,22,0,7);g.stroke();g.beginPath();g.moveTo(214,40);g.lineTo(214,24);g.moveTo(214,40);g.lineTo(226,46);g.stroke();}
    else if(kind==="logo"){g.fillStyle="#0b1220";g.fillRect(0,0,w,h);g.fillStyle="#e8c15a";g.font="bold 28px sans-serif";g.textAlign="center";g.fillText("ORCA",w/2,h/2-2);g.fillText("MANAGER",w/2,h/2+30);g.strokeStyle="#e8c15a";g.lineWidth=3;g.beginPath();g.arc(w/2,36,16,0,7);g.stroke();}
    else if(kind==="db"){for(var i=0;i<5;i++){g.fillStyle="#c27bff";g.fillRect(16,12+i*28,w-32,20);g.fillStyle="#2e1f44";g.fillRect(24,18+i*28,60+R(i)*100,8);}}
    else{g.fillStyle="#35e0ff";g.fillRect(10,10,w-20,6);}
  });
  if(scroll){t.wrapT=THREE.RepeatWrapping;t.repeat.set(1,0.5);ANIM.scroll.push(t);}
  return TEXC[kind]=t;
}
function screenMat(kind,ei){return new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:screenTex(kind),emissiveIntensity:ei==null?1.05:ei,roughness:0.4});}
var floorTexCache={};
function floorTex(kind,color,w,d){
  var key=kind+color,base=floorTexCache[key];
  if(!base){base=canvasTex(256,256,function(g){g.fillStyle=color;g.fillRect(0,0,256,256);
    if(kind==="wood"){for(var i=0;i<8;i++){g.fillStyle="rgba("+(rnd(i*3)>0.5?"60,35,10":"255,240,220")+","+(0.04+rnd(i)*0.09)+")";g.fillRect(0,i*32,256,32);
      for(var k=0;k<14;k++){g.fillStyle="rgba(70,40,15,"+(0.03+rnd(i*9+k)*0.05)+")";g.fillRect(rnd(i*17+k)*256,i*32+2+rnd(k+i)*26,20+rnd(k*3+i)*60,1);}
      g.fillStyle="rgba(60,35,10,.35)";g.fillRect(0,i*32,256,1.2);g.fillRect(((i*83)%256),i*32,1.2,32);}}
    else if(kind==="tile"){g.strokeStyle="rgba(90,85,75,.28)";g.lineWidth=2;g.strokeRect(0,0,256,256);g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.moveTo(0,128);g.lineTo(256,128);g.stroke();
      for(var n=0;n<500;n++){g.fillStyle="rgba("+(rnd(n)>0.5?"255,255,255":"90,80,70")+",.04)";g.fillRect(rnd(n*3)*256,rnd(n*7)*256,3,3);}}
    else if(kind==="marble"){g.strokeStyle="rgba(90,85,75,.2)";g.lineWidth=2;g.strokeRect(0,0,256,256);g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.moveTo(0,128);g.lineTo(256,128);g.stroke();
      g.strokeStyle="rgba(120,115,105,.18)";g.lineWidth=1;for(var v=0;v<7;v++){g.beginPath();var x0=rnd(v)*256,y0=rnd(v+9)*256;g.moveTo(x0,y0);g.bezierCurveTo(x0+50,y0+30,x0-30,y0+90,x0+40,y0+140);g.stroke();}}
    else{for(var n2=0;n2<2600;n2++){g.fillStyle="rgba("+(rnd(n2)>0.5?"255,255,255":"70,60,50")+",.07)";g.fillRect(rnd(n2*3)*256,rnd(n2*7)*256,2,2);}}
  });base.wrapS=base.wrapT=THREE.RepeatWrapping;floorTexCache[key]=base;}
  var t=base.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(1,w/4),Math.max(1,d/4));return t;
}
function labelSprite(){var c=document.createElement("canvas");c.width=512;c.height=160;var t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=4;
  var m=new THREE.SpriteMaterial({map:t,transparent:true,depthTest:false,depthWrite:false});var s=new THREE.Sprite(m);s.renderOrder=20;s.scale.set(9,2.8,1);s.userData.canvas=c;s.userData.noPick=1;return s;}
function drawLabel(s,title,sub,accent,hot,badge){var c=s.userData.canvas,g=c.getContext("2d"),w=c.width,h=c.height;g.clearRect(0,0,w,h);
  g.shadowColor="rgba(40,30,20,.25)";g.shadowBlur=14;g.shadowOffsetY=4;
  g.fillStyle="rgba(255,252,246,.96)";g.strokeStyle=hot?"#2fa866":"rgba(60,50,40,.14)";g.lineWidth=hot?5:2;
  g.beginPath();if(g.roundRect)g.roundRect(8,8,w-16,h-22,26);else g.rect(8,8,w-16,h-22);g.fill();g.shadowColor="transparent";g.stroke();
  g.fillStyle=cssHex(accent);g.beginPath();if(g.roundRect)g.roundRect(24,28,10,h-62,5);else g.rect(24,28,10,h-62);g.fill();
  g.fillStyle="#2a2622";g.font="bold 46px system-ui,sans-serif";g.textBaseline="alphabetic";g.textAlign="left";
  var tt=title;while(g.measureText(tt).width>w-90&&tt.length>4)tt=tt.slice(0,-2);if(tt!==title)tt+="…";g.fillText(tt,52,72);
  g.fillStyle=hot?"#1f8a52":"#7a7168";g.font="34px ui-monospace,Menlo,monospace";g.fillText(sub,52,120);
  if(badge){g.fillStyle="#b9822a";g.font="bold 28px system-ui,sans-serif";g.textAlign="right";g.fillText(badge,w-30,50);}
  s.material.map.needsUpdate=true;}
function ledMats(){if(ANIM.ledm)return ANIM.ledm;ANIM.ledm=[0x5fd68a,0x35e0ff,0xffc24b].map(function(c){return new THREE.MeshBasicMaterial({color:c});});return ANIM.ledm;}
