// Raised roads: they can be driven up, along and down; what is below stays open; nobody falls through or out.
import assert from 'node:assert/strict';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {fits,distance,angleDelta,clamp} from '../dist/core.mjs';
import {ROUTES} from '../dist/data/routes.mjs';
import {DECKS,RAISED} from '../dist/data/decks.mjs';
import {roadRoute} from '../dist/world/RoadGraph.mjs';
import {TOWNS} from '../dist/data/geo.mjs';
import {layTown} from '../dist/world/TownLayout.mjs';
import {railBoxes} from '../dist/transit/RailView.mjs';
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds),config={...CONFIG,shops:layout.shops};
const add=(type,p)=>{};for(const t of TOWNS){const run=layTown(t,layout,boxes,add);while(!run.next().done);}boxes.insert(railBoxes());boxes.water=CONFIG.waterAt;
const fresh=(seed=11)=>{const g=new CityGame(boxes,null,seeded(seed),config);g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);return g},DT=1/60;
const place=(g,q,vehicle)=>{for(const v of g.vehicles)v.occupied=false;const p=g.player,c=g.vehicles.find(v=>v.id==='car0');Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw||0,speed:0,vy:0,hp:100,inv:99999,fly:null,floor:0,height:q.h||0,deck:q.h||0,roof:!!q.h&&!vehicle,vehicle:vehicle?c.id:null});if(vehicle){Object.assign(c,{occupied:true,hp:100,active:true,burnt:false,steer:0,slip:0});g.syncVehicle()}g.lastSafe=null};
const only=process.argv.find(a=>a.startsWith('--road='))?.slice(7);
const T=0;
{ // every raised road has a surface along both lanes, room for a car and an open way below
 let n=0;for(const r of RAISED){if(only&&r.id!==only)continue;const o=r.lanes>2?5:Math.min(3,r.width*.24);for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],l=Math.hypot(b.x-a.x,b.z-a.z),ux=(b.x-a.x)/l,uz=(b.z-a.z)/l;for(const s of[-1,1]){const x=(a.x+b.x)/2-uz*o*s,z=(a.z+b.z)/2+ux*o*s,y=(r.y[i-1]+r.y[i])/2;if(y<.1)continue;const f=DECKS.floor(x,z,y+.3);assert(Math.abs(f-y)<.7,r.id+' has a hole at '+x.toFixed(0)+','+z.toFixed(0)+' '+f+' '+y);if(!fits(x,z,Math.atan2(ux,uz),'car',boxes,.43,f)){const q=[...boxes.query(x,z,2)].filter(b=>b.solid!==false&&Math.abs(b.x-x)<b.w/2+2&&Math.abs(b.z-z)<b.d/2+2&&(b.y||0)+b.h>f+.35);assert.fail(r.id+' blocked at '+x.toFixed(0)+','+z.toFixed(0)+' y '+f.toFixed(1)+' '+JSON.stringify(q.slice(0,2).map(b=>({...b,prop:0})))+' '+DECKS.blocks(x,z,.98,f,0))}n++}}}
 console.log('PASS '+RAISED.length+' raised roads can be driven along both sides ('+n+' places)')}
{ // streets that pass below stay clear
 const g=fresh(),bad=[];for(const l of g.trafficManager.graph.lanes){if(l.h0>.05||l.h1>.05)continue;const k=Math.ceil(l.length/4);for(let i=0;i<=k;i++){const x=l.start.x+(l.end.x-l.start.x)*i/k,z=l.start.z+(l.end.z-l.start.z)*i/k;if(!DECKS.near(x,z)||l.road.raised)continue;if(!fits(x,z,l.yaw,'car',boxes))bad.push(l.road.id+' '+x.toFixed(0)+','+z.toFixed(0))}}assert.deepEqual([...new Set(bad)].slice(0,12),[]);console.log('PASS roads below the bridges stay open')}
const ride=(g,r,back=false,limit=22)=>{const P=back?[...r.points].reverse():r.points,Y=back?Array.from(r.y).reverse():r.y,o=r.lanes>2?5:Math.min(3,r.width*.24),lane=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z);return{x:P[i].x-(b.z-a.z)/l*o,z:P[i].z+(b.x-a.x)/l*o,yaw:Math.atan2(b.x-a.x,b.z-a.z),h:Y[i]}};const p=g.player;place(g,lane(1),true);let i=2,t=0,worst=0,top=0;while(i<P.length-1&&t<r.length/6+30){const q=lane(i);if(distance(p,q)<9||Math.cos(angleDelta(p.yaw,Math.atan2(q.x-p.x,q.z-p.z)))<0&&distance(p,q)<16){i++;continue}const a=angleDelta(p.yaw,Math.atan2(q.x-p.x,q.z-p.z));g.step(DT,{forward:p.speed<limit?1:0,turn:clamp(-a*2.4,-1,1)});g.drain();t+=DT;worst=Math.max(worst,Math.abs(p.height-DECKS.floor(p.x,p.z,p.height+.2)));top=Math.max(top,p.height)}return{done:i>=P.length-1,i,n:P.length,t,worst,top,x:p.x,z:p.z,h:p.height,hp:g.activeVehicle()?.hp}};
{const list=RAISED.filter(r=>only?r.id===only:process.argv.includes('--all')?r.length<2000:/^(v|t74|n1b|n1m|t86|t65)/.test(r.id));const g=fresh();for(const v of g.trafficManager.pool)v.active=false;g.trafficManager.setPopulation=()=>{};g.street.parked.step=()=>{};
 for(const r of list)for(const back of[false,true]){const s=ride(g,r,back,Math.min(24,r.speed/3.6*1.1));assert(s.done,r.id+(back?' back':'')+' stopped at '+JSON.stringify(s));assert(s.worst<1.2,r.id+' left the road '+JSON.stringify(s));assert(s.top>Math.max(...r.y)-.6,r.id+' never got up '+JSON.stringify(s))}
 console.log('PASS '+list.length+' flyovers, slip roads and expressways driven both ways, from the street up and down again')}
{ // the railing holds a car, a walker can climb over it and lands below
 const g=fresh();g.trafficManager.setPopulation=()=>{};for(const v of g.trafficManager.pool)v.active=false;const r=ROUTES.find(r=>r.id==='vtc'),k=Math.floor(r.points.length/2),q=r.points[k],p=g.player;for(const yaw of[0,Math.PI,.6,2.4]){place(g,{x:q.x,z:q.z,yaw,h:r.y[k]},true);for(let i=0;i<200;i++){g.step(DT,{forward:1});g.drain()}assert(p.height>5,'car fell '+p.height)}
 place(g,{x:q.x,z:q.z,h:r.y[k]},false);for(let i=0;i<240;i++){g.step(DT,{forward:1,cameraYaw:0});g.drain()}assert(p.height>6&&!p.vehicle,'walker is kept on '+p.height);let below=false;for(let i=0;i<400;i++){if(i%50===5)g.jump();g.step(DT,{forward:1,cameraYaw:0});g.drain();if(p.height<=.01&&!p.fly){below=true;break}}assert(below,'walker came down '+p.height+' '+p.z);assert(fits(p.x,p.z,0,'foot',boxes));
 // Walking up the ramp from the street and into a car parked on top.
 const a=r.points[0];place(g,{x:a.x+3,z:a.z},false);for(let i=0;i<60*30;i++){g.step(DT,{forward:1,sprint:true,cameraYaw:-Math.PI/2});g.drain()}assert(p.height>6.5,'walked up '+p.height+' '+p.x);const c=g.vehicles.find(v=>v.id==='car0');Object.assign(c,{x:p.x-3,z:p.z+1.5,yaw:-Math.PI/2,h:p.deck,deck:p.deck,occupied:false,speed:0,burnt:false,hp:100,active:true});for(let i=0;i<30;i++)g.step(DT,{});assert(g.switchVehicle(),'gets in '+JSON.stringify(g.drain()));assert(p.height>6.5);for(let i=0;i<60;i++)g.step(DT,{brake:true});assert(g.switchVehicle());assert(p.height>6.5,'gets out on top');console.log('PASS railings hold cars; people walk up, climb over, land, and use vehicles on top')}
{ // traffic and patrols use them too
 const g=fresh(5),r=ROUTES.find(r=>r.id==='t74c'),k=30,q=r.points[k];place(g,{x:q.x,z:q.z,yaw:0,h:r.y[k]},true);let up=0,odd=0;for(let i=0;i<60*60;i++){g.step(DT,{brake:true});g.drain();if(i%30===0)for(const v of g.trafficManager.pool){if(!v.active)continue;if(v.deck>3){up++;if(Math.abs(DECKS.floor(v.x,v.z,v.deck+.5)-v.deck)>1.2)odd++}}}assert(up>40,'cars on the ring '+up);assert.equal(odd,0);
 g.street.setHeat(3);let near=false;for(let i=0;i<60*60&&!near;i++){g.player.hp=100;g.step(DT,{brake:true});g.drain();near=g.street.pursuit.cars.some(v=>v.active&&distance(v,g.player)<16&&Math.abs((v.h||0)-g.player.height)<1.5)}assert(near,'patrol car came up');
 const way=roadRoute({x:-300,z:104,deck:0},{x:q.x,z:q.z,deck:r.y[k]},boxes,g.trafficManager.graph);assert(way.length>10,'route '+way.length);console.log('PASS traffic, patrol cars and directions know the upper level')}
{ // saving up there brings you back up there, and a called car comes up as well
 const g=fresh(9),r=ROUTES.find(r=>r.id==='t74c'),k=30,q=r.points[k];place(g,{x:q.x,z:q.z,yaw:0,h:r.y[k]},false);for(let i=0;i<30;i++)g.step(DT,{});assert(Math.abs(g.player.height-r.y[k])<.4);
 const c=new CityGame(boxes,g.serialize(),seeded(9),config);c.groundAt=g.groundAt;c.step(DT,{});assert(Math.abs(c.player.height-r.y[k])<.4,'reloaded at '+c.player.height);assert(distance(c.player,q)<3);
 c.player.money=5000;c.specialActors.reset();assert(c.street.gadgets.callRide());for(let i=0;i<240;i++){c.step(DT,{});c.drain()}const v=c.vehicles.find(v=>v.id==='bike0');assert(distance(v,c.player)<96&&Math.abs((v.h||0)-c.player.height)<1.6,'scooter at '+distance(v,c.player)+' h '+v.h);console.log('PASS saving and phoning for a scooter work on a flyover')}
