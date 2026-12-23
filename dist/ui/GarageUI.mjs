import {PAINT,PARTS,PAINT_COST} from '../street/Garage.mjs';
import {modelOf,tuned} from '../street/Models.mjs';
const $=id=>document.getElementById(id),money=n=>'NT$'+n.toLocaleString();
// The workshop panel: what this one vehicle has, what the next step costs, and what it changes.
export class GarageUI{
 constructor(game,actions){this.game=game;this.actions=actions;$('garagePanel').addEventListener?.('click',e=>{const b=e.target.closest?.('button');if(!b||b.disabled)return;const g=game.street.garage;if(b.dataset.paint)g.paint(b.dataset.paint);else if(b.dataset.part)g.fit(b.dataset.part);else if(b.dataset.fix)g.repair();else return;this.actions.events();this.render()})}
 render(){const g=this.game.street?.garage,v=g?.car(),p=this.game.player;$('garageCash').textContent=money(p.money);if(!v){$('garageBody').innerHTML='<p>把車開進霞姐機車行，停好再按 E。</p>';return}
  const m=modelOf(v),t=tuned(v),bar=(n,a,b,max)=>`<i title="${n}"><u>${n}</u><s style="--v:${Math.round(Math.min(1,a/max)*100)}%"></s>${b>a?`<s class="up" style="--v:${Math.round(Math.min(1,b/max)*100)}%"></s>`:''}</i>`;
  $('garageBody').innerHTML=`<div class="ride"><div><h3>${m.name}</h3><small>車況 ${Math.round(v.hp)}%</small></div><span class="bars">${bar('極速',m.max*3.6,t.max*3.6,175)}${bar('加速',m.accel,t.accel,14)}${bar('抓地',m.steer,t.steer,2)}${bar('耐撞',m.tough,t.tough,3.4)}</span>${v.hp<99.5?`<button data-fix="1" ${p.money<80?'disabled':''}>修好 · NT$80</button>`:''}</div>
  <div class="parts">${Object.entries(PARTS).map(([k,q])=>{const l=v.mods?.[k]||0,c=q.cost[l];return`<article><div><b>${q.name}</b><span class="pips">${Array.from({length:q.levels},(_,i)=>`<i class="${i<l?'on':''}"></i>`).join('')}</span></div><small>${q.note(l)}${c?'　→　'+q.note(l+1):''}</small><button data-part="${k}" ${!c||p.money<c?'disabled':''}>${c?money(c):'已是最好'}</button></article>`}).join('')}</div>
  <h4>烤漆 · ${money(PAINT_COST)}</h4><div class="paints">${PAINT.map(([c,n])=>`<button data-paint="${c}" style="--c:${c}" aria-pressed="${v.color===c}" ${v.color===c||p.money<PAINT_COST?'disabled':''}><s></s>${n}</button>`).join('')}</div>`}
}
