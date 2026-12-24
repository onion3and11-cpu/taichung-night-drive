import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {CityGame} from '../dist/core/CityGame.mjs';
import {REGIONAL_CONFIG as DISTRICT_CONFIG} from '../dist/data/regions.mjs';
import {createRegionalLayout as createStationLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CameraController} from '../dist/player/CameraController.mjs';
import {groundHeight} from '../dist/world/StreetDesign.mjs';
import {actorRadius,blocked,bodiesOverlap,distance,fits,footPathClear} from '../dist/core.mjs';
import {moveActor} from '../dist/core/ActorCollision.mjs';
import {seeded} from '../dist/world/layout.mjs';
const config={...DISTRICT_CONFIG,population:false},layout=createStationLayout(config),boxes=spatialIndex(layout.boxes,32,config.bounds),test=(name,fn)=>{fn();console.log('PASS',name)},fresh=()=>new CityGame(boxes,null,seeded(36),config);
test('arcade walking heights agree with their visible surfaces',()=>{
 const floors=boxes.filter(b=>b.layer==='arcade-floor');assert(floors.length>200);for(const floor of floors){assert(Math.abs((floor.y+floor.h)-.14)<1e-8);assert.equal(groundHeight(floor.x,floor.z,config.roads,boxes),.14)}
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
 const g=fresh();for(const v of g.vehicles)v.occupied=false;Object.assign(g.player,{x:-340,z:92,vehicle:null});g.ensureSafe();g.dead=.01;g.player.hp=0;g.step(1/60);assert.equal(g.dead,0);assert.equal(g.player.hp,100);assert(fits(g.player.x,g.player.z,0,'foot',boxes));
});
