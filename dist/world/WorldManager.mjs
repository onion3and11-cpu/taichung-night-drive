import {CHUNK} from './chunk.mjs';
import * as T from '../three.module.js';
import {createLayout,CHUNK_SIZE} from './layout.mjs';
import {Assets,disposeGroup,disposeAssets} from './Geometry.mjs';
import {buildChunk} from './BuildingManager.mjs';
import {buildLandmark} from './LandmarkManager.mjs';
import {buildRoads} from './RoadManager.mjs';
import {LANDMARKS} from '../data/landmarks.mjs';
import {QUALITY,WORLD_BOUNDS} from '../data/zones.mjs';
import {buildSkyline} from './Skyline.mjs';

export function spatialIndex(boxes,size=48,bounds=WORLD_BOUNDS){
 Object.defineProperty(boxes,'bounds',{value:bounds});
 const buckets=new Map(),put=b=>{for(let x=Math.floor((b.x-b.w/2)/size);x<=Math.floor((b.x+b.w/2)/size);x++)for(let z=Math.floor((b.z-b.d/2)/size);z<=Math.floor((b.z+b.d/2)/size);z++){const key=x+':'+z;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(b)}};for(const b of boxes)put(b);
 Object.defineProperty(boxes,'insert',{value:list=>{for(const b of list){boxes.push(b);put(b)}}});
 Object.defineProperty(boxes,'query',{value:(x,z,r)=>{const set=new Set();for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++)for(const b of buckets.get(i+':'+j)||[])set.add(b);return set}});
 // Long sight lines visit only the cells beside the line, one short piece at a time.
 Object.defineProperty(boxes,'line',{value:(a,b,r)=>{const set=new Set(),n=Math.max(1,Math.ceil(Math.max(Math.abs(b.x-a.x),Math.abs(b.z-a.z))/size)),dx=(b.x-a.x)/n,dz=(b.z-a.z)/n;let last='';for(let k=0;k<n;k++){const x=a.x+dx*k,z=a.z+dz*k,x1=Math.floor((Math.min(x,x+dx)-r)/size),x2=Math.floor((Math.max(x,x+dx)+r)/size),z1=Math.floor((Math.min(z,z+dz)-r)/size),z2=Math.floor((Math.max(z,z+dz)+r)/size);for(let i=x1;i<=x2;i++)for(let j=z1;j<=z2;j++){const key=i+':'+j;if(key!==last)for(const o of buckets.get(key)||[])set.add(o);last=key}}return set}});return boxes;
}
export class WorldManager{
 constructor(scene,options={}){this.scene=scene;this.options=options;this.activeLandmarks=options.landmarks||LANDMARKS;this.chunkBuilder=options.chunkBuilder||buildChunk;this.landmarkBuilder=options.landmarkBuilder||buildLandmark;this.assets=new Assets();options.prepareAssets?.(this.assets);this.layout=(options.layoutFactory||createLayout)();this.boxes=spatialIndex(this.layout.boxes,32,options.bounds||WORLD_BOUNDS);this.loaded=new Map();this.landmarks=new Map();this.quality=QUALITY[1];this.tier=1;this.timer=0;
  const b=options.bounds||WORLD_BOUNDS;this.regionGrounds=new Map();this.regionSkylines=new Map();
  for(const region of options.islandBuilder?[]:options.regions||[{id:'default',bounds:b}]){const bounds=region.cityBounds||region.bounds,ground=new T.Mesh(new T.PlaneGeometry(bounds.maxX-bounds.minX+300,bounds.maxZ-bounds.minZ+300),this.assets.material('#878a7e','plaster'));if(region.cityBounds){ground.geometry.dispose();ground.geometry=new T.PlaneGeometry(bounds.maxX-bounds.minX+150,bounds.maxZ-bounds.minZ+300);ground.geometry.translate(75,0,0)}ground.rotation.x=-Math.PI/2;ground.position.set((bounds.maxX+bounds.minX)/2,-.15,(bounds.maxZ+bounds.minZ)/2);ground.receiveShadow=true;this.regionGrounds.set(region.id,ground);scene.add(ground);if(options.id){const skyline=buildSkyline(this.assets,bounds,!region.cityBounds);this.regionSkylines.set(region.id,skyline);scene.add(skyline)}}
  this.ground=this.regionGrounds.values().next().value;this.skyline=this.regionSkylines.values().next().value;this.roads=(options.roadBuilder||buildRoads)(this.assets);scene.add(this.roads.group);if(options.islandBuilder){this.island=options.islandBuilder(this.assets,this.layout,this.boxes);scene.add(this.island.group);this.island.onModels=()=>{for(const[id,g]of this.landmarks)if(this.activeLandmarks.find(l=>l.id===id)?.kind==='sight'){disposeGroup(g);this.landmarks.delete(id)}for(const[id,e]of this.loaded)if(this.layout.chunks.get(id)?.wild){disposeGroup(e.group);this.loaded.delete(id)}this.timer=0}}
  this.markers=new Map();for(const l of this.activeLandmarks){const m=new T.Mesh(new T.TorusGeometry(1.6,.08,5,32),this.assets.material('#e4ca92','glow'));m.rotation.x=-Math.PI/2;m.position.set(l.x,.11,l.z);scene.add(m);this.markers.set(l.id,m)}

 }
 setQuality(index){this.quality=QUALITY[index];this.tier=index;this.timer=0}
 update(p,dt,time,force=false){this.island?.update(p,dt,time,this.quality.view,force);this.roads.update(time,p,this.quality.view);const region=this.options.regionAt?.(p.x,p.z)?.id||'default';for(const [id,ground]of this.regionGrounds)ground.visible=id===region;for(const [id,skyline]of this.regionSkylines)skyline.visible=id===region;this.timer-=dt;if(this.timer>0&&!force)return;this.timer=.4;const q=this.quality;
  const chunks=[...this.layout.chunks.values()].map(c=>({c,d:Math.hypot(c.x-p.x,c.z-p.z)})).filter(v=>v.d<q.view+80).sort((a,b)=>a.d-b.d),all=chunks.splice(q.chunks),desired=new Set(chunks.map(v=>v.c.id));let budget=force?8:2;
  for(const [id,entry]of this.loaded)if(!desired.has(id)){disposeGroup(entry.group);this.loaded.delete(id)}
  for(const {c,d}of chunks){const old=this.loaded.get(c.id);const near=q.high*(this.assets.art?.62:1);let level=d<near?0:d<q.medium?1:2;if(old?.level===0&&d<near+18)level=0;else if(old?.level===1&&d>=near-18&&d<q.medium+18)level=1;else if(old?.level===2&&d>=q.medium-18)level=2;const range=this.assets.art&&level===0?q.fine||0:0,fine=d<range+(old?.fine?16:0);if(old&&old.level===level&&old.fine===fine)continue;if(budget--<=0)break;if(old)disposeGroup(old.group);this.assets.fineModels=fine;this.assets.tier=!this.assets.art?-1:fine?2:q.fine?1:0;const group=this.chunkBuilder(c,this.assets,level);this.scene.add(group);this.loaded.set(c.id,{group,level,fine})}
  // Distant blocks stand in wherever the detailed ones have not been built.
  const gap=chunks.find(v=>!this.loaded.has(v.c.id))||all[0];if(this.island)this.island.cover=Math.min(q.view-30,gap?Math.max(0,gap.d-CHUNK*.75):1e9);
  const tier=this.assets.art?this.tier:-1;this.assets.tier=tier;
  for(const l of this.activeLandmarks){const d=Math.hypot(l.modelX-p.x,l.modelZ-p.z),at=this.landmarks.get(l.id),stale=at&&at.userData.tier!==tier,old=stale?null:at,anchor=this.options.id&&(l.id==='station'&&(!this.options.regions||region==='central'&&Math.hypot(l.modelX-p.x,l.modelZ-p.z)<2600)||['regionalStation','metroStation'].includes(l.kind)&&l.region===region);if((anchor||d<q.view+100+(l.far||0))&&!old){if(stale)disposeGroup(at);const group=this.landmarkBuilder(l,this.assets);group.userData.tier=tier;this.scene.add(group);this.landmarks.set(l.id,group)}else if(!anchor&&d>q.view+165+(l.far||0)&&at){disposeGroup(at);this.landmarks.delete(l.id)}this.markers.get(l.id).visible=d<110;}
 }
 lamps(){return[...this.loaded.values()].flatMap(v=>v.group.userData.lamps||[]).concat([...this.landmarks.values()].flatMap(v=>v.userData.lamps||[]),this.island?this.island.lamps():[])}
 steam(){const l=[];for(const v of this.loaded.values())if(v.group.userData.steam)l.push(...v.group.userData.steam);return l}
 dispose(){this.island?.dispose();for(const entry of this.loaded.values())disposeGroup(entry.group);for(const group of this.landmarks.values())disposeGroup(group);this.loaded.clear();this.landmarks.clear();for(const marker of this.markers.values()){marker.geometry.dispose();marker.removeFromParent()}this.markers.clear();disposeGroup(this.roads.group);for(const skyline of this.regionSkylines.values())disposeGroup(skyline);for(const ground of this.regionGrounds.values()){ground.geometry.dispose();ground.removeFromParent()}this.regionSkylines.clear();this.regionGrounds.clear();disposeAssets(this.assets)}
 stats(){return{chunks:this.loaded.size,landmarks:this.landmarks.size,buildings:this.layout.buildings.length}}
}
