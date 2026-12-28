// Y held for two seconds, or the button on a phone: out of a place a vehicle cannot leave by itself, and of no use for anything else.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh,boxes} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {RAISED} from '../dist/data/decks.mjs';
import {fits,distance} from '../dist/core.mjs';
import {HOLD,REST,BACK} from '../dist/street/Unstuck.mjs';
const quiet=(seed=11)=>{const g=fresh(null,seed);for(const v of g.trafficManager.pool)v.active=false;g.trafficManager.setPopulation=()=>{};g.trafficManager.step=()=>{};g.street.parked.step=()=>{};return g};
const put=(g,q,model='sedan')=>{for(const v of g.vehicles)v.occupied=false;const p=g.player,c=g.vehicles.find(v=>v.id==='car0'),h=q.h||0;Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,speed:0,vy:0,hp:100,fly:null,floor:0,height:h,ph:h,deck:h,roof:false,vehicle:c.id,long:undefined});Object.assign(c,{model,type:['scooter','moped','bigbike'].includes(model)?'bike':'car',occupied:true,hp:70,active:true,burnt:false,brokenReported:false,steer:0,slip:0,h,deck:h,x:q.x,z:q.z,yaw:q.yaw});g.lastSafe=null;g.trail=[];g.syncVehicle();g.drain();return c};
let crates=[];const wall=(q,d,half=3)=>{const s=Math.sin(q.yaw),c=Math.cos(q.yaw),h=q.height||0,list=[];for(let u=-half;u<=half;u+=.75)list.push({x:q.x+s*d+c*u,z:q.z+c*d-s*u,w:.8,d:.8,h:2.4,y:h,camera:false,sight:false,layer:'test'});boxes.insert(list);crates.push(...list)},clear=()=>{for(const b of crates)Object.assign(b,{solid:false,x:-9e4,off:true});crates=[]};
const said=(ev,re)=>ev.some(e=>e.type==='toast'&&re.test(e.text)),still=(g)=>{for(const e of g.entities)if(e.active)Object.assign(e,{active:false,x:-1e3,z:-1e3})};
const run=(g,c,s,each)=>{const ev=[];for(let i=0;i<Math.round(s*60);i++){still(g);each?.(i);ev.push(...frame(g,c))}return ev};
// A straight piece of road on the ground, sixty metres and more clear, and the middle of a raised one.
const middle=r=>{const P=r.points,i=Math.floor(P.length/2),a=P[i-1],b=P[i+1];return{x:P[i].x,z:P[i].z,yaw:Math.atan2(b.x-a.x,b.z-a.z),h:r.y[i]}};
let G=null;{const g=quiet();for(const l of g.trafficManager.graph.lanesNear({x:-400,z:100},900)){if(l.h0||l.h1||distance(l.start,l.end)<70)continue;const at={x:(l.start.x+l.end.x)/2,z:(l.start.z+l.end.z)/2,yaw:l.yaw};if([...Array(34).keys()].every(i=>{const d=-18+i*2,s=Math.sin(at.yaw),c=Math.cos(at.yaw);return[-2.4,0,2.4].every(u=>fits(at.x+s*d+c*u,at.z+c*d-s*u,at.yaw,'car',boxes))})){G=at;break}}}
assert(G,'no straight road');
const input=(c,mode)=>({gas:on=>mode==='mobile'?c.hold('w',on):c.key('KeyW',on),back:on=>mode==='mobile'?c.hold('s',on):c.key('KeyS',on),y:on=>mode==='mobile'?c.hold('unstick',on):c.key('KeyY',on)});
// Drives in, and finds itself walled in at both ends.
const jam=async(q,{mode='desktop',model='sedan',seed}={})=>{const g=quiet(seed);g.touch=mode==='mobile';const v=put(g,q,model),p=g.player,c=await pad(g,{mode}),k=input(c,mode);k.gas(true);run(g,c,3.2);k.gas(false);for(let i=0;i<400&&Math.abs(p.speed)>.05;i++){if(p.speed>1)k.back(true);else k.back(false);run(g,c,1/60)}k.back(false);p.speed=0;const L=v.type==='bike'?.85:(p.long||2.2);wall(p,L+1.0);wall(p,-L-1.0);assert(fits(p.x,p.z,p.yaw,v.type,boxes,p.long||.43,p.deck||0),'the crates stand in it');return{g,v,p,c,k}};
// 1. It works: on the ground and on a raised road, by key and by thumb, in a car and on a scooter.
const n1b=middle(RAISED.find(r=>r.id==='n1b'));let ok=0;
for(const[where,q]of[['road',G],['raised road',n1b]])for(const mode of['desktop','mobile'])for(const model of['sedan','scooter']){const{g,v,p,c,k}=await jam(q,{mode,model}),U=g.street.unstuck,name=where+', '+mode+', '+model;g.inventory.pistol.count=1;g.inventory.pistol.ammo=5;g.street.setHeat(3,true);const count=g.vehicles.filter(v=>v.active!==false&&v.id==='car0').length,all=g.vehicles.length,hp=v.hp,arms=JSON.stringify(g.inventory),at={x:p.x,z:p.z,deck:p.deck},trail=g.trail.map(q=>({...q}));
 k.gas(true);let ev=run(g,c,2.6);assert(U.ready,name+': not offered');k.y(true);ev=run(g,c,HOLD-.4);assert(U.part>.7&&!ev.some(e=>e.type==='unstuck'),name+': too soon '+U.part);ev=run(g,c,.7);k.gas(false);k.y(false);assert(ev.some(e=>e.type==='unstuck'),name+': nothing happened');const e=ev.find(e=>e.type==='unstuck'),d=distance(p,at);
 assert(d>=BACK[0]-.8&&d<=BACK[1]+1,name+' '+d);assert(trail.some(t=>distance(t,p)<4),name+': not on the way it came by');assert(Math.abs(p.deck-at.deck)<1.3,name+': another level '+p.deck+' '+at.deck);if(q===n1b)assert(p.height>3,name+': came down');assert.equal(p.vehicle,v.id);assert(fits(p.x,p.z,p.yaw,v.type,boxes,p.long||.43,p.deck||0),name);
 assert(v.hp<=hp+1e-6,name+': mended '+hp+' -> '+v.hp);assert.equal(JSON.stringify(g.inventory),arms);assert(g.specialActors.alert.level===3&&g.specialActors.alert.lastKnown,name+': the police forgot');assert.equal(g.vehicles.length,all);assert.equal(g.vehicles.filter(v=>v.active!==false&&v.id==='car0').length,count);
 // It drives on from there by itself.
 const from={x:p.x,z:p.z};run(g,c,.3);k.back(true);run(g,c,1.6);k.back(false);assert(distance(p,from)>1,name+': stuck again');clear();ok++}
console.log('PASS '+ok+' times out of a trap: road at '+G.x.toFixed(0)+','+G.z.toFixed(0)+' and raised road n1b, key and thumb, car and scooter; damage, ammunition and three stars as before');
// 2. Let go early, look at a menu, lose the window: nothing.
for(const how of['let go','menu or window']){const{g,p,c,k}=await jam(G),U=g.street.unstuck,at={x:p.x,z:p.z};k.gas(true);run(g,c,2.6);k.y(true);run(g,c,HOLD*.6);assert(U.part>.4);if(how==='let go')k.y(false);else c.clear();run(g,c,.1);assert.equal(U.held,0,how);k.y(true);if(how!=='let go')k.gas(true);const ev=run(g,c,HOLD*.7);assert(!ev.some(e=>e.type==='unstuck')&&distance(at,p)<1.2,how);k.y(false);clear()}
console.log('PASS letting go, a menu or another window starts the two seconds again');
// 3. Once, and then not for fifteen seconds.
{const{g,p,c,k}=await jam(G),U=g.street.unstuck;k.gas(true);run(g,c,2.6);k.y(true);assert(run(g,c,2.2).some(e=>e.type==='unstuck'));k.y(false);k.gas(false);run(g,c,.4);p.speed=0;clear();wall(p,3.2);wall(p,-3.2);k.gas(true);run(g,c,2.6);k.y(true);let ev=run(g,c,2.6);assert(!ev.some(e=>e.type==='unstuck')&&said(ev,/再等/),'twice in a row');k.y(false);run(g,c,REST-4);assert.equal(U.cool,0);k.y(true);const again=run(g,c,2.6);assert(again.some(e=>e.type==='unstuck')||said(again,/沒有安全的地方/),'never again');k.y(false);clear();console.log('PASS a second time only after '+REST+' s')}
// 4. Refused: standing still, able to move, one end open, burnt out, getting in, in the air, a boat, on foot.
{const no=async(name,q,prepare,{gas=true,wait=3}={})=>{const j=await jam(q),{g,p,c,k}=j;clear();prepare?.(j);const at={x:p.x,z:p.z},id=p.vehicle;if(gas)k.gas(true);run(g,c,wait);const from={x:p.x,z:p.z};k.y(true);const ev=run(g,c,2.6);k.y(false);k.gas(false);assert(!ev.some(e=>e.type==='unstuck'),name+' was let out');assert(distance(p,from)<140,name);clear();return ev};
 const both=({p})=>{wall(p,3.2);wall(p,-3.2)};
 await no('waiting without touching the throttle',G,both,{gas:false});
 {const ev=await no('an open road',G);assert(said(ev,/還動得了/))}
 await no('only the way ahead shut',G,({p})=>wall(p,3.2));
 await no('a wreck',G,j=>{both(j);j.v.hp=0});
 await no('a closing door',G,j=>{both(j);const b={kind:'in',t:0,dur:99,free:99,id:j.v.id};Object.defineProperty(j.g,'boarding',{get:()=>b,set(){},configurable:true})});
 await no('on foot',G,({g,p,v})=>{v.occupied=false;p.vehicle=null});
 {const g=quiet(),c=await pad(g,{}),v=g.vehicles.find(v=>v.craft&&v.model==='heli');for(const o of g.vehicles)o.occupied=false;Object.assign(v,{active:true,occupied:true});Object.assign(g.player,{vehicle:v.id,x:v.x,z:v.z,height:0,deck:0,speed:0});wall(g.player,6);wall(g.player,-8);c.key('KeyY');const ev=run(g,c,3);assert(!ev.some(e=>e.type==='unstuck')&&said(ev,/開車或騎車/));clear()}
 {const{g,p,c,k}=await jam(G);k.gas(true);run(g,c,2.6);k.y(true);let ev=[];for(let i=0;i<150;i++){still(g);p.height=2;p.vy=1;ev.push(...frame(g,c))}assert(!ev.some(e=>e.type==='unstuck'),'in the air');clear()}
 console.log('PASS refused when waiting, on an open road, with one end free, wrecked, getting in, on foot, flying and in the air')}
// 5. Not through the police, not to another level, not far back.
{const{g,p,c,k}=await jam(G),v=g.street.pursuit.cars[0],s=Math.sin(p.yaw),z=Math.cos(p.yaw);const hold=()=>Object.assign(v,{active:true,police:true,burnt:false,hp:100,speed:0,x:p.x-s*4.6,z:p.z-z*4.6,yaw:p.yaw+1.57,h:p.height,deck:p.deck});g.street.pursuit.step=()=>{};hold();const at={x:p.x,z:p.z};k.gas(true);const lock=()=>{const x=at.x-s*6.2,y=at.z-z*6.2;Object.assign(v,{x,z:y,speed:0,active:true})};run(g,c,2.6,lock);k.y(true);const ev=run(g,c,2.6,lock);assert(!ev.some(e=>e.type==='unstuck')&&said(ev,/警車/),'through a road block '+ev.filter(e=>e.type==='toast').map(e=>e.text));clear()}
{const{g,p,c,k}=await jam(n1b);for(const q of g.trail)Object.assign(q,{deck:0,height:0});k.gas(true);const drop=()=>{for(const q of g.trail)Object.assign(q,{deck:0,height:0})};run(g,c,2.6,drop);k.y(true);const ev=run(g,c,2.6,drop);assert(!ev.some(e=>e.type==='unstuck')&&said(ev,/沒有安全/),'to the road below');assert(p.height>3);clear()}
{const{g,p,c,k}=await jam(G);const far=()=>{g.trail=[{x:p.x-Math.sin(p.yaw)*60,z:p.z-Math.cos(p.yaw)*60,yaw:p.yaw,vehicle:p.vehicle,height:0,deck:0}]};k.gas(true);run(g,c,2.6,far);k.y(true);const ev=run(g,c,2.6,far);assert(!ev.some(e=>e.type==='unstuck')&&said(ev,/沒有安全/),'sixty metres');clear()}
console.log('PASS not past a patrol car, not to the level below, not further than '+BACK[1]+' m; each time it says why');
{const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');for(const id of['unstick','unstickHold'])assert(html.includes('id="'+id+'"'),id);assert(/data-hold="unstick"/.test(html))}
process.exit(0);
