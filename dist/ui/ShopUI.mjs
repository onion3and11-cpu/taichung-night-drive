import {AMMO_OFFERS} from '../core/AmmoShop.mjs';
import {ITEMS} from '../simulation.mjs';
import {distance} from '../core.mjs';
import {SUPPLY,NOTES,icon,ARMS,FEEL} from '../data/armory.mjs';
import {BAGS} from '../data/goods.mjs';
import {SUPPLY_LIMIT} from '../core/AmmoShop.mjs';
const $=id=>document.getElementById(id);

export class ShopUI{
 constructor(game,actions){this.game=game;this.actions=actions;
  $('ammoOffers').addEventListener('click',e=>{const arm=e.target.closest('[data-arm]');if(arm?.dataset?.arm){if(!arm.disabled)actions.buyArm(arm.dataset.arm);return}if(e.target.closest('[data-bag]')?.dataset?.bag){actions.buyBag();return}const s=e.target.closest('[data-supply]');if(s?.dataset.supply){if(!s.disabled)actions.buySupply(s.dataset.supply);return}const b=e.target.closest('[data-ammo]');if(b&&!b.disabled)actions.buyAmmo(b.dataset.ammo,b.dataset.purchase)});
  $('shopNavigate').onclick=()=>actions.shopNavigate();
 }
 render(){const g=this.game,s=g.ammoShop,near=s.nearby(),nearest=s.nearest(),reason=s.reason();
  $('shopName').textContent=(near||nearest)?.name||'街角補給';
  $('shopLocation').textContent=near?'你已站在櫃檯前':nearest?'最近店家 · '+Math.round(distance(g.player,nearest))+' m':'目前沒有營業中的補給行';
  $('shopCash').textContent='現金 NT$ '+Math.floor(g.player.money).toLocaleString();
  $('shopInstructions').textContent=reason||'選擇要補充的槍械。買入後按 R／換彈裝填；不必先把該槍放進快捷格。';
  $('shopNavigate').hidden=!!near; $('shopNavigate').disabled=!nearest||!!g.metro?.active;
  const B=g.bag,local=B?.local(),card=(id,cost,attr,off,tail)=>`<button ${attr}="${id}" ${off?'disabled':''}>${icon(id,72)}<b>${ITEMS[id].name}</b><small>${FEEL[id]?.note||NOTES[id]||''}</small><span>$${cost.toLocaleString()}<em>${tail}</em></span></button>`,next=B&&BAGS[B.level+1];
  $('ammoOffers').innerHTML=(B?`<div class="bag-card"><div><b>背包 ${B.load} / ${B.room} 格</b><small>${next?'換成'+next.name+'，可以裝 '+next.room+' 格':'已經是最大的背包'}</small></div>${next?`<button data-bag="1" ${reason||g.player.money<next.cost?'disabled':''}>$${next.cost.toLocaleString()}</button>`:''}</div>`:'')+(local?`<h3>${local.county}名產</h3><div class="supply-grid">${card(local.id,local.cost,'data-supply',reason||g.inventory[local.id].count>=SUPPLY_LIMIT||g.player.money<local.cost||!B.space(local.id),'已有 '+g.inventory[local.id].count)}</div>`:'')+'<h3>子彈</h3>'+Object.keys(AMMO_OFFERS).filter(id=>g.inventory[id]?.count).map(id=>{
   const pack=s.quote(id),fill=s.quote(id,'fill'),item=ITEMS[id],selected=g.player.weapon===id;
   const button=q=>`<button data-ammo="${id}" data-purchase="${q.mode}" ${reason||!q.rounds||g.player.money<q.cost?'disabled':''}>${q.rounds?(q.mode==='fill'?'補滿':'購買')+' +'+q.rounds+' 發 · $'+q.cost:'備彈已滿'}</button>`;
   return `<article class="ammo-offer${selected?' equipped':''}">${icon(id,76)}<div><b>${item.name}${selected?' <small>使用中</small>':''}</b><span>彈匣 ${selected?g.player.ammo:g.inventory[id].ammo} / ${item.mag}　備彈 ${pack.reserve} / ${pack.limit}</span></div><div class="ammo-purchases">${button(pack)}${button(fill)}</div></article>`;
  }).join('')+'<h3>補給與隨身物品</h3><div class="supply-grid">'+Object.entries(SUPPLY).map(([id,cost])=>{const n=g.inventory[id]?.count||0;return`<button data-supply="${id}" ${reason||n>=SUPPLY_LIMIT||g.player.money<cost?'disabled':''}>${icon(id,72)}<b>${ITEMS[id].name}</b><small>${NOTES[id]}</small><span>$${cost}<em>已有 ${n}</em></span></button>`}).join('')+'</div>'+(B?'<h3>武器與裝備</h3><div class="supply-grid">'+ARMS.map(id=>card(id,ITEMS[id].price,'data-arm',reason||g.inventory[id].count||g.player.money<ITEMS[id].price||!B.space(id),g.inventory[id].count?'已有':'')).join('')+'</div>':'');
 }
}
