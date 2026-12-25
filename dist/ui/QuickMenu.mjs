import {ITEMS} from '../simulation.mjs';
import {icon} from '../data/armory.mjs';
import {modelOf,MODELS} from '../street/Models.mjs';
import {GARAGE} from '../street/story.mjs';
import {distance} from '../core.mjs';
const $=id=>document.getElementById(id);
// The menu on M: opens in a corner while the city keeps moving. Up and down to choose, left and right to change, Enter to do it.
export class QuickMenu{
 constructor(game,actions){this.game=game;this.actions=actions;this.stack=[];this.at=0;const n=$('quick');n?.addEventListener?.('click',e=>{e.stopPropagation();const b=e.target.closest?.('[data-row]');if(e.target.closest?.('[data-back]')){this.back();return}if(!b)return;this.at=Number(b.dataset.row);const side=e.target.closest('[data-side]');if(side)this.side(Number(side.dataset.side));else this.go()});n?.addEventListener?.('pointerdown',e=>e.stopPropagation())}
 get open(){return this.stack.length>0}
 toggle(){this.open?this.close():this.show()}
 show(){const g=this.game;if(g.dead||g.metro?.active)return;this.stack=['main'];this.at=0;this.render();$('quick').classList.remove('hidden');document.body.dataset.quick='yes'}
 close(){this.stack=[];$('quick').classList.add('hidden');document.body.dataset.quick='no'}
 back(){this.stack.pop();this.at=0;this.open?this.render():this.close()}
 // Places worth driving to, each the nearest of its kind.
 places(){const g=this.game,p=g.player,s=g.street,near=l=>[...l].filter(Boolean).sort((a,b)=>distance(a,p)-distance(b,p))[0],shop=near(g.ammoShop?.shops||[]),st=near((g.metro?.stations||[]).map(q=>q.entry&&{x:q.entry.x,z:q.entry.z,name:q.name+'站'})),story=s.missions.offers().find(o=>o.kind==='story'),play=near(s.counties.list.filter(d=>!s.counties.done.has(d.id)))||near(s.counties.list),sight=near(g.landmarks.filter(l=>!p.visited.includes(l.name))),home=near(s.business.places.filter(q=>q.id in s.business.owned)),craft=near(s.craft.list.filter(v=>v.active&&!v.burnt&&!v.occupied));
  return[story&&{...story,label:'主線：'+story.name.split('：').pop()},shop&&{...shop,label:'補給行'},...(s.stores?[[['eat'],'吃飯'],[['conv','cafe'],'便利店、飲料'],[['pharm'],'藥局'],[['clothes'],'服飾店'],[['moto'],'車行'],[['hotel'],'旅店']].map(([k,label])=>{const q=s.stores.nearest(k);return q&&{...q,label:label+'：'+q.name}}):[]),{...GARAGE,label:'霞姐機車行'},play&&{...play,label:'縣市體驗：'+play.title},sight&&{x:sight.x,z:sight.z,label:'沒去過的景點：'+sight.name},st&&{...st,label:'車站：'+st.name},craft&&{x:craft.x,z:craft.z,label:'最近的'+modelOf(craft).name},home&&{...home,label:'回家：'+home.name}].filter(Boolean)}
 rows(){const g=this.game,p=g.player,s=g.street,B=g.bag,page=this.stack.at(-1),go=(label,to,note='')=>({label,note,more:true,do:()=>{this.stack.push(to);this.at=0;this.render()}}),v=g.activeVehicle();
  if(page==='main'){const f=B.food.length;return[{label:'地圖',note:'N',do:()=>{this.close();this.actions.menu('missions')}},go('快速導航','gps'),go('吃的喝的','food',f?f+' 種':'沒有'),{label:'穿防彈衣',note:Math.round(p.armor||0)+'%',icon:'armor',do:()=>B.quick('armor')},{label:'處理傷口',note:Math.round(p.hp)+'%',icon:'medkit',do:()=>{const id=B.best('aid');id?B.use(id):g.emit('toast','背包裡沒有急救用品。')}},go('我的車','rides',s.rides.list.length?s.rides.list.length+' 台':'還沒買'),...(g.inventory.repairKit.count?[{label:'修車工具箱',note:'剩 '+g.inventory.repairKit.count,icon:'repairKit',do:()=>B.use('repairKit')}]:[]),...(v&&MODELS[v.model]?.siren?[{label:'警笛',note:v.siren?'開':'關',do:()=>{v.siren=!v.siren}}]:[]),{label:'背包',note:Math.round(B.load)+' / '+B.room,do:()=>{this.close();this.actions.menu('inventory')}},go('說一句','say'),{label:'存檔',do:()=>{g.emit('save','');g.emit('toast','存好了。')}}]}
  if(page==='gps')return[...this.places().map(q=>({label:q.label,note:(d=>d>950?(d/1000).toFixed(1)+' 公里':d+' 公尺')(Math.round(distance(q,p))),do:()=>{s.waypoint={x:q.x,z:q.z,name:q.label.split('：').pop(),r:6};this.actions.route();g.emit('toast','導航到'+q.label.split('：').pop());this.close()}})),...(s.waypoint?[{label:'取消導航',do:()=>{s.waypoint=null;this.close()}}]:[])];
  if(page==='food'){const l=B.food;return l.length?l.map(id=>({label:ITEMS[id].name,note:(ITEMS[id].kind==='stamina'?'提神':'+'+ITEMS[id].amount)+'　剩 '+g.inventory[id].count,icon:id,do:()=>B.use(id)})):[{label:'背包裡沒有吃的',note:'找一間小吃店或便利店',do:()=>{}}]}
  if(page==='rides'){const R=s.rides;return[...R.list.map((q,i)=>({label:MODELS[q.model].name,note:q.lost?'需要保險 NT$400':i===R.out?'在外面':'車況 '+q.hp+'%',do:()=>{if(R.call(i))this.close()}})),{label:'買車、賣車',do:()=>{this.close();this.actions.menu('rides')}},{label:'叫回原本的機車',note:'NT$60',do:()=>{if(s.gadgets.callRide())this.close()}}]}
  if(page==='say')return Object.entries(this.actions.emotes()).map(([k,t])=>({label:t,do:()=>{this.actions.emote(k);this.close()}}));return[]}
 render(){if(!this.open)return;const rows=this.list=this.rows();this.at=Math.max(0,Math.min(rows.length-1,this.at));$('quick').innerHTML=`<header><b>${{main:'隨身選單',gps:'快速導航',food:'吃的喝的',rides:'我的車',say:'說一句'}[this.stack.at(-1)]}</b><button data-back="1">${this.stack.length>1?'返回':'關閉'}</button></header>`+rows.map((r,i)=>`<button data-row="${i}" class="${i===this.at?'on':''}">${r.icon?icon(r.icon,38):''}<span>${r.label}</span><small>${r.note||''}${r.more?' ›':''}</small></button>`).join('')}
 go(){const r=this.list?.[this.at];if(!r)return;r.do();this.actions.events();if(this.open)this.render()}
 side(){}
 // Returns true when the key was for the menu.
 key(k){if(!this.open)return false;if(k==='arrowdown'||k==='arrowup'){const n=this.list.length;this.at=(this.at+(k==='arrowdown'?1:-1)+n)%n;this.render();return true}if(k==='enter'||k==='arrowright'){this.go();return true}if(k==='backspace'||k==='arrowleft'){this.back();return true}if(k==='m'||k==='escape'){this.close();return true}return false}
 update(dt){if(!this.open)return;if(this.game.dead||this.game.metro?.active){this.close();return}this.t=(this.t||0)-dt;if(this.t<=0){this.t=.5;this.render()}}
}
