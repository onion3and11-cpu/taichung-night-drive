// The five public halls: in from the pavement by key and by touch, along everything on show, up the stairs and down, out the way one
// came; saved and loaded inside, with a car across the door, in rain on the lowest setting, wanted, and after going far away and coming back.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh as make,boxes,layout} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {VENUES,venueLot,OUTSIDE_ONLY,OUTSIDE_NOTE} from '../dist/data/venues.mjs';
import {BOARDS} from '../dist/world/Venues.mjs';
import {MobileUI} from '../dist/street/Mobile.mjs';
import {STYLES} from '../dist/art/Paintings.mjs';
import {fits,distance,footPathClear,angleDelta} from '../dist/core.mjs';
import {ISLAND_SIGNS} from '../dist/data/regions.mjs';
import {STORY,SIDE,GIVERS,DROPS} from '../dist/street/story.mjs';
import {GREATER_CONFIG} from '../dist/data/greater.mjs';
import {routeAt} from '../dist/data/routes.mjs';
const fresh=(raw=null,seed=3)=>{const g=make(raw,seed,{buildings:layout.buildings});return g};
const clearOut=g=>{for(const v of g.vehicles){v.occupied=false;if(v.traffic||v.parked)Object.assign(v,{active:false,x:-1e3,z:-1e3})}for(const e of g.entities)Object.assign(e,{active:false,x:-1e3,z:-1e3})};
const stand=(g,q,yaw=0,h=0)=>{Object.assign(g.player,{vehicle:null,x:q.x,z:q.z,px:q.x,pz:q.z,yaw,pyaw:yaw,speed:0,height:h,ph:h,deck:h,vy:0,fly:null,floor:0,roof:false,hp:100,inv:9e9});g.lastSafe=null};
const acts=g=>({interact:()=>g.interact(),vehicle:()=>g.switchVehicle()}),run=(g,c,s,each)=>{const ev=[];for(let i=0;i<Math.round(s*60);i++){each?.(i);ev.push(...frame(g,c))}return ev};
// Every place a person can get to from where they are, on both floors.
const reachable=(r,from,h0=0)=>{const step=.3,seen=new Map(),todo=[{u:from.u,d:from.d,h:h0,w:r.at(from.u,from.d)}],key=q=>Math.round(q.u/step)+':'+Math.round(q.d/step)+':'+Math.round(q.h/.8);seen.set(key(todo[0]),todo[0]);while(todo.length){const q=todo.pop();for(const[a,b]of[[step,0],[-step,0],[0,step],[0,-step]]){const u=q.u+a,d=q.d+b;if(Math.abs(u)>r.W/2||d<0||d>r.D)continue;const w=r.at(u,d),h=r.strips?boxes.decks.floor(w.x,w.z,q.h+.02):0,n={u,d,h,w};if(Math.abs(h-q.h)>.5||!fits(w.x,w.z,0,'foot',boxes,.43,h)||seen.has(key(n)))continue;seen.set(key(n),n);todo.push(n)}}return[...seen.values()]};
assert.equal(VENUES.length,5);assert.equal(new Set(VENUES.map(v=>v.id)).size,5);{const a=VENUES.find(v=>v.id==='gmus'),b=VENUES.find(v=>v.id==='tmus');assert(a.name==='國立臺灣美術館'&&b.name==='臺中市立美術館'&&distance(a,b)>500,'two museums, two places')}
// ---- where they stand ----
{const g=fresh();for(const v of VENUES){const e=v.entry;assert(fits(e.x,e.z,0,'foot',boxes),v.id+' door blocked');assert(!GREATER_CONFIG.roadTest(e)&&!routeAt(e.x,e.z),v.id+' door on a road');
  // Twenty metres of free ground lead up to the door.
  let from=null;for(let i=0;i<9&&!from;i++)for(const k of[1,-1]){const a=k*i*.17,q={x:e.x-Math.sin(e.yaw+a)*20,z:e.z-Math.cos(e.yaw+a)*20};if(footPathClear(q,e,boxes)){from=q;break}}assert(from,v.id+': no straight way to the door')}
 const mine=[...STORY,...Object.values(SIDE)].flatMap(m=>m.steps||[]).flatMap(s=>[s.at,...(s.points||[])]).filter(q=>q&&Number.isFinite(q.x));for(const q of[...mine,...Object.values(GIVERS),...Object.values(DROPS),...GREATER_CONFIG.safeSpawns])assert(!venueLot(q.x,q.z,1),'built on a place of the story '+JSON.stringify(q));
 for(const v of layout.buildings)assert(!venueLot(v.x,v.z,Math.min(v.w,v.d)/2-1),'built over a house '+v.id);assert(mine.some(q=>q.x===-1452&&q.z===106));console.log('PASS five doors with free ground before them; no road, house, shop, spawn or place of the story was built over ('+mine.length+' places of missions looked at)')}
// ---- in and out, everything reachable ----
let works=0;for(const V of VENUES)for(const mode of['desktop','mobile']){const g=fresh();g.touch=mode==='mobile';clearOut(g);const p=g.player,S=g.street.stores,e=V.entry;const c=await pad(g,{mode,actions:acts(g)}),press=()=>{if(mode==='mobile'){new MobileUI(g,acts(g));document.getElementById('mobileInteract').onpointerdown({pointerType:'touch',preventDefault(){}})}else{c.key('KeyE');c.key('KeyE',false)}};
 // On foot from the street with the stick or W, then the key.
 const far={x:e.x-Math.sin(e.yaw)*6,z:e.z-Math.cos(e.yaw)*6};stand(g,far,e.yaw);c.camera.yaw=e.yaw;const go=on=>mode==='mobile'?on?c.stick(0,.7):c.letGo():c.key('KeyW',on);go(true);run(g,c,8,()=>{if(distance(p,e)<1.2)go(false)});go(false);run(g,c,.3);assert(distance(p,e)<1.75,V.id+' '+mode+' walked to '+p.x.toFixed(1)+','+p.z.toFixed(1));assert.match(g.street.prompt()||'',/進入/);press();run(g,c,.2);const r=S.room;assert(r?.venue===V,V.id+' '+mode+' did not open');
 const l=S.local(p),floor=reachable(r,l);assert(floor.length>200,V.id+' cramped '+floor.length);
 if(mode==='desktop'){for(const s of r.spots){const near=floor.filter(q=>distance(q.w||r.at(q.u,q.d),s)<s.reach-.1&&Math.abs(q.h-s.level)<.6);assert(near.length,V.id+': '+s.title+' cannot be reached');const q=near.sort((a,b)=>distance(a.w,s)-distance(b.w,s))[Math.min(near.length-1,6)];stand(g,q.w,Math.atan2(s.x-q.w.x,s.z-q.w.z),q.h);c.camera.yaw=p.yaw;run(g,c,.1);const f=S.focus;assert(f,V.id+': nothing to look at beside '+s.title);works++;
    if(f===s){const i=S.info(f);assert(!i.cost&&i.can&&i.name===s.title);const m=p.money;press();run(g,c,.05);assert.equal(S.info(f).note,s.text,'caption');press();assert.notEqual(S.info(f).note,s.text);assert.equal(p.money,m)}}
  for(const z of V.zones)assert(floor.some(q=>q.u>z.u0&&q.u<z.u1&&q.d>z.d0&&q.d<z.d1&&(q.h>2.3)===!!z.up),V.id+': no way to '+z.name);
  // Bullets, eyes and the camera stop at the walls and the floors.
  for(const b of r.boxes.filter(b=>b.layer==='interior'&&b.h>2.8&&Math.max(b.w,b.d)>3.4))assert(b.camera!==false&&b.sight!==false,V.id+' camera or eyes through a wall')}
 // And out through the door on foot, five times over.
 for(let k=0;k<(mode==='desktop'?5:1);k++){if(!S.room){stand(g,e,e.yaw);run(g,c,.1);press();run(g,c,.1);assert(S.room,V.id+' again '+k)}stand(g,r.at(r.door.u,2.2),r.yaw+Math.PI);c.camera.yaw=r.yaw+Math.PI;go(true);run(g,c,4,()=>{if(!S.room)go(false)});go(false);assert.equal(S.room,null,V.id+' keeps the visitor '+k);assert(distance(p,e)<2.5&&fits(p.x,p.z,0,'foot',boxes),V.id+' not at its door');for(const b of r.v.core)assert.equal(b.off,false,V.id+' left open')}
 clearOut(g)}
console.log('PASS five halls by key and by touch: walked in, '+works+' works and every room reached, captions read, out by the same door, five times over');
// ---- stairs ----
{const V=VENUES.find(v=>v.id==='gmus'),g=fresh();clearOut(g);const p=g.player,S=g.street.stores,c=await pad(g,{actions:acts(g)});stand(g,V.entry,V.entry.yaw);assert(g.street.interact());const r=S.room,{stair:t,y}=V.up;for(let k=0;k<3;k++){stand(g,r.at(t.u,t.d0-.7),r.yaw);c.camera.yaw=r.yaw;c.key('KeyW');run(g,c,5,()=>{if(S.local(p).d>t.d1+1.2)c.key('KeyW',false)});c.key('KeyW',false);run(g,c,.3);assert(Math.abs(p.height-y)<.1,'not upstairs: '+p.height+' at '+JSON.stringify(S.local(p)));assert.equal(S.room,r);
  // Upstairs nobody is stopped by a wall of the floor below, and the rail holds.
  if(!k){const ok=(u,d)=>{const q=r.at(u,d);return fits(q.x,q.z,0,'foot',boxes,.43,y)};assert(ok(0,13)&&ok(-9.7,17)&&!ok(-5,17.4),'walls of the ground floor upstairs');stand(g,r.at(0,11),r.yaw+Math.PI,y);c.camera.yaw=r.yaw+Math.PI;c.key('KeyW');run(g,c,3);c.key('KeyW',false);assert(p.height>y-.1&&S.local(p).d>9.2,'walked through the rail')}
  stand(g,r.at(t.u,t.d1+1),r.yaw+Math.PI,y);c.camera.yaw=r.yaw+Math.PI;c.key('KeyW');run(g,c,5,()=>{if(S.local(p).d<t.d0-.6)c.key('KeyW',false)});c.key('KeyW',false);run(g,c,.3);assert(p.height<.2,'not downstairs: '+p.height)}
 // Below the upper floor one stands below it.
 {const q=r.at(4,20);assert(Math.abs(boxes.decks.floor(q.x,q.z,0))<.01&&fits(q.x,q.z,0,'foot',boxes))}console.log('PASS up the stairs and down three times; the rail upstairs holds, walls stop only those on their own floor')}
// ---- saved inside, and loaded ----
for(const V of VENUES){const g=fresh();clearOut(g);const p=g.player,S=g.street.stores,e=V.entry;stand(g,e,e.yaw);assert(g.street.interact());const r=S.room,q=r.at(0,Math.min(6.2,V.D/2-3)),up=V.up&&{...r.at(4,14),h:V.up.y};for(const at of[q,up].filter(Boolean)){const free=fits(at.x,at.z,0,'foot',boxes,.43,at.h||0);assert(free,V.id+' test place');stand(g,at,1.1,at.h||0);const raw=g.serialize(),saved=JSON.parse(raw);assert(distance(saved.player,e)<.1,'the save itself names the door');S.leave(true);const a=fresh(raw),c=await pad(a,{actions:acts(a)});const A=a.street.stores;assert(A.room?.venue===V,V.id+' not inside after loading');assert(distance(a.player,at)<.6&&Math.abs(a.player.height-(at.h||0))<.05,V.id+' somewhere else '+a.player.x.toFixed(1)+','+a.player.z.toFixed(1)+' h '+a.player.height);run(a,c,1);assert(A.room?.venue===V,V.id+' thrown out a second later');A.leave();assert(distance(a.player,e)<2);stand(g,e,e.yaw);g.street.interact()}S.leave(true);
 // An older game, or one that does not know this hall, puts the player at the door.
 const old=JSON.parse(g.serialize());old.street.stores.inside={id:'nowhere',u:0,d:3,h:0,yaw:0};const b=fresh(JSON.stringify(old));assert.equal(b.street.stores.room,null)}
console.log('PASS saved and loaded inside all five, upstairs too: same place, same floor; a hall nobody knows leaves the player at the door');
// ---- a car across the door ----
for(const V of VENUES){const g=fresh();clearOut(g);const p=g.player,S=g.street.stores,e=V.entry;stand(g,e,e.yaw);assert(g.street.interact());const v=g.vehicles.find(v=>v.id==='car0');Object.assign(v,{active:true,occupied:false,type:'car',model:'bus',long:5.6,x:e.x,z:e.z,px:e.x,pz:e.z,yaw:e.yaw+Math.PI/2,h:0,deck:0,speed:0});S.leave();assert(distance(p,e)<13.5&&fits(p.x,p.z,0,'foot',boxes),V.id+' put into something');const s=(p.x-V.x)*Math.sin(V.facing)+(p.z-V.z)*Math.cos(V.facing);assert(s>.4,V.id+' came out on the wrong side');const d=distance(p,v);assert(d>1.3,'inside the bus');const c=await pad(g,{actions:acts(g)});run(g,c,.5);assert(!S.room&&fits(p.x,p.z,0,'foot',boxes),V.id+' stuck');
 // Getting in is not possible through the bus either, nor at the wheel.
 Object.assign(p,{vehicle:v.id});v.occupied=true;Object.assign(p,{x:e.x,z:e.z});assert.equal(S.near(),null,'driven in')}
console.log('PASS with a bus across the door one comes out beside it on the same side; nobody drives in');
// ---- through walls, wanted, rain, far away ----
for(const V of VENUES){const g=fresh();clearOut(g);const p=g.player,S=g.street.stores,e=V.entry,s=Math.sin(e.yaw),c0=Math.cos(e.yaw);for(const[u,d]of[[0,6],[4.5,.5],[-4.5,.5],[V.W/2+3,6]]){const q=V.at(u,d);stand(g,q);assert.equal(S.near(),null,V.id+' opened from '+u+','+d)}
 stand(g,e,e.yaw);g.street.setHeat(2,true);assert.equal(S.room,null);g.street.interact();assert.equal(S.room,null,V.id+' let a wanted man in');assert.equal(g.specialActors.alert.level,2,'and the police forgot');g.specialActors.reset();
 g.setQuality(0);g.setWeather('rain');g.time=22;assert(g.street.interact());const c=await pad(g,{actions:acts(g)});run(g,c,2);assert(S.room?.venue===V);g.street.setHeat(3,true);const r=S.room;stand(g,r.at(r.door.u,2.2),r.yaw+Math.PI);S.armed=true;c.camera.yaw=r.yaw+Math.PI;c.key('KeyW');run(g,c,4,()=>{if(!S.room)c.key('KeyW',false)});assert.equal(S.room,null);assert(g.specialActors.alert.level>=3,'the door wiped out the stars');g.specialActors.reset();
 // Off to the other end of the island and back.
 stand(g,{x:23,z:144});run(g,c,1);stand(g,e,e.yaw);clearOut(g);run(g,c,.3);stand(g,e,e.yaw);assert(g.street.interact(),V.id+' shut after coming back');assert.equal(S.room?.venue,V);S.leave(true)}
console.log('PASS not through a wall, not while wanted, no star lost at a door; low setting in the rain at night, and again after a trip across the island');
// ---- what is on the signs ----
{for(const V of VENUES){assert(ISLAND_SIGNS.includes(V.name));for(const w of V.works){assert(w.title&&w.by&&w.year&&w.text.length>=10,V.id+' caption '+w.title);if(w.t==='picture')assert(STYLES.includes(w.style),w.style)}}const t=VENUES.flatMap(v=>v.works.map(w=>w.title));assert.equal(new Set(t).size,t.length);assert(VENUES.slice(0,2).every(v=>v.works.length>=8&&v.zones.length>=3));assert(ISLAND_SIGNS.includes(OUTSIDE_NOTE)&&BOARDS.length===OUTSIDE_ONLY.size,'boards '+BOARDS.length+' of '+OUTSIDE_ONLY.size);const bad=BOARDS.filter(b=>GREATER_CONFIG.roadTest(b)||routeAt(b.x,b.z));assert.deepEqual(bad.map(b=>b.id),[],'board on a road');const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert(/「館」/.test(html));console.log('PASS '+t.length+' works with captions of their own; '+BOARDS.length+' landmarks that open no door say so on a board')}
process.exit(0);
