// Cab work anywhere on the map: passengers from around here, on this island, on streets a car can reach.
import assert from 'node:assert/strict';
import {fresh,play,boxes} from './street-missions.mjs';
import {isMain} from './fixtures/main.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {findFare,streetOf,reachable} from '../dist/street/Fares.mjs';
import {isleOf,countyOf} from '../dist/data/havens.mjs';
import {SIGHTS} from '../dist/data/sights.mjs';
import {ISLES} from '../dist/data/geo.mjs';
import {distance,fits} from '../dist/core.mjs';
import {waterAt} from '../dist/data/west.mjs';
// Put the cab at the kerb nearest to a place.
export function park(g,at,model='taxi'){const G=g.trafficManager.graph,N=G.nodes,p=g.player;let best=null;for(const e of G.edgesNear(at,700)){if(e.road.freeway)continue;const a=N[e.a],b=N[e.b],l=distance(a,b),ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,off=e.road.lanes>2?5:Math.min(3,e.road.width*.24);if((a.h||0)>.3||(b.h||0)>.3)continue;for(let s=12;s<l-8;s+=12){const q={x:a.x+ux*s-uz*off,z:a.z+uz*s+ux*off,yaw:Math.atan2(ux,uz)},d=distance(q,at);if(isleOf(q.x,q.z)===isleOf(at.x,at.z)&&fits(q.x,q.z,q.yaw,'car',boxes)&&(!best||d<best.d))best={...q,d}}}
 assert(best,'no street near '+JSON.stringify(at));const v=g.vehicles.find(v=>v.id==='car0');for(const o of g.vehicles){o.occupied=false;if(o!==v&&distance(o,best)<12)Object.assign(o,{active:false,x:-1e3,z:-1e3})}Object.assign(v,{type:'car',model,x:best.x,z:best.z,yaw:best.yaw,h:0,deck:0,hp:100,burnt:false,burn:undefined,wrecked:false,active:true,occupied:true,speed:0});Object.assign(p,{vehicle:'car0',x:v.x,z:v.z,yaw:v.yaw,speed:0,height:0,deck:0,hp:100});g.trail=[];g.mark();g.syncVehicle();return best}
if(isMain(import.meta.url)){
const g=fresh(null,41),p=g.player;g.time=13;const c=await pad(g,{actions:{interact:()=>g.interact()}});
const sight=id=>{const s=SIGHTS.find(s=>s.id===id);return{x:s.x,z:s.z,name:s.name}};
// Whole trips: call, fetch, deliver, money.
for(const id of['tp101','sunmoon','kh85','chikan','magong','green']){const at=id==='magong'||id==='green'?{...ISLES.find(i=>i.id===(id==='magong'?'penghu':id)),name:id==='magong'?'澎湖':'綠島'}:sight(id);let paid=false;const isle=isleOf(at.x,at.z);
 for(let n=0;n<6&&!paid;n++){park(g,at);g.street.missions.failed=null;g.specialActors.reset();g.street.pursuit.reset();for(let i=0;i<30;i++)frame(g,c);const county=countyOf(p.x,p.z),money=p.money;c.key('KeyE');c.key('KeyE',false);const m=g.street.missions,a=m.active;assert.equal(a?.kind,'taxi',at.name+': no fare');assert.equal(p.money,money);const A=a.def.steps[0].at,B=a.def.steps[2].at;
  for(const q of[A,B]){assert.equal(isleOf(q.x,q.z),isle,at.name);assert.equal(countyOf(q.x,q.z),county,at.name);assert(!waterAt(q.x,q.z))}assert(distance(p,A)<=500,at.name+' passenger '+distance(p,A).toFixed(0)+' m away');assert(reachable(g,p,A)&&reachable(g,A,B));const r=play(g,420);paid=r.ok;if(!r.ok){console.log('   again at '+at.name+': '+r.log.slice(-2).join(' '));if(m.active)m.cancel()}else{assert(p.money>money+100);console.log('PASS '+at.name+': fetched '+distance(A,at).toFixed(0)+' m from the sight, delivered, paid '+(p.money-money))}}
 assert(paid,at.name)}
// Offers from many places are sound.
{let some=0,none=0,far=0;for(const s of SIGHTS){try{park(g,s)}catch{none++;continue}for(let k=0;k<2;k++){const f=findFare(g);if(!f){none++;continue}some++;const isle=isleOf(p.x,p.z),county=countyOf(p.x,p.z);for(const q of[f.a,f.b])assert(isleOf(q.x,q.z)===isle&&countyOf(q.x,q.z)===county&&!waterAt(q.x,q.z)&&fits(q.x,q.z,streetOf(g.trafficManager.graph,q)?.e?0:0,'foot',boxes),s.name);if(distance(p,f.a)>500)far++;assert(distance(f.a,f.b)>=90)}}assert(some>70,'only '+some);console.log('PASS '+some+' offers around '+SIGHTS.length+' sights are on the same island, in the same county and by a street; '+far+' farther than 500 m, '+none+' times nobody')}
// 七美 has no streets for cars: a cab brought there finds nobody, and is never sent across the water.
{const v=g.vehicles.find(v=>v.id==='car0');let at=null;for(let i=0;i<400&&!at;i++){const q={x:-8750+Math.sin(i)*i*.4,z:6780+Math.cos(i)*i*.4,yaw:0};if(fits(q.x,q.z,0,'car',boxes)&&!waterAt(q.x,q.z)&&isleOf(q.x,q.z)==='qimei')at=q}park(g,sight('tp101'));Object.assign(v,at);Object.assign(p,at,{speed:0});g.trail=[];g.mark();g.syncVehicle();frame(g,c);for(let i=0;i<20;i++){const f=findFare(g);assert(!f||isleOf(f.a.x,f.a.z)==='qimei'&&isleOf(f.b.x,f.b.z)==='qimei')}const money=p.money;c.key('KeyE');c.key('KeyE',false);assert(!g.street.missions.active&&p.money===money);console.log('PASS 七美: nobody is sent to the main island')}
// Nobody around: a word, no fee, no clock.
{let spot=null;for(let i=0;i<4000&&!spot;i++){const q={x:2500+(i%60)*50,z:1500+Math.floor(i/60)*60};if(!waterAt(q.x,q.z)&&!g.trafficManager.graph.edgesNear(q,1100).length&&fits(q.x,q.z,0,'car',boxes))spot=q}assert(spot,'no empty country found');park(g,sight('tp101'));const v=g.vehicles.find(v=>v.id==='car0');Object.assign(v,spot);Object.assign(p,spot,{speed:0});g.trail=[];g.mark();g.syncVehicle();frame(g,c);const money=p.money;
 // With the police about nobody gets in either: that is said, and not offered.
 const A=g.specialActors.alert;A.level=2;assert.notEqual(g.street.prompt(),'開始載客');g.drain();c.key('KeyE');c.key('KeyE',false);assert(!g.street.missions.active&&g.drain().some(e=>/沒有人敢上車/.test(e.text||'')));
 g.specialActors.reset();g.street.pursuit.reset();assert.equal(A.level,0);c.key('KeyE');c.key('KeyE',false);const ev=g.drain();assert(!g.street.missions.active);assert.equal(p.money,money);assert(ev.some(e=>/附近沒有乘客/.test(e.text||'')),JSON.stringify(ev.map(e=>e.text)));console.log('PASS in empty country nobody calls: no fee, no clock')}
process.exit(0);
}
