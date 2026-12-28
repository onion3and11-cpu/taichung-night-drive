import * as T from '../three.module.js';
import {Builder} from './Geometry.mjs';
import {SLICE_ROADS,SLICE_BOUNDS,SLICE_CONFIG} from '../data/stationSlice.mjs';
import {roadPoint} from '../data/roads.mjs';
import {buildRoadGraph,signalPhase} from './RoadGraph.mjs';
import {pathAt} from '../data/west.mjs';
import {ROAD_Y,roadIntervals,roadMarkings,roadSurfaceCells} from './StreetDesign.mjs';

// On the hill the asphalt needs enough points to follow the slope.
const fine=cells=>cells.flatMap(c=>{if(c.x0>-2140)return[c];const nx=Math.ceil((c.x1-c.x0)/8),nz=Math.ceil((c.z1-c.z0)/12),out=[];for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)out.push({x0:c.x0+(c.x1-c.x0)*i/nx,x1:c.x0+(c.x1-c.x0)*(i+1)/nx,z0:c.z0+(c.z1-c.z0)*j/nz,z1:c.z0+(c.z1-c.z0)*(j+1)/nz});return out});
// Which road a piece belongs to, unless several cross there: the worn tracks run along it.
const laneOf=(roads,c)=>{const x=(c.x0+c.x1)/2,z=(c.z0+c.z1)/2,on=roads.filter(r=>{const a=r.axis==='x'?x:z,o=r.axis==='x'?z:x;return a>r.start&&a<r.end&&Math.abs(o-r.fixed)<r.width/2});return on.length===1?on[0]:null};
function surface(cells,y,material,roads=null){cells=fine(cells);const positions=[],uvs=[],lanes=[];if(roads)for(const c of cells){const r=laneOf(roads,c);for(const[x,z]of[[c.x0,c.z0],[c.x0,c.z1],[c.x1,c.z1],[c.x0,c.z0],[c.x1,c.z1],[c.x1,c.z0]])lanes.push(r?(r.axis==='x'?z:x)-r.fixed:0,r?r.width/2:0)}for(const c of cells)for(const [x,z]of [[c.x0,c.z0],[c.x0,c.z1],[c.x1,c.z1],[c.x0,c.z0],[c.x1,c.z1],[c.x1,c.z0]]){positions.push(x,y,z);uvs.push(x/8,z/8)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));if(roads)g.setAttribute('lane',new T.Float32BufferAttribute(lanes,2));g.computeVertexNormals();const mesh=new T.Mesh(g,material);mesh.receiveShadow=true;mesh.userData.ownedGeometry=true;return mesh}
// One builder per 200 m tile. Three.js can then cull each tile, and far tiles are hidden outright.
class Tiles{constructor(assets){this.assets=assets;this.map=new Map()}at(x,z){const k=Math.floor(x/200)+':'+Math.floor(z/200);let t=this.map.get(k);if(!t)this.map.set(k,t={b:new Builder(this.assets),x:Math.floor(x/200)*200+100,z:Math.floor(z/200)*200+100});return t.b}
 box(x,y,z,w,h,d,...r){// Long centre lines are cut at tile edges.
  const yaw=r[2]||0;const hill=x-w/2<-2140&&x+w/2>-4000&&!yaw&&(w>12||d>16);if(hill||!yaw&&(w>200||d>200)){const along=w>d,L=along?w:d,n=Math.ceil(L/(hill?9:100)),s=L/n;for(let i=0;i<n;i++){const o=-L/2+s*(i+.5);this.at(along?x+o:x,along?z:z+o).box(along?x+o:x,y,along?z:z+o,along?s:w,h,along?d:s,...r)}return}this.at(x,z).box(x,y,z,w,h,d,...r)}
 cylinder(x,y,z,...r){this.at(x,z).cylinder(x,y,z,...r)}label(t,x,y,z,...r){this.at(x,z).label(t,x,y,z,...r)}
 finish(){const g=new T.Group();this.tiles=[...this.map.values()].map(t=>{const o=t.b.finish();g.add(o);return{o,x:t.x,z:t.z}});return g}}
// The nearest crossings carry the full signal model; farther ones keep a plain box with the same lamps.
class SignalModels{constructor(assets,corners){this.corners=corners;this.assets=assets;this.group=new T.Group();this.at={x:1e9,z:1e9}}
 make(){const m=this.assets.material('#ffffff','model');this.pole=new T.InstancedMesh(this.assets.geometries['bl:signal_pole:body'],m,14);this.head=new T.InstancedMesh(this.assets.geometries['bl:signal_head:body'],m,28);this.pole.castShadow=this.head.castShadow=true;this.group.add(this.pole,this.head)}
 update(p){const on=this.assets.tier>0;this.group.visible=on;if(!on||Math.hypot(p.x-this.at.x,p.z-this.at.z)<7)return;if(!this.pole)this.make();this.at={x:p.x,z:p.z};const near=this.corners.map(c=>({c,d:Math.hypot(c.x-p.x,c.z-p.z)})).filter(q=>q.d<105).sort((a,b)=>a.d-b.d).slice(0,14),o=new T.Object3D();let n=0,k=0;
  for(const{c:{x,z,s}}of near){o.position.set(x,0,z);o.rotation.set(0,s>0?Math.PI:0,0);o.updateMatrix();this.pole.setMatrixAt(n++,o.matrix);o.position.set(x+s*.12,6.45,z-s*2.7);o.rotation.set(0,s*Math.PI/2,0);o.updateMatrix();this.head.setMatrixAt(k++,o.matrix);o.position.set(x-s*2.7,6.12,z+s*.12);o.rotation.set(0,s>0?0:Math.PI,0);o.updateMatrix();this.head.setMatrixAt(k++,o.matrix)}
  this.pole.count=n;this.head.count=k;for(const m of [this.pole,this.head]){m.instanceMatrix.needsUpdate=true;if(m.count)m.computeBoundingSphere()}}}
export function buildStationRoads(assets,config=SLICE_CONFIG){const roads=config.roads||SLICE_ROADS,group=new T.Group(),b=assets.art?new Tiles(assets):new Builder(assets),graph=buildRoadGraph(roads),design=roadMarkings(roads),signalBuilders={x:{red:new Builder(assets),green:new Builder(assets)},z:{red:new Builder(assets),green:new Builder(assets)}},corners=[];
 group.add(surface(roadSurfaceCells(roads),ROAD_Y,assets.roadMaterial,roads),surface(roadSurfaceCells(roads,true),.14,assets.material('#ada999','stone')));
 for(const m of design.marks)b.box(m.x,m.y,m.z,m.w,m.h,m.d,m.color,'solid',m.yaw);
 for(const p of design.reflectors){b.box(p.x,ROAD_Y+.012,p.z,.13,.024,.17,'#b29c67');b.box(p.x,ROAD_Y+.026,p.z,.085,.003,.09,'#e3d4a4','glow')}
 for(const r of roads)for(const [a,end]of roadIntervals(r,0,roads))for(let t=a;t<end-.1;t+=2){const length=Math.min(1.96,end-t),mid=t+length/2;for(const side of [-1,1]){
  const p=roadPoint(r,mid);p[r.axis==='x'?'z':'x']+=side*(r.width/2+.12);
  if(r.west&&pathAt(p.x,p.z,.6))continue;const crossing=design.crosswalks.some(c=>c.road===r.id&&Math.abs(c.t-mid)<2);const height=crossing?.055:.14;
  b.box(p.x,height/2,p.z,r.axis==='x'?length:.24,height,r.axis==='z'?length:.24,'#c2bba8','stone');
  if(!crossing&&Math.floor(t/4)%2===0)b.box(p.x,height+.002,p.z,r.axis==='x'?length:.24,.004,r.axis==='z'?length:.24,'#a95b47');
  if(Math.floor(t)%12<2){const q=roadPoint(r,mid);q[r.axis==='x'?'z':'x']+=side*(r.width/2-.32);b.box(q.x,ROAD_Y+.001,q.z,r.axis==='x'?.72:.42,.002,r.axis==='z'?.72:.42,'#263738');for(let k=-.25;k<.3;k+=.1){const v={...q};v[r.axis]+=k;b.box(v.x,ROAD_Y+.005,v.z,r.axis==='x'?.035:.36,.006,r.axis==='z'?.035:.36,'#768177')}}
 }}
 for(const n of graph.nodes){const h=roads.find(r=>r.axis==='x'&&n.roads.includes(r.id)),v=roads.find(r=>r.axis==='z'&&n.roads.includes(r.id));if(!h||!v)continue;
  for(const s of [-1,1]){const x=n.x+s*(v.width/2+1.3),z=n.z+s*(h.width/2+1.3);if(assets.art){corners.push({x,z,s});b.cylinder(x,3.45,z,.14,6.9,.14,'#596b68');for(const axis of ['x','z']){const X=axis==='x',y=X?6.45:6.12,out=-s*2.7,hx=X?x+s*.12:x+out,hz=X?z+out:z+s*.12;b.box(X?x:x+out/2,y+.02,X?z+out/2:z,X?.09:3.5,.09,X?3.5:.09,'#596b68');b.box(hx+(X?s*.02:0),y,hz+(X?0:s*.02),X?.13:1.3,.4,X?1.3:.13,'#2b3635');const g=signalBuilders[axis],f=s*.12;g.red.sphere(X?hx+f:hx-s*.42,y,X?hz+s*.42:hz+f,X?.12:.27,.27,X?.27:.12,'#ff5a3c','glow');g.green.sphere(X?hx+f:hx+s*.42,y,X?hz-s*.42:hz+f,X?.12:.27,.27,X?.27:.12,'#4fe0a0','glow')}}
   else{b.cylinder(x,3.2,z,.15,6.4,.15,'#596b68');b.box(x,6.5,z,2.6,.5,.5,'#304442');for(const axis of ['x','z']){const y=axis==='x'?6.5:5.8;b.box(x,y,z,axis==='x'?.5:2.6,.5,axis==='z'?.5:2.6,'#304442');signalBuilders[axis].red.sphere(x+(axis==='x'?s*.3:-.6),y,z+(axis==='z'?s*.3:-.6),.3,.3,.3,'#d77758','glow');signalBuilders[axis].green.sphere(x+(axis==='x'?s*.3:.6),y,z+(axis==='z'?s*.3:.6),.3,.3,.3,'#a4c79a','glow')}}
   b.label(h.name,x,4.95,z,4.6,s<0?0:Math.PI,.85);b.label(v.name,x,4.05,z,3.8,s<0?0:Math.PI,.7);
  }
 }
 const bounds=config.cityBounds||config.bounds||SLICE_BOUNDS;if(!config.open){for(const x of config.cityBounds?[bounds.maxX-1]:[bounds.minX+1,bounds.maxX-1])b.box(x,1.1,(bounds.minZ+bounds.maxZ)/2,.7,2.2,bounds.maxZ-bounds.minZ,'#858b7e','brick');for(const z of [bounds.minZ+1,bounds.maxZ-1])b.box((bounds.minX+bounds.maxX)/2,1.1,z,bounds.maxX-bounds.minX-2,2.2,.7,'#858b7e','brick');
 for(const r of roads)for(const t of [r.start+1,r.end-1]){if(roads.some(other=>other!==r&&other.axis!==r.axis&&Math.abs(other.fixed-t)<3&&r.fixed>=other.start&&r.fixed<=other.end)||(config.paths||[]).some(q=>[q.points[0],q.points.at(-1)].some(k=>Math.abs(k[r.axis]-t)<3&&k[r.axis==='x'?'z':'x']===r.fixed))||roads.some(o=>o!==r&&o.axis===r.axis&&o.fixed===r.fixed&&(Math.abs(o.start-t)<3||Math.abs(o.end-t)<3)))continue;const p=roadPoint(r,t);b.box(p.x,.5,p.z,r.axis==='x'?.6:r.width,1,r.axis==='z'?.6:r.width,'#b99b73');for(let across=-r.width/2+1;across<r.width/2;across+=2){const q={...p};q[r.axis==='x'?'z':'x']+=across;b.box(q.x,.75,q.z,r.axis==='x'?.65:1,.15,r.axis==='z'?.65:1,'#d7caaa','glow')}b.label('路段暫停開放',p.x,1.65,p.z,7,0,.8);}}
 group.add(b.finish());const signals=[];for(const axis of ['x','z']){const red=signalBuilders[axis].red.finish(),green=signalBuilders[axis].green.finish();group.add(red,green);signals.push({axis,red,green})}
 const models=assets.art?new SignalModels(assets,corners):null;if(models)group.add(models.group);
 return{group,graph,design,update(time,p,view=420){if(p&&models)models.update(p);if(p&&b.tiles)for(const t of b.tiles)t.o.visible=Math.hypot(t.x-p.x,t.z-p.z)<view+140;for(const s of signals){const green=signalPhase(s.axis,time);s.red.visible=!green;s.green.visible=green}}};
}
