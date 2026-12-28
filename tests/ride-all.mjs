// Whatever looks like a vehicle can be taken with F, and weapons work from every one of them.
import assert from 'node:assert/strict';
import {fresh} from './street-missions.mjs';
import {fits,distance} from '../dist/core.mjs';
import {ITEMS} from '../dist/simulation.mjs';
import {waterAt} from '../dist/data/west.mjs';
import {MODELS} from '../dist/street/Models.mjs';
import {CRAFT} from '../dist/street/Craft.mjs';
import {LOTS} from '../dist/data/depots.mjs';
import {gap,HULL} from '../dist/street/Kerb.mjs';
import {isOpen} from '../dist/street/Mounted.mjs';
const g=fresh(),p=g.player,DT=1/60;g.missions&&0;
const foot=at=>Object.assign(p,{vehicle:null,x:at.x,z:at.z,px:at.x,pz:at.z,speed:0,height:0,deck:0,roof:false,hp:100,armor:0,inv:0,swim:false,vy:0,fly:null,long:undefined});
const quiet=()=>{g.dead=0;g.specialActors.reset();g.street.pursuit.reset();for(const e of g.entities)Object.assign(e,{active:false,x:-1e3,z:-1e3});for(const v of g.vehicles)if(v.traffic)Object.assign(v,{active:false,x:-1e3,z:-1e3})};
// Places to stand around a vehicle.
const around=v=>{if(MODELS[v.model].water){const out=[],h=HULL[v.model],c=Math.cos(v.yaw),s=Math.sin(v.yaw);for(const d of[.7,1.5,2.3])for(const f of[-.8,-.4,0,.4,.8])for(const k of[-1,1])out.push([k*(h.w+d),f*h.back]);for(const d of[.7,1.5,2.3])out.push([0,h.front+d],[0,-h.back-d]);return out.map(([a,b])=>({x:v.x+c*a+s*b,z:v.z-s*a+c*b})).filter(q=>!waterAt(q.x,q.z)&&fits(q.x,q.z,0,'foot',g.boxes))}
 const out=[],h=HULL[v.model],w=(h?.w||(v.type==='bike'?.35:.93))+.9,l=(h?.back||MODELS[v.model]?.long||(v.type==='bike'?.95:2.2))+.9,c=Math.cos(v.yaw),s=Math.sin(v.yaw);for(const[a,b]of[[w,0],[-w,0],[w,l*.45],[-w,l*.45],[w,-l*.45],[-w,-l*.45],[0,l],[0,-l],[1.8,-l*.35],[-1.8,-l*.35],[1.8,l*.35],[-1.8,l*.35]]){const q={x:v.x+c*a+s*b,z:v.z-s*a+c*b};if(!waterAt(q.x,q.z)&&fits(q.x,q.z,0,'foot',g.boxes)&&gap(q,v)>.2)out.push(q)}return out};
const board=(v,name)=>{let good=0,all=0;const bad=[];for(const q of around(v)){all++;foot(q);g.boarding=null;v.occupied=false;g.switchVehicle();if(p.vehicle===v.id){good++;g.boarding=null;p.speed=0;v.speed=0;g.switchVehicle();if(!p.vehicle&&!(fits(p.x,p.z,0,'foot',g.boxes)))bad.push('out '+p.x.toFixed(1)+','+p.z.toFixed(1));if(p.vehicle){bad.push('cannot leave');p.vehicle=null}}else bad.push('got '+p.vehicle);if(p.vehicle){const o=g.activeVehicle();o.occupied=false;p.vehicle=null}}return{name,good,all,bad}};
const report=(title,rows)=>{const none=rows.filter(r=>!r.good),share=rows.reduce((n,r)=>n+r.good,0)/rows.reduce((n,r)=>n+r.all,0);assert.equal(none.length,0,title+': '+none.map(r=>r.name+' '+r.good+'/'+r.all+' '+[...new Set(r.bad)].slice(0,3)).join('; '));const stuck=rows.flatMap(r=>r.bad.filter(b=>/^out|cannot/.test(b)).map(b=>r.name+' '+b));assert.equal(stuck.length,0,title+' left badly: '+stuck.slice(0,6).join('; '));console.log('PASS '+title+': '+rows.length+' of '+rows.length+', from '+(share*100).toFixed(0)+'% of the places around them')};
if(!process.argv.includes('--guns')){
 const rows=[];for(const c of CRAFT){quiet();foot({x:c.x+3,z:c.z});g.street.craft.step(DT);const v=g.street.craft.list.find(v=>v.id===c.id||v.craft===c.id||v.spot===c);assert(v,'craft '+c.id);if(!v.active)assert.fail('asleep '+c.id);rows.push(board(v,c.id+' '+c.model+' '+c.x.toFixed(0)+','+c.z.toFixed(0)));g.street.craft.reset(v)}
 report('planes, helicopters and boats',rows);
 const lots=[],shown=[];for(const l of LOTS){quiet();foot({x:l.x,z:l.z});for(const v of g.street.depots.pool)g.street.depots.stow(v);g.street.depots.first=true;g.street.depots.timer=0;foot({x:l.x+60,z:l.z});g.street.depots.step(1);const out=g.street.depots.pool.filter(v=>v.active&&l.slots.includes(v.slot));assert(out.length>=l.slots.length-1,l.name+' '+out.length+' of '+l.slots.length);for(const v of out){const home={x:v.x,z:v.z,yaw:v.yaw};(l.display?shown:lots).push(board(v,l.name+' '+v.model));Object.assign(v,home,{px:v.x,pz:v.z})}}
 // The three on show in the park (display in data/depots.mjs) can be taken from nowhere around them; tests/arsenal.mjs tries every other way.
 report('vehicles at airports, harbours and stations',lots);
 assert.deepEqual(shown.map(r=>r.name.split(' ').at(-1)).sort(),['flyfish','lynx','tank']);for(const r of shown)assert(r.good===0&&r.all>0,r.name+' was taken '+r.good+' of '+r.all);console.log('PASS the '+shown.length+' on show in the park: none taken from '+shown.reduce((n,r)=>n+r.all,0)+' places around them');
 const S=[...new Set((g.boxes.all||g.boxes).filter?.(b=>b.prop&&(b.prop.kind==='scooter'||b.prop.kind==='parkedcar'))||[])];assert(S.length>100,'roadside '+S.length);const step=Math.max(1,Math.floor(S.length/220)),side=[];
 for(let i=0;i<S.length;i+=step){const b=S[i],q=b.prop;quiet();const like={x:q.x,z:q.z,yaw:q.yaw||0,type:q.kind==='scooter'?'bike':'car',model:q.kind==='scooter'?'scooter':'sedan'};let ok=0,all=0;for(const at of around(like)){all++;foot(at);g.switchVehicle();if(p.vehicle){const id=p.vehicle;g.ensureSafe();assert.equal(p.vehicle,id,'thrown off a parked '+q.kind+' at '+q.x.toFixed(0)+','+q.z.toFixed(0));const v=g.activeVehicle();if(distance(v,q)<.2||g.vehicles.some(o=>o.id===p.vehicle))ok++;g.boarding=null;v.occupied=false;p.vehicle=null;if(v.kerb){g.street.kerb.stow(v)}b.solid=undefined;b.sight=undefined;q.gone=0;g.street.debris.gone.length=0;g.street.kerb.hidden.length=0}if(ok>1)break}if(all)side.push({name:q.kind+' '+q.x.toFixed(1)+','+q.z.toFixed(1),good:ok,all,bad:[]})}
 report('scooters and cars along the pavement ('+S.length+' in all, every '+step+'th tried)',side);
}
// ---- weapons
const field={x:-3180,z:-700},open=[],row=[];
const ray=(at)=>{const c=g.getCombat(),o={x:p.x-Math.sign(at.x-p.x||1)*3,y:(g.groundAt(p.x,p.z)||0)+(p.height||0)+3,z:p.z-1};c.setRay(o,{x:at.x-o.x,y:at.y-o.y,z:at.z-o.z})};
for(const m of Object.keys(MODELS)){
 quiet();const M=MODELS[m],v=g.vehicles.find(v=>v.id===(M.type==='bike'?'bike0':'car0'));for(const o of g.vehicles)if(o!==v)Object.assign(o,{active:false,x:-1e3,z:-1e3,occupied:false});
 const seat=()=>{Object.assign(v,{type:M.type,model:m,long:M.long,...field,px:field.x,pz:field.z,yaw:0,h:0,deck:0,hp:100,active:true,occupied:true,speed:0,burnt:false,burn:undefined});foot(field);Object.assign(p,{vehicle:v.id,yaw:0,long:M.long})};seat();g.street.mounted.step(DT,{});if(g.street.cannon.on)g.street.cannon.switch(false);// here the weapons in the hand; tests/arsenal.mjs has the built-in ones
 const e=(g.entities.find(e=>!e.special&&!e.role)||g.entities.find(e=>!e.special)||g.entities[0]),far=(HULL[m]?.w||1)+9,put=(d=far)=>{Object.assign(e,{active:true,hp:100,x:p.x+d,z:p.z+1,px:p.x+d,pz:p.z+1,yaw:0,stun:0,fly:null,floor:0,tilt:0,deck:0,flee:0,down:0});return{x:e.x,y:(g.groundAt(e.x,e.z)||0)+1.1,z:e.z}};
 const hit={};for(const id of['pistol','smg','shotgun','carbine','rocket']){if(!ITEMS[id])continue;seat();g.inventory[id].count=1;const at=put(id==='rocket'?22:far);assert(g.selectWeapon(id),m+' '+id);p.ammo=ITEMS[id].mag;p.reserve=30;g.cool=0;g.reload=0;ray(at);const n=p.ammo;for(let i=0;i<(id==='rocket'?90:id==='shotgun'?200:70);i++){ray(at);Object.assign(e,{x:at.x,z:at.z,px:at.x,pz:at.z});g.street.mounted.step(DT,{driveby:true});g.cool=Math.max(0,g.cool-DT);if(id==='rocket')g.street.gadgets.step(DT);if(e.hp<=0)break}assert(p.ammo<n,m+' '+id+' did not fire');assert(e.hp<100,m+' '+id+' missed');if(id!=='rocket')assert.equal(v.hp,100,m+' shot itself with '+id);hit[id]=1}
 seat();{const at=put();g.inventory.grenade.count=2;assert(g.selectWeapon('grenade'));g.cool=0;g.street.mounted.was=false;ray(at);g.street.mounted.step(DT,{driveby:true});assert.equal(g.inventory.grenade.count,1,m+' grenade')}
 seat();{const at=put((HULL[m]?.w||.9)+.7);g.selectWeapon('bat')||g.selectWeapon('fist');g.cool=0;g.street.mounted.was=false;ray(at);g.street.mounted.step(DT,{driveby:true});if(isOpen(v)){open.push(m);if(!HULL[m])assert(e.hp<100,'bat from '+m)}else assert.equal(e.hp,100,'bat through a closed '+m)}
 for(const t of g.street.gadgets.thrown)t.active=false;for(const s of g.street.gadgets.shots)s.active=false;row.push(m);p.vehicle=null;v.occupied=false}
console.log('PASS five guns and grenades from all '+row.length+' kinds of vehicle, planes and boats included; bats from the open ones: '+open.join(', '));
process.exit(0);
