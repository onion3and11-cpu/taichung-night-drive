import {fits,footPathClear,bodiesOverlap,onSteps,openings,clearance,angleDelta} from '../core.mjs';
// On foot among vehicles. V9.8 stopped a walker dead wherever he touched one, at whatever angle, and turned back every step that led a hair nearer to its middle.
// Beside one car that was a nuisance. In the notch between a helicopter just landed and a car stopped next to it there was no way out at all: chapter 23.
// Now he walks along a vehicle as along a wall. Where vehicles shut him in on every side and he keeps pushing, he works his way out after a second.
// No wall becomes passable by it, and in front of a single car, or a row of them, he is stopped as before.
const DIRS=16,OPEN=4,PACE=2.2,REACH=[.6,.9,1.2,1.6,2,2.4,2.8,3.2];
const about=(g,p)=>g.vehicles.filter(o=>o.active!==false&&Math.abs(o.x-p.x)<9&&Math.abs(o.z-p.z)<9&&Math.abs((p.height||0)-(o.h||0))<=2.2&&!onSteps(p,o,g.boxes));
const clear=(g,near,p,x,z)=>{const at={x,z,yaw:0,height:p.height||0,h:p.height||0};return!near.some(o=>bodiesOverlap(at,'foot',o,o.type))&&fits(x,z,0,'foot',g.boxes,undefined,p.deck||0)};
const ways=(g,near,p,x=p.x,z=p.z)=>openings({x,z},near,g.boxes,p.height||0,p.deck||0);
// Into the side of a vehicle at an angle: along it.
export function glide(g,before){const p=g.player,dx=p.x-before.x,dz=p.z-before.z,len=Math.hypot(dx,dz);if(len<1e-4||len>.6||p.vy||p.fly)return false;const near=about(g,p);if(!near.length)return false;const air=near.map(o=>clearance(before,'foot',o,o.type)),a=Math.atan2(dx,dz),clear=at=>near.every((o,i)=>{const c=clearance(at,'foot',o,o.type);return c>=.045||c>=air[i]&&c>0});if(clear(p))return false;
 for(const t of[.25,.5,.75,1,1.25,1.48])for(const s of[1,-1]){const l=len*Math.cos(t),x=before.x+Math.sin(a+s*t)*l,z=before.z+Math.cos(a+s*t)*l,at={x,z,yaw:0};if(clear(at)&&footPathClear(before,at,g.boxes,undefined,p.deck||0)){p.x=x;p.z=z;return true}}
 return false}
export function squeeze(g,before,dt,want){const p=g.player,w=g.wedge||(g.wedge={t:0,out:null});if(want===null||p.vehicle||p.vy||p.vault||p.fly){w.t=0;w.out=null;return false}
 const near=about(g,p);
 if(w.out){const o=w.out,d=Math.min(o.left,PACE*dt),x=before.x+Math.sin(o.a)*d,z=before.z+Math.cos(o.a)*d;if((o.press||clear(g,near,p,x,z))&&footPathClear(before,{x,z},g.boxes,undefined,p.deck||0)){Object.assign(p,{x,z,mx:0,mz:0,speed:PACE});o.left-=d;if(o.left<=.001)w.out=null;return true}w.out=null;w.t=0;return false}
 if(Math.hypot(p.x-before.x,p.z-before.z)>.25*dt||!near.some(o=>bodiesOverlap(p,'foot',o,o.type,.07))){w.t=Math.max(0,w.t-dt*2);return false}
 w.t+=dt;if(w.t<.2)return false;const free=ways(g,near,p);if(free.length>OPEN){w.t=0;return false}
 // Is there an opening that leads to a place with room to walk? Then he only has to turn round.
 for(const a of free)for(let r=.4;r<=2.8;r+=.2){const x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;if(!clear(g,near,p,x,z))break;if(ways(g,near,p,x,z).length>=8){w.t=0;return false}}
 // Shut in on every side: after a second he works his way through the narrowest place, never through a wall and never further than from one side of a car to the other.
 let best=null;if(w.t>=1)for(const r of REACH){for(let i=0;i<DIRS;i++){const a=i*2*Math.PI/DIRS,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r,turn=Math.abs(angleDelta(want,a));if((!best||turn<best.turn)&&clear(g,near,p,x,z)&&footPathClear(p,{x,z},g.boxes,undefined,p.deck||0)&&ways(g,near,p,x,z).length>=8)best={a,left:r,turn,press:true}}if(best)break}
 if(best){w.out=best;w.t=0;return true}if(w.t>=1)w.t=.5;return false}
