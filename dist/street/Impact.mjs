import {sweepMove,fits,distance,clamp,bodiesOverlap} from '../core.mjs';

// Bodies that are thrown: hit by a car, dragged from a seat, or off a bike. The same few numbers serve people and the player.
export const REST=Math.PI/2;
export function launch(body,x,z,speed,up=null,floor=0){const L=Math.hypot(x,z)||1,v=clamp(speed,0,20);
 body.fly={x:x/L*v,z:z/L*v,y:up??clamp(2.2+v*.34,2.2,8),h:.05,t:0,rate:-(v*.26+1.6)};body.yaw=Math.atan2(x,z);body.tilt=0;body.floor=floor;body.riseAt=0;body.speed=0;return body.fly}
// Heading of the flight becomes the heading of the body, so it lies along its path.
export function flight(game,e,dt){const f=e.fly;if(!f){if(e.floor>0){e.floor=Math.max(0,e.floor-dt);if(e.floor===0)e.tilt=0}return}
 f.t+=dt;f.y-=15*dt;f.h+=f.y*dt;const s=Math.hypot(f.x,f.z);if(s>.2){const n=Math.max(1,Math.ceil(s*dt/.3)),q={x:e.x,z:e.z};for(let i=0;i<n;i++){const m=sweepMove(e,f.x*dt/n,f.z*dt/n,game.boxes,'foot');if(m.collision){f.x*=-.18;f.z*=-.18;break}}
  if(e.id&&!fits(e.x,e.z,0,'foot',game.boxes,.43,e.deck||0)){e.x=q.x;e.z=q.z}}
 if(f.h<=0){f.h=0;if(f.y<-3.2){f.y*=-.27;f.x*=.62;f.z*=.62;f.rate*=.45;f.hit=(f.hit||0)+1;if(f.hit===1){const d=distance(e,game.player);if(d<40)game.emit('thud','',{power:s,distance:d});game.getCombat?.().effect('dust',{x:e.x,y:.12,z:e.z},{x:f.x*.3,y:1,z:f.z*.3},.5)}}else{f.y=0;const k=Math.exp(-dt*5.2);f.x*=k;f.z*=k;f.rate*=Math.exp(-dt*9)}
  // Settle flat on whichever side is nearer.
  const goal=REST+Math.round((e.tilt-REST)/Math.PI)*Math.PI;e.tilt+=(goal-e.tilt)*(1-Math.exp(-dt*(f.y?6:13)))}
 else e.tilt+=f.rate*dt;
 if(f.h===0&&!f.y&&Math.hypot(f.x,f.z)<.35){e.fly=null;e.tilt=REST+Math.round((e.tilt-REST)/Math.PI)*Math.PI;e.tilt=Math.atan2(Math.sin(e.tilt),Math.cos(e.tilt));e.px=e.x;e.pz=e.z}}
export const airborne=e=>!!e.fly||e.floor>0;
// Off a bike or a scooter: the machine slides on, the rider flies ahead.
export function bail(game,v,nx,nz,speed){const p=game.player;if(p.vehicle!==v.id)return false;v.occupied=false;v.speed=0;v.knock={x:Math.sin(p.yaw)*speed*.35,z:Math.cos(p.yaw)*speed*.35,spin:2.6};v.tipped=1;p.vehicle=null;p.speed=0;p.height=p.deck||0;p.roof=p.height>.01;p.vy=0;v.h=v.deck=p.deck||0;v.x=p.x;v.z=p.z;v.yaw=p.yaw;
 launch(p,nx,nz,speed*.72,clamp(2+speed*.16,2,5),1.5);p.tilt=.35;p.fly.rate=speed*.5+3;game.getCombat().clear();game.emit('bail','',{power:speed});return true}
export function launchPlayer(game,x,z,speed){const p=game.player;if(p.vehicle||p.fly||p.floor>0)return;launch(p,x,z,speed,null,1.25);p.tilt=0;game.getCombat().clear();game.emit('bail','',{power:speed})}
