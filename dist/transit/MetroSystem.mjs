import {METRO_LINE,METRO_STATIONS,LEGACY_METRO_IDS} from '../data/metro.mjs';
import {travelMotion,LOCAL_RUN,LOCAL_DWELL} from './JourneyTimeline.mjs';
import {distance,clamp,fits,bodiesOverlap,footPathClear,actorRadius} from '../core.mjs';

export class MetroSystem{
 constructor(game,raw){this.game=game;this.stations=game.config?.transitStations||METRO_STATIONS;this.lines=game.config?.transitLines||[METRO_LINE];this.trip=null;this.navigation=null;this.destination=null;this.rides=0;
  if(raw&&typeof raw==='object'){
   this.rides=Number.isFinite(raw.rides)?clamp(Math.floor(raw.rides),0,999999):0;
   this.destination=this.station(raw.destination)?.id||null;
   const t=raw.trip,from=this.station(t?.from),to=this.station(t?.to);
   if(!raw.networkVersion&&LEGACY_METRO_IDS.includes(t?.from)&&LEGACY_METRO_IDS.includes(t?.to)&&t.from!==t.to&&Number.isFinite(t.elapsed)){game.player.money=Math.min(999999,game.player.money+20);game.emit('toast','中區虛構捷運已移除；已取消舊車程並退回 NT$20，請至臺中車站搭臺鐵轉乘。');}
   if(from&&to&&from!==to&&this.sameLine(from,to)&&distance(game.player,from.entry)<8&&Number.isFinite(t.elapsed)&&!game.player.vehicle&&!game.dead){const duration=this.duration(from,to),oldOrder={'rail-fengyuan':0,'rail-taichung':1,'rail-wuri':2,'rail-changhua':3},oldDuration=raw.networkVersion?t.duration:12+Math.abs(oldOrder[from.id]-oldOrder[to.id])*6;let elapsed=t.elapsed;if(Number.isFinite(oldDuration)&&oldDuration>0&&oldDuration!==duration&&elapsed>4.5)elapsed=elapsed<4.5+oldDuration?4.5+(elapsed-4.5)/oldDuration*duration:4.5+duration+(elapsed-4.5-oldDuration);this.trip={from:from.id,to:to.id,elapsed:clamp(elapsed,0,duration+7),duration};}
  }
  if(this.destination&&!this.active)this.updateNavigation();
 }
 lineFor(station){return this.lines.find(l=>l.id===(station?.line||'green'))||METRO_LINE}
 get line(){return this.lineFor(this.station(this.trip?.from)||this.nearby())}
 sameLine(a,b){return (a.line||'green')===(b.line||'green')}
 originFor(destination){const region=this.game.region?.id;return this.stations.filter(s=>this.sameLine(s,destination)&&(!region||(s.region||'central')===region)).sort((a,b)=>distance(a.entry,this.game.player)-distance(b.entry,this.game.player))[0]||null}
 station(id){return this.stations.find(s=>s.id===id)}
 get active(){return !!this.trip}
 nearest(){return this.stations.reduce((a,b)=>distance(this.game.player,a.entry)<distance(this.game.player,b.entry)?a:b)}
 nearby(){const s=this.nearest();return distance(this.game.player,s.entry)<3.1&&footPathClear(this.game.player,s.entry,this.game.boxes)?s:null}
 duration(from,to){const n=Math.abs(from.order-to.order);return from.line==='green'?n*LOCAL_RUN+Math.max(0,n-1)*LOCAL_DWELL:12+n*6}
 get stop(){if(!this.trip)return null;const from=this.station(this.trip.from),to=this.station(this.trip.to),motion=travelMotion(this.trip,from,to);return motion.stopOrder===null?null:this.stations.find(s=>s.line===from.line&&s.order===motion.stopOrder)}
 get exitStation(){if(this.phase==='arrived')return this.station(this.trip.to);const stop=this.stop;if(!stop)return null;const motion=travelMotion(this.trip,this.station(this.trip.from),this.station(this.trip.to));return motion.stopElapsed>=.5&&motion.stopElapsed<=LOCAL_DWELL-.5?stop:null}
 get phase(){const t=this.trip;return !t?'street':t.elapsed<3.5?'boarding':t.elapsed<4.5?'closing':t.elapsed<4.5+t.duration?(this.stop?'stopping':'riding'):t.elapsed<7+t.duration?'arriving':'arrived'}
 get progress(){return this.trip?clamp((this.trip.elapsed-4.5)/this.trip.duration,0,1):0}
 get remaining(){return this.trip?Math.max(0,Math.ceil(7+this.trip.duration-this.trip.elapsed)):0}
 // Dijkstra over real line membership and the three explicit walking transfers.
 routeTo(id){const destination=this.station(id),region=this.game.region?.id||'central';if(!destination)return null;
  const near=this.nearby(),origins=near?[near]:this.stations.filter(s=>(s.region||'central')===region);if(!origins.length)return null;
  // A destination on the current line stays a single ride, without unnecessary transfers.
  if(near&&this.sameLine(near,destination))return{origin:near,destination,steps:near.id===id?[]:[{from:near.id,to:id,type:'ride'}],cost:near.id===id?0:this.duration(near,destination)+7};
  const costs=new Map(origins.map(s=>[s.id,distance(this.game.player,s.entry)/4])),previous=new Map(),open=new Set(this.stations.map(s=>s.id));
  while(open.size){const current=[...open].filter(k=>costs.has(k)).sort((a,b)=>costs.get(a)-costs.get(b))[0];if(!current)break;if(current===id)break;open.delete(current);const a=this.station(current);
   for(const b of this.stations){if(!open.has(b.id)||a===b)continue;const ride=this.sameLine(a,b),walk=!ride&&(this.game.config.transferPairs||[]).some(pair=>pair.includes(a.id)&&pair.includes(b.id))&&a.region===b.region;if(!ride&&!walk)continue;const cost=costs.get(current)+(ride?this.duration(a,b)+7:distance(a.entry,b.entry)/4+3);if(cost<(costs.get(b.id)??Infinity)){costs.set(b.id,cost);previous.set(b.id,{from:a.id,to:b.id,type:ride?'ride':'walk'})}}
  }
  if(!costs.has(id))return null;const steps=[];let cursor=id;while(previous.has(cursor)){const step=previous.get(cursor);steps.unshift(step);cursor=step.from;}return{origin:this.station(cursor),destination,steps,cost:costs.get(id)};
 }
 routeText(plan){if(!plan)return '無可用路線';return [plan.origin.name,...plan.steps.map(step=>step.type==='walk'?'步行轉乘 '+this.lineFor(this.station(step.to)).name: this.station(step.to).name)].join(' → ')}
 walkingRoute(targetId=this.navigation){const to=this.station(targetId),from=this.game.player;if(!to?.transfer||to.region!==this.game.region?.id||distance(from,to.entry)>65)return null;const dest=to.entry;
  if(footPathClear(from,dest,this.game.boxes))return[{x:dest.x,z:dest.z}];
  const path=[{x:from.x,z:68},{x:dest.x,z:68},{x:dest.x,z:dest.z}],points=[from,...path];return points.slice(1).every((q,i)=>footPathClear(points[i],q,this.game.boxes))?path:null;
 }
 updateNavigation(){const plan=this.routeTo(this.destination);if(!plan){this.navigation=null;return null}this.navigation=this.nearby()?.id===plan.origin.id&&plan.steps[0]?.type==='walk'?plan.steps[0].to:plan.origin.id;return plan}
 select(id){if(this.active||!this.station(id)||this.game.dead)return false;this.destination=id;const plan=this.updateNavigation();if(!plan){this.game.emit('toast','請先回到車站入口。');return false}const near=this.nearby(),step=plan.steps[0];
  if(!step&&near?.id===id){this.navigation=null;this.destination=null;this.game.emit('toast','目前已在 '+plan.destination.name);return false}
  if(near?.id===plan.origin.id&&step?.type==='ride'){if(this.begin(step.to)){if(step.to!==id)this.game.emit('toast','先搭 '+this.lineFor(near).name+' 至 '+this.station(step.to).name+'，出站後轉乘。');return true}return false}
  this.game.emit('toast','導航至 '+this.station(this.navigation).name+' · '+this.lineFor(this.station(this.navigation)).name+'入口；抵達後按 E／互動。');this.game.emit('save','');return true;
 }
 begin(id){const g=this.game,p=g.player,from=this.nearby(),to=this.station(id);
  if(this.active||!from||!to||from===to||!this.sameLine(from,to)||g.dead)return false;
  if(p.vehicle||p.height>.05){g.emit('toast','先下車並站穩，再進站搭乘。');return false}
  if(p.money<this.line.fare){g.emit('toast','車資為 NT$'+this.line.fare+'，現金不足。');return false}
  if(!this.exitPoint(to)){g.emit('toast','目的站出口暫時受阻，請稍後搭乘。');return false}
  p.money-=this.line.fare;p.speed=0;p.vy=0;g.reload=0;g.attack=null;g.getCombat().clear();
  this.trip={from:from.id,to:to.id,elapsed:0,duration:this.duration(from,to)};this.navigation=null;g.emit('metro','');g.emit('save','');return true;
 }
 step(dt){if(this.trip)this.trip.elapsed=Math.min(this.trip.duration+7,this.trip.elapsed+dt)}
 skip(){if(!this.trip||this.phase==='arrived')return false;this.trip.elapsed=this.trip.duration+7;this.game.emit('save','');return true}
 exitPoint(s){const g=this.game,origin=s.entry,candidates=[origin];for(const radius of [1.2,2.4,3.6,5])for(let i=0;i<16;i++){const a=i*Math.PI/8;candidates.push({x:origin.x+Math.sin(a)*radius,z:origin.z+Math.cos(a)*radius,yaw:origin.yaw})}
  return candidates.find(q=>fits(q.x,q.z,q.yaw,'foot',g.boxes)&&footPathClear(origin,q,g.boxes)&&!g.vehicles.some(v=>v.active!==false&&bodiesOverlap(q,'foot',v,v.type,.15))&&!g.entities.some(e=>e.active&&e.hp>0&&distance(q,e)<actorRadius(e)+.6));
 }
 exit(){const to=this.exitStation;if(!to)return false;const g=this.game,safe=this.exitPoint(to);if(!safe){g.emit('toast','出口暫時有人車阻擋，請稍候再出站。');return false}
  Object.assign(g.player,{...safe,px:safe.x,pz:safe.z,pyaw:safe.yaw,speed:0,vehicle:null,height:0,ph:0,vy:0,inv:3});this.trip=null;this.navigation=null;this.rides++;if(this.destination===to.id)this.destination=null;if(g.ammoShop)g.ammoShop.navigation=null;g.lastSafe=null;
  // Recycle the existing population before the first frame in the destination.
  if(g.pedestrianManager){g.pedestrianManager.timer=0;g.pedestrianManager.initial=true}if(g.trafficManager)g.trafficManager.populationTimer=0;g.population?.(0);g.specialActors?.update(0,true);g.ensureSafe();if(this.destination)this.updateNavigation();g.emit('recover','已抵達 '+to.name+' · 車站出口'+(this.destination?'；下一步 '+this.routeText(this.routeTo(this.destination)):''));g.emit('metro','');g.emit('save','');return true;
 }
 cancelForRescue(){this.trip=null;this.navigation=null;this.destination=null}
 serialize(){return{networkVersion:2,destination:this.destination,rides:this.rides,trip:this.trip?{from:this.trip.from,to:this.trip.to,elapsed:this.trip.elapsed,duration:this.trip.duration}:null}}
}
