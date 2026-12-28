// What is drawn at body height stops a body, and nothing else does. The cases a scan of thirty-six places turned up (tools/clip-scan,
// docs/clip-report.md), one of each kind, then people, scooters, cars and a bus sent in every direction there: nobody ends up in
// a wall, goes through one between two pictures, or drops out of the world. It says nothing about places it does not visit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh,boxes,layout} from './street-missions.mjs';
import {PLACES} from '../tools/clip-scan/places.mjs';
import {TOWNS} from '../dist/data/geo.mjs';
import {LOTS,FLEET} from '../dist/data/depots.mjs';
import {MODELS} from '../dist/street/Models.mjs';
import {OPEN_LEGS} from '../dist/transit/Halls.mjs';
import {VENUES} from '../dist/data/venues.mjs';
import {BOARDS} from '../dist/world/Venues.mjs';
import {fits,distance} from '../dist/core.mjs';
const quick=process.argv.includes('--quick'),TYPE={foot:null,scooter:'scooter',sedan:'sedan',bus:'bus'};
const empty=g=>{for(const v of g.vehicles)if(v.id!==g.player.vehicle)Object.assign(v,{active:false,x:-1e3,z:-1e3});for(const e of g.entities)Object.assign(e,{active:false,x:-1e3,z:-1e3})};
const put=(g,q,kind,speed=0)=>{const p=g.player,m=MODELS[TYPE[kind]],h=q.h||0;for(const v of g.vehicles)v.occupied=false;Object.assign(p,{vehicle:null,long:undefined,x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw||0,pyaw:q.yaw||0,speed,vy:0,hp:100,inv:9e9,height:h,ph:h,deck:h,roof:false,fly:null,floor:0,swim:false,stamina:100});g.boarding=null;g.lastSafe=null;g.trail=[];if(m){const c=g.vehicles.find(v=>v.id==='car0');Object.assign(c,{model:TYPE[kind],type:m.type,long:m.long,x:q.x,z:q.z,yaw:q.yaw||0,active:true,occupied:true,owned:true,hp:100,burnt:false,wrecked:false,speed,steer:0,slip:0,touch:null,h,deck:h});p.vehicle=c.id;p.long=m.long}g.syncVehicle();g.drain()};
const g=fresh(null,8406),p=g.player;empty(g);g.trafficManager.step=()=>{};g.trafficManager.setPopulation=()=>{};g.pedestrianManager.populate=()=>{};g.street.parked.step=()=>{};g.street.depots.step=()=>{};
// ---- one of each kind ----
{const into=(name,kind,from,to,least,speed=0)=>{const yaw=Math.atan2(to.x-from.x,to.z-from.z);assert(fits(from.x,from.z,yaw,kind==='foot'?'foot':MODELS[TYPE[kind]].type,boxes,MODELS[TYPE[kind]]?.long||.43),name+': no room to start');put(g,{...from,yaw},kind,speed);let near=1e9;for(let i=0;i<150;i++){empty(g);g.step(1/60,kind==='foot'?{forward:1,cameraYaw:yaw}:{forward:1});g.drain();near=Math.min(near,distance(p,to))}assert(near>=least,name+' by '+kind+' at '+to.x.toFixed(2)+','+to.z.toFixed(2)+': the middle came within '+near.toFixed(2)+' m, expected '+least);return near};let n=0;const say=(k,t)=>{console.log('PASS '+k+': '+t);n++};
 // A bench of a bus stop beside its pole (nineteen of them within the scanned places).
 {const s=layout.props.filter(q=>q.kind==='busstop'&&Math.hypot(q.x+134.75,q.z-150)<1)[0],b={x:s.x+Math.cos(s.yaw)*1.5,z:s.z-Math.sin(s.yaw)*1.5};into('bench','foot',{x:b.x+Math.sin(s.yaw)*3,z:b.z+Math.cos(s.yaw)*3},b,.5);into('bench','foot',{x:b.x-Math.sin(s.yaw)*2.4,z:b.z-Math.cos(s.yaw)*2.4},b,.5);say('furniture','the bench at a bus stop at '+s.x+','+s.z+' stops a walker from both sides')}
 // Legs of elevated stations.
 {const legs=OPEN_LEGS.flatMap(o=>o.legs),free=legs.filter(l=>!l.gone);let t=0;for(const l of free.slice(0,12)){for(const a of[0,1.57,3.14,4.71]){const f={x:l.x+Math.sin(a)*4,z:l.z+Math.cos(a)*4};if(!fits(f.x,f.z,a,'foot',boxes))continue;into('leg','foot',f,l,.9);t++;break}}say('pillars',OPEN_LEGS.length+' elevated stations without a hall: '+free.length+' legs are solid ('+t+' walked into), '+(legs.length-free.length)+' that stood in a lane are no longer drawn')}
 // The low edge of the slanted museum, the steps of the new one.
 {const v=VENUES.find(v=>v.id==='lanyang');into('edge','foot',{x:8928,z:-5800},{x:8932.6,z:-5800},.6);into('edge','sedan',{x:8922,z:-5800},{x:8932.6,z:-5800},1.4,8);const s=VENUES[0].at(24,-.6);into('steps','foot',{x:s.x+4,z:s.z},s,.9);say('houses','the thin edge of '+v.name+' and the blind steps of '+VENUES[0].name)}
 // Side of a ramp, at a height one cannot step on.
 {const free=(z,type)=>Array.from({length:30},(_,i)=>-864+i*.75).filter(x=>[z,z-2,z-4].every(q=>fits(x,q,Math.PI,type,boxes))),w=free(111,'foot'),c=free(112,'car');assert(w.length>3&&c.length,'no way up to the ramp');for(const x of[w[0],w.at(-1)])into('ramp','foot',{x,z:111},{x,z:100},4.55);into('ramp','sedan',{x:c[0],z:112},{x:c[0],z:100},4.3,6);say('raised roads','the side of the ramp on 臺灣大道: a walker keeps clear of the parapet, a car stops at it')}
 // Everything parked or moored stands free.
 {let c=0;const bad=[];for(const l of LOTS)for(const s of l.slots){const m=MODELS[s.model];c++;if(!m.water&&!fits(s.x,s.z,s.yaw,m.type,boxes,m.long||.43))bad.push(l.id+' '+s.model)}for(const f of FLEET){const m=MODELS[f.model];c++;if(!m.water&&!fits(f.x,f.z,f.yaw,m.type||'car',boxes,m.long||.43))bad.push(f.id)}for(const s of g.street.parked.slots||[]){c++;if(!fits(s.x,s.z,s.yaw,'car',boxes,.43))bad.push('parked '+s.x+','+s.z)}assert.deepEqual(bad,[],'standing in something');say('vehicles',c+' places for vehicles are free of everything solid')}
 // Boards of closed landmarks can be walked round, and stand over nobody's head.
 {for(const b of BOARDS)assert(fits(b.x+.8,b.z,0,'foot',boxes)||fits(b.x-.8,b.z,0,'foot',boxes)||fits(b.x,b.z+.8,0,'foot',boxes)||fits(b.x,b.z-.8,0,'foot',boxes),b.id+' board walled in');say('boards',BOARDS.length+' stand in the open')}
 // Quality changes the picture and not the way through: the boxes of the layout know nothing of it.
 {const kit=fs.readFileSync(new URL('../dist/world/TaiwaneseBuildingKit.mjs',import.meta.url),'utf8');assert(/part\(-w\*\.32\+k\*1\.25,\.42,-2\.2,/.test(kit),'crates on the low setting stand in the way again');const f=boxes.length;g.setQuality(0);g.setQuality(2);g.setQuality(1);assert.equal(boxes.length,f);say('detail','the same '+f+' solid pieces on every setting')}
 assert.equal(n,7)}
// ---- everybody, everywhere, every way ----
// Bushes and small things give way to wheels and are no wall for them.
const inside=(q,r,yaw,kind,h)=>{const f=boxes.force;if(kind!=='foot')boxes.force=99;const ok=fits(q.x,q.z,yaw,kind==='foot'?'foot':MODELS[TYPE[kind]].type,boxes,kind==='foot'?r:MODELS[TYPE[kind]].long||r,h);boxes.force=f;return!ok};
// The sea stops nobody's wheels at once, and is no wall.
const wet=q=>[[0,0],[2.4,0],[-2.4,0],[0,2.4],[0,-2.4],[4,4],[-4,4],[4,-4],[-4,-4]].some(([a,b])=>boxes.water?.(q.x+a,q.z+b));
// Thin things that lie between where a body was and where it is.
const crossed=(a,b,h)=>{const L=Math.hypot(b.x-a.x,b.z-a.z);if(L<.02)return null;for(const q of boxes.query((a.x+b.x)/2,(a.z+b.z)/2,L/2+.1)){if(q.solid===false||q.off||q.light||q.over||q.hang||(q.y||0)>h+1||(q.y||0)+q.h<h+.6)continue;let t0=0,t1=1,ok=true;for(const[s,d,c,w]of[[a.x,b.x-a.x,q.x,q.w/2],[a.z,b.z-a.z,q.z,q.d/2]]){if(Math.abs(d)<1e-9){if(Math.abs(s-c)>w)ok=false;continue}const u=(c-w-s)/d,v=(c+w-s)/d;t0=Math.max(t0,Math.min(u,v));t1=Math.min(t1,Math.max(u,v))}if(ok&&t0<=t1)return q}return null};
let runs=0,metres=0,invalid=0;const odd=[],kinds={foot:0,scooter:0,sedan:0,bus:0};
for(const[name,X,Z,town]of PLACES){const t=town&&TOWNS.find(t=>t.id===town),x=t?t.x:X,z=t?t.z:Z;for(const[kind,speed,dt]of[['foot',0,1/60],['foot',0,.05],['scooter',22,1/60],['scooter',26,.05],['sedan',24,1/60],['sedan',34,.05],['bus',18,.05]]){let started=0;for(let k=0;k<(quick?3:8);k++){const a=k*Math.PI/4+.2,s={x:x+Math.sin(a*2.4)*(6+k*4),z:z+Math.cos(a*2.4)*(6+k*4),yaw:a};if(inside(s,.43,s.yaw,kind,0)||!fits(s.x,s.z,s.yaw,kind==='foot'?'foot':MODELS[TYPE[kind]].type,boxes,MODELS[TYPE[kind]]?.long||.43)||boxes.water?.(s.x,s.z)){invalid++;continue}
   put(g,s,kind,speed);started++;runs++;kinds[kind]++;let was={x:p.x,z:p.z,h:p.height},lost=0;const back=Math.floor((quick?2.5:4)/dt),id=p.vehicle;for(let i=0;i<back+Math.floor(1.6/dt);i++){empty(g);p.hp=100;const v=g.activeVehicle();if(v)v.hp=100;const rev=i>=back;g.step(dt,kind==='foot'?{forward:1,shift:true,cameraYaw:s.yaw+(i%90>60?.5:0)}:{forward:rev?-1:1,turn:rev?.7:i%80>50?(k%2?1:-1)*.6:0,sprint:false});g.drain();const d=Math.hypot(p.x-was.x,p.z-was.z);metres+=d;
     const at=kind+' '+(1/dt).toFixed(0)+' fps, '+name+' from '+s.x.toFixed(1)+','+s.z.toFixed(1)+' heading '+(s.yaw*57.3).toFixed(0)+'°, at '+p.x.toFixed(2)+','+p.z.toFixed(2)+' h '+p.height.toFixed(2)+' after '+(i*dt).toFixed(2)+' s';
     if(![p.x,p.z,p.height,p.speed].every(Number.isFinite)||p.height<-.6&&!p.swim)odd.push('out of the world: '+at);
     if(d>62*dt+1.2&&!(id&&!p.vehicle))odd.push('jumped '+d.toFixed(1)+' m: '+at);
     const h=Math.max(p.deck||0,p.height>1?p.height:0),wall=p.height<1.2&&was.h<1.2&&!p.swim?crossed(was,p,Math.max(0,p.height)):null;if(wall)odd.push('through '+(wall.layer||'a box')+' '+wall.w+'x'+wall.d+'x'+wall.h+': '+at);
     if(p.height<=(p.deck||0)+.05&&!p.swim&&p.vehicle===id&&!wet(p)&&inside(p,.40,p.yaw,kind,p.deck||0)){if(++lost===Math.ceil(.5/dt))odd.push('stands in something for half a second: '+at)}else lost=0;void h;was={x:p.x,z:p.z,h:p.height};if(odd.length>12)break}}
   if(odd.length>12)break}if(odd.length>12)break}
for(const o of odd)console.log('  '+o);assert.equal(odd.length,0,odd.length+' odd places');
console.log('PASS '+PLACES.length+' places, seed 8406: '+runs+' runs ('+Object.entries(kinds).map(([k,n])=>k+' '+n).join(', ')+') over '+(metres/1000).toFixed(1)+' km at 60 and 20 pictures a second, turning and backing; none in a wall, through a wall or out of the world. '+invalid+' starts lay in something or in water and were not counted');
process.exit(0);
