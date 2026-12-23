import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {CityGame} from '../dist/core/CityGame.mjs';
import {CameraController} from '../dist/player/CameraController.mjs';
import {createStationLayout} from '../dist/world/StationLayout.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {frontage} from '../dist/world/TaiwaneseBuildingKit.mjs';
import {hipRoof} from '../dist/world/StationLandmark.mjs';
import {buildRoadGraph,roadRoute} from '../dist/world/RoadGraph.mjs';
import {SLICE_CONFIG,SLICE_ROADS,SLICE_BOUNDS} from '../dist/data/stationSlice.mjs';
import {fits,distance,angleDelta,clamp} from '../dist/core.mjs';
import {seeded} from '../dist/world/layout.mjs';
const layout=createStationLayout(),boxes=spatialIndex(layout.boxes,48,SLICE_BOUNDS),graph=buildRoadGraph(SLICE_ROADS),test=(name,fn)=>{fn();console.log('PASS',name)};
test('only the station block loads, and all road interiors and spawn positions remain traversable',()=>{
 assert.equal(SLICE_CONFIG.landmarks.length,1);assert.equal(SLICE_ROADS.length,4);assert.equal(SLICE_CONFIG.populationSettings.pedestrians,10);assert(layout.buildings.length>=30);
 const g=new CityGame(boxes,null,seeded(34),SLICE_CONFIG);for(const v of g.vehicles.filter(v=>v.active!==false))assert(fits(v.x,v.z,v.yaw,v.type,boxes));for(const s of SLICE_CONFIG.safeSpawns)assert(fits(s.x,s.z,s.yaw,'foot',boxes));assert(roadRoute(g.player,SLICE_CONFIG.landmarks[0],boxes,graph).length);
 for(const r of SLICE_ROADS)for(let t=r.start+10;t<r.end-10;t+=2)for(const side of [-1,1]){const p=r.axis==='x'?{x:t,z:r.fixed+side*r.width/4}:{x:r.fixed+side*r.width/4,z:t};assert(fits(p.x,p.z,r.axis==='x'?Math.PI/2:0,'car',boxes),r.name+' blocked lane')}
});
test('covered arcades are walkable while their upper floors stop the camera',()=>{
 for(const v of layout.buildings){const f=frontage(v),p={x:v.x+f.nx*(f.depth/2-1.2),z:v.z+f.nz*(f.depth/2-1.2),yaw:v.facing,height:0,speed:0};assert(fits(p.x,p.z,p.yaw,'foot',boxes),'blocked arcade '+v.id);
  const camera=new T.PerspectiveCamera(56,1.8,.12,500),c=new CameraController(camera,boxes);c.pitch=.8;c.yaw=p.yaw;c.update(p,null,1/60,0);for(const b of c.obstacles)assert(!b.containsPoint(camera.position),'camera entered arcade '+v.id);
 }
});
test('station roof triangles face outward and carry complete texture coordinates',()=>{
 const roof=hipRoof(23,28,5,.55),p=roof.attributes.position,n=roof.attributes.normal;assert.equal(roof.attributes.uv.count,p.count);
 for(let i=0;i<p.count;i+=3){const centre=new T.Vector3();for(let j=0;j<3;j++)centre.add(new T.Vector3().fromBufferAttribute(p,i+j));centre.divideScalar(3).sub(new T.Vector3(0,2.5,0));assert(centre.dot(new T.Vector3().fromBufferAttribute(n,i))>0,'inward roof triangle')}
 roof.dispose();
});
test('19-minute moving soak stays finite and collision-safe without recovery teleports',()=>{
 const routes=[{x:-40,z:96},{x:-124,z:96},{x:-124,z:208},{x:-4,z:208},{x:-4,z:96}],results=[];
 for(const type of ['foot','bike','car']){const g=new CityGame(boxes,null,seeded(82),{...SLICE_CONFIG,population:false});g.vehicles.forEach(v=>v.occupied=false);Object.assign(g.player,{x:-50,z:96,yaw:-Math.PI/2,vehicle:type==='foot'?null:type==='bike'?'bike0':'car0'});g.syncVehicle();g.ensureSafe();g.drain();let target=1,travelled=0,recoveries=0,stuck=0,reverseTicks=0;
  for(let i=0;i<20000;i++){const p=g.player,old={x:p.x,z:p.z},goal=routes[target];if(distance(p,goal)<(type==='foot'?1:4))target=(target+1)%routes.length;const yaw=Math.atan2(goal.x-p.x,goal.z-p.z),delta=angleDelta(p.yaw,yaw),dt=[1/60,1/30,1/120][i%3];
   g.player.hp=100;g.player.inv=2;if(g.activeVehicle())g.activeVehicle().hp=100;if(stuck>90&&!reverseTicks){reverseTicks=120;stuck=0}const reversing=reverseTicks-->0,slow=type!=='foot'&&Math.abs(p.speed)>4.2;g.step(dt,{forward:reversing?-1:slow?0:1,brake:slow,turn:type==='foot'?0:clamp(-delta*1.6,-1,1)*(reversing?-1:1),cameraYaw:yaw,sprint:type==='foot'});
   const moved=distance(old,p);travelled+=moved;stuck=moved<.005?stuck+1:0;assert(moved<1.2,'nonphysical position jump');assert([p.x,p.z,p.yaw,p.speed,p.height].every(Number.isFinite));assert(fits(p.x,p.z,p.yaw,type,boxes),'crossed static geometry');assert(p.height>=0);recoveries+=g.drain().filter(e=>e.type==='recover').length;
  }
  assert.equal(recoveries,0);assert(travelled>200,JSON.stringify({type,travelled,player:g.player,target}));assert.equal(g.vehicles.length,2);assert.equal(g.entities.length,0);results.push({type,seconds:Math.round(g.clock),metres:Math.round(travelled)});
 }
 console.log('Moving soak:',results);
});
