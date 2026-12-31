import {clamp,distance} from '../core.mjs';
import {MODELS} from '../street/Models.mjs';
import {isleOf} from '../data/havens.mjs';
import {VENUES} from '../data/venues.mjs';
import {CRAFT} from '../street/Craft.mjs';
// Two friends in a room of their own on the bundled server. Nothing about the team is ever sent into a public room, and a host that cannot keep a room
// private says so instead of pretending. Both play their own game: money, stars, jobs and damage stay with each; what is shared is where one is and how one is doing.
export const SAY=['集合','等我','跟我來','小心警察','需要幫忙'];
export const PLACE=['街上','高架上','室內','捷運上','水上','空中'];
export const PING=30,NEAR=14,STALE=2.6;
const TOP=[100,100,5,9,100],clean=v=>[...String(v??'').normalize('NFKC').replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`]/gu,'').replace(/\s+/g,' ').trim()].slice(0,12).join('');
export const WHY={no:'對方沒有同意。',mine:'',left:'隊友離開了。',late:'時間到了，請重新邀請。',timeout:'隊友斷線超過 30 秒，隊伍解散了。',gone:'對方的連線斷了。'};
export const REFUSED={code:'找不到這組邀請碼，看看有沒有打錯。',late:'這組邀請碼過期了，請對方再開一次。',taken:'這組邀請碼已經有人用了。',self:'這是你自己的邀請碼。',slow:'試太多次了，休息一分鐘再試。'};
// In which part of the city's height somebody is: two people one above the other are not in the same place.
export const whereIs=g=>{const p=g.player,v=g.activeVehicle();return g.metro?.active||g.region&&g.region.id!=='central'?3:g.street?.stores?.room?2:p.swim||v&&MODELS[v.model]?.water?4:(p.deck||0)>2.2&&(p.height||0)<(p.deck||0)+3?1:(p.height||0)>5?5:0};
export const condition=g=>{const p=g.player,v=g.activeVehicle(),n=(x,m)=>clamp(Math.round(x||0),0,m);return[n(p.hp>0?Math.max(1,p.hp):0,100),n(p.armor,100),n(g.specialActors?.alert.level,5),whereIs(g),n(v?.hp??100,100)]};
export const readTop=t=>Array.isArray(t)&&t.length===TOP.length&&t.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=TOP[i])?{hp:t[0],armor:t[1],stars:t[2],where:Math.min(5,t[3]),car:t[4]}:null;
export class Duo{
 constructor(online,session=null){this.online=online;this.game=online.game;this.session=session;this.state='none';this.key=null;this.code='';this.until=0;this.asked=null;this.mate=null;this.no=0;this.why='';this.pings=[];this.mine=null;this.theirs=null;this.going=null;this.tracking=false;this.before=undefined;this.met=0;this.told=[];
  // The way back into the team after the page was loaded again lives in this window only, apart from the name, the invitation and the code for cloud saves.
  try{const k=JSON.parse(session?.getItem('night-seat'));if(typeof k?.key==='string'&&k.key.length<80&&Date.now()-k.at<9e5){this.key=k.key;this.state='lost';this.lostAt=online.now()}}catch{}}
 get able(){return this.online.state==='on'&&this.online.enabled&&this.online.link?.duo===true}
 // Not in a public room, and on the way into, in, or just out of a team: nothing about this player may go out as before.
 get apart(){return this.state!=='none'}
 get on(){return this.state==='on'}
 get peer(){return this.mate?this.online.peers.get(this.mate.id)||null:null}
 keep(){try{this.key?this.session?.setItem('night-seat',JSON.stringify({key:this.key,at:Date.now()})):this.session?.removeItem('night-seat')}catch{}}
 tell(text,type='toast'){this.game.emit(type,text);this.online.notify()}
 send(q,more={}){return!!this.online.link?.control?.({q,...more})}
 // ---- making a team ------------------------------------------------------------------------------------------------------------------
 make(){if(!this.able||this.on||this.state==='lost')return false;this.clear();this.state='still';this.why='';return this.send('make',{n:this.online.name})}
 join(code){const c=String(code||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(!this.able||this.on||this.state==='lost')return false;if(c.length!==6){this.why='邀請碼是 6 個英數字。';this.online.notify();return false}this.why='';return this.send('join',{n:this.online.name,code:c})}
 yes(){if(this.state!=='ask'||!this.asked)return false;this.asked.mine=true;this.online.notify();return this.send('yes')}
 refuse(){if(this.state!=='ask'&&this.state!=='wait')return false;return this.send('no')}
 leave(){if(this.state==='none')return false;const was=this.state;if(was==='on'||was==='ask'||was==='wait')this.send('leave');this.end('mine');return true}
 // Back among everybody else only when the player says so.
 public(){if(this.on)this.leave();if(this.send('public')||!this.online.link){this.state='none';this.why='';this.clear();this.key=null;this.keep()}this.online.last='';this.online.notify()}
 clear(){this.online.peers.clear();this.online.list=[];this.online.last=''}
 end(why){this.state='still';this.key=null;this.keep();this.code='';this.asked=null;this.mate=null;this.why=WHY[why]??'';this.stop();this.mine=this.theirs=this.going=null;this.pings=[];this.clear();this.online.notify()}
 // ---- what the server says --------------------------------------------------------------------------------------------------------------
 hear(m){if(!m||typeof m!=='object')return;const now=this.online.now(),name=clean(m.name)||'夜行人';
  if(m.s==='wait'&&/^[A-Z0-9]{6}$/.test(m.code)){this.clear();this.state='wait';this.code=m.code;this.until=now+clamp(+m.left||0,0,3600)}
  else if(m.s==='ask'){this.clear();this.state='ask';this.code='';this.asked={name,no:clamp(Math.floor(+m.no)||0,0,99),host:!!m.host,mine:false,theirs:false};this.tell((m.host?name+' 想跟你組隊':'找到 '+name+' 了')+'，請到「連線與排行」核對名字。')}
  else if(m.s==='yes'&&this.asked)this.asked.theirs=true;
  else if(m.s==='no')this.why=REFUSED[m.why]||REFUSED.code;
  else if(m.s==='on'&&typeof m.key==='string'&&typeof m.id==='string'){if(!m.back){this.clear();this.pings=[];this.mine=this.theirs=this.going=null}this.state='on';this.key=m.key.slice(0,80);this.keep();this.no=m.no===2?2:1;this.asked=null;this.code='';this.why='';this.mate={id:m.id.slice(0,20),name,away:!!m.away,awayAt:now};this.online.last='';if(m.back){this.tell('重新連上了，隊伍還在。');this.repeat()}else this.tell('和 '+name+' 組隊了。只有你們兩個看得到彼此。')}
  else if(m.s==='gone'&&this.mate){this.mate.away=true;this.mate.awayAt=now;this.mate.left=clamp(+m.left||30,1,120);const r=this.peer;if(r)r.held=true;this.tell(this.mate.name+' 斷線了，位子留 '+Math.round(this.mate.left)+' 秒。')}
  else if(m.s==='back'&&this.mate){this.mate.away=false;const r=this.peer;if(r)r.held=false;this.tell(this.mate.name+' 回來了。');this.repeat()}
  else if(m.s==='off'){const was=this.state;if(was==='none')return;this.end(m.why);if(this.why)this.tell(this.why)}
  else if(m.s==='public')this.state='none';
  else if(m.s==='mark'&&this.on)this.mark(m);
  this.online.notify()}
 // The line itself: down, and up again.
 closed(){if(this.state==='on'){this.state='lost';this.lostAt=this.online.now();if(this.mate)this.mate.away=true;for(const r of this.online.peers.values())r.held=true;this.tell('連線斷了，正在回到隊伍。')}else if(this.state==='wait'||this.state==='ask')this.end('gone')}
 opened(){if(this.key){if(this.state!=='on')this.state='lost';this.send('back',{key:this.key});return true}return this.apart}
 // ---- pointing things out ------------------------------------------------------------------------------------------------------------------
 mark(m){const q={x:+m.x,z:+m.z,y:+m.y||0,t:clean(m.t)},fine=[q.x,q.z,q.y].every(Number.isFinite)&&Math.abs(q.x)<2e4&&Math.abs(q.z)<2e4,who=this.mate.name,r=this.peer;
  if(m.k==='ping'&&fine){this.pin(q,false);this.tell(who+' 標了一個地方。');this.game.emit('checkpoint','')}
  else if(m.k==='meet'&&fine){const same=this.theirs&&distance(this.theirs,q)<1;this.theirs={...q};if(!same)this.tell(who+' 約在'+(q.t||'標記的地方')+'。'+(this.game.touch?'點「過去」':'按 O ')+'接受導航。')}
  else if(m.k==='unmeet'){if(this.going===this.theirs)this.stop();this.theirs=null}
  else if(m.k==='take'){if(this.mine){this.mine.taken=true;this.tell(who+' 正在過來。')}}
  else if(m.k==='untake'){if(this.mine){this.mine.taken=false;this.tell(who+' 先不過來了。')}}
  else if(m.k==='say'&&SAY[m.w]){if(r){r.say=SAY[m.w];r.sayUntil=this.game.clock+5}this.tell(who+'：'+SAY[m.w])}}
 pin(q,mine){this.pings=[...this.pings.filter(p=>p.mine!==mine).concat(this.pings.filter(p=>p.mine===mine).slice(-2)),{...q,mine,at:this.online.now()}]}
 // What the crosshair is on, or a place on the map.
 ping(at=null){if(!this.on)return false;const g=this.game,c=g.getCombat(),R=c.cameraRay;let q=at;if(!q){if(!R)return false;const h=c.trace(R.origin,R.direction,600,{ignoreVehicle:g.activeVehicle(),seen:true,people:false});if(h.kind==='air'){g.emit('toast','對著地面或建築標點。');return false}q=h.point}
  if(!this.send('mark',{k:'ping',x:q.x,z:q.z,y:q.y||0}))return false;this.pin({x:q.x,z:q.z,y:q.y||0},true);g.emit('checkpoint','');return true}
 say(i){if(!this.on||!SAY[i]||!this.send('mark',{k:'say',w:i}))return false;this.online.said=SAY[i];this.online.saidUntil=this.game.clock+4;return true}
 // One fixed meeting point each. Whoever sets it goes there; the other only when he agrees.
 meet(q=null,title=''){if(!this.on)return false;const p=this.game.player,at=q||{x:p.x,z:p.z,y:p.height||0};this.mine={x:at.x,z:at.z,y:at.y??at.deck??0,t:clean(title||at.name||''),taken:false};this.met=0;this.repeat();if(q)this.go(this.mine);this.game.emit('toast','集合點設在'+(this.mine.t||'這裡')+'，等 '+this.mate.name+' 接受。');return true}
 unmeet(){if(!this.mine)return;if(this.going===this.mine)this.stop();this.mine=null;this.send('mark',{k:'unmeet'});this.online.notify()}
 repeat(){if(this.mine)this.send('mark',{k:'meet',x:this.mine.x,z:this.mine.z,y:this.mine.y,t:this.mine.t})}
 accept(){if(!this.theirs)return false;if(this.going===this.theirs){this.stop();this.send('mark',{k:'untake'});this.game.emit('toast','不過去了，回到原本的路線。');return true}this.met=0;this.go(this.theirs);this.send('mark',{k:'take'});this.game.emit('toast','導航到'+(this.theirs.t||'集合點')+'。');return true}
 // ---- the way there -------------------------------------------------------------------------------------------------------------------------
 // One's own route is put aside, not thrown away.
 take(){const s=this.game.street;if(this.before===undefined)this.before=s.waypoint?.duo?null:s.waypoint||null}
 go(m){this.take();this.tracking=false;this.going=m;this.steer()}
 track(on=!this.tracking){if(on&&(!this.on||!this.mate))return false;if(!on){this.stop();return true}this.take();this.going=null;this.tracking=true;this.steer();this.game.emit('toast','跟著 '+this.mate.name+' 導航。');return true}
 stop(){const s=this.game.street;if(this.before!==undefined&&(!s.waypoint||s.waypoint.duo))s.waypoint=this.before;this.before=undefined;this.tracking=false;this.going=null}
 // Where a road can take one: to the door, the station, the harbour or the airfield, when the other one is somewhere no road goes.
 goal(r){const g=this.game,p=g.player,near=l=>l.filter(Boolean).sort((a,b)=>distance(a,r)-distance(b,r))[0],mine=isleOf(p.x,p.z);
  if(isleOf(r.x,r.z)!==mine){const c=CRAFT.filter(v=>(MODELS[v.model].water||['heli','plane'].includes(v.model))&&isleOf(v.x,v.z)===mine).sort((a,b)=>distance(a,p)-distance(b,p))[0];return c?{x:c.x,z:c.z,via:'隊友在另一座島，先去搭'+(MODELS[c.model]?.water?'船':'飛機')}:null}
  if(r.top?.where===3){const s=near((g.metro?.stations||[]).map(s=>s.entry&&{x:s.entry.x,z:s.entry.z,name:s.name}));return s?{x:s.x,z:s.z,via:'隊友在捷運上，先到'+s.name+'站'}:null}
  if(r.top?.where===2){const q=near([...VENUES.map(v=>({...v.entry,name:v.name})),...(g.street.stores?.around(r,60)||[]).map(d=>({x:d.x,z:d.z,name:d.v.sign}))]);return q&&distance(q,r)<70?{x:q.x,z:q.z,via:'隊友在'+(q.name||'室內')+'，路線到門口'}:{x:r.x,z:r.z,via:'隊友在室內'}}
  return{x:r.x,z:r.z,...(r.top?.where===1?{deck:r.y,via:'隊友在高架上'}:r.top?.where===5?{via:'隊友在空中 '+Math.round(r.y)+' m'}:r.top?.where===4?{via:'隊友在水上'}:{})}}
 steer(){const s=this.game.street,r=this.peer;if(this.going){const m=this.going;s.waypoint={x:m.x,z:m.z,...(m.y>2.2?{deck:m.y}:{}),name:m.t||'集合點',r:6,duo:'meet'};this.via='';return}if(!this.tracking)return;const q=r&&this.goal(r);if(!q){this.via=r?'現在沒有路可以過去':'還沒收到隊友的位置';if(s.waypoint?.duo)s.waypoint=null;return}this.via=q.via||'';s.waypoint={x:q.x,z:q.z,...(q.deck?{deck:q.deck}:{}),name:'隊友 '+this.mate.name,r:6,duo:'mate'}}
 // Within reach of the point on the same level: on the bridge above it does not count.
 at(m,q,h){return distance(m,q)<NEAR&&Math.abs(h-m.y)<3.4}
 update(dt){const now=this.online.now(),g=this.game;if(this.state==='wait'&&now>this.until+2)this.end('late');if(this.state==='lost'&&now-this.lostAt>32&&this.online.state==='on'&&!this.online.link?.busy){this.end('late');this.tell(this.why)}
  if(this.pings.length)this.pings=this.pings.filter(p=>now-p.at<PING);if(!this.on)return;const p=g.player,r=this.peer;
  this.turn=(this.turn||0)-dt;if(this.turn<=0){this.turn=1;if(this.tracking||this.going){// Somebody chose another place on the map meanwhile: that one wins.
    if(g.street.waypoint&&!g.street.waypoint.duo){this.before=undefined;this.tracking=false;this.going=null}else this.steer()}}
  for(const m of[this.mine,this.theirs]){if(!m||m.done||!r||r.held)continue;if(whereIs(g)!==3&&r.top?.where!==3&&this.at(m,p,p.height||0)&&this.at(m,r,r.y||0)){m.done=true;this.met++;this.tell('到齊了，'+(m.t||'集合點')+'見到 '+this.mate.name+'。');g.emit('checkpoint','');if(this.going===m)this.stop();if(m===this.mine)this.mine=null;else this.theirs=null}}}
 // One line for the strip on screen.
 get view(){const r=this.peer,m=this.mate,g=this.game,p=g.player;if(!m)return null;const t=r?.top,age=r?this.online.now()-r.at:0,old=m.away||r?.held||!r||age>STALE,d=r?distance(r,p):0,up=r?Math.round((r.y||0)+(g.groundAt?.(r.x,r.z)||0)-(p.height||0)-(g.groundAt?.(p.x,p.z)||0)):0;return{name:m.name,no:3-this.no,old,age:Math.round(m.away?this.online.now()-m.awayAt:age),left:m.away?Math.max(0,Math.ceil((m.left||30)-(this.online.now()-m.awayAt))):0,known:!!r,hp:t?.hp??100,armor:t?.armor??0,stars:t?.stars??0,car:t?.car??100,vehicle:r?.model?MODELS[r.model].name:'步行',speed:r?Math.round(Math.abs(r.speed||0)*3.6):0,where:PLACE[t?.where??0],zone:r?g.zoneAt?.(r.x,r.z)?.name||'':'',distance:d,up}}
}
