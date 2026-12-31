import {distance,angleDelta} from '../core.mjs';
import {ATMS,BRANCHES,BANK_SIGN,CASH,KEEP,FEE,LINES,REACH} from '../data/bank.mjs';
import {CATALOGUE} from './Rides.mjs';
import {PLACES_FOR_SALE,CAP} from './Business.mjs';
import {MODELS} from './Models.mjs';
// Money that is not in the pocket. The cash stays where it always was (player.money) and everything that took cash still does; an account beside it holds what
// has been brought here. Every change is one step: check again, do it, save it. If it cannot be saved it has not happened.
const placed=new WeakMap();
const whole=n=>Number.isSafeInteger(n)&&n>0,sum=(x,top)=>Number.isFinite(x)&&x>0?Math.min(top,Math.floor(x)):0,text=(v,n=18)=>typeof v==='string'?v.replace(/[\p{C}<>&"'`]/gu,'').slice(0,n):'';
export const TYPES={in:'存入',out:'提領',pay:'付款',split:'跑單分存',rent:'房租轉入',over:'錢包放不下，轉入',old:'舊存檔超出錢包的部分',claim:'領回保管款'};
export const nt=n=>'NT$'+Math.floor(n).toLocaleString();
export class Bank{
 constructor(game,saved,cash){this.game=game;const s=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};this.balance=sum(s.balance,KEEP);this.owe=sum(s.owe,1e15);this.n=sum(s.n,1e9);
  this.log=(Array.isArray(s.log)?s.log:[]).filter(e=>e&&TYPES[e.t]&&whole(e.a)).slice(-LINES).map(e=>({t:e.t,a:e.a,c:sum(e.c,1e15),b:sum(e.b,KEEP),k:text(e.k),h:Number.isFinite(e.h)?Math.max(0,Math.min(24,e.h)):0,n:sum(e.n,1e9)}));
  this.split=s.split===true;this.auto=s.auto===true;this.goal=null;if(s.goal)this.aim(s.goal.kind,s.goal.id,true);this.cheered=s.cheered===true;this.hour=Number.isFinite(s.hour)?s.hour:null;this.place=null;
  // Older games cut everything above the wallet off when they were loaded. What was over goes into the account, once: from then on the two are saved apart.
  if(Number.isFinite(cash)&&cash>CASH){game.player.money=CASH;this.keep(Math.floor(cash)-CASH,'old')}}
 serialize(){this.settle();return{balance:this.balance,...(this.owe?{owe:this.owe}:{}),n:this.n,log:this.log,...(this.goal?{goal:this.goal}:{}),split:this.split,auto:this.auto,...(this.cheered?{cheered:true}:{}),hour:Math.round(this.game.time*100)/100}}
 get cash(){return Math.max(0,this.game.player.money)}
 get total(){return this.cash+this.balance+this.owe}
 get purse(){return Math.max(0,CASH-Math.ceil(this.cash))}
 get room(){return KEEP-this.balance}
 note(t,a,k=''){const last=this.log.at(-1),e={t,a,c:Math.floor(this.cash),b:this.balance,k,h:Math.round(this.game.time*100)/100,n:++this.n};
  // Small change that spills over again and again is one line, not twenty.
  if(t==='over'&&last?.t==='over')this.log[this.log.length-1]={...e,a:last.a+a};else this.log.push(e);if(this.log.length>LINES)this.log.splice(0,this.log.length-LINES)}
 // Into the account as far as it goes; the rest is held for the player and never thrown away.
 keep(a,t,k=''){if(!whole(a))return;const b=Math.min(a,this.room);this.balance+=b;this.owe+=a-b;this.note(t,a,k);this.reached()}
 // A reward that no longer fits in the pocket. Called every frame and before saving.
 settle(){const p=this.game.player;if(!(p.money>CASH))return;const a=Math.floor(p.money)-CASH;p.money=CASH;if(a>0){this.keep(a,'over');const now=this.game.clock;if(now-(this.toldOver??-99)>20){this.toldOver=now;this.game.emit('toast','錢包放不下了，'+nt(a)+' 轉進夜行銀號。')}}}
 // ---- where and when --------------------------------------------------------------------------------------------------------------------------
 machine(){const p=this.game.player;if(p.vehicle||this.game.dead||(p.height||0)>1.2||this.game.metro?.active||this.game.region&&this.game.region.id!=='central')return null;return ATMS.find(a=>Math.abs(a.x-p.x)<4&&Math.abs(a.z-p.z)<4&&distance(a.stand,p)<REACH)||null}
 // The counter or machine one is standing at, or null. Asked again when a transaction is confirmed.
 here(){const r=this.game.street.stores?.room;if(r?.kind==='bank'&&!this.game.player.vehicle&&!this.game.dead){const p=this.game.player,s=r.spots.filter(s=>s.k==='bank').sort((a,b)=>distance(a,p)-distance(b,p))[0];return s&&distance(s,p)<2.4?{kind:s.atm?'atm':'branch',id:s.branch,name:s.at}:null}const m=this.machine();return m?{kind:'atm',id:m.id,name:m.name}:null}
 closed(){const g=this.game;return g.persist===null?'這台裝置不讓網頁存檔，銀行先不開放交易。':g.dead?'現在不能交易。':g.specialActors?.alert.level?'你正被通緝，櫃檯和提款機都不受理。先甩開警方。':!this.here()?'請站在櫃檯或提款機前。':''}
 prompt(){const m=this.machine();return m?'夜行銀號 ATM　存錢、領錢':null}
 interact(){const m=this.machine();if(!m)return false;this.open();return true}
 open(){this.place=this.here();this.game.emit('bank-menu','')}
 // ---- one step at a time -----------------------------------------------------------------------------------------------------------------------
 // The page asks for a number before it offers a transaction and gives it back with the order. A number is good once.
 get next(){return this.n+1}
 picture(){return{money:this.game.player.money,balance:this.balance,owe:this.owe,n:this.n,log:this.log.slice(),cheered:this.cheered}}
 put({money,...o}){this.game.player.money=money;Object.assign(this,o)}
 // Saved, or taken back. Without a page around the game there is nothing to save to and nothing to undo.
 commit(before,undo){const g=this.game;if(g.persist===undefined)return true;let ok=false;try{ok=!!g.persist?.()}catch{}if(ok)return true;this.put(before);undo?.();return false}
 move(way,amount,id=this.next){const no=t=>({ok:false,why:t}),why=this.closed();if(why)return no(why);if(id!==this.next)return no('這筆已經處理過了，請看明細。');if(way!=='in'&&way!=='out'||!whole(amount))return no('請輸入大於 0 的整數。');
  if(way==='in'){if(amount>this.cash)return no('身上只有 '+nt(this.cash)+'。');if(amount>this.room)return no('帳戶最多放 '+nt(KEEP)+'，還能存 '+nt(this.room)+'。')}else{if(amount>this.balance)return no('存款只有 '+nt(this.balance)+'。');if(amount>this.purse)return no('錢包最多放 '+nt(CASH)+'，這次最多領 '+nt(this.purse)+'。')}
  const before=this.picture(),k=way==='in'?1:-1;this.game.player.money-=k*amount;this.balance+=k*amount;this.note(way,amount,this.here()?.name||'');if(!this.commit(before))return no('存檔沒有成功，這筆交易取消了，錢沒有變動。');if(way==='in')this.reached();this.game.emit('checkpoint','');return{ok:true,before,after:this.picture()}}
 claim(){const no=t=>({ok:false,why:t}),why=this.closed();if(why)return no(why);const a=Math.min(this.owe,this.room+this.purse);if(!this.owe)return no('沒有保管中的款項。');if(!a)return no('錢包和帳戶都滿了，先花掉一些再來領。');const before=this.picture(),b=Math.min(a,this.room);this.owe-=a;this.balance+=b;this.game.player.money+=a-b;this.note('claim',a);return this.commit(before)?{ok:true}:no('存檔沒有成功，款項還在保管中。')}
 // ---- paying for things ---------------------------------------------------------------------------------------------------------------------------
 // From the pocket or from the account, the whole sum from one of them. `apply` hands the thing over, `undo` takes it back should the save fail.
 can(cost,source){return source==='bank'?this.balance>=cost:this.game.player.money>=cost}
 pay(cost,{source='cash',label='',apply=null,undo=null}={}){const g=this.game,p=g.player,no=t=>{g.emit('toast',t);return false};if(!whole(cost))return no('價格不對，沒有扣款。');
  if(source==='bank'){if(g.persist===null)return no('這台裝置不讓網頁存檔，不能用存款付款。');if(g.specialActors?.alert.level)return no('你正被通緝，現在不能用存款付款。');if(this.balance<cost)return no('存款還差 '+nt(cost-this.balance)+'。不會動用現金。')}else if(source!=='cash')return no('請選擇付款方式。');else if(p.money<cost)return no('還差 '+nt(Math.ceil(cost-p.money))+'。'+(this.balance>=cost?'存款夠，可以改用存款付款。':''));
  const before=this.picture();if(source==='bank'){this.balance-=cost;this.note('pay',cost,label)}else p.money-=cost;apply?.();if(source==='cash'&&g.persist===null)return true;if(!this.commit(before,undo))return no('存檔沒有成功，沒有扣款，東西也沒有買成。');return true}
 // ---- services one may switch on at a branch ----------------------------------------------------------------------------------------------------------
 set(k,on){if(k!=='split'&&k!=='auto')return{ok:false,why:''};if(on&&this.here()?.kind!=='branch')return{ok:false,why:'到分行櫃檯才能開通。'};const why=on?this.closed():'';if(why)return{ok:false,why};const was=this[k];this[k]=!!on;if(this.game.persist===undefined||this.game.persist?.())return{ok:true};this[k]=was;return{ok:false,why:'存檔沒有成功，設定沒有變。'}}
 // The pay for a ride or a round of deliveries. Half of it goes to the account if that was asked for: the odd dollar stays in the pocket.
 earn(amount,kind){const p=this.game.player;p.money+=amount;if(!this.split||!['taxi','courier','lastbus'].includes(kind)||!whole(amount))return 0;const half=Math.floor(amount/2);if(!half||half>this.room)return 0;p.money-=half;this.balance+=half;this.note('split',half,kind==='courier'?'外送':'計程車');this.reached();return half}
 // Rent that nobody has fetched, at six in the morning. It empties the very same boxes the doorstep does, so no rent can be had twice.
 rent(){const B=this.game.street.business;let all=0;const take=[];for(const id of Object.keys(B.owned)){const r=Math.floor(Math.min(B.owned[id],(PLACES_FOR_SALE.find(q=>q.id===id)?.rate||0)*CAP));if(r>0){take.push([id,r]);all+=r}}const fee=Math.floor(all*FEE),net=all-fee;if(net<1||net>this.room)return 0;for(const[id,r]of take)B.owned[id]-=r;B.total+=net;this.balance+=net;this.note('rent',net,'手續費 '+nt(fee));this.reached();this.game.emit('cash','房租轉進銀號 +'+nt(net)+'（管理費 '+nt(fee)+'）');this.game.emit('save','');return net}
 // The machines are solid. Their boxes are put into the city when somebody comes near, once for all, and stand against walls where nothing else is.
 stand(){const g=this.game,p=g.player;if(g.clock<(this.later||0))return;this.later=g.clock+1;const B=g.boxes;if(!B?.insert)return;const done=placed.get(B)||placed.set(B,new Set()).get(B);for(const a of ATMS)if(!done.has(a.id)&&Math.abs(a.x-p.x)<140&&Math.abs(a.z-p.z)<140){done.add(a.id);const side=Math.abs(Math.sin(a.yaw))>.5;B.insert([{x:a.x,z:a.z,w:side?.52:.84,d:side?.84:.52,y:0,h:2,camera:false,layer:'atm'}])}}
 step(){this.settle();this.stand();const h=this.game.time,was=this.hour;this.hour=h;if(!this.auto||was===null||h===was)return;const past=h>was?was<6&&h>=6:h>=6||was<6;if(past)this.rent()}
 // ---- something to save for ------------------------------------------------------------------------------------------------------------------------------
 // One thing from the car list or the house list, at the price it has today. Reaching it is said once and buys nothing.
 options(){const B=this.game.street?.business;return[...PLACES_FOR_SALE.filter(q=>!B||!(q.id in B.owned)).map(q=>({kind:'home',id:q.id,name:q.name,price:q.price})),...CATALOGUE.map(c=>({kind:'ride',id:c.model,name:MODELS[c.model].name,price:c.cost}))]}
 find(kind,id){return kind==='ride'?CATALOGUE.some(c=>c.model===id)&&{name:MODELS[id].name,price:CATALOGUE.find(c=>c.model===id).cost}:kind==='home'?PLACES_FOR_SALE.find(q=>q.id===id)||null:null}
 aim(kind,id,quiet=false){if(!kind){this.goal=null;return true}if(!this.find(kind,id))return false;this.goal={kind,id};if(!quiet){this.cheered=false;this.reached()}return true}
 get target(){const q=this.goal&&this.find(this.goal.kind,this.goal.id);return q?{...this.goal,name:q.name,price:q.price,short:Math.max(0,q.price-this.balance),got:this.goal.kind==='home'&&!!this.game.street.business&&this.goal.id in this.game.street.business.owned}:null}
 reached(){const t=this.game.street?.business&&this.target;if(!t||this.cheered||t.short>0||t.got)return;this.cheered=true;this.game.emit('toast','存夠買'+t.name+'了。錢還在帳戶裡，要買再去買。')}
 // For the map and the menu of places.
 places(){const S=this.game.street.stores;return[...BRANCHES.map(b=>{const d=S?.bankDoor?.(b.building);return d&&{id:b.id,kind:'branch',name:BANK_SIGN+' '+b.name,x:d.x,z:d.z}}).filter(Boolean),...ATMS.map(a=>({id:a.id,kind:'atm',name:'ATM '+a.name,x:a.stand.x,z:a.stand.z}))]}
}
