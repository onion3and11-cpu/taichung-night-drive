import {moveActor} from '../core/ActorCollision.mjs';
import {sidewalkGraph,signalPhase} from '../world/RoadGraph.mjs';
import {assignBody} from './ActorProfile.mjs';
import {settle} from '../data/characters.mjs';
import {PEDESTRIANS} from '../data/traffic.mjs';
import {distance,sweepMove,fits,actorRadius,footPathClear,visibleLine,angleDelta} from '../core.mjs';

export class PedestrianManager{
 constructor(game,random,options={}){this.game=game;this.random=random;this.nodes=sidewalkGraph(game.boxes,options.graph);this.areas=[];this.initial=true;this.timer=0;
  let nextId=Math.max(-1,...this.nodes.map(n=>n.id))+1;for(const route of options.localRoutes||[]){const nodes=route.filter(p=>fits(p.x,p.z,0,'foot',game.boxes)).map(p=>({id:nextId++,...p,road:'forecourt',links:[]}));for(let i=0;i<nodes.length;i++){const a=nodes[i],b=nodes[(i+1)%nodes.length];if(a!==b&&footPathClear(a,b,game.boxes))a.links.push({to:b.id})}let kept=nodes;for(let n=-1;n!==kept.length;){n=kept.length;const ids=new Set(kept.map(q=>q.id));for(const q of kept)q.links=q.links.filter(l=>ids.has(l.to));kept=kept.filter(q=>q.links.length)}this.nodes.push(...kept)}
  this.byId=new Map(this.nodes.map(n=>[n.id,n]));this.pool=Array.from({length:options.poolSize??PEDESTRIANS.poolSize},(_,i)=>({id:'cityPed'+i,kind:'ped',x:-1000,z:-1000,yaw:0,hp:100,active:false,state:'IDLE',cool:0,stun:0,flee:0,wait:0,node:null,target:null,speed:0,elapsed:0,style:i%6}));if(options.bodyProfiles)this.pool.forEach((e,i)=>{e.role='civilian';assignBody(e,[56,72,88,110,135,65,98,122][i%8])});game.entities=this.pool;}
 // Each town brings its own pavements when it is laid out.
 addArea(graph,bounds){const first=Math.max(-1,...this.byId.keys())+1,nodes=sidewalkGraph(this.game.boxes,graph,first);for(const n of nodes)this.byId.set(n.id,n);this.areas.push({bounds,nodes});return nodes.length}
 local(p){if(!this.areas.length)return this.nodes;const hit=this.areas.filter(a=>p.x>a.bounds.minX-130&&p.x<a.bounds.maxX+130&&p.z>a.bounds.minZ-130&&p.z<a.bounds.maxZ+130).flatMap(a=>a.nodes);return p.x>-5500&&p.x<230&&p.z>-1300&&p.z<1050?hit.concat(this.nodes):hit}
 inView(n){const p=this.game.player,d=distance(n,p);return d<95&&Math.abs(angleDelta(this.game.viewYaw??p.yaw,Math.atan2(n.x-p.x,n.z-p.z)))<1.1&&visibleLine(p,n,this.game.boxes)}
 populate(limit,dt){this.timer-=dt;if(this.timer>0)return;this.timer=1.2;const p=this.game.player,initial=this.initial;for(const e of this.pool){if(!e.active)continue;const d=distance(e,p);if(d>245||this.game.config?.street&&d>135&&!this.inView(e)&&!(e.hp<=0&&d<170)){e.active=false;e.x=e.z=-1000}}
  // Redistribute an existing distant actor when the current block becomes empty.
  if(!initial&&this.pool.filter(e=>e.active&&e.hp>0&&distance(e,p)<65).length<Math.min(3,limit)){const far=[...this.pool].filter(e=>e.active&&e.hp>0&&distance(e,p)>115&&!this.inView(e)).sort((a,b)=>distance(b,p)-distance(a,p))[0];if(far){far.active=false;far.x=far.z=-1000}}
  let count=this.pool.filter(e=>e.active).length;const nodes=this.local(p);if(nodes.length)for(const e of this.pool){if(count>=limit)break;if(e.active)continue;let candidates=nodes.filter(n=>{const d=distance(n,p);return n.links.length&&d>(initial?9:22)&&d<(initial?95:125)&&fits(n.x,n.z,0,'foot',this.game.boxes,actorRadius(e))&&(initial||!this.inView(n))&&!this.game.entities.some(o=>o!==e&&o.active&&distance(o,n)<Math.max(5,actorRadius(o)+actorRadius(e)+.1))&&!this.game.vehicles.some(v=>v.active!==false&&distance(v,n)<4)});if(!candidates.length)break;
   const ahead=!initial&&this.game.config?.street&&count%5<3?candidates.filter(n=>distance(n,p)>78&&Math.abs(angleDelta(this.game.viewYaw??p.yaw,Math.atan2(n.x-p.x,n.z-p.z)))<.75):[];if(ahead.length>2)candidates=ahead;else candidates.sort((a,b)=>distance(a,p)-distance(b,p));if(ahead.length>2);else if(initial&&count<3){const plaza=candidates.filter(n=>n.road==='forecourt'&&distance(n,p)<40);if(plaza.length)candidates=plaza}else candidates=candidates.slice(0,Math.min(14,candidates.length));const n=candidates[Math.floor(this.random()*Math.min(initial&&count<3?2:8,candidates.length))];const target=this.byId.get(n.links[0].to);if(this.game.config?.street){e.visit=(e.visit||0)+1;settle(e,e.id+'#'+e.visit,this.game.time>=18||this.game.time<6)}Object.assign(e,{active:true,deck:0,x:n.x,z:n.z,px:n.x,pz:n.z,yaw:Math.atan2(target.x-n.x,target.z-n.z),node:n.id,target:null,state:'IDLE',wait:count<2?.3+count:1+this.random()*2,hp:e.maxHp||100,down:0,stun:0,flee:0,cool:0,elapsed:0,threat:null,speed:0,stuck:0,fly:null,floor:0});count++;if(this.game.config?.street&&count<limit&&this.random()<.34)count+=this.meet(e,n)}
  this.initial=false;
  for(const e of [...this.pool].sort((a,b)=>distance(b,p)-distance(a,p)))if(count>limit&&e.active&&distance(e,p)>45){e.active=false;e.x=e.z=-1000;count--}
 }
 // Two people who know each other stop and talk; both walk on afterwards.
 meet(e,n){const o=this.pool.find(o=>!o.active);if(!o)return 0;const a=this.random()*6.28,g=this.game;for(let i=0;i<6;i++){const s=Math.sin(a+i),c=Math.cos(a+i),q={x:n.x+s*.95,z:n.z+c*.95};if(!fits(q.x,q.z,0,'foot',g.boxes,actorRadius(o))||g.entities.some(k=>k!==o&&k!==e&&k.active&&distance(k,q)<.95)||g.vehicles.some(v=>v.active!==false&&distance(v,q)<3))continue;const wait=14+this.random()*50;o.visit=(o.visit||0)+1;settle(o,o.id+'#'+o.visit,g.time>=18||g.time<6);Object.assign(o,{active:true,deck:0,x:q.x,z:q.z,px:q.x,pz:q.z,yaw:a+i+Math.PI,node:n.id,target:null,state:'TALK',wait,hp:o.maxHp||100,down:0,stun:0,flee:0,cool:0,elapsed:0,threat:null,speed:0,stuck:0,fly:null,floor:0});Object.assign(e,{yaw:a+i,state:'TALK',wait:wait+1.5});return 1}return 0}
 // Fear looks different on different people: some run, some duck, some call it in.
 react(e,dt){if(!e.flee){if(e.react){e.react=null;e.state='IDLE';e.target=null}return false}const t=e.threat||this.game.player,d=distance(e,t);
  if(e.react==='cower'){if(d>20){e.react='flee';return false}e.state='COWER';e.speed=0;return true}
  if(e.react==='film'){if(distance(e,this.game.player)<7){e.react='flee';e.target=null;return false}e.state='FILM';e.speed=0;e.yaw=Math.atan2(t.x-e.x,t.z-e.z);e.call+=dt;if(e.call>3.4&&!e.called){e.called=true;const heat=this.game.specialActors?.alert.level||0;if(heat<2){this.game.specialActors?.report(5,t);this.game.emit('toast',e.person.title+'打電話報警了。')}}return true}return false}
 step(e,dt){if(!e.active)return;const dist=distance(e,this.game.player);e.elapsed+=dt;if(dist>PEDESTRIANS.nearUpdate&&e.elapsed<.18)return;dt=Math.min(e.elapsed,.2);e.elapsed=0;e.wait=Math.max(0,e.wait-dt);e.cool=Math.max(0,e.cool-dt);e.stun=Math.max(0,e.stun-dt);
  if(e.hp<=0){e.state='DOWN';e.speed=0;e.down=Math.max(0,(e.down||0)-dt);if(e.down===0&&dist>65&&!this.inView(e)){e.active=false;e.x=e.z=-1000}return}
  if(e.stun>0){e.speed=0;return}e.flee=Math.max(0,(e.flee||0)-dt);if(e.flee)e.wait=0;
  if(e.person&&this.react(e,dt))return;
  if(e.wait>0){e.speed=0;return}const n=this.byId.get(e.node);if(!n){e.active=false;return}
  if(e.target===null){const links=e.flee?[...n.links].sort((a,b)=>distance(this.byId.get(b.to),e.threat||this.game.player)-distance(this.byId.get(a.to),e.threat||this.game.player)):n.links;const link=links[e.flee?0:Math.floor(this.random()*links.length)];if(!link)return;const target=this.byId.get(link.to);if(!target){e.active=false;return}e.target=link.to;e.cross=link.cross;e.axis=link.axis;e.state=link.cross?'WAIT_CROSSING':e.flee?'FLEE':'WALK';}
  if(e.state==='WAIT_CROSSING'){if(!signalPhase(e.axis,this.game.clock)){e.speed=0;return}const target=this.byId.get(e.target);if(this.game.vehicles.some(v=>v.active!==false&&distance(v,e)<14&&Math.abs(v.speed)>1)){e.speed=0;return}e.state='CROSS_ROAD'}
  const target=this.byId.get(e.target),d=distance(e,target);if(d<.4){e.node=e.target;e.target=null;e.speed=0;if(this.random()<.2){e.state=['IDLE','LOOK_AT_SHOP','TALK'][e.style%3];e.wait=2+this.random()*4}return}
  const dx=(target.x-e.x)/d,dz=(target.z-e.z)/d;e.yaw=Math.atan2(dx,dz);const own=e.person,speed=(e.flee?own?own.flee:3.5:e.state==='CROSS_ROAD'?own?Math.max(1.3,own.walk*1.25):1.7:own?own.walk:PEDESTRIANS.walkSpeed)*(this.game.weather==='rain'?1.2:1);
  if(this.pool.some(o=>o!==e&&o.active&&Math.hypot(o.x-e.x-dx*.8,o.z-e.z-dz*.8)<.65)){
   // Waiting on both sides causes permanent face-to-face gridlock. Pass on the right when safe.
   for(const side of [1,-1]){const sx=-dz*side*1.1*dt,sz=dx*side*1.1*dt,q={x:e.x+sx,z:e.z+sz};if(!fits(q.x,q.z,e.yaw,'foot',this.game.boxes)||this.pool.some(o=>o!==e&&o.active&&distance(o,q)<.7))continue;const moved=moveActor(this.game,e,sx,sz);e.speed=moved.distance/dt;return}
   e.wait=.1;e.speed=0;return;
  }
  // Something stands in the way: walk along it for a moment, then carry on.
  if(e.dodge>0){e.dodge-=dt;const s=e.dodgeSide,m=moveActor(this.game,e,(dx*.35-dz*s)*speed*dt,(dz*.35+dx*s)*speed*dt);e.speed=m.distance/dt;if(m.distance>speed*dt*.3){e.yaw=Math.atan2(dx*.35-dz*s,dz*.35+dx*s);return}e.dodge=0;e.dodgeSide=-s}
  const moved=moveActor(this.game,e,dx*Math.min(d,speed*dt),dz*Math.min(d,speed*dt));e.speed=moved.distance/dt;
  if(moved.collision&&moved.distance<speed*dt*.5&&(e.dodges=(e.dodges||0)+1)<7){e.dodge=.55;e.dodgeSide||=e.style%2?1:-1;return}if(!moved.collision)e.dodges=0;
  if(moved.collision){e.target=null;e.wait=1;e.stuck=(e.stuck||0)+1;if(e.stuck>2&&dist>45){e.active=false;e.x=e.z=-1000}}else e.stuck=0;
 }
}
