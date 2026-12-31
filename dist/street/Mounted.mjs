import {ITEMS} from '../simulation.mjs';
import {FEEL,LONG} from '../data/armory.mjs';
import {clamp,angleDelta,distance,clearSight} from '../core.mjs';
import {seatAt} from './Boarding.mjs';
import {MODELS} from './Models.mjs';
import {HULL} from './Kerb.mjs';
import {centre} from '../data/hulls.mjs';
// Weapons used from a vehicle, and what a hit on a vehicle does to the person on it.
// Open to the air: everything with two wheels, and these.
export const OPEN=new Set(['jeep','tractor','atv','jetski','boat','balloon','forklift','tug','yacht']);
export const isOpen=v=>!!v&&(v.type==='bike'||OPEN.has(v.model));
// Inside a closed body the vehicle takes what comes, until it is finished.
export const shielded=v=>!!v&&!isOpen(v)&&v.hp>0;
const WIDE={bus:1.25,garbage:1.11,firetruck:1.17,dumper:1.15,hauler:1.2,ambulance:.98,van:.95,heli:.95,plane:.62,jet:.88,liner:1.9,trawler:1.3,tank:1.72,lynx:1.16,flyfish:1.2,kite:1.6,whale:1.5};
// Closed vehicles with glass you can see through: here the arm shows. Behind dark panes only the shot is seen.
const CLEAR=new Set(['sedan','taxi','coupe','van','heli','plane','comet','vintage','cruiser','jet','liner']);
const unit=d=>{const l=Math.hypot(d.x,d.y,d.z)||1;return{x:d.x/l,y:d.y/l,z:d.z/l}};
const SCATTER={shotgun:6,autoShotgun:6,doubleBarrel:9},FLYING=new Set(['rocket','flare']);
export class Mounted{
 constructor(game){this.game=game;this.until=-1;this.count=0;this.was=false;this.swingT=9;this.side=1}
 // The rider's shoulder in the world, and in the vehicle's own space.
 shoulder(v){const g=this.game,p=g.player,s=seatAt(v),c=Math.cos(p.yaw),n=Math.sin(p.yaw),y=(g.groundAt?.(p.x,p.z)||0)+(p.height||0);return{local:s,x:p.x+c*s.x+n*s.z,y:y+s.y+.50,z:p.z-n*s.x+c*s.z,ground:y}}
 // From the air a round has further to go before it is spent: the longer slant down to the street is added to its reach, and the spread is kept as wide on the ground as it would be at the usual distance.
 reach(id=this.game.player.weapon){const w=ITEMS[id],h=this.game.activeVehicle()?.craft?this.game.player.height||0:0;return h>4&&!SCATTER[id]&&id!=='taser'?Math.min(560,w.range+h*1.9):w.range}
 // Where the crosshair points, past the player's own vehicle.
 aim(v,range){const g=this.game,c=g.getCombat(),p=g.player,ray=c.cameraRay;if(!ray)return{x:p.x+Math.sin(p.yaw)*range,y:(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.2,z:p.z+Math.cos(p.yaw)*range};
  // Start level with the vehicle, so nothing between the camera and it is shot by mistake.
  const back=Math.max(0,(p.x-ray.origin.x)*ray.direction.x+(p.z-ray.origin.z)*ray.direction.z),o={x:ray.origin.x+ray.direction.x*back,y:ray.origin.y+ray.direction.y*back,z:ray.origin.z+ray.direction.z*back},hit=c.trace(o,ray.direction,range,{ignoreVehicle:v,seen:true});let at={...hit.sight,plan:hit.point};
  // A moving seat is a poor place to aim from: help onto a target close to the crosshair. Thumbs get more help than a mouse.
  if(!hit.target){const cone=g.touch?.26:.075,yaw=Math.atan2(ray.direction.x,ray.direction.z),level=g.specialActors?.alert.level||0,eye=this.shoulder(v),high=p.height>4||ray.direction.y>.28,pitch=Math.atan2(ray.direction.y,Math.hypot(ray.direction.x,ray.direction.z));let best=null;for(const e of [...g.entities.filter(e=>e.active&&e.hp>0&&(e.role==='police'&&level||e.role==='team'&&(e.aggro>0||e.mission))),...g.vehicles.filter(o=>o.active!==false&&o!==v&&!o.burnt&&(o.crew>0||o.driver)),...(g.street.chopper?.active?[g.street.chopper.v]:[])]){const d=distance(e,p);const flat=(g.groundAt?.(e.x,e.z)||0)+(e.h||e.deck||0)+(e.kind?1.15:centre(e)),y=flat+c.bend(e.x,e.z),far=Math.hypot(d,eye.y-y);if(far>range||far<1)continue;const a=Math.abs(angleDelta(yaw,Math.atan2(e.x-p.x,e.z-p.z))),wide=cone+1.2/d*(g.touch?1:.5);if(a>wide||high&&Math.abs(pitch-Math.atan2(y-eye.y,d))>wide*1.3||!clearSight(eye,{x:e.x,y:flat,z:e.z},g.boxes,true))continue;const tall=Math.abs(pitch-Math.atan2(y-eye.y,d)),s=a+d*.002+(high?tall:0);if(!high&&(e.h||0)>9&&tall>wide*2)continue;if(!best||s<best.s)best={e,s,y,flat}}
   if(best){const e=best.e;at={x:e.x,y:best.y,z:e.z,plan:{x:e.x,y:best.flat,z:e.z}}}}
  return at}
 // The hand goes out on the side being aimed at; the shot leaves clear of the bodywork.
 muzzle(v,at){const p=this.game.player,S=this.shoulder(v),yaw=Math.atan2(at.x-S.x,at.z-S.z),a=angleDelta(p.yaw,yaw),long=LONG.has(p.weapon),reach=long?1.05:.78;let x=S.local.x+Math.sin(a)*reach,z=S.local.z+Math.cos(a)*reach;if(!isOpen(v)){const w=(WIDE[v.model]||.93)+.24,s=Math.abs(Math.sin(a))>.25?Math.sign(Math.sin(a)):S.local.x<0?-1:1;x=s*Math.max(w,Math.abs(x));this.side=s}else this.side=Math.sin(a)>=-.12?1:-1;const c=Math.cos(p.yaw),n=Math.sin(p.yaw);return{x:p.x+c*x+n*z,y:S.y+.04,z:p.z-n*x+c*z,a,S}}
 fire(){const g=this.game,p=g.player,v=g.activeVehicle(),w=ITEMS[p.weapon],c=g.getCombat(),f=FEEL[p.weapon];
  if(p.ammo<=0){if(p.reserve)g.reloadGun();else{g.cool=.4;c.message('彈藥用盡 · 背包可使用彈藥箱');g.emit('empty','')}return false}
  const range=this.reach(),target=this.aim(v,range),m=this.muzzle(v,target),d0=unit({x:target.x-m.x,y:target.y-m.y,z:target.z-m.z});this.look(d0);p.ammo--;g.cool=w.cool*(LONG.has(p.weapon)?1.2:1.05);g.stashAmmo();const loose=((f?.hip||.02)*.7+Math.min(.022,Math.abs(p.speed)*.0006)+(c.bloom||0)*.6)*g.street.growth.spread*(w.range/range);c.kick=1;c.since=0;c.ready=1;c.bloom=Math.min(f?.max||.05,(c.bloom||0)+(f?.bloom||0));
  if(FLYING.has(p.weapon)){const F=target.plan||target,r=g.street.gadgets.fire(p.weapon,m,unit({x:F.x-m.x,y:F.y-m.y,z:F.z-m.z}),p.weapon==='rocket'?g.street.shoulder.ready:null);if(r){if(range>w.range)r.life*=range/w.range;r.vx+=Math.sin(p.yaw)*p.speed;r.vz+=Math.cos(p.yaw)*p.speed}const flash=c.effect('flash',m,target,.09);flash.weapon=p.weapon;g.street.shake=Math.max(g.street.shake,.3)}
  else{const n=SCATTER[p.weapon]||1,hits=new Map();for(let i=0;i<n;i++){const s=loose*(n>1?1.6:2)+(n>1?.05:0),d={x:d0.x+(g.random()-.5)*s,y:d0.y+(g.random()-.5)*s,z:d0.z+(g.random()-.5)*s},hit=c.trace(m,d,range,{ignoreVehicle:v,seen:true});c.effect('trace',m,hit.point,.14+Math.min(.28,hit.distance/250));if(hit.kind!=='air'){c.effect(hit.kind==='person'?'hit':'spark',hit.point,hit.point,.2);if(!i&&hit.kind!=='person')g.emit('impact','',{surface:hit.kind,distance:hit.distance})}
    if(hit.target){const q=hits.get(hit.target)||{amount:0,headshot:false,point:hit.point,direction:d};q.amount+=w.damage/n*(n>1?clamp(1-hit.distance/range*.65,.35,1):1);q.headshot||=hit.part==='head';hits.set(hit.target,q)}}
   for(const[e,q]of hits){if(e.kind&&p.weapon==='taser')c.zap(e,q);else if(e.kind){g.damageEntity(e,q.amount,q);g.street.growth.add('aim',q.headshot?12:6)}else{g.street.bullet(e,q.amount,true);c.hitUntil=g.clock+.18;c.hitDown=!(e.hp>0);c.message(c.report(e))}}
   c.effect('flash',m,target,.07).weapon=p.weapon}
  c.alarm(p,f?.quiet?13:34);g.street.lastFight=g.clock;g.specialActors?.report(f?.quiet?5:p.weapon==='rocket'?26:g.witness(p)||g.specialActors.alert.level?12:4,p);g.emit('shot','',{weapon:p.weapon});return true}
 // Grenades and bottles go over the side, carried along by the vehicle.
 toss(){const g=this.game,p=g.player,v=g.activeVehicle(),c=g.getCombat(),id=p.weapon,slot=g.inventory[id];if(!slot?.count)return false;const target=this.aim(v,30),m=this.muzzle(v,target),d=unit({x:target.x-m.x,y:Math.max(.02,target.y-m.y),z:target.z-m.z});this.look(d);slot.count--;g.cool=1;const before=g.street.gadgets.thrown.map(t=>t.active);g.street.gadgets.throw(id,{x:m.x,y:m.y+.2,z:m.z},d);const t=g.street.gadgets.thrown.find((t,i)=>t.active&&!before[i]);if(t){t.vx+=Math.sin(p.yaw)*p.speed*.7;t.vz+=Math.cos(p.yaw)*p.speed*.7}g.emit('swing','',{weapon:id});this.thrown=g.clock;return true}
 // From a saddle a bat reaches whoever is alongside. Speed does the rest.
 swing(){const g=this.game,p=g.player,v=g.activeVehicle(),c=g.getCombat(),w=ITEMS[p.weapon];if(!isOpen(v)){g.cool=.6;c.message('坐在車裡揮不開，換槍或手榴彈');return false}const target=this.aim(v,8),S=this.shoulder(v),yaw=c.cameraRay?Math.atan2(c.cameraRay.direction.x,c.cameraRay.direction.z):p.yaw,a=angleDelta(p.yaw,yaw),fast=1+Math.min(1.2,Math.abs(p.speed)*.05),reach=w.range+.75;g.cool=w.cool*.9;this.swingT=0;this.look(unit({x:Math.sin(yaw),y:-.1,z:Math.cos(yaw)}));this.until=g.clock+.8;
  const near=g.entities.filter(e=>e.active&&e.hp>0&&distance(e,p)<reach&&Math.abs((e.deck||0)-(p.deck||0))<1.6),front=e=>Math.abs(angleDelta(yaw,Math.atan2(e.x-p.x,e.z-p.z))),e=near.filter(e=>front(e)<1.25).sort((x,y)=>front(x)-front(y))[0];this.side=e?Math.sign(angleDelta(p.yaw,Math.atan2(e.x-p.x,e.z-p.z)))||1:a>=0?1:-1;g.emit('swing','',{weapon:p.weapon});
  if(e){g.damageEntity(e,w.damage*fast*g.street.growth.power,{point:{x:e.x,y:(g.groundAt?.(e.x,e.z)||0)+1.3,z:e.z},direction:{x:Math.sin(p.yaw),y:.1,z:Math.cos(p.yaw)},heavy:Math.abs(p.speed)>6});g.street.growth.add('power',10);g.emit('strike','',{weapon:p.weapon,heavy:true});g.street.shake=Math.max(g.street.shake,.18)}
  else{const o=g.vehicles.filter(o=>o!==v&&o.active!==false&&!o.burnt&&distance(o,p)<reach+1).sort((x,y)=>front(x)-front(y))[0];if(o&&front(o)<1.2){if(p.weapon!=='fist')g.street.damageVehicle(o,w.damage*.2*fast);c.effect('sparks',{x:(o.x+p.x)/2,y:S.y-.2,z:(o.z+p.z)/2},{x:0,y:1.6,z:0},.35);g.emit('strike','',{weapon:p.weapon,hard:true})}}c.alarm(p,12);g.street.lastFight=g.clock;return true}
 look(d){this.dir=d;this.until=this.game.clock+1.5}
 step(dt,input){const g=this.game,p=g.player,v=g.activeVehicle();this.swingT+=dt;if(!v||g.dead||g.boarding&&g.boarding.t<g.boarding.free){this.was=false;g.street.cannon.step(dt,null,{});return}
  // The gun in the nose has its own trigger finger; the hand weapon stays down meanwhile.
  if(g.street.cannon.step(dt,v,input)){this.was=!!input.driveby;this.until=0;return}const w=ITEMS[p.weapon],on=!!input.driveby,fresh=on&&!this.was;this.was=on;
  // Holding the weapon up, following the crosshair, while the button for aiming is down or just after a shot.
  if(input.level&&w.kind==='gun')this.until=g.clock+.25;if(g.clock<this.until&&w.kind==='gun'){const at=this.aim(v,this.reach()),m=this.muzzle(v,at);this.dir=unit({x:at.x-m.x,y:at.y-m.y,z:at.z-m.z});g.getCombat().ready=1}
  if(!on||g.cool>0||g.reload>0)return;if(w.kind==='gun')this.fire();else if(w.kind==='melee')this.swing();else if(fresh){if(w.kind==='throw')this.toss();else g.useItem()}}
 // For the figure on screen: which arm, and which way, in the vehicle's space.
 pose(){const g=this.game,p=g.player;if(g.clock>=this.until||!this.dir||!p.vehicle)return null;const v=g.activeVehicle();if(!isOpen(v)&&!CLEAR.has(v?.model))return null;const c=Math.cos(p.yaw),s=Math.sin(p.yaw),d=this.dir;return{side:this.side,x:c*d.x-s*d.z,y:d.y,z:s*d.x+c*d.z,raise:isOpen(v)?0:.19,weapon:p.weapon,kick:g.combat?.kick||0,swing:this.swingT<.45?this.swingT/.45:-1,long:LONG.has(p.weapon)}}
 // ---- being shot at ----------------------------------------------------------------
 // Does this line meet the person rather than the machine?
 meets(v,origin,dir){const p=this.game.player,s=seatAt(v),c=Math.cos(p.yaw),n=Math.sin(p.yaw),y=(this.game.groundAt?.(p.x,p.z)||0)+(p.height||0),ox=origin.x-p.x,oz=origin.z-p.z,o=[c*ox-n*oz,origin.y-y,n*ox+c*oz],d=[c*dir.x-n*dir.z,dir.y,n*dir.x+c*dir.z],lo=[s.x-.32,s.y-(v.type==='bike'?.30:.02),s.z-.32],hi=[s.x+.32,s.y+.98,s.z+.36];let t0=0,t1=400;for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-7){if(o[i]<lo[i]||o[i]>hi[i])return false;continue}let a=(lo[i]-o[i])/d[i],b=(hi[i]-o[i])/d[i];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1)return false}return true}
 // Where a shooter aims: at the driver of a car, or anywhere on a rider and what they sit on.
 mark(v){const s=seatAt(v),p=this.game.player,c=Math.cos(p.yaw),n=Math.sin(p.yaw),y=(this.game.groundAt?.(p.x,p.z)||0)+(p.height||0),up=[.55,-.35,.75,.25,-.45][this.count++%5];return{x:p.x+c*s.x+n*s.z,y:y+Math.max(.35,s.y+up),z:p.z-n*s.x+c*s.z}}
 // One bullet. Returns who paid for it.
 bullet(damage,origin,dir){const g=this.game,v=g.activeVehicle(),st=g.street;if(!v)return null;if(isOpen(v)&&this.meets(v,origin,dir)){g.hurt(damage);return'body'}const alive=v.hp>0;st.damageVehicle(v,damage*.62);g.emit('ping','');if(!alive&&!isOpen(v)){g.hurt(damage);return'body'}return'vehicle'}
 // A blow, a fire or a crash that has no single direction. `bare` is how much of it reaches someone in the open.
 jolt(damage,{bare=1,car=0}={}){const g=this.game,v=g.activeVehicle();if(!v)return;if(car)g.street.damageVehicle(v,car);if(shielded(v))return;if(damage*bare>0)g.hurt(damage*bare)}
}
