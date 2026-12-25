import {ITEMS,AMMO_RESERVE_LIMIT} from '../simulation.mjs';
import {distance,footPathClear} from '../core.mjs';
import {SUPPLY,ARMS} from '../data/armory.mjs';
import {LOCAL} from '../data/goods.mjs';
export const SUPPLY_LIMIT=10;

// Fictional game prices. Ammunition belongs to one firearm, never to another gun's cache.
export const AMMO_OFFERS=Object.freeze({
 pistol:{pack:24,unit:2},heavyPistol:{pack:14,unit:4},revolver:{pack:12,unit:5},compact:{pack:20,unit:2},
 smg:{pack:30,unit:2},microSmg:{pack:24,unit:2},rifle:{pack:30,unit:3},carbine:{pack:24,unit:3},
 shotgun:{pack:12,unit:6},autoShotgun:{pack:16,unit:6},marksman:{pack:10,unit:5},sniper:{pack:10,unit:8},
 taser:{pack:6,unit:12},doubleBarrel:{pack:10,unit:8},burst:{pack:30,unit:4},lmg:{pack:75,unit:3},flare:{pack:4,unit:40},rocket:{pack:2,unit:420,limit:12}
});

export class AmmoShop{
 constructor(game,shops=[]){this.game=game;this.shops=shops;this.navigation=null}
 nearest(){return this.shops.reduce((best,s)=>!best||distance(s,this.game.player)<distance(best,this.game.player)?s:best,null)}
 nearby(){const S=this.game.street?.stores;if(S){const r=S.room;return r?.kind==='supply'&&!S.scared&&distance(r.desk,this.game.player)<1.7?this.shops.find(s=>s.buildingId===r.id)||{id:'b'+r.id,name:r.name,...r.desk}:null}const p=this.game.player,s=this.nearest();return s&&distance(p,s)<3&&footPathClear(p,s,this.game.boxes)?s:null}
 reason(){const g=this.game,p=g.player;if(g.dead)return '救援中，暫時無法購買。';if(g.metro?.active)return '請先出站，再前往補給行。';if(!this.nearby())return this.game.street?.stores?'走進補給行，站到櫃檯前就能買。':'走到補給行門前，再購買子彈。';if(p.vehicle)return '先下車，再向店家購買。';if(p.height>.05||Math.abs(p.vy||0)>.05)return '請站穩後再購買。';return ''}
 quote(id,mode='pack'){
  if(!Object.hasOwn(AMMO_OFFERS,id)||!['pack','fill'].includes(mode))return null;
  const g=this.game,offer=AMMO_OFFERS[id],owned=g.inventory[id];
  if(!owned?.count)return null;
  const reserve=id===g.player.weapon?g.player.reserve:owned.reserve;
  if(!Number.isInteger(reserve)||reserve<0||reserve>AMMO_RESERVE_LIMIT)return null;
  const rounds=Math.max(0,Math.min((offer.limit||AMMO_RESERVE_LIMIT)-reserve,mode==='fill'?AMMO_RESERVE_LIMIT:offer.pack));
  return{id,mode,rounds,cost:rounds*offer.unit,reserve,limit:offer.limit||AMMO_RESERVE_LIMIT};
 }
 // Weapons are bought once. The speciality on the counter depends on where the shop is.
 buyArm(id){const g=this.game,i=ITEMS[id],reason=this.reason(),v=g.inventory[id];const no=reason||(!ARMS.includes(id)?'這裡沒賣這個。':v.count?'已經有了。':g.player.money<i.price?'現金不足，沒有扣款。':g.bag&&!g.bag.space(id)?'背包放不下。先寄放別的武器。':'');if(no){g.emit('toast',no);return false}g.player.money-=i.price;g.bag?g.bag.add(id):v.count=1;g.emit('toast',i.name+' · -NT$'+i.price.toLocaleString());g.emit('save','');return true}
 price(id){const f=LOCAL.find(f=>f.id===id);return f?(this.game.bag?.local()?.id===id?f.cost:0):Object.hasOwn(SUPPLY,id)?SUPPLY[id]:0}
 buySupply(id){const g=this.game,cost=this.price(id),reason=this.reason(),held=g.inventory[id];if(reason||!cost||!held||held.count>=SUPPLY_LIMIT||g.player.money<cost||g.bag&&!g.bag.space(id)){g.emit('toast',reason||(cost&&held&&held.count<SUPPLY_LIMIT&&g.player.money>=cost?'背包放不下了。':!cost||!held?'這裡沒賣這個。':held.count>=SUPPLY_LIMIT?'帶不下了，最多 '+SUPPLY_LIMIT+' 件。':'現金不足，沒有扣款。'));return false}g.player.money-=cost;held.count++;g.emit('toast',ITEMS[id].name+' +1 · -NT$'+cost);g.emit('save','');return true}
 buy(id,mode='pack'){
  const g=this.game,q=this.quote(id,mode),reason=this.reason();
  if(reason||!q||!q.rounds||!Number.isFinite(g.player.money)||g.player.money<q.cost){g.emit('toast',reason||(!q?'無法購買這項彈藥。':!q.rounds?'這把槍的備彈已滿。':'現金不足，沒有扣款。'));return false}
  // Validate first; then update currency, inventory and the selected-gun cache together.
  g.stashAmmo();g.player.money-=q.cost;g.inventory[id].reserve=q.reserve+q.rounds;
  if(g.player.weapon===id)g.player.reserve=g.inventory[id].reserve;
  g.emit('toast',ITEMS[id].name+' · 備彈 +'+q.rounds+' · -NT$'+q.cost);g.emit('save','');return true;
 }
}
