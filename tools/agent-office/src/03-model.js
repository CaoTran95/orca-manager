/* ===== 03-model: session thật -> phòng, biên chế (slot), dự án, số liệu ===== */
var M_STATE={rows:[],rooms:[],byId:{},projects:[],stats:{}};
function rank(a,b){var d=ORDER[bucket(a)]-ORDER[bucket(b)];if(d)return d;return String(b.updated||"").localeCompare(String(a.updated||""));}
function slotDefs(room,nW){
  if(room.id==="orca-manager")return[
    {k:"ceo",role:"Tổng giám đốc (Operator)",prefer:"claude",lead:1,ceo:1},{k:"ver",role:"Verifier",prefer:"claude"},
    {k:"adv",role:"Technical Advisor",prefer:"claude"},{k:"rep",role:"Reporting Worker",prefer:"claude"}];
  var d=[{k:"lead",role:"Trưởng phòng",prefer:"claude",lead:1}],pf=["cursor","codex"];
  for(var i=0;i<nW;i++)d.push({k:"w"+i,role:"Nhân viên "+(i+1)+(i<2?" · "+pf[i]:""),prefer:i<2?pf[i]:"-"});
  return d;
}
function buildModel(rows){
  var known={},by={},orphan=[];
  LAYOUT.rooms.forEach(function(r){known[r.name.toLowerCase()]=r.id;});
  rows.forEach(function(r){var k=known[(r.repository||"").trim().toLowerCase()];if(k)(by[k]=by[k]||[]).push(r);else orphan.push(r);});
  var specs=LAYOUT.rooms.filter(function(r){return PLAN[r.id];});
  if(orphan.some(live))specs.push({id:"annex",name:"Chưa phân phòng",kind:"workspace",group:"other",status:"active"});
  var rooms=specs.map(function(sp){
    var list=(sp.id==="annex"?orphan:(by[sp.id]||[])).slice().sort(rank),plan=PLAN[sp.id],liveN=list.filter(live).length;
    var nW=sp.id==="orca-manager"?0:clamp(Math.max(2,liveN-1),2,plan.cap);
    var room={id:sp.id,name:sp.name,kind:sp.kind,group:sp.group,status:sp.status,plan:plan,rows:list,nW:nW,slots:[],pending:sp.status!=="active"};
    var defs=slotDefs(room,nW),used={};
    room.slots=defs.map(function(df){return{id:sp.id+":"+df.k,def:df,room:room,row:null,state:"idle"};});
    [1,2].forEach(function(pass){room.slots.forEach(function(st){if(st.row)return;
      for(var i=0;i<list.length;i++){if(used[i])continue;var a=agentOf(list[i]),b=bucket(list[i]);
        if(!live(list[i])&&!prefs.stale)continue;
        var ok=pass===1?st.def.prefer===a:(!st.def.lead||a==="-"||a==="claude");
        if(ok){used[i]=1;st.row=list[i];break;}}});});
    room.slots.forEach(function(st){var b=st.row?bucket(st.row):null;
      st.state=room.pending?"offline":!st.row?"idle":b==="WORKING"?"working":b==="WAITING"?"waiting":(b==="INTERRUPTED"||b==="UNKNOWN")?"offline":"idle";});
    room.cnt={working:0,waiting:0,idle:0,offline:0,coordinating:0,rows:list.length};
    room.slots.forEach(function(st){room.cnt[st.state]++;});
    return room;
  });
  var byId={};rooms.forEach(function(r){byId[r.id]=r;});
  /* dự án = feature đang có session hoạt động; mỗi dự án một trưởng dự án trong phòng Tổng giám đốc */
  var pm={};
  rows.filter(live).forEach(function(r){var f=r.feature;if(!f||f==="-")return;var p=pm[f]=pm[f]||{key:f,rows:[],rooms:{},working:0,waiting:0};
    p.rows.push(r);var rid=known[(r.repository||"").trim().toLowerCase()]||"annex";p.rooms[rid]=1;bucket(r)==="WORKING"?p.working++:p.waiting++;});
  var projects=Object.keys(pm).map(function(k){var p=pm[k];p.roomIds=Object.keys(p.rooms);p.color=PROJECT_COLORS[hash(k)%PROJECT_COLORS.length];return p;})
    .sort(function(a,b){return b.working-a.working||(a.key<b.key?-1:1);});
  var hq=byId["orca-manager"];
  var directors=projects.slice(0,8).map(function(p,i){return{id:"dir:"+p.key,def:{k:"dir"+i,role:"Trưởng dự án",dir:1},room:hq,row:p.rows[0],project:p,state:"coordinating"};});
  var hqm=byId["orca-manager"];
  if(hqm&&projects.length&&hqm.slots[0].state==="idle"){hqm.slots[0].state="coordinating";hqm.cnt.idle--;hqm.cnt.coordinating++;}
  var st={rooms:rooms.length,roster:0,working:0,waiting:0,idle:0,offline:0,coordinating:0,projects:projects.length,tasks:0,busyRooms:0,claude:0,codex:0,cursor:0,unknown:0,sessions:rows.length};
  var tk={};
  rooms.forEach(function(r){r.slots.forEach(function(s){st.roster++;st[s.state]++;});if(r.cnt.working||r.cnt.waiting)st.busyRooms++;});
  rows.filter(live).forEach(function(r){if(r.task&&r.task!=="-")tk[r.task]=1;var a=agentOf(r);st[a==="-"?"unknown":a]++;});
  st.tasks=Object.keys(tk).length;st.directors=directors.length;st.working+=st.coordinating+directors.length;st.roster+=directors.length;
  M_STATE={rows:rows,rooms:rooms,byId:byId,projects:projects,directors:directors,stats:st};
  return M_STATE;
}
function slotById(id){var m=M_STATE;for(var i=0;i<m.rooms.length;i++)for(var j=0;j<m.rooms[i].slots.length;j++)if(m.rooms[i].slots[j].id===id)return m.rooms[i].slots[j];
  for(var k=0;k<(m.directors||[]).length;k++)if(m.directors[k].id===id)return m.directors[k];return null;}
