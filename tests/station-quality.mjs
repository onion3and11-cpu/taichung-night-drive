import assert from 'node:assert/strict';
import {SLICE_CONFIG,SLICE_BOUNDS,SLICE_ROADS,FICTIONAL_SIGNS} from '../dist/data/stationSlice.mjs';
import {roadMarkings,roadSurfaceCells,ROAD_Y,PAINT_THICKNESS} from '../dist/world/StreetDesign.mjs';
import {createStationLayout} from '../dist/world/StationLayout.mjs';
import {BUILDING_TYPES,ARCADES} from '../dist/world/TaiwaneseBuildingKit.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {fits,distance} from '../dist/core.mjs';
const test=(name,fn)=>{fn();console.log('PASS',name)},design=roadMarkings(),layout=createStationLayout(),boxes=spatialIndex(layout.boxes,32,SLICE_BOUNDS);
test('road paint lies on a single asphalt surface and respects junction reservations',()=>{
 const surfaces=roadSurfaceCells();for(let i=0;i<surfaces.length;i++)for(let j=i+1;j<surfaces.length;j++){const a=surfaces[i],b=surfaces[j];assert(Math.min(a.x1,b.x1)<=Math.max(a.x0,b.x0)||Math.min(a.z1,b.z1)<=Math.max(a.z0,b.z0),'overlapping asphalt cells')}
 for(const mark of design.marks){assert(Math.abs(mark.y-mark.h/2-ROAD_Y)<1e-8);assert.equal(mark.h,PAINT_THICKNESS);const r=SLICE_ROADS.find(r=>r.id===mark.road);if(mark.kind==='crosswalk'){const across=mark[r.axis==='x'?'z':'x'];assert(Math.abs(across-r.fixed)+(r.axis==='x'?mark.d:mark.w)/2<r.width/2)}
  if(mark.kind==='lane')for(const crossing of design.crosswalks.filter(c=>c.road===r.id))assert(Math.abs(mark[r.axis]-crossing.edge)>(r.axis==='x'?mark.w:mark.d)/2+9.4,'lane dash enters stop/waiting area');
 }
 const sidewalk=roadSurfaceCells(SLICE_ROADS,true);for(const a of surfaces)for(const b of sidewalk)assert(Math.min(a.x1,b.x1)<=Math.max(a.x0,b.x0)||Math.min(a.z1,b.z1)<=Math.max(a.z0,b.z0),'sidewalk overlaps asphalt');
});
test('building and prop families remain varied without individual model files',()=>{
 assert.equal(BUILDING_TYPES.filter(t=>!t.commercial).length,6);assert.equal(BUILDING_TYPES.filter(t=>t.commercial).length,4);assert.equal(ARCADES.length,5);assert.equal(new Set(FICTIONAL_SIGNS).size,28);
 for(let i=1;i<layout.buildings.length;i++){const a=layout.buildings[i-1],b=layout.buildings[i];assert(a.variant!==b.variant);assert(a.h!==b.h);assert(a.sign!==b.sign)}
 const props=new Set(layout.props.map(p=>p.kind));for(const kind of ['lamp','tree','utility','bin','hydrant','planter','bollard','cone','guardrail','busstop','scooter','parkedcar'])assert(props.has(kind),kind+' missing');
 for(const b of boxes.filter(b=>b.layer==='prop'))assert.equal(b.camera,false);
});
test('NPC crossings use painted crossings, and vehicles keep to the right',()=>{
 const g=new CityGame(boxes,null,seeded(321),SLICE_CONFIG),nodes=g.pedestrianManager.nodes;
 for(const n of nodes)for(const link of n.links.filter(l=>l.cross)){const to=g.pedestrianManager.byId.get(link.to),road=SLICE_ROADS.find(r=>r.id===n.road);assert(design.crosswalks.some(c=>c.road===road.id&&Math.abs(c.t-n[road.axis])<.15));assert(distance(n,to)>road.width)}
 for(const lane of g.trafficManager.graph.lanes){const other=lane.road.axis==='x'?'z':'x',offset=lane.start[other]-lane.road.fixed;assert(lane.road.axis==='x'?offset*lane.dx>0:offset*lane.dz<0,'left-hand lane')}
});
test('one-hour populated soak has bounded pools, safe NPCs and moving traffic',()=>{
 const g=new CityGame(boxes,null,seeded(8607),SLICE_CONFIG),pools=[g.trafficManager.pool,g.pedestrianManager.pool],identities=pools.flat(),totals={samples:0,walking:0,movingCars:0};let lastPositions=new Map();
 for(let step=0;step<216000;step++){if(step%36000===0)g.setQuality((step/36000)%3);g.step(1/60,{});g.drain();if(step%1200!==0)continue;totals.samples++;assert.equal(g.vehicles.length,5);assert.equal(g.entities.length,10);assert.equal(new Set(g.vehicles.map(v=>v.id)).size,5);assert(g.trafficManager.reservations.size<=3);
  for(const e of identities){assert(pools.some(pool=>pool.includes(e)));if(e.active===false)continue;assert([e.x,e.z,e.yaw,e.speed].every(Number.isFinite));assert(fits(e.x,e.z,e.yaw,e.kind?'foot':e.type,boxes),e.id+' entered collider');const before=lastPositions.get(e.id);if(before&&distance(before,e)>1){if(e.kind)totals.walking++;else totals.movingCars++;}lastPositions.set(e.id,{x:e.x,z:e.z});}
 }
 assert(totals.walking>totals.samples);assert(totals.movingCars>totals.samples/3,'traffic never moves');console.log('Populated soak:',{seconds:Math.round(g.clock),pedestrianPool:10,trafficPool:3,...totals});
});
