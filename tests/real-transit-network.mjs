import assert from 'node:assert/strict';
import {METRO_STATIONS} from '../dist/data/metro.mjs';
import {REGIONAL_CONFIG as C,TRANSIT_STATIONS as S,RAIL_STATIONS,TRANSFER_PAIRS} from '../dist/data/regions.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {roadRoute,buildRoadGraph} from '../dist/world/RoadGraph.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {distance,footPathClear,fits} from '../dist/core.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {journeyFrame,TRANSIT_SEGMENTS,stationTrackPosition,LOCAL_RUN,LOCAL_DWELL} from '../dist/transit/JourneyTimeline.mjs';
const l=createRegionalLayout(),boxes=spatialIndex(l.boxes,32,C.bounds),graph=buildRoadGraph(C.roads);
const fresh=(raw=null,population=false)=>{const g=new CityGame(boxes,raw,seeded(310),{...C,population,shops:l.shops});g.groundAt=(x,z)=>regionalGround(x,z,C.roads,boxes);return g};
const place=(g,s)=>{for(const v of g.vehicles)v.occupied=false;g.metro.cancelForRescue();Object.assign(g.player,{...s.entry,px:s.entry.x,pz:s.entry.z,vehicle:null,height:0,vy:0,speed:0,inv:999999});g.lastSafe=null;g.ensureSafe();assert.equal(g.metro.nearby()?.id,s.id)};
const walk=(g,points)=>{assert(points?.length,'missing walking route');for(const q of points){assert(footPathClear(g.player,q,boxes),'route crosses a wall');let n=0;while(distance(g.player,q)>.22&&n++<600){const before=distance(g.player,q);g.step(1/60,{forward:1,sprint:true,cameraYaw:Math.atan2(q.x-g.player.x,q.z-g.player.z)});assert(fits(g.player.x,g.player.z,0,'foot',boxes));if(n===600)assert(false,'cannot walk to '+JSON.stringify(q)+' from '+JSON.stringify(g.player));assert(distance(g.player,q)<before+.05,'walking moved away from target')}}g.player.speed=0;};
const test=(name,fn)=>{fn();console.log('PASS '+name)};
test('official 18-station names/order/codes, three transfers and central rail-only access',()=>{
 assert.deepEqual(METRO_STATIONS.map(s=>s.name),['北屯總站','舊社','松竹','四維國小','文心崇德','文心中清','文華高中','文心櫻花','市政府','水安宮','文心森林公園','南屯','豐樂公園','大慶','九張犁','九德','烏日','高鐵臺中站']);
 assert.deepEqual(METRO_STATIONS.map(s=>s.code),['103a',...Array.from({length:17},(_,i)=>String(103+i))]);assert.equal(new Set(S.map(s=>s.id)).size,24);assert.deepEqual(S.filter(s=>s.region==='central').map(s=>s.id),['rail-taichung']);
 assert.deepEqual(RAIL_STATIONS.map(s=>s.name),['豐原','松竹','臺中','大慶','新烏日','彰化']);assert.deepEqual(TRANSFER_PAIRS,[['green-songzhu','rail-songzhu'],['green-daqing','rail-daqing'],['green-hsr','rail-wuri']]);assert(!METRO_STATIONS.find(s=>s.key==='wuri').transfer);assert.equal(METRO_STATIONS.filter(s=>s.level==='ground').length,2);assert(!TRANSIT_SEGMENTS.green.some(s=>s.kind==='tunnel'));
 const g=fresh();for(const s of S){place(g,s);assert(g.metro.exitPoint(s));assert(C.regionAt(s.x,s.z)?.id===s.region)}
});
test('both directions of all three walking transfers use actual movement around the entrance walls',()=>{
 const g=fresh();for(const pair of TRANSFER_PAIRS)for(const [a,b]of [pair,[...pair].reverse()]){place(g,g.metro.station(a));assert(g.metro.select(b));assert(!g.metro.active);assert.equal(g.metro.navigation,b);walk(g,g.metro.walkingRoute());assert.equal(g.metro.nearby()?.id,b);assert(!g.metro.select(b));assert.equal(g.metro.destination,null)}
});
test('all 552 ordered station pairs can complete a zero-cash trip and physically walk every required transfer',()=>{
 const g=fresh();g.player.money=0;let completed=0,transfers=0;
 for(const from of S)for(const to of S){if(from===to)continue;place(g,from);let guard=0;
  while(g.metro.nearby()?.id!==to.id){assert(guard++<10,'itinerary loops');assert(g.metro.select(to.id));if(g.metro.active){g.metro.skip();assert(g.metro.exit());}else{const dest=g.metro.station(g.metro.navigation);assert.equal(dest.region,g.region.id);walk(g,g.metro.walkingRoute()||roadRoute(g.player,dest.entry,boxes,graph));transfers++;}assert.equal(g.player.money,0);g.drain();}
  assert.equal(g.metro.nearby()?.id,to.id);assert(fits(g.player.x,g.player.z,0,'foot',boxes));completed++;
 }
 assert.equal(completed,552);assert(transfers>100);console.log('  Completed pairs:',completed,'walked transfers:',transfers);
});
test('green train stops at all 16 intermediate stations and only allows exit while doors are open',()=>{
 for(const reverse of [false,true]){const g=fresh(),from=METRO_STATIONS[reverse?17:0],to=METRO_STATIONS[reverse?0:17];place(g,from);assert(g.metro.begin(to.id));
  for(let i=0;i<16;i++){g.metro.trip.elapsed=4.5+i*(LOCAL_RUN+LOCAL_DWELL)+LOCAL_RUN;assert.equal(g.metro.phase,'stopping');assert.equal(g.metro.exitStation,null);g.metro.trip.elapsed+=1;const stop=g.metro.exitStation;assert.equal(stop?.order,reverse?16-i:i+1);assert.equal(journeyFrame(g.metro).position,stationTrackPosition(stop));const snapshot=g.serialize(),resumed=fresh(snapshot);assert.equal(resumed.metro.stop.id,stop.id);assert.deepEqual(journeyFrame(resumed.metro),journeyFrame(g.metro));assert(resumed.metro.exit());assert.equal(resumed.metro.nearby().id,stop.id);}
  g.metro.skip();assert.equal(g.metro.exitStation.id,to.id);assert(g.metro.exit());
 }
});
test('refresh preserves every station and a complete multi-leg journey, cash, equipment and weather',()=>{
 for(const s of S){const g=fresh();place(g,s);g.player.money=91;g.selectWeapon('rifle');g.player.ammo=7;g.player.reserve=43;g.setWeather('rain');const to=g.metro.station(s.line==='green'?(s.order===0?'green-hsr':'green-beitun'):(s.id==='rail-taichung'?'rail-changhua':'rail-taichung'));assert(g.metro.begin(to.id));g.metro.trip.elapsed=8;const restored=fresh(g.serialize());assert(restored.metro.active);assert.equal(restored.metro.trip.to,to.id);assert.equal(restored.player.money,91);assert.equal(restored.player.ammo,7);assert.equal(restored.player.reserve,43);assert.equal(restored.weather,'rain');restored.metro.skip();assert(restored.metro.exit());assert.equal(fresh(restored.serialize()).region.id,to.region);}
 const g=fresh();place(g,g.metro.station('rail-taichung'));assert(g.metro.select('green-cityhall'));assert.equal(g.metro.trip.to,'rail-daqing');g.metro.skip();assert(g.metro.exit());const resumed=fresh(g.serialize());assert.equal(resumed.metro.destination,'green-cityhall');assert.equal(resumed.metro.navigation,'green-daqing');walk(resumed,resumed.metro.walkingRoute());assert(resumed.metro.select('green-cityhall'));assert.equal(resumed.metro.trip.from,'green-daqing');resumed.metro.skip();assert(resumed.metro.exit());assert.equal(resumed.metro.nearby().id,'green-cityhall');assert.equal(resumed.metro.destination,null);
});
test('V3.9 fictional trips cancel with one refund; older regional rides resume at proportional progress',()=>{
 const g=fresh(),raw=JSON.parse(g.serialize());raw.money=230;raw.player={...raw.player,x:34.5,z:143,vehicle:null,height:0};raw.metro={rides:7,trip:{from:'station',to:'sanmin',elapsed:10}};
 const migrated=fresh(JSON.stringify(raw));assert.equal(migrated.player.money,250);assert.equal(migrated.metro.active,false);assert.equal(migrated.region.id,'central');assert.equal(migrated.metro.rides,7);const again=fresh(migrated.serialize());assert.equal(again.player.money,250);assert.equal(again.metro.active,false);
 place(g,g.metro.station('rail-taichung'));const old=JSON.parse(g.serialize());old.metro={rides:2,trip:{from:'rail-taichung',to:'rail-changhua',elapsed:16.5}};const rail=fresh(JSON.stringify(old));assert(rail.metro.active);assert.equal(rail.metro.trip.to,'rail-changhua');assert.equal(rail.metro.progress,.5);rail.metro.skip();assert(rail.metro.exit());assert.equal(rail.region.id,'changhua');
});
test('new forecourts keep fixed NPC/vehicle pools and grounded populations through 300 mixed transfers',()=>{
 const g=fresh(null,true),actors=g.entities,vehicles=g.vehicles,effects=g.getCombat().effects,counts=[actors.length,vehicles.length,effects.length];
 for(let i=0;i<300;i++){const from=METRO_STATIONS[i%18],to=METRO_STATIONS[(i+1)%18];place(g,from);assert(g.metro.begin(to.id));g.metro.skip();assert(g.metro.exit());for(let frame=0;frame<20;frame++)g.step(.05,{});assert.equal(g.region.id,to.region);assert.deepEqual([actors.length,vehicles.length,effects.length],counts);assert.equal(g.entities,actors);assert.equal(g.vehicles,vehicles);for(const a of actors.filter(a=>a.active&&a.hp>0))assert(fits(a.x,a.z,a.yaw,'foot',boxes));assert(actors.some(a=>a.active&&a.hp>0&&distance(a,g.player)<100));g.drain();}
});
console.log('Gameplay/collision checks use actual input simulation and saved-state round trips, not GPU/device measurements.');
