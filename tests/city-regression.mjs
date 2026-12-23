import assert from 'node:assert/strict';
import {createLayout,seeded} from '../dist/world/layout.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {SaveManager,SAVE_KEY} from '../dist/core/SaveManager.mjs';
import {ROAD_GRAPH,roadRoute,signalPhase} from '../dist/world/RoadGraph.mjs';
import {START,LANDMARKS} from '../dist/data/landmarks.mjs';
import {QUALITY} from '../dist/data/zones.mjs';
import {TRAFFIC,PEDESTRIANS} from '../dist/data/traffic.mjs';
import {CITY_MISSIONS} from '../dist/data/missions.mjs';
import {fits,distance,segmentHitsBox} from '../dist/core.mjs';

const layout=createLayout(),boxes=spatialIndex(layout.boxes),make=raw=>new CityGame(boxes,raw,seeded(104)),test=(name,fn)=>{fn();console.log('PASS',name)};
test('every lane stays inside the road and clear of colliders',()=>{
 for(const l of ROAD_GRAPH.lanes){assert(l.length>0);for(let t=0;t<=1;t+=.05)assert(fits(l.start.x+(l.end.x-l.start.x)*t,l.start.z+(l.end.z-l.start.z)*t,l.yaw,'car',boxes),'blocked lane '+l.id)}
});
test('all eight landmarks can be reached from the station along clear segments',()=>{
 for(const l of LANDMARKS){assert(fits(l.x,l.z,0,'foot',boxes));const path=roadRoute(START,l,boxes);assert(path.length,'no route to '+l.id);let last=START;for(const p of path){assert(!boxes.some(b=>segmentHitsBox(last,p,b,.4)),'route crosses collider '+l.id);last=p}}
});
test('legacy inventory, empty supplies and money survive migration without moving the old save',()=>{
 const g=make();g.player.money=987;g.assignSlot(0,'rifle');g.selectSlot(0);g.player.ammo=7;g.inventory.medkit.count=0;
 const old=JSON.parse(g.serialize());old.version=2;old.player.x=280;old.player.z=280;old.visited=['柳川水岸'];
 const store=new Map([['taichung3d-v2',JSON.stringify(old)]]),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},save=new SaveManager(storage),loaded=make(save.load());
 assert.equal(loaded.player.money,987);assert.equal(loaded.player.ammo,7);assert.equal(loaded.inventory.medkit.count,0);assert(loaded.player.visited.includes('柳川水岸'));assert.equal(loaded.player.x,START.x);assert(save.legacy);assert(save.save(loaded));assert.equal(JSON.parse(store.get('taichung3d-v2')).version,2);assert.equal(JSON.parse(store.get(SAVE_KEY)).version,3);
 store.set(SAVE_KEY,'{corrupt');assert.equal(JSON.parse(save.load()).version,2);
});
test('owned traffic vehicles have unique identities after repeated saves',()=>{
 let g=make();const v=g.trafficManager.pool.find(v=>v.active);Object.assign(g.player,{x:v.x,z:v.z,yaw:v.yaw,vehicle:null});v.speed=0;g.vehicles[0].occupied=false;assert(g.switchVehicle());const id=g.player.vehicle;
 for(let i=0;i<4;i++){g=make(g.serialize());assert.equal(g.player.vehicle,id);assert.equal(new Set(g.vehicles.map(v=>v.id)).size,g.vehicles.length);assert(g.activeVehicle().owned);assert.equal(g.trafficManager.pool.length,TRAFFIC.poolSize)}
});
test('missions reward once, persist, and select the next city story',()=>{
 let g=make();g.switchVehicle();let earned=g.player.money;
 for(const m of CITY_MISSIONS){const l=LANDMARKS.find(l=>l.id===m.target);Object.assign(g.player,{x:l.x,z:l.z,speed:0,vehicle:null});g.interact();earned+=100+m.reward;assert.equal(g.player.money,earned);g.interact();assert.equal(g.player.money,earned);g=make(g.serialize());assert(g.cityCompleted.includes(m.id))}
 assert.equal(g.cityMission,null);assert.equal(g.cityCompleted.length,8);
});
test('invalid position recovery, stopped exit and repeated vehicle entry remain safe',()=>{
 const g=make();g.player.speed=4;assert.equal(g.switchVehicle(),false);g.player.speed=0;
 for(let i=0;i<12;i++){assert(g.switchVehicle());assert(fits(g.player.x,g.player.z,g.player.yaw,g.activeVehicle()?.type||'foot',boxes))}
 const safe={...g.player};for(const bad of [{x:NaN},{z:Infinity},{height:-10},{x:-9999},{x:layout.buildings[0].x,z:layout.buildings[0].z}]){Object.assign(g.player,bad);g.ensureSafe();assert([g.player.x,g.player.z,g.player.height].every(Number.isFinite));assert(fits(g.player.x,g.player.z,g.player.yaw,g.activeVehicle()?.type||'foot',boxes));assert.equal(g.player.vehicle,safe.vehicle);assert.equal(g.player.x,safe.x);assert.equal(g.player.z,safe.z)}
});
test('traffic waits at red lights and respects crossing people',()=>{
 const g=make(),manager=g.trafficManager;for(const v of g.vehicles)v.active=false;g.player.vehicle=null;g.player.x=90;g.player.z=290;g.entities.forEach(e=>e.active=false);
 const lane=ROAD_GRAPH.lanes.find(l=>l.road.axis==='x'&&l.length>80),v=manager.pool[1];Object.assign(v,{...lane.end,lane:lane.id,progress:lane.length-.8,x:lane.end.x-lane.dx*.8,z:lane.end.z-lane.dz*.8,yaw:lane.yaw,speed:0,state:'drive',turn:null,owned:false,occupied:false,active:true});
 g.clock=15;assert(!signalPhase('x',g.clock));const before={x:v.x,z:v.z};for(let i=0;i<120;i++)manager.step(1/60);assert(distance(before,v)<.02);assert.equal(v.state,'drive');g.clock=3;for(let i=0;i<180;i++)manager.step(1/60);assert(distance(before,v)>1);
});
test('bounded pools and finite AI states during a 12-minute tour across all districts',()=>{
 const g=make();g.player.vehicle=null;g.vehicles[0].occupied=false;let sampled=0,travelling=0;
 for(let step=0;step<43200;step++){
  if(step%3600===0){const l=LANDMARKS[(step/3600)%8];Object.assign(g.player,{x:l.x,z:l.z});g.setQuality((step/3600)%3)}
  g.step(1/60,{});g.drain();
  if(step%60===0){assert.equal(g.entities.length,PEDESTRIANS.poolSize);assert.equal(g.vehicles.length,TRAFFIC.poolSize+2);assert(g.trafficManager.reservations.size<=TRAFFIC.poolSize);assert(g.trafficManager.pool.filter(v=>v.active).length<=TRAFFIC.poolSize);for(const e of [...g.entities.filter(e=>e.active),...g.vehicles.filter(v=>v.active!==false)]){assert([e.x,e.z,e.yaw,e.speed].every(Number.isFinite));assert(fits(e.x,e.z,e.yaw,e.kind?'foot':e.type,boxes),'AI entered collider '+e.id)}sampled++;travelling+=g.trafficManager.pool.filter(v=>v.active&&v.speed>1).length}
 }
 assert(travelling>sampled*2,'traffic remains persistently stalled');assert.equal(g.entities.some(e=>e.kind!=='ped'),false);
 console.log('AI soak:',{simulatedSeconds:Math.round(g.clock),samples:sampled,averageMovingVehicles:+(travelling/sampled).toFixed(1),pools:[g.vehicles.length,g.entities.length]});
});
