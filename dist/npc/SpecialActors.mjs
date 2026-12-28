import {moveActor} from '../core/ActorCollision.mjs';
import {bodiesOverlap,distance,actorRadius,clamp,angleDelta,footPathClear,fits,sweepMove,visibleLine} from '../core.mjs';
import {roadRoute} from '../world/RoadGraph.mjs';
import {assignBody} from './ActorProfile.mjs';
import {HAVENS} from '../data/havens.mjs';
import {spots,note,SIGHT} from '../street/Sight.mjs';
import {enlist,POSTS} from '../data/characters.mjs';

const SPECS=[
 {role:'police',weight:78,x:-18,z:114},
 {role:'team',weight:118,x:-112,z:114},
 {role:'guard',weight:105,x:-180,z:200},
 {role:'police',weight:92,x:-335,z:114},
 {role:'team',weight:64,x:-560,z:198},
 {role:'team',weight:138,x:-560,z:14}
];
export class SpecialActors{
 constructor(game,raw){this.game=game;this.timer=0;this.alert={heat:0,level:0,lastReport:-100,lastSeen:-100,lastKnown:null};this.pool=SPECS.map((s,i)=>assignBody({id:'special'+i,kind:'ped',special:true,role:s.role,anchor:{x:s.x,z:s.z},x:-1000,z:-1000,yaw:0,active:false,state:'PATROL',style:i%6,speed:0,cool:0,stun:0,down:0,windup:0,aggro:0,kick:0,path:[],repath:0,node:null,target:null,wait:0},s.weight));
  if(game.config.street){let n=0;this.pool.forEach((e,i)=>enlist(e,e.role==='team'?POSTS.team[n++%POSTS.team.length]:POSTS[e.role],i))}
  const saved=raw&&typeof raw==='object'?raw:{};if(Number.isFinite(saved.heat)){this.alert.heat=clamp(saved.heat,0,game.config.street?150:90);this.alert.level=Math.ceil(this.alert.heat/30);this.alert.lastReport=0;this.alert.lastSeen=0;const p=saved.lastKnown,b=game.config.bounds;this.alert.lastKnown=p&&[p.x,p.z].every(Number.isFinite)&&p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ?{x:p.x,z:p.z}:{x:game.player.x,z:game.player.z}}
  for(const e of this.pool){const old=Array.isArray(saved.actors)&&saved.actors.find(a=>a?.id===e.id);if(old&&Number.isFinite(old.hp)){e.hp=clamp(old.hp,0,e.maxHp);if(!e.hp){e.down=18;e.state='DOWN'}}}
  game.entities=[...game.pedestrianManager.pool,...this.pool];this.update(0,true);
 }
 serialize(){return{heat:this.alert.heat,lastKnown:this.alert.lastKnown,actors:this.pool.map(e=>({id:e.id,hp:e.hp}))}}
 // A captain nearby keeps the rest of the team swinging sooner.
 rally(e){const c=this.game.street?.missions.crew||[];return[...c,...this.pool].some(o=>o!==e&&o.active&&o.hp>0&&o.stats?.aura&&o.aggro>0&&distance(o,e)<o.stats.aura)?1.4:1}
 isNight(){return this.game.time>=19||this.game.time<6}
 inView(e){return this.game.pedestrianManager.inView(e)}
 spawn(e,initial){const g=this.game,nodes=g.pedestrianManager.local?.(g.player)||g.pedestrianManager.nodes,anchor=initial&&(!g.config.regions||g.region?.id==='central')?e.anchor:g.player;
  const P=g.player,candidates=nodes.filter(n=>(initial||Math.abs(n.x-P.x)<110&&Math.abs(n.z-P.z)<110)&&n.links.length&&(!g.config.regions||g.config.regionAt(n.x,n.z)?.id===g.region?.id)&&(g.player.vehicle||distance(n,g.player)>actorRadius(e)+actorRadius(g.player)+.1)&&fits(n.x,n.z,0,'foot',g.boxes,actorRadius(e))&&!g.entities.some(o=>o!==e&&o.active&&distance(n,o)<2)&&!g.vehicles.some(v=>v.active!==false&&distance(n,v)<4)&&(initial||(distance(n,g.player)>35&&distance(n,g.player)<110&&!this.inView(n)))&&!(e.role==='team'&&g.street&&HAVENS.some(h=>Math.abs(h.x-n.x)<32&&Math.abs(h.z-n.z)<32))).sort((a,b)=>Math.abs(distance(a,anchor)-(initial?0:60))-Math.abs(distance(b,anchor)-(initial?0:60)));
  const n=candidates[0];if(!n)return false;Object.assign(e,{x:n.x,z:n.z,px:n.x,pz:n.z,yaw:0,pyaw:0,active:true,node:n.id,target:null,wait:1,path:[],repath:0,speed:0,stun:0,cool:0,windup:0,kick:0,fly:null,floor:0,deck:0});return true;
 }
 // Where the player was last seen there is nobody: look about, then try the corners around it.
 comb(e,at,dt){const g=this.game;if(e.beat&&distance(e.beat.from,at)>5)e.beat=null;if(!e.beat){if(distance(e,at)>2.6)return false;e.beat={from:{x:at.x,z:at.z},to:null,look:1.5,side:e.style%2?1:-1}}
  const b=e.beat;if(b.look>0){b.look-=dt;e.speed=0;e.windup=0;e.yaw+=b.side*2.3*dt;return true}if(!b.to){const near=(g.pedestrianManager.local?.(e)||g.pedestrianManager.nodes).filter(n=>distance(n,at)<42&&distance(n,e)>7&&distance(n,e)<34);b.to=near[Math.floor(g.random()*near.length)]||null;b.left=11;if(!b.to){b.look=1.4;b.side*=-1;return true}}
  b.left-=dt;if(distance(e,b.to)<1.4||b.left<=0){b.to=null;b.look=1.3;b.side*=-1;return true}this.pursue(e,b.to,dt,3);return true}
 // One word when they lose the player, one when they find them again.
 tell(a,lost){const g=this.game;if(!a.level){a.lost=false;return}if(lost===!!a.lost)return;const t=g.clock;if(lost){a.lost=true;a.lostAt=t;g.emit('searching','警方跟丟了，正在搜尋。')}else{a.lost=false;if(t-a.lostAt>.8&&a.lastSeen>=a.lastReport){g.emit('spotted','又被警方看到了！')}}}
 armed(e){if(e.stats)return e.role==='police'?this.alert.level>=3&&!!e.stats.gun:!!e.gun;return e.role==='police'?this.alert.level>=(this.game.config.street?3:2):!!e.gun}
 update(dt,initial=false){const g=this.game,a=this.alert;
  if(g.config.street){if(a.heat>0){const hidden=g.clock-Math.max(a.lastSeen,a.lastReport);this.tell(a,hidden>SIGHT.grace);const need=4+a.level*2.2;a.search=clamp(hidden/need,0,1);if(hidden>need){const chased=a.level;a.heat=0;a.level=0;a.search=0;a.lost=false;if(chased)g.emit('cleared','已甩開警方。')}}else{a.search=0;a.lost=false}}else
  if(a.heat>0&&g.clock-a.lastReport>6&&g.clock-a.lastSeen>10){a.heat=Math.max(0,a.heat-dt*2);const before=a.level;a.level=Math.ceil(a.heat/30);if(before&&!a.level)g.emit('toast','警方搜索結束。')}
  this.timer-=dt;if(this.timer>0&&!initial)return;this.timer=.6;const limit=g.quality===0?4:6;
  for(let i=0;i<this.pool.length;i++){const e=this.pool[i],wanted=i<limit&&(e.role!=='team'||this.isNight()||e.aggro>0),d=distance(e,g.player);
   if(!wanted){if(initial||d>45&&!this.inView(e)){e.active=false;e.x=e.z=-1000}continue}
   if(!e.active){this.spawn(e,initial);continue}
   if(!e.hp&&e.down<=0&&d>90&&!this.inView(e)){e.active=false;e.hp=e.maxHp;e.state='PATROL';e.aggro=0;e.x=e.z=-1000;continue}
   if(e.hp>0&&d>280&&!this.inView(e)){e.active=false;e.x=e.z=-1000;this.spawn(e,false)}
  }
 }
 report(amount,at,force=false){const g=this.game;if(!force&&!g.entities.some(e=>e.active&&e.hp>0&&e.role!=='team'&&distance(e,at)<85&&(e.role==='police'||visibleLine(e,at,g.boxes))))return;
  const a=this.alert,old=a.level;if(g.street){const quiet=g.street.missions.quiet;if(quiet&&!force&&amount<=30&&!a.level)return;amount*=.62;if(quiet)amount=clamp((force?58:45)-a.heat,0,amount)}a.heat=clamp(a.heat+amount,0,g.config.street?150:90);a.level=g.config.street&&a.heat<13?0:Math.ceil(a.heat/30);a.lastReport=g.clock;a.lastKnown={x:at.x,z:at.z};if(a.level!==old)g.emit('toast',!a.level?'':a.level===1?'有人報警，巡邏車正在過來。':'警方追捕：'+a.level+' 級警戒');
 }
 onHurt(e){if(e.role==='guard')e.flee=8;if(this.game.street)this.game.street.lastFight=this.game.clock;if(e.role==='team'){e.aggro=Math.max(e.aggro,18);if(e.mission)for(const o of this.game.street.missions.crew)if(o.active&&o.hp>0)o.aggro=999;e.lastSeen={x:this.game.player.x,z:this.game.player.z};return}this.report(e.role==='police'?65:34,this.game.player,e.role==='police')}
 reset(){Object.assign(this.alert,{heat:0,level:0,lastReport:-100,lastSeen:-100,lastKnown:null});for(const e of this.pool){e.aggro=0;e.windup=0;e.path=[];e.repath=0;e.cool=2;e.state=e.hp?'PATROL':'DOWN'}}
 walk(e,target,dt,speed){const g=this.game;if(!target){e.speed=0;return}const d=distance(e,target);if(d<.2){e.speed=0;return}const dx=(target.x-e.x)/d,dz=(target.z-e.z)/d;e.yaw+=angleDelta(e.yaw,Math.atan2(dx,dz))*Math.min(1,dt*9);let sx=dx*Math.min(d,speed*dt),sz=dz*Math.min(d,speed*dt),q={x:e.x+sx,z:e.z+sz};
  // Walk around a vehicle instead of waiting behind it.
  if(g.vehicles.some(v=>v.active!==false&&distance(q,v)<(v.type==='car'?3.1:1.4)&&(!g.street||bodiesOverlap({...q,bodyWidth:e.bodyWidth,bodyDepth:e.bodyDepth},'foot',v,v.type,.12)))){
   if(!g.street){e.speed=0;return}e.side=e.side||(e.style%2?1:-1);const base=Math.atan2(dx,dz),step=Math.min(speed,3.4)*dt;
   for(const s of [e.side,-e.side])for(const a of [.7,1.25,1.75,2.4]){const w=base+a*s,mx=Math.sin(w)*step,mz=Math.cos(w)*step,k={x:e.x+mx,z:e.z+mz};if(!fits(k.x,k.z,0,'foot',g.boxes,actorRadius(e))||g.vehicles.some(v=>v.active!==false&&distance(k,v)<3.4&&bodiesOverlap({...k,bodyWidth:e.bodyWidth,bodyDepth:e.bodyDepth},'foot',v,v.type,.05)&&distance(k,v)<=distance(e,v)))continue;const m=moveActor(g,e,mx,mz);if(m.distance<step*.3)continue;e.side=s;e.speed=m.distance/dt;return}
   e.speed=0;return}
  if(g.entities.some(o=>o!==e&&o.active&&o.hp>0&&distance(o,q)<.7)){sx=-dz*dt;sz=dx*dt;q={x:e.x+sx,z:e.z+sz};if(g.entities.some(o=>o!==e&&o.active&&o.hp>0&&distance(o,q)<.7)){e.speed=0;return}}
  const moved=moveActor(g,e,sx,sz);e.speed=moved.distance/dt;if(moved.collision){e.path=[];e.repath=.3;e.target=null}
 }
 pursue(e,goal,dt,speed){if(!goal)return;const g=this.game;
  // Someone upstairs, or down again: take the stairs too.
  {const P=g.player,h=goal.deck??(!P.vehicle&&distance(goal,P)<4?P.deck||0:0),way=g.boxes.decks?.way?.(e,goal,h);if(way){if(distance(e,way)<2.2||e.deck>.05){this.walk(e,way,dt,Math.min(speed,4.4));return}goal=way}}
  if(!(e.deck>1)&&!(goal.deck>1)&&footPathClear(e,goal,g.boxes)||e.deck>1&&goal.deck>1&&distance(e,goal)<18){this.walk(e,goal,dt,speed);return}e.repath-=dt;if(e.repath<=0){e.path=roadRoute(e,goal,g.boxes,g.trafficManager.graph);e.repath=1.4}while(e.path.length&&distance(e,e.path[0])<.8)e.path.shift();this.walk(e,e.path[0]||(g.street?goal:undefined),dt,speed)}
 patrol(e,dt){const manager=this.game.pedestrianManager;e.wait=Math.max(0,e.wait-dt);if(e.wait>0){e.speed=0;return}let n=manager.byId.get(e.node);if(!n||distance(n,e)>12){n=[...(manager.local?.(e)||manager.nodes)].sort((a,b)=>distance(a,e)-distance(b,e))[0];e.node=n?.id;e.target=n?.id}if(!n)return;
  if(e.target===null){const links=n.links.filter(l=>!l.cross);if(!links.length){e.wait=1;return}e.target=links[Math.floor(this.game.random()*links.length)].to}
  const goal=manager.byId.get(e.target);if(!goal)return;if(distance(e,goal)<.45){e.node=e.target;e.target=null;e.wait=e.role==='guard'?3:1;return}this.pursue(e,goal,dt,e.role==='guard'?.9:1.25);
 }
 step(e,dt){if(!e.active)return;const g=this.game,p=g.player,d=distance(e,p),st=g.config.street?e.stats:null;e.cool=Math.max(0,e.cool-dt*(st&&e.role==='team'&&e.cool>0?this.rally(e):1));e.stun=Math.max(0,e.stun-dt);e.kick=Math.max(0,e.kick-dt*6);e.aggro=Math.max(0,e.aggro-dt);
  if(e.hp<=0){e.speed=0;e.windup=0;e.down=Math.max(0,e.down-dt);e.state='DOWN';return}if(e.stun>0||g.dead){e.speed=0;e.windup=0;return}
  if(e.role==='guard'&&e.flee>0){e.flee=Math.max(0,e.flee-dt);e.state='RETREAT';const length=Math.max(.1,d);this.walk(e,{x:e.x+(e.x-p.x)/length*5,z:e.z+(e.z-p.z)/length*5},dt,3.2);return}
  const police=e.role==='police',lure=g.street?.gadgets.lured(e,d),visible=!lure&&(police&&g.config.street?spots(g,e,'foot'):d<60&&visibleLine(e,p,g.boxes)&&!g.street?.gadgets.hidden(e,p)),hostile=police?this.alert.level>0:e.mission?(e.leave?false:e.aggro>0||d<17&&visible&&!p.vehicle):e.role==='team'&&(e.aggro>0||this.isNight()&&d<13&&visible);
  if(lure&&(hostile||police||e.role==='team'&&!e.mission)){e.state='SEARCH';e.windup=0;if(distance(e,lure)>3.2)this.pursue(e,lure,dt,3.6);else{e.speed=0;e.yaw=Math.atan2(lure.x-e.x,lure.z-e.z)}return}
  if(!hostile){e.state='PATROL';e.windup=0;if(e.mission&&!e.leave){e.speed=0;return}this.patrol(e,dt);return}if(e.mission)e.aggro=999;
  if(visible){e.lastSeen={x:p.x,z:p.z,deck:p.vehicle?0:p.deck||0};if(police)note(g);else e.aggro=12}
  const goal=visible?p:police&&g.config.street&&this.alert.lastKnown||e.lastSeen||this.alert.lastKnown;e.state=visible?'CHASE':'SEARCH';if(visible)e.beat=null;else if(police&&g.config.street&&goal&&this.comb(e,goal,dt))return;
  if(!goal){this.patrol(e,dt);return}
  const gun=this.armed(e),street=!!g.config.street,ball=st?.ranged==='ball',shoots=gun||ball,late=st?.boss&&e.phase===2,reach=st?shoots?st.reach:2.7:gun?32:2.7,wind=(st?st.wind*(gun||!st.gun?1:.9):gun?.6:.55)*(late?.7:1),rest=(st?st.rest:gun?1.25:1.65)*(late?.7:1),pace=st?st.speed*(late?1.3:1):police?5.1:4.5;
  if(st?.boss&&e.phase===1&&e.hp<e.maxHp*.5){e.phase=2;e.cool=0;e.windup=0;g.emit('whistle','總教頭吹了哨，朝你走過來。')}
  // Stop the car next to them and they go for the windows.
  const beaten=street&&!!p.vehicle&&(ball||Math.abs(p.speed)<3)&&(p.height||0)-(p.deck||0)<1,close=shoots?reach:reach+.7+(p.long?p.long*.6:0),level=shoots||!!p.vehicle||Math.abs((p.height||0)-(e.deck||0))<1.5;
  if(e.windup>0){e.speed=0;e.yaw=Math.atan2(p.x-e.x,p.z-e.z);e.windup-=dt;e.state=gun?'AIM':'SWING';if(e.windup<=0&&visible&&level&&d<=reach&&!p.vehicle&&!g.dead){if(gun)g.getCombat().enemyShot(e);else if(ball)g.street.gadgets.pitch(e,p,st.shot);else g.hurt(st?st.hit:police?10:16);e.cool=rest}else if(e.windup<=0&&gun&&visible&&d<=reach&&p.vehicle){g.getCombat().enemyShot(e);e.cool=rest}else if(e.windup<=0&&street&&visible&&d<=close&&beaten&&!g.dead){if(ball)g.street.gadgets.pitch(e,p,st.shot);else{g.street.mounted.jolt((st?st.hit:police?10:16)*.8,{car:7});g.emit('strike','',{weapon:'bat'});g.street.shake=Math.max(g.street.shake||0,.16)}e.cool=rest}return}
  if(visible&&level&&d<=(p.vehicle?close:reach)&&e.cool<=0&&(gun||!p.vehicle||beaten)&&(!police||this.alert.level>=(street?3:2))){e.yaw=Math.atan2(p.x-e.x,p.z-e.z);e.windup=wind;e.speed=0;e.state=gun?'AIM':'SWING';return}
  if(visible&&ball&&d<6.5){const L=Math.max(.1,d);this.walk(e,{x:e.x+(e.x-p.x)/L*4,z:e.z+(e.z-p.z)/L*4},dt,pace*.8);return}
  if(visible&&level&&d<(st&&shoots?(gun&&street&&p.vehicle&&Math.abs(p.speed)<2?2.9:late?4:st.near):gun?(street&&p.vehicle&&Math.abs(p.speed)<2?2.9:15):police&&street?(p.vehicle?2.9:1.75):police&&this.alert.level===1?5:2.3)){e.speed=0;e.yaw=Math.atan2(p.x-e.x,p.z-e.z);return}
  this.pursue(e,goal,dt,pace);
  // Boxed in with nowhere to step: turn up a little way off, out of sight.
  if(street){e.still=e.speed<.15?(e.still||0)+dt:0;if(e.still>4&&d>9&&(e.still=2)&&!this.inView(e)){const n=(g.pedestrianManager.local?.(e)||g.pedestrianManager.nodes).filter(n=>distance(n,e)<30&&distance(n,e)>2&&distance(n,p)>12&&fits(n.x,n.z,0,'foot',g.boxes,actorRadius(e))&&!g.entities.some(o=>o!==e&&o.active&&distance(o,n)<1.2)&&!g.vehicles.some(v=>v.active!==false&&distance(v,n)<3.2)).sort((a,b)=>distance(a,p)-distance(b,p))[0];if(n)Object.assign(e,{x:n.x,z:n.z,px:n.x,pz:n.z,path:[],repath:0})}}
 }
}
