import {ITEMS} from '../simulation.mjs';
import {BAGS,LOCAL,localOf,sizeOf} from '../data/goods.mjs';
import {TOWNS} from '../data/geo.mjs';
import {distance} from '../core.mjs';
// What fits on one person's back. Weapons can be left in the locker any shop keeps for you.
export const countyAt=p=>{if(p.x>-5400&&p.x<140&&p.z>-1200&&p.z<950)return'臺中市';let b=null,d=1e9;for(const t of TOWNS){const e=Math.hypot(t.x-p.x,t.z-p.z);if(e<d){d=e;b=t}}return b?.county||'臺中市'};
const FOOD=['riceball','snack','bento','tea','coffee','drink',...LOCAL.map(f=>f.id)];
export class Bag{
 constructor(game,saved){this.game=game;this.level=BAGS[saved?.level]?saved.level:0;this.away=new Set(Array.isArray(saved?.away)?saved.away.filter(id=>this.canStore(id)):[]);this.shown=[]}
 serialize(){return{level:this.level,away:[...this.away]}}
 get room(){return BAGS[this.level].room}
 has(id){return!!this.game.inventory[id]?.count&&!this.away.has(id)}
 get load(){let n=0;for(const[id,i]of Object.entries(ITEMS))if(!this.away.has(id))n+=(this.game.inventory[id]?.count||0)*sizeOf(id,i);return Math.round(n*10)/10}
 // How many more of one thing go in.
 space(id){const s=sizeOf(id,ITEMS[id]);return s?Math.max(0,Math.floor((this.room-this.load)/s+1e-6)):99}
 add(id,n=1){const v=this.game.inventory[id],k=Math.min(n,this.space(id),99-(v?.count||0));if(!v||k<=0)return 0;v.count+=k;if(ITEMS[id].kind==='gun'&&v.count===k)Object.assign(v,{ammo:ITEMS[id].mag,reserve:Math.max(v.reserve||0,ITEMS[id].mag*2)});return k}
 canStore(id){return Object.hasOwn(ITEMS,id)&&['gun','melee'].includes(ITEMS[id].kind)&&id!=='fist'}
 atLocker(){const s=this.game.ammoShop;return!!s?.nearby()&&!s.reason()}
 store(id){const g=this.game;if(!this.canStore(id)||!this.has(id)||!this.atLocker())return false;if(g.player.weapon===id)g.selectWeapon('fist');this.away.add(id);g.slots=g.slots.map((s,i)=>s===id?['fist','bandage','phone','torch'].find(q=>!g.slots.includes(q)&&this.has(q))||'fist':s);g.emit('save','');return true}
 take(id){if(!this.away.has(id)||!this.atLocker())return false;this.away.delete(id);if(this.load>this.room){this.away.add(id);this.game.emit('toast','背包放不下。先寄放別的，或買大一點的背包。');return false}this.game.emit('save','');return true}
 // Give one away to the pavement. Weapons go to the locker instead.
 drop(id){const g=this.game,v=g.inventory[id],i=ITEMS[id];if(!v?.count||['gun','melee','tool'].includes(i.kind))return false;v.count--;if(!v.count&&g.player.weapon===id)g.selectWeapon('fist');g.emit('rustle','');g.emit('save','');return true}
 // Use something straight from the bag, whatever is in your hands.
 use(id){const g=this.game,p=g.player,i=ITEMS[id];if(g.dead||g.metro?.active||!i||!this.has(id)||p.swim||p.fly||p.floor>0)return false;if(['gun','melee','throw','tool'].includes(i.kind))return g.selectWeapon(id);const held=p.weapon,cool=g.cool;g.cool=0;g.stashAmmo();const at=g.selectedSlot;p.weapon=id;const ok=g.useItem();p.weapon=held;g.selectedSlot=at;if(ITEMS[held].kind==='gun'){p.ammo=g.inventory[held].ammo;p.reserve=g.inventory[held].reserve}g.cool=ok?.9:cool;const c=g.getCombat();if(ok){c.eating=id;c.eatUntil=g.clock+1.1}else c.use=0;return ok}
 // The smallest bite that is worth taking.
 best(kind){const g=this.game,p=g.player,need=kind==='armor'?100-(p.armor||0):100-p.hp,list=(kind==='armor'?['vest','armor']:kind==='aid'?['bandage','firstaid','medkit']:FOOD).filter(id=>this.has(id)&&ITEMS[id].amount&&ITEMS[id].kind!=='stamina').sort((a,b)=>ITEMS[a].amount-ITEMS[b].amount);return list.find(id=>ITEMS[id].amount>=need)||list.at(-1)||null}
 quick(kind){const g=this.game,id=this.best(kind);if(!id){g.emit('toast',kind==='armor'?'背包裡沒有防彈衣。':'背包裡沒有吃的。便利的地方都買得到。');return false}return this.use(id)}
 get food(){return FOOD.filter(id=>this.has(id))}
 next(){return BAGS[this.level+1]||null}
 upgrade(){const g=this.game,b=BAGS[this.level+1],s=g.ammoShop?.reason();if(!b||s||g.player.money<b.cost){g.emit('toast',s||(!b?'已經是最大的背包了。':'現金不足，沒有扣款。'));return false}g.player.money-=b.cost;this.level=b.id;g.emit('toast','換上'+b.name+' · 可以裝 '+b.room+' 格');g.emit('save','');return true}
 local(){return localOf(countyAt(this.game.player))}
 near(list){return[...list].sort((a,b)=>distance(a,this.game.player)-distance(b,this.game.player))[0]}
}
