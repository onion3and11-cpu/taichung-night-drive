import {icon} from '../data/armory.mjs';
const $=id=>document.getElementById(id);
// The card for whatever is in front of you on the shelf: what it is, what it does, what it costs.
export class StoreUI{
 constructor(game,actions){this.game=game;this.key='';$('storeBuy')?.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();actions.interact()})}
 update(){const S=this.game.street?.stores,r=S?.room,o=r&&!S.seat&&!this.game.dead?S.focus:null,box=$('store');if(!box)return;document.body.dataset.indoors=r?'yes':'no';box.classList.toggle('hidden',!o);if(!o){this.key='';return}
  const q=S.info(o),key=[o.k,o.id??o.i??o.name??o.skill,q.can,q.why,q.cost,q.have,q.verb,q.note,Math.floor(this.game.player.money)].join('|');if(key===this.key)return;this.key=key;
  $('storeIcon').innerHTML=q.icon?icon(q.icon,84):`<em>${{meal:'吃',rest:'房',wait:'時',wash:'洗',hair:'髮',specs:'鏡',outfit:'衣',ride:'車',fix:'修',book:'書',bag:'包',view:'展'}[o.k]||'買'}</em>`;$('storeName').textContent=q.name;$('storeNote').textContent=q.note||'';$('storeHave').textContent=q.have||'';$('storePrice').textContent=q.free?'免費':q.cost?'NT$'+q.cost.toLocaleString():'';$('storeBuy').textContent=q.can?q.verb:q.why;$('storeBuy').disabled=!q.can;box.dataset.can=q.can?'yes':'no';box.dataset.long=q.long?'yes':'no'}
}
