import {distance,clamp,angleDelta,bodiesOverlap} from '../core.mjs';
import {RAILS} from '../data/arms.mjs';
import {MODELS,modelOf} from './Models.mjs';
import {launch} from './Impact.mjs';
import {centre} from '../data/hulls.mjs';
import {foe,fuse,wound,reaches,speedOf} from './AirLock.mjs';
// Shells, rockets and missiles on their way, what the water does, and what is left of a car under the tracks. Fixed number of slots.
const unit=v=>{const l=Math.hypot(v.x,v.y,v.z)||1;return{x:v.x/l,y:v.y/l,z:v.z/l}};
export const HEAVY=v=>!!modelOf(v).tracked;
// What running into a car that a job depends on may cost it at most, and how long before it can cost anything again.
export const CRUSH=Object.freeze({most:18,pause:1.2});
export class Arsenal{
 constructor(game){this.game=game;this.shots=Array.from({length:28},()=>({active:false,kind:'',x:0,y:0,z:0,vx:0,vy:0,vz:0,life:0,age:0,puff:0,arm:null,from:null,target:null}));this.next=0;this.gear=null}
 reset(){for(const s of this.shots)s.active=false}
 launch(kind,from,d,arm,v,target=null){const s=this.shots.find(s=>!s.active)||this.shots[this.next++%this.shots.length],V=arm.speed;Object.assign(s,{active:true,kind,x:from.x,y:from.y,z:from.z,vx:d.x*V,vy:d.y*V,vz:d.z*V,life:kind==='shell'||arm.sky?arm.range/V:kind==='rocket'?9:7,age:0,puff:0,arm,from:v,target});return s}
 // Where a missile hangs under the wing, in the world.
 rail(v,i){const g=this.game,p=g.player,[x,y,z]=RAILS[i],P=v.pitch||0,s=Math.sin(p.yaw),c=Math.cos(p.yaw),Z=z*Math.cos(P)-y*Math.sin(P),Y=y*Math.cos(P)+z*Math.sin(P);return{x:p.x+c*x+s*Z,y:(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+Y-.3,z:p.z-s*x+c*Z}}
 high(e){const g=this.game;return(g.groundAt?.(e.x,e.z)||0)+(e.h||e.deck||0)+centre(e)}
 step(dt){const g=this.game,c=g.getCombat();
  for(const s of this.shots){if(!s.active)continue;s.age+=dt;s.life-=dt;s.puff-=dt;
   if(s.kind==='missile'){const V=Math.hypot(s.vx,s.vy,s.vz)||1,d={x:s.vx/V,y:s.vy/V,z:s.vz/V},t=s.target;let to=d;if(t&&(t.active===false||t.burnt||t.falling))s.target=null;else if(t&&s.age>.16){const D=Math.hypot(t.x-s.x,this.high(t)-s.y,t.z-s.z),lead=Math.min(1.6,D/V),m=speedOf(t),q=unit({x:t.x+m.x*lead-s.x,y:this.high(t)-s.y,z:t.z+m.z*lead-s.z}),a=Math.acos(clamp(q.x*d.x+q.y*d.y+q.z*d.z,-1,1)),k=a<1e-4?1:Math.min(1,(D<60?5.5:3)*dt/a);to=unit({x:d.x+(q.x-d.x)*k,y:d.y+(q.y-d.y)*k,z:d.z+(q.z-d.z)*k})}const W=Math.min(V+190*dt,Math.max(V,215));s.vx=to.x*W;s.vy=to.y*W;s.vz=to.z*W}
   else if(s.arm.drop)s.vy-=s.arm.drop*dt;
   const L=Math.hypot(s.vx,s.vy,s.vz)*dt,hit=c.trace(s,{x:s.vx,y:s.vy,z:s.vz},L+.15,{ignoreVehicle:s.from}),t=s.target;let struck=hit.kind!=='air',at=hit.point,o=hit.target;
   const air=t&&foe(g,t,s.from);
   // Close enough counts for something that is being followed. What flies has to be met, with nothing in between.
   if(!struck&&t&&Math.hypot(t.x-s.x,this.high(t)-s.y,t.z-s.z)<L+2.2&&(!air||reaches(g,s,t,s.from,false))){struck=true;at={x:t.x,y:this.high(t),z:t.z};o=t.bait?null:t}
   // The fuse: beside a hostile aircraft, where it is nearest to it, unless it strikes one squarely. A seeker sent after something on the ground has none.
   if(s.arm.prox&&!(struck&&o&&!o.kind&&foe(g,o,s.from))&&!t?.bait&&(s.kind!=='missile'||!t||air)){const f=fuse(g,s,L,hit,s.from);if(f){s.active=false;this.beside(s,f);continue}}
   if(s.puff<=0){s.puff=s.kind==='shell'?.02:.028;if(s.kind!=='shell')c.effect('plume',s,{x:s.vx,y:s.vy,z:s.vz},.05).wide=s.kind==='missile'?1.15:.9}
   if(struck){s.active=false;this.burst(s,at,o);continue}
   s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;if(s.life<=0){s.active=false;if(s.kind!=='shell')this.burst(s,s,null)}}
  this.running(dt)}
 // A near miss: so many points, once, and the blast then leaves that aircraft alone.
 beside(s,f){const g=this.game,w=s.arm;wound(g,f.e,w.prox.dmg);g.street.boom(f.at,{power:w.power,show:false,from:g.player,size:w.size,heat:s.kind==='rocket'?24:42,spare:f.e})}
 burst(s,at,o){const g=this.game,w=s.arm,V=Math.hypot(s.vx,s.vy,s.vz)||1,q={x:at.x-s.vx/V*.35,y:Math.max(at.y-s.vy/V*.35,(g.groundAt?.(at.x,at.z)||0)+.1),z:at.z-s.vz/V*.35},c=g.getCombat();
  // What is struck takes the round itself; the blast is then for everything else around, never both.
  const struck=o&&!o.kind&&!o.burnt?o:null;if(struck){if(w.sky&&foe(g,o,s.from))wound(g,o,w.direct);else if(o===g.street.chopper?.v)g.street.chopper.hit(400);else{g.street.damageVehicle(o,w.direct);if(o.hp<=0)o.burn=Math.min(o.burn??9,.1);if(o.crew>0)g.crime(14,g.player)}c.hitUntil=g.clock+.25;c.hitDown=o.hp<=0;c.message(c.report(o))}
  g.street.boom(q,{power:w.power,show:false,from:g.player,size:w.size,heat:s.kind==='rocket'?24:42,spare:struck})}
 // Water knocks people over, rolls light things aside and puts fires out. It hurts nobody.
 soak(at,d,own){const g=this.game,S=g.street;for(const e of g.entities)if(e.active&&e.hp>0&&!e.fly&&!(e.floor>0)&&distance(e,at)<1.9&&Math.abs((g.groundAt?.(e.x,e.z)||0)+(e.deck||0)+.9-at.y)<2.2){launch(e,d.x,d.z,4.6,1.7,1.4);e.stun=Math.max(e.stun||0,1.2);if(!e.special)e.flee=Math.max(e.flee||0,5)}
  let out=0;for(const f of S.gadgets.fires)if(f.active&&Math.hypot(f.x-at.x,f.z-at.z)<4){f.age=Math.max(f.age,f.life-.25);out++}
  for(const o of g.vehicles){if(o===own||o.active===false||distance(o,at)>(MODELS[o.model]?.long||2.1)+1.2)continue;if(o.burnt){if((o.ash||0)<14){o.ash=99;out++}continue}if(o.hp<=0&&o.burn!==undefined&&!o.driver){o.hp=9;o.burn=undefined;o.told=2;o.wrecked=!!o.traffic||o.wrecked;out++}else if(!o.occupied&&!o.traffic&&o.type==='bike'){const k=Math.hypot(d.x,d.z)||1;S.shove(o,d.x/k,d.z/k,.9)}}
  if(out){g.emit('hiss','');if(g.clock-(this.doused??-9)>4){this.doused=g.clock;g.emit('toast','火滅了。')}}}
 // Under the tracks: flat, and no longer in the way of them.
 crush(v,o){const g=this.game,S=g.street;if(o.flat||o.burnt)return;const hostile=o.crew>0,own=o.owned;
  // A car that a job depends on is pushed out of the way and dented, a little at a time: never flattened at a touch, never drained by standing on it.
  if(o.driver||o.story||Object.values(S.missions?.active?.cars||{}).includes(o)){const p=g.player,s=Math.sin(p.yaw)*Math.sign(p.speed||1),c=Math.cos(p.yaw)*Math.sign(p.speed||1),side=(o.x-p.x)*c-(o.z-p.z)*s>=0?1:-1;S.shove(o,s*.8+c*side*.6,c*.8-s*side*.6,Math.max(3,Math.abs(p.speed)*.9)*modelOf(o).mass);p.speed*=.72;if(g.clock-(o.pressed??-9)<CRUSH.pause)return;o.pressed=g.clock;S.damageVehicle(o,Math.min(CRUSH.most,o.hp*modelOf(o).tough*.5));S.impactFx(o.x,o.z,14);g.emit('crash','',{power:16});g.emit('toast',o.driver?'撞上目標車了，它還開得動。':'小心，這台是任務要用的車。');return}
  if(o.traffic&&!o.wrecked&&o.type==='car'&&!hostile)S.eject(o);g.trafficManager?.release(o);Object.assign(o,{flat:true,hp:Math.min(o.hp,6),wrecked:true,speed:0,crew:0,siren:false,knock:null,burntAt:g.clock,occupied:false});S.impactFx(o.x,o.z,16);S.shake=Math.max(S.shake,.55);g.emit('crash','',{power:18});g.emit('smash','',{prop:'lamp',power:14});g.player.speed*=o.type==='bike'?.97:.86;if(!own&&g.witness(g.player)||hostile)g.crime(hostile?40:18,g.player)}
 // Tracks, the ride over what lies underneath, the undercarriage, barrels that spin and settle.
 running(dt){const g=this.game,p=g.player,v=g.activeVehicle(),C=g.street.cannon;for(const o of g.vehicles)if(o.flat&&(o.active===false||o.hp>20))o.flat=false;if(!v)return;v.recoil=(v.recoil||0)*Math.exp(-dt*(v.model==='tank'?4.2:9));v.rock=(v.rock||0)*Math.exp(-dt*3.4);
  if(HEAVY(v)){const t=p.turnRate||0;v.trackL=(v.trackL||0)+(p.speed-t*1.3)*dt;v.trackR=(v.trackR||0)+(p.speed+t*1.3)*dt;const over=g.vehicles.some(o=>o.flat&&o.active!==false&&distance(o,p)<4.6&&bodiesOverlap(p,'car',o,o.type,-.2));v.ride=(v.ride||0)+((over?.30:0)-(v.ride||0))*(1-Math.exp(-dt*9))}
  if(v.model==='lynx')v.barrels=((v.barrels||0)+(C.craft===v.id?C.spool:0)*dt*46)%(Math.PI*2);
  if(v.model==='kite'){const up=(p.height||0)>7&&p.speed>34?0:1,was=v.gear??1;v.gear=clamp(was+clamp(up-was,-dt/1.1,dt/1.1),0,1);if(was===1&&v.gear<1||was===0&&v.gear>0)g.emit('wrench','')}}
}
