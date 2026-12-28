// A vehicle against something solid: one blow, one loss of durability. Leaning on it, scraping along it and holding the
// throttle down cost nothing more; backing away and driving in again does; so does another car.
import assert from 'node:assert/strict';
import {fresh,boxes} from './street-missions.mjs';
import {RAISED,DECKS} from '../dist/data/decks.mjs';
import {fits} from '../dist/core.mjs';
const quiet=(seed=11)=>{const g=fresh(null,seed);for(const v of g.trafficManager.pool)v.active=false;g.trafficManager.setPopulation=()=>{};g.street.parked.step=()=>{};return g};
const put=(g,q,model,speed)=>{for(const v of g.vehicles)v.occupied=false;const p=g.player,c=g.vehicles.find(v=>v.id==='car0'),h=q.h||0;Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,speed,vy:0,hp:100,fly:null,floor:0,height:h,ph:h,deck:h,roof:false,vehicle:c.id,long:undefined});Object.assign(c,{model,type:['scooter','moped','bigbike'].includes(model)?'bike':'car',occupied:true,hp:100,active:true,burnt:false,brokenReported:false,steer:0,slip:0,wallHit:0,touch:null,h,deck:h});g.syncVehicle();g.drain();return c};
const side=(P,Y,i)=>{const a=P[i-1],b=P[i+1],l=Math.hypot(b.x-a.x,b.z-a.z);return{x:P[i].x,z:P[i].z,yaw:Math.atan2(b.x-a.x,b.z-a.z),h:Y[i]}};
const run=(g,c,seconds,dt,input,until)=>{const log=[];for(let t=0;t<seconds;t+=dt){const was=c.hp;g.player.hp=100;g.step(dt,input);g.drain();if(was-c.hp>.005)log.push({t:+t.toFixed(2),lost:+(was-c.hp).toFixed(2),n:c.touch&&[+c.touch.nx.toFixed(2),+c.touch.nz.toFixed(2)]});if(until?.())break}return log};
// (The tank takes no harm from walls, as before.)
// 1. On a raised road: head on, at an angle and almost along the railing; five vehicles; 60 and 30 pictures a second; ten seconds and more on the throttle.
const road=RAISED.find(r=>r.id==='n1b'),k=Math.floor(road.points.length/2),q=side(road.points,road.y,k);let n=0;
for(const model of['sedan','comet','bus','tank','scooter'])for(const dt of[1/60,1/30])for(const a of[Math.PI/2,Math.PI/2-.5,.35,.1]){const g=quiet(),c=put(g,{...q,yaw:q.yaw+a},model,model==='scooter'?9:15),p=g.player;const log=run(g,c,14,dt,{forward:1},()=>p.height<2),name=model+' at '+Math.round(a*57.3)+'°, '+Math.round(1/dt)+' fps';
 if(!p.vehicle){assert.equal(model,'scooter',name+' lost its vehicle');continue}
 // A car nobody steers may slide on to the next bend and meet the railing across the road: that is another wall, seen by its direction.
 for(let i=1;i<log.length;i++)assert(log[i].n&&log[i-1].n&&log[i].n[0]*log[i-1].n[0]+log[i].n[1]*log[i-1].n[1]<.5,name+' lost twice at one wall '+JSON.stringify(log));
 if(a>1.5&&model!=='tank')assert(log.length>=1&&log[0].lost>.4,name+' hit a wall for nothing '+JSON.stringify(log));assert(p.height>1.5||DECKS.floor(p.x,p.z,p.height)>=p.height-.05,name+' fell off at '+p.x.toFixed(0)+','+p.z.toFixed(0)+' h '+p.height.toFixed(1));
 // It can always be got away from.
 const x=p.x,z=p.z;run(g,c,2,dt,{forward:-1});assert(Math.hypot(p.x-x,p.z-z)>2,name+' cannot back away');n++}
console.log('PASS '+n+' presses against a railing: one blow each, and every one could back away');
// 2. Away from it and in again: a second blow. 
for(const model of['sedan','bus']){const g=quiet(),c=put(g,{...q,yaw:q.yaw+Math.PI/2},model,14),p=g.player,a=run(g,c,3,1/60,{forward:1});assert.equal(a.length,1);const hp=c.hp;{const x=p.x,z=p.z;run(g,c,9,1/60,{forward:-1},()=>Math.hypot(p.x-x,p.z-z)>(model==='bus'?11:5))}assert(Math.abs(c.hp-hp)<.01,'backing away cost something');for(let i=0;i<120&&p.speed<-.3;i++){g.step(1/60,{forward:1});g.drain()}const b=run(g,c,4,1/60,{forward:1});assert.equal(b.length,1,model+' second blow: '+JSON.stringify(b));console.log('PASS '+model+': '+a[0].lost.toFixed(1)+' at first, '+b[0].lost.toFixed(1)+' after backing off and driving in again')}
// 3. Along the railing at a shallow angle the speed stays.
{const g=quiet(),c=put(g,{...q,yaw:q.yaw+.16},'sedan',20),p=g.player;let low=99;for(let i=0;i<150;i++){g.step(1/60,{forward:1});g.drain();low=Math.min(low,p.speed)}assert(low>12,'a scrape slowed it to '+low.toFixed(1));assert(c.hp>88,'a scrape cost '+(100-c.hp).toFixed(1));console.log('PASS a scrape at 9°: never below '+(low*3.6).toFixed(0)+' km/h, '+(100-c.hp).toFixed(1)+' lost')}
// 4. A house wall on the ground behaves the same.
{const walls=[...boxes.query(-300,140,90)].filter(b=>b.layer==='building'&&b.w>8&&b.solid!==false);let done=0;for(const b of walls){for(const s of[-1,1]){const at={x:b.x,z:b.z+s*(b.d/2+16),yaw:s>0?Math.PI:0};let open=true;for(let t=0;t<13;t++)if(!fits(at.x,at.z-s*t,at.yaw,'car',boxes)){open=false;break}if(!open)continue;const g=quiet(),c=put(g,at,'sedan',14),log=run(g,c,13,1/60,{forward:1});assert.equal(log.length,1,'house wall '+JSON.stringify(log.slice(0,4)));done++;break}if(done>=3)break}assert(done>=1,'no wall found');console.log('PASS '+done+' house walls: one blow in thirteen seconds of throttle')}
// 5. While leaning on a wall another car still counts, and the wall still does not.
{const g=quiet(),c=put(g,{...q,yaw:q.yaw+Math.PI/2},'sedan',12),p=g.player;run(g,c,2,1/60,{forward:1});const hp=c.hp,o=g.trafficManager.pool[0];Object.assign(o,{active:true,x:p.x+Math.sin(q.yaw)*3,z:p.z+Math.cos(q.yaw)*3,yaw:q.yaw+Math.PI,speed:12,h:p.height,deck:p.height,type:'car',model:'taxi',hp:100,impact:0});g.syncVehicle();g.street.aiContact(o,c,false);const hit=hp-c.hp;o.active=false;assert(hit>.5,'the other car did nothing');const log=run(g,c,6,1/60,{forward:1});assert.equal(log.length,0,'the wall counted again '+JSON.stringify(log));console.log('PASS another car while leaning on the wall: '+hit.toFixed(1)+' lost, then nothing more in six seconds')}
process.exit(0);
