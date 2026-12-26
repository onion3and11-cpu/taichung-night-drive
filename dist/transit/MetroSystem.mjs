import {distance,clamp,fits,bodiesOverlap,footPathClear,actorRadius} from '../core.mjs';
import {lineById,journey,rideAt,trackAt,CARS} from './Rail.mjs';
import {roadRoute} from '../world/RoadGraph.mjs';
const BOARD=4.2,LEAVE=2.6,times=new Map();
// Buying nothing, waiting never: a train is at the platform when you come through the gate, and it really drives there.
export class MetroSystem{
 constructor(game,raw){this.game=game;this.stations=game.config?.transitStations||[];this.lines=game.config?.transitLines||[];this.byId=new Map(this.stations.map(s=>[s.id,s]));this.trip=null;this.navigation=null;this.destination=null;this.rides=0;this.walks=new Map();for(const[a,b]of game.config?.transferPairs||[])for(const[p,q]of[[a,b],[b,a]])(this.walks.get(p)||this.walks.set(p,[]).get(p)).push(q);
  if(raw&&typeof raw==='object'){this.rides=Number.isFinite(raw.rides)?clamp(Math.floor(raw.rides),0,999999):0;this.destination=this.station(raw.destination)?.id||null;
   // A saved ride starts again from the street in front of the station where it began.
   if(raw.trip){const from=this.station(raw.trip.from)||this.station('tra-taichung');if(from&&!game.player.vehicle)Object.assign(game.player,{x:from.entry.x,z:from.entry.z,yaw:from.entry.yaw,px:from.entry.x,pz:from.entry.z,height:0,speed:0});game.emit('toast','上次在車上離開，已回到'+(from?.name||'臺中')+'站入口。')}}
  if(this.destination)this.updateNavigation()}
 lineFor(s){return this.lines.find(l=>l.id===s?.line)||this.lines[0]}
 get line(){return this.lineFor(this.station(this.trip?.from)||this.nearby())}
 sameLine(a,b){return a.line===b.line}
 station(id){return this.byId.get(id)}
 get active(){return!!this.trip}
 nearest(){return this.stations.reduce((a,b)=>distance(this.game.player,a.entry)<distance(this.game.player,b.entry)?a:b)}
 // Upstairs, in front of the lift, counts as much as the street entrance.
 upstairs(){const p=this.game.player;return p.deck>2?this.stations.find(s=>s.hall&&Math.abs(s.hall.deck-p.deck)<.6&&distance(p,s.hall)<4.6)||null:null}
 nearby(){if(!this.stations.length)return null;if(this.game.player.deck>2)return this.upstairs();const s=this.nearest();return distance(this.game.player,s.entry)<4.2&&footPathClear(this.game.player,s.entry,this.game.boxes)?s:null}
 duration(from,to){const k=from.id<to.id?from.id+'>'+to.id:to.id+'>'+from.id;let v=times.get(k);if(v===undefined)times.set(k,v=journey(lineById[from.line],from.id,to.id)?.duration||0);return v}
 get plan(){const t=this.trip;return t?t.plan||=journey(lineById[this.station(t.from).line],t.from,t.to):null}
 // Where the player's own train is: distance along the line, speed, and the stop it stands at.
 get motion(){return this.trip?rideAt(this.plan,this.trip.elapsed-BOARD):null}
 get stop(){const m=this.motion;return m&&m.stop!==null&&m.stop!==undefined?this.station(this.plan.line.stops[m.stop].id):null}
 get exitStation(){const p=this.phase;if(p==='arrived')return this.station(this.trip.to);if(p==='stopping'){const m=this.motion;return m.since>.6&&m.since<6.4?this.stop:null}return null}
 get phase(){const t=this.trip;if(!t)return'street';const T=this.plan.duration;return t.elapsed<BOARD-1?'boarding':t.elapsed<BOARD?'closing':t.elapsed<BOARD+T?this.stop?'stopping':'riding':t.elapsed<BOARD+T+LEAVE?'arriving':'arrived'}
 get progress(){return this.trip?clamp((this.trip.elapsed-BOARD)/this.plan.duration,0,1):0}
 get remaining(){return this.trip?Math.max(0,Math.ceil(BOARD+this.plan.duration-this.trip.elapsed)):0}
 // How far the doors stand open, 0..1, and on which side of travel the platform is (always the right).
 get doors(){const t=this.trip;if(!t)return 0;const T=this.plan.duration,e=t.elapsed;if(e<BOARD)return clamp((BOARD-.3-e)/1.1,0,1);if(e>=BOARD+T)return clamp((e-BOARD-T-.5)/1.1,0,1);const m=this.motion;return m.stop==null?0:clamp(Math.min(m.since-.5,6.5-m.since)/1.1,0,1)}
 // Cheapest chain of rides and short walks, by time. One search answers for every station at once.
 search(){const p=this.game.player,near=this.nearby(),origins=near?[near]:[...this.stations].sort((a,b)=>distance(p,a.entry)-distance(p,b.entry)).slice(0,5),cost=new Map(origins.map(s=>[s.id,distance(p,s.entry)/5])),prev=new Map(),open=new Set(this.byId.keys());
  while(open.size){let cur=null;for(const k of open)if(cost.has(k)&&(cur===null||cost.get(k)<cost.get(cur)))cur=k;if(cur===null)break;open.delete(cur);const a=this.station(cur),c=cost.get(cur),relax=(to,type,k)=>{if(open.has(to)&&k<(cost.get(to)??Infinity)){cost.set(to,k);prev.set(to,{from:cur,to,type})}};
   if(prev.get(cur)?.type!=='ride')for(const b of this.stations)if(b.line===a.line&&b!==a)relax(b.id,'ride',c+this.duration(a,b)+12);if(prev.get(cur)?.type!=='walk')for(const b of this.walks.get(cur)||[])relax(b,'walk',c+distance(a.entry,this.station(b).entry)/4+4)}return{near,cost,prev}}
 routeTo(id,found=this.search()){const destination=this.station(id),{near,cost,prev}=found;if(!destination||!cost.has(id))return null;if(near&&near!==destination&&near.line===destination.line)return{origin:near,destination,steps:[{from:near.id,to:id,type:'ride'}],cost:this.duration(near,destination)};
  const steps=[];let k=id;while(prev.has(k)){const s=prev.get(k);steps.unshift(s);k=s.from}return{origin:this.station(k),destination,steps,cost:cost.get(id)}}
 routeText(plan){if(!plan)return'無可用路線';return[plan.origin.name,...plan.steps.map(s=>s.type==='walk'?'步行轉乘 '+this.lineFor(this.station(s.to)).name:this.station(s.to).name)].join(' → ')}
 walkingRoute(){return null}
 updateNavigation(){const plan=this.routeTo(this.destination);if(!plan){this.navigation=null;return null}this.navigation=this.nearby()?.id===plan.origin.id&&plan.steps[0]?.type==='walk'?plan.steps[0].to:plan.origin.id;return plan}
 select(id){if(this.active||!this.station(id)||this.game.dead)return false;this.destination=id;const plan=this.updateNavigation();if(!plan){this.game.emit('toast','這一站目前到不了。');return false}const near=this.nearby(),step=plan.steps[0];
  if(!step&&near?.id===id){this.navigation=null;this.destination=null;this.game.emit('toast','目前已在 '+plan.destination.name);return false}
  if(near?.id===plan.origin.id&&step?.type==='ride'){if(this.begin(step.to)){if(step.to!==id)this.game.emit('toast','先搭 '+this.lineFor(near).name+' 到 '+this.station(step.to).name+'，出站後轉乘。');return true}return false}
  this.game.emit('toast','導航至 '+this.station(this.navigation).name+'站 · '+this.lineFor(this.station(this.navigation)).name+'入口；走到門口按 E／互動。');this.game.emit('save','');return true}
 begin(id){const g=this.game,p=g.player,from=this.nearby(),to=this.station(id);if(this.active||!from||!to||from===to||!this.sameLine(from,to)||g.dead)return false;
  if(p.vehicle||Math.abs((p.height||0)-(p.deck||0))>.05){g.emit('toast','先下車並站穩，再進站搭乘。');return false}if(g.specialActors?.alert.level){g.emit('toast','警察在後面，站務員不讓你進站。先甩開他們。');return false}if(g.street?.missions.active){g.emit('toast','工作還沒做完，先完成或取消。');return false}
  p.speed=0;p.vy=0;g.reload=0;g.attack=null;g.getCombat().clear();this.trip={from:from.id,to:to.id,elapsed:0,seat:null};this.navigation=null;this.follow();g.emit('metro','');g.emit('save','');return true}
 // The player rides along on the flat plane, so streets, towns and forests load ahead of the train.
 follow(){const p=this.game.player,m=this.motion,q=trackAt(this.plan.line,m.s,this.at||={});p.x=q.x;p.z=q.z;p.yaw=q.yaw+(this.plan.dir<0?Math.PI:0);p.px=p.x;p.pz=p.z;p.pyaw=p.yaw;p.speed=0;p.height=p.deck=0;p.roof=false}
 step(dt){if(!this.trip)return;const before=this.phase;this.trip.elapsed=Math.min(BOARD+this.plan.duration+LEAVE,this.trip.elapsed+dt);this.follow();const now=this.phase;if(now!==before&&['closing','stopping','arriving'].includes(now))this.game.emit(now==='closing'?'train-chime':'train-brake','');}
 skip(){if(!this.trip||this.phase==='arrived')return false;this.trip.elapsed=BOARD+this.plan.duration+LEAVE;this.follow();this.game.emit('metro-skip','');return true}
 exitPoint(s){const g=this.game,o=s.entry,candidates=[o];for(const r of[1.2,2.4,3.6,5])for(let i=0;i<16;i++){const a=i*Math.PI/8;candidates.push({x:o.x+Math.sin(a)*r,z:o.z+Math.cos(a)*r,yaw:o.yaw})}
  return candidates.find(q=>fits(q.x,q.z,q.yaw,'foot',g.boxes)&&!g.vehicles.some(v=>v.active!==false&&bodiesOverlap(q,'foot',v,v.type,.15))&&!g.entities.some(e=>e.active&&e.hp>0&&distance(q,e)<actorRadius(e)+.6))||o}
 exit(){const to=this.exitStation;if(!to)return false;const g=this.game,safe=this.exitPoint(to);Object.assign(g.player,{...safe,px:safe.x,pz:safe.z,pyaw:safe.yaw,speed:0,vehicle:null,height:0,ph:0,deck:0,roof:false,vy:0,inv:3});this.trip=null;this.navigation=null;this.rides++;if(this.destination===to.id)this.destination=null;if(g.ammoShop)g.ammoShop.navigation=null;g.lastSafe=null;
  if(g.pedestrianManager){g.pedestrianManager.timer=0;g.pedestrianManager.initial=true}if(g.trafficManager)g.trafficManager.populationTimer=0;g.population?.(0);g.specialActors?.update(0,true);if(this.destination)this.updateNavigation();g.emit('recover','已抵達 '+to.name+(this.destination?'；下一步 '+this.routeText(this.routeTo(this.destination)):' · '+this.lineFor(to).name));g.emit('metro','');g.emit('save','');g.street?.arrived?.(to);return true}
 cancelForRescue(){this.trip=null;this.navigation=null;this.destination=null}
 serialize(){return{networkVersion:3,destination:this.destination,rides:this.rides,trip:this.trip?{from:this.trip.from,to:this.trip.to}:null}}
}
