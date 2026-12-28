// The stunt ramps: up the slope one jumps, everywhere else they are as solid as they look. Every ramp in the list, both ways.
import assert from 'node:assert/strict';
import {fresh,boxes} from './street-missions.mjs';
import {RAMPS} from '../dist/street/Extras.mjs';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {fits,samplesAt,distance} from '../dist/core.mjs';
import {MODELS as CARS} from '../dist/street/Models.mjs';
const G=fresh(null,11);for(const v of G.trafficManager.pool)v.active=false;G.trafficManager.setPopulation=()=>{};G.street.parked.step=()=>{};
// One city for all of it, put back between runs: the car, what the ramps remember, and any police an earlier run brought along.
const quiet=()=>{const x=G.street.extras;x.jumps.clear();x.told={};x.air=x.ramp=x.last=null;G.dead=0;G.outcome=null;for(const e of G.entities)if(!e.player)e.active=false;Object.assign(G.specialActors.alert,{level:0,heat:0,lost:false});for(const v of G.vehicles)if(v.police||v.crew)v.active=false;G.drain();return G};
const put=(g,q,model,speed)=>{for(const v of g.vehicles)v.occupied=false;const p=g.player,c=g.vehicles.find(v=>v.id==='car0');Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,speed,vy:0,hp:100,fly:null,floor:0,height:q.h||0,deck:0,roof:false,vehicle:c.id,long:undefined});Object.assign(c,{model,type:CARS[model].type,occupied:true,hp:100,active:true,burnt:false,brokenReported:false,steer:0,slip:0,wallHit:0,touch:null,h:0,deck:0});g.syncVehicle();g.street.extras.air=g.street.extras.ramp=null;g.street.extras.told={};g.lastSafe=null;g.drain();return c};
const at=(r,a,s)=>({x:r.x+Math.sin(r.yaw)*a+Math.cos(r.yaw)*s,z:r.z+Math.cos(r.yaw)*a-Math.sin(r.yaw)*s}),of=(r,p)=>{const s=Math.sin(r.yaw),c=Math.cos(r.yaw),x=p.x-r.x,z=p.z-r.z;return{a:x*s+z*c,s:x*c-z*s}};
// How far the body of the vehicle reaches into the ramp where that is higher than a kerb.
const inside=(r,p,type)=>{let d=0;for(const c of samplesAt(p.x,p.z,p.yaw,type,p.long||.43)){const q=of(r,c),u=Math.max(-r.l/2,Math.min(r.l/2,q.a)),v=Math.max(-r.w/2,Math.min(r.w/2,q.s));if((u/r.l+.5)*r.h<=(p.height||0)+.36)continue;d=Math.max(d,c.r-Math.hypot(q.a-u,q.s-v))}return d};
const cars=[['coupe',12],['scooter',9],['truck',10],['sedan',24]].filter(([m])=>CARS[m]);
let n=0;
for(const r of RAMPS){const room=(d,s=0,yaw=r.yaw)=>fits(at(r,d,s).x,at(r,d,s).z,yaw,'car',boxes);
 // Nothing of the city stands in it, before it or where one comes down.
 for(let d=-46;d<=(r.id==='r14'?22:46);d+=2)assert(room(d),r.id+' is blocked at '+d+' m');
 for(const[model,speed]of cars){
  // From behind, on the throttle for five seconds, straight and a little off the middle.
  for(const side of[0,.7]){const g=quiet(),c=put(g,{...at(r,r.l/2+7,side),yaw:r.yaw+Math.PI},model,speed),p=g.player,ex=g.street.extras,money=p.money;let top=0,deep=0,losses=0,thrown=false,least=99;for(let i=0;i<300;i++){const hp=c.hp;p.hp=100;g.step(1/60,{forward:1});g.drain();if(!p.vehicle){thrown=true;break}if(hp-c.hp>.01)losses++;top=Math.max(top,p.height);deep=Math.max(deep,inside(r,p,c.type));const q=of(r,p);if(Math.abs(q.s)<r.w/2)least=Math.min(least,q.a)}
   assert(top<.05,r.id+' '+model+' climbed from behind to '+top.toFixed(2));assert(deep<.12,r.id+' '+model+' got '+deep.toFixed(2)+' m into it');assert(least>r.l/2-.05,r.id+' '+model+' went through the back');assert(losses<=1,r.id+' '+model+' lost '+losses+' times');assert(!ex.jumps.has(r.id)&&p.money===money,r.id+' paid for a crash');if(model!=='scooter')assert(!thrown);
   // And out again backwards.
   if(p.vehicle){const x=p.x,z=p.z;for(let i=0;i<120;i++){g.step(1/60,{forward:-1});g.drain()}assert(Math.hypot(p.x-x,p.z-z)>1.5,r.id+' '+model+' is stuck behind it')}n++}
  // From the side, driving and in reverse, and across a corner.
  for(const[a,s,yaw,back]of[[1.8,r.w/2+5,r.yaw-Math.PI/2,false],[1.8,-r.w/2-5,r.yaw+Math.PI/2,false],[1.8,r.w/2+5,r.yaw+Math.PI/2,true],[r.l/2+5,2.6,r.yaw+Math.PI+.45,false]]){const q=at(r,a,s);if(!fits(q.x,q.z,yaw,CARS[model].type,boxes))continue;const g=quiet(),c=put(g,{...q,yaw},model,back?-5:Math.min(speed,12)),p=g.player;let deep=0,top=0;for(let i=0;i<200;i++){p.hp=100;g.step(1/60,{forward:back?-1:1});g.drain();if(!p.vehicle)break;deep=Math.max(deep,inside(r,p,c.type));top=Math.max(top,p.height)}assert(deep<.12,r.id+' '+model+' from the side '+deep.toFixed(2)+' m deep');assert(top<.4,r.id+' '+model+' was lifted from the side to '+top.toFixed(2));n++}}
 // The right way: off the lip, down again, counted and paid once.
 for(const[model,speed]of[['coupe',26],['sedan',22]]){const g=quiet(),c=put(g,{...at(r,-24,0),yaw:r.yaw},model,speed),p=g.player,ex=g.street.extras,money=p.money;let off=0,land=0,top=0;for(let i=0;i<260;i++){g.step(1/60,{forward:p.height>.3||ex.air?0:1});const e=g.drain();off+=e.filter(x=>x.type==='jump-off').length;land+=e.filter(x=>x.type==='feat').length;top=Math.max(top,p.height);if(land&&!p.height&&!p.vy)break}assert.equal(off,1,r.id+' '+model+' took off '+off+' times');assert(top>1.6,r.id+' only '+top.toFixed(2)+' high');if(r.id!=='r14'){assert.equal(land,1,r.id+' '+model+' counted '+land);assert(ex.last.d>10,r.id+' '+ex.last?.d);assert(c.hp>95,r.id+' '+model+' was hurt landing: '+c.hp.toFixed(1))}n++}
 // Slowly up and to a stop on the slope, then back down.
 {const g=quiet(),c=put(g,{...at(r,-9,0),yaw:r.yaw},'sedan',5),p=g.player;for(let i=0;i<400&&of(r,p).a<.5;i++){g.step(1/60,{forward:p.speed<4?1:0});g.drain()}assert(p.height>.5,r.id+' did not carry a slow car');for(let i=0;i<400&&of(r,p).a>-9;i++){g.step(1/60,{forward:-1});g.drain()}assert(of(r,p).a<-8&&p.height<.05&&c.hp>99,r.id+' would not let it back down: '+of(r,p).a.toFixed(1)+' h '+p.height.toFixed(2)+' hp '+c.hp.toFixed(1));n++}
 // On foot: up the slope and off the lip; from behind it is a wall.
 {const g=quiet(),p=g.player,walk=(q,yaw,s,input={forward:1})=>{for(const v of g.vehicles)v.occupied=false;Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw,vehicle:null,speed:0,vy:0,height:0,deck:0,hp:100,roof:false,fly:null});g.trafficManager.pool.forEach(v=>v.active=false);let top=0;for(let i=0;i<s*60;i++){g.step(1/60,{...input,cameraYaw:yaw});g.drain();top=Math.max(top,p.height)}return{...of(r,p),top}};
  const up=walk(at(r,-r.l/2-2,0),r.yaw,4.2),behind=walk(at(r,r.l/2+2.5,0),r.yaw+Math.PI,3);assert(up.top>.9,r.id+' cannot be walked up '+JSON.stringify(up));assert(behind.a>r.l/2-.1&&behind.top<.3,r.id+' can be walked into from behind '+JSON.stringify(behind));n++}
 // A hint for each direction, once.
 {const g=quiet(),p=g.player;put(g,{...at(r,40,1),yaw:r.yaw+Math.PI},'sedan',9);const seen=[];for(let i=0;i<90;i++){g.step(1/60,{forward:.3});seen.push(...g.drain().filter(e=>e.type==='ramp-ahead'))}assert.equal(seen.length,1,r.id+' warned '+seen.length+' times');assert.equal(seen[0].back,true)}}
console.log('PASS '+RAMPS.length+' ramps, '+n+' runs: solid behind and at the sides, one jump and one reward from the front, slow cars and people can use the slope');
// Two-way traffic passes on both sides of every one of them.
{const g=quiet(),bad=[];for(const r of RAMPS)for(const l of g.trafficManager.graph.lanes){const t=(r.x-l.start.x)*l.dx+(r.z-l.start.z)*l.dz;if(t<-6||t>l.length+6)continue;const d=Math.abs((r.x-l.start.x)*l.dz-(r.z-l.start.z)*l.dx);if(d<r.w/2+1.15&&Math.max(l.h0,l.h1)<.3)bad.push(r.id+' '+d.toFixed(1))}assert.equal(bad.length,0,'in a lane: '+bad.join(', '));console.log('PASS no ramp stands in a traffic lane')}
process.exit(0);
