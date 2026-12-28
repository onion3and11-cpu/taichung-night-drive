// 末班車後: a wet night, somebody waving by a station, and a gentle ride home for whoever cares to stop.
import assert from 'node:assert/strict';
import {fresh,play,boxes,layout} from './street-missions.mjs';
import {park} from './local-fares.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {MobileUI} from '../dist/street/Mobile.mjs';
import {REST,LastBus} from '../dist/street/LastBus.mjs';
import {isleOf} from '../dist/data/havens.mjs';
import {distance,fits} from '../dist/core.mjs';
import {STORY} from '../dist/street/story.mjs';
const STATION={x:-560,z:107};
async function scene({mode='desktop',model='taxi',seed=71}={}){const g=fresh(null,seed),c=await pad(g,{mode,actions:{interact:()=>g.interact()}});g.time=23;g.weather='rain';const L=g.street.lastbus,s=[...g.metro.stations].filter(s=>s.x>-1700&&s.x<98).sort((a,b)=>distance(a,STATION)-distance(b,STATION));L.rest=0;return{g,c,p:g.player,L,s,model}}
const still=(g,c,n)=>{const ev=[];for(let i=0;i<n;i++)ev.push(...frame(g,c));return ev};
// Somebody turns up near a station within a few minutes of rain, and only then.
async function meet(o={}){const S=await scene(o),{g,c,L,s}=S;for(const st of s.slice(0,14)){const at=st.entry||st;for(const[dx,dz]of[[90,0],[-90,0],[0,90],[0,-90]]){try{park(g,{x:at.x+dx,z:at.z+dz},S.model)}catch{continue}g.specialActors.reset();for(let i=0;i<60*12&&L.stage==='idle';i++)frame(g,c);if(L.stage==='wait')return S}}throw Error('nobody ever came')}
const pull=(g,c,L)=>{const v=g.activeVehicle(),q=L.plan.stop,yaw=Math.atan2(L.plan.stand.x-q.x,L.plan.stand.z-q.z)+Math.PI/2;for(const o of g.vehicles)if(o!==v&&distance(o,q)<9)Object.assign(o,{active:false,x:-1e3,z:-1e3});Object.assign(v,{x:q.x,z:q.z,yaw,h:0,deck:0});Object.assign(g.player,{x:q.x,z:q.z,yaw,speed:0});g.trail=[];g.mark();g.syncVehicle();still(g,c,10)};
for(const[why,set]of[['dry weather',g=>g.weather='clear'],['daytime',g=>g.time=14],['a story chapter',g=>{g.street.missions.start({...STORY[0],steps:[{t:'go',at:{x:0,z:0},r:1,text:'',name:''}]})}],['a chase',g=>g.street.setHeat(2,true)],['another job',g=>g.street.missions.start({id:'x',title:'x',steps:[{t:'go',at:{x:0,z:0},r:1,text:'',name:''}]},'courier')]]){const{g,c,L,s}=await scene();park(g,{x:(s[0].entry||s[0]).x+90,z:(s[0].entry||s[0]).z});set(g);for(let i=0;i<60*25;i++){if(why==='a chase'){g.street.pursuit.arrest=0;if(!g.specialActors.alert.level)g.street.setHeat(2,true);g.specialActors.alert.lastSeen=g.clock;g.player.hp=100}frame(g,c);assert.equal(L.stage,'idle','appeared in '+why)}}
console.log('PASS nobody waits in dry weather, by day, or during a chapter, a chase or another job');
for(const mode of['desktop','mobile']){const{g,c,p,L}=await meet({mode});g.touch=mode==='mobile';const e=L.rider;assert(e.active&&fits(e.x,e.z,0,'foot',boxes)&&!g.street.wake.lane(e.x,e.z),'stands on the road');assert(g.metro.stations.some(s=>distance(s.entry||s,e)<110));assert.equal(isleOf(e.x,e.z),'main');
 // Drive straight past: nothing happens.
 const money=p.money;still(g,c,60);assert.equal(p.money,money);assert(!g.street.missions.active&&!g.street.missions.failed);
 pull(g,c,L);assert(L.close(),'close by');assert.match(g.street.prompt(),/^載/);
 if(mode==='mobile'){new MobileUI(g,new Proxy({interact:()=>g.interact()},{get:(o,k)=>o[k]||(()=>{})}));const b=document.getElementById('mobileInteract');if(b.onpointerdown)b.onpointerdown({pointerType:'touch',preventDefault(){}});else b.send('pointerdown',{pointerType:'touch'});}else{c.key('KeyE');c.key('KeyE',false)}
 assert.equal(L.stage,'board');assert.equal(L.rest,REST);still(g,c,60*9);assert.equal(L.stage,'ride','never got in');const m=g.street.missions;assert.equal(m.active.kind,'lastbus');assert.match(m.objective().text,/平穩/);
 // Saved in the middle: the fare is gone, not doubled, and nobody waves again at once.
 const raw=g.serialize(),again=fresh(raw,5);assert(!again.street.missions.active);assert.equal(again.street.lastbus.stage,'idle');assert(again.street.lastbus.rest>REST-30);assert.equal(again.player.money,p.money);
 const before=p.money,r=play(g,420);assert(r.ok,r.log.join(' '));const got=p.money-before;assert(got>150,'paid '+got);assert.equal(L.trips,1);assert.equal(L.stage,'off');still(g,c,60);assert.equal(p.money,before+got,'paid twice');c.key('KeyE');c.key('KeyE',false);assert.notEqual(m.active?.kind,'lastbus');m.cancel();
 console.log('PASS '+mode+': pulled over, took '+L.who.name+' home, paid NT$'+got);
 L.look=0;for(let i=0;i<60*40;i++){frame(g,c);assert(L.stage!=='wait','again too soon')}}
// A gentle ride earns a tip, a rough one does not.
{const pays=[];for(const rough of[false,true]){const{g,c,p,L}=await meet();pull(g,c,L);g.interact();still(g,c,60*9);const a=g.street.missions.active;assert(a);if(rough){const v=a.cars.own;for(let i=0;i<6;i++){v.hp-=6;still(g,c,20)}assert(a.comfort<.5)}for(const v of g.vehicles)if(v!==a.cars.own)Object.assign(v,{active:false,x:-1e3,z:-1e3});const end=a.def.steps[1].at,v=a.cars.own;Object.assign(v,{x:end.x,z:end.z});Object.assign(p,{x:end.x,z:end.z,speed:0});a.was=0;g.trail=[];g.mark();g.syncVehicle();const money=p.money;still(g,c,20);pays.push({got:p.money-money,tip:a.tip})}assert(pays[0].tip>0&&pays[1].tip===0,JSON.stringify(pays));console.log('PASS a gentle ride gets a tip of NT$'+pays[0].tip+', a rough one none')}
// Changing one's mind, driving off, giving up, a wreck, being knocked out: no fee, no leftovers.
{let S=await meet();pull(S.g,S.c,S.L);S.g.interact();still(S.g,S.c,20);const money=S.p.money;S.p.speed=6;S.c.key('KeyW');still(S.g,S.c,60);S.c.key('KeyW',false);assert.equal(S.L.stage,'wait','drove off while the door was open');assert(!S.g.street.missions.active);
 for(const how of['cancel','wreck','down','walk']){S=await meet();const{g,c,p,L}=S;pull(g,c,L);g.interact();still(g,c,60*9);assert.equal(L.stage,'ride');const cash=p.money,m=g.street.missions,v=m.active.cars.own;if(how==='cancel')m.cancel();else if(how==='wreck'){v.hp=0;still(g,c,5)}else if(how==='down'){v.occupied=false;p.vehicle=null;p.inv=0;p.armor=0;g.hurt(300)}else{v.occupied=false;p.vehicle=null;still(g,c,60*73)}still(g,c,60*4);assert(!m.active,how);assert.notEqual(L.stage,'ride',how);assert(p.money<=cash,how+' paid');assert(L.rest>REST-120);assert(!m.prompt()?.includes('重試「末班車後'),how);assert.equal(L.trips,0)}console.log('PASS driving off, cancelling, a wreck, going down and walking away all end it cleanly, unpaid')}
// Another car stops: only a word. Old and broken saves load.
{const{g,c,p,L}=await meet({model:'sedan'});pull(g,c,L);assert.match(g.street.prompt(),/計程車/);const money=p.money;g.interact();assert.equal(L.stage,'wait');assert(!g.street.missions.active&&p.money===money);for(const bad of[undefined,null,{},{trips:'x',rest:-5},{trips:1e99,rest:NaN}]){const s=JSON.parse(g.serialize());s.street??={};if(s.street)s.street.lastbus=bad;const h=fresh(JSON.stringify(s),3);assert(Number.isFinite(h.street.lastbus.rest)&&h.street.lastbus.stage==='idle')}console.log('PASS other cars get a word only; saves without it, or with nonsense in it, load')}
process.exit(0);
