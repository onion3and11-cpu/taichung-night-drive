// Finds open ground for each county's activity, near the place it belongs to. Writes dist/data/spots.mjs.
import fs from 'node:fs';
import {STREET_CONFIG as CONFIG} from '../../dist/data/street.mjs';
import {createRegionalLayout} from '../../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../../dist/world/WorldManager.mjs';
import {fits,distance} from '../../dist/core.mjs';
import {TOWNS} from '../../dist/data/geo.mjs';
import {SIGHTS,sightById,LANES} from '../../dist/data/sights.mjs';
import {ROUTES} from '../../dist/data/routes.mjs';
import {DESKS} from '../../dist/data/desks.mjs';
import {layTown,sightBoxes} from '../../dist/world/TownLayout.mjs';
import {railBoxes} from '../../dist/transit/RailView.mjs';
import {waterAt} from '../../dist/data/west.mjs';
import {DECKS} from '../../dist/data/decks.mjs';
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds);
const add=(type,p)=>{const cx=Math.floor(p.x/64),cz=Math.floor(p.z/64),id=cx+':'+cz;if(!layout.chunks.has(id))layout.chunks.set(id,{id,x:cx*64+32,z:cz*64+32,buildings:[],props:[]});const c=layout.chunks.get(id);(c[type]||(c[type]=[])).push(p)};
for(const t of TOWNS){const run=layTown(t,layout,boxes,add);while(!run.next().done);}boxes.insert(railBoxes());boxes.insert(SIGHTS.filter(s=>s.pad).flatMap(sightBoxes));boxes.water=waterAt;
const s=id=>({x:sightById[id].x,z:sightById[id].z}),t=id=>{const q=TOWNS.find(t=>t.id===id);return{x:q.x,z:q.z}};
const NEAR={taichung:{x:-1000,z:112},taipei:s('memorial'),newtaipei:s('lanterns'),keelung:s('harbourrow'),taoyuan:t('taoyuan'),hsinchucity:s('chenghuang'),hsinchu:s('yimin'),miaoli:s('brokenbridge'),changhua:s('tianhou'),nantou:s('sunmoon'),yunlin:s('chaotian'),chiayicity:s('woodtown'),chiayi:s('foresttrain'),tainan:s('anping'),kaohsiung:s('pier2'),pingtung:s('eluanbi'),yilan:s('lanyang'),hualien:s('taroko'),taitung:s('balloons'),penghu:s('heartweir'),kinmen:s('juguang'),lienchiang:s('mazu')};
const roads=[...CONFIG.roads,...TOWNS.flatMap(t=>t.roads)],paths=[...ROUTES,...LANES,...(CONFIG.paths||[])];
const onRoad=(x,z,m)=>roads.some(r=>{const a=r.axis==='x'?x:z,b=r.axis==='x'?z:x;return a>r.start-m&&a<r.end+m&&Math.abs(b-r.fixed)<r.width/2+m})||paths.some(r=>r.points.some((p,i)=>{const q=r.points[i+1];if(!q||Math.abs(p.x-x)>60||Math.abs(p.z-z)>60)return false;const dx=q.x-p.x,dz=q.z-p.z,L=dx*dx+dz*dz||1,k=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/L));return Math.hypot(p.x+dx*k-x,p.z+dz*k-z)<(r.width||7)/2+m}));
const clear=(x,z,r)=>{for(let a=0;a<16;a++)for(const k of [0,.45,1])if(waterAt(x+Math.sin(a*.3927)*r*k,z+Math.cos(a*.3927)*r*k)||!fits(x+Math.sin(a*.3927)*r*k,z+Math.cos(a*.3927)*r*k,0,'foot',boxes))return false;return ![...boxes.query(x,z,r)].some(b=>b.solid!==false&&Math.abs(b.x-x)<b.w/2+r&&Math.abs(b.z-z)<b.d/2+r)&&!DECKS.under(x,z,r)};
const out={};for(const[id,b]of Object.entries(NEAR)){let best=null;for(const r of [5,4.2,3.4,2.7]){for(let d=6;d<150&&!best;d+=2.5)for(let i=0;i<24;i++){const x=b.x+Math.sin(i*.2618)*d,z=b.z+Math.cos(i*.2618)*d;if(SIGHTS.some(q=>distance(q,{x,z})<5.5)||DESKS.some(q=>distance(q,{x,z})<7)||onRoad(x,z,r-1.4)||!clear(x,z,r))continue;best={x:Math.round(x*10)/10,z:Math.round(z*10)/10,r,d};break}if(best)break}
 // The stall stands with its back away from the nearest road, so people arrive at the front.
 if(best){let e=1e9,q=null;for(let a=0;a<48;a++)for(let k=3;k<60;k+=2){const x=best.x+Math.sin(a*.1309)*k,z=best.z+Math.cos(a*.1309)*k;if(k<e&&onRoad(x,z,0)){e=k;q=a*.1309}}best.yaw=Math.round((q??0)*100)/100}
 out[id]=best;console.log(id,JSON.stringify(best))}
fs.writeFileSync(new URL('../../dist/data/spots.mjs',import.meta.url),'// Written by tools/roads/counties.mjs. Open ground for the county activities; yaw is the way the stall faces.\nexport const SPOTS='+JSON.stringify(Object.fromEntries(Object.entries(out).map(([k,v])=>[k,v&&{x:v.x,z:v.z,yaw:v.yaw,r:v.r}])))+';\n');
