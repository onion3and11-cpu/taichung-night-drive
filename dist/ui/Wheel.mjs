import {ITEMS} from '../simulation.mjs';
import {GROUPS,icon,NOTES,FEEL} from '../data/armory.mjs';
import {STATIONS} from '../street/Radio.mjs';
import {EMOTES} from '../net/Online.mjs';
const $=id=>document.getElementById(id);
// Hold a key, point, let go. Time slows down while the ring is open, but never stops.
export class Wheel{
 constructor(game,actions,audio){this.game=game;this.actions=actions;this.audio=audio;this.kind=null;this.x=this.y=0;this.pick=-1;this.memory={};const n=$('wheel');if(!n?.addEventListener)return;
  const at=e=>{const b=e.target.closest?.('[data-sector]')||document.elementFromPoint?.(e.clientX,e.clientY)?.closest?.('[data-sector]');return b?Number(b.dataset.sector):-1};
  n.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'&&!document.pointerLockElement){const r=n.getBoundingClientRect();this.point(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)}else if(e.pointerType==='touch'){const s=at(e);if(s>=0)this.select(s)}});
  n.addEventListener('pointerdown',e=>{const step=e.target.closest?.('[data-step]');e.preventDefault();e.stopPropagation();if(step){this.cycle(Number(step.dataset.step));return}const s=at(e);if(s<0){this.close(false);return}if(e.pointerType==='touch'&&s===this.pick&&this.sectors[s].items.length>1){this.cycle(1);return}this.select(s);if(e.pointerType==='mouse')this.close(true)});
  $('wheelDone').onclick=()=>this.close(true)}
 get open(){return!!this.kind}
 show(kind){const g=this.game;if(this.kind||g.dead||g.metro?.active)return false;
  if(kind==='radio'){if(!g.player.vehicle)return false;this.sectors=STATIONS.map((s,i)=>({title:s.name,items:[{id:i,name:s.name,note:s.by||'只聽引擎和街上的聲音',html:`<b class="wave w${i}"></b>`}],i:0}));this.pick=this.audio.enabled?this.audio.radio.index:0}
  else if(kind==='emote'){this.sectors=Object.entries(EMOTES).map(([id,t])=>({title:t,items:[{id,name:t,note:'附近的玩家看得到',html:'<b class="say">'+t+'</b>'}],i:0}));this.pick=0}
  else{this.sectors=GROUPS.map(([title,ids])=>({title,items:ids.filter(id=>g.inventory[id]?.count).map(id=>({id,name:ITEMS[id].name,note:FEEL[id]?.note||NOTES[id]||'',html:icon(id,104)})),i:0}));this.pick=this.sectors.findIndex(s=>s.items.some(i=>i.id===g.player.weapon));for(const[k,s]of this.sectors.entries()){const now=s.items.findIndex(i=>i.id===g.player.weapon),old=s.items.findIndex(i=>i.id===this.memory[k]);s.i=now>=0?now:Math.max(0,old)}}
  this.kind=kind;this.x=this.y=0;this.render();$('wheel').classList.remove('hidden');document.body.dataset.wheel='yes';return true}
 count(id){const g=this.game,i=ITEMS[id],v=g.inventory[id];return i.kind==='gun'?(id===g.player.weapon?g.player.ammo+' / '+g.player.reserve:v.ammo+' / '+v.reserve):['melee','tool'].includes(i.kind)?'':'剩 '+v.count}
 render(){const n=this.sectors.length,R=236,r=112,gap=.018,q=(a,d)=>(250+Math.sin(a)*d).toFixed(1)+' '+(250-Math.cos(a)*d).toFixed(1);let paths='',marks='';this.sectors.forEach((s,i)=>{const a=(i-.5)/n*Math.PI*2+gap,b=(i+.5)/n*Math.PI*2-gap,mid=i/n*Math.PI*2,big=b-a>Math.PI?1:0,on=i===this.pick,it=s.items[s.i];paths+=`<path data-sector="${i}" class="${on?'on':''}${s.items.length?'':' empty'}" d="M${q(a,r)}L${q(a,R)}A${R} ${R} 0 ${big} 1 ${q(b,R)}L${q(b,r)}A${r} ${r} 0 ${big} 0 ${q(a,r)}Z"/>`;const x=250+Math.sin(mid)*174,y=250-Math.cos(mid)*174;marks+=`<div class="seg ${on?'on':''}" style="left:${x/5}%;top:${y/5}%">${it?it.html:''}<small>${this.kind==='emote'?'':this.kind==='radio'?s.title:it?this.count(it.id)||s.title:s.title}</small></div>`});
  $('wheelRing').innerHTML=`<svg viewBox="0 0 500 500">${paths}</svg>${marks}`;const s=this.sectors[this.pick],it=s?.items[s.i];$('wheelTitle').textContent=this.kind==='radio'?'電台':this.kind==='emote'?'說一句':s?.title||'';$('wheelName').textContent=it?it.name:'沒有東西';$('wheelNote').textContent=it?.note||'';$('wheelSteps').innerHTML=s?.items.length>1?`<button data-step="-1" aria-label="上一個">‹</button><span>${s.i+1} / ${s.items.length}</span><button data-step="1" aria-label="下一個">›</button>`:''}
 select(i){if(i===this.pick||!this.sectors[i])return;this.pick=i;this.render()}
 point(x,y){if(Math.hypot(x,y)<46)return;const n=this.sectors.length;this.select(((Math.round(Math.atan2(x,-y)/(Math.PI*2)*n))%n+n)%n)}
 move(dx,dy){if(!this.kind)return false;const k=.9;this.x=(this.x+dx)*k;this.y=(this.y+dy)*k;const L=Math.hypot(this.x,this.y);if(L>140){this.x*=140/L;this.y*=140/L}this.point(this.x*1.6,this.y*1.6);return true}
 cycle(d){const s=this.sectors?.[this.pick];if(!this.kind||!s||s.items.length<2)return;s.i=(s.i+d+s.items.length)%s.items.length;this.memory[this.pick]=s.items[s.i].id;this.render()}
 close(apply=true){if(!this.kind)return;const kind=this.kind,s=this.sectors[this.pick],it=s?.items[s.i];this.kind=null;$('wheel').classList.add('hidden');document.body.dataset.wheel='no';if(!apply||!it)return;if(kind==='radio')this.actions.station(it.id);else if(kind==='emote')this.actions.emote(it.id);else{this.memory[this.pick]=it.id;if(it.id!==this.game.player.weapon)this.actions.equip(it.id)}}
}
