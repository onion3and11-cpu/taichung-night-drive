import {HULL} from '../street/Kerb.mjs';
import {MODELS,modelOf} from '../street/Models.mjs';
import {SOLID} from '../data/hulls.mjs';
import {lift} from '../data/west.mjs';
import {ITEMS} from '../simulation.mjs';
import {distance,angleDelta,clamp,segmentCandidates,stopsShots} from '../core.mjs';
import {headShape,actorName} from '../npc/ActorProfile.mjs';
import {moveActor} from './ActorCollision.mjs';
import {launch} from '../street/Impact.mjs';
import {FEEL,STRIKES,COMBO_WINDOW} from '../data/armory.mjs';

const unit=v=>{const d=Math.hypot(v.x,v.y,v.z);return d>1e-8?{x:v.x/d,y:v.y/d,z:v.z/d}:{x:0,y:0,z:1}};
const toward=(a,b)=>unit({x:b.x-a.x,y:b.y-a.y,z:b.z-a.z});
const point=(a,d,t)=>({x:a.x+d.x*t,y:a.y+d.y*t,z:a.z+d.z*t});
export const LONG_GUNS=new Set(['smg','microSmg','rifle','carbine','shotgun','autoShotgun','marksman','sniper','doubleBarrel','burst','lmg','rocket']);
// Many small pellets from one shell, and things that leave the barrel as a flying object.
export const SCATTER=new Set(['shotgun','autoShotgun','doubleBarrel']);const FLYING=new Set(['flare','rocket']);

// Slab intersections include rays starting inside a collider and very thin walls.
export function rayBox(origin,dir,min,max,range){
 let near=0,far=range;
 for(const axis of ['x','y','z']){const d=dir[axis];if(Math.abs(d)<1e-9){if(origin[axis]<min[axis]||origin[axis]>max[axis])return null;continue}let a=(min[axis]-origin[axis])/d,b=(max[axis]-origin[axis])/d;if(a>b)[a,b]=[b,a];near=Math.max(near,a);far=Math.min(far,b);if(near>far)return null}
 return near;
}

export function rayEllipsoid(origin,dir,center,radius,range){
 const x=(origin.x-center.x)/radius.x,y=(origin.y-center.y)/radius.y,z=(origin.z-center.z)/radius.z,dx=dir.x/radius.x,dy=dir.y/radius.y,dz=dir.z/radius.z,a=dx*dx+dy*dy+dz*dz,b=2*(x*dx+y*dy+z*dz),c=x*x+y*y+z*z-1;
 if(c<=0)return 0;const det=b*b-4*a*c;if(det<0||a<1e-12)return null;const t=(-b-Math.sqrt(det))/(2*a);return t>=0&&t<=range?t:null;
}

export class Combat{
 constructor(game){this.game=game;this.aiming=false;this.held=false;this.pitch=0;this.kick=0;this.swing=0;this.hitUntil=0;this.hitDown=false;this.feedback='';this.feedbackUntil=0;this.cameraRay=null;this.ready=0;this.bloom=0;this.combo=0;this.swingTime=-1;this.hitStop=0;this.since=9;this.lastSwing=-9;this.use=0;this.useTotal=1;this.throwTime=-1;this.throwing='';this.torch=true;this.umbrella=false;this.effects=Array.from({length:40},()=>({life:0,kind:'trace',start:{x:0,y:0,z:0},end:{x:0,y:0,z:0}}));this.cursor=0;
  this.wallSources=game.boxes.filter(b=>b.sight!==false);this.walls=this.wallSources.map(b=>({min:{x:b.x-b.w/2,y:b.y||0,z:b.z-b.d/2},max:{x:b.x+b.w/2,y:(b.y||0)+(b.h??20),z:b.z+b.d/2}}));this.wallLookup=new Map(this.wallSources.map((b,i)=>[b,this.walls[i]]));
 }
 setRay(origin,direction){if(![origin.x,origin.y,origin.z,direction.x,direction.y,direction.z].every(Number.isFinite))return;const o={...origin},d=unit(direction);this.cameraRay={origin:o,direction:d};
  // The picture is carried up and down with the land, and the camera leans with the slope just ahead (world/Lift.mjs). `view` remembers that lean.
  const L=Math.hypot(d.x,d.z),h=lift(o.x,o.z);this.view={x:o.x,z:o.z,h,dx:L>1e-3?d.x/L:0,dz:L>1e-3?d.z/L:0,g:L>1e-3?(lift(o.x+d.x*9,o.z+d.z*9)-h)/(9*L):0}}
 // How much higher something at this place is seen than the flat plan says: nothing in the city or on an even slope, a good deal from a
 // hilltop over the plain. Whoever aims, aims at what is seen.
 bend(x,z){const V=this.view;return V?lift(x,z)-V.h-V.g*((x-V.x)*V.dx+(z-V.z)*V.dz):0}
 clear(){this.held=false;this.aiming=false;this.cameraRay=null;this.game.aiming=false}
 trace(origin,direction,range,{people=true,vehicles=true,ignore=null,player=false,ignoreVehicle=null,seen=false}={}){
  const g=this.game,dir=unit(direction),up=seen&&this.view?(x,z)=>this.bend(x,z):()=>0;let best=range,kind='air',target=null,part=null;
  const consider=(t,k,e=null,region=null)=>{if(t!==null&&t<=best){best=t;kind=k;target=e;part=region}};
  for(const source of segmentCandidates(origin,point(origin,dir,range),g.boxes)){let b=source.off?null:this.wallLookup.get(source);
   // Streets that were laid out after the game began stop bullets, too.
   if(b===undefined&&stopsShots(source))this.wallLookup.set(source,b={min:{x:source.x-source.w/2,y:source.y||0,z:source.z-source.d/2},max:{x:source.x+source.w/2,y:(source.y||0)+(source.h??20),z:source.z+source.d/2}});if(b){const u=up(source.x,source.z);consider(u?rayBox({x:origin.x,y:origin.y-u,z:origin.z},dir,b.min,b.max,best):rayBox(origin,dir,b.min,b.max,best),'wall')}}
  if(vehicles)for(const v of g.street?.chopper?.active?[...g.vehicles,g.street.chopper.v]:g.vehicles){if(v.active===false||v===ignoreVehicle)continue;const c=Math.cos(v.yaw),s=Math.sin(v.yaw),dx=origin.x-v.x,dz=origin.z-v.z,y=(g.groundAt?.(v.x,v.z)||0)+(v.h||0)+up(v.x,v.z),car=v.type==='car',big=v.craft,long=MODELS[v.model]?.box||MODELS[v.model]?.long||2,half=MODELS[v.model]?.half||.98;const a={x:c*dx-s*dz,y:origin.y-y,z:s*dx+c*dz},d={x:c*dir.x-s*dir.z,y:dir.y,z:s*dir.x+c*dir.z};const parts=big&&SOLID[v.model];if(parts){for(const q of parts)consider(rayBox(a,d,{x:q[0],y:q[2],z:q[4]},{x:q[1],y:q[3],z:q[5]},best),'vehicle',v);continue}const H=big&&HULL[v.model],W=H?Math.min(H.w,v.model==='trawler'||v.model==='yacht'||v.model==='whale'?2.1:v.model==='liner'?1.85:1.15):0;consider(rayBox(a,d,{x:H?-W:car?-half:-.35,y:.08,z:H?-H.back:car?-long:-.9},{x:H?W:car?half:.35,y:v.flat?.75:big?v.model==='trawler'||v.model==='yacht'||v.model==='whale'?3.1:v.model==='liner'?5.5:2.7:car?long>2?2.6:1.8:v.occupied||v.driver?1.45:1.02,z:H?H.front:car?long:.9},best),'vehicle',v)}
  if(people)for(const e of player&&!g.player.vehicle?[...g.entities,g.player]:g.entities){if(e===ignore||e.active===false||e.hp<=0)continue;const u=up(e.x,e.z),y=u+(g.groundAt?.(e.x,e.z)||0)+(e.height??e.deck??0),width=.31*(e.bodyWidth||1),depth=.29*(e.bodyDepth||1),c=Math.cos(e.yaw),s=Math.sin(e.yaw),dx=origin.x-e.x,dz=origin.z-e.z;
   consider(rayBox({x:c*dx-s*dz,y:origin.y,z:s*dx+c*dz},{x:c*dir.x-s*dir.z,y:dir.y,z:s*dir.x+c*dir.z},{x:-width,y:y+.10,z:-depth},{x:width,y:y+(e.state==='COWER'?.95:1.51)*(e.tall||1),z:depth},best),'person',e,'body');
   const head=headShape(e,u+(g.groundAt?.(e.x,e.z)||0)+(e===g.player?0:e.deck||0));consider(rayEllipsoid({x:c*dx-s*dz,y:origin.y,z:s*dx+c*dz},{x:c*dir.x-s*dir.z,y:dir.y,z:s*dir.x+c*dir.z},{x:0,y:head.center.y,z:0},head.radius,best),'person',e,'head');
  }
  // Stairs, landings and upper floors.
  {const t=g.boxes.decks?.ray?.(origin,dir,best);if(t!=null)consider(t,'wall')}
  // Ground height is shared with the street model, including raised sidewalks.
  const under=q=>q.y<=(g.groundAt?.(q.x,q.z)||0)+up(q.x,q.z);
  if(dir.y<0||seen&&this.view){let lo=0,hi=best,met=false;
   // Over uneven land there may be a hill in between: walk along until the line is below it.
   if(seen&&(this.view?.h||this.view?.g||up(point(origin,dir,hi).x,point(origin,dir,hi).z))){for(let t=6;t<best+6;t+=Math.max(6,best/60)){const s=Math.min(t,best);if(under(point(origin,dir,s))){hi=s;met=true;break}lo=s}}else met=dir.y<0&&under(point(origin,dir,hi));
   if(met){for(let i=0;i<14;i++){const mid=(lo+hi)/2;if(under(point(origin,dir,mid)))hi=mid;else lo=mid}consider(hi,'ground')}}
  // `point` is where that is on the plan, `y` there the height above the ground; `sight` is the same place as seen from here.
  const at=point(origin,dir,best),u=seen?up(at.x,at.z):0;return{kind,target,part,distance:best,point:u?{x:at.x,y:at.y-u,z:at.z}:at,sight:at};
 }
 aimPoint(range){const p=this.game.player;if(this.cameraRay){const h=this.trace(this.cameraRay.origin,this.cameraRay.direction,range+12,{seen:true});return{...h.sight,plan:h.point}}return{x:p.x+Math.sin(p.yaw)*range,y:(this.game.groundAt?.(p.x,p.z)||0)+1.4,z:p.z+Math.cos(p.yaw)*range}}
 muzzle(){const p=this.game.player,y=(this.game.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.4,reach=LONG_GUNS.has(p.weapon)?1.06:.74,c=Math.cos(p.yaw),s=Math.sin(p.yaw);return{x:p.x-c*.29+s*reach*Math.cos(this.pitch),y:y-Math.sin(this.pitch)*reach,z:p.z+s*.29+c*reach*Math.cos(this.pitch)}}
 effect(kind,start,end,life){const e=this.effects[this.cursor++%this.effects.length];Object.assign(e,{kind,life,maxLife:life,seen:false,own:false,placed:false,weapon:'',shell:false,wide:1});Object.assign(e.start,start);Object.assign(e.end,end);return e}
 // A newly drawn item starts low and is brought up.
 drawn(id){Object.assign(this,{ready:0,bloom:0,swingTime:-1,use:0,throwTime:-1,since:9,combo:0});if(id==='umbrella')this.umbrella=this.game.weather==='rain';this.game.emit('rustle','')}
 using(time){this.use=this.useTotal=time}
 street(dt,item){const g=this.game,p=g.player,f=FEEL[p.weapon],alert=this.aiming||this.held&&item.kind==='gun'||this.since<1.5||g.reload>0||item.kind==='melee'&&g.clock-this.lastSwing<2.4;
  this.ready=clamp(this.ready+(alert?dt*8:-dt*3.2),0,1);this.since+=dt;this.use=Math.max(0,this.use-dt);if(f)this.bloom=Math.max(0,this.bloom-dt*f.calm*(this.since<.16?.12:1));
  if(this.hitStop>0)this.hitStop-=dt;else if(this.swingTime>=0){this.swingTime+=dt;if(this.swingTime>1.1)this.swingTime=-1}
  if(this.throwTime>=0){const before=this.throwTime;this.throwTime+=dt;if(before<.24&&this.throwTime>=.24){const y=(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.62,d=this.cameraRay?.direction||{x:Math.sin(p.yaw),y:0,z:Math.cos(p.yaw)};g.street.gadgets.throw(this.throwing,{x:p.x+Math.sin(p.yaw)*.45,y,z:p.z+Math.cos(p.yaw)*.45},d)}if(this.throwTime>.6)this.throwTime=-1}
  for(const e of g.entities){const k=e.push;if(!k)continue;k.t-=dt;if(k.t<=0||!e.active){e.push=null;continue}moveActor(g,e,k.x*dt,k.z*dt)}}
 message(text){this.feedback=text;this.feedbackUntil=this.game.clock+1.4}
 update(dt,input={}){const g=this.game,p=g.player;this.aiming=!!input.aim&&!p.vehicle&&!g.dead;g.aiming=this.aiming;this.kick=Math.max(0,this.kick-dt*5);this.swing=Math.max(0,this.swing-dt);for(const e of this.effects)e.life=Math.max(0,e.life-dt);
  const item=ITEMS[p.weapon];if(item.kind==='gun'&&!p.vehicle){const target=this.aimPoint(item.range),vertical=target.y-((g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.4);this.pitch=clamp(-Math.atan2(vertical,Math.hypot(target.x-p.x,target.z-p.z)),-1.5,.95)}else this.pitch=0;
  this.cover=false;if(item.kind==='gun'&&!p.vehicle){const muzzle=this.muzzle(),chest={x:p.x,y:(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.4,z:p.z},reach=Math.hypot(muzzle.x-chest.x,muzzle.y-chest.y,muzzle.z-chest.z);this.cover=this.trace(chest,toward(chest,muzzle),reach,{people:false}).distance<reach-.04}
  if(this.salvo&&this.salvo!==p.weapon)this.salvo='',this.salvoLeft=0;
  // On or in a vehicle the trigger belongs to street/Mounted.mjs alone.
  if(g.street&&p.vehicle){this.early=this.salvoLeft=0;this.held=!!input.fire;this.street(dt,item);return}const fire=!!input.fire;if(g.street){if(fire&&!this.held&&g.cool>0)this.early=.24;else this.early=Math.max(0,(this.early||0)-dt)}
  if(fire&&(!this.held||['gun','melee'].includes(item.kind))||this.early>0&&g.cool<=0||this.salvoLeft>0&&g.cool<=0){if(g.cool<=0)this.early=0;this.attack()}this.held=fire;if(g.street)this.street(dt,item);
 }
 attack(){const g=this.game,p=g.player,w=ITEMS[p.weapon],f=g.street&&FEEL[p.weapon];if(g.shells&&p.ammo>0&&g.reload>0){g.reload=0;g.shells=false}if(g.dead||g.cool>0||g.reload>0)return false;
  if(!['gun','melee'].includes(w.kind))return g.useItem();
  if(p.vehicle){g.cool=.5;this.message('先停穩，按 F／上下車下車');return false}
  if(w.kind==='melee'){g.cool=w.cool;g.attack={remaining:.16,weapon:p.weapon};this.swing=w.cool;if(g.street){this.combo=g.clock-this.lastSwing<w.cool+COMBO_WINDOW&&this.comboWith===p.weapon?(this.combo+1)%3:0;this.comboWith=p.weapon;this.lastSwing=g.clock;this.swingTime=0;this.ready=1;g.attack.combo=this.combo;if(this.cameraRay)p.yaw=Math.atan2(this.cameraRay.direction.x,this.cameraRay.direction.z)}g.emit('swing','',{weapon:p.weapon,combo:this.combo});return true}
  if(p.ammo<=0){if(p.reserve)g.reloadGun();else{g.cool=.35;this.message('彈藥用盡 · 背包可使用彈藥箱');g.emit('empty','')}return false}
  const target=this.aimPoint(w.range);if(this.cameraRay)p.yaw=Math.atan2(this.cameraRay.direction.x,this.cameraRay.direction.z);const muzzle=this.muzzle(),chest={x:p.x,y:(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.4,z:p.z},reach=Math.hypot(muzzle.x-chest.x,muzzle.y-chest.y,muzzle.z-chest.z),cover=this.trace(chest,toward(chest,muzzle),reach,{people:false});
  const loose=f?((this.aiming?f.aim:f.hip+Math.min(.012,p.speed*.002))+this.bloom)*g.street.growth.spread:0;p.ammo--;g.cool=w.cool;if(f?.burst){if(!(this.salvoLeft>0)){this.salvo=p.weapon;this.salvoLeft=f.burst}if(--this.salvoLeft>0&&p.ammo>0)g.cool=.062;else this.salvoLeft=0}this.kick=1;g.stashAmmo();if(f){this.bloom=Math.min(f.max,this.bloom+f.bloom);this.since=0;this.ready=1}
  if(f&&FLYING.has(p.weapon))return this.launchShot(muzzle,target,cover,reach,loose,w);
  const shotgun=SCATTER.has(p.weapon),pellets=shotgun?p.weapon==='doubleBarrel'?9:6:1,hits=new Map();// Blocked: something right at the barrel, or a place behind it. Straight up there is hardly any way ahead left on the ground, so this goes by the whole direction.
  const ahead=this.cameraRay?.direction||{x:Math.sin(p.yaw),y:0,z:Math.cos(p.yaw)},obstructed=cover.distance<reach-.01||(target.x-p.x)*ahead.x+(target.y-chest.y)*ahead.y+(target.z-p.z)*ahead.z<.1;
  for(let i=0;i<pellets;i++){const d=toward(muzzle,target),spread=f?loose*(shotgun?1:2):shotgun?(this.aiming?.035:.075):this.aiming?0:.012;d.x+=(g.random()-.5)*spread;d.y+=(g.random()-.5)*spread;d.z+=(g.random()-.5)*spread;const hit=obstructed?cover:this.trace(muzzle,d,w.range,{seen:true});this.effect('trace',obstructed?chest:muzzle,hit.point,.14+Math.min(.28,hit.distance/250)).own=!!f&&!obstructed;if(hit.kind!=='air'){this.effect(hit.kind==='person'?'hit':'spark',hit.point,hit.point,.22);if(f&&i<3&&hit.kind!=='person'){this.effect('dust',hit.point,{x:-d.x,y:.7,z:-d.z},.5);if(!i)g.emit('impact','',{surface:hit.kind,distance:hit.distance})}}if(hit.target){const prior=hits.get(hit.target)||{amount:0,headshot:false,point:hit.point,direction:d};prior.amount+=w.damage/pellets*(shotgun?clamp(1-hit.distance/w.range*.65,.35,1):1);prior.headshot ||= hit.part==='head';if(hit.part==='head')prior.point=hit.point;hits.set(hit.target,prior)}}
  for(const [e,hit]of hits){if(e.kind&&p.weapon==='taser'){this.zap(e,hit);continue}if(e.kind){g.damageEntity(e,hit.amount,hit);if(f)g.street.growth.add('aim',hit.headshot?12:6)}else if(g.street){g.street.bullet(e,hit.amount,true);this.message(this.report(e))}else{e.hp=Math.max(0,e.hp-hit.amount*.5);if(!e.hp){e.speed=0;e.brokenReported=true}this.message(e.hp?'車輛受損':'車輛已失去動力')}}
  if(obstructed)this.message('槍口受阻');const flash=this.effect('flash',obstructed?cover.point:muzzle,obstructed?cover.point:f?target:muzzle,f?.06:.085);flash.own=!!f&&!obstructed;flash.weapon=p.weapon;if(!f||!['revolver','taser','doubleBarrel'].includes(p.weapon)){const c=this.effect('casing',{x:(muzzle.x+p.x)/2,y:chest.y,z:(muzzle.z+p.z)/2},{x:-Math.cos(p.yaw)*1.8,y:1.2,z:Math.sin(p.yaw)*1.8},f?1:.6);c.own=!!f;c.shell=shotgun}this.alarm(p,f?.quiet?13:34);if(g.street)g.street.lastFight=g.clock;g.specialActors?.report(f?.quiet?5:12,p);g.emit('shot','',{weapon:p.weapon});return true;
 }
 // What was hit and what it can still take.
 nameOf(v){return v===this.game.street?.chopper?.v?'警用直升機':v.crew>0?'警車':modelOf(v).name}
 report(v){const n=Math.ceil(Math.max(0,v.hp));return n>0?'命中 '+this.nameOf(v)+'　耐久 '+n+'%':v.craft&&(v.h||0)>2?'擊落 '+this.nameOf(v):this.nameOf(v)+' 起火'}
 // The thing under the crosshair, how far it is, and whether this weapon reaches that far, measured along the line and not on the map.
 spot(range,far=320){const g=this.game,R=this.cameraRay;if(!R)return null;const own=g.activeVehicle(),h=this.trace(R.origin,R.direction,far,{seen:true,ignoreVehicle:own}),e=h.target;if(!e||e.hp<=0||e.burnt)return null;const p=g.player,D=Math.hypot(h.sight.x-p.x,h.sight.y-(p.height||0)-1.4,h.sight.z-p.z);return{target:e,distance:D,reach:D<=range,vehicle:!e.kind}}
 // Rockets and flares travel; what they do happens where they land.
 launchShot(muzzle,target,cover,reach,loose,w){const g=this.game,p=g.player,d=toward(muzzle,target.plan||target);d.x+=(g.random()-.5)*loose;d.y+=(g.random()-.5)*loose;const blocked=cover.distance<reach-.01;g.street.gadgets.fire(p.weapon,blocked?{x:p.x+Math.sin(p.yaw)*.3,y:muzzle.y,z:p.z+Math.cos(p.yaw)*.3}:muzzle,d,p.weapon==='rocket'&&!blocked?g.street.shoulder.ready:null);const flash=this.effect('flash',muzzle,target,.09);flash.own=true;flash.weapon=p.weapon;if(p.weapon==='rocket'){const s=Math.sin(p.yaw),c=Math.cos(p.yaw);for(let i=0;i<3;i++)this.effect('smoke',{x:p.x-s*(1+i*.6),y:muzzle.y,z:p.z-c*(1+i*.6)},{x:-s*4,y:.2,z:-c*4},.6);g.street.shake=Math.max(g.street.shake,.3)}this.alarm(p,p.weapon==='rocket'?50:26);g.street.lastFight=g.clock;g.specialActors?.report(p.weapon==='rocket'?26:8,p);g.emit('shot','',{weapon:p.weapon});return true}
 // A shock drops people for a few seconds and does almost no harm.
 zap(e,hit){const g=this.game,p=g.player,big=e.boss||e.stats?.poise>.6;this.effect('sparks',hit.point,{x:0,y:1.4,z:0},.4);this.effect('zap',{x:e.x,y:hit.point.y,z:e.z},{x:0,y:0,z:0},.5);e.windup=0;e.speed=0;e.stun=Math.max(e.stun||0,big?1.4:3.4);e.flee=0;if(!big)launch(e,e.x-p.x,e.z-p.z,1.1,.6,3.2);if(!e.special)e.flee=6;g.specialActors?.onHurt(e);this.hitUntil=g.clock+.22;this.hitDown=false;this.message(big?'只麻了一下 · '+actorName(e):'電倒 · '+actorName(e));g.emit('hit','')}
 meleeResolve(){const g=this.game,p=g.player,attack=g.attack;g.attack=null;if(!attack||p.vehicle||g.dead)return;const w=ITEMS[attack.weapon],strike=g.street?STRIKES[attack.weapon]?.[attack.combo||0]:null,origin={x:p.x,y:(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.1,z:p.z};
  let landed=0;const candidates=g.entities.filter(e=>e.active!==false&&e.hp>0&&distance(p,e)<w.range&&Math.abs(angleDelta(p.yaw,Math.atan2(e.x-p.x,e.z-p.z)))<.8).sort((a,b)=>distance(p,a)-distance(p,b));
  for(const e of candidates){const target={x:e.x,y:(g.groundAt?.(e.x,e.z)||0)+(e.deck||0)+1.1,z:e.z},d=Math.hypot(target.x-origin.x,target.y-origin.y,target.z-origin.z),hit=this.trace(origin,toward(origin,target),d+.4);if(hit.target!==e)continue;if(strike)g.street.growth.add('power',attack.combo===2?16:10);g.damageEntity(e,w.damage*(strike?.[1]||1)*(strike?g.street.growth.power:1),{point:hit.point,direction:toward(origin,target),heavy:attack.combo===2});this.effect('hit',hit.point,hit.point,.18);landed++;if(strike){const firm=(e.stats?.poise||0)*(attack.combo===2?.35:1),k=(1-firm)*strike[2]/.16,n=distance(p,e)||1;e.push={x:(e.x-p.x)/n*k,z:(e.z-p.z)/n*k,t:.16};e.stun=Math.max(e.stun,(attack.combo===2?.75:.42)*(1-firm));this.hitStop=attack.combo===2?.11:.055}if(!strike||landed>=(strike[0]==='sweep'||strike[0]==='back'?2:1))break}
  if(strike){if(landed){g.street.shake=Math.max(g.street.shake,attack.combo===2?.34:.16);g.emit('strike','',{weapon:attack.weapon,heavy:attack.combo===2})}else{const d={x:Math.sin(p.yaw),y:-.08,z:Math.cos(p.yaw)},hit=this.trace(origin,d,Math.max(.8,w.range-.7),{people:false});if(hit.kind==='wall'||hit.kind==='vehicle'){this.hitStop=.05;this.effect(attack.weapon==='fist'?'dust':'sparks',hit.point,{x:-d.x*2,y:1.6,z:-d.z*2},.35);g.emit('strike','',{weapon:attack.weapon,hard:true});if(hit.target&&attack.weapon!=='fist'){g.street.damageVehicle(hit.target,w.damage*.16);if(hit.target.traffic)hit.target.speed=0}}}}if(g.street)g.street.lastFight=g.clock;this.alarm(p,12);
 }
 alarm(at,range){for(const e of this.game.entities)if(!e.special&&e.active!==false&&e.hp>0&&distance(e,at)<range){if(this.game.street&&e.person&&!(e.flee>0)&&e.state!=='CROSS_ROAD'){const r=this.game.random(),d=distance(e,at),n=e.person.nerve;e.react=r>n+.42&&d<17?'cower':r<n-.30&&d>9?'film':'flee';e.call=0;e.called=false}e.flee=Math.max(e.flee||0,e.react==='film'?8:5);e.threat={x:at.x,z:at.z};e.wait=0}}
 blood(at,direction={x:0,y:0,z:1}){this.effect('blood',at,unit(direction),.65)}
 damage(e,amount,hit={}){if(e.active===false||e.hp<=0||!Number.isFinite(amount)||amount<=0)return;const g=this.game,st=g.street&&e.stats,poise=st&&!hit.heavy?st.poise:0;if(st&&hit.headshot&&e.helmet){e.helmet=false;hit={...hit,headshot:false};amount*=.5;this.effect('sparks',hit.point||{x:e.x,y:1.7,z:e.z},{x:0,y:2,z:0},.4);if(!hit.silent)this.note=e.class==='catcher'?'面罩打掉了':'頭盔打掉了'}else if(st&&!hit.headshot)amount*=st.armour;e.hp=hit.headshot?(e.boss?Math.max(0,e.hp-amount*2.5):0):Math.max(0,e.hp-amount);const wound=e.windup;e.stun=.32*(1-poise);e.flee=e.special?0:8;e.threat={x:g.player.x,z:g.player.z};e.speed=0;e.wait=0;e.windup=poise>.5&&e.hp?wound:0;
  this.blood(hit.point||{x:e.x,y:(g.groundAt?.(e.x,e.z)||0)+(e.deck||0)+1.1,z:e.z},hit.direction||{x:e.x-g.player.x,y:.1,z:e.z-g.player.z});if(!hit.silent)g.specialActors?.onHurt(e);if(g.street&&!e.hp&&e.role==='team')g.street.drop(e);
  this.hitUntil=g.clock+.22;this.hitDown=e.hp===0;this.hitHead=!!hit.headshot;if(!hit.silent)this.message(this.note?this.note+' · '+Math.ceil(e.hp)+' HP':hit.headshot?'爆頭 · '+actorName(e):e.hp>0?'命中 · '+Math.ceil(e.hp)+' HP':'擊倒 · '+actorName(e));this.note='';g.emit('hit','');if(!e.hp){if(!e.fly&&!(e.floor>0))e.tilt=0;e.down=18;e.state='DOWN';e.target=null}this.alarm(e,18);
 }
 enemyShot(e){const g=this.game,p=g.player,origin={x:e.x+Math.sin(e.yaw)*.85,y:(g.groundAt?.(e.x,e.z)||0)+(e.deck||0)+1.4,z:e.z+Math.cos(e.yaw)*.85},target=g.street&&p.vehicle?g.street.mounted.mark(g.activeVehicle()):{x:p.x,y:(g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1.1,z:p.z},dir=toward(origin,target),hit=this.trace(origin,dir,38,{ignore:e,player:true});
  this.effect('trace',origin,hit.point,.19);this.effect('flash',origin,g.street?hit.point:origin,.085).weapon=e.gun||'pistol';e.kick=1;if(g.street)g.emit('enemy-shot','',{weapon:e.gun||'pistol',distance:distance(e,p)});
  if(hit.target===p){g.hurt(e.stats?.shot||(g.street&&e.mission?(e.boss?11:6):9))}else if(g.street&&p.vehicle&&(hit.target?.id===p.vehicle||hit.kind!=='wall'&&hit.kind!=='vehicle'&&hit.kind!=='person'&&g.street.mounted.meets(g.activeVehicle(),origin,dir)))g.street.mounted.bullet(e.stats?.shot||(e.mission?(e.boss?11:6):9),origin,dir);else if(hit.target?.id===p.vehicle)hit.target.hp=Math.max(0,hit.target.hp-7)
 }
}
