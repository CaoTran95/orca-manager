/* ===== 08-flow: đường giao việc từ trung tâm điều phối xuống các phòng ===== */
var FLOW={group:null,items:[]};
function roomCenterWorld(id){var p=PLAN[id];return p?{x:p.x+p.w/2,y:3.2,z:p.z+p.d/2}:null;}
function rebuildFlow(model){
  if(!FLOW.group){FLOW.group=new THREE.Group();scene.add(FLOW.group);}
  while(FLOW.group.children.length){var c=FLOW.group.children.pop();if(c.geometry)c.geometry.dispose();}
  FLOW.items=[];var hq=ROOMS3D["orca-manager"];if(!hq||!hq.hubPos)return;var H=hq.hubPos;
  model.projects.forEach(function(pr){pr.roomIds.forEach(function(rid){if(rid==="orca-manager")return;var e=roomCenterWorld(rid);if(!e)return;
    var mid=new THREE.Vector3((H.x+e.x)/2,Math.max(H.y,e.y)+7+Math.abs(H.x-e.x)*0.08,(H.z+e.z)/2),
      curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(H.x,H.y,H.z),mid,new THREE.Vector3(e.x,e.y,e.z));
    var tube=new THREE.Mesh(new THREE.TubeGeometry(curve,36,0.05,6,false),new THREE.MeshBasicMaterial({color:pr.color,transparent:true,opacity:0.55,depthWrite:false}));tube.userData.noPick=1;FLOW.group.add(tube);
    var pk=[];for(var i=0;i<3;i++){var s=new THREE.Mesh(new THREE.SphereGeometry(0.2,10,8),new THREE.MeshBasicMaterial({color:pr.color}));s.userData.noPick=1;FLOW.group.add(s);pk.push(s);}
    var end=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.07,8,32),new THREE.MeshBasicMaterial({color:pr.color,transparent:true,opacity:0.8}));end.rotation.x=Math.PI/2;end.position.set(e.x,0.2,e.z);end.userData.noPick=1;FLOW.group.add(end);
    FLOW.items.push({curve:curve,pk:pk,tube:tube,end:end,pr:pr,rid:rid});});});
  applyFlowFocus();
}
function applyFlowFocus(){var sel=UI&&UI.project;FLOW.items.forEach(function(it){var on=!sel||sel.key===it.pr.key;it.tube.material.opacity=on?(sel?0.95:0.5):0.08;it.end.material.opacity=on?0.8:0.1;it.pk.forEach(function(s){s.visible=on;});});}
function updateFlow(t){FLOW.items.forEach(function(it){it.pk.forEach(function(s,i){var u=((t*0.18+i/3+it.rid.length*0.07)%1);s.position.copy(it.curve.getPoint(u));var k=0.7+0.5*Math.sin(u*Math.PI);s.scale.setScalar(k);});
  it.end.scale.setScalar(1+0.12*Math.sin(t*3));});}
