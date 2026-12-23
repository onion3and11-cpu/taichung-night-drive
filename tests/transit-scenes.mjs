import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {MetroView} from '../dist/transit/MetroView.mjs';
import {MetroSystem} from '../dist/transit/MetroSystem.mjs';
import {Assets,disposeAssets} from '../dist/world/Geometry.mjs';
import {TRANSIT_STATIONS,REGIONAL_CONFIG} from '../dist/data/regions.mjs';
import {journeyFrame,stationTrackPosition,travelFraction} from '../dist/transit/JourneyTimeline.mjs';
const noop=()=>{},context=new Proxy({},{get:(_,key)=>key==='measureText'?s=>({width:s.length*12}):noop,set:()=>true});
globalThis.document={createElement:()=>({width:2048,height:2048,getContext:()=>context})};
const assets=new Assets(),view=new MetroView(assets,TRANSIT_STATIONS),control={yaw:.2,pitch:.1};
const game={config:REGIONAL_CONFIG,player:{x:0,z:0,vehicle:null},dead:0,time:19.4};
const m=new MetroSystem(game);function trip(from,to,elapsed=0){const a=m.station(from),b=m.station(to);m.trip={from,to,elapsed,duration:m.duration(a,b)};game.player={...a.entry,vehicle:null};return m.trip}
const test=(name,fn)=>{fn();console.log('PASS '+name)};
test('all directed metro and rail routes have a finite, monotonic path with different start, middle and destination scenes',()=>{
 for(const from of TRANSIT_STATIONS)for(const to of TRANSIT_STATIONS.filter(s=>s.id!==from.id&&s.line===from.line)){
  const t=trip(from.id,to.id),labels=new Set();let previous=stationTrackPosition(from),previousCamera=null;
  for(let i=0;i<=Math.ceil((t.duration+7)*60);i++){t.elapsed=Math.min(i/60,t.duration+7);view.update(m,control,16/9);const f=view.frame;labels.add(f.stage);assert((f.position-previous)*f.direction>=-1e-9,'track moved backwards');assert(Math.abs(f.position-previous)<1.1,'scenery snapped instead of moving continuously');previous=f.position;assert([...view.camera.position.toArray(),...view.camera.quaternion.toArray()].every(Number.isFinite));if(previousCamera)assert(view.camera.position.distanceTo(previousCamera)<.07,'boarding camera jumped');previousCamera=view.camera.position.clone();
   const bank=view.journey.banks.get(f.line);assert(Math.abs(bank.group.position.z+f.direction*f.position)<1e-9);assert(view.journey.banks.get(f.line).group.visible);
   if(m.phase==='arriving'&&t.elapsed>4.5+t.duration+1.21){assert.equal(f.position,f.end);assert(view.doors.some(d=>d.side===f.platformSide&&Math.abs(d.group.position.z-d.z)>.001));}
  }
  assert.equal(view.frame.position,stationTrackPosition(to));assert(labels.has('departure'));assert(labels.has('arrived'));assert(labels.size>=5,from.id+' '+to.id+' lacked scenery changes');
  const source=view.journey.banks.get(from.line).parts.find(p=>p.station===from.id),destination=view.journey.banks.get(to.line).parts.find(p=>p.station===to.id);assert.notEqual(source.group,destination.group);assert(assets.labels.has(from.name));assert(assets.labels.has(to.name));
 }
});
test('scenery does not repeat after the old 6/10 metre periods and opposite trips traverse the same route in reverse',()=>{
 const t=trip('green-beitun','green-siwei',8);view.update(m,control,1.6);const first=view.journey.banks.get('green').group.position.z;t.elapsed=8.5;view.update(m,control,1.6);const second=view.journey.banks.get('green').group.position.z;assert(second<first-6);
 const samples=[];for(const elapsed of [4.5,9,15,22,29]){t.elapsed=elapsed;samples.push(journeyFrame(m).position)}const back=trip('green-siwei','green-beitun');for(let i=0;i<samples.length;i++){back.elapsed=[4.5,9,15,22,29][i];assert(Math.abs(journeyFrame(m).position+samples[i]-720)<1e-8)}
 assert.equal(travelFraction(0,20),0);assert.equal(travelFraction(27,20),1);
});
test('window view looks through a clear window; reverse trips board the correct side; carriage switch preserves manual look',()=>{
 for(const [from,to]of [['green-beitun','green-siwei'],['green-siwei','green-beitun']]){const t=trip(from,to,0);view.update(m,control,1.8);const side=view.frame.platformSide;assert.equal(Math.sign(view.camera.position.x),side);assert(view.doors.filter(d=>d.side===side).every(d=>Math.abs(d.group.position.z-d.z)>.6));assert(view.doors.filter(d=>d.side!==side).every(d=>d.group.position.z===d.z));
  t.elapsed=8;view.update(m,control,1.8);const direction=view.camera.getWorldDirection(new T.Vector3());assert(direction.x*side>.99);assert(view.camera.position.z>-4.1&&view.camera.position.z<-1.8);view.scene.updateMatrixWorld(true);const hits=new T.Raycaster(view.camera.position,direction,0,3).intersectObject(view.train,true);assert(hits.length&&hits[0].object.material.transparent,'window view is blocked by opaque carriage geometry');assert(view.doors.every(d=>d.group.position.z===d.z));const yaw=view.camera.quaternion.clone();control.yaw+=.3;view.update(m,control,1.8);assert(view.camera.quaternion.angleTo(yaw)>.2);
  view.setView('carriage',control);for(let i=0;i<90;i++){t.elapsed+=1/60;view.update(m,control,1.8)}assert(view.viewBlend<.001);assert(view.camera.getWorldDirection(new T.Vector3()).z>.99);view.setView('window',control);for(let i=0;i<90;i++){t.elapsed+=1/60;view.update(m,control,1.8)}assert(view.viewBlend>.999);
 }
});
test('view controls still work while parked at the destination, and freeze during pause',()=>{const t=trip('green-beitun','green-siwei');t.elapsed=t.duration+7;view.update(m,control,1.7);view.setView('carriage',control);const before=view.camera.position.clone();for(let i=0;i<30;i++)view.update(m,control,1.7,0);assert(view.camera.position.equals(before));for(let i=0;i<90;i++)view.update(m,control,1.7,1/60);assert(view.viewBlend<.001);assert.equal(view.frame.position,view.frame.end);});
test('pause and refresh reconstruct exactly the current scenery, while skipping settles at the actual destination platform',()=>{
 for(const from of ['green-beitun','green-siwei','rail-fengyuan','rail-changhua']){const to=from==='green-beitun'?'green-siwei':from==='green-siwei'?'green-beitun':from==='rail-fengyuan'?'rail-changhua':'rail-fengyuan',t=trip(from,to,11);view.update(m,control,1.7);const before=journeyFrame(m),position=view.camera.position.clone();for(let i=0;i<30;i++)view.update(m,control,1.7);assert(view.camera.position.equals(position));assert.equal(journeyFrame(m).position,before.position);
  const saved=m.serialize(),restored=new MetroSystem(game,saved);assert(restored.active);assert.deepEqual(journeyFrame(restored),before);view.update(restored,control,1.7);assert.equal(view.frame.position,before.position);restored.trip.elapsed=restored.trip.duration+7;view.update(restored,control,1.7);assert.equal(view.frame.position,view.frame.end);assert.equal(view.fade,1);view.advanceFade(true,0);assert.equal(view.fade,1);for(let i=0;i<30;i++)view.advanceFade(true,1/60);assert.equal(view.fade,0);view.advanceFade(false,0);assert.equal(view.fade,1);
 }
});
test('300 rides and view switches allocate no new scene objects, geometry, materials, or lights; disposal releases owned resources',()=>{
 const objects=[];view.scene.traverse(o=>objects.push(o));const materials=[...assets.materials.values()],geometries=Object.values(assets.geometries),owned=[];let disposed=0;view.scene.traverse(o=>{if(o.isInstancedMesh){owned.push(o);o.addEventListener('dispose',()=>disposed++)}if(o.userData.ownedGeometry){owned.push(o.geometry);o.geometry.addEventListener('dispose',()=>disposed++)}});
 for(let i=0;i<300;i++){const s=i%2?['rail-changhua','rail-fengyuan']:['green-beitun','green-siwei'],t=trip(...s);for(const time of [0,4,7,13,t.duration+5,t.duration+7]){t.elapsed=time;view.update(m,control,i%2?9/16:16/9);view.setView(i%3?'window':'carriage',control);view.advanceFade(true,1/60)}}
 const after=[];view.scene.traverse(o=>after.push(o));assert.deepEqual(after,objects);assert.deepEqual([...assets.materials.values()],materials);assert.deepEqual(Object.values(assets.geometries),geometries);assert.equal(objects.filter(o=>o.isLight).length,2);assert(assets.labels.size<=256);view.dispose();assert.equal(disposed,owned.length);assert.equal(view.journey.banks.size,0);disposeAssets(assets);
});
console.log('Actual Three.js geometry/camera and deterministic travel checks; no browser screenshot or GPU benchmark.');
