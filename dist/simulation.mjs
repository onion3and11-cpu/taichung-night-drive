import {tuned} from './street/Models.mjs';
import {NEW_ITEMS} from './data/goods.mjs';
import {besideRoad,softLoss,SOFT} from './data/ground.mjs';
import {shoulder,PLACES,ROADS,clamp,distance,blocked,award,readSave,fits,sweepMove,visibleLine,sees,route,nodePos,angleDelta,samplesAt,safeVehicleExit,footPathClear,bodiesOverlap,onSteps} from './core.mjs';
export const HANDLING={
 bike:{max:60/3.6,reverse:8/3.6,accel:3.8,brake:8.5,steer:1.55},
 car:{max:80/3.6,reverse:12/3.6,accel:4.2,brake:10,steer:1.15},
 traffic:{cruise:32/3.6},gang:{max:45/3.6},police:{max:65/3.6},policeFoot:{max:5.5}
};
export const AMMO_RESERVE_LIMIT=120;
export const PLAYER_MOVEMENT={walk:3.4,run:8.4,aim:2.6};
export const ITEMS={
 fist:{name:'徒手',kind:'melee',range:2.1,damage:26,cool:.62},
 bat:{name:'球棒',kind:'melee',range:3,damage:42,cool:.85},
 knife:{name:'戰術短刀',kind:'melee',range:1.8,damage:34,cool:.32},
 machete:{name:'長刀',kind:'melee',range:2.7,damage:55,cool:.8},
 crowbar:{name:'撬棍',kind:'melee',range:2.5,damage:38,cool:.55},
 hammer:{name:'鐵鎚',kind:'melee',range:1.8,damage:60,cool:1.05},
 pistol:{name:'制式手槍',kind:'gun',range:90,damage:35,cool:.25,mag:12,reload:1.2},
 heavyPistol:{name:'重型手槍',kind:'gun',range:95,damage:55,cool:.48,mag:7,reload:1.6},
 revolver:{name:'左輪手槍',kind:'gun',range:100,damage:70,cool:.7,mag:6,reload:2.3},
 compact:{name:'袖珍手槍',kind:'gun',range:45,damage:24,cool:.22,mag:10,reload:1},
 smg:{name:'衝鋒槍',kind:'gun',range:65,damage:19,cool:.1,mag:30,reload:1.8},
 microSmg:{name:'微型衝鋒槍',kind:'gun',range:40,damage:15,cool:.075,mag:24,reload:1.5},
 rifle:{name:'突擊步槍',kind:'gun',range:135,damage:30,cool:.15,mag:30,reload:2},
 carbine:{name:'卡賓步槍',kind:'gun',range:110,damage:27,cool:.12,mag:24,reload:1.8},
 shotgun:{name:'泵動霰彈槍',kind:'gun',range:28,damage:95,cool:1,mag:6,reload:2.6},
 autoShotgun:{name:'連發霰彈槍',kind:'gun',range:22,damage:62,cool:.45,mag:8,reload:2.8},
 marksman:{name:'精準步槍',kind:'gun',range:180,damage:80,cool:.85,mag:10,reload:2.5},
 sniper:{name:'狙擊步槍',kind:'gun',range:240,damage:130,cool:1.5,mag:5,reload:3},
 bandage:{name:'繃帶',kind:'heal',amount:20},
 firstaid:{name:'急救包',kind:'heal',amount:50},
 medkit:{name:'大型醫療包',kind:'heal',amount:100},
 vest:{name:'輕型護甲',kind:'armor',amount:40},
 armor:{name:'重型護甲',kind:'armor',amount:100},
 drink:{name:'能量飲料',kind:'stamina',amount:100},
 ammoBox:{name:'彈藥箱',kind:'ammo',amount:60},
 tea:{name:'珍珠奶茶',kind:'heal',amount:25},
 snack:{name:'鹹酥雞',kind:'heal',amount:35},
 torch:{name:'手電筒',kind:'tool'},
 umbrella:{name:'雨傘',kind:'tool'},
 phone:{name:'手機',kind:'tool'},
 cracker:{name:'鞭炮',kind:'throw'},
 smoke:{name:'煙霧罐',kind:'throw'},
 ...NEW_ITEMS
};
const weapons=ITEMS;
// Owned for good, as opposed to used up.
export const KEPT=new Set(['gun','melee','tool']);
const DEFAULT_SLOTS=['pistol','smg','shotgun','knife','medkit','armor'];
export function itemDetail(i){return i.kind==='gun'?`傷害 ${i.damage} · 彈匣 ${i.mag} · 射程 ${i.range}m`:i.kind==='melee'?`傷害 ${i.damage} · 距離 ${i.range}m`:i.kind==='heal'?`恢復生命 +${i.amount}`:i.kind==='armor'?`護甲 +${i.amount}`:i.kind==='ammo'?'所有槍械備彈 +60':i.kind==='tool'?'隨身工具':i.kind==='repair'?'車況 +'+i.amount+'%':i.kind==='throw'?'投擲':'恢復體力 +100'}

export const JOBS=[{id:'delivery',name:'老城送餅',from:0,to:1,reward:280,limit:120,desc:'從車站取件，送到第二市場。'},{id:'nightdelivery',name:'夜市急件',from:1,to:5,reward:450,limit:165,desc:'把市場的食材送往逢甲夜市。'},{id:'sightseeing',name:'城市巡遊',from:3,to:4,reward:220,limit:100,desc:'從草悟道出發，抵達歌劇院。'}];
export function signalGreen(axis,t){const phase=t%22;return axis==='z'?phase<9:phase>=11&&phase<20}
export class Game{
 constructor(obstacles=[],raw=null,random=Math.random){
  this.boxes=obstacles;this.random=random;this.events=[];this.clock=0;this.time=17.5;this.entities=[];this.nextId=1;this.wanted=0;this.heat=0;this.search=0;this.lastCrime=null;this.spawn=8;this.policeSpawn=0;this.cool=0;this.attack=null;this.reload=0;this.job=null;this.completed=0;this.saved=false;this.dead=0;
  const old=readSave(raw);this.player={id:'player',x:40,z:276,yaw:0,speed:0,hp:100,money:old.money,visited:old.visited,vehicle:'bike0',inv:3,weapon:'fist',ammo:12,reserve:60,height:0,vy:0,stamina:100};
  this.vehicles=[{id:'bike0',type:'bike',x:40,z:276,yaw:0,speed:0,hp:100,owned:true,occupied:true},{id:'car0',type:'car',x:55,z:280,yaw:Math.PI/2,speed:0,hp:100,owned:true},{id:'car1',type:'car',x:115,z:100,yaw:Math.PI/2,speed:0,hp:100,owned:true}];
  for(let i=0;i<12;i++){const axis=i%2?'x':'z',road=ROADS[(i*3)%5],dir=i%4<2?1:-1,t=25+(i*31)%340;this.vehicles.push({id:'traffic'+i,type:'car',x:axis==='x'?t:road-dir*5,z:axis==='z'?t:road+dir*5,yaw:axis==='z'?(dir>0?0:Math.PI):(dir>0?Math.PI/2:-Math.PI/2),speed:0,hp:100,owned:false,traffic:true,axis,road,dir,t,impact:0})}
  for(let i=0;i<22;i++){const r=ROADS[i%5],z=20+(i*17)%350;this.entities.push({id:'ped'+i,kind:'ped',x:r+14,z,yaw:i%2?Math.PI:0,dir:i%2?-1:1,hp:100,cool:0,stun:0,flee:0,anchor:r+14})}
  this.inventory=Object.fromEntries(Object.entries(ITEMS).map(([id,i])=>[id,{count:i.price||NEW_ITEMS[id]?0:KEPT.has(i.kind)?1:5,ammo:i.mag||0,reserve:i.kind==='gun'?i.price?0:60:0}]));this.slots=[...DEFAULT_SLOTS];this.selectedSlot=0;this.player.armor=0;
  this.restore(raw);this.restoreInventory(raw);this.syncVehicle();
 }
 emit(type,text,extra={}){this.events.push({type,text,...extra})}
 drain(){const e=this.events;this.events=[];return e}
 // Legs need a moment to get going, to stop, and to turn round. Speed is a vector that chases the stick.
 stroll(p,wx,wz,dt,aim,run){const a=(p.swim?7:p.height>(p.deck||0)+.05?5:wx||wz?aim!==null?34:24:30)*dt,ex=wx-(p.mx||0),ez=wz-(p.mz||0),e=Math.hypot(ex,ez),k=e>a?a/e:1;p.mx=(p.mx||0)+ex*k;p.mz=(p.mz||0)+ez*k;
  if(aim!==null)p.yaw=aim;else if(wx||wz){const d=angleDelta(p.yaw,Math.atan2(wx,wz));p.yaw=angleDelta(0,p.yaw+clamp(d,-dt*(9+Math.abs(d)*4),dt*(9+Math.abs(d)*4)))}
  if(Math.abs(p.mx)+Math.abs(p.mz)<.02){p.mx=p.mz=0;p.speed=0}else{const m=sweepMove(p,p.mx*dt,p.mz*dt,this.boxes);p.speed=m.distance/dt;if(m.collision){const s=Math.hypot(p.mx,p.mz)||1,r=Math.min(1,p.speed/s+.15);p.mx*=r;p.mz*=r}}
  p.stamina=this.config?.unlimitedSprint?100:clamp(p.stamina+(run?-17:wx||wz?10:18)*dt,0,100)}
 // Over a low wall, a bench or a rail in one go: a hand down, legs across.
 vault(){const p=this.player,s=Math.sin(p.yaw),c=Math.cos(p.yaw);let wall=null;for(let d=.5;d<1.5&&!wall;d+=.12)for(const b of this.boxes.query?.(p.x+s*d,p.z+c*d,.1)||[])if(b.solid!==false&&!(b.over&&b.y>(p.deck||0)+1.6)&&Math.abs(p.x+s*d-b.x)<b.w/2+.12&&Math.abs(p.z+c*d-b.z)<b.d/2+.12){const h=(b.y||0)+b.h-(p.deck||0);if((b.y||0)<(p.deck||0)+.6&&h>.3){wall={h,d};break}}
  if(!wall||wall.h>1.45)return false;for(let d=wall.d+.5;d<3.7;d+=.15){const q={x:p.x+s*d,z:p.z+c*d};if(!fits(q.x,q.z,0,'foot',this.boxes,.43,p.deck||0)||this.vehicles.some(v=>v.active!==false&&bodiesOverlap({...q,height:p.height||0},'foot',v,v.type,.05)))continue;for(let k=.2;k<d;k+=.15)for(const b of this.boxes.query?.(p.x+s*k,p.z+c*k,.1)||[])if(b.solid!==false&&(b.y||0)+b.h-(p.deck||0)>1.45&&Math.abs(p.x+s*k-b.x)<b.w/2+.2&&Math.abs(p.z+c*k-b.z)<b.d/2+.2)return false;p.vault={t:0,dur:.36+d*.12,x0:p.x,z0:p.z,x1:q.x,z1:q.z,h:Math.max(.5,wall.h),v:Math.max(2.4,p.speed)};this.attack=null;this.emit('vault','');return true}return false}
 // Stand on the raised road under one's feet, if there is one.
 onDeck(){const p=this.player,D=this.boxes.decks;if(!D)return 0;const f=D.floor(p.x,p.z,p.height||0,.75,!!p.vehicle),was=p.deck||0;p.deck=f;if(f>.01&&!(p.vy>0)&&p.height<=f+(was>0&&!p.vy?.35:.06)){p.height=f;p.vy=0;if(!p.vehicle)p.roof=true}else if(!p.vehicle&&p.roof&&was>0&&f<=.01&&p.height<=.12&&!p.vy){p.height=0;p.roof=false}return f}
 activeVehicle(){return this.vehicles.find(v=>v.id===this.player.vehicle)}
 night(){return this.time>=22||this.time<5}
 syncVehicle(){const v=this.activeVehicle();if(v){if(!v.craft)v.h=v.deck=this.player.deck||0;v.x=this.player.x;v.z=this.player.z;v.yaw=this.player.yaw;v.speed=this.player.speed;v.occupied=true}}
 serialize(){this.stashAmmo();return JSON.stringify({version:2,inventory:this.inventory,slots:this.slots,selectedSlot:this.selectedSlot,armor:this.player.armor,money:this.player.money,visited:this.player.visited,player:{x:this.player.x,z:this.player.z,yaw:this.player.yaw,hp:this.player.hp,weapon:this.player.weapon,ammo:this.player.ammo,reserve:this.player.reserve,vehicle:this.player.vehicle},vehicles:this.vehicles.filter(v=>v.owned).map(v=>({id:v.id,type:v.type,x:v.x,z:v.z,yaw:v.yaw,hp:v.hp})),time:this.time,wanted:this.wanted,heat:this.heat,completed:this.completed,dead:this.dead,job:this.job})}
 // The raised road, stair or floor something was saved on, if there still is one at that height. The low end of a slip road counts too:
 // seen from the street it is a wall, and whoever saved there used to lose the car.
 levelAt(q,deck){const h=Number(deck)||0,D=this.boxes.decks;if(!(h>.05)||!D||!Number.isFinite(q.x)||!Number.isFinite(q.z))return 0;const y=D.floor(q.x,q.z,h+.6);return Math.abs(y-h)<.7?y:0}
 restore(raw){try{const s=JSON.parse(raw);if(s?.version!==2)return;const p=s.player||{};this.time=Number.isFinite(s.time)?clamp(s.time,0,23.999):17.5;this.wanted=clamp(Math.floor(s.wanted)||0,0,5);this.heat=clamp(Number(s.heat)||0,0,200);this.completed=clamp(Math.floor(s.completed)||0,0,100000);this.dead=s.dead>0?2.5:0;
  for(const v of this.vehicles)v.occupied=false;
  for(const v of Array.isArray(s.vehicles)?s.vehicles.slice(0,30):[]){if(!v||!['bike','car'].includes(v.type)||typeof v.id!=='string'||!Number.isFinite(v.x)||!Number.isFinite(v.z)||!Number.isFinite(v.yaw)||!fits(v.x,v.z,v.yaw,v.type,this.boxes,.43,this.levelAt(v,v.deck)))continue;let target=this.vehicles.find(t=>t.id===v.id);if(!target){target={id:v.id,type:v.type};this.vehicles.push(target)}Object.assign(target,{x:v.x,z:v.z,yaw:v.yaw,hp:clamp(Number.isFinite(v.hp)?v.hp:100,0,100),speed:0,owned:true,traffic:false,occupied:false});if(this.levelAt(v,v.deck))target.h=target.deck=this.levelAt(v,v.deck)}
  const vehicle=this.vehicles.find(v=>v.id===p.vehicle&&v.owned),type=vehicle?.type||'foot';if(Number.isFinite(p.x)&&Number.isFinite(p.z)&&Number.isFinite(p.yaw)&&fits(p.x,p.z,p.yaw,type,this.boxes,.43,this.levelAt(p,s.deck))){Object.assign(this.player,{x:p.x,z:p.z,yaw:p.yaw,vehicle:vehicle?.id||null,hp:clamp(Number(p.hp)||1,1,100),ammo:clamp(Math.floor(p.ammo)||0,0,12),reserve:clamp(Math.floor(p.reserve)||0,0,120),weapon:Object.hasOwn(weapons,p.weapon)?p.weapon:'fist'});}if(s.job&&JOBS.some(j=>j.id===s.job.id)&&Number.isFinite(s.job.remaining)&&s.job.remaining>0)this.job={id:s.job.id,stage:s.job.stage==='deliver'?'deliver':'pickup',remaining:Math.min(300,s.job.remaining)};
  if(this.wanted)this.lastCrime={x:this.player.x,z:this.player.z};
 }catch{}}
 target(){if(this.job){const j=JOBS.find(j=>j.id===this.job.id);return PLACES[this.job.stage==='pickup'?j.from:j.to]}return PLACES.find(p=>!this.player.visited.includes(p.name))||null}
 interact(){const p=this.player;if(this.dead)return;const place=PLACES.find(l=>distance(p,l)<6&&visibleLine(p,l,this.boxes));if(!place){this.emit('toast','靠近金色地標後按 E。');return}if(Math.abs(p.speed)>1.5){this.emit('toast','請先停穩，再與地標互動。');return}
  if(this.job){const j=JOBS.find(j=>j.id===this.job.id),target=PLACES[this.job.stage==='pickup'?j.from:j.to];if(place.name===target.name){if(this.job.stage==='pickup'){this.job.stage='deliver';this.emit('mission','已取件，前往'+PLACES[j.to].name+'。')}else{p.money+=j.reward;this.completed++;this.job=null;this.emit('mission','任務完成！獲得 NT$'+j.reward);this.emit('save','')}return}}
  const result=award(p,place);this.emit('toast',result==='stamp'?'城市印記 '+place.name+' · +NT$100':result==='food'?place.food+' · 體力 +35 · -NT$40':result==='full'?'體力已滿，不需要購買食物。':result==='poor'?'現金不足，接任務或探索新地標賺錢。':place.desc);this.emit('save','')
 }
 acceptJob(id){if(this.job){this.emit('toast','先完成目前的任務，或在任務表中取消。');return false}const j=JOBS.find(j=>j.id===id);if(!j)return false;this.job={id,stage:'pickup',remaining:j.limit};this.emit('mission','已接取「'+j.name+'」，前往'+PLACES[j.from].name+'取件。');return true}
 cancelJob(){if(this.job){this.job=null;this.emit('toast','任務已取消，可重新接取。')}}
 canReach(p,t){return distance(p,t)<4+(t.long?t.long*.7:0)&&footPathClear(p,t,this.boxes,undefined,p.deck||0)}
 howFar(p,t){return distance(p,t)}
 switchVehicle(){const p=this.player;if(this.dead)return;const v=this.activeVehicle();if(v){if(Math.abs(p.speed)>1.5){this.emit('toast','車輛還在移動，先煞停再下車。');return false}const safe=safeVehicleExit(p,v,this.vehicles,this.boxes,this.entities);if(!safe){this.emit('toast','車門兩側被擋住，請移到空曠處。');return false}this.syncVehicle();v.occupied=false;v.speed=0;p.vehicle=null;p.x=safe.x;p.z=safe.z;p.speed=0;p.height=p.deck=p.deck||0;p.ph=p.height;p.roof=p.deck>.01;p.vy=0;this.emit('toast','已下車。靠近機車或汽車按 F 上車。');return true}
  const near=this.vehicles.filter(t=>t.active!==false&&!t.occupied&&!t.burnt&&!t.flat&&!t.display&&Math.abs(t.speed)<1.5&&Math.abs((t.h||0)-(p.height||0))<1.6&&this.canReach(p,t)).sort((a,b)=>this.howFar(p,a)-this.howFar(p,b))[0];if(!near){this.emit('toast','走近停穩的機車或汽車，再按 F。');return false}if(!near.owned&&!near.gift&&this.witness(p))this.crime(32,p);this.attack=null;near.traffic=false;near.owned=true;near.occupied=true;p.vehicle=near.id;p.x=near.x;p.z=near.z;p.yaw=near.yaw;p.speed=0;p.mx=p.mz=0;p.vault=null;p.lift=0;p.height=p.deck=near.deck||0;p.ph=p.height;p.roof=false;p.vy=0;near.steer=0;this.emit('toast',near.type==='car'?'已進入汽車。W 油門、S 煞車／倒車、空白鍵手煞車。':'已騎上機車。');return true;
 }
 witness(at){return this.entities.some(e=>e.hp>0&&distance(e,at)<50&&visibleLine(e,at,this.boxes))}
 crime(amount,at){this.heat=clamp(this.heat+amount,0,200);this.wanted=Math.max(this.wanted,Math.min(5,Math.ceil(this.heat/35)));this.lastCrime={x:at.x,z:at.z};this.search=0;this.emit('crime','已引發 '+this.wanted+' 星通緝。離開警方視線後躲避搜索。')}
 hurt(amount){if(this.player.inv>0||this.dead)return;const absorbed=Math.min(this.player.armor||0,amount);this.player.armor-=absorbed;amount-=absorbed;this.player.hp=clamp(this.player.hp-amount,0,100);this.player.inv=.8;this.emit('damage','', {amount});if(this.player.hp===0){this.dead=2.5;this.reload=0;this.attack=null;this.player.speed=0;this.emit('death','失去意識 · 正在救援…')}}
 rescue(manual=false){if(manual&&(this.wanted||this.entities.some(e=>e.kind!=='ped'&&e.state==='chase'&&distance(e,this.player)<50))){this.emit('toast','追捕中無法快速返回，先甩開追兵。');return false}const p=this.player;p.money=Math.max(0,p.money-50);if(this.job){this.job=null;this.emit('mission','救援中止了任務，可在任務表重新接取。')}this.reload=0;this.attack=null;this.cool=0;for(const v of this.vehicles)v.occupied=false;Object.assign(p,{x:40,z:276,yaw:0,speed:0,hp:100,vehicle:'bike0',inv:5,height:0,deck:0,vy:0,stamina:100});const bike=this.vehicles.find(v=>v.id==='bike0');bike.hp=100;bike.brokenReported=false;this.syncVehicle();this.wanted=0;this.heat=0;this.search=0;this.lastCrime=null;this.entities=this.entities.filter(e=>e.kind==='ped');this.spawn=12;this.dead=0;this.emit('toast','返回車站並恢復體力 · 救援費最多 NT$50');this.emit('save','');return true}
 changeTime(){if(this.wanted||this.entities.some(e=>e.kind==='gang'&&e.state==='chase'&&distance(e,this.player)<60)){this.emit('toast','追逐中無法切換時間。');return false}this.time=this.night()?12:22;this.emit('toast',this.night()?'深夜開始，留意街上的夜行球棒隊。':'回到白天。');return true}
 stashAmmo(){const i=ITEMS[this.player.weapon];if(i?.kind==='gun')Object.assign(this.inventory[this.player.weapon],{ammo:this.player.ammo,reserve:this.player.reserve})}
 restoreInventory(raw){let s;try{s=JSON.parse(raw)}catch{}
  if(s?.inventory){for(const [id,i] of Object.entries(ITEMS)){const v=s.inventory[id];if(!v)continue;const n=(x,max)=>clamp(Number.isFinite(x)?Math.floor(x):0,0,max);this.inventory[id]={count:KEPT.has(i.kind)?i.price?n(v.count,1):1:n(v.count,99),ammo:n(v.ammo,i.mag||0),reserve:n(v.reserve,AMMO_RESERVE_LIMIT)}}if(Array.isArray(s.slots)&&s.slots.length===6)this.slots=s.slots.map((id,k)=>Object.hasOwn(ITEMS,id)?id:DEFAULT_SLOTS[k]);this.selectedSlot=Number.isInteger(s.selectedSlot)?clamp(s.selectedSlot,0,5):0;this.player.armor=clamp(Number.isFinite(s.armor)?s.armor:0,0,100)}
  else if(s?.player){const oldWeapon=Object.hasOwn(ITEMS,s.player.weapon)?s.player.weapon:'pistol';if(oldWeapon==='pistol')Object.assign(this.inventory.pistol,{ammo:this.player.ammo,reserve:this.player.reserve});const found=this.slots.indexOf(oldWeapon);this.selectedSlot=found<0?0:found;if(found<0)this.slots[0]=oldWeapon}
  this.player.weapon=this.slots[this.selectedSlot];const v=this.inventory[this.player.weapon];this.player.ammo=v.ammo;this.player.reserve=v.reserve
 }
 selectSlot(index){if(this.street?.cannon?.on)this.street.cannon.switch(false);if(!Number.isInteger(index)||index<0||index>5||this.dead)return false;return this.selectWeapon(this.slots[index],index)}
 assignSlot(index,id){if(this.dead||!Number.isInteger(index)||index<0||index>5||!Object.hasOwn(ITEMS,id)||!this.inventory[id]?.count)return false;this.slots[index]=id;if(index===this.selectedSlot)this.selectWeapon(id,index);this.emit('save','');return true}
 selectWeapon(name,index=this.slots.indexOf(name)){if(!Object.hasOwn(ITEMS,name)||!this.inventory[name]?.count||this.dead)return false;if(name===this.player.weapon){if(index>=0)this.selectedSlot=index;return true}this.stashAmmo();this.reload=0;this.player.weapon=name;if(index>=0)this.selectedSlot=index;else this.slots[this.selectedSlot]=name;this.attack=null;const v=this.inventory[name];this.player.ammo=v.ammo;this.player.reserve=v.reserve;this.emit('toast',ITEMS[name].name);return true}
 useItem(){const p=this.player,i=ITEMS[p.weapon],v=this.inventory[p.weapon];if(this.dead||this.cool>0||!v?.count)return false;let key=i.kind==='heal'?'hp':i.kind==='armor'?'armor':i.kind==='stamina'?'stamina':null;if(key){if(p[key]>=100){this.emit('toast','狀態已滿，沒有消耗道具。');return false}p[key]=Math.min(100,p[key]+i.amount)}else if(i.kind==='ammo'){this.stashAmmo();const guns=Object.keys(ITEMS).filter(id=>ITEMS[id].kind==='gun'&&this.inventory[id].count&&this.inventory[id].reserve<AMMO_RESERVE_LIMIT);if(!guns.length){this.emit('toast','備彈已滿。');return false}for(const id of guns)this.inventory[id].reserve=Math.min(AMMO_RESERVE_LIMIT,this.inventory[id].reserve+i.amount)}else return false;v.count--;this.cool=.5;this.emit('toast','已使用 '+i.name);this.emit('save','');return true}
 reloadGun(){const i=ITEMS[this.player.weapon];if(i.kind!=='gun'||this.reload>0||this.player.ammo>=i.mag||!this.player.reserve||this.dead)return;this.reload=i.reload;this.emit('toast','裝填中…')}

 jump(){if(this.player.chute==='free'&&this.player.vy<-2){this.player.chute='open';this.emit('chute','');return}if(this.player.vehicle||this.player.height>0&&!(this.player.roof&&!this.player.vy)||this.dead||this.player.swim||this.player.vault)return;if(this.street&&this.vault())return;this.player.vy=5.2}
 attackStart(aimedTarget=null){const p=this.player;if(this.dead||this.cool>0||this.reload>0)return;if(p.vehicle&&['gun','melee'].includes(ITEMS[p.weapon].kind)){this.emit('toast','先下車才能使用武器。');return}const w=weapons[p.weapon];if(!['gun','melee'].includes(w.kind)){this.useItem();return}this.cool=w.cool;if(w.kind==='gun'){if(p.ammo===0){this.reloadGun();return}p.ammo--;this.emit('shot','',{target:aimedTarget});const e=this.entities.find(e=>e.id===aimedTarget&&e.hp>0);if(e&&distance(p,e)<w.range&&visibleLine(p,e,this.boxes))this.damageEntity(e,w.damage);if(this.witness(p))this.crime(12,p);return}this.attack={remaining:.18,weapon:p.weapon};this.emit('swing','')}
 damageEntity(e,amount){const p=this.player;e.hp=Math.max(0,e.hp-amount);e.stun=.45;e.flee=6;if(e.kind==='police')this.crime(30,p);else if(e.kind==='ped'&&this.witness(e))this.crime(22,p);else if(e.kind==='gang'){e.lastSeen={x:p.x,z:p.z};e.memory=8;e.state='chase'}const d=Math.max(.01,distance(e,p));sweepMove(e,(e.x-p.x)/d*.6,(e.z-p.z)/d*.6,this.boxes,'foot');if(e.hp<=0){e.down=7;this.emit('toast',e.kind==='gang'?'追兵倒下了。':e.kind==='police'?'警方正在呼叫增援。':'行人倒下，周圍民眾正在逃離。')}else this.emit('hit','')}
 meleeResolve(){const p=this.player,w=weapons[this.attack.weapon];const targets=this.entities.filter(e=>e.hp>0&&distance(p,e)<w.range&&Math.abs(angleDelta(p.yaw,Math.atan2(e.x-p.x,e.z-p.z)))<.9&&visibleLine(p,e,this.boxes)).sort((a,b)=>distance(p,a)-distance(p,b));if(targets[0])this.damageEntity(targets[0],w.damage);this.attack=null}
 spawnAgent(kind){const p=this.player;let candidates=Array.from({length:25},(_,i)=>nodePos(i)).filter(q=>distance(p,q)>70&&distance(p,q)<170&&!sees({x:p.x,z:p.z,yaw:p.yaw},q,this.boxes,200,Math.PI*.8));if(!candidates.length)return false;const q=candidates[Math.floor(this.random()*candidates.length)],police=kind==='police';if(this.entities.some(e=>distance(e,q)<5))return false;const e={id:'agent'+this.nextId++,kind,x:q.x,z:q.z,yaw:0,speed:0,hp:police?110:85,cool:0,stun:0,memory:0,lastSeen:police&&this.lastCrime?{...this.lastCrime}:null,state:police?'investigate':'patrol',mounted:police,dismount:0,path:[],goal:null,repath:0,windup:0};this.entities.push(e);return true}
 navigate(e,goal,dt,speed){if(!goal){e.speed=0;return}e.repath-=dt;const travel=e.kind==='police'?(e.mounted?'car':'foot'):'bike';const changed=!e.goal||distance(e.goal,goal)>8;if((changed||!e.path.length)&&e.repath<=0){e.path=route(e,goal,this.boxes,travel);e.goal={x:goal.x,z:goal.z};e.repath=1.6}while(e.path.length&&distance(e,e.path[0])<1.2)e.path.shift();const next=e.path[0];if(!next){e.speed=0;return}const a=Math.atan2(next.x-e.x,next.z-e.z),delta=angleDelta(e.yaw,a);const turnRate=travel==='foot'?7:2.6;const yaw=e.yaw+clamp(delta,-dt*turnRate,dt*turnRate);if(fits(e.x,e.z,yaw,travel,this.boxes))e.yaw=yaw;const desired=Math.min(speed*clamp(1-Math.abs(delta)/1.5,0,1),distance(e,next)/dt);e.speed=travel==='foot'?desired:Math.max(0,(e.speed||0)+clamp(desired-(e.speed||0),-12*dt,4*dt));if(e.kind==='police'&&e.mounted){const forward={x:Math.sin(e.yaw),z:Math.cos(e.yaw)};if([this.player,...this.entities.filter(t=>t!==e&&t.hp>0),...this.vehicles].some(t=>{const dx=t.x-e.x,dz=t.z-e.z,along=dx*forward.x+dz*forward.z,side=Math.abs(dx*forward.z-dz*forward.x);return along>=0&&along<6+e.speed*e.speed/20&&side<3}))e.speed=0;}const r=sweepMove(e,Math.sin(e.yaw)*e.speed*dt,Math.cos(e.yaw)*e.speed*dt,this.boxes,travel);if(r.collision){e.path=[];e.repath=Math.min(e.repath,.2);e.speed=0}}
 agentStep(e,dt){if(e.hp<=0){e.down-=dt;return false}e.cool=Math.max(0,e.cool-dt);e.stun=Math.max(0,e.stun-dt);e.dismount=Math.max(0,(e.dismount||0)-dt);const p=this.player,visible=sees(e,p,this.boxes,e.kind==='police'?70:42,Math.PI*.9);if(visible){e.lastSeen={x:p.x,z:p.z};e.memory=e.kind==='police'?15:8;e.state='chase'}else e.memory=Math.max(0,e.memory-dt);
 let target=null;if(e.memory>0&&e.lastSeen){target=e.lastSeen;if(!visible)e.state='search'}else if(e.kind==='police'&&e.lastSeen&&distance(e,e.lastSeen)>4){e.state='investigate';target=e.lastSeen}else{e.state=e.kind==='police'?'search':'patrol';if(!e.patrol||distance(e,e.patrol)<4)e.patrol=nodePos(Math.floor(this.random()*25));target=e.patrol}
 if(e.kind==='police'&&e.mounted&&visible&&distance(e,p)<15){const exits=[1,-1].map(side=>({x:e.x+Math.cos(e.yaw)*2*side,z:e.z-Math.sin(e.yaw)*2*side}));const exit=exits.find(q=>fits(q.x,q.z,e.yaw,'foot',this.boxes));if(!exit){e.speed=0;return visible}e.parked={x:e.x,z:e.z,yaw:e.yaw};e.mounted=false;Object.assign(e,exit);e.dismount=.8;e.speed=0;e.path=[];e.repath=0;this.emit('toast','警方已停車下車，正在徒步追捕。')}
 if(e.stun>0){e.windup=0;e.speed=0;}if(e.stun<=0&&e.windup<=0&&e.dismount<=0)this.navigate(e,target,dt,e.kind==='police'?(e.mounted?HANDLING.police.max:HANDLING.policeFoot.max):(visible?HANDLING.gang.max:6));
 if(e.windup>0){e.windup-=dt;if(e.windup<=0&&!e.mounted&&e.dismount<=0&&e.stun<=0&&distance(e,p)<3.2&&visibleLine(e,p,this.boxes)){this.hurt(e.kind==='police'?12:15);e.cool=1.8}}
 else if(!e.mounted&&e.dismount<=0&&visible&&distance(e,p)<3&&e.cool<=0&&e.stun<=0){e.windup=.5;e.speed=0;e.cool=1.8;this.emit('enemySwing','',{id:e.id})}return visible;
 }
 vehicleCollision(p,v){if(v.active===false)return false;const kind=this.activeVehicle()?.type||'foot';return samplesAt(p.x,p.z,p.yaw,kind,kind==='car'&&p.long||.43).some(a=>samplesAt(v.x,v.z,v.yaw,v.type,v.long||.43).some(b=>Math.hypot(a.x-b.x,a.z-b.z)<a.r+b.r))}
 trafficStep(dt){
 for(const v of this.vehicles){v.impact=Math.max(0,(v.impact||0)-dt);if(!v.traffic||v.occupied||v.hp<=0)continue;let target=HANDLING.traffic.cruise;const a=v.axis,coord=v[a],next=ROADS.find(r=>(r-coord)*v.dir>0);let intersection=null,dist=Infinity;for(const r of ROADS){const d=(r-coord)*v.dir;if(d>0&&d<dist){dist=d;intersection=r}}if(intersection!==null&&dist>11&&dist<26&&!signalGreen(a,this.clock))target=Math.min(target,Math.max(0,(dist-17)*2));
  const forward={x:Math.sin(v.yaw),z:Math.cos(v.yaw)};for(const other of this.vehicles){if(other===v||other.active===false)continue;const dx=other.x-v.x,dz=other.z-v.z,along=dx*forward.x+dz*forward.z,side=Math.abs(dx*forward.z-dz*forward.x);if(along>0&&along<10&&side<2)target=Math.min(target,Math.max(0,(along-5)*1.3))}
  if(!this.player.vehicle){const dx=this.player.x-v.x,dz=this.player.z-v.z,along=dx*forward.x+dz*forward.z,side=Math.abs(dx*forward.z-dz*forward.x);if(along>0&&along<14&&side<2.3)target=0}
  v.speed+=clamp(target-v.speed,-18*dt,4*dt);const previous=v[a];v[a]+=v.dir*v.speed*dt;if(this.vehicles.some(o=>o!==v&&samplesAt(v.x,v.z,v.yaw,v.type).some(p=>samplesAt(o.x,o.z,o.yaw,o.type).some(q=>Math.hypot(p.x-q.x,p.z-q.z)<p.r+q.r+.15)))){v[a]=previous;v.speed=0}
  if(v[a]>387||v[a]<-27){const candidate={...v,[a]:v.dir>0?-26:386};if(distance(candidate,this.player)>60&&!this.vehicles.some(o=>o!==v&&distance(o,candidate)<9))v[a]=candidate[a];else{v.speed=0;v[a]=clamp(v[a],-28,388)}}
 }
 }
 pedestrianStep(e,dt){e.cool=Math.max(0,e.cool-dt);e.stun=Math.max(0,e.stun-dt);if(e.hp<=0){e.down-=dt;if(e.down<=0&&distance(e,this.player)>55){e.hp=100;e.x=e.anchor;e.z=clamp(e.z,20,340);e.flee=0}return}if(e.stun>0)return;e.flee=Math.max(0,(e.flee||0)-dt);const approaching=this.vehicles.some(v=>Math.abs(v.speed)>5&&distance(v,e)<9);if(approaching)e.flee=2;let dx=0,dz=e.dir*(e.flee?4:1.1);if(e.flee&&distance(e,this.player)<9){const d=Math.max(.1,distance(e,this.player));dx=(e.x-this.player.x)/d*3;dz=(e.z-this.player.z)/d*3}
  let intersection=null;for(const r of ROADS)if((r-e.z)*e.dir>0&&(r-e.z)*e.dir<17)intersection=r;if(intersection!==null&&!signalGreen('z',this.clock)&&Math.abs(intersection-e.z)>12&&!e.flee)dz=0;
  const r=sweepMove(e,dx*dt,dz*dt,this.boxes);if(r.collision){const side=e.x<e.anchor+1?2:-2;sweepMove(e,side*dt*3,0,this.boxes);if(Math.abs(e.x-e.anchor)>3)e.dir*=-1}if(e.z>382||e.z<-20)e.dir*=-1;if(dx||dz)e.yaw=Math.atan2(dx,dz)
 }
 step(dt,input={}){
 if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(dt,.05);this.clock+=dt;if(this.dead>0){this.dead-=dt;if(this.dead<=0)this.rescue();return}this.time=(this.time+dt/55)%24;const p=this.player;const wasNight=this._night;this._night=this.night();if(wasNight&&!this._night&&this.entities.some(e=>e.kind==='gang'&&e.state!=='chase'))this.entities=this.entities.filter(e=>e.kind!=='gang'||e.state==='chase');
 p.inv=Math.max(0,p.inv-dt);this.cool=Math.max(0,this.cool-dt);if(this.reload>0){this.reload-=dt;if(this.reload<=0){this.reload=0;const n=Math.min(ITEMS[p.weapon].mag-p.ammo,p.reserve);p.ammo+=n;p.reserve-=n}}if(this.attack){this.attack.remaining-=dt;if(this.attack.remaining<=0)this.meleeResolve()}
 if(this.job){this.job.remaining-=dt;if(this.job.remaining<=0){this.job=null;this.emit('mission','任務逾時，可重新接取。')}}
 const forward=clamp(Number.isFinite(input.forward)?input.forward:0,-1,1),turn=clamp(Number.isFinite(input.turn)?input.turn:0,-1,1),v=this.activeVehicle();const before={x:p.x,z:p.z};let impactSpeed=0;
 if(v&&this.street?.craft?.takes(v)){impactSpeed=this.street.craft.drive(v,dt,input);if(v.hp<=0&&!v.brokenReported){v.brokenReported=true;this.emit('toast','失控了！快跳出去！')}}
 else if(v){const street=this.config?.street,h=street?tuned(v):HANDLING[v.type],old=p.speed,nos=street&&!!v.mods?.nitro&&!!input.sprint&&forward>0&&(v.n??1)>0&&!this.dead,max=h.max*(nos?1.24:1);if(v.mods?.nitro){v.n=clamp((v.n??1)+(nos?-dt/3.4:dt/13),0,1);if(nos&&!v.nos)this.emit('nitro','');v.nos=nos}
 const throttle=forward>0?h.accel*forward*(.3+.7*Math.pow(1-clamp(p.speed/max,0,1),.6)):forward<0?(p.speed>0?-h.brake:-h.accel*.6)*Math.abs(forward):0;
 p.speed+=(throttle+(nos?h.accel*1.15:0))*dt;if(!forward)p.speed*=Math.exp(-.48*dt);
 if(input.brake)p.speed=Math.sign(p.speed)*Math.max(0,Math.abs(p.speed)-h.brake*(street&&Math.abs(turn)>.2?.42:1.5)*dt);
 p.speed=clamp(p.speed,-h.reverse,Math.max(max,Math.min(old,h.max*1.24)-(nos?0:7*dt)));if(forward<0&&old>0&&p.speed<0)p.speed=0;
 v.steer=(v.steer||0)+(turn-(v.steer||0))*(1-Math.exp(-dt*7));
 // Forward is +Z. From the chase camera, screen-right is -X, so a right turn decreases yaw.
 const steering=-v.steer*h.steer*(street&&input.brake?1.55:1)*(h.tracked?1:clamp(Math.abs(p.speed)/3,0,1))*(1-.65*clamp(Math.abs(p.speed)/max,0,1))*(p.speed<(h.tracked?-.6:0)?-1:1);
 // Tracks turn on the spot, and nothing that a car could knock over stands in their way.
 this.boxes.force=h.tracked?(forward||turn||Math.abs(p.speed)>.3?40:0):Math.abs(p.speed)*(v.type==='bike'?.7:1);// A long vehicle turns with its whole length, or its tail would end up in the wall and hold it there.
 if(this.street)this.boxes.ramps=this.street.extras.solid;const yaw=p.yaw+steering*dt,body=h.tracked?h.long:p.long&&fits(p.x,p.z,p.yaw,v.type,this.boxes,p.long,p.deck)?p.long:.43;if(fits(p.x,p.z,yaw,v.type,this.boxes,body,p.deck)){p.yaw=yaw;p.turnRate=steering}else if(this.street&&shoulder(p,yaw,v.type,this.boxes,p.deck,dt))p.turnRate=steering;else p.turnRate=0;
 // The travel direction lags the body, so the handbrake breaks the rear loose.
 let heading=p.yaw;if(street){v.slip=clamp(((v.slip||0)-p.turnRate*dt)*Math.exp(-(input.brake?1.4:(v.type==='bike'?14:6.5)*(1+(h.grip||0)*2))*dt),-.8,.8);heading+=v.slip;p.speed*=1-Math.min(.5,Math.abs(v.slip))*.55*dt}

  const terrain=p.deck>0||this.roadTest?p.deck>0||this.roadTest(p):ROADS.some(r=>Math.abs(p.x-r)<12||Math.abs(p.z-r)<12);if(street){// Off the road a vehicle loses speed by degrees, each by its own measure (data/ground.mjs). A wheel over the kerb or a seam between two pieces of road is not felt.
   if(!terrain&&!(Math.abs(p.x-(v.softX??1e9))<1&&Math.abs(p.z-v.softZ)<1)){v.softX=p.x;v.softZ=p.z;v.under=besideRoad(p.x,p.z)}const want=terrain||p.height>(p.deck||0)+.3?0:SOFT[v.under]??1;v.soft=(v.soft||0)+(want-(v.soft||0))*(1-Math.exp(-dt*(want>(v.soft||0)?2:4)));
   if(v.soft>.01&&Math.abs(p.speed)>.5){const q=softLoss(h,v.model,p.speed,forward);p.speed-=Math.sign(p.speed)*Math.min(Math.abs(p.speed),(q.spin+q.drag)*v.soft*dt)}}
  else if(!terrain&&Math.abs(p.speed)>(h.rough?14:8))p.speed*=Math.exp((h.rough?-.7:-1.5)*dt);if(street&&this.landSlope){const pull=this.landSlope(p);if(pull&&(Math.abs(p.speed)>1||throttle))p.speed-=pull*5.2*dt}if(v.hp<=0)p.speed=0;impactSpeed=Math.abs(p.speed);const m=sweepMove(p,Math.sin(heading)*p.speed*dt,Math.cos(heading)*p.speed*dt,this.boxes,v.type);this.boxes.force=0;this.street?.debris?.sweep(v,h.tracked&&(forward||turn)?Math.max(9,impactSpeed):impactSpeed*(v.type==='bike'?.7:1));if(m.collision&&h.tracked)this.street.lean(v,heading,impactSpeed,dt);else if(m.collision&&this.street)this.street.wall(v,heading,impactSpeed,dt);this.boxes.ramps=null;if(m.collision&&!this.street){p.speed=0;v.hp=Math.max(0,v.hp-impactSpeed*.6);if(impactSpeed>7)this.hurt((impactSpeed-5)*.8)}if(v.hp<=0){p.speed=0;if(!v.brokenReported){v.brokenReported=true;this.emit('toast',street?'車子起火了！快按 F 下車，離遠一點！':'車輛故障，請下車或在暫停選單呼叫救援。')}}this.syncVehicle();
 }else if(p.vault){const q=p.vault,u=Math.min(1,(q.t+=dt)/q.dur),e=u*u*(3-2*u)*.5+u*.5;p.x=q.x0+(q.x1-q.x0)*e;p.z=q.z0+(q.z1-q.z0)*e;p.speed=q.v;p.lift=Math.sin(Math.PI*Math.min(1,u*1.04))*q.h*.82;if(u>=1){p.vault=null;p.lift=0;p.mx=Math.sin(p.yaw)*q.v*.7;p.mz=Math.cos(p.yaw)*q.v*.7;this.emit('land','',{power:1.5})}}else{const yaw=Number.isFinite(input.cameraYaw)?input.cameraYaw:p.yaw;let dx=Math.sin(yaw)*forward-Math.cos(yaw)*turn,dz=Math.cos(yaw)*forward+Math.sin(yaw)*turn;const len=Math.hypot(dx,dz);const unlimited=!!this.config?.unlimitedSprint;if(unlimited){p.stamina=100;p.exhausted=false}if(p.stamina<=0)p.exhausted=true;if(p.stamina>=25)p.exhausted=false;const run=input.sprint&&!p.exhausted&&p.stamina>0&&!input.aim;const speed=(input.aim?PLAYER_MOVEMENT.aim:run?PLAYER_MOVEMENT.run*(p.boost>0?1.22:1)*(this.street?.growth.speed||1):PLAYER_MOVEMENT.walk)*Math.min(1,len)*(p.swim?.5:1)*(p.chute?0:1)*(p.load?.74:1)*(this.heavyHand?.8:1);if(p.chute){p.mx=p.mz=0;p.speed=0;if(len)p.yaw=angleDelta(0,p.yaw+clamp(angleDelta(p.yaw,Math.atan2(dx,dz)),-2.4*dt,2.4*dt))}else if(this.street)this.stroll(p,len?dx/len*speed:0,len?dz/len*speed:0,dt,input.aim?yaw:null,run&&len>0);else if(len){dx/=len;dz/=len;p.yaw=input.aim?yaw:Math.atan2(dx,dz);const m=sweepMove(p,dx*speed*dt,dz*speed*dt,this.boxes);p.speed=m.distance/dt;p.stamina=unlimited?100:clamp(p.stamina+(run?-17:10)*dt,0,100)}else{p.speed=0;p.stamina=clamp(p.stamina+18*dt,0,100);if(input.aim)p.yaw=yaw}if(len&&!p.chute&&!p.vy&&!p.swim){const q=this.boxes.decks?.guide?.(p.x,p.z,p.deck||0,dx/Math.hypot(dx,dz),dz/Math.hypot(dx,dz));if(q)sweepMove(p,q.x*1.7*dt,q.z*1.7*dt,this.boxes)}this.onDeck();if((p.vy||p.height||p.chute)&&this.street?.craft?.fall(dt,input));else if(p.vy||p.height){p.vy-=14*dt;p.height+=p.vy*dt;if(p.height<=0){p.height=0;p.vy=0}}}
 this.trafficStep(dt);
 for(const other of this.vehicles){if(other===v||!v&&onSteps(p,other,this.boxes))continue;if(this.vehicleCollision(p,other)){if(!v&&this.glide?.(before)){p.speed*=.6;break}if(v&&this.street){this.street.contact(v,other,impactSpeed,before);continue}
  const relative=impactSpeed+Math.abs(other.speed),caused=v&&impactSpeed>4;const side=Math.atan2(p.x-other.x,p.z-other.z);if(distance(before,other)>distance(p,other)){p.x=before.x;p.z=before.z}else sweepMove(p,Math.sin(side)*1.3*dt,Math.cos(side)*1.3*dt,this.boxes,v?.type||'foot');p.speed=0;
  if(other.impact<=0){if(relative>5){this.hurt(Math.min(22,relative*.65));if(v)v.hp=Math.max(0,v.hp-relative*.35);other.hp=Math.max(1,other.hp-relative*.25);if(caused&&this.witness(p))this.crime(12,p)}other.impact=2;}other.speed=0;
 }}
 // Parked police cars remain solid but never inflict collision damage.
 for(const e of this.entities){if(!e.parked)continue;const parked={...e.parked,type:'car'};if(this.vehicleCollision(p,parked)){if(!this.vehicleCollision({...p,...before},parked)){p.x=before.x;p.z=before.z}else{const away=Math.atan2(p.x-parked.x,p.z-parked.z);sweepMove(p,Math.sin(away)*2*dt,Math.cos(away)*2*dt,this.boxes,v?.type||'foot')}p.speed=0;}}
 this.syncVehicle();
 for(const e of this.entities.filter(e=>e.kind==='ped')){this.pedestrianStep(e,dt);if(e.hp>0&&v&&distance(e,p)<(v.type==='car'?2:1.2)&&impactSpeed>4&&e.cool<=0){if(this.street&&(p.height>1.2||e.fly))continue;e.cool=3;this.damageEntity(e,Math.min(this.street?200:100,impactSpeed*(this.street?7:4)));this.street?.runOver(e,impactSpeed);p.speed*=this.street?.82:.3;if(this.witness(p))this.crime(15,p)}}
 this.spawn-=dt;if(this.night()&&this.spawn<=0&&this.entities.filter(e=>e.kind==='gang').length<5){this.spawnAgent('gang');this.spawn=12}
 this.policeSpawn-=dt;if(this.wanted&&this.policeSpawn<=0&&this.entities.filter(e=>e.kind==='police'&&e.hp>0).length<this.wanted+1){this.spawnAgent('police');this.policeSpawn=5}
 let observed=false;for(const e of this.entities.filter(e=>e.kind!=='ped')){const seen=this.agentStep(e,dt);if(e.kind==='police'&&seen)observed=true}if(this.entities.some(e=>e.kind!=='ped'&&!(e.hp>0||e.down>0)))this.entities=this.entities.filter(e=>e.kind==='ped'||e.hp>0||e.down>0);
 if(this.wanted){this.search=observed?0:this.search+dt;if(this.search>20+this.wanted*6){this.wanted=0;this.heat=0;this.search=0;this.lastCrime=null;this.entities=this.entities.filter(e=>e.kind!=='police');this.emit('toast','警方搜索結束，通緝已解除。')}}
 }
}
Game.prototype.service=function(kind){if(this.dead||!['repair','ammo'].includes(kind))return false;const p=this.player;if(distance(p,PLACES[0])>18||Math.abs(p.speed)>1.5){this.emit('toast','請停靠臺中火車站的服務點。');return false}if(this.wanted){this.emit('toast','通緝中暫停服務。');return false}const v=this.activeVehicle();if(kind==='repair'&&(!v||v.hp>=100)){this.emit('toast',v?'車況良好，不需要維修。':'請先上車再維修。');return false}if(kind==='ammo'&&ITEMS[p.weapon].kind!=='gun'){this.emit('toast','先選擇要補充的槍械。');return false}if(kind==='ammo'&&p.reserve>=120){this.emit('toast','備用彈藥已滿。');return false}const price=kind==='repair'?60:80;if(p.money<price){this.emit('toast','現金不足。');return false}p.money-=price;if(kind==='repair'){v.hp=100;v.brokenReported=false;}else p.reserve=Math.min(120,p.reserve+36);this.emit('toast',kind==='repair'?'維修完成 · -NT$60':'備用彈藥 +36 · -NT$80');this.emit('save','');return true};
