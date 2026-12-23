import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {CityGame} from '../dist/core/CityGame.mjs';
import {REGIONAL_CONFIG as DISTRICT_CONFIG} from '../dist/data/regions.mjs';
import {METRO_STATIONS,metroParts} from '../dist/data/metro.mjs';
import {createRegionalLayout as createStationLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CameraController} from '../dist/player/CameraController.mjs';
import {groundHeight} from '../dist/world/StreetDesign.mjs';
import {actorRadius,blocked,bodiesOverlap,distance,fits,footPathClear} from '../dist/core.mjs';
import {moveActor} from '../dist/core/ActorCollision.mjs';
import {seeded} from '../dist/world/layout.mjs';
const config={...DISTRICT_CONFIG,population:false},layout=createStationLayout(config),boxes=spatialIndex(layout.boxes,32,config.bounds),test=(name,fn)=>{fn();console.log('PASS',name)},fresh=()=>new CityGame(boxes,null,seeded(36),config);
function foot(g,s=METRO_STATIONS[0]){for(const v of g.vehicles)v.occupied=false;Object.assign(g.player,{...s.entry,vehicle:null,height:0,vy:0,speed:0});g.ensureSafe();g.drain();}
test('eighteen metro entrances fit their station forecourts and their doors have clear approaches',()=>{
 for(const s of METRO_STATIONS){const g=fresh();foot(g,s);assert.equal(g.metro.nearby(),s);assert(fits(s.entry.x,s.entry.z,0,'foot',boxes));assert(g.metro.exitPoint(s));assert(footPathClear({x:s.x-4,z:68},{x:s.x+4,z:68},boxes,.71),'entrance must not block the transfer path');assert(footPathClear(s.entry,{x:s.entry.x+1.2,z:s.entry.z},boxes));for(const p of metroParts(s)){assert(p.x-p.w/2>config.bounds.minX);assert(p.z+p.d/2<config.bounds.maxZ);}}
});
test('arcade walking heights and entrance roof colliders agree with their visible surfaces',()=>{
 const floors=boxes.filter(b=>b.layer==='arcade-floor');assert(floors.length>200);for(const floor of floors){assert(Math.abs((floor.y+floor.h)-.14)<1e-8);assert.equal(groundHeight(floor.x,floor.z,config.roads,boxes),.14)}
 for(const s of METRO_STATIONS){const roof=boxes.find(b=>b.layer==='ceiling'&&b.x===s.x&&b.z===s.z);assert(roof);assert(Math.abs(roof.y-(regionalGround(s.x,s.z,config.roads,boxes)+2.65))<1e-8);}
});
test('jumping below an entrance canopy keeps the head below its visible ceiling',()=>{
 const g=fresh(),s=METRO_STATIONS[1];foot(g,s);g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);Object.assign(g.player,{x:s.x,z:s.z});g.ensureSafe();g.jump();const roof=boxes.find(b=>b.layer==='ceiling'&&b.x===s.x&&b.z===s.z);let peak=0;for(let i=0;i<90;i++){g.step(1/60);peak=Math.max(peak,g.player.height);assert(g.player.height+g.groundAt(s.x,s.z)+1.98<roof.y)}assert(peak>.3);assert.equal(g.player.height,0);
});
test('boarding requires an entrance and grounded feet; game transit remains free and repeated requests are ignored',()=>{
 const g=fresh();assert(!g.metro.begin('green-siwei'));foot(g);g.player.money=250;g.player.height=1;assert(!g.metro.begin('green-siwei'));g.player.height=0;assert(!g.metro.begin('green-beitun'));assert(!g.metro.begin('unknown'));assert(g.metro.begin('green-siwei'));assert.equal(g.player.money,250);assert(!g.metro.begin('green-songzhu'));assert.equal(g.player.money,250);
});
test('a journey has boarding, door closing, riding, arrival and a deliberate safe exit',()=>{
 const g=fresh();foot(g);const start={...g.player};assert(g.metro.begin('green-siwei'));const phases=new Set();for(let i=0;i<3000;i++){g.step(1/60,{forward:1,fire:true,aim:true});phases.add(g.metro.phase);}assert.deepEqual(phases,new Set(['boarding','closing','riding','stopping','arriving','arrived']));assert.equal(g.player.x,start.x);assert.equal(g.player.z,start.z);assert.equal(g.player.ammo,start.ammo);assert(!g.attackStart());assert(!g.switchVehicle());assert(g.metro.exit());assert(!g.metro.exit());assert.equal(g.metro.rides,1);assert.equal(g.player.x,g.player.px);assert(distance(g.player,METRO_STATIONS[3].entry)<1);assert.equal(g.player.money,250);
});
test('refresh at every travel phase resumes the same journey and keeps inventory through every phase',()=>{
 for(const elapsed of [0,3.8,12,28,31]){const g=fresh();foot(g);g.assignSlot(0,'rifle');g.player.ammo=7;g.metro.begin('green-siwei');g.metro.trip.elapsed=elapsed;const loaded=new CityGame(boxes,g.serialize(),seeded(36),config);assert(loaded.metro.active);assert.equal(loaded.player.money,250);assert.equal(loaded.player.weapon,'rifle');assert.equal(loaded.player.ammo,7);assert.equal(loaded.metro.trip.elapsed,elapsed);loaded.metro.skip();assert(loaded.metro.exit());const again=new CityGame(boxes,loaded.serialize(),seeded(36),config);assert(!again.metro.active);assert.equal(again.metro.rides,1);assert.equal(again.player.money,250);assert(distance(again.player,METRO_STATIONS[3].entry)<6);}
});
test('blocked exits use another clear pavement position instead of overlapping a car or a person',()=>{
 const g=fresh();foot(g);g.metro.begin('green-jiushe');const destination=METRO_STATIONS[1].entry;g.vehicles.push({id:'exit-car',type:'car',...destination,yaw:Math.PI/2,hp:100,active:true});g.entities.push({id:'exit-ped',...destination,x:destination.x+3,bodyWidth:1.6,bodyDepth:1.35,hp:100,active:true});g.metro.skip();assert(g.metro.exit());assert(g.vehicles.every(v=>!bodiesOverlap(g.player,'foot',v,v.type,.1)));assert(distance(g.player,g.entities[0])>actorRadius(g.entities[0])+.43);assert(fits(g.player.x,g.player.z,0,'foot',boxes));
});
test('invalid saved trips are discarded, and rescue safely cancels an active trip',()=>{
 const g=fresh();foot(g);const raw=JSON.parse(g.serialize());raw.metro={trip:{from:'green-beitun',to:'missing',elapsed:8},rides:-9};const loaded=new CityGame(boxes,JSON.stringify(raw),seeded(36),config);assert(!loaded.metro.active);assert.equal(loaded.metro.rides,0);assert(loaded.metro.begin('green-siwei'));loaded.rescue();assert(!loaded.metro.active);assert(fits(loaded.player.x,loaded.player.z,0,'foot',boxes));
});
test('large actors respect wall clearance; pedestrians and the player cannot walk through each other or parked cars',()=>{
 const walls=Object.assign([{x:4,z:0,w:1,d:16,h:5}],{bounds:{minX:-30,maxX:30,minZ:-30,maxZ:30}}),actor={id:'large',x:0,z:0,yaw:0,hp:100,active:true,bodyWidth:1.64,bodyDepth:1.39},g={boxes:walls,entities:[actor],vehicles:[],player:{id:'player',x:-10,z:0,hp:100,vehicle:null}};
 for(let i=0;i<60;i++)moveActor(g,actor,.2,0);assert(actor.x<=3.5-actorRadius(actor)+1e-6);assert(!blocked(actor.x,actor.z,walls,actorRadius(actor)));
 actor.x=0;g.player.x=2;for(let i=0;i<60;i++)moveActor(g,actor,.2,0);assert(distance(actor,g.player)>=actorRadius(actor)+actorRadius(g.player));
 actor.x=-8;g.vehicles=[{id:'car',type:'car',x:-3,z:0,yaw:0,hp:100}];for(let i=0;i<60;i++)moveActor(g,actor,.2,0);assert(!bodiesOverlap(actor,'foot',g.vehicles[0],'car'));
});
test('camera recovers from a close wall anchor, preserves mouse yaw and exits aiming without a stuck boom',()=>{
 const walls=[{x:0,z:0,w:2,d:30,h:9,camera:true},{x:5,z:-4,w:.4,d:.4,h:4,camera:false}],camera=new T.PerspectiveCamera(56,1.7,.12,500),c=new CameraController(camera,walls),p={x:1.15,z:0,yaw:0,height:0,speed:0};
 c.yaw=-Math.PI/2;for(let i=0;i<90;i++){c.update(p,null,1/60,i/60,true,true);for(const box of c.obstacles)assert(!box.containsPoint(camera.position));}
 const yaw=c.yaw;c.look(35,-12,2);assert.notEqual(c.yaw,yaw);p.x=10;for(let i=0;i<180;i++)c.update(p,null,1/60,2+i/60,false,true);assert(c.boom>3.3);assert(!c.close);assert([...camera.quaternion.toArray()].every(Number.isFinite));
});
test('automatic rescue is not swept back across the map by the crowd collision pass',()=>{
 const g=fresh();foot(g,METRO_STATIONS[3]);g.dead=.01;g.player.hp=0;g.step(1/60);assert.equal(g.dead,0);assert.equal(g.player.hp,100);assert.equal(g.player.money,200);assert(g.safeSpawns.some(s=>distance(s,g.player)<10));assert(fits(g.player.x,g.player.z,0,'foot',boxes));
});
test('500 repeated trips preserve bounded actor/vehicle/effect collections and unchanged free-trip balances',()=>{
 const g=fresh();foot(g);g.player.money=20000;const actors=g.entities,vehicles=g.vehicles,effects=g.getCombat().effects;
 for(let i=0;i<500;i++){const destination=i%2?'green-beitun':'green-siwei';assert(g.metro.begin(destination));g.metro.skip();assert(g.metro.exit());g.drain();}
 assert.equal(g.metro.rides,500);assert.equal(g.player.money,20000);assert.equal(g.entities,actors);assert.equal(g.vehicles,vehicles);assert.equal(g.getCombat().effects,effects);assert.equal(effects.length,40);assert.equal(g.vehicles.length,8);
});
console.log('Transit/collision checks are deterministic simulation tests, not browser/GPU validation.');
