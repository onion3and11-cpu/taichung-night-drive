// The clinic door is parked shut: whoever goes down on an island still wakes up on it, and can walk away.
import assert from 'node:assert/strict';
import {fresh,boxes} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {HAVENS,doorstep,isleOf} from '../dist/data/havens.mjs';
import {distance,fits,bodiesOverlap} from '../dist/core.mjs';
import {waterAt} from '../dist/data/west.mjs';
const g=fresh(null,12),c=await pad(g),p=g.player;g.time=12;const pool=g.vehicles.filter(v=>/^(park|patrol|story)\d/.test(v.id));
const clear=()=>{for(const v of g.vehicles)if(v.id!=='bike0')Object.assign(v,{active:false,x:-9e3,z:-9e3,traffic:false,occupied:false,crew:0})};
// Park cars that do not overlap each other round a door until nobody can be stood there.
function shut(h,n,from=0){const at=doorstep(h),put=[];const spots=[];for(let r=0;r<6.5;r+=.4)for(let i=0;i<20;i++)for(const yaw of[h.yaw,h.yaw+Math.PI/2]){const a=i*Math.PI/10;spots.push({x:at.x+Math.sin(a)*r,z:at.z+Math.cos(a)*r,yaw})}
 for(const s of spots){if(put.length>=n)break;if(!fits(s.x,s.z,s.yaw,'car',boxes)||put.some(o=>bodiesOverlap(s,'car',o,'car',.02)))continue;const v=pool[from+put.length];Object.assign(v,s,{px:s.x,pz:s.z,pyaw:s.yaw,type:'car',model:'sedan',active:true,hp:100,burnt:false,h:0,deck:0,speed:0,leave:false,owned:true});put.push(v)}return put}
const down=at=>{Object.assign(p,{x:at.x,z:at.z,px:at.x,pz:at.z,vehicle:null,height:0,deck:0,vy:0,speed:0,swim:false,hp:100,inv:0,armor:0,money:900});g.trail=[];g.mark();g.drain();const keep=g.vehicles.filter(v=>v.active&&v.id!=='bike0').map(v=>[v,{x:v.x,z:v.z}]);frame(g,c);p.inv=0;g.hurt(300);assert(g.dead>0);const ev=[];for(let i=0;i<600&&g.dead>0;i++){for(const[v,q]of keep)Object.assign(v,q,{active:true,speed:0});ev.push(...frame(g,c))}return ev};
// Out on foot with the keys: try each way for a while and keep the best.
const walkOut=()=>{const a={x:p.x,z:p.z};let best=0;for(let k=0;k<16&&best<11;k++){c.camera.yaw=p.yaw+k*.8;c.key('KeyW');c.key('ShiftLeft');for(let i=0;i<150;i++){frame(g,c);best=Math.max(best,distance(a,p))}c.key('KeyW',false);c.key('ShiftLeft',false)}return best};
for(const isle of['qimei','penghu','green','kinmen','matsu']){const care=HAVENS.filter(h=>h.isle===isle&&h.kind==='care'),law=HAVENS.filter(h=>h.isle===isle&&h.kind==='law');clear();const h=care[0],n=shut(h,6).length;assert(n>=5,isle+' '+n);const at=doorstep(h),ev=down({x:at.x+Math.sin(h.yaw)*26,z:at.z+Math.cos(h.yaw)*26}),e=ev.find(e=>e.type==='recover');assert(e,isle);
 assert.equal(isleOf(p.x,p.z),isle,'woke on '+isleOf(p.x,p.z));assert(!waterAt(p.x,p.z)&&fits(p.x,p.z,0,'foot',boxes));assert(!g.vehicles.some(v=>v.active&&bodiesOverlap(p,'foot',v,v.type)),'inside a car');const d=distance(p,at),out=walkOut();assert(out>9,isle+' cannot get away: '+out.toFixed(1));console.log('PASS '+h.name+' behind '+n+' parked cars: woke '+d.toFixed(0)+' m from the door'+(e.wake?.name?' ('+e.wake.name+')':'')+', walked away');void law}
// Both doors of 七美 shut.
{clear();const care=HAVENS.find(h=>h.id==='care-qimei'),law=HAVENS.find(h=>h.id==='law-qimei');const n=shut(care,6).length+shut(law,6,6).length;const at=doorstep(care);down({x:at.x+Math.sin(care.yaw)*30,z:at.z+Math.cos(care.yaw)*30});assert.equal(isleOf(p.x,p.z),'qimei');assert(walkOut()>9);console.log('PASS both doors on 七美 shut by '+n+' cars: still on the island and free to go')}
// Even with every door in the game out of use the last resort stays on the island.
{clear();const w=g.street.wake,settle=w.settle;w.settle=()=>null;for(const isle of['qimei','lanyu','green']){const s=isle==='lanyu'?{x:HAVENS.find(h=>h.isle==='lanyu')?.x,z:HAVENS.find(h=>h.isle==='lanyu')?.z}:HAVENS.find(h=>h.isle===isle);if(!Number.isFinite(s?.x))continue;const at=doorstep(HAVENS.find(h=>h.isle===isle));down(at);assert.equal(isleOf(p.x,p.z),isle,isle);assert(!waterAt(p.x,p.z)&&fits(p.x,p.z,0,'foot',boxes))}w.settle=settle;console.log('PASS the last resort never crosses the water')}
process.exit(0);
