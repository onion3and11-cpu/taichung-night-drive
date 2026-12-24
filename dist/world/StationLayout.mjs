import {AMMO_SHOP_SITES} from '../data/shops.mjs';
import {distance,fits,footPathClear} from '../core.mjs';
import {METRO_STATIONS,metroParts} from '../data/metro.mjs';
import {SLICE_BOUNDS,SLICE_ROADS,SLICE_LANDMARKS,FICTIONAL_SIGNS,SLICE_CONFIG} from '../data/stationSlice.mjs';
import {roadPoint} from '../data/roads.mjs';
import {BUILDING_TYPES,ARCADES,buildingColliders,frontage} from './TaiwaneseBuildingKit.mjs';
import {intersects,seeded} from './layout.mjs';
import {buildRoadGraph} from './RoadGraph.mjs';
import {roadMarkings,groundHeight} from './StreetDesign.mjs';
import {lotOf,lotColliders} from './CityLandmarks.mjs';
import {fillBlocks} from './Backstreets.mjs';
import {westLayout,buildable} from './WestLayout.mjs';
import {STORY,GIVERS,GARAGE,SIDE} from '../street/story.mjs';
export const roadFootprint=r=>r.axis==='x'?{x:(r.start+r.end)/2,z:r.fixed,w:r.end-r.start,d:r.width+2*r.sidewalk}:{x:r.fixed,z:(r.start+r.end)/2,w:r.width+2*r.sidewalk,d:r.end-r.start};
// Scooters stand side by side along the kerb of the narrower streets, as they do all over the old town.
const KEEP=[GARAGE,...Object.values(GIVERS),...Object.values(SIDE).map(s=>s.at).filter(Boolean),...STORY.flatMap(m=>m.steps.flatMap(s=>[s.at,s.t==='car'||s.t==='chase'?s:null,...(s.points||[]),...(s.list||[]).map(q=>q.at||q)]))].filter(q=>Number.isFinite(q?.x));
function rows(roads,props,boxes,add,nearIntersection,buildings){for(const r of roads){if(r.width>17)continue;for(const side of [-1,1])for(let t=r.start+24,k=0;t<r.end-24;t+=27,k++){const n=3+(k*7+r.start+(side>0?2:0)&3),span=n*.78,off=side*(r.width/2-.92),at=u=>{const p=roadPoint(r,u);p[r.axis==='x'?'z':'x']+=off;return p},mid=at(t);if((k*5+(side>0?1:0)+Math.abs(r.fixed))%4<1||nearIntersection(r,t-13)||nearIntersection(r,t+13)||nearIntersection(r,t)||KEEP.some(q=>Math.abs(q.x-mid.x)<11&&Math.abs(q.z-mid.z)<11))continue;
  for(let i=0;i<n;i++){const p={...at(t+(i-(n-1)/2)*.78),kind:'scooter',parked:true,yaw:(r.axis==='x'?(side>0?0:Math.PI):(side>0?Math.PI/2:-Math.PI/2))+((i*13+k)%5-2)*.045};props.push(p);add('props',p)}
  boxes.push({...mid,w:r.axis==='x'?span:1.7,d:r.axis==='x'?1.7:span,h:1.15,camera:false,sight:false,layer:'prop'})}}}
export function createStationLayout(config=SLICE_CONFIG){const buildings=[],props=[],boxes=[],chunks=new Map(),rng=seeded(1917),bounds=config.bounds||SLICE_BOUNDS,roads=config.roads||SLICE_ROADS,landmarks=config.landmarks||SLICE_LANDMARKS,plaza={x:51,z:179,w:86,d:118},lots=(config.cityLots||[]).map(lotOf);
 const add=(type,p)=>{const cx=Math.floor(p.x/64),cz=Math.floor(p.z/64),key=cx+':'+cz;if(!chunks.has(key))chunks.set(key,{id:key,x:cx*64+32,z:cz*64+32,buildings:[],props:[]});(chunks.get(key)[type]||(chunks.get(key)[type]=[])).push(p)};
 for(const r of roads)for(const side of [-1,1])for(let t=r.start+10;t<r.end-8;){const width=9+(buildings.length%3)*1.2,depth=14+(buildings.length%2)*2,point=roadPoint(r,t),variant=buildings.length%BUILDING_TYPES.length,setback=r.width/2+r.sidewalk+depth/2+.5;point[r.axis==='x'?'z':'x']+=side*setback;
  const id=buildings.length,v={id,...point,w:r.axis==='x'?width:depth,d:r.axis==='x'?depth:width,h:ARCADES[id%5].height+BUILDING_TYPES[variant].floors*3.05+(id%3)*.18,variant,facing:r.axis==='x'?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2),sign:FICTIONAL_SIGNS[id%FICTIONAL_SIGNS.length]};const pool=config.signPoolFor?.(point.x,point.z);if(pool)v.sign=pool[id%pool.length];if(config.zoneAt&&['seventh','opera','maple'].includes(config.zoneAt(point.x,point.z).id)){v.variant=6+id%4;v.h=ARCADES[id%5].height+(8+id%6)*3.05}t+=width+.8+rng()*.8;
  const edge=config.areas?(r.west?config.areas[1]:config.cityBounds):bounds;if(r.west&&!buildable(v))continue;if(v.x-v.w/2<edge.minX+(r.west?0:5)||v.x+v.w/2>edge.maxX-5||v.z-v.d/2<edge.minZ+4||v.z+v.d/2>edge.maxZ-4||intersects(v,plaza)||(config.strips||[]).some(q=>intersects(v,q,1))||lots.some(q=>intersects(v,q,.2))||buildings.some(b=>intersects(v,b,1))||roads.some(rr=>intersects(v,roadFootprint(rr),.3)))continue;
  buildings.push(v);boxes.push(...buildingColliders(v));add('buildings',v);
 }
 const nearIntersection=(r,t)=>roads.some(other=>other.axis!==r.axis&&other.fixed>=r.start&&other.fixed<=r.end&&r.fixed>=other.start&&r.fixed<=other.end&&Math.abs(t-other.fixed)<other.width/2+6);
 for(const r of roads)for(let t=r.start+12;t<r.end-9;t+=18)for(const side of [-1,1]){if(nearIntersection(r,t))continue;const point=roadPoint(r,t);point[r.axis==='x'?'z':'x']+=side*(r.width/2+.75);const lamp={...point,kind:'lamp',yaw:r.axis==='x'?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2)};props.push(lamp);add('props',lamp);boxes.push({...point,w:.2,d:.2,h:8,camera:false});
  const kinds=['utility','bin','hydrant','planter','bollard','cone','guardrail','busstop'];for(const [offset,kind]of [[5,'tree'],[9,'scooter'],[12,kinds[Math.floor(Math.abs(t)/18)%kinds.length]]]){const p={...point,kind,yaw:r.axis==='x'?Math.PI/2:0};p[r.axis]+=offset;if(nearIntersection(r,p[r.axis])||p[r.axis]>r.end-7)continue;
   const w=kind==='scooter'?(r.axis==='x'?1.8:.65):kind==='tree'?.4:.65,d=kind==='scooter'?(r.axis==='x'?.65:1.8):kind==='tree'?.4:.55,body={x:p.x,z:p.z,w,d,h:kind==='tree'?4.5:1.4,camera:false,layer:'prop'};if(buildings.some(v=>intersects(body,v))||roads.some(rr=>rr!==r&&intersects(body,roadFootprint(rr))))continue;props.push(p);add('props',p);if(['tree','scooter','utility','planter'].includes(kind))boxes.push(body);
  }
 }
 for(const l of config.cityLots||[])boxes.push(...lotColliders(l));
 if(config.cityLots){const zone=(x,z)=>config.zoneAt?.(x,z).id;fillBlocks({bounds:config.cityBounds||bounds,roads,reserved:[{...plaza,gap:0},...lots.map(l=>({...l,gap:3})),{x:49,z:206,w:112,d:92,gap:0},...(config.strips||METRO_STATIONS.map(s=>({x:s.x,z:s.z,w:46,d:46})))],buildings,add,boxes,tall:(x,z)=>({seventh:.42,opera:.3,west:.2,xitun:.13,greenway:.12,maple:.2})[zone(x,z)]||.03});rows(roads,props,boxes,add,nearIntersection,buildings)}
 const station=landmarks[0];boxes.push({x:station.modelX,z:station.modelZ,w:66,d:30,h:16,camera:true});boxes.push({x:49,z:187.5,w:13.4,d:31,h:12,camera:true});for(const dx of [-5.2,5.2])boxes.push({x:49+dx,z:171.4,w:1.25,d:1.3,h:6.3,camera:true});
 for(const dx of [-36,36]){boxes.push({x:station.modelX+dx,z:station.modelZ-32,w:.22,d:.22,h:8,camera:false});boxes.push({x:station.modelX+dx,z:station.modelZ-43,w:.45,d:.45,h:4,camera:false})}
 for(const n of buildRoadGraph(roads).nodes){const h=roads.find(r=>r.axis==='x'&&n.roads.includes(r.id)),v=roads.find(r=>r.axis==='z'&&n.roads.includes(r.id));if(h&&v)for(const s of [-1,1])boxes.push({x:n.x+s*(v.width/2+1.3),z:n.z+s*(h.width/2+1.3),w:.15,d:.15,h:6.4,camera:false})}
 if(config.areas)westLayout({config,roads,lots,buildings,props,boxes,add});
 // Explicit construction boundaries, not a teleporting distance check.
 const joins=(r,t)=>(config.paths||[]).some(p=>[p.points[0],p.points.at(-1)].some(q=>Math.abs(q[r.axis]-t)<3&&q[r.axis==='x'?'z':'x']===r.fixed))||roads.some(o=>o!==r&&o.axis===r.axis&&o.fixed===r.fixed&&(Math.abs(o.start-t)<3||Math.abs(o.end-t)<3));
 if(config.open);else if(config.areas){const c=config.cityBounds,e=config.areas[1];for(const wall of [{x:c.maxX-1,z:(c.minZ+c.maxZ)/2,w:.7,d:c.maxZ-c.minZ},...[c.minZ+1,c.maxZ-1].map(z=>({x:(c.minX+c.maxX)/2,z,w:c.maxX-c.minX,d:.7})),{x:c.minX,z:(c.maxZ+e.maxZ)/2,w:.7,d:e.maxZ-c.maxZ},{x:c.minX,z:(c.minZ+e.minZ)/2,w:.7,d:c.minZ-e.minZ}])boxes.push({...wall,h:2.2,camera:true,layer:'boundary'})}
 else for(const wall of [{x:bounds.minX+1,z:(bounds.minZ+bounds.maxZ)/2,w:.7,d:bounds.maxZ-bounds.minZ},{x:bounds.maxX-1,z:(bounds.minZ+bounds.maxZ)/2,w:.7,d:bounds.maxZ-bounds.minZ},{x:(bounds.minX+bounds.maxX)/2,z:bounds.minZ+1,w:bounds.maxX-bounds.minX-2,d:.7},{x:(bounds.minX+bounds.maxX)/2,z:bounds.maxZ-1,w:bounds.maxX-bounds.minX-2,d:.7}])boxes.push({...wall,h:2.2,camera:true,layer:'boundary'});
 for(const p of roadMarkings(roads).parking.filter(p=>p.road==='taiwan1'&&p.x<-180).filter((_,i)=>i%3===0).slice(0,4)){const prop={...p,kind:'parkedcar'};props.push(prop);add('props',prop);boxes.push({x:p.x,z:p.z,w:4.2,d:1.85,h:1.6,camera:false,layer:'parked-vehicle'})}
 if(!config.open)for(const r of roads)for(const t of [r.start+1,r.end-1]){const p=roadPoint(r,t);if(roads.some(other=>other!==r&&other.axis!==r.axis&&Math.abs(other.fixed-t)<3&&r.fixed>=other.start&&r.fixed<=other.end)||joins(r,r.axis==='x'?(t<(r.start+r.end)/2?r.start:r.end):t<(r.start+r.end)/2?r.start:r.end))continue;boxes.push({...p,w:r.axis==='x'?.6:r.width,d:r.axis==='z'?.6:r.width,h:1.05,camera:true});}
 // Rear platform is closed by its rail rather than exposing an invisible large collider.
 boxes.push({x:49,z:217,w:78,d:.45,h:1.05,camera:true});
 for(const dx of [-33,-22,-11,0,11,22,33])boxes.push({x:49+dx,z:223,w:.6,d:.6,h:11.6,camera:true});
 if(config.metro&&!config.open)for(const station of METRO_STATIONS.filter(s=>s.x>bounds.minX&&s.x<bounds.maxX&&s.z>bounds.minZ&&s.z<bounds.maxZ))boxes.push(...metroParts(station).map(b=>({...b,y:(b.y||0)+groundHeight(station.x,station.z,roads,boxes)})));
 const shops=[],shopBoxes=Object.assign([...boxes],{bounds});
 if(config.ammoShops)for(const site of AMMO_SHOP_SITES){
  const candidates=buildings.filter(v=>!v.shop).map(v=>{const f=frontage(v);return{v,f,x:v.x+f.nx*(f.depth/2-1),z:v.z+f.nz*(f.depth/2-1)}}).filter(s=>distance(s,site)<32&&fits(s.x,s.z,0,'foot',shopBoxes)&&footPathClear(s,{x:s.x+s.f.nx*3,z:s.z+s.f.nz*3},shopBoxes)).sort((a,b)=>distance(a,site)-distance(b,site));
  const front=candidates[0];if(!front)continue;front.v.sign=site.name;front.v.shop=true;shops.push({id:site.id,name:site.name,x:front.x,z:front.z,yaw:front.v.facing+Math.PI,buildingId:front.v.id});
 }
 return{buildings,props,boxes,chunks,shops};
}
