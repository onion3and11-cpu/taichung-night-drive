import {distance,footPathClear} from '../core.mjs';
import {MODELS} from './Models.mjs';
import {scooterLook} from '../data/props.mjs';
// Every vehicle in sight can be taken. The rows of scooters along the pavement are scenery until someone wants one:
// then the scenery gives up its copy and a real one stands in the same place.
// The airliner is built like the small jet, this many times as large; its door is ahead of the wing on the left.
export const BIG=2.1,DOOR={x:1.8,y:3.1,z:7.0};
export const HULL={heli:{w:1.1,front:2.6,back:6.5},plane:{w:5.6,front:2.9,back:4.7},jet:{w:6.4,front:6.8,back:7.0},liner:{w:13.4,front:14.2,back:14.7},boat:{w:1.2,front:3.5,back:3.3},jetski:{w:.6,front:1.6,back:1.5},balloon:{w:1.3,front:1.3,back:1.3},trawler:{w:2.1,front:7.3,back:6.4},yacht:{w:2.0,front:6.8,back:6.2},whale:{w:2.0,front:6.7,back:6.5},kite:{w:5.0,front:7.8,back:6.2}};
// From a point to the outside of a vehicle; zero when touching it.
export function gap(p,v){const dx=p.x-v.x,dz=p.z-v.z,c=Math.cos(v.yaw||0),s=Math.sin(v.yaw||0),x=c*dx-s*dz,z=s*dx+c*dz,h=HULL[v.model],w=h?h.w:v.type==='bike'?.35:MODELS[v.model]?.half||.93,f=h?h.front:v.type==='bike'?.95:MODELS[v.model]?.box||MODELS[v.model]?.long||2.2,b=h?h.back:f;
 // Wings and tails count along their own strip only.
 if(v.model==='kite'){const body=Math.hypot(Math.max(0,Math.abs(x)-1.3),Math.max(0,z-f,-b-z)),wing=Math.hypot(Math.max(0,Math.abs(x)-w),Math.max(0,Math.abs(z+1.1)-1.5));return Math.min(body,wing)}
 if(v.model==='plane'||v.model==='jet'||v.model==='liner'){const k=v.model==='liner'?BIG:1,body=Math.hypot(Math.max(0,Math.abs(x)-.9*k),Math.max(0,z-f,-b-z)),wing=Math.hypot(Math.max(0,Math.abs(x)-w),Math.max(0,Math.abs(z+(v.model==='plane'?-.3:.6*k))-1.1*k));return Math.min(body,wing)}
 return Math.hypot(Math.max(0,Math.abs(x)-w),Math.max(0,z-f,-b-z))}
export const REACH={foot:2.35,craft:2.9};
// Clear to any side of it will do: a lamp post in front of one door does not lock the car.
export function pathTo(p,v,boxes){const h=p.deck||0,c=Math.cos(v.yaw||0),s=Math.sin(v.yaw||0),w=v.type==='bike'?.75:(MODELS[v.model]?.half||.93)+.42,l=(MODELS[v.model]?.long||(v.type==='bike'?.6:1.4))*.8;if(footPathClear(p,v,boxes,.2,h))return true;return[[w,0],[-w,0],[w,l],[-w,l],[w,-l],[-w,-l],[0,l+1.2],[0,-l-1.2]].some(([x,z])=>footPathClear(p,{x:v.x+c*x+s*z,z:v.z-s*x+c*z},boxes,.2,h))}
export class Kerb{
 constructor(game){this.game=game;this.hidden=[];this.pool=Array.from({length:7},(_,i)=>{const id='kerb'+i,old=game.vehicles.find(v=>v.id===id);if(old)return Object.assign(old,{kerb:true});const v={id,type:'bike',kerb:true,x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:false,traffic:false,active:false,occupied:false,impact:0};game.vehicles.push(v);return v})}
 // The nearest piece of scenery that is a vehicle.
 near(){const g=this.game,p=g.player,B=g.boxes;if(!B.query||p.vehicle||(p.height||0)>1.2)return null;let best=null;for(const b of B.query(p.x,p.z,4)){const q=b.prop;if(!q||b.solid===false||q.kind!=='scooter'&&q.kind!=='parkedcar')continue;const v={x:q.x,z:q.z,yaw:q.yaw||0,type:q.kind==='scooter'?'bike':'car',model:q.kind==='scooter'?scooterLook(q).model:'sedan'},d=gap(p,v);if(d<REACH.foot&&(!best||d<best.d))best={b,q,v,d}}return best}
 take(hit){const g=this.game,{b,q}=hit,look=q.kind==='scooter'?scooterLook(q):{model:'sedan',color:'#a9afa3'},v=this.pool.find(v=>!v.active)||this.pool.filter(v=>v.id!==g.player.vehicle).sort((a,b)=>distance(b,g.player)-distance(a,g.player))[0];if(!v)return null;
  b.solid=false;b.sight=false;q.gone=g.clock||.01;g.street.debris.gone.push(b);this.hidden.push(q);Object.assign(v,{type:hit.v.type,model:look.model,color:look.color,x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw||0,pyaw:q.yaw||0,h:0,deck:0,speed:0,hp:100,mods:undefined,tune:null,owned:false,traffic:false,active:true,occupied:false,burnt:false,burn:undefined,wrecked:false,knock:null,tipped:0,brokenReported:false,long:undefined,broken:false,alarm:0});return v}
 stow(v){Object.assign(v,{active:false,x:-1000,z:-1000,h:0,deck:0,speed:0,hp:100,owned:false,occupied:false,burnt:false,burn:undefined,wrecked:false,knock:null})}
 // What F would do right now: a real vehicle, or a scooter from the row.
 target(){const g=this.game,p=g.player;if(p.vehicle||g.dead||p.fly||p.floor>0||g.metro?.active||g.street.stores?.room)return null;const craft=g.street.craft.near(),list=[];if(craft)list.push({vehicle:craft,d:gap(p,craft)});if(!p.swim&&!(p.roof&&!(p.deck>0))){for(const v of g.vehicles){if(v.active===false||v.craft||v.occupied||v.burnt||v.flat||v.display||Math.abs(v.speed)>=(v.traffic?12:1.5)||Math.abs((v.h||0)-(p.height||0))>1.6||distance(v,p)>9)continue;const d=gap(p,v);if(d<REACH.foot&&pathTo(p,v,g.boxes))list.push({vehicle:v,d})}const s=this.near();if(s)list.push({scenery:s,d:s.d+.05})}
  return list.sort((a,b)=>a.d-b.d)[0]||null}
}
