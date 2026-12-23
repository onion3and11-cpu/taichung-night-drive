import assert from 'node:assert/strict';
import {REGIONAL_CONFIG as CONFIG,REGIONS,REGIONAL_DISTRICTS,RAIL_STATIONS as ALL_RAIL_STATIONS,TRANSIT_STATIONS} from '../dist/data/regions.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {blocked,fits,footPathClear,distance,bodiesOverlap} from '../dist/core.mjs';
import {roadRoute,buildRoadGraph} from '../dist/world/RoadGraph.mjs';
import {Game,PLAYER_MOVEMENT} from '../dist/simulation.mjs';
const RAIL_STATIONS=['rail-taichung','rail-fengyuan','rail-wuri','rail-changhua'].map(id=>ALL_RAIL_STATIONS.find(s=>s.id===id));
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds),config={...CONFIG,shops:layout.shops};
const fresh=(raw=null,population=true)=>{const g=new CityGame(boxes,raw,seeded(381),{...config,population:population?config.population:false});g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);return g};
const place=(g,s)=>{for(const v of g.vehicles)v.occupied=false;Object.assign(g.player,{...s.entry,px:s.entry.x,pz:s.entry.z,vehicle:null,height:0,vy:0,speed:0});g.lastSafe=null;g.ensureSafe();assert.equal(g.metro.nearby()?.id,s.id)};
const test=(name,fn)=>{fn();console.log('PASS '+name)};
test('four isolated playable regions, safe rail entrances, station forecourts, local shops and usable parked vehicles',()=>{
 const g=fresh();assert.equal(g.metro.stations.length,24);assert.equal(layout.shops.length,5);assert.equal(g.vehicles.filter(v=>v.owned).length,8);
 for(const r of REGIONS.filter(r=>!r.compact)){assert(layout.buildings.filter(b=>config.regionAt(b.x,b.z)?.id===r.id).length>=100);const s=RAIL_STATIONS.find(s=>s.region===r.id);assert(fits(s.entry.x,s.entry.z,s.entry.yaw,'foot',boxes));place(g,s);assert.equal(g.region.id,r.id);assert(g.metro.originFor(RAIL_STATIONS[0]).region===r.id);assert(g.target());assert.equal(g.localLandmarks().length,r.id==='central'?14:2);if(r.id!=='central'){assert(footPathClear(s.entry,{x:r.offset+10,z:50},boxes));assert.equal(g.groundAt(r.offset+15,55),.05);assert.equal(g.groundAt(r.offset,47),.14);const shop=g.ammoShop.nearest();assert.equal(shop.region,r.id);for(const v of g.vehicles.filter(v=>v.owned&&config.regionAt(v.x,v.z)?.id===r.id))assert(fits(v.x,v.z,v.yaw,v.type,boxes));}}
 for(const x of [500,1200,3600,6000,7800])assert(blocked(x,70,boxes));assert(blocked(NaN,0,boxes));
});
test('cross-line boarding is rejected and current-region navigation never walks to a disconnected destination',()=>{
 const g=fresh(null,false);place(g,RAIL_STATIONS[0]);assert(!g.metro.begin('green-cityhall'));assert.equal(g.player.money,250);assert.equal(g.metro.originFor(RAIL_STATIONS[3]).id,'rail-taichung');place(g,RAIL_STATIONS[3]);assert.equal(g.metro.originFor(TRANSIT_STATIONS[0]),null);assert(!g.metro.begin('station'));assert(!g.metro.begin('rail-changhua'));
});
test('navigation is bounded to the current district and links the rail entrance to its local street',()=>{const graph=buildRoadGraph(CONFIG.roads);for(const s of RAIL_STATIONS.slice(1)){assert.deepEqual(roadRoute(s.entry,RAIL_STATIONS[0].entry,boxes,graph),[]);const goal={x:s.x+100,z:35};const route=roadRoute(s.entry,goal,boxes,graph);assert(route.length>0);assert(route.every(p=>CONFIG.regionAt(p.x,p.z)?.id===s.region));}});
test('free rail round trips work with no cash; arrival recycles local pedestrians and traffic without increasing pools',()=>{
 const g=fresh();g.player.money=0;place(g,RAIL_STATIONS[0]);const actors=g.entities,vehicles=g.vehicles,counts=[actors.length,vehicles.length];
 for(const station of [...RAIL_STATIONS.slice(1),RAIL_STATIONS[0]]){assert(g.metro.begin(station.id));assert(!g.metro.begin(station.id));assert(!g.attackStart());assert(!g.switchVehicle());g.metro.skip();assert(g.metro.exit());assert.equal(g.region.id,station.region);assert(fits(g.player.x,g.player.z,0,'foot',boxes));for(let i=0;i<60;i++)g.step(1/60,{});assert(g.entities.filter(e=>e.active&&e.hp>0&&distance(e,g.player)<100).length>=3);assert.equal(g.entities,actors);assert.equal(g.vehicles,vehicles);assert.deepEqual([actors.length,vehicles.length],counts);assert.equal(g.player.money,0);g.drain();}
});
test('every rail travel phase survives refresh, preserves money/ammo/weather, and resumes the same destination once',()=>{
 for(const from of RAIL_STATIONS)for(const elapsed of [0,3.8,9,24,37]){const to=RAIL_STATIONS[(RAIL_STATIONS.indexOf(from)+1)%4],g=fresh(null,false);place(g,from);g.player.money=71;g.assignSlot(2,'rifle');g.selectSlot(2);g.player.ammo=7;g.player.reserve=43;g.setWeather('rain');assert(g.metro.begin(to.id));g.metro.trip.elapsed=Math.min(elapsed,g.metro.trip.duration+7);const restored=fresh(g.serialize(),false);assert(restored.metro.active);assert.equal(restored.metro.trip.to,to.id);assert.equal(restored.player.money,71);assert.equal(restored.player.ammo,7);assert.equal(restored.player.reserve,43);assert.equal(restored.weather,'rain');restored.metro.skip();assert(restored.metro.exit());const again=fresh(restored.serialize(),false);assert(!again.metro.active);assert.equal(again.region.id,to.region);assert.equal(again.metro.rides,1);assert.equal(again.player.ammo,7);assert.equal(again.vehicles.filter(v=>v.owned).length,8);}
});
test('old central saves migrate, forged cross-line trips and void positions cannot become active rides',()=>{
 const g=fresh(null,false);place(g,RAIL_STATIONS[0]);const raw=JSON.parse(g.serialize());raw.scope='central-v2';raw.vehicles=raw.vehicles.filter(v=>['bike0','car0'].includes(v.id));delete raw.metro;const old=fresh(JSON.stringify(raw),false);assert.equal(old.region.id,'central');assert.equal(old.vehicles.length,8);raw.metro={trip:{from:'station',to:'rail-changhua',elapsed:10}};assert(!fresh(JSON.stringify(raw),false).metro.active);raw.metro={trip:{from:'rail-changhua',to:'rail-taichung',elapsed:10}};assert(!fresh(JSON.stringify(raw),false).metro.active);raw.player.x=6000;raw.player.z=72;assert.equal(fresh(JSON.stringify(raw),false).region.id,'central');
});
test('rail exits avoid occupied landing points and clear old navigation; remote vehicle poses persist',()=>{
 const g=fresh(null,false);place(g,RAIL_STATIONS[0]);g.ammoShop.navigation='station-supply';assert(g.metro.begin('rail-fengyuan'));const s=RAIL_STATIONS[1];g.entities.push({id:'obstruction',...s.entry,hp:100,active:true,bodyWidth:1.4,bodyDepth:1.2});g.vehicles.push({id:'parked-exit',type:'car',...s.entry,hp:100,active:true});g.metro.skip();assert(g.metro.exit());assert.equal(g.ammoShop.navigation,null);assert(!bodiesOverlap(g.player,'foot',g.vehicles.at(-1),'car',.1));assert(distance(g.player,g.entities[0])>1);const bike=g.vehicles.find(v=>v.id==='fengyuan-bike');Object.assign(g.player,{x:bike.x,z:bike.z,yaw:bike.yaw,vehicle:bike.id});g.syncVehicle();const saved=fresh(g.serialize(),false);assert.equal(saved.player.vehicle,bike.id);assert.equal(saved.region.id,'fengyuan');assert.equal(saved.player.x,bike.x);
});
test('ten minutes of continuous foot sprint never exhausts, while aiming still uses the slower aim speed',()=>{
 const open=Object.assign([],{bounds:{minX:-10000,maxX:10000,minZ:-10000,maxZ:10000}}),g=new Game(open);g.config={unlimitedSprint:true};g.vehicles=[];g.entities=[];g.spawn=g.policeSpawn=Infinity;Object.assign(g.player,{vehicle:null,x:0,z:0,stamina:0,exhausted:true});for(let i=0;i<36000;i++){g.step(1/60,{forward:1,sprint:true,cameraYaw:0});assert.equal(g.player.stamina,100);assert(!g.player.exhausted);assert(Math.abs(g.player.speed-PLAYER_MOVEMENT.run)<1e-6)}assert(Math.abs(g.player.z-5040)<.001);g.step(1/60,{forward:1,sprint:true,aim:true,cameraYaw:0});assert(Math.abs(g.player.speed-PLAYER_MOVEMENT.aim)<1e-6);
});
test('300 region transfers keep the same actor, vehicle, effect and waypoint collections',()=>{
 const g=fresh();place(g,RAIL_STATIONS[0]);const pools=[g.entities,g.vehicles,g.getCombat().effects,g.pedestrianManager.nodes,g.trafficManager.graph.lanes],lengths=pools.map(a=>a.length);
 for(let i=0;i<300;i++){const to=RAIL_STATIONS[(i+1)%4];assert(g.metro.begin(to.id));g.metro.skip();assert(g.metro.exit());g.step(.05,{});g.drain();assert.equal(g.region.id,to.region);assert.deepEqual(pools.map(a=>a.length),lengths);assert(fits(g.player.x,g.player.z,0,'foot',boxes));}assert.equal(g.metro.rides,300);
});
test('thirty-minute regional population soak keeps all living actors and vehicles collision-safe and bounded',()=>{
 const g=fresh();const actorIds=g.entities.map(e=>e.id),vehicleIds=g.vehicles.map(v=>v.id);let moved=0;
 for(const station of RAIL_STATIONS.slice(1)){place(g,station);g.player.inv=100000;g.player.money=0;g.pedestrianManager.timer=0;g.pedestrianManager.initial=true;g.trafficManager.populationTimer=0;g.population(0);g.specialActors.update(0,true);
  for(let i=0;i<12000;i++){g.step(.05,{});if(i%200===0){assert.equal(g.region.id,station.region);assert.deepEqual(g.entities.map(e=>e.id),actorIds);assert.deepEqual(g.vehicles.map(v=>v.id),vehicleIds);for(const e of g.entities.filter(e=>e.active&&e.hp>0)){assert(fits(e.x,e.z,e.yaw,'foot',boxes),e.id+' overlaps a wall');if(e.speed>.1)moved++;}for(const v of g.vehicles.filter(v=>v.active!==false))assert(fits(v.x,v.z,v.yaw,v.type,boxes),v.id+' overlaps a wall');g.drain();}}
 }
 assert(moved>20);console.log('  local moving-actor samples:',moved);
});
console.log('Regional tests use deterministic gameplay and actual collider data; not a browser/GPU FPS claim.');
