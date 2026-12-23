// Aircraft, boats, water, parachute, property, hold-ups, the workshop and the police helicopter: V7.0.
import assert from 'node:assert/strict';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {distance,fits} from '../dist/core.mjs';
import {GARAGE} from '../dist/street/story.mjs';
import {PLACES_FOR_SALE} from '../dist/street/Business.mjs';
import {lift,waterAt} from '../dist/data/west.mjs';
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds),config={...CONFIG,shops:layout.shops},DT=1/60;
const fresh=(raw=null,seed=5)=>{const g=new CityGame(boxes,raw,seeded(seed),config);g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);return g};
const run=(g,s,input={},each)=>{const seen=[];for(let t=0;t<s;t+=DT){g.step(DT,typeof input==='function'?input(t):input);seen.push(...g.drain().map(e=>e.type));if(each?.(t))break}return seen};
const foot=(g,x,z,h=0)=>{const v=g.activeVehicle();if(v)v.occupied=false;Object.assign(g.player,{vehicle:null,x,z,px:x,pz:z,height:h,ph:h,vy:0,speed:0,hp:100})};
const seat=(g,id)=>{const v=g.vehicles.find(v=>v.id===id);foot(g,v.x+(v.model==='boat'?0:2.6),v.z);assert(g.street.craft.enter(v));return v};
// --- the land: level in town, no steps on the way to the sea
{for(const [x,z]of[[0,0],[-1400,200],[-2100,-300]])assert.equal(lift(x,z),0);let top=0;for(let x=-2100;x>-4690;x-=2){const a=lift(x,104),b=lift(x-2,104);assert(Math.abs(a-b)<.5,'step at '+x);top=Math.max(top,a)}assert(top>40,'a real hill '+top);assert(lift(-4900,0)<1);assert(waterAt(-5100,0)&&!waterAt(-3000,0))}
// --- helicopter: spool up, climb, cruise, come down, step out; jump and open the parachute
{const g=fresh(),p=g.player,v=seat(g,'heli0'),x=p.x;run(g,12,{up:1,w:true});assert(p.height>25,'climbed '+p.height);run(g,6,{forward:1,gas:1,w:true,up:1});assert(p.height<200);
 const saved=fresh(g.serialize());assert(!(saved.player.height>1)&&fits(saved.player.x,saved.player.z,0,'foot',boxes)||saved.player.vehicle,'a save made in the air loads somewhere safe');
 const h=p.height;assert(g.switchVehicle(),'jump out');assert.equal(p.chute,'free');assert.equal(p.vehicle,null);run(g,1);g.jump();assert.equal(p.chute,'open');let fastest=0;const seen=run(g,60,{},()=>{fastest=Math.max(fastest,p.chute==='open'?-p.vy:0);return!p.chute});assert(!p.chute&&p.hp>60,'landed safely '+p.hp);assert(seen.includes('touchdown')||p.swim);assert(h>25)}
// --- without a hand on anything the parachute still opens
{const g=fresh(),p=g.player;foot(g,-2900,60,150);p.chute='free';p.vy=-1;run(g,60,{},()=>!p.chute);assert(p.hp>60)}
// --- the plane leaves the runway and stays up
{const g=fresh(),p=g.player;seat(g,'plane0');let up=0;run(g,40,t=>({w:true,forward:1,gas:1,up:p.speed>30?1:0}),()=>{up=Math.max(up,p.height)});assert(up>15,'plane height '+up)}
// --- boats stay on the water; people can swim and climb back out; cars sink
{const g=fresh(),p=g.player,v=seat(g,'boat0');for(let i=0;i<5;i++){run(g,8,{w:true,forward:1,gas:1,turn:i%2?1:-1,left:i%2===0,right:i%2===1});assert(waterAt(p.x,p.z)||fits(p.x,p.z,p.yaw,'foot',boxes),'boat on water '+p.x+','+p.z)}
 foot(g,-4960,60);run(g,1);assert(p.swim,'swimming');const hp=p.hp;run(g,5,{forward:1});assert(p.hp>=hp-1);
 const c=g.vehicles.find(v=>v.id==='car0');Object.assign(c,{x:-4960,z:40,active:true,occupied:true,burnt:false,hp:100});Object.assign(p,{vehicle:'car0',x:-4960,z:40,height:0,swim:false,speed:0});run(g,8);assert(!p.vehicle,'out of a sinking car')}
// --- property: buy, earn, collect, wake up there, keep it in the save
{const g=fresh(),p=g.player,q=g.street.business.places[0];foot(g,q.x,q.z);p.money=100;g.street.interact();assert(!(q.id in g.street.business.owned),'cannot buy without money');p.money=q.price+10;assert(g.street.interact());assert(q.id in g.street.business.owned);assert.equal(p.money,10);run(g,60);const due=g.street.business.owned[q.id];assert(due>0,'rent '+due);g.clock+=1;
 const h=fresh(g.serialize());assert(q.id in h.street.business.owned);assert(h.safeSpawns.some(s=>s.id==='home-'+q.id));assert.equal(PLACES_FOR_SALE.length,h.street.business.places.length)}
// --- workshop: parts cost money, change the car, survive a reload
{const g=fresh(),p=g.player,v=g.vehicles.find(v=>v.id==='car0');for(const o of g.vehicles)o.occupied=false;Object.assign(v,{type:'car',active:true,occupied:true,hp:100});Object.assign(p,{vehicle:'car0',x:GARAGE.x,z:GARAGE.z,yaw:Math.PI/2,speed:0,money:20000});assert(g.street.workshop());for(const k of['engine','tyre','armor','nitro'])assert(g.street.garage.fit(k),k);assert(!g.street.garage.fit('nitro'),'nitro is one level');assert(p.money<20000);const h=fresh(g.serialize()),w=h.vehicles.find(v=>v.id==='car0');assert.deepEqual(w.mods,v.mods);
 const race=(mods,sprint)=>{const g=fresh(),p=g.player,v=g.vehicles.find(v=>v.id==='car0');for(const o of g.vehicles)if(o!==v)Object.assign(o,{occupied:false,active:false,x:-1000,z:-1000});g.trafficManager.setPopulation=()=>{};g.street.parked.step=()=>{};Object.assign(v,{type:'car',model:'sedan',mods,n:1,active:true,occupied:true,hp:100,x:-1000,z:101});Object.assign(p,{vehicle:'car0',x:-1000,z:101,yaw:Math.PI/2,speed:0});let top=0;run(g,7,{forward:1,gas:1,w:true,sprint},()=>{top=Math.max(top,p.speed)});return top};
 const a=race({},false),b=race({engine:3},false),c=race({nitro:1},true);assert(b>a+1,'engine '+a+' '+b);assert(c>a+1,'nitro '+a+' '+c)}
// --- the police helicopter joins at three stars, follows, can be shot down and goes home when it is over
{const g=fresh(),p=g.player;foot(g,-600,113.8);g.street.setHeat(3);let up=false;run(g,30,{},()=>{p.hp=100;p.inv=9;g.specialActors.alert.lastSeen=g.clock;g.specialActors.alert.lastKnown={x:p.x,z:p.z};if(g.street.chopper.active)up=true;return up&&distance(g.street.chopper.v,p)<90});assert(up,'helicopter came');const c=g.street.chopper;for(let i=0;i<40&&c.v.hp>0;i++)c.hit(20);run(g,25,{},()=>{p.hp=100;p.inv=9;return!c.active});assert(!c.active,'shot down')}
console.log('PASS: land, helicopter, plane, parachute, boats, swimming, sinking, property, workshop, nitro and police helicopter');
