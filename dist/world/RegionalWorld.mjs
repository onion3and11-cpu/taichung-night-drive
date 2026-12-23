import * as T from '../three.module.js';
import {REGIONS,REGIONAL_DISTRICTS,METRO_DISTRICTS,TRANSIT_STATIONS,regionAt} from '../data/regions.mjs';
import {GREATER_CONFIG as DISTRICT_CONFIG,CITY_LANDMARKS} from '../data/greater.mjs';
import {lotSurface} from './CityLandmarks.mjs';
import {FICTIONAL_SIGNS} from '../data/stationSlice.mjs';
import {metroParts} from '../data/metro.mjs';
import {createStationLayout,roadFootprint} from './StationLayout.mjs';
import {BUILDING_TYPES,ARCADES,buildingColliders,frontage} from './TaiwaneseBuildingKit.mjs';
import {intersects} from './layout.mjs';
import {roadPoint} from '../data/roads.mjs';
import {fits,footPathClear,distance} from '../core.mjs';
import {fillBlocks} from './Backstreets.mjs';
import {buildStationRoads} from './StationRoads.mjs';
import {buildRoadGraph} from './RoadGraph.mjs';
import {groundHeight} from './StreetDesign.mjs';
import {westGround} from './WestLayout.mjs';
import {buildWestRoads} from './WestRoads.mjs';

export function regionalGround(x,z,roads,boxes){const r=regionAt(x,z);if(r?.plaza&&Math.abs(x-r.plaza.x)<=r.plaza.w/2&&Math.abs(z-r.plaza.z)<=r.plaza.d/2)return .05;const h=groundHeight(x,z,roads,boxes);if(h<0&&x<-1900){const w=westGround(x,z);if(w!==null)return w}if(h<0&&r?.id==='central')for(const l of CITY_LANDMARKS){const y=lotSurface(l,x,z);if(y!==null)return y}return h}
export function createRegionalLayout(){const layout=createStationLayout(DISTRICT_CONFIG),{buildings,props,boxes,chunks,shops}=layout;
 const add=(type,p)=>{const cx=Math.floor(p.x/64),cz=Math.floor(p.z/64),id=cx+':'+cz;if(!chunks.has(id))chunks.set(id,{id,x:cx*64+32,z:cz*64+32,buildings:[],props:[]});(chunks.get(id)[type]||(chunks.get(id)[type]=[])).push(p)};
 for(const region of REGIONAL_DISTRICTS){const {bounds,roads,offset,plaza}=region,reserved=[plaza,{x:offset+162,z:123,w:80,d:85}],local=[];
  for(const r of roads)for(const side of [-1,1])for(let t=r.start+12;t<r.end-10;t+=12.5){const id=buildings.length,w=10+(id%2),depth=15,point=roadPoint(r,t);point[r.axis==='x'?'z':'x']+=side*(r.width/2+r.sidewalk+depth/2+.5);const variant=region.id==='wuri'?6+id%4:id%6,v={id,...point,w:r.axis==='x'?w:depth,d:r.axis==='x'?depth:w,h:ARCADES[id%5].height+BUILDING_TYPES[variant].floors*3.05,variant,facing:r.axis==='x'?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2),sign:FICTIONAL_SIGNS[id%FICTIONAL_SIGNS.length]};
   if(v.x-v.w/2<bounds.minX+5||v.x+v.w/2>bounds.maxX-5||v.z-v.d/2<bounds.minZ+5||v.z+v.d/2>bounds.maxZ-5||reserved.some(a=>intersects(v,a,2))||local.some(b=>intersects(v,b,1))||roads.some(rr=>intersects(v,roadFootprint(rr),.3)))continue;
   if(local.length%9===0)v.sign=region.id==='fengyuan'?'廟口茶舖':region.id==='wuri'?'三鐵便當':'榕下肉圓';local.push(v);buildings.push(v);boxes.push(...buildingColliders(v));add('buildings',v);
  }
  for(const r of roads)for(let t=r.start+18;t<r.end-15;t+=22)for(const side of [-1,1]){
   const cross=roads.some(o=>o.axis!==r.axis&&Math.abs(t-o.fixed)<o.width/2+12);if(cross)continue;const p=roadPoint(r,t);p[r.axis==='x'?'z':'x']+=side*(r.width/2+.8);
   for(const [delta,kind]of [[0,'lamp'],[6,'tree'],[11,'scooter'],[15,'bin']]){const q={...p,kind,yaw:r.axis==='x'?Math.PI/2:0};q[r.axis]+=delta;if(q[r.axis]>r.end-8||reserved.some(a=>intersects({x:q.x,z:q.z,w:2,d:2},a)))continue;props.push(q);add('props',q);if(kind!=='bin')boxes.push({x:q.x,z:q.z,w:kind==='scooter'?(r.axis==='x'?1.8:.7):.22,d:kind==='scooter'?(r.axis==='x'?.7:1.8):.22,h:kind==='lamp'?8:kind==='tree'?4.5:1.4,camera:false,layer:'prop'});}
  }
  boxes.push({x:offset,z:110,w:100,d:30,h:14,camera:true,layer:'landmark'});
  // Forecourt canopy is a ceiling; players can safely walk under it.
  boxes.push({x:offset,z:88,w:110,d:16,y:5.9,h:.35,solid:false,camera:true,sight:false,layer:'ceiling'});
  for(const dx of [-48,-24,24,48])boxes.push({x:offset+dx,z:88,w:.55,d:.55,h:6,camera:true,layer:'column'});
  boxes.push({x:offset+162,z:125,w:76,d:74,h:region.id==='wuri'?5:8,camera:true,layer:'landmark'});
  for(const wall of [{x:bounds.minX+1,z:25,w:.7,d:360},{x:bounds.maxX-1,z:25,w:.7,d:360},{x:offset,z:bounds.minZ+1,w:438,d:.7},{x:offset,z:bounds.maxZ-1,w:438,d:.7}])boxes.push({...wall,h:2.2,camera:true,layer:'boundary'});
  for(const r of roads)for(const t of [r.start+1,r.end-1])boxes.push({...roadPoint(r,t),w:r.axis==='x'?.6:r.width,d:r.axis==='z'?.6:r.width,h:1.05,camera:true});
  for(const n of buildRoadGraph(roads).nodes){const h=roads.find(r=>r.axis==='x'&&n.roads.includes(r.id)),v=roads.find(r=>r.axis==='z'&&n.roads.includes(r.id));if(h&&v)for(const s of [-1,1])boxes.push({x:n.x+s*(v.width/2+1.3),z:n.z+s*(h.width/2+1.3),w:.15,d:.15,h:6.4,camera:false});}
  fillBlocks({bounds,roads,reserved:[...reserved.map(r=>({...r,gap:2})),{x:offset,z:104,w:126,d:62}],buildings:local,add,boxes,seed:offset});
  // Keep the existing shop transaction system available in every destination.
  const check=Object.assign([...boxes],{bounds}),candidates=local.map(v=>{const f=frontage(v);return{v,f,x:v.x+f.nx*(f.depth/2-1),z:v.z+f.nz*(f.depth/2-1)}}).filter(s=>fits(s.x,s.z,0,'foot',check)&&footPathClear(s,{x:s.x+s.f.nx*3,z:s.z+s.f.nz*3},check)).sort((a,b)=>distance(a,{x:offset,z:72})-distance(b,{x:offset,z:72}));
  const front=candidates[0];if(front){front.v.sign='站前補給行';front.v.shop=true;shops.push({id:region.id+'-shop',region:region.id,name:'站前補給行',x:front.x,z:front.z,yaw:front.v.facing+Math.PI,buildingId:front.v.id})}
 }
 for(const region of METRO_DISTRICTS){const {offset:x,bounds,station}=region;
  // A short street and a modest forecourt, not an entire new city district.
  for(let n=0;n<12;n++){const id=buildings.length,variant=(n+station.order)%10,v={id,x:x-71+n*13,z:6,w:11,d:16,h:ARCADES[id%5].height+BUILDING_TYPES[variant].floors*3.05,variant,facing:0,sign:FICTIONAL_SIGNS[id%FICTIONAL_SIGNS.length]};buildings.push(v);boxes.push(...buildingColliders(v));add('buildings',v);}
  for(const dx of [-62,-42,42,62])for(const [dz,kind]of [[56,'lamp'],[84,'tree'],[59,'scooter']]){const q={x:x+dx,z:dz,kind,yaw:Math.PI/2};props.push(q);add('props',q);if(kind!=='scooter')boxes.push({x:q.x,z:q.z,w:.25,d:.25,h:kind==='lamp'?8:5,camera:false,layer:'prop'});else boxes.push({x:q.x,z:q.z,w:1.8,d:.7,h:1.4,camera:false,layer:'prop'});}
  boxes.push({x,z:112,w:70,d:14,h:6,camera:true,layer:'landmark'});
  for(const dx of [-30,-10,10,30])boxes.push({x:x+dx,z:96,w:.6,d:.6,h:station.level==='ground'?4:8,camera:true,layer:'column'});
  boxes.push({x,z:102,w:76,d:22,y:station.level==='ground'?4.3:7.8,h:.5,solid:false,camera:true,sight:false,layer:'ceiling'});
  for(const wall of [{x:bounds.minX+1,z:67.5,w:.7,d:175},{x:bounds.maxX-1,z:67.5,w:.7,d:175},{x,z:bounds.minZ+1,w:188,d:.7},{x,z:bounds.maxZ-1,w:188,d:.7}])boxes.push({...wall,h:2.2,camera:true,layer:'boundary'});
  for(const dx of [-81,81])boxes.push({x:x+dx,z:35,w:.6,d:16,h:1.05,camera:true,layer:'boundary'});
 }
 for(const s of TRANSIT_STATIONS)boxes.push(...metroParts(s).map(b=>({...b,y:(b.y||0)+.05,layer:b.layer==='metro'?'rail':b.layer})));
 Object.defineProperty(boxes,'regions',{value:REGIONS.flatMap(r=>r.areas||[r.bounds])});Object.defineProperty(boxes,'extents',{value:REGIONS.map(r=>r.bounds)});return layout;
}
export function buildRegionalRoads(assets){const group=new T.Group(),parts=REGIONS.map(r=>{const part=buildStationRoads(assets,r);group.add(part.group);return{...part,id:r.id}}),graph=buildRoadGraph(REGIONS.flatMap(r=>r.roads),REGIONS.flatMap(r=>r.paths||[])),west=buildWestRoads(assets);group.add(west.group);return{group,graph,west,design:{marks:parts.flatMap(r=>r.design.marks)},update(time,p,view){const id=regionAt(p?.x??23,p?.z??144)?.id;for(const r of parts){r.group.visible=r.id===id;if(r.group.visible)r.update(time,p,view)}west.update(time,p,view,id==='central')},parts};}
