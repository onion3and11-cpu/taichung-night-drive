import {distance,clamp,fits} from '../core.mjs';
import {ITEMS} from '../simulation.mjs';
// Money that is not a mission: places to buy, which earn while you are out, and shops that can be held up.
const place=(id,name,price,rate,x,z,note)=>({id,name,price,rate,x,z,note});
export const PLACES_FOR_SALE=[
 place('suite','繼光街老套房',2500,45,-134,140,'小，但是離機車行走路兩分鐘。'),place('tea','一中街飲料店',6000,110,-470,-326,'補習班下課那半小時，就賺回一天的房租。'),
 place('garage','沙鹿車庫',9000,165,-4048,-60,'前任房東留下一整面牆的扳手。'),place('cafe','草悟道咖啡館',14000,250,-1000,115,'客人點一杯，坐一個下午。你也可以。'),
 place('freezer','梧棲冷凍廠',22000,390,-4576,-40,'早上三點開門，漁船直接卸貨。'),place('hangar','大肚山棚廠',32000,520,-2966,-800,'直升機停在門口，鑰匙不用還。'),
 place('tower','七期高樓層',48000,760,-1225,80,'九局隊以前的辦公室。現在燈是你在關。')
];
export const HOUR=55,CAP=30;
export class Business{
 constructor(game,saved){this.game=game;const s=saved&&typeof saved==='object'?saved:{};this.owned={};for(const q of PLACES_FOR_SALE)if(s.owned&&Object.hasOwn(s.owned,q.id))this.owned[q.id]=clamp(Number(s.owned[q.id])||0,0,q.rate*CAP);this.robbed=new Map();this.hold=0;this.total=Number.isFinite(s.total)?clamp(s.total,0,1e8):0;
  const nodes=(game.pedestrianManager?.nodes||[]).filter(n=>n.links.length);this.places=PLACES_FOR_SALE.map(q=>{const n=nodes.filter(n=>Math.abs(n.x-q.x)<70&&Math.abs(n.z-q.z)<70&&fits(n.x,n.z,0,'foot',game.boxes,.7)).sort((a,b)=>distance(a,q)-distance(b,q))[0];return{...q,...(n?{x:n.x,z:n.z}:fits(q.x,q.z,0,'foot',game.boxes)?{}:{x:q.x,z:q.z})}});this.spawns()}
 serialize(){return{owned:Object.fromEntries(Object.entries(this.owned).map(([k,v])=>[k,Math.round(v)])),total:Math.round(this.total)}}
 // Owned places are where you wake up.
 spawns(){const g=this.game;g.safeSpawns=[...(this.base||(this.base=g.safeSpawns)),...this.places.filter(q=>q.id in this.owned).map(q=>({id:'home-'+q.id,x:q.x,z:q.z,yaw:0}))]}
 near(){const p=this.game.player;return p.vehicle||p.height>1?null:this.places.find(q=>distance(q,p)<2.6)||null}
 prompt(){const q=this.near(),g=this.game;if(!q||g.street.missions.active)return null;if(q.id in this.owned)return'進屋休息'+(this.owned[q.id]>=1?'，收 NT$'+Math.floor(this.owned[q.id]).toLocaleString():'');return'買下「'+q.name+'」· NT$'+q.price.toLocaleString()}
 interact(){const g=this.game,p=g.player,q=this.near();if(!q||g.street.missions.active)return false;if(g.specialActors.alert.level){g.emit('toast','先甩開警方。');return true}
  if(!(q.id in this.owned)){// With enough in the account there is a choice to make; without it everything is as it always was.
   if(g.street.bank.balance>=q.price){this.offer=q;g.emit('estate-menu','');return true}if(p.money<q.price){g.emit('toast','還差 NT$'+(q.price-p.money).toLocaleString()+'。'+q.note);return true}this.buy(q.id);return true}
  const cash=Math.floor(this.owned[q.id]);this.owned[q.id]-=cash;p.money+=cash;this.total+=cash;p.hp=100;p.stamina=100;g.time=g.time>=6&&g.time<17?18.4:7;g.emit('rest','',{});g.emit(cash?'cash':'toast',cash?'收租 +NT$'+cash.toLocaleString():'睡了一覺。',{});g.emit('save','');return true}
 buy(id,source='cash'){const g=this.game,q=this.near();if(!q||q.id!==id||id in this.owned||g.street.missions.active||g.specialActors.alert.level)return false;if(!g.street.bank.pay(q.price,{source,label:q.name,apply:()=>{this.owned[id]=0},undo:()=>{delete this.owned[id]}}))return false;this.spawns();g.emit('mission-pass','',{title:q.name,reward:-q.price,note:(source==='bank'?'從存款扣款　':'')+'每小時進帳 NT$'+q.rate,bought:true});g.emit('save','');return true}
 step(dt){const g=this.game,p=g.player;for(const q of this.places)if(q.id in this.owned)this.owned[q.id]=Math.min(q.rate*CAP,this.owned[q.id]+q.rate*dt/HOUR);
  // Holding a gun on a shop counter for a moment is enough.
  const c=g.getCombat(),gun=ITEMS[p.weapon].kind==='gun',s=!p.vehicle&&gun&&c.aiming&&!g.street.missions.active&&(g.street?.stores?g.street.stores.held():(g.ammoShop?.shops||[]).find(s=>distance(s,p)<4.6&&(s.region||'central')===(g.region?.id||'central')));
  if(!s||(this.robbed.get(s.id)||-1e9)>g.clock-300){this.hold=0;if(s&&!this.told){this.told=true;g.emit('toast','這家店剛被搶過，收銀機是空的。')}return}this.told=false;this.hold+=dt;if(this.hold>.25&&!this.scared){this.scared=true;g.emit('toast','「錢都給你！別開槍！」')}if(this.hold<1.9)return;this.hold=0;this.scared=false;this.robbed.set(s.id,g.clock);if(g.street.stores?.room)g.street.stores.scared=true;const cash=280+Math.floor(g.random()*9)*70;p.money+=cash;this.robberies=(this.robberies||0)+1;g.emit('feat','',{title:'+NT$'+cash,detail:s.name+'報警了',small:true});g.emit('cash-out','');g.street.setHeat(2);c.alarm(p,30)}
}
