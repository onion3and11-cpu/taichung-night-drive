// One island. Taichung keeps its old coordinates; every other town, road and railway is joined to it by land.
import {DOCKS,dockAt} from './docks.mjs';
import {GREATER_CONFIG as DISTRICT_CONFIG,CITY_SIGNS,GREATER_ROADS} from './greater.mjs';
import {WEST_SIGNS,WEST_ROADS,WEST_PATHS,WEST_LANDMARKS,WEST_BOUNDS,waterAt,dry} from './west.mjs';
import {TOWNS,ISLES} from './geo.mjs';
import {ROUTES,LINES,routeAt} from './routes.mjs';
import {SIGHTS,LANES,laneAt,fieldGate} from './sights.mjs';
import {VENUES,OUTSIDE_NOTE} from './venues.mjs';
import {HAVENS} from './havens.mjs';
import {rise,coverAt} from './land.mjs';
export const ISLAND_BOUNDS={minX:-11400,maxX:11400,minZ:-9500,maxZ:17900};
export const TOWN_ROADS=TOWNS.flatMap(t=>t.roads);
export const townAt=(x,z,pad=0)=>{for(const t of TOWNS){const b=t.bounds;if(x>=b.minX-pad&&x<=b.maxX+pad&&z>=b.minZ-pad&&z<=b.maxZ+pad)return t}return null};
export const inTaichung=(x,z)=>x>-5350&&x<98&&z>-1150&&z<900;
dry.push((x,z)=>!!(dockAt(x,z)||townAt(x,z)||routeAt(x,z,1.5)||laneAt(x,z,1)||SIGHTS.some(s=>s.deck&&Math.abs(z-s.modelZ)<s.deck.w/2&&Math.abs(x-s.modelX-s.deck.x)<s.deck.len/2)));
// ---- where am I
const COUNTY_ZONES={'t2a':'關渡','t2b':'北海岸','t2c':'東北角海岸','t9c':'蘇花公路','t9e':'花東縱谷','t9f':'花東縱谷','t11a':'東海岸','t9g':'南迴公路','t26a':'屏鵝公路','t26b':'恆春半島','t26c':'恆春半島','t200':'恆春半島','t8a':'太魯閣峽谷','t14a':'合歡山','t18':'阿里山公路','t21b':'新中橫','t20':'南橫公路','n5':'雪山山脈','t9b':'北宜公路','t61a':'西濱','t61b':'西濱','t61c':'西濱','t61d':'西濱','t88':'高屏平原','t65':'新店溪口','ph':'菊島','km':'金門','gi':'綠島'};
const zones=new Map(),mk=(id,name,en,theme,ambient,pedestrianDensity,trafficDensity)=>{if(!zones.has(id))zones.set(id,{id,name,en,theme,ambient,lighting:'#ffdda9',pedestrianDensity,trafficDensity,wild:!id.startsWith('town-')});return zones.get(id)};
const nearestTown=(x,z)=>{let d=1e9,b=TOWNS[0];for(const t of TOWNS){const e=Math.hypot(t.x-x,t.z-z);if(e<d){d=e;b=t}}return b};
const isleAt=(x,z)=>ISLES.find(o=>Math.hypot(x-o.x,(z-o.z)/o.k)<o.r*1.15);
export function islandZone(x,z){if(inTaichung(x,z)){if(x>-1900&&(z<-505||z>318)){const r=routeAt(x,z,40);return r?mk('road-'+r.id,'臺中市 · '+r.name,'ON THE ROAD','green','nature',.06,.7):z<0?mk('beitun','臺中市 · 北屯','BEITUN','green','nature',.08,.4):x<-1000?mk('nantun','臺中市 · 南屯','NANTUN','green','nature',.08,.4):mk('southside','臺中市 · 南區','SOUTH DISTRICT','green','nature',.08,.4)}return DISTRICT_CONFIG.zoneAt(x,z)}
 const t=townAt(x,z,8);if(t)return mk('town-'+t.id,t.county.slice(0,3)===t.name+'市'||t.county===t.name+'縣'?t.county:t.county+' · '+t.name,t.en,t.small?'old':t.tall>.2?'modern':'commercial',t.small?'nature':'city',t.small?.45:.7,t.small?.4:.75);
 const i=isleAt(x,z);if(i)return mk('isle-'+i.id,i.name,'OFFSHORE ISLAND','green','nature',.1,.2);
 const r=routeAt(x,z,70);if(r)return mk('road-'+r.id,(COUNTY_ZONES[r.id]&&COUNTY_ZONES[r.id]!==r.name?COUNTY_ZONES[r.id]+' · ':'')+r.name,'ON THE ROAD','green','nature',.06,.7);
 const h=rise(x,z);if(h<-.8)return mk('sea','臺灣海域','OPEN SEA','green','nature',0,0);
 const n=nearestTown(x,z),c=coverAt(x,z);return mk('wild-'+n.id+(h>110?'-m':''),n.county+(h>150?' · 高山':h>40?' · 山區':c===10?' · 魚塭':c===6?' · 海邊':' · 郊外'),'COUNTRYSIDE','green','nature',.05,.3)}
export const countyAt=(x,z)=>inTaichung(x,z)?'臺中市':nearestTown(x,z).county;
// ---- stations: one street entrance per stop, beside the track
const crossing=(roads,r,t,pad)=>roads.some(o=>o.axis!==r.axis&&Math.abs(o.fixed-t)<o.width/2+o.sidewalk+pad&&r.fixed>=o.start-8&&r.fixed<=o.end+8);
// An entrance on the pavement of a street, clear of its crossings, as near as possible to the platform.
function pavement(roads,s,taken){let best=null;for(const r of roads){const X=r.axis==='x',t0=X?s.x:s.z,o=(X?s.z:s.x)-r.fixed;for(const d of [0,14,-14,28,-28,42,-42,56,-56,70,-70]){const t=t0+d;if(t<r.start+14||t>r.end-14||crossing(roads,r,t,9))continue;const side=o<-1?-1:1,off=side*(r.width/2+r.sidewalk+4.6),q=X?{x:t,z:r.fixed+off,yaw:side>0?Math.PI:0}:{x:r.fixed+off,z:t,yaw:side>0?-Math.PI/2:Math.PI/2};if(taken.some(k=>Math.hypot(k.x-q.x,k.z-q.z)<16))continue;const c=Math.hypot(q.x-s.x,q.z-s.z);if(!best||c<best.c)best={c,q}}}return best?.q}
const gates=[];
export const TRANSIT_STATIONS=LINES.flatMap(l=>l.stops.map(s=>{const t=townAt(s.x,s.z,60),city=s.x>-1720&&s.x<98&&s.z>-496&&s.z<310,roads=city?GREATER_ROADS.filter(r=>!r.west):t&&(s.under||townAt(s.x,s.z))?t.roads:null;
  let gate=l.id==='tra'&&s.key==='taichung'?{x:33.2,z:155,yaw:Math.PI/2}:roads&&pavement(roads,s,gates),street=!!gate;
  gate||=fieldGate(l,s);
  gates.push(gate);const entry={x:gate.x+Math.sin(gate.yaw)*5.6,z:gate.z+Math.cos(gate.yaw)*5.6,yaw:gate.yaw};
  return{id:s.id,key:s.key,name:s.name,en:l.en,line:l.id,order:s.order,s:s.s,code:l.id==='hsr'?'高鐵':l.id==='tra'?'臺鐵':'捷運',color:l.color,region:'central',town:s.town,under:s.under,x:s.x,z:s.z,yaw:s.yaw,gate,entry,onStreet:street,desc:l.name+(s.under?' · 地下月台':' · 高架月台')}}));
// Two stops of different lines close enough to walk between.
export const TRANSFER_PAIRS=[];for(const a of TRANSIT_STATIONS)for(const b of TRANSIT_STATIONS)if(a.id<b.id&&a.line!==b.line&&Math.hypot(a.entry.x-b.entry.x,a.entry.z-b.entry.z)<(a.name.slice(-2)===b.name.slice(-2)||a.town===b.town?430:200))TRANSFER_PAIRS.push([a.id,b.id]);
export const GATE_LOTS=TRANSIT_STATIONS.map(s=>({x:s.gate.x+Math.sin(s.gate.yaw)*1.5,z:s.gate.z+Math.cos(s.gate.yaw)*1.5,w:Math.abs(Math.cos(s.gate.yaw))>.5?8:13,d:Math.abs(Math.cos(s.gate.yaw))>.5?13:8,gap:1}));
// Ground the viaducts stand on; houses keep off it.
export const RAIL_STRIPS=LINES.flatMap(l=>l.points.filter(p=>p.y>-7).map(p=>({x:p.x,z:p.z,w:14,d:14,gap:2,rail:true}))).concat(LINES.flatMap(l=>l.stops.filter(s=>!s.under).map(s=>{const L=l.car==='hsr'?146:l.car==='tra'?112:70,W=l.car==='hsr'?37:22;return{x:s.x,z:s.z,w:s.dir==='x'?L:W,d:s.dir==='x'?W:L,gap:1,rail:true,station:true}})));
const strips=new Map();for(const s of RAIL_STRIPS)for(let i=Math.floor((s.x-s.w/2)/96);i<=Math.floor((s.x+s.w/2)/96);i++)for(let j=Math.floor((s.z-s.d/2)/96);j<=Math.floor((s.z+s.d/2)/96);j++){const k=i+':'+j;(strips.get(k)||strips.set(k,[]).get(k)).push(s)}
export const underRail=(x,z,pad=0)=>(strips.get(Math.floor(x/96)+':'+Math.floor(z/96))||[]).some(s=>Math.abs(x-s.x)<s.w/2+pad&&Math.abs(z-s.z)<s.d/2+pad);
export const railIn=b=>RAIL_STRIPS.filter(s=>s.x+s.w/2>b.minX&&s.x-s.w/2<b.maxX&&s.z+s.d/2>b.minZ&&s.z-s.d/2<b.maxZ);
// ---- signs. Taichung keeps its own sheet; the island's names share a second one.
export const REGION_SIGNS=[...CITY_SIGNS,...WEST_SIGNS,...new Set([...WEST_ROADS,...WEST_PATHS,...WEST_LANDMARKS].map(r=>r.name)),'往臺中市區','往臺中港','往機場','← 高美濕地','貨櫃','出口 →','炭火香腸','臺灣大道二段','公益路','雙十路','育才街','三民路三段','五權路','精武路','健行路','英才路','美村路','惠來路','河南路','西屯路','福星路','文華路','臺灣大道','臺中公園','秋紅谷','七期','站前路','民生街','轉乘臺鐵 →','高架月台','地面月台','車站服務入口','城市交通 · 請握穩扶手','豐原','彰化','站前補給行','金香米糕','鐵道咖啡'];
export const ISLAND_SIGNS=[...new Set([...TOWNS.flatMap(t=>[...t.signs,t.name,t.county]),...TOWN_ROADS.map(r=>r.name),...ROUTES.map(r=>r.name),...TRANSIT_STATIONS.map(s=>s.name),...LINES.map(l=>l.name),...SIGHTS.map(s=>s.name),...DOCKS.map(d=>d.name),'路邊補給行','雪山隧道','隧道 開頭燈','高鐵','臺鐵','捷運','入口','往站廳','往月台','樓梯未開放','改裝廠','軍車展示',...VENUES.map(v=>v.name),'入口','免費入場 全天開放',OUTSIDE_NOTE,'夜路','手邊的東西','島上的天氣','展覽中',...HAVENS.map(h=>h.name)])];
const roads=[...GREATER_ROADS,...TOWN_ROADS],paths=[...WEST_PATHS,...ROUTES];
export const REGIONS=[{id:'central',name:'臺灣',en:'TAIWAN',bounds:ISLAND_BOUNDS,areas:DISTRICT_CONFIG.areas,cityBounds:DISTRICT_CONFIG.cityBounds,roads,paths,pads:DISTRICT_CONFIG.pads,landmarks:[...DISTRICT_CONFIG.landmarks,...SIGHTS]}];
export const regionAt=()=>REGIONS[0];
export const roadsNear=(x,z,pad=30)=>{if(inTaichung(x,z)||x>-5380&&x<130&&z>-1180&&z<930)return GREATER_ROADS;const t=townAt(x,z,pad);return t?t.roads:[]};
export const REGIONAL_CONFIG={...DISTRICT_CONFIG,id:'island-v1',regions:REGIONS,regionAt,unlimitedSprint:true,bounds:ISLAND_BOUNDS,roads,paths,drives:LANES.filter(l=>!l.runway&&!l.turn&&!l.yard),home:DISTRICT_CONFIG,
 landmarks:REGIONS[0].landmarks,safeSpawns:[...DISTRICT_CONFIG.safeSpawns,...TRANSIT_STATIONS.map(s=>({id:s.id,...s.entry}))],
 zoneAt:islandZone,waterAt,roadTest:p=>inTaichung(p.x,p.z)&&DISTRICT_CONFIG.roadTest(p)||!!routeAt(p.x,p.z)||!!laneAt(p.x,p.z)||(townAt(p.x,p.z)?.roads||[]).some(r=>p[r.axis]>=r.start&&p[r.axis]<=r.end&&Math.abs(p[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2),
 transitStations:TRANSIT_STATIONS,transitLines:LINES,transferPairs:TRANSFER_PAIRS,parkedVehicles:[]};
