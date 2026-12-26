// Backpack, new weapons and items, owned vehicles, and one activity in each of the 22 counties.
import assert from 'node:assert/strict';
import {fresh} from './street-missions.mjs';
import {ITEMS} from '../dist/simulation.mjs';
import {ARMS,GROUPS,ICONS,SUPPLY,FEEL,STRIKES,NOTES} from '../dist/data/armory.mjs';
import {LOCAL,BAGS} from '../dist/data/goods.mjs';
import {MODELS,trafficModel} from '../dist/street/Models.mjs';
import {CATALOGUE} from '../dist/street/Rides.mjs';
import {COUNTY_PLAY} from '../dist/data/counties.mjs';
import {rank,POSTS,local} from '../dist/street/Counties.mjs';
import {distance,fits} from '../dist/core.mjs';
import {waterAt} from '../dist/data/west.mjs';
import {SIGHTS} from '../dist/data/sights.mjs';
const dt=1/60,run=(g,s,input={})=>{for(let t=0;t<s;t+=dt)g.step(dt,typeof input==='function'?input(t):input)};
const put=(g,q,o={})=>{for(const v of g.vehicles)v.occupied=false;g.dead=0;g.specialActors.reset();g.street.pursuit.reset();Object.assign(g.player,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:0,vehicle:null,hp:100,armor:0,speed:0,height:0,deck:0,roof:false,swim:false,chute:null,fly:null,floor:0,tilt:0,vy:0,inv:0,mx:0,mz:0,vault:null,...o});g.lastSafe=null;g.boarding=null;g.drain()};
// ---- data
{const listed=GROUPS.flatMap(([,l])=>l);for(const id of Object.keys(ITEMS)){assert(listed.includes(id),'not in the wheel: '+id);assert(ICONS.includes(id),'no icon: '+id);assert(FEEL[id]||NOTES[id],'no note: '+id);if(ITEMS[id].kind==='gun')assert(FEEL[id]);if(ITEMS[id].kind==='melee')assert.equal(STRIKES[id].length,3)}
 assert.equal(new Set(listed).size,listed.length);assert.equal(new Set(ICONS).size,ICONS.length);assert.equal(LOCAL.length,22);assert.equal(new Set(LOCAL.map(f=>f.county)).size,22);for(const id of ARMS)assert(ITEMS[id].price>0);
 console.log('PASS '+Object.keys(ITEMS).length+' items all have a picture, a note and a place in the wheel')}
// ---- bag
const g=fresh(null,5),p=g.player,B=g.bag;
{const start=B.load;assert(start>40&&start<BAGS[0].room,'start load '+start);const free=B.space('bento');assert.equal(B.add('bento',400),Math.min(free,99));assert(B.load<=B.room);while(B.add('riceball',1));assert(B.space('riceball')===0);assert(B.load<=B.room);
 const shop=g.ammoShop.shops[0];put(g,shop);assert(B.atLocker(),'shop door');p.money=1e6;assert.equal(g.ammoShop.buySupply('bandage'),false);assert(g.ammoShop.buyArm('axe')===false,'full bag refuses');assert(B.store('sniper'));assert(!B.has('sniper'));assert.equal(g.selectWeapon('sniper'),false);assert.equal(g.assignSlot(0,'sniper'),false);assert(g.ammoShop.buyArm('axe'));assert.equal(g.ammoShop.buyArm('axe'),false);assert.equal(B.take('sniper'),false,'no room to take it back');assert(B.upgrade());assert(B.take('sniper'));assert(B.upgrade());assert.equal(B.upgrade(),false);
 for(const id of ARMS){assert(g.ammoShop.buyArm(id)||g.inventory[id].count===1,id);assert.equal(g.inventory[id].count,1)}assert(g.ammoShop.buy('rocket','fill'));assert(g.inventory.rocket.reserve<=12);assert.equal(B.local().county,'臺中市');assert(g.ammoShop.buySupply('local_taichung'));assert.equal(g.ammoShop.buySupply('local_tainan'),false);
 assert(B.drop('riceball'));assert.equal(B.drop('pistol'),false);p.hp=40;const n=g.inventory.bento.count;g.cool=0;assert(B.use('bento'));assert.equal(p.hp,100);assert.equal(g.inventory.bento.count,n-1);assert.notEqual(p.weapon,'bento');g.cool=0;assert.equal(B.use('bento'),false,'nothing wasted at full health');
 assert.equal(B.quick('armor'),true);assert(p.armor>0);g.selectWeapon('axe');
 const again=fresh(g.serialize(),5);assert.equal(again.bag.level,2);assert.equal(again.inventory.axe.count,1);assert.equal(again.inventory.rocket.reserve,g.inventory.rocket.reserve);assert.equal(again.player.weapon,'axe');
 const old=JSON.parse(g.serialize());delete old.bag;for(const id of Object.keys(old.inventory))if(ITEMS[id].price||id==='bento')delete old.inventory[id];const o=fresh(JSON.stringify(old),5);assert.equal(o.bag.level,0);assert.equal(o.inventory.axe.count,0);assert.equal(o.inventory.pistol.count,1);
 console.log('PASS the bag has a limit, a locker, two bigger sizes, and survives a reload; older saves still open')}
// ---- weapons
const field={x:-3180,z:-700};
const target=(d=9)=>{const e=g.entities.find(e=>!e.special&&!e.role)||g.entities[0];Object.assign(e,{active:true,hp:100,x:p.x,z:p.z+d,px:p.x,pz:p.z+d,yaw:Math.PI,stun:0,fly:null,floor:0,tilt:0,deck:0,flee:0,state:'IDLE',wait:9,cower:0});return e};
const aim=(d=9,up=0)=>{const c=g.getCombat();c.setRay({x:p.x,y:1.5,z:p.z},{x:0,y:up,z:d})};
{put(g,field);p.yaw=0;g.time=12;
 const shoot=(id,d,up=-.2)=>{put(g,field);for(const e of g.entities)if(!e.special){e.active=false;e.x=e.z=-1e3}const e=target(d);assert(g.selectWeapon(id),id);g.cool=0;g.reload=0;p.ammo=ITEMS[id].mag||0;g.stashAmmo();aim(d,up);g.getCombat().attack();return e};
 let e=shoot('taser',8);run(g,.3,()=>{aim(8,-.2);return{}});assert(e.hp>85&&e.stun>1,'taser stuns, not kills');
 e=shoot('doubleBarrel',4,-.1);assert(e.hp<45,'double barrel '+e.hp);assert.equal(p.ammo,1);
 e=shoot('burst',10,-.3);run(g,.4,()=>{aim(10,-.3);return{}});assert.equal(p.ammo,27,'three rounds from one press, left '+p.ammo);assert(e.hp<60);
 e=shoot('lmg',12,-.3);run(g,1,()=>{aim(12,-.3);return{fire:true,aim:true,cameraYaw:0}});assert(p.ammo<=66&&p.ammo>=60,'lmg '+p.ammo);
 e=shoot('rocket',22,-1.45);run(g,1.5);assert(g.drain().some(q=>q.type==='explosion'));assert.equal(e.hp,0,'rocket');assert.equal(p.hp,100,'22 m is far enough');
 e=shoot('flare',14,-.3);run(g,4,()=>{Object.assign(e,{x:p.x,z:p.z+14});return{}});assert(e.hp<75);
 for(const id of ['baton','pipe','wrench','axe']){put(g,field);const e=target(1.4);g.selectWeapon(id);g.cool=0;aim(2,-.1);g.getCombat().attack();run(g,.3);assert(e.hp<100,id)}
 const lob=(id,s)=>{put(g,field);for(const e of g.entities)if(!e.special){e.active=false;e.x=e.z=-1e3}const e=target(13);g.inventory[id].count=3;g.selectWeapon(id);g.cool=0;aim(13,3);g.getCombat().attack();assert.equal(g.inventory[id].count,2);g.drain();const seen=[];for(let t=0;t<s;t+=dt){Object.assign(e,{x:p.x,z:p.z+13});g.step(dt,{});seen.push(...g.drain().map(q=>q.type))}return{e,seen}};
 let r=lob('grenade',4);assert(r.seen.includes('explosion'));assert(r.e.hp<70,'grenade '+r.e.hp);r=lob('flashbang',1.95);assert(r.seen.includes('bang'));assert(r.e.stun>1);r=lob('molotov',2.6);assert(r.seen.includes('shatter'));assert(g.street.gadgets.fires.some(f=>f.active));run(g,9);assert(!g.street.gadgets.fires.some(f=>f.active));
 const v=g.vehicles.find(v=>v.id==='car0');put(g,field);Object.assign(v,{x:p.x+2.6,z:p.z,yaw:0,hp:0,burn:2,burnt:false,active:true,owned:true});g.inventory.repairKit.count=1;g.selectWeapon('repairKit');g.cool=0;assert(g.useItem());assert.equal(v.hp,60);
 console.log('PASS new weapons: shock, two barrels, three-round bursts, belt-fed fire, rockets, flares, grenades, fire bottles, flash, four new clubs and repairs')}
// ---- vehicles
{const R=g.street.rides;p.money=1e7;for(const c of CATALOGUE){assert(MODELS[c.model],c.model);if(R.list.length<12)assert(R.buy(c.model))}assert.equal(R.buy('scooter'),false,'garage is full');let n=0;for(const at of [{x:-300,z:113},{x:6560,z:-7086}]){for(let i=0;i<R.list.length;i++){put(g,at);g.ensureSafe();g.drain();assert(R.call(i),R.list[i].model+' '+JSON.stringify(g.drain()));run(g,3.2);const v=R.v;assert(v.active&&v.model===R.list[i].model&&distance(v,p)<96,v.model+' was delivered');const m=MODELS[v.model];assert(fits(v.x,v.z,v.yaw,v.type,g.boxes,m.long||.43),v.model+' stands free');n++}}
 const v=R.v;put(g,{x:v.x+2,z:v.z});Object.assign(p,{vehicle:'mine0',x:v.x,z:v.z,yaw:v.yaw});v.occupied=true;v.hp=77;const again=fresh(g.serialize(),5);assert.equal(again.street.rides.list.length,12);assert.equal(again.street.rides.v.model,v.model);assert.equal(again.player.vehicle,'mine0');put(g,{x:v.x+3,z:v.z});g.street.explode(v);R.note();assert(R.list[R.out].lost);put(g,{x:-300,z:113});const m=p.money;assert(R.call(R.out));assert.equal(m-p.money,460,'insurance');run(g,3.2);assert.equal(R.v.hp,100);assert(!R.v.burnt);const k=R.list.length;assert(R.sell(0));assert.equal(R.list.length,k-1);
 const seen=new Set();for(let i=0;i<6000;i++){seen.add(trafficModel('car',Math.random,i%2>0,true));seen.add(trafficModel('bike',Math.random,false,true))}for(const m of ['ambulance','dumper','vintage','tractor','comet','superbike'])assert(seen.has(m),'in traffic: '+m);
 console.log('PASS '+CATALOGUE.length+' vehicles can be bought, '+n+' deliveries stopped at a free kerb, wrecks are insured')}
// ---- counties
{assert.equal(COUNTY_PLAY.length,22);const C=g.street.counties,bad=[];p.money=0;
 for(const d of COUNTY_PLAY){assert(Number.isFinite(d.x),d.county+' has no place');assert(fits(d.x,d.z,0,'foot',g.boxes,.5),d.title+' ring is blocked');assert(!waterAt(d.x,d.z));for(const[s,b]of POSTS)assert(!waterAt(local(d,s,b).x,local(d,s,b).z));put(g,d);g.time=d.id==='lienchiang'?22:14;const cash=p.money;assert.equal(g.street.prompt(),d.title);g.interact();assert.equal(C.now?.d.id,d.id,d.title);let t=0;const n=C.now,bot={};
  if(n.points)for(const q of n.points)assert(d.kind==='swim'?waterAt(q.x,q.z)||distance(q,d)<1:!waterAt(q.x,q.z),d.title+' point '+JSON.stringify(q));if(n.things)assert.equal(n.things.length,d.n,d.title+' things '+n.things.length);
  while(C.now===n&&t<200){t+=dt;let i={};if(n.kind==='timing'||n.kind==='lantern'){if(Math.abs(C.bar-n.zone)<n.wide*.3&&!(n.hold>0))C.press()}else if(n.kind==='mash'){if(Math.floor(t*8)!==bot.k){bot.k=Math.floor(t*8);C.press()}}else if(n.kind==='dice'){if(!n.dice)C.press()}else if(n.kind==='race'||n.kind==='swim'){const q=n.points[n.i];Object.assign(p,{x:q.x,z:q.z,vehicle:null})}else if(n.kind==='collect'){const q=n.things.find(q=>!q.got);if(q)Object.assign(p,{x:q.x,z:q.z})}else if(n.kind==='dodge'){p.hp=100;g.dead=0;Object.assign(p,{fly:null,floor:0});i={forward:1,cameraYaw:Math.atan2(d.x+Math.cos(t*1.3)*3-p.x,d.z+Math.sin(t*1.3)*3-p.z)}}else if(n.kind==='balloon'){const v=n.balloon;if(p.vehicle!==v.id)g.street.craft.enter(v);i={up:true}}g.step(dt,i)}
  if(!C.done.has(d.id))bad.push(d.title+' '+t.toFixed(0)+'s '+JSON.stringify(g.drain().filter(e=>e.type.startsWith('mission')).slice(-1)));else assert(p.money>cash,d.title+' pays');if(p.vehicle){g.street.craft.release?.(g.activeVehicle());p.vehicle=null;for(const c of g.street.craft.list)c.occupied=false}}
 assert.deepEqual(bad,[]);assert.equal(C.done.size,22);assert(g.serialize().includes('counties'));const again=fresh(g.serialize(),5);assert.equal(again.street.counties.done.size,22);
 for(const[d,name]of[[[4,4,4,4,1,1],'狀元插金花'],[[1,2,3,4,5,6],'對堂'],[[4,4,4,2,3,5],'三紅'],[[2,2,2,2,1,3],'四進'],[[4,4,1,2,3,5],'二舉'],[[1,2,3,5,5,6],'什麼都沒有']])assert.equal(rank(d).name,name);
 console.log('PASS all 22 county activities can be started, finished and are remembered')}
