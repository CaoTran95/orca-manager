/* ===== 09-ui: camera, tương tác, panel, vòng lặp chính ===== */
UI={project:null,room:null,person:null,hover:null};
var CAM={mode:"orbit",az:0.5,pol:0.92,dist:100,tx:BW/2,tz:BD/2+2,goal:null,base:100};
var CLK={t:0,last:0},ray=null,ptr=null,ringMesh=null,needDraw=true,ready=false;
function $(id){return document.getElementById(id);}
function fitDist(){var asp=camera.aspect||1.6,tn=Math.tan(camera.fov*DEG/2);return Math.max(BW/(2*tn*asp),BD*1.25/(2*tn))*1.22;}
/* ---- camera tự do: WASD/mũi tên đi, Q/E hạ/nâng, kéo chuột để nhìn, cuộn để tiến/lùi, Shift để chạy nhanh ---- */
var FREE={x:0,y:30,z:60,yaw:0,pitch:-0.7,goal:null},KEYS={};
function freeApply(){camera.position.set(FREE.x,FREE.y,FREE.z);camera.rotation.order="YXZ";camera.rotation.set(FREE.pitch,FREE.yaw,0);needDraw=true;}
function freeFlyTo(x,z,dist,az){var pol=0.9,s=Math.sin(pol);FREE.goal={x:x+dist*s*Math.sin(az),y:Math.max(3,dist*Math.cos(pol)),z:z+dist*s*Math.cos(az),yaw:az,pitch:-(Math.PI/2-pol)};needDraw=true;}
function stepFree(dt){if(CAM.mode!=="free")return;var f=[-Math.sin(FREE.yaw),-Math.cos(FREE.yaw)],r=[Math.cos(FREE.yaw),-Math.sin(FREE.yaw)],mx=0,mz=0,my=0;
  if(KEYS.KeyW||KEYS.ArrowUp)mz+=1;if(KEYS.KeyS||KEYS.ArrowDown)mz-=1;if(KEYS.KeyD||KEYS.ArrowRight)mx+=1;if(KEYS.KeyA||KEYS.ArrowLeft)mx-=1;if(KEYS.KeyE||KEYS.Space)my+=1;if(KEYS.KeyQ)my-=1;
  if(mx||mz||my){FREE.goal=null;var sp=(KEYS.ShiftLeft||KEYS.ShiftRight?42:14)*dt;FREE.x+=(f[0]*mz+r[0]*mx)*sp;FREE.z+=(f[1]*mz+r[1]*mx)*sp;FREE.y=clamp(FREE.y+my*sp,1.6,160);
    FREE.x=clamp(FREE.x,-40,BW+60);FREE.z=clamp(FREE.z,-40,BD+60);camApply();}}
function setMode(m){if(m==="free"&&CAM.mode!=="free"){FREE.x=camera.position.x;FREE.y=camera.position.y;FREE.z=camera.position.z;FREE.yaw=CAM.az;FREE.pitch=-(Math.PI/2-CAM.pol);FREE.goal=null;}
  if(m==="orbit"&&CAM.mode==="free"){CAM.mode="orbit";resetCam();}
  CAM.mode=m;prefs.cam=m;savePrefs();var b=$("cm");if(b){b.textContent=m==="free"?"Camera: tự do":"Camera: quay quanh";b.setAttribute("aria-pressed",m==="free");}
  var h=$("camhint");if(h)h.textContent=m==="free"?"WASD / mũi tên: đi · Q/E: hạ/nâng · Shift: nhanh · kéo: nhìn · cuộn: tiến/lùi":"Kéo để xoay · Shift+kéo để dịch · cuộn để thu phóng";
  camApply();}
window.addEventListener("keydown",function(e){if(CAM.mode!=="free")return;var t=e.target&&e.target.tagName;if(t==="INPUT"||t==="SELECT"||t==="TEXTAREA"||t==="BUTTON")return;
  if(/^(Key[WASDQE]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right))$/.test(e.code)){KEYS[e.code]=true;if(e.code!=="ShiftLeft"&&e.code!=="ShiftRight")e.preventDefault();}});
window.addEventListener("keyup",function(e){delete KEYS[e.code];});window.addEventListener("blur",function(){KEYS={};});
function camApply(){if(CAM.mode==="free"){freeApply();return;}var s=Math.sin(CAM.pol),x=CAM.tx+CAM.dist*s*Math.sin(CAM.az),z=CAM.tz+CAM.dist*s*Math.cos(CAM.az),y=CAM.dist*Math.cos(CAM.pol);
  camera.position.set(x,y,z);camera.lookAt(CAM.tx,0,CAM.tz);needDraw=true;}
function resizeGfx(){var b=stageEl.getBoundingClientRect(),w=Math.max(300,b.width),h=Math.max(300,b.height);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  CAM.base=fitDist();if(!CAM.userZoom)CAM.dist=CAM.base;camApply();}
function focusOn(x,z,dist,az){if(CAM.mode==="free"){freeFlyTo(x,z,dist,az==null?FREE.yaw:az);return;}CAM.goal={tx:x,tz:z,dist:dist,az:az==null?CAM.az:az};CAM.userZoom=true;needDraw=true;}
function resetCam(){if(CAM.mode==="free"){freeFlyTo(BW/2,BD/2+2,CAM.base,0.5);return;}CAM.userZoom=false;CAM.goal={tx:BW/2,tz:BD/2+2,dist:CAM.base,az:0.5};CAM.pol=0.92;needDraw=true;}
function tickCam(dt){if(CAM.mode==="free"){var g=FREE.goal;if(!g)return;var k=Math.min(1,dt*3.5);FREE.x+=(g.x-FREE.x)*k;FREE.y+=(g.y-FREE.y)*k;FREE.z+=(g.z-FREE.z)*k;FREE.yaw+=angDiff(FREE.yaw,g.yaw)*k;FREE.pitch+=(g.pitch-FREE.pitch)*k;
    if(Math.abs(g.x-FREE.x)+Math.abs(g.y-FREE.y)+Math.abs(g.z-FREE.z)<0.08)FREE.goal=null;camApply();return;}if(!CAM.goal)return;var k=Math.min(1,dt*4.5),g=CAM.goal;CAM.tx+=(g.tx-CAM.tx)*k;CAM.tz+=(g.tz-CAM.tz)*k;CAM.dist+=(g.dist-CAM.dist)*k;CAM.az+=angDiff(CAM.az,g.az)*k;
  if(Math.abs(g.tx-CAM.tx)+Math.abs(g.tz-CAM.tz)+Math.abs(g.dist-CAM.dist)<0.05){CAM.goal=null;}camApply();}
/* ---- chọn / highlight ---- */
function personDesc(p){var s=p.slot,a=p.mode==="walk"?"walk":p.mode==="sit"?(s.state==="offline"?"sleep":s.state==="idle"?"read":"desk"):(p.act?p.act.type:"walk");
  return s.state==="working"&&p.mode==="sit"?"Ngồi gõ máy":s.state==="coordinating"&&p.mode==="sit"?"Điều phối tại bàn":(ACT_VI[a]||"Đang di chuyển");}
function selectPerson(p){UI.person=p;UI.room=p?p.slot.room:null;if(p)focusOn(p.x,p.z,Math.max(24,CAM.base*0.3));renderInfo();updateRim();}
function selectRoom(id){UI.person=null;UI.room=id?M_STATE.byId[id]||null:null;if(UI.room){var pl=UI.room.plan;focusOn(pl.x+pl.w/2,pl.z+pl.d/2+1,Math.max(34,CAM.base*0.5));}renderInfo();updateRim();}
function selectProject(key){UI.project=(UI.project&&UI.project.key===key)?null:(M_STATE.projects.filter(function(p){return p.key===key;})[0]||null);
  applyFlowFocus();M_STATE.rooms.forEach(function(r){var R=ROOMS3D[r.id];if(R)R.dim=UI.project&&UI.project.roomIds.indexOf(r.id)<0&&r.id!=="orca-manager";});
  Object.keys(PEOPLE).forEach(function(id){refreshPerson(PEOPLE[id]);});
  if(UI.project){var xs=[],zs=[];UI.project.roomIds.concat(["orca-manager"]).forEach(function(id){var p=PLAN[id];if(p){xs.push(p.x+p.w/2);zs.push(p.z+p.d/2);}});
    var mx=(Math.min.apply(0,xs)+Math.max.apply(0,xs))/2,mz=(Math.min.apply(0,zs)+Math.max.apply(0,zs))/2,sp=Math.max(Math.max.apply(0,xs)-Math.min.apply(0,xs),Math.max.apply(0,zs)-Math.min.apply(0,zs));
    focusOn(mx,mz,clamp(sp*1.5+24,34,CAM.base));}else resetCam();
  renderProjects();updateRim();}
function updateRim(){Object.keys(ROOMS3D).forEach(function(id){var R=ROOMS3D[id];R.sel=UI.room&&UI.room.id===id;});needDraw=true;}
/* ---- raycast ---- */
function setRay(e){var b=cv.getBoundingClientRect();ptr={x:((e.clientX-b.left)/b.width)*2-1,y:-((e.clientY-b.top)/b.height)*2+1,cx:e.clientX-b.left,cy:e.clientY-b.top};
  if(!ray)ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(ptr.x,ptr.y),camera);}
function pickAt(e){setRay(e);var hit=ray.intersectObjects(allPersonMeshes(),false)[0];if(hit)return{person:hit.object.userData.person};
  var fl=[];Object.keys(ROOMS3D).forEach(function(id){fl.push(ROOMS3D[id].floor);});Object.keys(ZONES3D).forEach(function(id){fl.push(ZONES3D[id].floor);});
  var h2=ray.intersectObjects(fl,false)[0];if(h2)return{room:h2.object.userData.roomId};return null;}
var drag=null,hoverT=0;
cv.addEventListener("contextmenu",function(e){e.preventDefault();});
cv.addEventListener("pointerdown",function(e){cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:0,pan:e.shiftKey||e.button===2||e.button===1};cv.classList.add("drag");CAM.goal=null;});
cv.addEventListener("pointermove",function(e){
  if(drag){var dx=e.clientX-drag.px,dy=e.clientY-drag.py;drag.px=e.clientX;drag.py=e.clientY;drag.moved+=Math.abs(dx)+Math.abs(dy);
    if(CAM.mode==="free"){FREE.yaw-=dx*0.004;FREE.pitch=clamp(FREE.pitch-dy*0.004,-1.5,1.2);FREE.goal=null;camApply();hideTip();return;}
    if(drag.pan){var k=CAM.dist*0.0016,s=Math.sin(CAM.az),c=Math.cos(CAM.az);CAM.tx+=k*(-dx*c-dy*s);CAM.tz+=k*(dx*s-dy*c);CAM.tx=clamp(CAM.tx,-10,BW+20);CAM.tz=clamp(CAM.tz,-10,BD+20);}
    else{CAM.az-=dx*0.006;CAM.pol=clamp(CAM.pol-dy*0.005,0.3,1.3);}camApply();hideTip();return;}
  var now=performance.now();if(now-hoverT<50)return;hoverT=now;var h=pickAt(e);UI.hover=h;
  if(!h){hideTip();cv.style.cursor="grab";return;}cv.style.cursor="pointer";showTip(e,h);});
cv.addEventListener("pointerup",function(e){cv.classList.remove("drag");if(drag&&drag.moved<5){var h=pickAt(e);if(h&&h.person)selectPerson(h.person);else if(h&&h.room)selectRoom(h.room);else{UI.person=null;UI.room=null;renderInfo();updateRim();}}drag=null;});
cv.addEventListener("pointerleave",hideTip);
cv.addEventListener("wheel",function(e){e.preventDefault();if(CAM.mode==="free"){var cp=Math.cos(FREE.pitch),sp2=Math.sin(FREE.pitch),st=-e.deltaY*0.03;FREE.goal=null;FREE.x+=-Math.sin(FREE.yaw)*cp*st;FREE.z+=-Math.cos(FREE.yaw)*cp*st;FREE.y=clamp(FREE.y+sp2*st,1.6,160);camApply();return;}CAM.userZoom=true;CAM.goal=null;CAM.dist=clamp(CAM.dist*(e.deltaY<0?0.9:1.1),16,260);camApply();},{passive:false});
cv.addEventListener("dblclick",resetCam);
function hideTip(){$("tip").hidden=true;}
function showTip(e,h){var tip=$("tip"),b=stageEl.getBoundingClientRect(),html;
  if(h.person){var p=h.person,s=p.slot,r=s.row;html="<b>"+esc(s.def.role)+"</b> · "+esc(s.room.name)+"<br><span style='color:"+STATE_CSS[s.state]+"'>"+STATE_VI[s.state]+"</span> · "+esc(personDesc(p))+(r?"<br>"+esc(r.agent)+" · "+esc(r.feature)+" · "+esc(r.task):"<br><span class='muted'>vị trí biên chế, chưa có session</span>");}
  else{var rm=M_STATE.byId[h.room];html=rm?"<b>"+esc(rm.name)+"</b><br>"+rm.cnt.working+" làm · "+rm.cnt.waiting+" chờ · "+rm.cnt.idle+" rảnh":"<b>"+esc((ZONES.filter(function(z){return z.id===h.room;})[0]||{}).name||"")+"</b>";}
  tip.hidden=false;tip.innerHTML=html;tip.style.left=Math.min(e.clientX-b.left+16,b.width-300)+"px";tip.style.top=Math.min(e.clientY-b.top+16,b.height-90)+"px";}
/* ---- panel ---- */
function pill(txt,css){return '<span class="pill" style="background:'+css+'">'+esc(txt)+'</span>';}
function renderStats(){var s=M_STATE.stats;
  var items=[["Biên chế",s.roster,""],["Đang làm",s.working,"w"],["Chờ",s.waiting,"q"],["Rảnh",s.idle,"i"],["Offline",s.offline,"o"],["Dự án",s.projects,"p"],["Task active",s.tasks,"t"],["Phòng bận",s.busyRooms+"/"+s.rooms,"b"]];
  $("stats").innerHTML=items.map(function(it){return '<div class="st '+it[2]+'"><b>'+esc(it[1])+'</b><span>'+esc(it[0])+'</span></div>';}).join("");
  $("agentmix").innerHTML='<i style="background:var(--claude)"></i>claude '+s.claude+' <i style="background:var(--codex)"></i>codex '+s.codex+' <i style="background:var(--cursor)"></i>cursor '+s.cursor+' <i style="background:var(--unknown)"></i>chưa rõ '+s.unknown;}
function renderProjects(){var ps=M_STATE.projects,el=$("projects");
  el.innerHTML=ps.length?ps.map(function(p){var on=UI.project&&UI.project.key===p.key;
    return '<li><button data-k="'+esc(p.key)+'" aria-pressed="'+!!on+'"><span class="dot" style="background:'+cssHex(p.color)+'"></span><span><b>'+esc(p.key)+'</b><small>'+p.working+' làm · '+p.waiting+' chờ · '+p.roomIds.length+' phòng</small></span></button></li>';}).join(""):'<li class="empty">Chưa có dự án nào đang chạy. Phòng Tổng giám đốc chỉ có Operator và tổ hỗ trợ.</li>';
  [].forEach.call(el.querySelectorAll("button"),function(b){b.onclick=function(){selectProject(b.dataset.k);};});}
function slotRow(s){var r=s.row;return '<li><button class="slot" data-id="'+esc(s.id)+'"><span class="dot" style="background:'+STATE_CSS[s.state]+'"></span><span>'+esc(s.def.role)+'<small>'+esc(STATE_VI[s.state])+(r?' · '+esc(r.agent)+' · '+esc(r.task):'')+'</small></span></button></li>';}
function renderInfo(){var box=$("info"),p=UI.person,rm=UI.room;
  if(p){var s=p.slot,r=s.row;box.innerHTML='<h2>Agent</h2><dl><dt>vai trò</dt><dd>'+esc(s.def.role)+'</dd><dt>phòng</dt><dd>'+esc(s.room.name)+'</dd><dt>trạng thái</dt><dd>'+pill(STATE_VI[s.state],STATE_CSS[s.state])+'</dd><dt>đang làm</dt><dd>'+esc(personDesc(p))+'</dd>'+
    (r?'<dt>agent</dt><dd>'+esc(r.agent)+'</dd><dt>feature</dt><dd>'+esc(r.feature)+'</dd><dt>task</dt><dd>'+esc(r.task)+(r.task_status?' ('+esc(r.task_status)+')':'')+'</dd><dt>worktree</dt><dd>'+esc(r.worktree)+'</dd><dt>origin</dt><dd>'+esc(r.origin)+'</dd><dt>cập nhật</dt><dd>'+esc(r.updated)+'</dd><dt>session</dt><dd>'+esc(r.session)+'</dd>':'<dt>session</dt><dd>Vị trí biên chế, hiện chưa có session nào xếp vào.</dd>')+'</dl>'+
    (s.def.lead&&!s.def.ceo?'<button class="lnk" id="team">Xem cả team</button>':'')+(s.def.dir?'<div class="rooms">Dự án phủ '+s.project.roomIds.length+' phòng</div>':'');
    var tb=$("team");if(tb)tb.onclick=function(){selectRoom(s.room.id);};return;}
  if(rm){var c=rm.cnt;box.innerHTML='<h2>Phòng</h2><dl><dt>tên</dt><dd>'+esc(rm.name)+'</dd><dt>nhóm</dt><dd>'+esc(rm.group)+'</dd><dt>trạng thái</dt><dd>'+(rm.pending?'Chờ xác nhận baseRef':'Hoạt động')+'</dd><dt>biên chế</dt><dd>'+rm.slots.length+' chỗ · '+c.working+' làm · '+c.waiting+' chờ · '+c.idle+' rảnh · '+c.offline+' offline</dd><dt>session</dt><dd>'+c.rows+' tổng</dd></dl><ul class="slots">'+rm.slots.map(slotRow).join("")+'</ul>';
    [].forEach.call(box.querySelectorAll(".slot"),function(b){b.onclick=function(){var pp=PEOPLE[b.dataset.id];if(pp)selectPerson(pp);};});return;}
  box.innerHTML='<h2>Chi tiết</h2><div class="empty">Bấm vào một phòng, một người, hoặc một dự án. Phòng Tổng giám đốc (Orca Manager) ở giữa dải trên, chỗ trưởng dự án tự thêm theo số dự án đang chạy.</div>';}
function renderMeta(){var sm=D.summary||{},src=D.sources||{};
  $("meta").innerHTML='Cập nhật <b>'+esc(D.generated_at)+'</b> · '+(sm.total||M_STATE.rows.length)+' session · '+(src.terminals||0)+' terminal · '+(src.runs||0)+' run'+(REFRESH?' · trực tiếp mỗi '+REFRESH+'s':' · ảnh chụp một lần');
  var w=D.warnings||[],bx=$("warn");bx.hidden=!w.length;$("warnsum").textContent=w.length+" cảnh báo nguồn dữ liệu";$("warnlist").innerHTML=w.map(function(x){return "<li>"+esc(x)+"</li>";}).join("");}
function age(){var t=Date.parse(D.generated_at);if(!t||!REFRESH)return;var a=(Date.now()-t)/1000,el=$("stalewarn");
  if(a>REFRESH*3+5){el.hidden=false;el.textContent="Dữ liệu đã cũ "+Math.round(a)+"s: script --watch có thể đã dừng.";}else el.hidden=true;}
function updateLabels(){M_STATE.rooms.forEach(function(r){var R=ROOMS3D[r.id];if(!R)return;var c=r.cnt,hot=c.working>0;
  drawLabel(R.label,r.name,c.working+" làm · "+c.waiting+" chờ · "+c.idle+" rảnh",r.plan.accent,hot,r.pending?"CHỜ XÁC NHẬN":r.id==="orca-manager"&&M_STATE.projects.length?M_STATE.projects.length+" DỰ ÁN":"");R.label.visible=prefs.labels;});
  Object.keys(ZONES3D).forEach(function(id){ZONES3D[id].label.visible=prefs.labels;});}
/* ---- dữ liệu mới ---- */
var firstBuild=true;
function applyData(nd){
  D=nd;var rows=(D.orchestration||[]).concat(D.manual||[]),m=buildModel(rows);
  if(firstBuild){buildShell(m.rooms.some(function(r){return r.id==="annex";}));ZONES.forEach(function(z){var R=buildZone(z);ZONES3D[z.id]=R;drawLabel(R.label,z.name,"khu chung",z.accent,false);});firstBuild=false;}
  m.rooms.forEach(ensureRoom);
  syncPeople(m);rebuildFlow(m);updateLabels();renderStats();renderProjects();renderInfo();renderMeta();age();
  var grp=$("grp"),groups={};m.rooms.forEach(function(r){groups[r.group]=1;});var cur=grp.value;
  grp.innerHTML='<option value="all">Mọi nhóm</option>'+Object.keys(groups).sort().map(function(g){return '<option value="'+esc(g)+'">'+esc(g)+'</option>';}).join("");grp.value=groups[prefs.group]?prefs.group:"all";
  if(REDUCED){Object.keys(PEOPLE).forEach(function(id){updatePerson(PEOPLE[id],1,0);updatePerson(PEOPLE[id],1,0);});}
  needDraw=true;
}
function loop(now){
  var dt=Math.min(0.05,(now-CLK.last)/1000||0.016);CLK.last=now;
  if(!REDUCED){CLK.t+=dt;var t=CLK.t;
    Object.keys(PEOPLE).forEach(function(id){var p=PEOPLE[id];if(p.G.visible)updatePerson(p,dt,t);});
    ANIM.scroll.forEach(function(tx){tx.offset.y=-(t*0.12)%1;});
    ANIM.spin.forEach(function(s){s.o.rotation[s.ax]+=s.sp*dt;});
    ledMats().forEach(function(m,i){var k=0.35+0.65*Math.abs(Math.sin(t*(2+i*1.3)+i*2));m.color.setRGB(k*(i===0?0.37:i===1?0.2:1),k*(i===0?0.84:i===1?0.88:0.76),k*(i===0?0.54:i===1?1:0.3));});
    updateFlow(t);
    Object.keys(ROOMS3D).forEach(function(id){var R=ROOMS3D[id],hot=R.room&&R.room.cnt.working>0,k=R.sel?1:hot?0.55+0.45*Math.sin(t*3):R.dim?0.08:0.28;R.rimMat.color.setHex(mixHex(R.plan.accent,0xe9e2d4,R.sel?0:0.45)).multiplyScalar(0.7+0.5*k);});
    if(ringMesh){ringMesh.visible=!!UI.person;if(UI.person){ringMesh.position.set(UI.person.x,0.06,UI.person.z);ringMesh.rotation.z=t;}}
    stepFree(dt);tickCam(dt);renderer.render(scene,camera);
  }else{stepFree(dt);tickCam(dt);if(needDraw||CAM.goal||FREE.goal){if(ringMesh){ringMesh.visible=!!UI.person;if(UI.person)ringMesh.position.set(UI.person.x,0.06,UI.person.z);}renderer.render(scene,camera);needDraw=false;}}
  ready=true;window.__officeReady=true;requestAnimationFrame(loop);
}
function boot(){
  try{initGfx();}catch(e){$("nogl").hidden=false;return;}
  ringMesh=new THREE.Mesh(new THREE.TorusGeometry(0.8,0.05,8,40),new THREE.MeshBasicMaterial({color:0x4cc2b6}));ringMesh.rotation.x=Math.PI/2;ringMesh.visible=false;ringMesh.userData.noPick=1;scene.add(ringMesh);
  /* thanh công cụ */
  $("rl").onclick=function(){if(CAM.mode==="free"){FREE.yaw+=0.3;camApply();return;}CAM.goal=null;CAM.az+=0.3;camApply();};$("rr").onclick=function(){if(CAM.mode==="free"){FREE.yaw-=0.3;camApply();return;}CAM.goal=null;CAM.az-=0.3;camApply();};
  $("cm").onclick=function(){setMode(CAM.mode==="free"?"orbit":"free");};
  $("zi").onclick=function(){if(CAM.mode==="free"){FREE.x+=-Math.sin(FREE.yaw)*6;FREE.z+=-Math.cos(FREE.yaw)*6;camApply();return;}CAM.userZoom=true;CAM.goal=null;CAM.dist=clamp(CAM.dist*0.85,16,260);camApply();};$("zo").onclick=function(){if(CAM.mode==="free"){FREE.x-=-Math.sin(FREE.yaw)*6;FREE.z-=-Math.cos(FREE.yaw)*6;camApply();return;}CAM.userZoom=true;CAM.goal=null;CAM.dist=clamp(CAM.dist/0.85,16,260);camApply();};$("rs").onclick=function(){selectProjectClear();resetCam();};
  $("labels").checked=prefs.labels;$("labels").onchange=function(){prefs.labels=this.checked;savePrefs();updateLabels();needDraw=true;};
  $("showstale").checked=prefs.stale;$("showstale").onchange=function(){prefs.stale=this.checked;savePrefs();applyData(D);};
  $("grp").onchange=function(){prefs.group=this.value;savePrefs();Object.keys(PEOPLE).forEach(function(id){refreshPerson(PEOPLE[id]);});needDraw=true;};
  [].forEach.call(document.querySelectorAll("#flt button"),function(b){b.setAttribute("aria-pressed",b.dataset.f===prefs.filter);b.onclick=function(){prefs.filter=b.dataset.f;savePrefs();
    [].forEach.call(document.querySelectorAll("#flt button"),function(x){x.setAttribute("aria-pressed",x.dataset.f===prefs.filter);});Object.keys(PEOPLE).forEach(function(id){refreshPerson(PEOPLE[id]);});needDraw=true;};});
  window.addEventListener("resize",resizeGfx);resizeGfx();resetCam();CAM.goal=null;CAM.dist=CAM.base;CAM.az=0.5;camApply();setMode(prefs.cam==="free"?"free":"orbit");
  applyData(D);goHash();window.addEventListener("hashchange",goHash);setInterval(age,2000);
  if(REFRESH){setInterval(function(){var el=document.createElement("script");el.src=DATA_JS+"?t="+Date.now();
    el.onload=function(){if(window.__AGENT_MONITOR_DATA)applyData(window.__AGENT_MONITOR_DATA);el.remove();};el.onerror=function(){el.remove();};document.head.appendChild(el);},REFRESH*1000);}
  requestAnimationFrame(loop);
}
function goHash(){var m=/^#room=([\w-]+)/.exec(location.hash||"");if(m&&(M_STATE.byId[m[1]]))selectRoom(m[1]);}
function selectProjectClear(){if(UI.project){selectProject(UI.project.key);}UI.person=null;UI.room=null;renderInfo();}
boot();
