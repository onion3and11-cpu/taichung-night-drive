import {distance,fits,clamp,visibleLine} from '../core.mjs';
import {assignBody} from '../npc/ActorProfile.mjs';
import {enlist} from '../data/characters.mjs';
import {STORY,CAST,GIVERS,GARAGE,SIDE,DROPS,CIRCUIT,RACES,WANTED,HILL_RACES,AIR_COURSE} from './story.mjs';
import {MODELS} from './Models.mjs';
import {DESKS} from './Journey.mjs';
import {driveTo} from './Driver.mjs';
import {findFare} from './Fares.mjs';

const flat=(g,p,q)=>distance(p,q);
export class Missions{
 constructor(game,saved){this.game=game;const s=saved&&typeof saved==='object'?saved:{};
  this.done=Array.isArray(s.done)?STORY.map(m=>m.id).filter(id=>s.done.includes(id)):[];
  // Story order is strict, so a damaged save cannot unlock a later chapter alone.
  let n=0;while(n<STORY.length&&this.done.includes(STORY[n].id))n++;this.done=STORY.slice(0,n).map(m=>m.id);
  this.best=Number.isFinite(s.best)&&s.best>20?s.best:null;this.deliveries=Number.isFinite(s.deliveries)?Math.max(0,Math.floor(s.deliveries)):0;this.fares=Number.isFinite(s.fares)?Math.max(0,Math.floor(s.fares)):0;this.wins=Number.isFinite(s.wins)?Math.max(0,Math.floor(s.wins)):0;this.orders=Number.isFinite(s.orders)?Math.max(0,Math.floor(s.orders)):0;this.hills=Number.isFinite(s.hills)?Math.max(0,Math.floor(s.hills)):0;this.airBest=Number.isFinite(s.air)&&s.air>10?s.air:null;this.hillRuns=this.hills;this.runs=this.wins;
  this.active=null;this.failed=null;this.lines=[];this.line=null;this.lineTime=0;
  this.cars=Array.from({length:5},(_,i)=>{const id='story'+i,old=game.vehicles.find(v=>v.id===id);if(old)return old;const v={id,type:'car',model:'sedan',color:'#5e8790',x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:false,traffic:false,active:false,occupied:false,impact:0,story:true};game.vehicles.push(v);return v});
  this.crew=Array.from({length:10},(_,i)=>assignBody({id:'crew'+i,kind:'ped',special:true,mission:true,role:'team',x:-1000,z:-1000,yaw:0,active:false,state:'IDLE',style:i%6,speed:0,cool:0,stun:0,down:0,windup:0,aggro:0,kick:0,path:[],repath:0,node:null,target:null,wait:0},[70,88,96,78,104][i%5]));
  game.entities.push(...this.crew);
 }
 serialize(){return{done:this.done,best:this.best,deliveries:this.deliveries,fares:this.fares,wins:this.wins,orders:this.orders,hills:this.hills,air:this.airBest}}
 get next(){return STORY[this.done.length]||null}
 get quiet(){return!!this.active?.def.quiet&&!!this.active.fight}
 central(){return this.game.region?.id==='central'}
 // Dialogue runs over live gameplay so it never takes the controls away.
 say(lines){this.lines.push(...lines)}
 skipLine(){if(this.line)this.lineTime=0}
 talk(dt){this.lineTime-=dt;if(this.lineTime>0)return;this.line=null;const l=this.lines.shift();if(l){this.line={...(CAST[l[0]]||l[2]),text:l[1]};this.lineTime=1.5+l[1].length*.115}}
 step_(){return this.active?.def.steps[this.active.index]}
 start(def,kind='story',point=null){if(this.active)return false;this.clean();this.failed=null;this.lines=[];this.line=null;this.active={def,kind,index:point?point.index:-1,cars:{},time:null,elapsed:0,state:{},point};this.game.emit('mission-start','',{title:def.title,sub:(def.no?'第'+def.no+'章':'零工')+(point?' · 從取車後繼續':'')});if(point&&!this.reseat(point)){this.active=null;return false}this.advance();return true}
 startStory(){return this.next&&this.start(this.next)}
 advance(){const a=this.active;if(!a)return;a.index++;a.state={};a.time=null;const s=a.def.steps[a.index];if(!s){this.complete();return}if(s.time)a.time=s.time;this.enter(s)}
 place(x,z,type='car',yaw=0){const g=this.game;const ok=(q)=>fits(q.x,q.z,yaw,type,g.boxes)&&!g.vehicles.some(v=>v.active!==false&&distance(v,q)<(type==='car'?5:2.6))&&distance(g.player,q)>(type==='car'?4.5:1.2);if(ok({x,z}))return{x,z};for(let r=1;r<16;r+=1.5)for(let i=0;i<12;i++){const q={x:x+Math.sin(i*Math.PI/6)*r,z:z+Math.cos(i*Math.PI/6)*r};if(ok(q))return q}return{x,z}}
 car(key,s,extra={}){const a=this.active,v=this.cars.find(v=>!v.active&&!v.owned&&!v.occupied);if(!v)return null;for(const o of this.game.vehicles)if(o.traffic&&o.active&&distance(o,s)<7){this.game.trafficManager.release(o);o.active=false;o.x=o.z=-1000}const q=this.place(s.x,s.z,'car',s.yaw||0);Object.assign(v,{...q,px:q.x,pz:q.z,h:0,deck:0,yaw:s.yaw||0,pyaw:s.yaw||0,model:s.model,color:s.color,speed:0,hp:s.hp||100,active:true,gift:false,owned:false,occupied:false,impact:0,ai:null,knock:null,burnt:false,burn:undefined,wrecked:false,slip:0,driver:null,brokenReported:false,...extra});if(a)a.cars[key]=v;return v}
 foes(list,passive){const a=this.active,out=[];for(const f of list){const e=this.crew.find(e=>!e.active);if(!e)break;e.visit=(e.visit||0)+1;enlist(e,f.kind||(f.boss?'boss':f.gun?'closer':'slugger'),e.id+'#'+e.visit);const q=this.place(f.x,f.z,'foot');Object.assign(e,{...q,spec:f,px:q.x,pz:q.z,deck:0,active:true,aggro:passive?0:999,state:'IDLE',stun:0,down:0,fly:null,floor:0,windup:0,cool:1+out.length*.35,flee:0,path:[],repath:0,speed:0,node:null,target:null,lastSeen:passive?null:{x:this.game.player.x,z:this.game.player.z},yaw:0,style:out.length});out.push(e)}if(a)a.foes=[...(a.foes||[]),...out];return out}
 enter(s){const g=this.game,a=this.active;
  if(s.t==='say'){this.say(s.lines);this.advance()}
  else if(s.t==='car'){this.car(s.key,s,s.driver?{driver:'crew',occupied:true}:{gift:true});this.advance()}
  else if(s.t==='time'){g.time=s.value;this.advance()}
  else if(s.t==='board'){const c=g.street.craft.list.find(c=>c.id===s.craft);if(c&&!c.occupied)g.street.craft.reset(c);a.craft=c}
  else if(s.t==='land'){a.state.since=g.clock}
  else if(s.t==='follow'){a.state.i=0;a.state.near=0;a.state.lost=0}
  else if(s.t==='rivals'){a.rivals=[];s.list.forEach((h,i)=>{const v=this.car('rival'+i,{...h,...h.at,yaw:s.yaw},{driver:'crew',occupied:true,rival:true});if(v){v.at=0;v.done=false;a.rivals.push(v)}});a.state.i=0;a.state.count=3.2}
  else if(s.t==='jump')a.state.since=g.clock
  else if(s.t==='foes'){a.fight=true;a.wave=this.foes(s.list,s.passive);if(!s.wait)this.advance()}
  else if(s.t==='heat'){a.fight=false;g.street.setHeat(s.level);this.advance()}
  else if(s.t==='cool'){g.street.setHeat(s.level,true);this.advance()}
  else if(s.t==='tail'){a.hunters=[];s.list.forEach((h,i)=>{const v=this.car('tail'+i,{...h,...h.at,yaw:Math.atan2(g.player.x-h.at.x,g.player.z-h.at.z)},{driver:'crew',occupied:true});if(v)a.hunters.push(v)});this.advance()}
  else if(s.t==='chase'){this.car(s.key,s,{driver:'crew',occupied:true});a.fight=true;a.state.lost=0}
  else if(s.t==='race'){a.state.i=0}
  else if(s.t==='survive'){a.time=s.time}
 }
 marker(){const a=this.active;if(!a)return this.game.street?.counties?.marker()||null;const s=this.step_();if(!s)return null;const car=s.key&&a.cars[s.key];
  if(s.t==='board')return a.craft&&{x:a.craft.x,z:a.craft.z,name:s.name,over:true};if(s.t==='land')return{...s.at,name:s.name,r:Math.min(s.r,14)};
  if(s.t==='go'||s.t==='pick')return{...s.at,name:s.name,r:s.t==='pick'?1.4:Math.min(s.r,6)};
  // How high a car stands is part of where it is: on the raised road the way there runs along it, not back down the ramp.
  if(s.t==='enter')return car&&{x:car.x,z:car.z,deck:car.deck||0,name:s.name,over:true};
  if(s.t==='deliver')return this.game.player.vehicle===car?.id?{...s.at,name:s.name,r:5}:car&&{x:car.x,z:car.z,deck:car.deck||0,name:'回到車上',over:true};
  if(s.t==='chase'||s.t==='follow')return car&&{x:car.x,z:car.z,deck:car.deck||0,name:s.name,over:true,hot:s.t==='chase'};
  if(s.t==='wreck'){const v=s.keys.map(k=>a.cars[k]).filter(v=>v&&v.hp>0&&!v.burnt).sort((x,y)=>distance(x,this.game.player)-distance(y,this.game.player))[0];return v&&{x:v.x,z:v.z,deck:v.deck||0,name:s.name,over:true,hot:true}}
  if(s.t==='jump')return{x:s.at.x-Math.sin(s.yaw)*34,z:s.at.z-Math.cos(s.yaw)*34,name:s.name,r:4};
  if(s.t==='bring')return this.game.activeVehicle()?.model===s.model?{...GARAGE,r:6}:null;
  if(s.t==='pickAt')return a.state.at&&{...a.state.at,name:s.name,r:1.6};
  if(s.t==='race'||s.t==='rivals'){const p=s.points[a.state.i];return p&&{...p,name:s.name+' '+(a.state.i+1)+' / '+s.points.length,r:s.r||6}}
  if(s.t==='foes'){const e=a.wave.filter(e=>e.hp>0&&e.active).sort((x,y)=>distance(x,this.game.player)-distance(y,this.game.player))[0];return e&&{x:e.x,z:e.z,name:a.wave.filter(e=>e.hp>0).length>1?'剩 '+a.wave.filter(e=>e.hp>0).length+' 人':e.boss?'總教頭':'最後一人',over:true,hot:true}}
  return null}
 // Race order: passed checkpoints first, then the distance left to the next one.
 place_(){const a=this.active,s=this.step_(),p=this.game.player,left=(i,q)=>i*1e4-distance(q,s.points[Math.min(i,s.points.length-1)]),me=left(a.state.i,p);return 1+(a.rivals||[]).filter(v=>v.done||v.hp>0&&left(v.at,v)>me).length}
 // The objective is a verb first, then the detail that changes.
 objective(){const a=this.active;if(!a)return null;const s=this.step_();if(!s)return null;const lvl=this.game.specialActors.alert.level;let text=s.text||'';
  if((s.t==='deliver')&&lvl&&s.key&&!a.hunters)text='先甩開警方，再'+s.text;if(s.t==='rivals')text=a.state.count>0?'準備':'第 '+this.place_()+' 名 · '+s.text;if(s.t==='wreck'){const n=s.keys.filter(k=>a.cars[k]?.hp>0&&!a.cars[k].burnt).length;text=s.text+'，還有 '+n+' 台'}if(s.t==='follow'&&a.state.near>.8)text='太近了，慢一點';else if(s.t==='follow'&&a.state.lost>1)text='快跟丟了，跟上去';if(s.t==='bring')text=this.game.activeVehicle()?.model===s.model?(lvl?'先甩開警方，再':'')+'開回霞姐機車行':s.text;if(a.kind==='lastbus')text+=' · 平穩 '+Math.round(a.comfort*100)+'%';return{title:a.def.title,text,time:a.time,elapsed:a.kind==='sprint'?a.elapsed:null}}
 fail(reason){const a=this.active;if(!a)return;this.lines=[];this.line=null;this.game.emit('mission-fail','',{title:a.def.title,reason});this.failed={def:a.def,kind:a.kind,point:this.still(a),level:this.game.specialActors.alert.level,until:this.game.clock+(a.point?45:12),x:this.game.player.x,z:this.game.player.z};this.active=null;this.release(a)}
 cancel(){if(this.active){const a=this.active;this.active=null;this.lines=[];this.line=null;this.failed=null;this.release(a);this.game.emit('toast','已放棄「'+a.def.title+'」，隨時可以重新接。')}}
 // ---- A place in the middle of a chapter to try again from (steps marked keep) ----
 // Noted once the car is taken. What is on the player (money, bullets, health) is never written down, so trying again gives none of it back.
 note(a){a.point={index:a.index,key:this.step_().key,foes:(a.foes||[]).map(e=>({e,visit:e.visit,spec:e.spec}))}}
 // Whoever was knocked down in an earlier try stays down: nobody can be searched twice.
 still(a){const p=a.point;if(!p)return null;return{...p,foes:p.foes.filter(o=>o.e.visit===o.visit&&o.e.active&&o.e.hp>0)}}
 // Back behind the wheel where the car stood: the wrecks, pursuers and leftovers of the last try are gone, and there is one red car.
 reseat(point){const g=this.game,p=g.player,S=g.street,a=this.active,spot=a.def.steps.find(s=>s.t==='car'&&s.key===point.key);const own=g.activeVehicle();if(own){own.occupied=false;own.speed=0}p.vehicle=null;g.boarding=null;for(const v of this.cars)if(v.leave||v.story&&v===own)this.stow(v);for(const e of this.crew)if(e.active)Object.assign(e,{active:false,x:-1000,z:-1000,leave:false,hp:e.maxHp});
  g.specialActors.reset();S.afterRescue();g.prepareArea?.(spot);const v=this.car(point.key,spot,{gift:true});if(!v)return false;Object.assign(v,{owned:true,occupied:true,gift:false});Object.assign(p,{x:v.x,z:v.z,px:v.x,pz:v.z,yaw:v.yaw,pyaw:v.yaw,vehicle:v.id,speed:0,height:0,ph:0,deck:0,roof:false,vy:0,mx:0,mz:0,vault:null,fly:null,floor:0,tilt:0,lift:0,inv:Math.max(p.inv||0,2)});S.afterEntry(v);g.attack=null;g.reload=0;g.getCombat?.().clear();if(g.trail)g.trail.length=0;g.mark?.();
  const back=this.foes(point.foes.map(o=>o.spec),true);point.foes=back.map((e,i)=>({e,visit:e.visit,spec:point.foes[i].spec}));g.emit('recover','回到取車的地方，紅車已經到手。',{wake:{kind:'back'}});return true}
 // Not from the air, the water, a train or a shop.
 grounded(){const g=this.game,p=g.player;return!(g.dead||g.metro?.active||g.boarding||p.fly||p.chute||p.swim||g.street.stores?.room||g.activeVehicle()?.craft&&p.height>.5)}
 retry(){const f=this.failed;if(!f||this.game.clock>f.until||this.active)return false;if(f.point){if(!this.grounded()){this.game.emit('toast','先站穩再重試。');return true}if(this.game.specialActors.alert.level>Math.max(2,f.level)){this.game.emit('toast','你又惹了別的麻煩，先甩開警方再重試。');return true}if(this.start(f.def,f.kind,f.point))return true;f.point=null;this.failed=f}this.failed=null;const def=f.def;if(f.kind==='story')this.start(def);else if(f.kind==='courier')this.courier();else if(f.kind==='haul')this.start(def,'haul');else if(['sprint','race','order','hill','air'].includes(f.kind))this[f.kind]();else return false;return true}
 complete(){const a=this.active,g=this.game;this.active=null;const reward=typeof a.def.reward==='function'?a.def.reward(a):a.def.reward;const saved=g.street.bank.earn(reward,a.kind);
  let note='';if(a.kind==='story'&&!this.done.includes(a.def.id))this.done.push(a.def.id);if(a.kind==='courier'){this.deliveries+=3;note='累計 '+this.deliveries+' 單'}if(a.kind==='taxi'){this.fares++;note='累計 '+this.fares+' 趟'}if(a.kind==='lastbus'){const L=g.street.lastbus;L.trips++;this.fares++;note=a.tip?'含小費 NT$'+a.tip:'這趟沒有小費';this.say([[null,a.comfort>=.6?L.who.calm:L.who.rough,L.who]])}
  if(a.kind==='haul'){this.game.street.journey.hauls++;note='長途第 '+this.game.street.journey.hauls+' 趟'}
  if(a.kind==='race'){this.wins++;note='第 '+this.wins+' 勝'}if(a.kind==='order'){this.orders++;note='累計 '+this.orders+' 台'}
  if(a.kind==='hill'){this.hills++;note='山路第 '+this.hills+' 勝'}if(a.kind==='air'){const t=a.elapsed-(a.takeoff||0),record=!this.airBest||t<this.airBest;if(record)this.airBest=t;note=(record?'新紀錄 ':'本次 ')+t.toFixed(1)+' 秒'}
  if(a.kind==='sprint'){const t=a.elapsed,record=!this.best||t<this.best;if(record)this.best=t;note=(record?'新紀錄 ':'本次 ')+t.toFixed(1)+' 秒'}
  this.release(a);if(a.kind==='lastbus')g.street.lastbus.leave(true,a);if(saved)note=(note?note+'　':'')+'其中 NT$'+saved.toLocaleString()+' 存進銀號';g.emit('mission-pass','',{title:a.def.title,reward,note,ending:a.def.ending,next:a.kind==='story'?this.next:null});g.emit('save','')}
 // Cars that are still in use stay in the world; everything else is returned to the fixed pools.
 release(a){for(const v of Object.values(a.cars||{})){v.driver=null;v.leave=true;if(this.game.player.vehicle!==v.id)v.occupied=false}for(const e of a.foes||[])if(e.hp>0){e.aggro=0;e.leave=true}}
 clean(){const g=this.game;for(const v of this.cars)if(v.leave&&g.player.vehicle!==v.id)this.stow(v);for(const e of this.crew)if(e.leave||e.hp<=0)Object.assign(e,{active:false,x:-1000,z:-1000,leave:false,hp:e.maxHp,mission:true})}
 stow(v){Object.assign(v,{active:false,x:-1000,z:-1000,h:0,deck:0,speed:0,occupied:false,owned:false,leave:false,burnt:false,burn:undefined,knock:null,driver:null,hp:100})}
 // --- repeatable work ---------------------------------------------------------
 courier(){const g=this.game,p=g.player,from=[...DROPS].filter(d=>distance(d,p)>70);const pts=[];let at=p;for(let i=0;i<3;i++){const c=from.filter(d=>!pts.includes(d)&&distance(d,at)>90&&distance(d,at)<420);const q=c[Math.floor(g.random()*c.length)]||from.find(d=>!pts.includes(d));pts.push(q);at=q}
  let length=distance(p,pts[0]);for(let i=1;i<3;i++)length+=distance(pts[i-1],pts[i]);const time=Math.round(35+length*1.35/9.5);
  return this.start({id:'courier',title:SIDE.courier.title,steps:[{t:'race',points:pts,time,stop:true,name:'送餐',text:'把餐點送到，停一下再走'}],reward:a=>240+Math.round((a.left||0)*6)},'courier')}
 haul(){const j=this.game.street.journey,o=j.offer();if(!o)return false;const from=j.desk=o.desk?DESKS.find(d=>d.id===o.desk):DESKS[0];return this.start(j.job(from),'haul')}
 sprint(){return this.start({id:'sprint',title:SIDE.sprint.title,steps:[{t:'race',points:CIRCUIT,time:150,r:11,name:'檢查點',text:'通過所有檢查點'}],reward:a=>a.elapsed<70?700:a.elapsed<90?450:250},'sprint')}
 race(){const g=this.game,r=RACES[this.runs++%RACES.length],own=g.activeVehicle();if(own&&own.type==='car'){}const steps=[];if(!own||own.type!=='car'){steps.push({t:'car',key:'mine',model:'coupe',color:'#e8b23a',...r.start,yaw:r.yaw},{t:'enter',key:'mine',name:'比賽用車',text:'坐上黃色跑車'})}else steps.push({t:'go',at:r.start,r:4.5,name:'起跑線',text:'把車停到起跑線',stop:true});
  steps.push({t:'rivals',list:r.grid.map((at,i)=>({model:i===1?'sedan':'coupe',color:['#3f8f86','#a5485a','#7a5fa0'][i],at})),max:r.max+Math.min(3,this.wins*.4),yaw:r.yaw,points:r.points,r:13,name:'檢查點',text:'搶第一名'});return this.start({id:'race',title:r.title,steps,reward:600+Math.min(900,this.wins*60)},'race')}
 hill(){const g=this.game,r=HILL_RACES[this.hillRuns++%HILL_RACES.length],own=g.activeVehicle();const steps=own?.type==='car'&&!own.craft?[{t:'go',at:r.start,r:5,name:'起跑線',text:'把車停到起跑線',stop:true}]:[{t:'car',key:'mine',model:'coupe',color:'#e8b23a',...r.start,yaw:r.yaw},{t:'enter',key:'mine',name:'比賽用車',text:'坐上黃色跑車'}];steps.push({t:'rivals',list:r.grid.map((at,i)=>({model:i?'jeep':'coupe',color:['#c23a35','#5f7a4a'][i],at})),max:r.max+Math.min(3,this.hills*.4),yaw:r.yaw,points:r.points,r:13,name:'檢查點',text:'搶第一名'});return this.start({id:'hill',title:r.title,steps,reward:1200+Math.min(1800,this.hills*120)},'hill')}
 air(){return this.start({id:'air',title:SIDE.air.title,steps:[{t:'board',craft:'heli0',name:'直升機',text:'坐上直升機'},{t:'race',points:AIR_COURSE,r:20,air:true,needs:'heli0',name:'光圈',text:'穿過光圈'}],reward:a=>{const t=a.elapsed;return t<75?1800:t<100?1100:600}},'air')}
 order(){const g=this.game,near=this.orders%WANTED.length,model=WANTED[near];return this.start({id:'order',title:'車單：'+MODELS[model].name,steps:[{t:'say',lines:[['xia',['缺一台跑車，別挑太舊的。','有人要計程車，不要問為什麼。','找一台貨運廂型車，空的最好。','普通房車就好，低調一點。','檔車，要會叫的那種。','這次有點過分：巡邏車。'][near]]]},{t:'bring',model,time:null,text:'找一台「'+MODELS[model].name+'」',name:'霞姐機車行'}],reward:a=>Math.round(({coupe:900,taxi:420,van:460,sedan:380,racer:620,cruiser:1500})[model]*(.45+.55*(a.quality??1)))},'order')}
 taxi(){const g=this.game,p=g.player,v=g.activeVehicle();const fare=findFare(g);if(!fare){g.emit('toast','附近沒有乘客，換一條街再試。');return false}const{a,b}=fare,km=Math.min(1500,Math.max(distance(a,b)*1.3,fare.second));
  const ok=this.start({id:'taxi',title:'夜班載客',steps:[{t:'deliver',key:'own',at:a,r:7,name:'乘客',text:'接乘客上車'},{t:'say',lines:[['ye',['車上一位，老葉收到。','客人趕時間，但別趕命。','這位是熟客，開穩一點。'][this.fares%3]]]},{t:'deliver',key:'own',at:b,r:7,time:Math.round(24+km/8.5),name:'目的地',text:'送乘客到目的地'}],reward:s=>Math.round(120+km*.9+(s.left||0)*4)},'taxi');if(ok)this.active.cars.own=v;return ok}
 // -------------------------------------------------------------------------------
 offers(){if(this.active||!this.central()||this.game.street?.counties?.now)return[];const out=[],n=this.next;if(n)out.push({kind:'story',def:n,...GIVERS[n.giver],...n.at,mark:CAST[n.giver].mark,color:CAST[n.giver].color,name:CAST[n.giver].name+'：'+n.title});out.push({kind:'courier',...SIDE.courier.at,mark:'送',color:SIDE.courier.color,name:SIDE.courier.title},{kind:'sprint',...SIDE.sprint.at,mark:'賽',color:SIDE.sprint.color,name:SIDE.sprint.title},{kind:'race',...SIDE.race.at,mark:SIDE.race.mark,color:SIDE.race.color,name:SIDE.race.title},{kind:'order',...SIDE.order.at,mark:SIDE.order.mark,color:SIDE.order.color,name:SIDE.order.title});for(const k of ['hill','air'])out.push({kind:k,...SIDE[k].at,mark:SIDE[k].mark,color:SIDE[k].color,name:SIDE[k].title});const h=this.game.street?.journey?.offer();if(h)out.push(h);out.push(...(this.game.street?.counties?.offers()||[]));return out}
 near(){const p=this.game.player;return this.offers().find(o=>o.kind!=='county'&&distance(o,p)<(p.vehicle?10:4.5))||null}
 prompt(){const g=this.game,p=g.player;if(this.failed&&g.clock<this.failed.until&&!g.dead&&!['taxi','lastbus'].includes(this.failed.kind))return(this.failed.point?'從取車後重試「':'重試「')+this.failed.def.title+'」';const o=this.near();if(o&&Math.abs(p.speed)<3)return g.specialActors.alert.level?'先甩開警方，才能接工作':(o.kind==='story'?'和'+CAST[o.def.giver].name+'說話':'開始'+o.name);
  const s=this.step_();if(s?.t==='pick'&&distance(p,s.at)<3&&!p.vehicle)return'拿起'+s.name;const v=g.activeVehicle();if(!this.active&&v?.model==='taxi'&&Math.abs(p.speed)<1.5&&this.central()&&!g.specialActors.alert.level)return'開始載客';return null}
 interact(){const g=this.game,p=g.player;if(this.retry())return true;const o=this.near();if(o&&Math.abs(p.speed)<3){if(g.specialActors.alert.level){g.emit('toast','先甩開警方，才能接工作。');return true}if(o.kind==='story')this.startStory();else this[o.kind]();return true}
  if(!this.active&&g.activeVehicle()?.model==='taxi'&&Math.abs(p.speed)<1.5&&this.central()&&!g.specialActors.alert.level){this.taxi();return true}return false}
 flee(v,s,dt){const g=this.game,graph=g.trafficManager.graph,p=g.player;if(v.hp<=0||v.burnt){v.speed*=Math.exp(-dt*2.5);return}
  const nodes=(graph.nodesNear?.(v,900)||graph.nodes).filter(n=>n.roads.length>1&&n.out.length>1);if(!v.goal||distance(v,v.goal)<13){const prev=v.goal;let options=[];if(prev)options=[...new Set(prev.out.map(id=>graph.lanes[id].to))].map(i=>graph.nodes[i]).filter(n=>n.roads.length>1&&n.id!==v.from);if(!options.length)options=nodes.filter(n=>n!==prev);options.sort((a,b)=>(distance(b,p)-distance(b,v)*.5)-(distance(a,p)-distance(a,v)*.5));v.from=prev?.id;v.goal=options[0]}
  const d=distance(v,p),max=s.max*(d>110?.55:d>70?.8:v.hp<45?.85:1);driveTo(g,v,v.goal,dt,{max})}
 step(dt){const g=this.game,p=g.player;this.talk(dt);const a=this.active;
  for(const v of this.cars)if(v.leave&&v.active&&g.player.vehicle!==v.id&&distance(v,p)>95&&!g.pedestrianManager.inView(v))this.stow(v);
  for(const e of this.crew)if(e.active&&e.leave&&distance(e,p)>60&&!g.pedestrianManager.inView(e))Object.assign(e,{active:false,x:-1000,z:-1000,leave:false,hp:e.maxHp});
  if(!a||g.metro?.active)return;const s=this.step_();if(!s)return;a.elapsed+=dt;
  if(!this.central()){this.fail('你離開了中區');return}
  if(s.cap){const h=this.game.specialActors.alert;h.heat=Math.min(h.heat,s.cap*30);h.level=Math.min(h.level,s.cap)}
  if(a.time!==null){a.time-=dt;if(a.time<=0){if(s.t==='survive'){this.advance();return}this.fail('時間到');return}}
  if(a.state.count>0){a.state.count-=dt;const n=Math.ceil(a.state.count-.2);p.speed=0;const own=g.activeVehicle();if(own)own.speed=0;if(n!==a.state.said){a.state.said=n;g.emit('count','',{n:Math.max(0,n)})}if(a.state.count<=0)a.state.count=0}
  for(const v of a.hunters||[]){if(!v.active||v.owned)continue;if(v.hp>0){v.occupied=true;driveTo(g,v,p,dt,{max:distance(v,p)>60?25:19.5,ram:true})}}
  if(s.needs&&a.craft&&(a.craft.burnt||a.craft.hp<=0||p.vehicle!==a.craft.id&&a.craft.loose)){this.fail('報銷了，要重新來過');return}
  const car=s.key&&a.cars[s.key];if(car&&!['chase','pickAt','follow'].includes(s.t)&&(car.burnt||car.hp<=0)){this.fail('車子報銷了');return}
  const inCar=car&&p.vehicle===car.id,level=g.specialActors.alert.level;
  if(s.t==='go'){if(distance(p,s.at)<s.r&&(!s.stop||Math.abs(p.speed)<2)){a.left=a.time;this.advance()}}
  else if(s.t==='board'){if(p.vehicle===s.craft)this.advance();else if(a.craft?.burnt)this.fail('報銷了，要重新來過')}
  else if(s.t==='land'){const v=g.activeVehicle(),near=distance(p,s.at)<s.r;if(s.chute?!p.vehicle&&!p.chute&&!p.swim:v?v.craft&&p.height<g.street.craft.floor(p,p.height,1)+.2&&Math.abs(p.speed)<3:!p.chute){if(near&&!(p.height>1.2&&!s.chute&&!v))this.advance();else if(s.chute&&g.clock-a.state.since>3)this.fail('離公園太遠了')}}
  else if(s.t==='follow')this.follow_(car,s,dt)
  else if(s.t==='rivals')this.rivals_(s,dt)
  else if(s.t==='wreck'){if(s.keys.every(k=>!a.cars[k]||a.cars[k].hp<=0||a.cars[k].burnt))this.advance()}
  else if(s.t==='jump'){const l=g.street.extras.last;if(l&&l.at>a.state.since&&l.d>=s.min)this.advance()}
  else if(s.t==='bring'){const v=g.activeVehicle();if(v?.model===s.model&&!level&&distance(p,GARAGE)<9&&Math.abs(p.speed)<2.5&&v.hp>0){a.quality=v.hp/100;g.animate&&(g.boarding=null);if(g.switchVehicle()!==false){this.surrender(v);this.advance()}}}
  else if(s.t==='enter'){if(inCar){car.leave=false;if(s.keep)this.note(a);this.advance()}}
  else if(s.t==='deliver'){if(inCar&&distance(p,s.at)<s.r&&Math.abs(p.speed)<4&&(!level||a.kind==='taxi'||a.hunters)){a.left=a.time;this.advance()}}
  else if(s.t==='evade'){if(!level)this.advance()}
  else if(s.t==='foes'){if(a.wave.every(e=>e.hp<=0||!e.active))this.advance();}
  else if(s.t==='pick'){if(!p.vehicle&&distance(p,s.at)<1.9){g.emit('pickup','');this.advance()}}
  else if(s.t==='race'){const q=s.points[a.state.i];if(distance(p,q)<(s.r||7)&&(!s.stop||Math.abs(p.speed)<4)&&(!s.air||Math.abs((p.height||0)-q.h)<Math.max(15,s.r*.6))){a.state.i++;g.emit('checkpoint','');if(a.state.i>=s.points.length){a.left=a.time;this.advance()}}}
  else if(s.t==='chase'){this.flee(car,s,dt);const d=distance(car,p);a.state.lost=d>200?a.state.lost+dt:0;if(a.state.lost>7){this.fail(s.lost||'廂型車跑掉了');return}if(car.hp<=0||car.burnt){car.occupied=false;car.driver=null;this.advance()}}
  else if(s.t==='pickAt'){if(!a.state.at){if(car.burn>0||Math.hypot(car.knock?.x||0,car.knock?.z||0)>1)return;const c=[2.7,3.6,5,7].flatMap(r=>[0,1,2,3,4,5,6,7].map(i=>({x:car.x+Math.sin(i*Math.PI/4)*r,z:car.z+Math.cos(i*Math.PI/4)*r}))).filter(q=>fits(q.x,q.z,0,'foot',g.boxes)&&g.vehicles.every(v=>v.active===false||distance(v,q)>2.6||v===p)).sort((m,n)=>Math.round(distance(m,car)-distance(n,car))||distance(m,p)-distance(n,p))[0];a.state.at=c||{x:car.x,z:car.z}}if(!p.vehicle&&distance(p,a.state.at)<2.2){g.emit('pickup','');this.advance()}}
 }
 // Someone else's car: near enough to see, far enough not to be noticed.
 follow_(v,s,dt){const g=this.game,p=g.player,a=this.active;if(!v||v.hp<=0||v.burnt){this.fail('車子壞了，線索斷了');return}const goal=s.path[a.state.i],d=distance(v,p);if(distance(v,goal)<12&&++a.state.i>=s.path.length){v.occupied=false;v.driver=null;v.speed=0;this.advance();return}driveTo(g,v,s.path[a.state.i],dt,{max:s.max});
  a.state.near=Math.max(0,a.state.near+(d<13?dt:-dt*.8));a.state.lost=d>95||d>60&&!visibleLine(v,p,g.boxes)&&d>80?a.state.lost+dt:Math.max(0,a.state.lost-dt*2);if((v.hp<96)||a.state.near>3.2)this.fail('被發現了');else if(a.state.lost>8)this.fail('跟丟了')}
 rivals_(s,dt){const g=this.game,p=g.player,a=this.active;if(a.state.count>0)return;const mine=a.state.i*1e4;
  for(const v of a.rivals){if(!v.active||v.hp<=0||v.burnt||v.owned)continue;if(v.done){driveTo(g,v,{x:v.x+Math.sin(v.yaw)*40,z:v.z+Math.cos(v.yaw)*40},dt,{max:6});continue}const goal=s.points[v.at],gap=(v.at-a.state.i)*110+distance(p,s.points[a.state.i]||goal)-distance(v,goal),max=s.max*(gap>45?.78:gap<-70?1.12:1);driveTo(g,v,goal,dt,{max});if(distance(v,goal)<s.r+2&&++v.at>=s.points.length)v.done=true}
  const q=s.points[a.state.i];if(distance(p,q)<s.r){a.state.i++;g.emit('checkpoint','');if(a.state.i>=s.points.length){const place=1+a.rivals.filter(v=>v.done).length;if(place===1)this.advance();else this.fail('第 '+place+' 名')}}else if(a.rivals.length&&a.rivals.every(v=>v.done||v.hp<=0)&&a.rivals.some(v=>v.done)&&a.state.i<s.points.length-1)this.fail('對手都到終點了')}
 // A vehicle handed over leaves the street and goes back to its pool.
 surrender(v){const g=this.game;v.owned=false;v.occupied=false;if(v.parked)g.street.parked.stow(v);else if(v.story)this.stow(v);else if(v.police)g.street.pursuit.recycle(v);else if(v.id.startsWith('cityTraffic')){g.trafficManager.release(v);Object.assign(v,{traffic:true,active:false,x:-1000,z:-1000,h:0,deck:0,speed:0,hp:100,lane:null,state:'drive',wrecked:false,turn:null})}else Object.assign(v,{owned:true,hp:100})}
 reset(reason){if(this.active)this.fail(reason);for(const v of this.cars)if(v.leave&&this.game.player.vehicle!==v.id)v.occupied=false}
}
