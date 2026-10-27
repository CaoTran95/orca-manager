/* ===== 02-plan: mặt bằng tòa nhà (mét) + đồ thị đường đi ===== */
/* Phòng khớp theo id repo trong config. Ba dải phòng, hai hành lang, một trục dọc giữa (aisle).
   Dải 1 mở xuống hành lang 1; dải 2 mở lên hành lang 1 (và xuống hành lang 2); dải 3 mở lên hành lang 2. */
var BW=78,BD=47;
var C1Z=15,C2Z=32,AISLE_X=38;
var PLAN={
  /* dải 1 (z 0..13): cửa phía nam */
  "webapp":                {x:0, w:11,d:11,band:1,theme:"frontend", variant:"rows", cap:4,accent:0xb58cff,floor:"#2e2a40",tex:"carpet"},
  "ecommerce-backend":     {x:11,w:12,d:12,band:1,theme:"commerce", variant:"pods", cap:5,accent:0xffc24b,floor:"#3a3226",tex:"wood"},
  "orca-manager":          {x:23,w:20,d:13,band:1,theme:"ceo",      variant:"ceo",  cap:0,accent:0xe8c15a,floor:"#2c2616",tex:"wood"},
  "marketing-backend":     {x:57,w:10,d:12,band:1,theme:"marketing",variant:"wings",cap:4,accent:0xff6fb1,floor:"#3b2433",tex:"carpet"},
  "hermes-agentic":        {x:67,w:11,d:11,band:1,theme:"lab",      variant:"pods", cap:4,accent:0x4cc2b6,floor:"#1f3436",tex:"carpet"},
  /* dải 2 (z 17..30): cửa phía bắc (+ cửa nam) */
  "android-app":           {x:0, w:12,d:13,band:2,theme:"android",  variant:"wings",cap:5,accent:0x5fd68a,floor:"#1f3a30",tex:"carpet"},
  "community-backend":     {x:12,w:12,d:12,band:2,theme:"community",variant:"rows", cap:4,accent:0x6ea8ff,floor:"#26354f",tex:"wood"},
  "ai-backend":            {x:24,w:12,d:13,band:2,theme:"ai",       variant:"pods", cap:5,accent:0x35e0ff,floor:"#14283a",tex:"tile"},
  "mcp":                   {x:40,w:10,d:12,band:2,theme:"mcp",      variant:"rows", cap:4,accent:0x35c7c7,floor:"#173a3e",tex:"tile"},
  "admin":                 {x:50,w:10,d:13,band:2,theme:"dashboard",variant:"wings",cap:4,accent:0x8aa0ff,floor:"#232c4a",tex:"carpet"},
  "commerce-cronjob-backend":{x:60,w:9,d:11,band:2,theme:"cron",    variant:"rows", cap:3,accent:0xf0c46a,floor:"#3a331f",tex:"tile"},
  "rea":                   {x:69,w:9, d:12,band:2,theme:"reverse",  variant:"rows", cap:3,accent:0xff5a6e,floor:"#2c1620",tex:"tile"},
  /* dải 3 (z 34..47): cửa phía bắc */
  "hermes-agent":          {x:0, w:11,d:12,band:3,theme:"botlab",   variant:"pods", cap:4,accent:0x7be07b,floor:"#1f3626",tex:"carpet"},
  "android-hardware-profile":{x:11,w:12,d:13,band:3,theme:"hardware",variant:"wings",cap:5,accent:0xff9a4a,floor:"#3a2a1c",tex:"wood"},
  "hermes-profile-config": {x:23,w:9, d:11,band:3,theme:"config",   variant:"rows", cap:3,accent:0xa0a8ff,floor:"#2b2c46",tex:"carpet"},
  "hermes-admin-mcp":      {x:60,w:9, d:12,band:3,theme:"adminmcp", variant:"rows", cap:3,accent:0xc27bff,floor:"#2e1f44",tex:"tile"},
  "hermes-qa-web":         {x:69,w:9, d:13,band:3,theme:"qa",       variant:"wings",cap:4,accent:0xff6b6b,floor:"#3a2024",tex:"carpet"},
  "annex":                 {x:82,w:12,d:13,band:2,theme:"lab",      variant:"rows", cap:4,accent:0x9aa7b4,floor:"#2a3038",tex:"carpet"}
};
/* khu chung (không có dữ liệu phiên) */
var ZONES=[
  {id:"meeting",name:"Phòng họp",x:43,w:14,d:12,band:1,accent:0x7aa7ff,floor:"#1f2740",tex:"wood"},
  {id:"lobby",name:"Sảnh / Lễ tân",x:32,w:16,d:13,band:3,accent:0x35e0ff,floor:"#202a33",tex:"marble"},
  {id:"pantry",name:"Pantry & Lounge",x:48,w:12,d:13,band:3,accent:0xffb454,floor:"#36291d",tex:"wood"}
];
function bandZ(band,d){return band===1?13-d:band===2?17:34;}
function doorSide(band){return band===1?"s":"n";}
PLAN_APPLY();
function floorFor(p,i){var t=p.tex,OAK=[0xcfae82,0xc09a6c,0xd9bd95,0xb98f62];
  if(t==="wood")return OAK[i%OAK.length];
  if(t==="carpet")return mixHex(p.accent,0xe6e0d4,0.82);
  if(t==="marble")return 0xebe7df;
  return [0xdcdcd6,0xd3d6d4,0xe1ddd3][i%3];}
function PLAN_APPLY(){
  Object.keys(PLAN).forEach(function(id){var p=PLAN[id];p.id=id;p.z=bandZ(p.band,p.d);p.door=doorSide(p.band);p.doorX=p.door==="s"?p.w*0.5:p.w*0.82;if(id==="orca-manager"){p.z=0;p.doorX=p.w*0.5;}});
  ZONES.forEach(function(p){p.z=bandZ(p.band,p.d);p.door=doorSide(p.band);p.doorX=p.w*0.5;});
  Object.keys(PLAN).forEach(function(id,i){var p=PLAN[id];p.floorN=floorFor(p,i);});ZONES.forEach(function(p,i){p.floorN=floorFor(p,i+1);});
}
/* đồ thị đường đi */
var NAV={nodes:[],adj:[]};
function navNode(x,z){NAV.nodes.push([x,z]);NAV.adj.push([]);return NAV.nodes.length-1;}
function navLink(a,b){NAV.adj[a].push(b);NAV.adj[b].push(a);}
var C1=[],C2=[];
(function(){
  var xs=[3,9,15,21,27,33,38,44,50,56,62,68,74,84];
  xs.forEach(function(x,i){C1.push(navNode(x,C1Z));C2.push(navNode(x,C2Z));if(i){navLink(C1[i-1],C1[i]);navLink(C2[i-1],C2[i]);}});
  var mid=navNode(AISLE_X,(C1Z+C2Z)/2);navLink(C1[6],mid);navLink(mid,C2[6]);
})();
function nearestCorr(arr,x){var b=arr[0],bd=1e9;arr.forEach(function(id){var d=Math.abs(NAV.nodes[id][0]-x);if(d<bd){bd=d;b=id;}});return b;}
function addDoor(spec,side){var wx=spec.x+spec.doorX,wz=side==="s"?spec.z+spec.d:spec.z;
  var inner=navNode(wx,side==="s"?wz-1.2:wz+1.2),door=navNode(wx,wz);navLink(inner,door);
  var corr=side==="s"?(spec.band===1?C1:C2):(spec.band===2?C1:C2);
  navLink(door,nearestCorr(corr,wx));
  return {door:door,inner:inner,side:side};}
function setupDoors(){
  var all=Object.keys(PLAN).map(function(k){return PLAN[k];}).concat(ZONES);
  all.forEach(function(sp){sp.doors=[addDoor(sp,sp.door)];
    if(sp.band===2){var s=addDoor({x:sp.x,z:sp.z,w:sp.w,d:sp.d,doorX:sp.w*0.3,band:2},"s");sp.doors.push(s);} });
}
setupDoors();
function navPath(a,b){
  if(a===b)return[a];var n=NAV.nodes.length,dist=[],prev=[],done=[];for(var i=0;i<n;i++){dist[i]=1e9;prev[i]=-1;done[i]=false;}
  dist[a]=0;
  for(var k=0;k<n;k++){var u=-1,bd=1e9;for(var i=0;i<n;i++)if(!done[i]&&dist[i]<bd){bd=dist[i];u=i;}
    if(u<0||u===b)break;done[u]=true;
    NAV.adj[u].forEach(function(v){var dx=NAV.nodes[u][0]-NAV.nodes[v][0],dz=NAV.nodes[u][1]-NAV.nodes[v][1],nd=dist[u]+Math.sqrt(dx*dx+dz*dz);if(nd<dist[v]){dist[v]=nd;prev[v]=u;}});}
  var p=[],c=b;while(c!==-1){p.unshift(c);c=prev[c];}return p[0]===a?p:[a];
}
function nearestNav(x,z){var b=0,bd=1e9;NAV.nodes.forEach(function(n,i){var d=(n[0]-x)*(n[0]-x)+(n[1]-z)*(n[1]-z);if(d<bd){bd=d;b=i;}});return b;}
/* điểm đến chung, được các hàm dựng cảnh điền vào */
var DEST={coffee:[],lounge:[],meeting:[],chat:[],dash:[],lobby:[],board:{},dirseat:[]};
function planFor(id){return PLAN[id]||null;}
