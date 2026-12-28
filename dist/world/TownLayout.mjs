// Lays out one town: shop rows along the streets, houses behind them, street furniture, a shop, and room for its sights.
import {BUILDING_TYPES,ARCADES,buildingColliders,frontage} from './TaiwaneseBuildingKit.mjs';
import {roadFootprint} from './StationLayout.mjs';
import {intersects,seeded} from './layout.mjs';
import {roadPoint} from '../data/roads.mjs';
import {fillBlocks} from './Backstreets.mjs';
import {buildRoadGraph} from './RoadGraph.mjs';
import {roadMarkings} from './StreetDesign.mjs';
import {railIn,GATE_LOTS,TRANSIT_STATIONS} from '../data/regions.mjs';
import {SIGHTS,LANES} from '../data/sights.mjs';
import {solids} from '../data/colliders.mjs';
import {propBox} from '../data/props.mjs';
import {settle} from '../data/havens.mjs';
import {kept,under} from '../street/keep.mjs';
import {fits,footPathClear,distance} from '../core.mjs';
const inside=(p,b,g=0)=>p.x>b.minX-g&&p.x<b.maxX+g&&p.z>b.minZ-g&&p.z<b.maxZ+g;
// The open ground of a sight and the way from its front to the street.
const plots=new Map();export function plotsOf(town){if(plots.has(town.id))return plots.get(town.id);const out=[];for(const s of SIGHTS){if(s.pad||!inside({x:s.modelX,z:s.modelZ},town.bounds))continue;out.push({x:s.modelX,z:s.modelZ,w:s.w,d:s.d,sight:s});const dx=s.x-s.modelX,dz=s.z-s.modelZ;if(!dx&&!dz)continue;const X=Math.abs(dx)>Math.abs(dz),g=Math.sign(X?dx:dz),r=town.roads.filter(r=>r.axis===(X?'z':'x')&&(r.fixed-(X?s.modelX:s.modelZ))*g>0&&(X?s.modelZ:s.modelX)>r.start&&(X?s.modelZ:s.modelX)<r.end).sort((a,b)=>Math.abs(a.fixed-(X?s.modelX:s.modelZ))-Math.abs(b.fixed-(X?s.modelX:s.modelZ)))[0];if(!r)continue;
  const a=X?s.modelX:s.modelZ,b=r.fixed-g*(r.width/2+r.sidewalk),m=(a+b)/2,L=Math.abs(b-a),W=Math.min(26,X?s.d:s.w);out.push(X?{x:m,z:s.z,w:L,d:W}:{x:s.x,z:m,w:W,d:L})}plots.set(town.id,out);return out}
// The thin edges of a slanted house, too low for the outline of the model and still too high to walk through.
const SKIRT={lanyang:[[-27.6,-.2,2.2,22.4,1.2],[19.4,-16,2.6,9.4,1.2],[2.3,16.5,2.2,9.6,1.2]]};
export function sightBoxes(s){const out=[];for(const m of s.m)out.push(...solids(m.m,s.modelX+(m.x||0),s.modelZ+(m.z||0),m.yaw==='road'?s.modelYaw||0:m.yaw||0,m.s||1,m.y||0));for(const[x,z,w,d,h]of SKIRT[s.id]||[])out.push({x:s.modelX+x,z:s.modelZ+z,w,d,h,camera:false,sight:false,layer:'landmark'});return out}
const drives=b=>LANES.flatMap(l=>l.points.slice(1).flatMap((p,i)=>{const a=l.points[i];return[.25,.75].map(k=>({x:a.x+(p.x-a.x)*k,z:a.z+(p.z-a.z)*k,w:9,d:9,gap:1}))})).filter(q=>inside(q,b,8));
export function* layTown(town,layout,boxes,add){const {bounds,roads,index}=town,rng=seeded(500+index*37),local=[],fresh=[],rails=railIn(bounds),gates=GATE_LOTS.filter(g=>inside(g,bounds,10)),open=plotsOf(town),keep=[...rails,...gates,...open,...drives(bounds)],roadAreas=roads.map(roadFootprint),props=[];
 const push=(...b)=>fresh.push(...b),drop=(p,box)=>{if(p.kind==='lamp'?under(p):kept(p,2.2))return;props.push(p);add('props',p);if(box)push(box)};
 const crosses=roads.map(r=>roads.filter(o=>o.axis!==r.axis));
 for(let k=0;k<roads.length;k++){const r=roads[k];for(const side of [-1,1])for(let t=r.start+9;t<r.end-8;){const n=local.length,width=9+(n%3)*1.2,depth=13+(n%2)*2,p=roadPoint(r,t);p[r.axis==='x'?'z':'x']+=side*(r.width/2+r.sidewalk+depth/2+.5);const big=rng()<(town.tall||0)*.8,variant=big?6+Math.floor(rng()*4):Math.floor(rng()*(town.small?4:7)),floors=big?6+Math.floor(rng()*9):town.small?1+Math.floor(rng()*2):BUILDING_TYPES[variant].floors,id=layout.buildings.length,arcade=id%5,
   v={id,...p,w:r.axis==='x'?width:depth,d:r.axis==='x'?depth:width,h:ARCADES[arcade].height+floors*3.05,variant,facing:r.axis==='x'?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2),sign:town.signs[Math.floor(rng()*town.signs.length)],town:town.id};t+=width+.7+rng()*.8;
   if(v.x-v.w/2<bounds.minX+3||v.x+v.w/2>bounds.maxX-3||v.z-v.d/2<bounds.minZ+3||v.z+v.d/2>bounds.maxZ-3||keep.some(q=>intersects(v,q,1))||roadAreas.some(q=>intersects(v,q,.3))||local.some(b=>intersects(v,b,.8)))continue;
   settle(v);local.push(v);layout.buildings.push(v);push(...buildingColliders(v));add('buildings',v)}yield}
 for(let k=0;k<roads.length;k++){const r=roads[k],near=(t,g)=>crosses[k].some(o=>o.fixed>=r.start&&o.fixed<=r.end&&r.fixed>=o.start&&r.fixed<=o.end&&Math.abs(t-o.fixed)<o.width/2+g),kinds=['utility','bin','hydrant','planter','bollard','cone','guardrail','busstop'],walk=r.width/2+.75;
  for(let t=r.start+12,n=0;t<r.end-8;t+=18,n++)for(const side of [-1,1]){if(near(t,6))continue;const base=roadPoint(r,t);base[r.axis==='x'?'z':'x']+=side*walk;const yaw=r.axis==='x'?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2);if(keep.some(q=>!q.rail&&intersects({...base,w:.6,d:.6},q)))continue;{const p={...base,kind:'lamp',yaw};drop(p,propBox(p))}
   if(r.width<11)continue;for(const [o,kind]of [[5,n%3||town.small?'tree':'planter'],[9,'scooter'],[12,kinds[(n*3+k+(side>0?4:0))%8]]]){const q={...base,kind,yaw:r.axis==='x'?Math.PI/2:0};q[r.axis]+=o;const w=kind==='scooter'?(r.axis==='x'?1.8:.65):kind==='tree'?.4:.65,d=kind==='scooter'?(r.axis==='x'?.65:1.8):kind==='tree'?.4:.55,body={x:q.x,z:q.z,w,d,h:kind==='tree'?4.5:1.4,camera:false,layer:'prop'};if(near(q[r.axis],6)||q[r.axis]>r.end-7||keep.some(a=>intersects(body,a,.4)))continue;drop(q,kind==='tree'?body:propBox(q))}}
  if(r.width<=16&&r.width>=12)for(const side of [-1,1])for(let t=r.start+26,n=0;t<r.end-24;t+=31,n++){const c=3+(n*5+k)%4;if((n+k+(side>0))%3===0||near(t,13)||near(t-9,3)||near(t+9,3))continue;const at=u=>{const p=roadPoint(r,u);p[r.axis==='x'?'z':'x']+=side*(r.width/2-.92);return p};if(rails.some(q=>intersects({...at(t),w:4,d:4},q)))continue;for(let i=0;i<c;i++){const p={...at(t+(i-(c-1)/2)*.78),kind:'scooter',parked:true,yaw:(r.axis==='x'?(side>0?0:Math.PI):(side>0?Math.PI/2:-Math.PI/2))+((i*13+n)%5-2)*.045};drop(p,propBox(p))}}
  yield}
 for(const n of buildRoadGraph(roads).nodes){const h=roads.find(r=>r.axis==='x'&&n.roads.includes(r.id)),v=roads.find(r=>r.axis==='z'&&n.roads.includes(r.id));if(h&&v)for(const s of [-1,1])push({x:n.x+s*(v.width/2+1.3),z:n.z+s*(h.width/2+1.3),w:.15,d:.15,h:6.4,camera:false})}
 yield;
 // Fill the blocks one by one, so that a big city can be laid out over many frames.
 const X=[bounds.minX,...roads.filter(r=>r.axis==='z').map(r=>r.fixed).sort((a,b)=>a-b),bounds.maxX],Z=[bounds.minZ,...roads.filter(r=>r.axis==='x').map(r=>r.fixed).sort((a,b)=>a-b),bounds.maxZ];
 for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){const b={minX:X[i-1],maxX:X[i],minZ:Z[j-1],maxZ:Z[j]},hit=q=>q.x+q.w/2>b.minX-20&&q.x-q.w/2<b.maxX+20&&q.z+q.d/2>b.minZ-20&&q.z-q.d/2<b.maxZ+20;const outer=i===1||j===1||i===X.length-1||j===Z.length-1;fillBlocks({bounds:b,roads:roads.filter((r,n)=>hit(roadAreas[n])),reserved:keep.filter(hit).map(q=>({...q,gap:q.gap??2})),buildings:local.filter(hit),add,boxes:fresh,seed:index*991+i*31+j,tall:()=>outer?0:town.tall||.01,edge:2});yield}
 for(const s of SIGHTS)if(!s.pad&&inside({x:s.modelX,z:s.modelZ},bounds))push(...sightBoxes(s));
 for(const s of TRANSIT_STATIONS)if(inside(s.gate,bounds,10))push(...solids('st_gate',s.gate.x,s.gate.z,s.gate.yaw));
 // Buildings carry thousands of parts; hand them to the collision grid in portions.
 for(let i=0;i<fresh.length;i+=900){boxes.insert(fresh.slice(i,i+900));yield}
 const shops=[],goal={x:town.x,z:town.z};
 for(const v of local.filter(v=>v.h<30&&!v.haven).sort((a,b)=>distance(a,goal)-distance(b,goal)).slice(0,80)){const f=frontage(v),s={x:v.x+f.nx*(f.depth/2-1),z:v.z+f.nz*(f.depth/2-1)};if(!fits(s.x,s.z,0,'foot',boxes)||!footPathClear(s,{x:s.x+f.nx*3,z:s.z+f.nz*3},boxes))continue;v.sign='路邊補給行';v.shop=true;shops.push({id:town.id+'-shop',region:'central',name:town.name+'補給行',x:s.x,z:s.z,yaw:v.facing+Math.PI,buildingId:v.id});break}
 layout.shops.push(...shops);yield;
 return{town,buildings:local,shops,parking:roadMarkings(roads).parking,roads}}
