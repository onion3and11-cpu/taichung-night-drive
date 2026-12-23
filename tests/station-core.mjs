import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {CityGame} from '../dist/core/CityGame.mjs';
import {SLICE_CONFIG as ACTIVE_CONFIG,SLICE_BOUNDS} from '../dist/data/stationSlice.mjs';
import {fits,bodiesOverlap,safeVehicleExit,angleDelta} from '../dist/core.mjs';
import {CameraController} from '../dist/player/CameraController.mjs';
import {GameLoop} from '../dist/core/GameLoop.mjs';
import {SaveManager} from '../dist/core/SaveManager.mjs';
const SLICE_CONFIG={...ACTIVE_CONFIG,population:false};
const boxList=(items=[])=>Object.assign(items,{bounds:SLICE_BOUNDS}),test=(name,fn)=>{fn();console.log('PASS',name)};
test('normal movement at every world boundary never triggers a rescue teleport',()=>{
 for(const position of [{x:97.5,z:120},{x:SLICE_BOUNDS.minX+.5,z:120},{x:-60,z:42.5},{x:-60,z:249.5}]){const g=new CityGame(boxList(),null,Math.random,SLICE_CONFIG);g.player.vehicle=null;Object.assign(g.player,position);g.ensureSafe();g.drain();for(let i=0;i<200;i++)g.step(1/60,{forward:i%2?1:-1,turn:0,cameraYaw:0});assert.equal(g.drain().some(e=>e.type==='recover'),false);assert(Math.hypot(g.player.x-position.x,g.player.z-position.z)<1)}
});
test('exiting cannot cross a thin wall or intersect another vehicle hull',()=>{
 const v={type:'bike',x:0,z:100,yaw:0},wall={x:.72,z:100,w:.08,d:7,h:5},other={type:'car',x:-2.2,z:102,yaw:0};const q=safeVehicleExit(v,v,[v,other],boxList([wall]));assert(q);assert(q.x<.5);assert(!bodiesOverlap(q,'foot',other,'car',.05));
});
test('camera avoids thin facades, corners and overhead arcades without flipping',()=>{
 const walls=[{x:0,z:120,w:.2,d:24,h:10},{x:5,z:114,w:10,d:.25,h:8},{x:5,z:120,w:8,d:8,y:3.4,h:.25,camera:true,solid:false}],camera=new T.PerspectiveCamera(56,1.7,.12,500),c=new CameraController(camera,walls);
 for(let i=0;i<720;i++){const p={x:1+Math.sin(i*.01)*.25,z:120+Math.cos(i*.01)*3,yaw:0,height:0,speed:0};c.yaw=i*.03;c.pitch=.25;c.update(p,null,1/60,i/60);for(const box of c.obstacles)assert(!box.containsPoint(camera.position),'camera entered geometry');assert(camera.position.y>.3);assert([...camera.quaternion.toArray()].every(Number.isFinite))}
 const yaw=c.yaw;c.look(1e12,NaN,0);assert.equal(c.yaw,yaw);c.look(1e12,1e12,0);assert(Math.abs(angleDelta(yaw,c.yaw))<.5);assert(c.pitch<Math.PI/2);
});
test('invalid velocity is stopped locally; invalid position restores the previous safe pose',()=>{
 const g=new CityGame(boxList(),null,Math.random,SLICE_CONFIG);const before={...g.player};g.player.speed=NaN;g.ensureSafe();assert.equal(g.player.speed,0);g.player.x=NaN;g.ensureSafe();assert.equal(g.player.x,before.x);assert.equal(g.player.vehicle,before.vehicle);
});
test('slice saves preserve old city saves and restore money, slots, position and a broken vehicle',()=>{
 const store=new Map([['taichung3d-v3',JSON.stringify({version:3,money:760,visited:['逢甲夜市'],player:{x:-742,z:-167,yaw:0},vehicles:[]})]]),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},save=new SaveManager(storage,'taichung3d-station-v1');const g=new CityGame(boxList(),save.load(),Math.random,SLICE_CONFIG);g.assignSlot(0,'rifle');g.activeVehicle().hp=0;Object.assign(g.player,{x:20,z:150});g.syncVehicle();assert(save.save(g));const loaded=new CityGame(boxList(),save.load(),Math.random,SLICE_CONFIG);assert.equal(loaded.player.x,20);assert.equal(loaded.player.money,760);assert.equal(loaded.slots[0],'rifle');assert.equal(loaded.activeVehicle().hp,0);assert.equal(JSON.parse(store.get('taichung3d-v3')).player.x,-742);loaded.player.x=NaN;assert.equal(save.save(loaded),false);assert.equal(JSON.parse(save.load()).player.x,20);
});
test('overlapping saved vehicles move to free ground while the player and inventory remain in place',()=>{
 const original=new CityGame(boxList(),null,Math.random,SLICE_CONFIG),s=JSON.parse(original.serialize());s.vehicles.push({...s.vehicles[0],id:'owned-car',type:'car'});s.vehicles[1].x=s.player.x;s.vehicles[1].z=s.player.z;
 for(const vehicle of ['bike0',null]){s.player.vehicle=vehicle;const g=new CityGame(boxList(),JSON.stringify(s),Math.random,SLICE_CONFIG);assert.equal(g.player.x,s.player.x);assert.equal(g.player.z,s.player.z);assert.equal(g.vehicles.length,3);for(const a of g.vehicles){assert(fits(a.x,a.z,a.yaw,a.type,g.boxes));for(const b of g.vehicles)if(a!==b)assert(!bodiesOverlap(a,a.type,b,b.type));if(!vehicle)assert(!bodiesOverlap(g.player,'foot',a,a.type));}const loaded=new CityGame(boxList(),g.serialize(),Math.random,SLICE_CONFIG);assert.equal(loaded.vehicles.length,3);assert.equal(new Set(loaded.vehicles.map(v=>v.id)).size,3);}
});
test('animation loop stop/restart owns exactly one scheduled callback',()=>{
 const queue=new Map();let id=0,steps=0;globalThis.requestAnimationFrame=fn=>{queue.set(++id,fn);return id};globalThis.cancelAnimationFrame=i=>queue.delete(i);const loop=new GameLoop(()=>steps++,()=>{});loop.paused=false;
 for(let i=0;i<100;i++){loop.start();loop.start();assert.equal(queue.size,1);const [key,fn]=[...queue][0];queue.delete(key);fn(i*100);loop.stop();assert.equal(queue.size,0)}assert.equal(steps,0,'resuming must reset the frame clock');
});
test('one-hour stationary simulation keeps populations disabled and collections bounded',()=>{
 const g=new CityGame(boxList(),null,Math.random,SLICE_CONFIG);for(let i=0;i<216000;i++){g.step(1/60,{});if(i%600===0)g.drain()}assert.equal(g.entities.length,0);assert.equal(g.vehicles.length,2);assert.equal(g.cityCompleted.length,0);assert(fits(g.player.x,g.player.z,g.player.yaw,'bike',g.boxes));assert(Math.abs(g.clock-3600)<.01);
});
