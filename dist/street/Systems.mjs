import {Journey} from './Journey.mjs';
import {distance,fits,clamp,angleDelta,bodiesOverlap,sweepMove,visibleLine,clearSight} from '../core.mjs';
import {lift} from '../data/west.mjs';
import {centre} from '../data/hulls.mjs';
import {ITEMS} from '../simulation.mjs';
import {MODELS,modelOf,tuned,trafficModel,paintFor} from './Models.mjs';
import {LastBus} from './LastBus.mjs';
import {Cannon} from './Cannon.mjs';
import {Arsenal,HEAVY} from './Arsenal.mjs';
import {ARMY} from '../data/arms.mjs';
import {Airstair} from './Airstair.mjs';
import {Wake} from './Wake.mjs';
import {Seat} from './Seat.mjs';
import {Unstuck} from './Unstuck.mjs';
import {Pursuit} from './Pursuit.mjs';
import {Missions} from './Missions.mjs';
import {workshopAt} from '../data/workshops.mjs';
import {Gadgets} from './Gadgets.mjs';
import {Growth} from './Growth.mjs';
import {Parked} from './Parked.mjs';
import {Extras} from './Extras.mjs';
import {Craft} from './Craft.mjs';
import {Mounted,shielded,isOpen} from './Mounted.mjs';
import {Depots} from './Depots.mjs';
import {Kerb,gap,pathTo,REACH} from './Kerb.mjs';
import {Debris} from './Debris.mjs';
import {Chopper,HAND} from './Chopper.mjs';
import {Shoulder} from './AirLock.mjs';
import {Business} from './Business.mjs';
import {Bank} from './Bank.mjs';
import {Garage} from './Garage.mjs';
import {Rides} from './Rides.mjs';
import {Counties} from './Counties.mjs';
import {Stores} from './Stores.mjs';
import {launch,flight,bail,launchPlayer} from './Impact.mjs';

const DROPS=['','','','bandage','riceball','drink','cracker','ammoBox','grenade','vest','flashbang','molotov'];
// What taking a vehicle from a camp costs, at the least.
export const CAMP_STARS=4;
// And for how long the camp goes on telling the police where it is, before they have to find it themselves as always.
export const CAMP_ALARM=20;
const HOME={bike0:{x:23,z:144,yaw:0},car0:{x:49,z:145,yaw:-Math.PI/2}};

// Everything that turns the city into an action sandbox. All collections have a fixed size.
export class StreetSystems{
 constructor(game,saved,ride=null){this.game=game;this.lastFight=-10;this.hurtAt=-20;this.drops=Array.from({length:12},()=>({active:false,x:0,z:0,cash:0,life:0}));this.pursuit=new Pursuit(game);this.gadgets=new Gadgets(game);this.craft=new Craft(game);this.chopper=new Chopper(game);this.wake=new Wake(game);this.airstair=new Airstair(game);this.cannon=new Cannon(game);this.arsenal=new Arsenal(game);this.shoulder=new Shoulder(game);this.business=new Business(game,saved?.business);this.garage=new Garage(game);this.growth=new Growth(game,saved?.skills);this.missions=new Missions(game,saved);this.journey=new Journey(game,saved?.journey);this.parked=new Parked(game);this.extras=new Extras(game,saved?.extras);this.debris=new Debris(game);this.kerb=new Kerb(game);this.depots=new Depots(game);this.mounted=new Mounted(game);this.rides=new Rides(game,saved?.rides);this.counties=new Counties(game,saved?.counties);this.lastbus=new LastBus(game,saved?.lastbus);this.stores=game.config.buildings?new Stores(game,saved?.stores,game.config.buildings):null;this.bank=new Bank(game,saved?.bank,game.carried);this.smoke=0;this.honk=0;this.shake=0;this.skid=0;
  for(const v of game.vehicles)this.dress(v);
  this.seat=new Seat(game,this,saved,ride);this.unstuck=new Unstuck(game);
 }
 serialize(){return{bank:this.bank.serialize(),...this.missions.serialize(),...this.seat.serialize(),skills:this.growth.serialize(),extras:this.extras.serialize(),journey:this.journey.serialize(),business:this.business.serialize(),rides:this.rides.serialize(),counties:this.counties.serialize(),lastbus:this.lastbus.serialize(),...(this.stores?{stores:this.stores.serialize()}:{})}}
 dress(v){if(!MODELS[v.model]||MODELS[v.model].type!==v.type)v.model=v.type==='bike'?'scooter':'sedan';if(!v.color)v.color=v.id==='bike0'?'#c2a25e':v.id==='car0'?'#5e8790':paintFor(v.model,this.game.random)}
 // ---- wanted level -------------------------------------------------------------
 setHeat(level,exact=false){const a=this.game.specialActors.alert,p=this.game.player;if(!exact&&a.level>=level)return;a.heat=level?level*30-2:0;a.level=level;a.lastReport=a.lastSeen=this.game.clock;a.lastKnown={x:p.x,z:p.z};this.pursuit.timer=Math.min(this.pursuit.timer,1.2)}
 busted(){const g=this.game,p=g.player;if(g.dead)return;const fine=Math.min(1500,Math.round(p.money*.15)+50);p.money=Math.max(0,p.money-fine);p.armor=0;this.missions.reset('被警方帶走');g.emit('busted','',{fine});g.outcome='busted';g.dead=3;g.reload=0;g.attack=null;p.speed=0}
 afterRescue(){const g=this.game;this.gadgets.reset();this.arsenal.reset();this.pursuit.reset();this.chopper.reset();this.hurtAt=g.clock;g.outcome=null}
 home(v){const g=this.game,h=HOME[v.id];if(!h)return false;const spots=[h];for(let r=3;r<18;r+=2.5)for(let i=0;i<10;i++)spots.push({x:h.x+Math.sin(i*.63)*r,z:h.z+Math.cos(i*.63)*r,yaw:h.yaw});const q=spots.find(q=>fits(q.x,q.z,q.yaw,v.type,g.boxes)&&!g.vehicles.some(o=>o!==v&&o.active!==false&&bodiesOverlap(q,v.type,o,o.type,.3))&&!bodiesOverlap(q,v.type,g.player,'foot',.4));if(!q)return false;Object.assign(v,{...q,px:q.x,pz:q.z,h:0,deck:0,speed:0,hp:100,burnt:false,burn:undefined,knock:null,wrecked:false,brokenReported:false,occupied:false,active:true});return true}
 // Scenery that finished building around someone lets them out again.
 free(dt){const g=this.game,p=g.player;if(p.vehicle||p.vault||p.fly||p.roof||p.chute||p.swim||(p.height||0)>(p.deck||0)+.1||g.metro?.active)return;this.stuck=(this.stuck||0)-dt;if(this.stuck>0)return;this.stuck=.5;if(fits(p.x,p.z,0,'foot',g.boxes,.4,p.deck||0))return;for(let r=.4;r<9;r+=.4)for(let i=0;i<16;i++){const x=p.x+Math.sin(i*.3927)*r,z=p.z+Math.cos(i*.3927)*r;if(fits(x,z,0,'foot',g.boxes,.44)){p.x=p.px=x;p.z=p.pz=z;return}}}
 // ---- carjacking ----------------------------------------------------------------
 prepareEntry(){const g=this.game,p=g.player;if(p.vehicle||g.dead)return;const v=g.vehicles.filter(v=>v.active!==false&&!v.burnt&&v.traffic&&!v.owned&&!v.flat&&!v.display&&Math.abs(v.speed)<12&&gap(p,v)<REACH.foot).sort((a,b)=>gap(p,a)-gap(p,b))[0];if(!v)return;const parked=g.vehicles.some(o=>o!==v&&o.active!==false&&!o.occupied&&!o.traffic&&!o.burnt&&!o.craft&&gap(p,o)<gap(p,v));if(parked)return;v.speed=0;this.jacked=v.wrecked?null:v}
 // Taking something of the garrison's is noticed by everyone at once. One's own, from the garage, is nobody's business.
 // Off the ground of one of the five camps it is four stars at least; fighters and cutters are answered as before. Only the first time: the
 // same one again, or after loading, is no news.
 enlist(v){const g=this.game;if(!v.base||!ARMY.has(v.model))return;v.base=false;this.setHeat(v.depot?CAMP_STARS:2);if(v.depot)this.alarm=CAMP_ALARM;g.emit('toast','你把軍方的'+modelOf(v).name+'開走了，'+(v.depot?'全區都在圍捕。躲開視線才甩得掉。':'警方馬上到。'))}
 // Something on show, within arm's reach.
 get exhibit(){const g=this.game,p=g.player;if(p.vehicle||g.dead||(p.height||0)>1.2)return null;return g.vehicles.find(v=>v.display&&v.active!==false&&!v.burnt&&distance(v,p)<9&&gap(p,v)<2.6)||null}
 about(){const v=this.exhibit;if(!v)return false;this.game.emit('toast',modelOf(v).name+'是展示品，開不走。清泉崗、桃園、高雄、花蓮、澎湖的營區開得到，會被全力追捕；「我的車」裡也買得到，合法。');return true}
 // A wall stops the tank, and that is all it does to it.
 lean(v,heading,speed,dt){const g=this.game,p=g.player,s=Math.sign(p.speed||1),to=this.along(v,Math.sin(heading)*s,Math.cos(heading)*s,speed*dt),slid=!!to;if(to){p.x=to.x;p.z=to.z}if(speed>5&&(v.wallHit||0)<=0){v.wallHit=.6;this.impactFx(p.x+Math.sin(heading)*s*3,p.z+Math.cos(heading)*s*3,speed);this.shake=Math.max(this.shake,.35);g.emit('crash','',{power:speed})}p.speed*=slid?.96:.35;v.slip=0}
 afterEntry(v){const g=this.game;this.enlist(v);g.trafficManager.release(v);v.wrecked=false;v.leave=false;v.turn=null;if(v.police)g.crime(30,g.player);this.parked.taken(v);v.broken=true;v.tipped=0;if(this.jacked===v)g.jackWait=v;this.jacked=null}
 eject(v){const g=this.game,m=g.pedestrianManager,e=m.pool.find(e=>!e.active)||[...m.pool].filter(e=>!m.inView(e)).sort((a,b)=>distance(b,g.player)-distance(a,g.player))[0];if(!e)return;const near=g.boarding?.side||1,q=[near,-near].flatMap(s=>[-2.0,1.6,0].map(k=>({x:v.x+Math.cos(v.yaw)*s*2.1+Math.sin(v.yaw)*k,z:v.z-Math.sin(v.yaw)*s*2.1+Math.cos(v.yaw)*k}))).find(q=>fits(q.x,q.z,0,'foot',g.boxes)&&!g.entities.some(o=>o!==e&&o.active&&o.hp>0&&distance(o,q)<.9)&&!g.vehicles.some(o=>o.active!==false&&bodiesOverlap(q,'foot',o,o.type)));if(!q)return;const node=[...m.nodes].sort((a,b)=>distance(a,q)-distance(b,q))[0];Object.assign(e,{...q,px:q.x,pz:q.z,active:true,hp:e.maxHp,node:node?.id??null,target:node?.id??null,cross:false,state:'FLEE',flee:12,wait:0,stun:.5,down:0,threat:{x:g.player.x,z:g.player.z},speed:0,stuck:0,elapsed:0});e.yaw=Math.atan2(q.x-v.x,q.z-v.z);if(v.type==='car'||g.random()<.8)launch(e,q.x-v.x,q.z-v.z,2.4,2.1,1.5)}
 // ---- collisions -----------------------------------------------------------------
 wall(v,moveYaw,speed,dt){const g=this.game,p=g.player,dx=Math.sin(moveYaw),dz=Math.cos(moveYaw),travel=speed*dt*Math.sign(p.speed||1);let best=null;
  best=this.along(v,dx*Math.sign(travel||1),dz*Math.sign(travel||1),Math.abs(travel));
  // Only the part of the speed that goes into the wall does harm, and only when it is met: pushing on, scraping along or the next
  // piece of the same wall is the same touch. It ends when the car has been clear of it for a moment and some way off.
  const normal=best?speed*Math.sqrt(Math.max(0,1-best.part*best.part)):speed,T=v.touch,nx=best?best.nx:-dx*Math.sign(travel||1),nz=best?best.nz:-dz*Math.sign(travel||1);
  const same=!!T&&nx*T.nx+nz*T.nz>.5&&(g.clock-T.at<.35||(T.far||0)<1.2&&g.clock-T.at<12);v.touch={nx,nz,x:p.x,z:p.z,at:g.clock,far:0};
  if(normal>4&&!same){v.wallHit=.45;const hp0=v.hp;v.hp=Math.max(0,v.hp-(normal-3)*1.05/modelOf(v).tough);v.lastHurt={amount:hp0-v.hp,at:g.clock};if(v.type==='bike'&&normal>11.5&&!g.dead){this.impactFx(p.x+dx,p.z+dz,normal);g.emit('crash','',{power:normal});g.hurt((normal-8)*2.1);if(!g.dead)bail(g,v,best?best.x:-dx*.2,best?best.z:-dz*.2,normal);return}if(normal>9.5)this.mounted.jolt((normal-7.5)*1.5/Math.sqrt(modelOf(v).tough));this.impactFx(p.x+dx*2,p.z+dz*2,normal);g.emit('crash','',{power:normal})}
  // Along the wall the speed that points along it is kept. Head on the car stops, with hardly any bounce: a long one only led into the next hit.
  if(best){p.x=best.x;p.z=best.z;p.speed*=same?Math.exp(-dt*1.2*(1-best.part)):best.part;if(Math.abs(p.speed)>2)this.swing(v,Math.atan2(best.wx*Math.sign(p.speed||1),best.wz*Math.sign(p.speed||1)),dt*clamp((Math.abs(p.speed)-2)/5,.15,1))}
  else p.speed=normal>5?-Math.sign(p.speed||1)*Math.min(1.1,normal*.06):p.speed*.2;v.slip=0}
 // The way on that differs least from the way one was going, found with the body as it stands: works for a railing at any angle.
 // Returns where the car ends up, which way that is, how much of the travel is left, and the side the wall is on.
 along(v,dx,dz,travel){const g=this.game,p=g.player,wedged=!!p.long&&!fits(p.x,p.z,p.yaw,v.type,g.boxes,p.long,p.deck||0),at=(x,z)=>fits(x,z,p.yaw,v.type,g.boxes,wedged?.43:p.long||.43,p.deck||0),go=(a,off)=>{const c=Math.cos(a),s=Math.sin(a),wx=dx*c+dz*s,wz=dz*c-dx*s,side=Math.sign(a)||1,nx=wz*side,nz=-wx*side;return{x:p.x+wx*travel*c+nx*off,z:p.z+wz*travel*c+nz*off,wx,wz,part:c,nx,nz}};let best=null;
  // Up to the wall first, so that what is judged is the wall and not the gap in front of it.
  if(!wedged)for(const k of[.1,.05,.025,.012])if(k<=travel&&at(p.x+dx*k,p.z+dz*k)){p.x+=dx*k;p.z+=dz*k}
  for(const off of[0,travel*.1,travel*.22]){// A long vehicle that is already caught in something goes by its middle until it is free.
   for(const deg of wedged?[0,7,21,45]:[3,7,13,21,32,43,55]){for(const e of this.lean_===-1?[-1,1]:[1,-1]){const q=go(e*deg*Math.PI/180,off);if(at(q.x,q.z)){best=q;this.lean_=e;break}}if(best)break}if(best)break}
  return best}
 // Turn the car towards the way the wall leads. The corner that would dig in is eased off the wall by a few centimetres.
 swing(v,way,dt){const g=this.game,p=g.player,yaw=p.yaw+angleDelta(p.yaw,way)*Math.min(1,dt*6),ok=(x,z)=>fits(x,z,yaw,v.type,g.boxes,p.long||.43,p.deck||0);if(ok(p.x,p.z)){p.yaw=yaw;return}const s=Math.sin(yaw),c=Math.cos(yaw);for(const k of[.02,.05,.1])for(const e of[1,-1])if(ok(p.x+c*e*k,p.z-s*e*k)){p.x+=c*e*k;p.z-=s*e*k;p.yaw=yaw;return}}
 impactFx(x,z,power){const c=this.game.getCombat(),y=(this.game.player.deck>.02?this.game.player.deck:this.game.groundAt?.(x,z)||0)+.7;for(let i=0;i<Math.min(4,1+power/6);i++)c.effect('sparks',{x,y,z},{x:(this.game.random()-.5)*6,y:1+this.game.random()*2,z:(this.game.random()-.5)*6},.4)}
 shove(o,nx,nz,speed,spin=0){const m=modelOf(o).mass;o.knock=o.knock||{x:0,z:0,spin:0};o.knock.x+=nx*speed/m;o.knock.z+=nz*speed/m;o.knock.spin=clamp(o.knock.spin+spin,-3,3)}
 // Crashes disable ordinary cars; only gunfire, fire or a chase target can reach zero.
 crashDamage(o,amount){if(o.driver){this.damageVehicle(o,amount);return}if(o.hp<=8)return;this.damageVehicle(o,Math.min(o.hp*modelOf(o).tough-8*modelOf(o).tough,amount));if(o.hp<=8.5&&(o.traffic||o.police))o.wrecked=true}
 damageVehicle(o,amount){if(o.burnt)return;if(o.id===this.game.player.vehicle)amount*=this.growth.dent;o.hp=Math.max(0,o.hp-amount/tuned(o).tough)}
 contact(v,o,speed,before){const g=this.game,p=g.player;p.x=before.x;p.z=before.z;const d=Math.max(.01,distance(p,o)),nx=(o.x-p.x)/d,nz=(o.z-p.z)/d;
  if(g.vehicleCollision(p,o)){sweepMove(p,-nx*2.4/60,-nz*2.4/60,g.boxes,v.type)}
  const fx=Math.sin(p.yaw)*Math.sign(p.speed||1),fz=Math.cos(p.yaw)*Math.sign(p.speed||1),align=Math.max(0,fx*nx+fz*nz),closing=Math.max(0,speed*align-(Math.sin(o.yaw)*nx+Math.cos(o.yaw)*nz)*o.speed),mv=modelOf(v).mass,mo=modelOf(o).mass;
  if(HEAVY(v)&&!o.craft&&mo<4&&closing>.9&&Math.abs((o.h||0)-(p.height||0))<1){this.arsenal.crush(v,o);return}
  // Leaning on a stopped vehicle slowly rolls it aside, so the player is never boxed in for good.
  if(closing<4){p.speed*=.93;if(closing<.1)return;if(o.traffic&&!o.wrecked){o.speed=0;o.pushed=(o.pushed||0)+1/60;if(o.pushed>.6){o.wrecked=true;o.pushed=0}return}this.shove(o,nx,nz,Math.max(.5,closing*.5)*mv,(fx*nz-fz*nx)*.05);return}
  p.speed*=1-clamp(align*mo/(mv+mo)*1.15,.1,.8);
  const side=fx*nz-fz*nx;this.shove(o,nx,nz,closing*mv/(mv+mo)*1.25*mo,side*closing*.16);if(o.traffic&&closing>5)o.wrecked=true;
  if((o.impact||0)>0)return;o.impact=.4;const hit=Math.max(0,closing-2.5);this.crashDamage(o,hit*(o.driver?3:1.9));v.hp=Math.max(0,v.hp-hit*.42/modelOf(v).tough);if(closing>11)this.mounted.jolt((closing-9)*1.1/Math.sqrt(modelOf(v).tough));this.impactFx((p.x+o.x)/2,(p.z+o.z)/2,closing);this.shake=Math.min(1,closing/18);g.emit('crash','',{power:closing});if(v.type==='bike'&&closing>10.5&&!g.dead){g.hurt((closing-8)*1.5);if(!g.dead)bail(g,v,fx,fz,closing)}
  if(o.crew>0){if(closing>7&&g.clock-(this.rammed??-9)>4){this.rammed=g.clock;g.crime(11,p)}}else if(!o.driver&&!o.burnt&&(o.traffic||o.police)&&closing>8&&g.witness(p)&&g.clock-(this.dented??-9)>2.5){this.dented=g.clock;g.crime(7,p)}}
 // An AI car touched another car or the player's car.
 aiContact(v,o,ram){const g=this.game,p=g.player,mine=o.id===p.vehicle,d=Math.max(.01,distance(v,o)),nx=(o.x-v.x)/d,nz=(o.z-v.z)/d,forward=Math.max(0,Math.sin(v.yaw)*nx+Math.cos(v.yaw)*nz)*Math.abs(v.speed),away=mine?(Math.sin(p.yaw)*nx+Math.cos(p.yaw)*nz)*p.speed:0,closing=Math.max(0,forward-away);
  v.speed*=mine?.35:.55;if(closing<2)return;
  if(mine){if((v.impact||0)>0)return;v.impact=.7;const hit=closing*(ram?.50:.32);this.damageVehicle(o,hit);sweepMove(p,nx*closing*.035,nz*closing*.035,g.boxes,o.type);const spin=(nx*Math.cos(p.yaw)-nz*Math.sin(p.yaw))*-closing*.012,yaw=p.yaw+spin;if(fits(p.x,p.z,yaw,o.type,g.boxes))p.yaw=yaw;p.speed*=.93;g.syncVehicle();if(closing>9)this.mounted.jolt((closing-7)*.8);this.impactFx((v.x+o.x)/2,(v.z+o.z)/2,closing);this.shake=Math.min(1,closing/16);g.emit('crash','',{power:closing})}
  else{this.shove(o,nx,nz,closing*.7,0);if(o.traffic)o.wrecked=true}}
 aiHitsPlayer(v){const g=this.game,p=g.player,s=Math.abs(v.speed);v.speed*=.2;if(s<4||(v.impact||0)>0)return;v.impact=1;const d=Math.max(.1,distance(v,p));sweepMove(p,(p.x-v.x)/d*1.2,(p.z-v.z)/d*1.2,g.boxes);g.hurt(Math.min(34,s*1.9));if(s>6.5&&!g.dead)launchPlayer(g,Math.sin(v.yaw)+(p.x-v.x)/d*.4,Math.cos(v.yaw)+(p.z-v.z)/d*.4,s*.7)}
 // A person struck by the player's vehicle leaves the ground, over the bonnet at speed.
 runOver(e,speed){const p=this.game.player,d=Math.max(.1,distance(e,p)),fx=Math.sin(p.yaw)*Math.sign(p.speed||1),fz=Math.cos(p.yaw)*Math.sign(p.speed||1),sx=(e.x-p.x)/d,sz=(e.z-p.z)/d;if(speed<4.5)return;launch(e,fx+sx*.45,fz+sz*.45,speed*.92,null,e.hp>0?2.3:0);if(e.hp>0)e.stun=Math.max(e.stun,3.4);this.shake=Math.max(this.shake,Math.min(.6,speed/28));this.game.emit('thud','',{power:speed,distance:0})}
 physics(dt){const g=this.game;for(const e of g.entities)if(e.active&&(e.fly||e.floor>0)){flight(g,e,dt);if(e.hp>0)e.stun=Math.max(e.stun||0,.12)}flight(g,g.player,dt);{const v=g.activeVehicle(),T=v?.touch;if(T)T.far=Math.max(T.far||0,Math.abs((g.player.x-T.x)*T.nx+(g.player.z-T.z)*T.nz))}for(const v of g.vehicles){if(v.active===false)continue;if(!v.traffic&&v.id!==g.player.vehicle)v.wallHit=0;v.wallHit=Math.max(0,(v.wallHit||0)-dt);const k=v.knock;if(!k||v.id===g.player.vehicle)continue;const s=Math.hypot(k.x,k.z);if(s<.25){v.knock=null;continue}
   for(const [x,z]of[[k.x*dt,k.z*dt],[k.x*dt,0],[0,k.z*dt]]){const q={x:v.x+x,z:v.z+z,yaw:v.yaw,h:v.h||0};if(!fits(q.x,q.z,v.yaw,v.type,g.boxes,.43,v.deck||0))continue;const o=g.vehicles.find(o=>o!==v&&o.active!==false&&bodiesOverlap(q,v.type,o,o.type)&&distance(q,o)<distance(v,o));if(o){if(o.id!==g.player.vehicle&&s>2.5){this.shove(o,k.x/s,k.z/s,s*.45);if(o.traffic)o.wrecked=true}k.x*=.4;k.z*=.4;break}if(!g.player.vehicle&&bodiesOverlap(q,v.type,g.player,'foot')){k.x*=.2;k.z*=.2;if(s>5)g.hurt(s*1.6);break}v.x=q.x;v.z=q.z;if(v.deck>0)v.h=v.deck=g.boxes.decks?.floor(v.x,v.z,v.deck)||0;break}
   const yaw=v.yaw+(k.spin||0)*dt;if(fits(v.x,v.z,yaw,v.type,g.boxes,.43,v.deck||0))v.yaw=yaw;const f=Math.exp(-dt*2.6);k.x*=f;k.z*=f;k.spin*=f;for(const e of g.entities)if(e.active&&e.hp>0&&s>4&&distance(e,v)<1.9){g.getCombat().damage(e,s*8,{silent:true});launch(e,k.x+(e.x-v.x),k.z+(e.z-v.z),s*.8,null,e.hp>0?2:0)}}}
 // ---- fire -----------------------------------------------------------------------
 fire(dt){const g=this.game,c=g.getCombat();this.smoke-=dt;const puff=this.smoke<=0;if(puff)this.smoke=.13;
  for(const v of g.vehicles){if(v.active===false)continue;if(v.burnt){v.speed=0;if(puff&&distance(v,g.player)<90&&(v.ash=(v.ash||0)+.13)<14)c.effect('smoke',{x:v.x,y:1.2,z:v.z},{x:.3,y:2.1,z:.1},1.1);continue}
   // Knocked about: first a thin white wisp, then black smoke, then fire.
   if(v.hp<=0)v.told=3;else if(v.hp>=60)v.told=0;else if(v.hp<30&&(v.told||0)<2){v.told=2;if(v.id===g.player.vehicle){g.emit('steam','');g.emit('toast','引擎冒黑煙了，再撞下去會起火。')}}else if(v.hp<55&&!v.told){v.told=1;if(v.id===g.player.vehicle)g.emit('steam','')}
   if(v.hp<55&&v.hp>=30&&puff&&!v.craft&&(this.wisp=(this.wisp||0)+1)%3===0&&distance(v,g.player)<60){const e=c.effect('smoke',{x:v.x+Math.sin(v.yaw)*1.7,y:1+(v.h||0),z:v.z+Math.cos(v.yaw)*1.7},{x:0,y:1.1,z:0},.5);e.wide=.4}
   if(v.hp<30&&v.hp>0&&puff&&distance(v,g.player)<90)c.effect('smoke',{x:v.x+Math.sin(v.yaw)*1.5,y:1.1+(v.h||0),z:v.z+Math.cos(v.yaw)*1.5},{x:0,y:1.6,z:0},.8);
   if(v.hp<=0){v.burn=(v.burn??3.6)-dt;if(v.craft&&(v.loose||v.id===g.player.vehicle)){if(puff)c.effect('fire',{x:v.x,y:1.4+(v.h||0),z:v.z},{x:0,y:1.8,z:0},.5);continue}if(puff){c.effect('fire',{x:v.x+Math.sin(v.yaw)*(v.type==='car'?1.4:.3),y:1+(v.h||0),z:v.z+Math.cos(v.yaw)*(v.type==='car'?1.4:.3)},{x:0,y:1.8,z:0},.5)}if(v.burn<=0)this.explode(v)}}}
 explode(v){if(v.burnt)return;const g=this.game;v.burnt=true;v.hp=0;v.speed=0;v.ash=0;v.occupied=false;v.crew=0;v.burntAt=g.clock;this.boom({x:v.x,y:1.1+(v.h||0),z:v.z},{vehicle:v})}
 // One explosion, whatever caused it.
 boom(v,{power=1,vehicle=null,show=false,from=null,size=1,heat=42,spare=null}={}){const g=this.game,c=g.getCombat(),p=g.player,H=v.y;const b=c.effect('blast',{x:v.x,y:H,z:v.z},{x:0,y:1,z:0},.75);b.show=show;b.wide=size;b.wreck=!!vehicle;for(let i=0;i<5;i++)c.effect('sparks',{x:v.x,y:.3+H,z:v.z},{x:(g.random()-.5)*14,y:3+g.random()*4,z:(g.random()-.5)*14},.8);
  const d=Math.hypot(p.x-v.x,p.z-v.z,((g.groundAt?.(p.x,p.z)||0)+(p.height||0)+1-H)*1.2);if(vehicle&&p.vehicle===vehicle.id){p.vehicle=null;p.inv=0;p.armor=0;g.hurt(999)}else if(d<7.5*size){p.inv=0;if(p.vehicle)this.mounted.jolt(95*(1-d/8.5),{bare:.6,car:(vehicle?45:80)*(1-d/9)*power});else g.hurt(95*(1-d/8.5));if(!p.vehicle&&!g.dead&&d<6)launchPlayer(g,p.x-v.x,p.z-v.z,10*(1-d/9))}
  for(const e of g.entities)if(e.active&&e.hp>0&&distance(e,v)<7*size){const k=1-distance(e,v)/(9*size);if(Math.abs((g.groundAt?.(e.x,e.z)||0)+(e.deck||0)+1-H)>4.5)continue;c.damage(e,190*k*power,{silent:!from||!!e.special&&e.role!=='team'});launch(e,e.x-v.x,e.z-v.z,9*k+2,5.5*k+1.5,e.hp>0?2.4:0)}
  // Heights are compared as they are in the world, with the land under each: what bursts in the street does not reach what flies over it.
  const land=lift(v.x,v.z),up=o=>(g.groundAt?.(o.x,o.z)||0)+(o.h||0)+(o.craft?centre(o):1)+lift(o.x,o.z)-land-H;
  for(const o of [...g.vehicles])if(o!==vehicle&&o!==spare&&o.active!==false&&!o.burnt&&distance(o,v)<6.5*size&&Math.abs(up(o))<(o.craft&&(o.h||0)>2?4.5*size:6)){const k=Math.max(.1,distance(o,v));if(o.id!==p.vehicle){this.shove(o,(o.x-v.x)/k,(o.z-v.z)/k,7,(g.random()-.5)*2);this.damageVehicle(o,from?60+60*Math.max(0,1-k/5)*power:60);if(o.traffic)o.wrecked=true}}
  {const o=this.chopper?.v,d=o?.active&&from&&o!==spare?Math.hypot(o.x-v.x,up(o),o.z-v.z):99;if(d<9&&clearSight({x:v.x,y:H+.4,z:v.z},{x:o.x,y:H+up(o),z:o.z},g.boxes,true)){this.chopper.hit((120+220*(1-d/9))*power);c.hitUntil=g.clock+.25;c.hitDown=o.hp<=0;c.message(c.report(o))}}if(from)g.specialActors?.report(heat,p);
  this.shake=d<60?Math.max(this.shake,1-d/60):this.shake;c.alarm(v,45);if(H<4)this.debris?.blast(v,5.5);g.emit('explosion','',{distance:d})}
 // Vehicles return to their fixed pools once the player has clearly moved on.
 recycle(){const g=this.game,p=g.player;for(const v of g.vehicles){if(v.active===false||v.id===p.vehicle)continue;const d=distance(v,p),gone=(d>120||d>45&&v.id.startsWith('cityTraffic')&&!v.owned&&(v.wrecked||v.burnt)&&(v.idle=(v.idle||0)+1.5)>25)&&!g.pedestrianManager.inView(v);if(!gone)continue;
   if(HOME[v.id]){if((v.burnt||v.flat)&&g.clock-(v.burntAt||0)>25){v.flat=false;this.home(v)}continue}
   if(v.id.startsWith('cityTraffic')&&(v.owned||v.wrecked||v.burnt)){g.trafficManager.release(v);Object.assign(v,{owned:false,traffic:true,active:false,occupied:false,wrecked:false,burnt:false,burn:undefined,knock:null,slip:0,hp:100,brokenReported:false,x:-1000,z:-1000,h:0,deck:0,speed:0,turn:null,state:'drive',lane:null,idle:0})}
   else if(v.parked){if(v.owned||v.burnt||v.wrecked)this.parked.stow(v)}
   else if(v.kerb)this.kerb.stow(v);
   else if(v.depot){if(v.owned||v.burnt||v.wrecked)this.depots.stow(v)}
   else if(v.police&&v.owned){v.owned=false;this.pursuit.recycle(v)}
   else if(v.story&&v.owned&&!Object.values(this.missions.active?.cars||{}).includes(v))this.missions.stow(v);
   else if(v.burnt&&!v.story&&!v.police&&v.owned){v.burnt=false;v.burn=undefined;v.hp=100;v.brokenReported=false}}}
 // ---- drive-by, horn, pickups --------------------------------------------------------
 bullet(v,damage,hand=false){if(v===this.chopper.v){this.chopper.hit(damage,hand?HAND:undefined);return}this.damageVehicle(v,damage*.42);if(v.crew>0)this.game.crime(14,this.game.player)}
 horn(){const g=this.game,p=g.player;if(!p.vehicle||this.honk>0)return;this.honk=.5;g.emit('horn','');for(const e of g.pedestrianManager.pool)if(e.active&&e.hp>0&&distance(e,p)<16){e.flee=Math.max(e.flee||0,1.6);e.threat={x:p.x,z:p.z};e.wait=0}}
 drop(e){const s=this.drops.find(d=>!d.active);if(!s||!fits(e.x,e.z,0,'foot',this.game.boxes))return;Object.assign(s,{active:true,x:e.x,z:e.z,cash:20+Math.floor(this.game.random()*9)*10+(e.boss?800:0),item:e.boss?'medkit':DROPS[Math.floor(this.game.random()*DROPS.length)],life:60})}
 respray(){const g=this.game,p=g.player,v=g.activeVehicle();if(!v||v.craft||!workshopAt(p))return false;if(Math.abs(p.speed)>3)return false;const a=g.specialActors.alert,level=a.level;if(!level&&v.hp>=99)return false;const cost=level?200*level:80;if(level&&g.entities.concat(g.vehicles).some(e=>e.active&&(e.role==='police'&&e.hp>0||e.crew>0)&&distance(e,p)<45&&visibleLine(e,p,g.boxes))){g.emit('toast','警方還看得到你，先離開他們的視線。');return true}if(p.money<cost){g.emit('toast','需要 NT$'+cost+'。');return true}p.money-=cost;v.hp=100;v.brokenReported=false;v.burn=undefined;if(level){v.color=v.model==='taxi'||v.model==='cruiser'?v.color:paintFor('sedan',g.random);g.specialActors.reset()}g.emit('toast',level?'換色完成，警方認不出你了。-NT$'+cost:'修好了。-NT$'+cost);g.emit('save','');return true}
 // Stopped in the bay of a workshop, in something with wheels: one press opens the counter, whatever else is waiting here.
 bay(){const g=this.game,p=g.player,v=g.activeVehicle();return v&&!v.craft&&!g.dead&&!g.boarding&&Math.abs(p.speed)<=3?workshopAt(p):null}
 garagePrompt(){const g=this.game,q=this.bay();if(!q)return null;const l=g.specialActors.alert.level,o=this.errands();return'改裝廠：'+(l?'換色甩掉警方':'修理、改裝、烤漆')+(o.length?'，或'+o[0].label:'')}
 // What else the same press used to do in this spot, now as choices on the counter: a job, a retry, a fare.
 errands(){const g=this.game,m=this.missions,out=[];if(g.specialActors.alert.level)return out;const a=m.prompt();if(this.lastbus.prompt()&&!/開計程車來/.test(this.lastbus.prompt()))out.push({id:'lastbus',label:this.lastbus.prompt()});if(a&&!/甩開/.test(a))out.push({id:'mission',label:a});return out}
 errand(id){const o=this.errands().find(o=>o.id===id);if(!o)return false;return id==='lastbus'?this.lastbus.interact():this.missions.interact()}
 get stamps(){const all=this.game.landmarks.filter(l=>l.city||l.id==='station');return{all,got:all.filter(l=>this.game.player.visited.includes(l.name)).length}}
 stamp(l){if(l.kind==='sight'){this.journey.stamp(l);return}const s=this.stamps;if(!l.city&&l.id!=='station')return;if(s.got===s.all.length){this.game.player.money+=3000;this.game.emit('mission-pass','',{title:'走遍臺中',reward:3000,note:s.all.length+' 個城市印記全部到手'})}else this.game.emit('cash','城市印記 '+s.got+' / '+s.all.length+' · +NT$200')}
 prompt(){if(this.stores?.room)return this.stores.prompt();return this.garagePrompt()||this.counties.prompt()||this.lastbus.prompt()||this.missions.prompt()||(this.exhibit?modelOf(this.exhibit).name+'（展示品）· 哪裡開得到':null)||this.business.prompt()||this.stores?.prompt()||this.bank.prompt()||null}
 workshop(){if(!this.bay())return false;this.game.emit('garage-menu','');return true}
 interact(){if(this.stores?.room)return this.stores.interact();return this.workshop()||this.counties.interact()||this.lastbus.interact()||this.missions.interact()||this.about()||this.business.interact()||!!this.stores?.interact()||this.bank.interact()}
 step(dt,input={}){const g=this.game,p=g.player;this.honk=Math.max(0,this.honk-dt);this.shake=Math.max(0,this.shake-dt*1.9);this.journey.step(dt);this.stores?.step(dt);this.bank.step();
  if(g.dead&&!p.vehicle&&!p.fly&&!(p.floor>0)&&!p.laid&&!p.roof&&!p.swim&&!p.chute){p.laid=true;launch(p,-Math.sin(p.yaw),-Math.cos(p.yaw),1.4,1.6,99)}else if(!g.dead)p.laid=false;this.physics(dt);this.fire(dt);this.parked.step(dt);this.depots.step(dt);this.airstair.step(dt);this.arsenal.step(dt);if(!g.dead)this.extras.step(dt);if(g.boarding&&(g.boarding.t+=dt)>g.boarding.dur)g.boarding=null;if(g.dead&&g.boarding)g.endBoarding();this.gadgets.step(dt);this.rides.step(dt);this.counties.step(dt);this.lastbus.step(dt);this.debris.step(dt);this.growth.step(dt);this.craft.step(dt);this.free(dt);if(!g.dead){this.pursuit.step(dt);this.chopper.step(dt);this.business.step(dt);this.missions.step(dt)}else for(const v of this.pursuit.cars)v.speed=0;
  if(this.alarm>0){const a=g.specialActors.alert;this.alarm=a.level?this.alarm-dt:0;if(this.alarm>0){a.lastReport=g.clock;a.lastKnown={x:p.x,z:p.z,deck:p.deck||0}}}
  this.unstuck.step(dt,input);const v=g.activeVehicle();this.mounted.step(dt,input);this.shoulder.step(dt);this.skid=v&&v.type==='car'&&Math.abs(v.slip||0)>.16&&Math.abs(p.speed)>6?Math.min(1,Math.abs(v.slip)*2):0;
  const rest=this.growth.regen;if(p.hp<rest&&!g.dead&&g.clock-this.hurtAt>9)p.hp=Math.min(rest,p.hp+dt*4);
  for(const d of this.drops){if(!d.active)continue;d.life-=dt;if(d.life<=0)d.active=false;else if(distance(d,p)<(p.vehicle?2.4:1.5)&&!g.dead){d.active=false;p.money+=d.cash;const got=d.item&&g.bag?.add(d.item);g.emit('cash','+NT$'+d.cash+(got?'　'+ITEMS[d.item].name:''))}}
  if(this.waypoint&&!this.waypoint.duo&&(distance(p,this.waypoint)<11||g.region?.id!=='central')){this.waypoint=null;g.emit('checkpoint','');g.emit('toast','到了。')}this.sweep=(this.sweep||0)-dt;if(this.sweep<=0){this.sweep=1.5;this.recycle()}
 }
}
