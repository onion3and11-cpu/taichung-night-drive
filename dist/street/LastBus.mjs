import {distance,fits,clamp,angleDelta,bodiesOverlap} from '../core.mjs';
import {moveActor} from '../core/ActorCollision.mjs';
import {settle} from '../data/characters.mjs';
import {isleOf,countyOf} from '../data/havens.mjs';
import {kerbs,reachable} from './Fares.mjs';
// 末班車後: on a wet night somebody who missed the last train waves by a station. Whoever drives a cab may pull over and take
// them home, gently; whoever drives on has done nothing wrong. It never gets in the way of a story, a chase or another job.
export const RIDERS=[
 {name:'下班的護理師',color:'#9fd0c4',lines:['謝謝你停下來，我在這裡揮了二十分鐘。','今天急診滿床。你開穩一點，我想瞇一下。'],calm:'一路都沒醒。這段路好久沒這麼短了。',rough:'到了……我還是走路比較不暈。'},
 {name:'收攤的阿姨',color:'#e8b98a',lines:['末班車剛走，雨就來了，都算準的。','後面這鍋滷汁是老滷，不要晃到。'],calm:'一滴都沒灑。這包滷蛋你拿去。',rough:'座位……我回去再幫你想怎麼洗。'},
 {name:'趕末班車的學生',color:'#a9b8ea',lines:['我就慢了十秒，車門在我面前關起來。','不趕了，慢慢開就好。'],calm:'原來晚回家也可以很安靜。',rough:'我腿軟，讓我先坐一下。'}
];
export const REST=600,RETRY=210,PATIENCE=170;
const night=t=>t>=22.3||t<4.6;
export class LastBus{
 constructor(game,saved){this.game=game;this.trips=Number.isFinite(saved?.trips)?clamp(Math.floor(saved.trips),0,99999):0;this.rest=Number.isFinite(saved?.rest)?clamp(saved.rest,0,REST):25;this.stage='idle';this.look=0;this.t=0;
  this.rider={id:'lastbus',kind:'ped',rider:true,role:'civilian',x:-1000,z:-1000,yaw:0,hp:60,active:false,state:'IDLE',cool:0,stun:0,flee:0,wait:0,speed:0,style:1,down:0,deck:0,visit:0};game.entities.push(this.rider)}
 serialize(){return{trips:this.trips,rest:Math.round(this.rest)}}
 // Nothing else going on, and the right sort of night.
 get free(){const g=this.game,s=g.street;return!g.dead&&!g.metro?.active&&!s.missions.active&&!s.counties?.now&&!s.stores?.room&&!g.specialActors?.alert.level}
 get mood(){const g=this.game;return g.weather==='rain'&&night(g.time)}
 get riding(){const a=this.game.street.missions.active;return a?.kind==='lastbus'?a:null}
 hide(){Object.assign(this.rider,{active:false,x:-1000,z:-1000,speed:0,state:'IDLE',flee:0,stun:0,fly:null,floor:0,down:0})}
 end(rest){this.stage='idle';this.t=0;this.rest=Math.max(this.rest,rest)}
 // A spot on the pavement by a station, beside a lane where a cab can stop, with a way home on the same streets.
 scout(){const g=this.game,p=g.player,isle=isleOf(p.x,p.z),near=(g.metro?.stations||[]).filter(s=>{const d=distance(s.entry||s,p);return d>35&&d<190&&isleOf(s.x,s.z)===isle});if(!near.length)return null;const s=near[Math.floor(g.random()*near.length)],at=s.entry||s;
  const list=kerbs(g,at,4,95).filter(q=>distance(q,p)>42&&!g.pedestrianManager.inView(q)&&fits(q.x,q.z,q.yaw,'car',g.boxes)&&!g.boxes.decks?.under?.(q.x,q.z,1)).sort((a,b)=>distance(a,at)-distance(b,at)).slice(0,14);
  for(const q of list){const r=q.e.road,off=r.lanes>2?5:Math.min(3,r.width*.24);for(const more of[1.3,1.9,2.6,3.4]){const d=r.width/2-off+more,w={x:q.x-Math.cos(q.yaw)*d,z:q.z+Math.sin(q.yaw)*d};if(d>8.5||!fits(w.x,w.z,0,'foot',g.boxes,.5)||g.street.wake.lane(w.x,w.z)||g.boxes.water?.(w.x,w.z)||g.vehicles.some(v=>v.active!==false&&distance(v,w)<3)||g.entities.some(e=>e!==this.rider&&e.active&&distance(e,w)<1.2))continue;
    const home=kerbs(g,w,260,900).filter(h=>isleOf(h.x,h.z)===isle&&countyOf(h.x,h.z)===countyOf(w.x,w.z)&&fits(h.x,h.z,h.yaw,'car',g.boxes)&&!g.boxes.decks?.under?.(h.x,h.z,1));for(let k=0;k<4&&home.length;k++){const h=home[Math.floor(g.random()*home.length)],way=reachable(g,q,h);if(way&&way.length<2200)return{stand:w,stop:{x:q.x,z:q.z},home:{x:h.x,z:h.z},length:way.length,station:s.name}}}}return null}
 appear(plan){const g=this.game,e=this.rider;this.plan=plan;this.who=RIDERS[(this.trips+Math.floor(g.random()*2))%RIDERS.length];e.visit++;settle(e,'lastbus#'+e.visit+Math.floor(g.random()*900),true);Object.assign(e,{active:true,x:plan.stand.x,z:plan.stand.z,px:plan.stand.x,pz:plan.stand.z,yaw:Math.atan2(plan.stop.x-plan.stand.x,plan.stop.z-plan.stand.z),hp:e.maxHp,role:'civilian',state:'HAIL',speed:0,flee:0,stun:0,down:0,deck:0,fly:null,floor:0});this.stage='wait';this.t=0;this.said=false}
 get cab(){const g=this.game,v=g.activeVehicle();return v?.model==='taxi'&&v.hp>0?v:null}
 close(){const p=this.game.player;return this.stage==='wait'&&this.rider.active&&this.rider.hp>0&&!this.rider.flee&&distance(p,this.rider)<(p.vehicle?8.5:3.2)&&Math.abs(p.speed)<1.6}
 prompt(){return this.close()&&this.free?this.cab?'載'+this.who.name+'回家':'開計程車來才能載客':null}
 interact(){if(!this.close()||!this.free)return false;const g=this.game;if(!this.cab){g.emit('toast',this.who.name+'在等計程車。');return true}this.stage='board';this.t=0;this.car=this.cab;this.rider.state='IDLE';
  // From here on it counts as this night's fare, whatever happens to the game in between.
  this.rest=REST;g.emit('toast','等客人上車，先別開走。');g.emit('save','');return true}
 door(v,side=-1){const s=Math.sin(v.yaw),c=Math.cos(v.yaw);return{x:v.x+c*side*1.5-s*.7,z:v.z-s*side*1.5-c*.7}}
 // The rider's own legs, called once a frame like everybody else's.
 move(e,dt){e.stun=Math.max(0,(e.stun||0)-dt);if(e.hp<=0){e.speed=0;e.state='DOWN';return}if(e.stun>0)return;const g=this.game;let goal=null,pace=1.7;
  if(e.flee>0){e.flee-=dt;const d=Math.max(.1,distance(e,g.player));goal={x:e.x+(e.x-g.player.x)/d*6,z:e.z+(e.z-g.player.z)/d*6};pace=4.6}else if(this.stage==='board')goal=this.near_door();else if(this.stage==='off')goal=this.away;
  if(!goal){e.speed=0;if(this.stage==='wait'&&distance(e,g.player)<60)e.yaw+=angleDelta(e.yaw,Math.atan2(g.player.x-e.x,g.player.z-e.z))*Math.min(1,dt*3);return}
  const d=distance(e,goal);if(d<.35){e.speed=0;return}const yaw=Math.atan2(goal.x-e.x,goal.z-e.z);e.yaw+=angleDelta(e.yaw,yaw)*Math.min(1,dt*8);e.state='WALK';let m=null;
  for(const turn of[0,.7,-.7,1.4,-1.4]){const w=yaw+turn,l=Math.min(d,pace*dt),q={x:e.x+Math.sin(w)*l,z:e.z+Math.cos(w)*l};if(g.vehicles.some(v=>v.active!==false&&distance(v,q)<6&&bodiesOverlap({...q,yaw:0},'foot',v,v.type,.02)&&distance(q,v)<distance(e,v)))continue;m=moveActor(g,e,Math.sin(w)*l,Math.cos(w)*l);if(m.distance>l*.3)break}e.speed=m?m.distance/dt:0}
 near_door(){const v=this.car,e=this.rider,a=this.door(v,-1),b=this.door(v,1);return distance(e,a)<distance(e,b)?a:b}
 step(dt){const g=this.game,p=g.player,e=this.rider,m=g.street.missions;this.rest=Math.max(0,this.rest-dt);this.t+=dt;const ride=this.riding;
  if(this.stage==='ride'&&!ride){this.leave(false);return}
  if(this.stage==='idle'){if(e.active&&distance(e,p)>60&&!g.pedestrianManager.inView(e))this.hide();this.look-=dt;if(this.rest>0||this.look>0||e.active)return;this.look=2.5;if(!this.mood||!this.free||g.random()>.5)return;const plan=this.scout();if(plan)this.appear(plan);return}
  if(this.stage==='off'){if(this.t>45||distance(e,p)>55&&!g.pedestrianManager.inView(e)){this.hide();this.end(REST)}return}
  if(this.stage==='wait'||this.stage==='board'){const d=distance(e,p);
   // Frightened, hurt, given up, out of sight, or the night has changed.
   if(e.hp<=0||e.flee>0){this.end(REST);return}if(!this.free){if(d>40&&!g.pedestrianManager.inView(e)){this.hide();this.end(RETRY)}else{e.state='IDLE';if(this.stage==='board')this.stage='wait'}return}
   if(d>230||this.t>PATIENCE&&this.stage==='wait'&&d>22&&!g.pedestrianManager.inView(e)||!this.mood&&d>45){this.hide();this.end(RETRY);return}
   if(this.stage==='wait'){e.state='HAIL';if(!this.said&&d<55){this.said=true;g.emit('toast','車站旁有人在招手。')}return}
   const v=this.car;if(this.cab!==v||Math.abs(p.speed)>2.2||distance(e,v)>13){this.stage='wait';this.t=0;g.emit('toast','客人退回路邊，還在等車。');return}
   if(distance(e,this.near_door())<.6||this.t>7&&distance(e,v)<3.4){this.hide();this.depart(v)}else if(this.t>14){this.stage='wait';this.t=0}return}
  if(ride)this.ease(dt,ride)}
 depart(v){const g=this.game,m=g.street.missions,plan=this.plan,who=this.who,km=Math.min(1500,Math.max(plan.length,distance(v,plan.home)*1.2)),line=t=>[null,t,who];this.stage='ride';this.t=0;
  const ok=m.start({id:'lastbus',title:'末班車後',steps:[{t:'say',lines:who.lines.map(line)},{t:'deliver',key:'own',at:plan.home,r:7,name:'客人的家',text:'慢慢開，送客人回家'}],reward:a=>{const base=Math.round(150+km*.85),tip=a.comfort>=.85?Math.round(base*.6):a.comfort>=.6?Math.round(base*.25):0;a.tip=tip;return base+tip}},'lastbus');
  if(!ok){this.end(RETRY);return}Object.assign(m.active,{comfort:1,out:0,was:p_(g),hp:v.hp});m.active.cars.own=v}
 // How the ride feels from the back seat.
 ease(dt,a){const g=this.game,p=g.player,v=a.cars.own;if(p.vehicle!==v.id){a.out+=dt;a.was=0;if(a.out>70||distance(p,v)>130)g.street.missions.fail('客人改搭別台車了');return}a.out=0;const jerk=Math.abs(p.speed-a.was)/Math.max(dt,1e-3),before=a.comfort;a.was=p.speed;
  if(v.hp<a.hp-.4)a.comfort-=.07+(a.hp-v.hp)*.012;a.hp=v.hp;if(jerk>15&&jerk<400)a.comfort-=.32*dt;if(Math.abs(p.speed)>23)a.comfort-=.045*dt;if(Math.abs(v.slip||0)>.28)a.comfort-=.12*dt;a.comfort=clamp(a.comfort,0,1);
  if(before>=.7&&a.comfort<.7)g.street.missions.say([[null,'開慢一點，我有點暈。',this.who]])}
 // Called when the ride is over, however it ended.
 leave(good,a){const g=this.game,p=g.player,v=a?.cars.own||g.activeVehicle();this.end(REST);if(!v||g.dead||distance(v,p)>30){this.hide();return}const e=this.rider;for(const side of[-1,1]){const q=this.door(v,side);if(!fits(q.x,q.z,0,'foot',g.boxes,.45))continue;const s=side*Math.cos(v.yaw),c=-side*Math.sin(v.yaw);Object.assign(e,{active:true,...q,px:q.x,pz:q.z,yaw:Math.atan2(s,c),hp:e.maxHp||60,state:'WALK',speed:0,flee:0,stun:0,down:0,deck:v.deck||0});this.away={x:q.x+s*9,z:q.z+c*9};this.stage='off';this.t=0;return}this.hide()}
}
const p_=g=>g.player.speed;
