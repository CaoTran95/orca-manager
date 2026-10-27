/* ===== 01-core: hằng số, tiện ích ===== */
var LAYOUT=JSON.parse(document.getElementById("layout").textContent);
var D=JSON.parse(document.getElementById("data").textContent),REFRESH=__REFRESH_N__,DATA_JS="__DATA_JS__";
var REDUCED=!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
var AGENT_COL={claude:0xe08a5b,codex:0x6ea8ff,cursor:0x43d1b5,"-":0x8b97a5};
var AGENT_CSS={claude:"#e08a5b",codex:"#6ea8ff",cursor:"#43d1b5","-":"#8b97a5"};
var BUCKET_VI={WORKING:"Đang làm",WAITING:"Chờ / bị chặn",INTERRUPTED:"Bị ngắt",UNKNOWN:"Không rõ",COMPLETED:"Hoàn thành"};
var STATE_VI={working:"Đang làm",waiting:"Chờ",idle:"Rảnh",offline:"Offline",coordinating:"Điều phối"};
var STATE_CSS={working:"#5fd68a",waiting:"#f0c46a",idle:"#7db4f0",offline:"#8d9cab",coordinating:"#c9a0f0"};
var ACT_VI={desk:"Ngồi làm việc",walk:"Đi lại",coffee:"Lấy cà phê",lounge:"Nghỉ ở lounge",chat:"Trò chuyện",board:"Trình bày ở bảng",dash:"Xem dashboard",meeting:"Họp nhóm nhỏ",read:"Đọc tài liệu",lookdesk:"Nhìn màn hình",visitlead:"Gặp trưởng phòng",point:"Chỉ vào màn hình",gesture:"Điều phối",sleep:"Không hoạt động"};
var ORDER={WORKING:0,WAITING:1,INTERRUPTED:2,UNKNOWN:3,COMPLETED:4};
var PROJECT_COLORS=[0x4cc2b6,0xff7ab8,0xffc24b,0x7aa7ff,0xb58cff,0x7be07b,0xff8a5c,0x5fe0ff];
function esc(x){return String(x==null?"-":x).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function bucket(r){return (r.bucket||r.agent_status||"UNKNOWN").toString().toUpperCase();}
function agentOf(r){var a=(r.agent||"-").toString().toLowerCase();return AGENT_COL[a]!=null?a:"-";}
function live(r){var b=bucket(r);return b==="WORKING"||b==="WAITING";}
function hash(s){var h=0;s=String(s);for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
function rnd(seed){var x=Math.sin(seed*12.9898)*43758.5453;return x-Math.floor(x);}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function lerp(a,b,t){return a+(b-a)*t;}
function angDiff(a,b){var d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d;}
function cssHex(n){return "#"+("000000"+n.toString(16)).slice(-6);}
var prefs={stale:false,labels:true,filter:"all",group:"all",cam:"orbit"};
try{var _p=JSON.parse(sessionStorage.getItem("agentOffice3d")||"{}");for(var _k in _p)if(_k in prefs)prefs[_k]=_p[_k];}catch(e){}
function savePrefs(){try{sessionStorage.setItem("agentOffice3d",JSON.stringify(prefs));}catch(e){}}
function mixHex(a,b,t){var ar=(a>>16)&255,ag=(a>>8)&255,ab=a&255,br=(b>>16)&255,bg=(b>>8)&255,bb=b&255;
  return(Math.round(ar+(br-ar)*t)<<16)|(Math.round(ag+(bg-ag)*t)<<8)|Math.round(ab+(bb-ab)*t);}
