import {shoulder,distance,clamp,angleDelta,fits,bodiesOverlap,segmentCandidates,segmentHitsBox} from '../core.mjs';
import {roadRoute} from '../world/RoadGraph.mjs';
import {modelOf} from './Models.mjs';

// Wide-body line test: a car needs more clearance than the pedestrian route finder.
export function carClear(a,b,boxes){for(const o of segmentCandidates(a,b,boxes,1.2))if(o.solid!==false&&segmentHitsBox(a,b,o,1.2))return false;return true}

// One controller for patrol cars, story cars and rivals. It obeys the same colliders as the player.
export function driveTo(game,v,goal,dt,{max=18,ram=false,stopAt=0}={}){
 const ai=v.ai||(v.ai={path:[],repath:0,stuck:0,reverse:0});ai.repath-=dt;
 const knocked=v.knock&&Math.hypot(v.knock.x,v.knock.z)>2;if(knocked||v.hp<=0){v.speed*=Math.exp(-dt*3);return}
 let target=goal;const d=distance(v,goal);
 // The height is always told: near the foot of a ramp the slope itself must not count as a wall.
 const high=v.deck||0;if(!(d<70&&!(v.deck>1)&&!(goal.deck>1)&&carClear(v,goal,game.boxes))){
  if(ai.repath<=0){ai.path=roadRoute(v,goal,game.boxes,game.trafficManager.graph);ai.repath=1.1+game.random()*.5}
  while(ai.path.length>1&&distance(v,ai.path[0])<7.5)ai.path.shift();target=ai.path[0]||goal;
 }else ai.path=[];
 const model=modelOf(v),turnRate=model.steer*1.45,delta=angleDelta(v.yaw,Math.atan2(target.x-v.x,target.z-v.z)),td=distance(v,target);
 let desired=max*clamp(1.08-Math.abs(delta)/1.25,.2,1);
 // Slow for the junction when the following leg turns sharply.
 if(ai.path.length>1){const n=ai.path[1],bend=Math.abs(angleDelta(Math.atan2(target.x-v.x,target.z-v.z),Math.atan2(n.x-target.x,n.z-target.z)));if(bend>.6)desired=Math.min(desired,Math.sqrt(64+2*9*Math.max(0,td-7)))}
 if(stopAt&&d<stopAt)desired=0;
 if(ai.reverse>0){ai.reverse-=dt;desired=-5}
 v.speed+=clamp(desired-v.speed,-model.brake*1.2*dt,model.accel*1.15*dt);
 const grip=clamp(Math.abs(v.speed)/5,0,1),yaw=v.yaw+clamp(ai.reverse>0?-delta:delta,-turnRate*dt*1.0,turnRate*dt)*grip;if(fits(v.x,v.z,yaw,v.type,game.boxes,.43,high))v.yaw=yaw;else shoulder(v,yaw,v.type,game.boxes,high,dt);
 const dx=Math.sin(v.yaw)*v.speed*dt,dz=Math.cos(v.yaw)*v.speed*dt;let moved=false;
 for(const [mx,mz]of[[dx,dz],[dx,0],[0,dz]]){if(!mx&&!mz||!fits(v.x+mx,v.z+mz,v.yaw,v.type,game.boxes,.43,high))continue;const q={x:v.x+mx,z:v.z+mz,yaw:v.yaw,h:v.h||0};
  const hit=game.vehicles.find(o=>o!==v&&o.active!==false&&bodiesOverlap(q,v.type,o,o.type)&&distance(q,o)<distance(v,o));
  if(hit){game.street.aiContact(v,hit,ram);break}
  const p=game.player;if(!p.vehicle&&!game.dead&&bodiesOverlap(q,v.type,p,'foot')&&distance(q,p)<distance(v,p)){game.street.aiHitsPlayer(v);break}
  v.x=q.x;v.z=q.z;if(game.boxes.decks)v.h=v.deck=game.boxes.decks.floor(v.x,v.z,v.deck||0);moved=true;break}
 if(!moved)v.speed*=.35;
 if(desired!==0&&Math.abs(v.speed)<1.2){ai.stuck+=dt;if(ai.stuck>1.1){ai.stuck=0;ai.reverse=ai.reverse>0?0:1.15;ai.repath=0}}else if(ai.reverse<=0)ai.stuck=Math.max(0,ai.stuck-dt*2);
}
