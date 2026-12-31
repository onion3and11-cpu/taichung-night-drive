import {actorRadius,bodiesOverlap,clearance,distance,fits,sweepMove,deckOf,onSteps} from '../core.mjs';

const body={x:0,z:0,yaw:0,bodyWidth:1,bodyDepth:1};
// One body envelope for spawning, walking and crowd avoidance, including large NPCs.
export function actorSpace(game,actor,q,from=actor){const r0=actorRadius(actor),x=q.x,z=q.z;
 if(!fits(x,z,actor.yaw||0,'foot',game.boxes,r0,deckOf(actor)))return false;
 const height=actor.height??actor.deck??0;
 body.x=x;body.z=z;body.yaw=actor.yaw||0;body.bodyWidth=actor.bodyWidth;body.bodyDepth=actor.bodyDepth;
 for(const v of game.vehicles){if(v.active===false||Math.abs(v.x-x)>6.1||Math.abs(v.z-z)>6.1||Math.abs((v.h||0)-height)>2.4)continue;if(bodiesOverlap(body,'foot',v,v.type,.04)&&(actor===game.player?clearance(body,'foot',v,v.type)<clearance(from,'foot',v,v.type)-1e-6:distance(body,v)<=distance(from,v)+1e-6)&&!onSteps(body,v,game.boxes,actor.deck||0))return false}
 const meets=e=>{if(e===actor||e.id===actor.id||Math.abs((e.height??e.deck??0)-height)>2.4||e.active===false||e.hp<=0)return false;const dx=e.x-x,dz=e.z-z;if(dx>2.5||dx<-2.5||dz>2.5||dz<-2.5)return false;const r=r0+actorRadius(e)+.035;return dx*dx+dz*dz<r*r&&distance(q,e)<=distance(from,e)+1e-6};
 if(!game.player.vehicle&&meets(game.player))return false;
 for(const e of game.entities)if(meets(e))return false;
 return true;
}
const next={x:0,z:0};
export function moveActor(game,actor,dx,dz){
 const ox=actor.x,oz=actor.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.16));let collision=false;
 for(let i=0;i<n;i++){
  next.x=actor.x+dx/n;next.z=actor.z+dz/n;
  if(actorSpace(game,actor,next)){const moved=sweepMove(actor,dx/n,dz/n,game.boxes);collision ||= moved.collision;continue;}
  collision=true;
  for(const [sx,sz] of [[dx/n,0],[0,dz/n]])if((sx||sz)&&actorSpace(game,actor,{x:actor.x+sx,z:actor.z+sz}))sweepMove(actor,sx,sz,game.boxes);
 }
 if(actor!==game.player&&game.boxes.decks)actor.deck=game.boxes.decks.floor(actor.x,actor.z,actor.deck||0);
 return{distance:Math.hypot(actor.x-ox,actor.z-oz),collision};
}
