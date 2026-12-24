// The west of the map: over Dadu Hill and down to the harbour. Real place names inspire an original, compressed layout.
// Everything is simulated on a flat plane. lift() is the height of the land, added only when things are drawn (world/Lift.mjs).
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
import {rise,wetness} from './land.mjs';
export const HILL=62,SHORE=-4700,SEA=-1.6;
export const beach=z=>1-smooth(-330,-250,z);
// Keep this in step with LIFT_GLSL in world/Lift.mjs.
// The hill as first drawn; blended into the island's height map when that map was made.
export function oldLift(x,z){if(x>-2140)return 0;const w=26*Math.sin(z*.0061+.6)+14*Math.sin(z*.0173),a=1-smooth(-2720,-2200,x+w),b=smooth(-3960,-3420,x+.8*w),top=a*b;
 let h=HILL*top*(1-.72*smooth(400,760,z));if(top>0)h+=top*smooth(-420,-250,z)*(3.4*Math.sin(x*.013)*Math.sin(z*.011+1)+1.2*Math.sin(x*.031+z*.027));
 if(x<SHORE)h+=SEA*smooth(0,1,(SHORE-x)/(6+104*beach(z)));return h}
export function lift(x,z){if(x<-4640&&z>-1150&&z<900)return x<SHORE?SEA*smooth(0,1,(SHORE-x)/(6+104*beach(z))):0;if(x>-1720&&x<98&&z>-496&&z<310)return 0;return rise(x,z)}
export const WEST_BOUNDS={minX:-5350,maxX:-1690,minZ:-1150,maxZ:900};
const road=(id,name,axis,fixed,start,end,width=16,extra={})=>({id,name,axis,fixed,start,end,width,sidewalk:width>=20?4.4:3.8,lanes:width>=24?4:2,type:width>=24?'boulevard':'street',speed:32,west:true,...extra});
export const WEST_ROADS=[
 road('taiwan3','臺灣大道三段','x',100,-4560,-1700,26,{speed:46}),road('gongyi2','公益路二段','x',212,-1950,-1700,16),road('xitun2','西屯路三段','x',-150,-2160,-1700,18,{speed:36}),road('fuxing2','福星北路','x',-400,-1950,-1700,16),
 road('fuke','福科路','z',-1950,-400,420,18),road('anhe','安和路','z',-2160,-300,420,16),road('gongye','工業區一路','x',330,-2160,-1950,16),road('guoan','國安一路','x',-300,-2160,-1950,14),
 road('shatian','沙田路','z',-4060,-520,620,18),road('zhennan','鎮南路','x',-180,-4560,-4060,16),road('guanghua','光華路','x',-380,-4330,-4060,14),road('xiangshang','向上路六段','x',420,-4560,-4060,18),
 road('lingang','臨港路','z',-4330,-700,700,22,{speed:40}),road('gangqu','港區大道','z',-4560,-180,560,22),road('zhongheng','中橫七路','x',260,-4560,-4330,16)
];
// Bends. Control points are joined by a smooth curve; both ends sit on a street or on another curve's end.
const curve=(id,name,width,speed,points,extra={})=>({id,name,width,speed,lanes:width>=18?4:2,type:width>=18?'boulevard':'street',path:true,rail:width>=18,...extra,control:points.map(([x,z])=>({x,z}))});
const RAW=[
 curve('huanzhong1','環中快速道路',20,66,[[-1950,420],[-1966,500],[-2024,590],[-2110,650],[-2230,690],[-2370,700],[-2510,676],[-2640,642],[-2760,630]]),
 curve('huanzhong2','環中快速道路',20,66,[[-2760,630],[-2900,648],[-3050,700],[-3210,735],[-3380,728],[-3540,690],[-3690,662],[-3840,672],[-3960,664],[-4060,620]]),
 curve('anhe2','安和南路',14,34,[[-2160,420],[-2152,520],[-2110,650]]),
 curve('wanggao1','望高寮路',11,36,[[-2760,630],[-2786,550],[-2738,468],[-2802,396],[-2758,310],[-2698,232],[-2742,164],[-2740,100]]),
 curve('wanggao2','望高寮路',11,36,[[-2740,100],[-2764,20],[-2704,-60],[-2692,-150],[-2644,-226],[-2690,-310]]),
 curve('wanggao3','望高寮路',11,36,[[-2690,-310],[-2760,-384],[-2790,-470],[-2876,-540],[-2950,-640]]),
 curve('dadu','大肚山路',11,34,[[-2160,-300],[-2240,-326],[-2306,-404],[-2392,-436],[-2446,-372],[-2402,-292],[-2426,-206],[-2504,-176],[-2592,-206],[-2652,-262],[-2690,-310]]),
 curve('jichang','機場路',14,48,[[-2950,-640],[-2962,-740],[-2960,-860],[-3002,-980],[-3104,-1058],[-3240,-1082],[-3380,-1050],[-3500,-980],[-3592,-884],[-3704,-822],[-3830,-828],[-3950,-788],[-4060,-700]]),
 curve('shatian2','沙田北路',14,38,[[-4060,-520],[-4074,-612],[-4060,-700]]),
 curve('binhai1','濱海公路',14,48,[[-4060,-700],[-4180,-684],[-4330,-700]]),
 curve('binhai2','濱海公路',14,48,[[-4330,-700],[-4372,-790],[-4444,-870],[-4540,-928],[-4622,-1000],[-4650,-1080]]),
 curve('linhai','臨海路',16,42,[[-4560,560],[-4550,640],[-4492,706],[-4408,724],[-4330,700]])
];
// Centripetal Catmull-Rom, cut into even steps so that lanes, kerbs and lamps can follow it.
export function spline(c,step=20){const P=[{x:2*c[0].x-c[1].x,z:2*c[0].z-c[1].z},...c,{x:2*c.at(-1).x-c.at(-2).x,z:2*c.at(-1).z-c.at(-2).z}],dense=[];
 for(let i=1;i<P.length-2;i++){const p=P.slice(i-1,i+3),t=[0];for(let k=1;k<4;k++)t.push(t[k-1]+Math.sqrt(Math.max(1e-6,Math.hypot(p[k].x-p[k-1].x,p[k].z-p[k-1].z))));const mix=(a,b,ta,tb,u)=>({x:(a.x*(tb-u)+b.x*(u-ta))/(tb-ta),z:(a.z*(tb-u)+b.z*(u-ta))/(tb-ta)});
  for(let k=0;k<24;k++){const u=t[1]+(t[2]-t[1])*k/24,a=mix(p[0],p[1],t[0],t[1],u),b=mix(p[1],p[2],t[1],t[2],u),d=mix(p[2],p[3],t[2],t[3],u);dense.push(mix(mix(a,b,t[0],t[2],u),mix(b,d,t[1],t[3],u),t[1],t[2],u))}}
 dense.push({...c.at(-1)});const L=[0];for(let i=1;i<dense.length;i++)L.push(L[i-1]+Math.hypot(dense[i].x-dense[i-1].x,dense[i].z-dense[i-1].z));const total=L.at(-1),n=Math.max(2,Math.round(total/step)),out=[];
 for(let k=0,j=0;k<=n;k++){const s=total*k/n;while(j<L.length-2&&L[j+1]<s)j++;const f=(s-L[j])/Math.max(1e-6,L[j+1]-L[j]);out.push({x:dense[j].x+(dense[j+1].x-dense[j].x)*f,z:dense[j].z+(dense[j+1].z-dense[j].z)*f})}
 out[0]={...c[0]};out[n]={...c.at(-1)};return{points:out,length:total}}
export const WEST_PATHS=RAW.map(r=>{const s=spline(r.control,r.width<12?13:18);return{...r,...s}});
// Paved areas beside the roads.
export const PADS=[
 {id:'runway',x:-3180,z:-700,w:44,d:570,kind:'asphalt'},{id:'apron',x:-3070,z:-720,w:176,d:210,kind:'concrete'},{id:'apronlink',x:-2972,z:-740,w:24,d:18,kind:'asphalt'},
 {id:'view',x:-2644,z:-322,w:62,d:50,kind:'concrete'},{id:'quay',x:-4635,z:192,w:128,d:772,kind:'concrete'},{id:'wetpark',x:-4672,z:-1088,w:70,d:44,kind:'asphalt'},
 {id:'pier1',x:-4745,z:-228,w:96,d:7,kind:'pier'},{id:'pier2',x:-4745,z:-204,w:96,d:7,kind:'pier'},{id:'boardwalk',x:-4795,z:-1040,w:204,d:4.4,kind:'pier'}
];
export const onPad=(x,z,pad=0)=>PADS.find(p=>Math.abs(x-p.x)<=p.w/2+pad&&Math.abs(z-p.z)<=p.d/2+pad)||null;
const CELL=40,cells=new Map();for(const r of WEST_PATHS)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],m=r.width/2+8,s={r,i,a,b,l:Math.hypot(b.x-a.x,b.z-a.z)};for(let x=Math.floor((Math.min(a.x,b.x)-m)/CELL);x<=Math.floor((Math.max(a.x,b.x)+m)/CELL);x++)for(let z=Math.floor((Math.min(a.z,b.z)-m)/CELL);z<=Math.floor((Math.max(a.z,b.z)+m)/CELL);z++){const k=x+':'+z;(cells.get(k)||cells.set(k,[]).get(k)).push(s)}}
// Nearest curve under a point: distance to its centre line, and the direction it runs.
export function pathAt(x,z,extra=0){if(x>-1930||x<-4700)return null;let best=null;for(const s of cells.get(Math.floor(x/CELL)+':'+Math.floor(z/CELL))||[]){const ux=(s.b.x-s.a.x)/s.l,uz=(s.b.z-s.a.z)/s.l,t=Math.max(0,Math.min(s.l,(x-s.a.x)*ux+(z-s.a.z)*uz)),d=Math.hypot(x-s.a.x-ux*t,z-s.a.z-uz*t);if(d<=s.r.width/2+extra&&(!best||d<best.d))best={d,road:s.r,i:s.i,yaw:Math.atan2(ux,uz)}}return best}
// Plots left to grass between the fields; the same rule is used by the ground shader.
export const fallow=(x,z)=>{const a=Math.floor(x/84),b=Math.floor(z/58);return((a*3+b*5)%7+7)%7<2};
export const pathClear=(x,z,gap)=>!pathAt(x,z,Math.min(8,gap));
// Water you can float on. Piers and the boardwalk stand above it.
export function waterAt(x,z){if(!(x<-4640&&z>-1150&&z<900))return islandWater(x,z);if(x>SHORE)return false;if(onPad(x,z))return false;return x<SHORE-(beach(z)>.5?58:3)}
export const PIER=1.72;
const spot=(id,name,x,z,modelX,modelZ,w,d,kind,desc,story,food=null)=>({id,name,x,z,modelX,modelZ,w,d,kind,desc,story,food,city:true,west:true});
export const WEST_LANDMARKS=[
 spot('chapel','東海教堂',-2055,84,-2055,-22,176,196,'cityChapel','草地上一座合掌的屋頂。','四面牆彎著靠在一起，中間留一道天光。阿夜小時候以為那是一艘翻過來的船。'),
 spot('lookout','望高寮',-2676,-322,-2632,-322,38,48,'cityLookout','整個臺中盆地的燈都在腳下。','老葉說，跑夜車的人心情不好就來這裡。看久了會發現，沒有一盞燈是多餘的。','烤玉米'),
 spot('airfield','大肚山機場',-2994,-700,-3010,-606,30,70,'cityAirfield','山頂上的小機場，跑道直直指向海。','白天飛觀光，晚上飛什麼沒有人問。停機坪那架直升機的鑰匙，據說從來沒拔過。'),
 spot('port','臺中港',-4582,190,-4635,192,120,760,'cityPort','貨櫃疊成城牆，吊車整夜不關燈。','小蔓的唱片都是從這裡進來的。她說港口的聲音不用混音，本來就是一張專輯。'),
 spot('fishing','梧棲漁港',-4690,-216,-4640,-250,110,60,'cityFishing','漁船排成一排，早上三點開始叫賣。','船老大只認兩種人：會殺價的，和會搬冰塊的。','現撈海鮮'),
 spot('wetland','高美濕地',-4690,-1040,-4700,-1112,60,44,'cityWetland','木棧道一直走進海裡，風車在旁邊轉。','退潮的時候，整片天空會掉到地上。會計說，她那天就是在這裡決定回來的。')
];
const zone=(id,name,en,bounds,theme,ambient,pedestrianDensity=.5,trafficDensity=.65)=>({id,name,en,bounds,theme,ambient,lighting:'#ffdcaa',pedestrianDensity,trafficDensity});
export const WEST_ZONES=[
 zone('chapel','西屯 · 東海','TUNGHAI',[-2160,-1950,-150,100],'green','nature'),zone('fuke','西屯 · 福科路','FUKE ROAD',[-2290,-1690,-500,470],'commercial','avenue'),
 zone('airfield','大肚山機場','DADU AIRFIELD',[-3300,-2950,-1020,-400],'modern','nature',.2),zone('lookout','大肚山 · 望高寮','WANGGAOLIAO',[-2800,-2560,-460,-180],'park','nature',.3),
 zone('hill','大肚山','DADU HILL',[-4000,-2200,-1150,900],'green','nature',.2,.8),
 zone('wetland','清水 · 高美濕地','GAOMEI WETLAND',[-5350,-4440,-1150,-560],'green','sea',.4,.5),zone('fishing','梧棲漁港','WUQI HARBOUR',[-5350,-4571,-560,-190],'market','sea',.8),
 zone('port','臺中港','PORT OF TAICHUNG',[-5350,-4571,-190,900],'modern','sea',.2,.7),zone('shalu','沙鹿 · 沙田路','SHALU',[-4330,-3990,-560,900],'old','city',.7),zone('coast','梧棲 · 臨港路','WUQI',[-4571,-3990,-1150,900],'commercial','avenue',.5)
];
export const westZoneAt=(x,z)=>x>-1720?null:WEST_ZONES.find(a=>x>=a.bounds[0]&&x<=a.bounds[1]&&z>=a.bounds[2]&&z<=a.bounds[3])||WEST_ZONES[4];
export const WEST_SIGNS=['山頂咖啡','工業區便當','海風茶舖','沙田米糕','港邊快炒','漁會直賣','貨櫃汽修','鎮南五金','肉圓老店','西濱機車行','燈塔旅社','風車冰店'];
export const WEST_SPAWNS=[{id:'fuke',x:-1937,z:60,yaw:0},{id:'lookout',x:-2660,z:-322,yaw:Math.PI/2},{id:'airfield',x:-3000,z:-740,yaw:-Math.PI/2},{id:'shalu',x:-4046,z:60,yaw:0},{id:'port',x:-4585,z:190,yaw:-Math.PI/2},{id:'fishing',x:-4680,z:-216,yaw:-Math.PI/2},{id:'wetland',x:-4672,z:-1070,yaw:-Math.PI/2}];

// Sea, lakes and rivers beyond the harbour. Bridges and town streets stay dry; the list of dry places is filled in by the road data.
export const dry=[];
export function islandWater(x,z){if(x>-4640&&x<98&&z>-1150&&z<900)return false;const h=rise(x,z);if(h<-.95)return!dry.some(f=>f(x,z));return wetness(x,z)>.5&&!dry.some(f=>f(x,z))}
