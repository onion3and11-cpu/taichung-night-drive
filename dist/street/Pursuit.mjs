import {distance,fits,visibleLine,bodiesOverlap,clamp} from '../core.mjs';
import {assignBody} from '../npc/ActorProfile.mjs';
import {enlist} from '../data/characters.mjs';
import {driveTo} from './Driver.mjs';
import {ARMOUR} from '../data/arms.mjs';
import {spots,note,guess,lost as gone} from './Sight.mjs';

const CARS=[0,1,2,3,4,5],INTERVAL=[9,7,5.5,3.8,2.7,2],SPEED=[13,14,16,20.5,24.5,28];
export class Pursuit{
 constructor(game){this.game=game;this.timer=1;this.arrest=0;
  this.cars=Array.from({length:5},(_,i)=>{const id='patrol'+i,saved=game.vehicles.find(v=>v.id===id);if(saved)return saved;const v={id,type:'car',model:'cruiser',color:'#e6e9e6',x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:false,traffic:false,active:false,occupied:false,impact:0,crew:0,police:true};game.vehicles.push(v);return v});
  this.officers=Array.from({length:8},(_,i)=>assignBody({id:'officer'+i,kind:'ped',special:true,responder:true,role:'police',x:-1000,z:-1000,yaw:0,active:false,state:'CHASE',style:i%6,speed:0,cool:0,stun:0,down:0,windup:0,aggro:0,kick:0,path:[],repath:0,node:null,target:null,wait:0},[74,82,90,79][i%4]));
  game.entities.push(...this.officers);
 }
 get alert(){return this.game.specialActors.alert}
 get level(){return this.alert.level}
 mine(v){return v.active&&!v.owned&&v.crew>0&&v.hp>0}
 recycle(v){Object.assign(v,{active:false,x:-1000,z:-1000,h:0,deck:0,speed:0,crew:0,hold:0,occupied:false,knock:null,ai:null,burnt:false,burn:undefined,wrecked:false})}
 dispatch(){const g=this.game,p=g.player,known=this.alert.lastKnown||p,v=this.cars.find(v=>!v.active&&!v.owned);if(!v)return false;
  const spots=[];for(const l of g.trafficManager.graph.lanesNear?.(known,260)||g.trafficManager.graph.lanes){for(const t of [.2,.5,.8]){const q={x:l.start.x+(l.end.x-l.start.x)*t,z:l.start.z+(l.end.z-l.start.z)*t,yaw:l.yaw,deck:(l.h0||0)+((l.h1||0)-(l.h0||0))*t},d=distance(q,known);if(Math.abs(q.deck-(known.deck||0))>4&&(known.deck||0)>1||d<55||d>210||distance(q,p)<45||g.pedestrianManager.inView(q)||!fits(q.x,q.z,q.yaw,'car',g.boxes,.43,q.deck)||g.vehicles.some(o=>o.active!==false&&distance(o,q)<9))continue;spots.push({...q,score:Math.abs(d-105)+g.random()*45})}}
  spots.sort((a,b)=>a.score-b.score);const s=spots[0];if(!s)return false;
  Object.assign(v,{active:true,h:s.deck,deck:s.deck,x:s.x,z:s.z,px:s.x,pz:s.z,yaw:s.yaw,pyaw:s.yaw,speed:8,hp:100,crew:this.level>=4?2:1,occupied:true,impact:0,ai:null,knock:null,burnt:false,burn:undefined,wrecked:false,away:0,color:'#e6e9e6'});return true}
 // Two cars across the road ahead of the player, with a gap at the kerb for anyone brave enough.
 roadblock(){const g=this.game,p=g.player,free=this.cars.filter(v=>!v.active&&!v.owned).slice(0,2);if(free.length<2)return false;const dir={x:Math.sin(p.yaw),z:Math.cos(p.yaw)},spot=(g.trafficManager.graph.lanesNear?.(p,420)||g.trafficManager.graph.lanes).filter(l=>l.length>(p.deck>1?10:20)&&Math.abs(((l.h0||0)+(l.h1||0))/2-(p.deck||0))<4).map(l=>{const q={x:l.start.x+(l.end.x-l.start.x)*.5,z:l.start.z+(l.end.z-l.start.z)*.5},dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);return{l,q,d,a:(dx*dir.x+dz*dir.z)/Math.max(1,d),same:l.dx*dir.x+l.dz*dir.z}}).filter(o=>o.d>115&&o.d<215&&o.a>.93&&o.same>.8&&!g.pedestrianManager.inView(o.q)).sort((a,b)=>b.a-a.a)[0];if(!spot)return false;const {l,q}=spot,nx=-l.dz,nz=l.dx,side=l.road.lanes>2?5:Math.min(3,l.road.width*.24),mid={x:q.x-nx*side,z:q.z-nz*side},yaw=l.yaw+Math.PI/2;let n=0;for(const k of [-1,1]){const s={x:mid.x+nx*k*2.75,z:mid.z+nz*k*2.75,yaw:yaw+k*.12,deck:((l.h0||0)+(l.h1||0))/2};if(!fits(s.x,s.z,s.yaw,'car',g.boxes,.43,s.deck)||g.vehicles.some(o=>o.active!==false&&distance(o,s)<4.6))continue;const v=free[n++];Object.assign(v,{active:true,h:s.deck,deck:s.deck,x:s.x,z:s.z,px:s.x,pz:s.z,yaw:s.yaw,pyaw:s.yaw,speed:0,hp:100,crew:1,occupied:true,impact:0,ai:null,knock:null,burnt:false,burn:undefined,wrecked:false,away:0,color:'#e6e9e6',hold:22})}if(n)g.emit('roadblock','');return n>0}
 deploy(v){const g=this.game;let out=0;for(const side of [1,-1]){if(v.crew<=0)break;const e=this.officers.find(e=>!e.active);if(!e)break;const q={x:v.x+Math.cos(v.yaw)*side*1.9,z:v.z-Math.sin(v.yaw)*side*1.9,deck:v.deck||0};if(!fits(q.x,q.z,0,'foot',g.boxes,.43,q.deck)||g.entities.some(o=>o.active&&o.hp>0&&distance(o,q)<.9)||g.vehicles.some(o=>o!==v&&o.active!==false&&bodiesOverlap(q,'foot',o,o.type)))continue;
   e.visit=(e.visit||0)+1;enlist(e,this.level>=4?(out?'armed':'mobile'):this.level>=3?'armed':'patrol',e.id+'#'+e.visit);Object.assign(e,{...q,px:q.x,pz:q.z,yaw:v.yaw,active:true,hp:e.maxHp,state:'CHASE',cool:.9,stun:0,windup:0,path:[],repath:0,speed:0,down:0,fly:null,floor:0,lastSeen:{...(this.alert.lastKnown||{x:v.x,z:v.z})},car:v.id});v.crew--;out++}
  if(v.crew<=0){v.occupied=false;v.speed=0}return out}
 step(dt){const g=this.game,p=g.player,level=this.level,a=this.alert,limit=Math.min(CARS[level],g.quality===0?3:5);
  this.timer-=dt;const lost=gone(g),known=a.lastKnown||p;if(level&&this.timer<=0){this.timer=INTERVAL[level];if(!lost&&this.cars.filter(v=>this.mine(v)).length<limit)this.dispatch()}
  if(!level)this.timer=Math.min(this.timer,1.2);this.blockTimer=(this.blockTimer??14)-dt;if(level>=3&&!lost&&p.vehicle&&!(p.height>(p.deck||0)+3)&&Math.abs(p.speed)>9&&this.blockTimer<=0){this.blockTimer=26-level*3;this.roadblock()}
  const boxed=!p.vehicle||Math.abs(p.speed)<3;
  for(const v of this.cars){if(!v.active||v.owned)continue;const d=distance(v,p),hidden=!g.pedestrianManager.inView(v);
   if(v.wrecked&&v.crew>0){if(d<45)this.deploy(v);if(d>=45||v.crew>0){v.crew=0;v.occupied=false}}
   if(v.crew<=0||v.hp<=0||v.wrecked){v.speed*=Math.exp(-dt*3);if(d>95&&hidden)this.recycle(v);continue}
   v.occupied=true;if(v.hold>0){v.hold-=dt;v.speed=0;if(d<14&&boxed||d>150&&hidden||!level)v.hold=0;else{if(!g.dead&&spots(g,v,'car'))note(g);continue}}const visible=!g.dead&&spots(g,v,'car');
   if(!level){v.away=(v.away||0)+dt;const n=this.awayGoal(v);driveTo(g,v,n,dt,{max:11});if(d>90&&hidden||v.away>45&&hidden)this.recycle(v);continue}
   if(visible)note(g);
   if(d>230&&distance(v,known)>150&&hidden){this.recycle(v);continue}
   if(visible&&boxed&&d<17){v.speed=Math.max(0,v.speed-16*dt);const m=v.speed*dt,q={x:v.x+Math.sin(v.yaw)*m,z:v.z+Math.cos(v.yaw)*m};if(fits(q.x,q.z,v.yaw,'car',g.boxes,.43,v.deck||0)&&!bodiesOverlap({...q,yaw:v.yaw},'car',p,g.activeVehicle()?.type||'foot',.5)&&!g.vehicles.some(o=>o!==v&&o.active!==false&&bodiesOverlap({...q,yaw:v.yaw},'car',o,o.type)))Object.assign(v,q);if(v.speed<1.5)this.deploy(v);continue}
   const lead=visible?clamp(d/28,0,1.1):0;let goal=visible?{x:p.x+Math.sin(p.yaw)*p.speed*lead,z:p.z+Math.cos(p.yaw)*p.speed*lead}:lost?known:guess(g)||known;if(!visible&&goal!==known&&!fits(goal.x,goal.z,0,'foot',g.boxes))goal=known;if(visible&&!fits(goal.x,goal.z,0,'foot',g.boxes))goal=p;
   if(!visible&&distance(v,known)<14)goal=this.awayGoal(v,60);
   driveTo(g,v,goal,dt,{max:SPEED[level],ram:level>=3});
  }
  for(const e of this.officers){if(!e.active)continue;const d=distance(e,p),car=this.cars.find(v=>v.id===e.car);
   if(e.hp<=0){if(e.down<=0&&d>60&&!g.pedestrianManager.inView(e))this.stand(e);continue}
   const far=distance(e,known);if((!level||far>50)&&car?.active&&!car.owned&&car.hp>0&&!car.burnt&&!car.wrecked&&distance(e,car)<4.5){this.stand(e);car.crew++;car.occupied=true;car.away=0;continue}
   if(far>50&&car?.active&&!car.owned&&car.hp>0&&distance(e,car)<40){g.specialActors.pursue(e,car,dt,1.5)}
   if((!level&&d>40||d>110)&&!g.pedestrianManager.inView(e))this.stand(e)}
  this.capture(dt,level)}
 awayGoal(v,range=1e9){const g=this.game,nodes=g.trafficManager.graph.nodesNear?.(v,range>1e8?700:Math.max(400,range*3))||g.trafficManager.graph.nodes;if(!v.goal||distance(v,v.goal)<14||distance(v.goal,v)>range*4){const near=nodes.filter(n=>distance(n,v)>20&&(range>1e8||distance(n,this.alert.lastKnown||v)<range*3));v.goal=near[Math.floor(g.random()*near.length)]||v}return v.goal}
 stand(e){Object.assign(e,{active:false,x:-1000,z:-1000,deck:0,hp:e.maxHp,down:0,windup:0,speed:0})}
 // At low alert the officers restrain rather than shoot. Moving away breaks the hold.
 capture(dt,level){const g=this.game,p=g.player;let held=false;
  // Nobody is pulled out of an armoured hull by hand. It has to be shot to a stop first.
  if(level&&!g.dead&&!(p.vehicle&&ARMOUR.has(g.activeVehicle()?.model))&&(level<=3||p.vehicle)&&(p.height||0)-(p.deck||0)<1.5&&!p.swim){const reach=p.vehicle?3.4:2.1,still=Math.abs(p.speed)<(p.vehicle?1.2:4.5);if(still&&g.clock-(g.street.lastFight??-9)>1.2)held=g.entities.some(e=>e.active&&e.role==='police'&&e.hp>0&&e.stun<=0&&distance(e,p)<reach&&visibleLine(e,p,g.boxes)&&!g.street.gadgets.hidden(e,p))}
  this.arrest=held?this.arrest+dt/(p.vehicle?2.4:1.7):Math.max(0,this.arrest-dt*1.5);if(this.arrest>=1){this.arrest=0;g.street.busted()}}
 reset(){for(const v of this.cars)if(!v.owned&&v.active)this.recycle(v);for(const e of this.officers)this.stand(e);this.arrest=0;this.timer=2}
}
