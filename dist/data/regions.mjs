import {GREATER_CONFIG as DISTRICT_CONFIG,CITY_SIGNS} from './greater.mjs';
import {WEST_SIGNS,WEST_ROADS,WEST_PATHS,WEST_LANDMARKS} from './west.mjs';
import {METRO_LINE,METRO_STATIONS} from './metro.mjs';

// Disconnected, compressed station districts. Coordinates are game space, not geography.
const specs=[
 {id:'fengyuan',name:'豐原',en:'FENGYUAN',offset:2400,theme:'old',accent:'#c49d68',poi:'廟東食街',desc:'廟口屋簷、小吃攤與窄街騎樓。',food:'廟口米食'},
 {id:'wuri',name:'新烏日',en:'XINWURI / WURI',offset:4800,theme:'modern',accent:'#7f9d98',poi:'轉乘廣場',desc:'三鐵轉乘意象、白色雨棚與寬闊站前空間。',food:'站前便當'},
 {id:'changhua',name:'彰化',en:'CHANGHUA',offset:7200,theme:'old',accent:'#799185',poi:'扇形車庫展望區',desc:'扇形軌道、轉車臺與鐵道街屋。',food:'彰化肉圓'}
];
export const REGIONAL_DISTRICTS=specs.map(s=>{
 const x=s.offset,bounds={minX:x-220,maxX:x+220,minZ:-155,maxZ:205};
 const roads=[
  {id:s.id+'-front',name:'站前路',axis:'x',fixed:35,start:x-205,end:x+205,width:20,sidewalk:4,lanes:2,type:'street',speed:26},
  {id:s.id+'-market',name:s.id==='fengyuan'?'廟口街':'民生街',axis:'x',fixed:-80,start:x-205,end:x+205,width:16,sidewalk:3.6,lanes:2,type:'street',speed:24},
  ...[-110,110].map((dx,i)=>({id:s.id+'-link'+i,name:i?'東站街':'西站街',axis:'z',fixed:x+dx,start:-140,end:185,width:14,sidewalk:3.6,lanes:2,type:'street',speed:24}))
 ];
 const landmarks=[{id:s.id+'-station',region:s.id,name:s.name+'車站',x:x-12,z:72,modelX:x,modelZ:110,w:100,d:30,kind:'regionalStation',variant:s.id,accent:s.accent,desc:s.desc,story:s.name+'站前的遊戲化街區。'+s.desc+'可走入街道、騎車探索，或回到火車入口前往其他區域。',food:null},
 {id:s.id+'-poi',region:s.id,name:s.poi,x:x+162,z:78,modelX:x+162,modelZ:123,w:76,d:76,kind:'regionalPOI',variant:s.id,accent:s.accent,desc:s.desc,food:s.food,story:s.id==='changhua'?'以彰化鐵道文化為靈感的展望區：十二道放射軌道圍繞轉車臺。遊戲場景經過縮小與重新配置。':s.id==='fengyuan'?'豐原廟東的小吃與廟口生活是這段街道的靈感。招牌與店家採原創設計。':'以新烏日的轉乘空間為靈感，保留雨棚、廣場與行人通道。這裡提供遊戲內火車旅行；未模擬真實高鐵班次。'}];
 return{...s,bounds,roads,landmarks,zone:{id:s.id,name:(s.id==='changhua'?'彰化縣 · ':s.id==='wuri'?'烏日區 · ':'豐原區 · ')+s.poi,en:s.en,theme:s.theme,ambient:'rail',trafficDensity:.65,lighting:'#ffdda9'},safeSpawns:[{id:s.id,x:x+2.5,z:72,yaw:Math.PI/2}],plaza:{x,z:92,w:166,d:86}};
});
// Compact forecourts only: each Green Line station has an exit and a way back.
export const METRO_DISTRICTS=METRO_STATIONS.filter(s=>s.key!=='hsr').map(s=>{
 const x=s.x,bounds={minX:x-95,maxX:x+95,minZ:-20,maxZ:155},id=s.region;
 const roads=[{id:id+'-front',name:'站前路',axis:'x',fixed:35,start:x-82,end:x+82,width:16,sidewalk:4,lanes:2,type:'street',speed:22}];
 const landmarks=[{id:id+'-station',region:id,name:s.name,x:x-12,z:72,modelX:x,modelZ:102,w:76,d:22,kind:'metroStation',variant:id,station:s,accent:'#8bb76b',desc:s.desc,story:s.name+'是捷運綠線第 '+(s.order+1)+' 站。'+s.desc+'。本站前廣場經遊戲化縮小；街道不代表完整行政區。'}];
 return{id,name:s.name,en:s.en,offset:x,bounds,roads,landmarks,station:s,compact:true,plaza:{x,z:83,w:130,d:64},zone:{id,name:s.district+' · '+s.name,en:s.en,theme:'modern',ambient:'rail',trafficDensity:.3,lighting:'#ffdda9'},safeSpawns:[{id,...s.entry}]};
});
export const REGIONS=[{id:'central',name:'臺中',en:'TAICHUNG / CENTRAL',bounds:DISTRICT_CONFIG.bounds,areas:DISTRICT_CONFIG.areas,cityBounds:DISTRICT_CONFIG.cityBounds,roads:DISTRICT_CONFIG.roads,paths:DISTRICT_CONFIG.paths,pads:DISTRICT_CONFIG.pads,landmarks:DISTRICT_CONFIG.landmarks},...REGIONAL_DISTRICTS,...METRO_DISTRICTS];
export const regionAt=(x,z)=>REGIONS.find(r=>x>=r.bounds.minX&&x<=r.bounds.maxX&&z>=r.bounds.minZ&&z<=r.bounds.maxZ)||null;
export const RAIL_LINE={id:'regional',name:'臺鐵山線（節選站）',en:'TRA / SELECTED STOPS',color:'#d9b87c',fare:0};
const railSpecs=[
 {id:'rail-fengyuan',region:'fengyuan',name:'豐原',x:2400,z:72},
 ...['songzhu'].map(key=>{const s=METRO_STATIONS.find(s=>s.key===key);return{id:'rail-'+key,region:s.region,name:s.name,x:s.x+22,z:72,transfer:s.id}}),
 {id:'rail-taichung',region:'central',name:'臺中',x:35.5,z:155,desc:'臺中車站沒有營運中的捷運，請搭臺鐵至松竹、大慶或新烏日轉乘。'},
 ...['daqing'].map(key=>{const s=METRO_STATIONS.find(s=>s.key===key);return{id:'rail-'+key,region:s.region,name:s.name,x:s.x+22,z:72,transfer:s.id}}),
 {id:'rail-wuri',region:'wuri',name:'新烏日',x:4800,z:72,transfer:'green-hsr'},
 {id:'rail-changhua',region:'changhua',name:'彰化',x:7200,z:72}
];
export const RAIL_STATIONS=railSpecs.map((s,order)=>({...s,order,code:'臺鐵',en:'TRA '+s.name,line:'regional',desc:s.desc||(s.transfer?'轉乘捷運'+METRO_STATIONS.find(m=>m.id===s.transfer).name:'臺鐵山線節選站 · 可返回臺中'),entry:{x:s.x+2.5,z:s.z,yaw:Math.PI/2}}));
export const TRANSIT_STATIONS=[...METRO_STATIONS,...RAIL_STATIONS];
export const TRANSFER_PAIRS=METRO_STATIONS.filter(s=>s.transfer).map(s=>[s.id,s.transfer]);
export const REGION_SIGNS=[...CITY_SIGNS,...WEST_SIGNS,...new Set([...WEST_ROADS,...WEST_PATHS,...WEST_LANDMARKS].map(r=>r.name)),'往臺中市區','往臺中港','往機場','← 高美濕地','貨櫃','出口 →','炭火香腸','臺灣大道二段','公益路','雙十路','育才街','三民路三段','五權路','精武路','健行路','英才路','美村路','惠來路','河南路','西屯路','福星路','文華路','臺灣大道','臺中公園','秋紅谷','七期','站前路','民生街','廟口街','東站街','西站街','臺鐵 · 進站搭乘','捷運 · 綠線','轉乘臺鐵 →','← 轉乘臺鐵','轉乘捷運 →','高架月台','地面月台','車站服務入口','城市交通 · 請握穩扶手','豐原','新烏日','彰化','豐原車站','新烏日車站','彰化車站','廟東食街','轉乘廣場','扇形車庫展望區','站前補給行','廟口茶舖','金香米糕','榕下肉圓','三鐵便當','廟口食堂','鐵道咖啡'];
const roads=REGIONS.flatMap(r=>r.roads);
export const REGIONAL_CONFIG={...DISTRICT_CONFIG,id:'regional-v2',regions:REGIONS,regionAt,unlimitedSprint:true,
 bounds:{minX:DISTRICT_CONFIG.bounds.minX,maxX:Math.max(...REGIONS.map(r=>r.bounds.maxX)),minZ:DISTRICT_CONFIG.bounds.minZ,maxZ:DISTRICT_CONFIG.bounds.maxZ},roads,
 landmarks:REGIONS.flatMap(r=>r.landmarks),safeSpawns:[...DISTRICT_CONFIG.safeSpawns,...REGIONAL_DISTRICTS.flatMap(r=>r.safeSpawns),...METRO_DISTRICTS.flatMap(r=>r.safeSpawns)],
 pedestrianRoutes:[...DISTRICT_CONFIG.pedestrianRoutes,...METRO_DISTRICTS.map(r=>[{x:r.offset-45,z:57},{x:r.offset-45,z:80},{x:r.offset-15,z:80},{x:r.offset-15,z:57}]),...REGIONAL_DISTRICTS.map(r=>[{x:r.offset-45,z:59},{x:r.offset-45,z:82},{x:r.offset-22,z:82},{x:r.offset-22,z:59}])],
 zoneAt:(x,z)=>regionAt(x,z)?.zone||DISTRICT_CONFIG.zoneAt(x,z),
 roadTest:p=>p.x<98&&DISTRICT_CONFIG.roadTest(p)||roads.some(r=>p[r.axis]>=r.start&&p[r.axis]<=r.end&&Math.abs(p[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2),
 transitStations:TRANSIT_STATIONS,transitLines:[RAIL_LINE,METRO_LINE],transferPairs:TRANSFER_PAIRS,
 parkedVehicles:REGIONAL_DISTRICTS.flatMap(r=>[{id:r.id+'-bike',type:'bike',x:r.offset+22,z:57,yaw:Math.PI/2},{id:r.id+'-car',type:'car',x:r.offset+40,z:57,yaw:Math.PI/2}])
};
