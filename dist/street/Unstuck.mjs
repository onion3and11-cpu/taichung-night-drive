import {distance,fits,bodiesOverlap,clamp} from '../core.mjs';
// Held for two seconds, Y (or its button on a phone) puts a vehicle that really cannot move back to where it was a moment ago.
// It is no shortcut: only on the road, only while it is being driven and gets nowhere with something in the way both ahead and behind,
// only onto the way it came by, on the same level, and the police, the damage and the ammunition stay exactly as they were.
export const HOLD=2,REST=15,JAM=1.1,BACK=[2.4,36];
export class Unstuck{
 constructor(game){this.game=game;this.clear()}
 clear(){this.jam=0;this.held=0;this.until=0;this.cool=0;this.ahead=0;this.behind=0;this.spot=null;this.id=null;this.told=0;this.why='';this.was=false}
 // What rules it out, whatever the wheels are doing.
 barred(v){const g=this.game,p=g.player;if(!v||g.dead||g.metro?.active||g.boarding||v.craft)return'只有開車或騎車時能脫困。';if(v.hp<=0||v.burnt)return'車子已經報廢，先下車。';if(g.street.missions.active?.state.count>0)return'比賽還沒開始。';if(p.vy||(p.height||0)>(p.deck||0)+.3)return'落地後再試。';return''}
 room(v,d,s=0){const g=this.game,p=g.player,yaw=p.yaw+s,q={x:p.x+Math.sin(yaw)*d,z:p.z+Math.cos(yaw)*d,yaw,height:p.height,h:p.deck||0,deck:p.deck||0,long:p.long};return fits(q.x,q.z,yaw,v.type,g.boxes,p.long||.43,p.deck||0)&&!g.vehicles.some(o=>o!==v&&o.active!==false&&!o.flat&&Math.abs((o.h||0)-(p.height||0))<2&&distance(o,q)<12&&bodiesOverlap(q,v.type,o,o.type,.02))}
 // Is there a way out by oneself, a metre and a half ahead or behind, straight or on the lock?
 shut(v,all=true){const way=k=>[0,.12,-.12,.3,-.3].some(s=>[.4,.8,1.2,1.6].every(d=>this.room(v,d*k,s*(d/1.6))));return all?!way(1)&&!way(-1):!way(1)||!way(-1)}
 // The last places on the way here where everything is in order now: not across a barrier, not up or down a level.
 place(v){const g=this.game,p=g.player,good=q=>{const d=distance(q,p);if(d<BACK[0]||d>BACK[1]||Math.abs((q.deck||0)-(p.deck||0))>1.2)return false;const at={...q,h:q.deck||0,height:q.height||0,long:p.long};return fits(q.x,q.z,q.yaw,v.type,g.boxes,p.long||.43,q.deck||0)&&[1.5,3].some(e=>fits(q.x-Math.sin(q.yaw)*e,q.z-Math.cos(q.yaw)*e,q.yaw,v.type,g.boxes,.43,q.deck||0)||fits(q.x+Math.sin(q.yaw)*e,q.z+Math.cos(q.yaw)*e,q.yaw,v.type,g.boxes,.43,q.deck||0))&&!g.vehicles.some(o=>o!==v&&o.active!==false&&Math.abs((o.h||0)-(q.deck||0))<2&&(bodiesOverlap(at,v.type,o,o.type,.5)||Math.abs(o.speed)>4&&distance(o,q)<11))&&!g.entities.some(e=>e.active&&e.hp>0&&Math.abs((e.deck||0)-(q.deck||0))<1.5&&distance(e,q)<2.2)};
  // Nor through the police: a patrol car standing on the way back ends the search there.
  const guard=(a,b)=>g.vehicles.some(o=>{if(!o.police||o.active===false||o.id===v.id||o.craft||Math.abs((o.h||0)-(p.deck||0))>2)return false;const dx=b.x-a.x,dz=b.z-a.z,L=dx*dx+dz*dz||1,t=clamp(((o.x-a.x)*dx+(o.z-a.z)*dz)/L,0,1);return Math.hypot(o.x-a.x-dx*t,o.z-a.z-dz*t)<3.4});
  let last=p;this.held_up=false;for(const q of[...(g.trail||[])].reverse()){if(q.vehicle!==v.id)break;if(distance(q,p)>.5&&guard(last,q)){this.held_up=true;return null}last=q;if(good(q))return q}return null}
 get ready(){return this.game.clock<this.until}
 get part(){return clamp(this.held/HOLD,0,1)}
 say(t){const g=this.game;if(g.clock<this.told)return;this.told=g.clock+2.5;g.emit('toast',t)}
 step(dt,input={}){const g=this.game,p=g.player,v=g.activeVehicle(),fwd=clamp(Number(input.forward)||0,-1,1);this.cool=Math.max(0,this.cool-dt);if(this.id!==(v?.id||null)){this.id=v?.id||null;this.jam=this.held=this.until=this.ahead=this.behind=0;this.spot=null}
  const no=this.barred(v),want=!!input.unstick;if(no){this.jam=this.held=this.until=0;if(want&&!this.was&&v)this.say(no);this.was=want;return}
  // Driven, and still in the same spot: counted only then. Waiting at a light or standing parked is neither.
  if(!this.spot||Math.hypot(p.x-this.spot.x,p.z-this.spot.z)>.7){this.spot={x:p.x,z:p.z};this.jam=this.ahead=this.behind=0;this.until=0}
  const trying=Math.abs(fwd)>.3&&Math.abs(p.speed)<1.6;if(trying){this.jam+=dt;fwd>0?this.ahead+=dt:this.behind+=dt;if(this.jam>JAM&&(this.look=(this.look||0)-dt)<=0){this.look=.25;if(this.shut(v)||this.ahead>.9&&this.behind>.9&&this.shut(v,false))this.until=g.clock+6}}else this.jam=Math.max(0,this.jam-dt*.3);
  if(want&&!this.was&&(!this.ready||this.cool>0))this.say(this.cool>0?'剛剛才脫困過，再等 '+Math.ceil(this.cool)+' 秒。':'車子還動得了，不用脫困。前後都卡住時才能用。');
  if(want&&this.ready&&this.cool<=0){this.held+=dt;this.until=Math.max(this.until,g.clock+.5);if(this.held>=HOLD){this.held=0;this.go(v)}}else this.held=0;this.was=want}
 go(v){const g=this.game,p=g.player,q=this.place(v);if(!q){this.cool=3;this.until=0;g.emit('toast',this.held_up?'退路被警車擋住，脫困不能穿過封鎖。':'附近沒有安全的地方可以退回。試著下車，或等擋路的車離開。');return false}
  Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,pyaw:q.yaw,height:q.height||0,ph:q.height||0,deck:q.deck||0,speed:0,vy:0,turnRate:0});Object.assign(v,{steer:0,slip:0,touch:null,knock:null});g.syncVehicle();Object.assign(v,{px:v.x,pz:v.z,h:p.height,deck:p.deck});const i=g.trail.indexOf(q);if(i>=0)g.trail.length=i+1;g.mark();this.cool=REST;this.until=this.jam=this.ahead=this.behind=0;this.spot=null;g.emit('unstuck','',{x:q.x,z:q.z});g.emit('toast','脫困了，回到剛才開過的地方。');return true}
}
