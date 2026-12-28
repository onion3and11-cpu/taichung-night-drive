import {ROAD_GRAPH,signalPhase} from '../world/RoadGraph.mjs';
import {zoneAt} from '../data/zones.mjs';
import {TRAFFIC} from '../data/traffic.mjs';
import {distance,clamp,angleDelta,fits,bodiesOverlap} from '../core.mjs';
import {trafficModel,paintFor,MODELS} from '../street/Models.mjs';
import {islandReady} from '../art/Taiwan.mjs';

function quadratic(a,b,c,t){const u=1-t;return{x:u*u*a.x+2*u*t*b.x+t*t*c.x,z:u*u*a.z+2*u*t*b.z+t*t*c.z}}
export class TrafficManager{
 constructor(game,random,options={}){this.game=game;this.graph=options.graph||ROAD_GRAPH;this.closedLoop=!!options.closedLoop;this.random=random;this.reservations=new Map();this.populationTimer=0;this.pool=Array.from({length:options.poolSize??TRAFFIC.poolSize},(_,i)=>{const id='cityTraffic'+i,saved=game.vehicles.find(v=>v.id===id);if(saved)return Object.assign(saved,{active:true});const v={id,type:i%5===0?'bike':'car',x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:false,traffic:true,active:false,occupied:false,impact:0,lane:null,progress:0,state:'drive',blocked:0};game.vehicles.push(v);return v})}
 setPopulation(limit,dt){this.populationTimer-=dt;if(this.populationTimer>0)return;this.populationTimer=1;const player=this.game.player;
  for(const v of this.pool){if(v.owned||v.occupied)continue;if(v.active&&distance(v,player)>TRAFFIC.recycleDistance){v.active=false;this.release(v);v.x=v.z=-1000;v.speed=0}}
  let count=this.pool.filter(v=>v.active&&!v.owned).length;
  for(const v of this.pool){if(count>=limit)break;if(v.active||v.owned)continue;const candidates=(this.graph.lanesNear?.(player,235)||this.graph.lanes).filter(l=>{if(this.closedLoop&&(this.graph.nodes[l.from].out.length<2||this.graph.nodes[l.to].out.length<2))return false;const mid={x:(l.start.x+l.end.x)/2,z:(l.start.z+l.end.z)/2},d=distance(mid,player);return d>TRAFFIC.safeSpawnDistance&&d<230&&this.random()<(this.game.zoneAt(mid.x,mid.z).trafficDensity??.65)});if(!candidates.length)break;const lane=candidates[Math.floor(this.random()*candidates.length)],t=.15+this.random()*.55,h=(lane.h0||0)+((lane.h1||0)-(lane.h0||0))*t,p={x:lane.start.x+(lane.end.x-lane.start.x)*t,z:lane.start.z+(lane.end.z-lane.start.z)*t,h,deck:h};if(this.game.vehicles.some(o=>o!==v&&o.active!==false&&distance(p,o)<12&&Math.abs((o.h||0)-h)<3))continue;Object.assign(v,{...p,yaw:lane.yaw,speed:0,lane:lane.id,progress:t*lane.length,state:'drive',active:true,hp:100,blocked:0,turn:null});if(this.game.config?.street){v.model=trafficModel(v.type,this.random,this.game.zoneAt(v.x,v.z).wild||v.x<-2200&&v.x>-5400&&Math.abs(v.z)<1200,islandReady());if(lane.road.freeway&&v.model==='bicycle')v.model='scooter';v.long=MODELS[v.model].long;v.color=paintFor(v.model,this.random);v.wrecked=v.burnt=false;v.burn=undefined;v.px=v.x;v.pz=v.z}count++;}
  if(count>limit)for(const v of [...this.pool].sort((a,b)=>distance(b,player)-distance(a,player))){if(count<=limit)break;if(v.active&&!v.owned&&distance(v,player)>80){v.active=false;this.release(v);v.x=v.z=-1000;count--}}
 }
 // Too close to go on? Whatever is already being left behind does not hold a car back, nor does one that runs alongside in its own lane.
 meets(v,o,before){const d=distance(v,o);if(d>=(o===this.game.player||o.kind==='ped'?2.8:v.type==='bike'&&o.type==='bike'?2.1:3.9))return false;if(d>distance(before,o)+1e-5)return false;if(o.kind==='ped'||o===this.game.player||!o.type)return true;
  const s=Math.sin(v.yaw),c=Math.cos(v.yaw),side=Math.abs((o.x-v.x)*c-(o.z-v.z)*s);return!(v.state==='drive'&&side>2.45&&Math.abs(angleDelta(v.yaw,o.yaw||0))<.45&&!bodiesOverlap(v,v.type,o,o.type,.12))}
 release(v){for(const [id,owner]of this.reservations)if(owner===v.id)this.reservations.delete(id)}
 nextLane(v,lane){const node=this.graph.nodes[lane.to],all=node.out.map(id=>this.graph.lanes[id]).filter(l=>!this.closedLoop||this.graph.nodes[l.to].out.length>1),nonReverse=all.filter(l=>l.to!==lane.from);return(nonReverse.length?nonReverse:all)[Math.floor(this.random()*(nonReverse.length||all.length))]}
 step(dt){const p=this.game.player,game=this.game;
  for(const v of this.pool){v.impact=Math.max(0,(v.impact||0)-dt);if(v.owned||v.occupied){this.release(v);continue}if(!v.active||v.hp<=0||v.wrecked){this.release(v);v.speed=0;continue;}
   const lane=this.graph.lanes[v.lane];if(!lane)continue;const far=distance(v,p)>170;v.elapsed=(v.elapsed||0)+dt;if(far&&v.elapsed<.09)continue;const step=Math.min(v.elapsed,.1);v.elapsed=0;
   let speed=(lane.road.speed||26)/3.6*(game.config?.street?1.35:1)*(v.long?.85:1);if(v.model==='bicycle')speed=Math.min(speed,5.2);const remaining=lane.length-v.progress;
   const free=this.graph.nodes[lane.to].signal===false;if(v.state==='drive'&&remaining<20&&lane.next===undefined){const green=free||signalPhase(lane.road.axis,game.clock),busy=this.reservations.has(lane.to)&&this.reservations.get(lane.to)!==v.id;if(!green||busy)speed=Math.min(speed,Math.sqrt(Math.max(0,remaining-.8)*2*TRAFFIC.braking));}
   const forward={x:Math.sin(v.yaw),z:Math.cos(v.yaw)};const obstacles=game.vehicles.filter(o=>o!==v&&o.active!==false&&Math.abs((o.h||0)-(v.h||0))<2.5&&Math.abs(o.x-v.x)<90&&Math.abs(o.z-v.z)<90).concat(!p.vehicle&&Math.abs((p.height||0)-(v.h||0))<2.5?[p]:[],v.deck>1?[]:game.entities.filter(e=>e.active!==false&&e.hp>0&&e.state==='CROSS_ROAD'));
   let gap=Infinity;for(const o of obstacles){const dx=o.x-v.x,dz=o.z-v.z,along=dx*forward.x+dz*forward.z,side=Math.abs(dx*forward.z-dz*forward.x);if(along>0&&side<2.4)gap=Math.min(gap,along-(o.long?o.long-1.2:0)-(v.long?v.long-1.2:0))}speed=Math.min(speed,Math.sqrt(Math.max(0,gap-TRAFFIC.minGap)*2*TRAFFIC.braking));
   v.speed=Math.max(0,v.speed+clamp(speed-v.speed,-TRAFFIC.braking*step,TRAFFIC.acceleration*step));if(gap<TRAFFIC.minGap+.2)v.speed=0;
   const before={x:v.x,z:v.z,h:v.h,deck:v.deck,yaw:v.yaw,lane:v.lane,progress:v.progress,state:v.state,turn:v.turn?{...v.turn}:null};
   if(v.state==='turn'){
    v.turn.t=Math.min(1,v.turn.t+v.speed*step/v.turn.length);const pos=quadratic(v.turn.a,v.turn.b,v.turn.c,v.turn.t),ahead=quadratic(v.turn.a,v.turn.b,v.turn.c,Math.min(1,v.turn.t+.02));v.x=pos.x;v.z=pos.z;v.h=v.deck=game.boxes.decks?.floor(v.x,v.z,v.deck||0,1)||0;if(distance(pos,ahead)>.001)v.yaw+=angleDelta(v.yaw,Math.atan2(ahead.x-pos.x,ahead.z-pos.z))*Math.min(1,step*10);
    if(v.turn.t>=1){v.lane=v.turn.next;v.progress=0;v.state='drive';v.yaw=this.graph.lanes[v.lane].yaw;v.turn=null;this.release(v)}
   }else{
    v.progress+=v.speed*step;let on=lane;if(v.progress>=lane.length&&lane.next!==undefined){v.progress-=lane.length;on=this.graph.lanes[lane.next];v.lane=on.id}v.progress=Math.min(on.length,v.progress);v.x=on.start.x+on.dx*v.progress;v.z=on.start.z+on.dz*v.progress;v.h=v.deck=(on.h0||0)+((on.h1||0)-(on.h0||0))*v.progress/on.length;v.yaw=lane.road.path?v.yaw+angleDelta(v.yaw,on.yaw)*Math.min(1,step*7):on.yaw;
    if(on===lane&&lane.next===undefined&&lane.length-v.progress<.85&&(free||signalPhase(lane.road.axis,game.clock))&&(!this.reservations.has(lane.to)||this.reservations.get(lane.to)===v.id)){
     const next=this.nextLane(v,lane);if(next){const node=this.graph.nodes[lane.to];this.reservations.set(lane.to,v.id);v.turn={a:{x:v.x,z:v.z},b:Math.abs(angleDelta(lane.yaw,next.yaw))<.5?{x:(v.x+next.start.x)/2,z:(v.z+next.start.z)/2}:{x:node.x,z:node.z},c:next.start,next:next.id,t:0,length:Math.max(5,distance(v,node)+distance(node,next.start))};v.state='turn'}
    }
   }
   if(!fits(v.x,v.z,v.yaw,v.type,game.boxes,.43,v.deck||0)||obstacles.some(o=>this.meets(v,o,before))){this.release(v);Object.assign(v,before,{speed:0});if(v.state==='turn')this.reservations.set(lane.to,v.id)}
   v.blocked=v.speed<.08?v.blocked+step:0;if(v.blocked>35&&distance(v,p)>90||game.config?.street&&v.blocked>13&&distance(v,p)>28&&!game.pedestrianManager?.inView(v)){v.blocked=0;v.active=false;v.x=v.z=-1000;this.release(v)}
  }
 }
}
