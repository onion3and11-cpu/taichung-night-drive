import {ITEMS,AMMO_RESERVE_LIMIT} from '../simulation.mjs';
import {distance,footPathClear} from '../core.mjs';
import {SUPPLY} from '../data/armory.mjs';
export const SUPPLY_LIMIT=10;

// Fictional game prices. Ammunition belongs to one firearm, never to another gun's cache.
export const AMMO_OFFERS=Object.freeze({
 pistol:{pack:24,unit:2},heavyPistol:{pack:14,unit:4},revolver:{pack:12,unit:5},compact:{pack:20,unit:2},
 smg:{pack:30,unit:2},microSmg:{pack:24,unit:2},rifle:{pack:30,unit:3},carbine:{pack:24,unit:3},
 shotgun:{pack:12,unit:6},autoShotgun:{pack:16,unit:6},marksman:{pack:10,unit:5},sniper:{pack:10,unit:8}
});

export class AmmoShop{
 constructor(game,shops=[]){this.game=game;this.shops=shops;this.navigation=null}
 nearest(){return this.shops.reduce((best,s)=>!best||distance(s,this.game.player)<distance(best,this.game.player)?s:best,null)}
 nearby(){const p=this.game.player,s=this.nearest();return s&&distance(p,s)<3&&footPathClear(p,s,this.game.boxes)?s:null}
 reason(){const g=this.game,p=g.player;if(g.dead)return '救援中，暫時無法購買。';if(g.metro?.active)return '請先出站，再前往補給行。';if(!this.nearby())return '走到補給行門前，再購買子彈。';if(p.vehicle)return '先下車，再向店家購買。';if(p.height>.05||Math.abs(p.vy||0)>.05)return '請站穩後再購買。';return ''}
 quote(id,mode='pack'){
  if(!Object.hasOwn(AMMO_OFFERS,id)||!['pack','fill'].includes(mode))return null;
  const g=this.game,offer=AMMO_OFFERS[id],owned=g.inventory[id];
  if(!owned?.count)return null;
  const reserve=id===g.player.weapon?g.player.reserve:owned.reserve;
  if(!Number.isInteger(reserve)||reserve<0||reserve>AMMO_RESERVE_LIMIT)return null;
  const rounds=Math.min(AMMO_RESERVE_LIMIT-reserve,mode==='fill'?AMMO_RESERVE_LIMIT:offer.pack);
  return{id,mode,rounds,cost:rounds*offer.unit,reserve,limit:AMMO_RESERVE_LIMIT};
 }
 buySupply(id){const g=this.game,cost=Object.hasOwn(SUPPLY,id)?SUPPLY[id]:0,reason=this.reason(),held=g.inventory[id];if(reason||!cost||!held||held.count>=SUPPLY_LIMIT||g.player.money<cost){g.emit('toast',reason||(!cost||!held?'這裡沒賣這個。':held.count>=SUPPLY_LIMIT?'帶不下了，最多 '+SUPPLY_LIMIT+' 件。':'現金不足，沒有扣款。'));return false}g.player.money-=cost;held.count++;g.emit('toast',ITEMS[id].name+' +1 · -NT$'+cost);g.emit('save','');return true}
 buy(id,mode='pack'){
  const g=this.game,q=this.quote(id,mode),reason=this.reason();
  if(reason||!q||!q.rounds||!Number.isFinite(g.player.money)||g.player.money<q.cost){g.emit('toast',reason||(!q?'無法購買這項彈藥。':!q.rounds?'這把槍的備彈已滿。':'現金不足，沒有扣款。'));return false}
  // Validate first; then update currency, inventory and the selected-gun cache together.
  g.stashAmmo();g.player.money-=q.cost;g.inventory[id].reserve=q.reserve+q.rounds;
  if(g.player.weapon===id)g.player.reserve=g.inventory[id].reserve;
  g.emit('toast',ITEMS[id].name+' · 備彈 +'+q.rounds+' · -NT$'+q.cost);g.emit('save','');return true;
 }
}
