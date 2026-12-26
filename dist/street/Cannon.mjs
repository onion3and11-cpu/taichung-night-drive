import {distance,clamp,angleDelta,clearSight} from '../core.mjs';
// A gun built into the nose of two of the aircraft. It needs no ammunition from the bag, but it gets hot: held down for
// about three and a half seconds it stops by itself, and only fires again once it has cooled off.
export const NOSES={
 heli:{name:'蜂鳥機砲',x:0,y:.40,z:3.10,view:1,down:-.95,up:.10,range:420,damage:24,every:.075,tilt:true},
 jet:{name:'長尾機砲',x:0,y:.88,z:6.75,view:.4,down:-.10,up:.10,range:620,damage:30,every:.06,tilt:false}
};
export const HOT=1,COOL=.30,PER_SHOT=1/46,PER_SECOND=.36,REST=.22;
const unit=v=>{const l=Math.hypot(v.x,v.y,v.z)||1;return{x:v.x/l,y:v.y/l,z:v.z/l}};
export class Cannon{
 constructor(game){this.game=game;this.on=false;this.heat=0;this.locked=false;this.wait=0;this.since=9;this.craft=null;this.shots=0;this.sight=null}
 get nose(){const v=this.game.activeVehicle();return v?.craft?NOSES[v.model]||null:null}
 get active(){return this.on&&!!this.nose}
 switch(on=!this.on){const g=this.game,n=this.nose;if(!n||g.dead){if(g.player.vehicle)g.emit('toast','這台沒有裝機砲。');return false}this.on=!!on;this.wait=.15;g.emit('toast',this.on?n.name+'　不用帶子彈，打太久會過熱':'換回手持武器');g.emit('rustle','');return true}
 // From the muzzle along the nose. The helicopter's barrel also follows the eyes up and down; left and right the whole craft has to turn.
 line(v){const g=this.game,p=g.player,n=NOSES[v.model],s=Math.sin(p.yaw),c=Math.cos(p.yaw),base=(g.groundAt?.(p.x,p.z)||0)+(p.height||0),ray=g.getCombat().cameraRay?.direction,air=(p.height||0)>1.2,look=n.tilt?ray?Math.atan2(ray.y,Math.hypot(ray.x,ray.z)):0:(v.pitch||0);
  const pitch=n.tilt?clamp(look,air?n.down:-.04,n.up):clamp(look,-.9,.9),lean=n.tilt?-(v.lean||0)*n.z*.35:0,from={x:p.x+c*n.x+s*n.z,y:base+n.y+lean+(n.tilt?0:Math.sin(pitch)*n.z),z:p.z-s*n.x+c*n.z};
  let d={x:s*Math.cos(pitch),y:Math.sin(pitch),z:c*Math.cos(pitch)};
  // A target very close to the line pulls it the last degree or two.
  let best=null;const level=g.specialActors?.alert.level||0,touch=g.touch?.085:.05;for(const e of[...g.entities.filter(e=>e.active&&e.hp>0&&(e.role==='police'&&level||e.role==='team'&&(e.aggro>0||e.mission))),...g.vehicles.filter(o=>o!==v&&o.active!==false&&!o.burnt&&(o.crew>0||o.driver)),...(g.street.chopper?.active?[g.street.chopper.v]:[])]){const y=(g.groundAt?.(e.x,e.z)||0)+(e.h||e.deck||0)+(e.kind?1.05:.9),q={x:e.x-from.x,y:y-from.y,z:e.z-from.z},L=Math.hypot(q.x,q.y,q.z);if(L<4||L>n.range)continue;const a=Math.acos(clamp((q.x*d.x+q.y*d.y+q.z*d.z)/L,-1,1));if(a<touch+.6/L&&(!best||a<best.a)&&clearSight(from,{x:e.x,y,z:e.z},g.boxes))best={a,d:{x:q.x/L,y:q.y/L,z:q.z/L}}}
  if(best)d=best.d;return{from,d,range:n.range}}
 // Every frame. Says whether the trigger was its business.
 step(dt,v,input){const g=this.game;this.wait=Math.max(0,this.wait-dt);this.since+=dt;if(this.since>REST)this.heat=Math.max(0,this.heat-dt*PER_SECOND);if(this.locked&&this.heat<=COOL){this.locked=false;if(this.active)g.emit('checkpoint','')}
  const id=v?.craft&&NOSES[v.model]?v.id:null;if(id!==this.craft){this.craft=id;this.on=false;this.sight=null;if(id)g.emit('toast',NOSES[v.model].name+(g.touch?'：點「機砲」切換':'：按 K 切換'))}
  if(!this.active||g.dead){this.sight=null;return false}
  const a=this.line(v),hit=g.getCombat().trace(a.from,a.d,a.range,{ignoreVehicle:v});this.sight={x:hit.point.x,y:hit.point.y,z:hit.point.z,far:hit.distance,on:!!hit.target};
  if(input.driveby&&!this.locked&&this.wait<=0&&!(v.hp<=0))this.fire(v,a);else if(input.driveby&&this.locked&&this.wait<=0){this.wait=.5;g.emit('empty','');g.getCombat().message('過熱　等它降溫')}
  return true}
 fire(v,a){const g=this.game,p=g.player,n=NOSES[v.model],c=g.getCombat();this.wait=n.every;this.since=0;this.shots++;this.heat+=PER_SHOT;if(this.heat>=HOT){this.heat=HOT;this.locked=true;c.message('過熱　放開等它降溫');g.emit('steam','')}
  const s=.0055+this.heat*.004,d=unit({x:a.d.x+(g.random()-.5)*s,y:a.d.y+(g.random()-.5)*s,z:a.d.z+(g.random()-.5)*s}),hit=c.trace(a.from,d,a.range,{ignoreVehicle:v});
  c.effect('trace',a.from,hit.point,.10+Math.min(.26,hit.distance/900)).wide=7;const flash=c.effect('flash',a.from,hit.point,.07);flash.weapon='lmg';flash.wide=4;if(hit.kind!=='air'){c.effect(hit.kind==='person'?'hit':'spark',hit.point,hit.point,.2);if(hit.kind!=='person'){c.effect('dust',hit.point,{x:-d.x,y:.9,z:-d.z},.5);if(this.shots%3===0)g.emit('impact','',{surface:hit.kind,distance:hit.distance})}}
  const e=hit.target;if(e){if(e.kind){g.damageEntity(e,n.damage*(hit.part==='head'?1.5:1),{point:hit.point,direction:d,headshot:false,heavy:true})}else{g.street.bullet(e,n.damage);c.hitUntil=g.clock+.18;c.hitDown=false;c.message(e.hp?'車輛受損 '+Math.ceil(e.hp)+'%':'車輛起火')}}
  g.street.shake=Math.max(g.street.shake,.07);c.alarm(hit.point,26);if(this.shots%4===1){c.alarm(p,46);g.street.lastFight=g.clock;g.specialActors?.report(g.witness(p)||g.specialActors.alert.level||e?12:6,hit.kind==='air'?p:hit.point,!!e&&(e.kind||e.crew>0))}
  g.emit('shot','',{weapon:'lmg',nose:true});return true}
}
