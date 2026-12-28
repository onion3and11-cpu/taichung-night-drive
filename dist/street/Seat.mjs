import {MODELS} from './Models.mjs';
import {CRAFT} from './Craft.mjs';
import {waterAt} from '../data/west.mjs';
import {distance,clamp,angleDelta} from '../core.mjs';
// The seat one was in when the game was saved, for everything that is not one's own: helicopters, aeroplanes, boats and warships.
// What is written down is which machine it was and how it was moving, never a copy of it: after loading, the one of that name in the
// world is taken, put where it was, and the player is put into it.
const num=(x,lo,hi,d=0)=>Number.isFinite(x)?clamp(x,lo,hi):d,two=x=>Math.round((x||0)*100)/100;
export const kindOf=m=>MODELS[m]?.air||MODELS[m]?.water||null;
// Read before the city is filled, so that the streets come to life around the right place. Null for anything that cannot be right.
export function readRide(s){const r=s?.street?.ride,p=s?.player;if(r&&typeof r==='object'){const c=CRAFT.find(c=>c.id===r.id);return c&&c.model===r.model&&[r.x,r.z,r.yaw].every(Number.isFinite)?{...r,home:c}:null}
 // Saved by an older version: which one and where, but not how high. In the air is then not to be believed.
 const c=p&&CRAFT.find(c=>c.id===p.vehicle);return c&&[p.x,p.z,p.yaw].every(Number.isFinite)?{id:c.id,model:c.model,x:p.x,z:p.z,yaw:p.yaw,home:c,old:true}:null}
export class Seat{
 constructor(game,street,saved,ride){this.game=game;this.street=street;const C=street.cannon,arms=saved?.arms&&typeof saved.arms==='object'?saved.arms:{};
  for(const v of game.vehicles)if(arms[v.id]&&typeof arms[v.id]==='object'){v.model=v.model||arms[v.id].model;C.unpack(v,arms[v.id])}
  {const q=street.rides.list[street.rides.out];if(q?.arms)C.unpack(street.rides.v,q.arms)}
  if(ride)this.take(ride,saved)}
 serialize(){const g=this.game,p=g.player,v=g.activeVehicle(),out={},C=this.street.cannon,arms={};for(const o of g.vehicles){if(o.id==='mine0'||!(o.owned||o.craft)||o.burnt)continue;const a=C.pack(o);if(a)arms[o.id]=a}if(Object.keys(arms).length)out.arms=arms;
  if(v?.craft&&!v.burnt&&v.hp>0&&!g.dead)out.ride={id:v.id,model:v.model,x:two(p.x),z:two(p.z),yaw:Math.round(p.yaw*1e4)/1e4,h:two(p.height),hp:two(v.hp),speed:two(p.speed),vx:two(v.vx),vz:two(v.vz),vy:two(v.vy),throttle:two(v.throttle),pitch:two(v.pitch),rotor:two(v.rotor)};return out}
 // Could it really be there? In the air: room for it, inside the map. On the water: water under all of it.
 open(v,q){const S=this.street.craft,m=MODELS[v.model],kind=kindOf(v.model);if(!S.inside(q.x,q.z)||q.h<0||q.h>S.limit(q))return false;const free=!this.game.vehicles.some(o=>o!==v&&o.active!==false&&Math.abs((o.h||0)-q.h)<2.4&&distance(o,q)<(o.craft?3.2:2.6));if(!free)return false;
  if(kind==='boat')return(m.hull?[-m.hull,-m.hull*.5,0,m.hull*.5,m.hull]:[-2.6,0,2.8]).every(k=>{const x=q.x+Math.sin(q.yaw)*k,z=q.z+Math.cos(q.yaw)*k;return waterAt(x,z)&&!S.hits(x,z,m.hull?1.7:1.05,0,2)});
  if(q.h<.3&&waterAt(q.x,q.z))return false;return!S.hits(q.x,q.z,1.8,q.h,q.h+2.6)&&(q.h<2.5||S.floor(q,q.h,1.1)<q.h+.1)}
 // Where one of this kind can start from, nearest first: the places such machines stand at, which are runways, pads and berths.
 bases(v,q){const kind=kindOf(v.model),big=!!MODELS[v.model].hull,list=[v.home,...CRAFT.filter(c=>c.id!==v.id&&kindOf(c.model)===kind&&(!big||MODELS[c.model].hull))];return list.map(c=>({x:c.x,z:c.z,yaw:c.yaw,h:0,d:distance(c,q)})).sort((a,b)=>a.d-b.d)}
 take(r,saved){const g=this.game,p=g.player,v=this.street.craft.list.find(v=>v.id===r.id&&v.model===r.model);if(!v)return false;const kind=kindOf(v.model),top=this.street.craft.limit(r),h=kind==='boat'?0:num(r.h,0,top),was={x:r.x,z:r.z,yaw:angleDelta(0,r.yaw),h};
  // Up in the air with nothing said about it, or with a speed no wing would carry: not to be believed.
  let at=was,why='';const flying=h>1,fine=!r.old||kind==='boat'||distance(was,v.home)<60;
  if(!fine||!this.open(v,was)){at=null;for(const q of[...[4,8,14].flatMap(d=>[0,1,2,3,4,5,6,7].map(i=>({...was,x:was.x+Math.sin(i*Math.PI/4)*d,z:was.z+Math.cos(i*Math.PI/4)*d}))).filter(()=>fine&&(kind!=='wing'||h<1)),...this.bases(v,was)])if(this.open(v,q)){at=q;break}if(!at)at={x:v.home.x,z:v.home.z,yaw:v.home.yaw,h:0};why=distance(at,was)<16?'':kind==='boat'?'存檔時的位置停不了船，已把'+MODELS[v.model].name+'移到最近的泊位。':'存檔時的位置沒辦法繼續飛，已把'+MODELS[v.model].name+'移到最近能起飛的地方。'}
  const same=at.h>1&&flying,m=MODELS[v.model],top_=(m.max||60)*1.2;
  for(const o of g.vehicles)o.occupied=false;
  Object.assign(v,{x:at.x,z:at.z,px:at.x,pz:at.z,yaw:at.yaw,pyaw:at.yaw,h:at.h,deck:0,hp:num(r.hp,1,100,100),moved:true,active:true,occupied:true,base:false,burnt:false,loose:false,sunk:0,steer:0,slip:0,knock:null,rotor:same?num(r.rotor,0,1,1):kind==='boat'?1:0,throttle:same?num(r.throttle,0,1):0,pitch:same?num(r.pitch,-1,1):0,vx:same||kind==='boat'?num(r.vx,-top_,top_):0,vz:same||kind==='boat'?num(r.vz,-top_,top_):0,vy:same?num(r.vy,-30,30):0});
  Object.assign(p,{vehicle:v.id,x:at.x,z:at.z,px:at.x,pz:at.z,yaw:at.yaw,pyaw:at.yaw,height:at.h,ph:at.h,deck:0,vy:0,speed:same?num(r.speed,-top_,top_):kind==='boat'&&!why?num(r.speed,-top_,top_):0,roof:false,swim:false,chute:null,fly:null,floor:0,tilt:0});if(!same&&kind!=='boat')v.speed=0;
  g.syncVehicle();g.lastSafe=null;if(g.trail)g.trail.length=0;g.mark();this.moved=why;if(why)g.emit('toast',why);return true}
}
