// Waking up: at a clinic when knocked down, at a police post when picked up, a few steps back when merely stuck.
import assert from 'node:assert/strict';
import {fresh,layout,towns} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {HAVENS,FREE,havenLot,doorstep,isleOf,countyOf} from '../dist/data/havens.mjs';
import {SIGHTS} from '../dist/data/sights.mjs';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {layTown} from '../dist/world/TownLayout.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {TOWNS} from '../dist/data/geo.mjs';
import {fits,distance,bodiesOverlap} from '../dist/core.mjs';
import {routeAt} from '../dist/data/routes.mjs';
import {laneAt} from '../dist/data/sights.mjs';
import {underRail} from '../dist/data/regions.mjs';
const lane=(x,z)=>CONFIG.roadTest({x,z})||!!routeAt(x,z)||!!laneAt(x,z);
const roof=(g,p)=>[...g.boxes.query(p.x,p.z,.5)].some(b=>b.layer==='building'&&b.solid!==false&&Math.abs(b.x-p.x)<b.w/2&&Math.abs(b.z-p.z)<b.d/2);
// Every point on its own: a real house stands behind it, and the way ahead is open.
{const g=fresh();for(const v of g.vehicles)if(v.id!=='bike0')Object.assign(v,{active:false,x:-9e3,z:-9e3});for(const h of HAVENS){const at=doorstep(h),v=h.free?FREE.find(f=>f.haven===h):layout.buildings.find(v=>v.haven===h);assert(v,h.name+' has no building');assert.equal(v.sign,h.name);assert(!v.shop,h.name+' is also a shop');const f={x:h.x,z:h.z};assert(roof(g,f),h.name+' is hollow');assert(distance(at,f)<11);
  const q=g.street.wake.settle(h);assert(q,h.name+' has no room at the door');assert(distance(q,at)<4,h.name+' pushed '+distance(q,at).toFixed(1));assert.equal(isleOf(h.x,h.z),h.isle,h.name+' island');assert(!lane(q.x,q.z)&&!underRail(q.x,q.z)&&!g.boxes.decks.under(q.x,q.z,1)&&!g.boxes.water(q.x,q.z),h.name)}
 for(const isle of new Set(SIGHTS.map(s=>isleOf(s.x,s.z)))){for(const k of['care','law'])assert(HAVENS.some(h=>h.isle===isle&&h.kind===k),isle+' '+k)}
 for(const c of new Set(SIGHTS.map(s=>s.county)))for(const k of['care','law'])assert(HAVENS.some(h=>h.county===c&&h.kind===k),c+' '+k);
 console.log('PASS '+HAVENS.filter(h=>h.kind==='care').length+' clinics and '+HAVENS.filter(h=>h.kind==='law').length+' police posts, each a building with a clear doorstep, in every county and on every island')}
// The fifty sights, three ways each, with the real clock and the real keys.
{const g=fresh(),c=await pad(g),p=g.player,ways={care:0,law:0,back:0};let crossed=0,onLane=0,blocked=0,far=0;
 for(const s of SIGHTS)for(const how of['care','law','back']){g.street.business.owned={};g.specialActors.reset();g.street.pursuit.reset();for(const v of g.vehicles)v.occupied=false;const spot=[0,1,2,3,4,5,6].flatMap(r=>[0,1,2,3,4,5,6,7].map(i=>({x:s.x+Math.sin(i*.785)*r,z:s.z+Math.cos(i*.785)*r}))).find(q=>fits(q.x,q.z,0,'foot',g.boxes,.5)&&!g.boxes.water(q.x,q.z))||s;
  Object.assign(p,{x:spot.x,z:spot.z,px:spot.x,pz:spot.z,vehicle:null,height:0,deck:0,roof:false,vy:0,speed:0,swim:false,hp:100,inv:0,money:1000});g.trail=[];g.lastSafe=null;g.dead=0;g.drain();frame(g,c);const from={x:p.x,z:p.z},isle=isleOf(from.x,from.z);let ev=[];
  if(how==='care'){p.inv=0;p.armor=0;g.hurt(200);assert(g.dead>0,s.name);for(let i=0;i<600&&g.dead>0;i++)ev.push(...frame(g,c))}
  else if(how==='law'){g.street.busted();for(let i=0;i<600&&g.dead>0;i++)ev.push(...frame(g,c))}
  else{// Walk a little, then ask to be freed.
   for(const k of['KeyW','KeyD','KeyS','KeyA']){c.key(k,true);for(let i=0;i<70;i++)frame(g,c);c.key(k,false)}g.specialActors.reset();g.drain();const was={x:p.x,z:p.z};assert(g.rescue(true),s.name);ev=g.drain();if(distance(p,was)>75){far++;console.log('far from',s.name,g.trail.length,distance(p,was)|0,!!g.boxes.water(was.x,was.z))}}
  const e=ev.find(e=>e.type==='recover');assert(e,s.name+' '+how);const kind=e.wake.kind;if(how==='care')assert.equal(kind,'care',s.name);if(how==='law')assert.equal(kind,'law',s.name);
  if(how!=='back'){const h=HAVENS.find(h=>h.name===e.wake.name);assert(h&&distance(doorstep(h),p)<4.2,s.name+' is not at '+e.wake.name);assert.equal(h.county,s.county,s.name+' woke in '+h.county);assert.equal(p.vehicle,null)}
  ways[kind]=(ways[kind]||0)+1;if(isleOf(p.x,p.z)!==isle)crossed++;if(how!=='back'||kind!=='back'){if(lane(p.x,p.z))onLane++;
   const a={x:p.x,z:p.z};c.camera.yaw=p.yaw;c.key('KeyW',true);for(let i=0;i<70;i++)frame(g,c);if(distance(a,p)<2.4&&g.entities.some(e=>e.active&&distance(e,p)<1.4)){c.key('KeyD',true);for(let i=0;i<50;i++)frame(g,c);c.key('KeyD',false)}c.key('KeyW',false);if(distance(a,p)<2.4){blocked++;console.log('blocked at',e.wake.name,distance(a,p).toFixed(1))}}
  assert(fits(p.x,p.z,0,'foot',g.boxes,.35,p.deck||0),s.name+' inside something')}
 assert.equal(SIGHTS.length,50);assert.equal(crossed,0,'crossed the water');assert.equal(onLane,0,'woke on a lane');assert.equal(blocked,0,'cannot walk away');assert.equal(far,0);assert(ways.back>=45,'stuck people are only moved a little: '+ways.back);console.log('PASS 50 sights, three ways each: 0 across the water, 0 on a lane, everybody walks straight out',JSON.stringify(ways))}
// Only the part of the island one stands in exists; the rest is put up on arrival, before anyone is stood there.
{const L=createRegionalLayout(),boxes=spatialIndex(L.boxes,32,CONFIG.bounds);boxes.water=CONFIG.waterAt;const g=new CityGame(boxes,null,seeded(5),{...CONFIG,shops:L.shops}),done=new Set(),p=g.player;let calls=0;const add=()=>{};g.prepareArea=q=>{calls++;for(const t of TOWNS){const b=t.bounds;if(done.has(t.id)||q.x<b.minX-90||q.x>b.maxX+90||q.z<b.minZ-90||q.z>b.maxZ+90)continue;done.add(t.id);const run=layTown(t,L,boxes,add);while(!run.next().done);}};
 for(const s of SIGHTS.filter(s=>['九份茶樓','太魯閣牌樓','佛光山大佛','日月潭'].includes(s.name))){for(const v of g.vehicles)v.occupied=false;Object.assign(p,{x:s.x,z:s.z,vehicle:null,inv:0,height:0,armor:0});g.hurt(500);for(let i=0;i<400&&g.dead>0;i++)g.step(1/60,{});assert(fits(p.x,p.z,0,'foot',boxes,.45),s.name);assert(!roof(g,p))}assert(calls>=4&&done.size>=3);console.log('PASS the neighbourhood is built before the player is placed ('+[...done].join(', ')+')')}
// Home, scooter, repeated calls, old saves.
{const g=fresh(),p=g.player,q=g.street.business.places.find(q=>q.x<-300);Object.assign(p,{x:q.x+40,z:q.z,vehicle:null,inv:0,armor:0});for(const v of g.vehicles)v.occupied=false;g.street.business.owned[q.id]=0;g.hurt(500);while(g.dead>0)g.step(1/60,{});assert(distance(p,q)<4.5,'a home close by comes first '+distance(p,q).toFixed(1));Object.assign(p,{x:6600,z:-6800,inv:0,armor:0,height:0});g.lastSafe=null;g.trail=[];g.hurt(500);while(g.dead>0)g.step(1/60,{});assert(countyOf(p.x,p.z)==='臺北市','but not from the other end of the island');
 const bike=g.vehicles.find(v=>v.id==='bike0');assert(distance(bike,p)<14&&!lane(bike.x,bike.z)&&!bodiesOverlap(bike,'bike',p,'foot'),'the scooter was brought along');assert(p.yaw===HAVENS.find(h=>distance(doorstep(h),p)<4).yaw);
 const r=fresh(g.serialize());assert(distance(r.player,p)<1);console.log('PASS a home nearby comes first, the scooter follows, the save loads')}
{const g=fresh(),p=g.player,c=await pad(g);for(const v of g.vehicles)v.occupied=false;Object.assign(p,{x:-300,z:104.5,px:-300,pz:104.5,vehicle:null,yaw:Math.PI/2});g.trail=[];c.camera.yaw=Math.PI/2;c.key('KeyW',true);for(let i=0;i<300;i++)frame(g,c);c.key('KeyW',false);const a={x:p.x,z:p.z},money=p.money;assert(g.rescue(true));const d=distance(a,p);assert(d>2&&d<40,'a few steps back '+d.toFixed(1));assert.equal(p.money,money,'free of charge');assert(g.rescue(true));assert(HAVENS.some(h=>distance(doorstep(h),p)<4.2),'asked again, a clinic or a post');
 const car=g.vehicles.find(v=>v.id==='car0');Object.assign(car,{x:-300,z:100,yaw:Math.PI/2,active:true,occupied:true,hp:100});Object.assign(p,{x:-300,z:100,px:-300,pz:100,yaw:Math.PI/2,vehicle:'car0',speed:0});g.trail=[];g.asked=null;g.street.wake.asked=null;c.key('KeyW',true);for(let i=0;i<150;i++)frame(g,c);c.key('KeyW',false);assert(g.rescue(true));assert.equal(p.vehicle,'car0','the driver stays in the car');console.log('PASS stuck: a few steps back for free, in the same car; asked twice, the nearest door')}
process.exit(0);
