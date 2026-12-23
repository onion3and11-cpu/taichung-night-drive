import {phrase} from '../street/Mobile.mjs';
import {journeyFrame} from '../transit/JourneyTimeline.mjs';
import {distance} from '../core.mjs';
const $=id=>document.getElementById(id);
export class MetroUI{
 constructor(game,actions){this.game=game;this.actions=actions;this.timer=0;
  $('metroButton').onclick=()=>actions.metro();$('metroStations').addEventListener('click',e=>{const b=e.target.closest('[data-metro]');if(b&&!b.disabled)actions.metroSelect(b.dataset.metro)});
  $('metroViewWindow').onclick=()=>actions.transitView('window');$('metroViewCarriage').onclick=()=>actions.transitView('carriage');
  $('metroSkip').onclick=()=>actions.metroSkip();$('metroExit').onclick=()=>actions.interact();
 }
 render(){const m=this.game.metro;if(!m)return;const origin=m.nearby(),p=this.game.player,nearest=m.nearest();
  $('metroOrigin').textContent=origin?'目前入口：'+origin.name+' · '+m.lineFor(origin).name:'所在街區：'+(this.game.region?.name||'臺中')+' · 最近入口 '+nearest.name+' '+Math.round(distance(p,nearest.entry))+' m';
  $('metroInstructions').textContent=p.vehicle?phrase('先按 F／上下車下車，再進站。',document.body.dataset.controls):this.game.region?.id==='central'?'臺中車站只有臺鐵。選擇綠線目的站後，會安排經松竹、大慶或新烏日轉乘；出站後步行至捷運入口。':'綠線 18 站依序停靠。可選目的站，也可於中途停站下車；轉乘需出站步行至另一個入口。';
  const pending=m.destination&&m.routeTo(m.destination);
  $('metroStations').innerHTML=(pending?`<div class="transit-itinerary"><small>接續旅程</small><p>${m.routeText(pending)}</p><button data-metro="${m.destination}">繼續前往 ${pending.destination.name} ↗</button></div>`:'')+m.lines.map(line=>`<div class="transit-line-title ${line.id==='green'?'green-title':''}"><strong>${line.name}${line.id==='green'?' · 18 站':''}</strong><small>遊戲免費體驗 · 非實際票價</small></div>`+m.stations.filter(s=>m.lineFor(s).id===line.id).sort((a,b)=>a.order-b.order).map(s=>{
   const here=origin?.id===s.id,plan=m.routeTo(s.id),first=plan?.steps[0],board=origin?.id===plan?.origin.id&&first?.type==='ride';
   const caption=here?'目前車站':!plan?'暫無可用路線':board?(first.to===s.id?'搭乘 · ': '先搭至 '+m.station(first.to).name+' · ')+Math.ceil(m.duration(origin,m.station(first.to))+7)+'s':first?.type==='walk'?'步行轉乘 '+m.lineFor(m.station(first.to)).name:'導航至 '+plan.origin.name+'入口';
   return `<button data-metro="${s.id}" class="${s.line==='regional'?'rail-station':'green-station'}" ${here||!plan||board&&p.vehicle?'disabled':''}><span class="metro-code">${s.code}</span><span><b>${s.name}</b><small>${s.desc||s.en}</small>${plan&&!here&&plan.steps.length>1?`<small class="transit-path">${m.routeText(plan)}</small>`:''}</span><em>${caption}</em></button>`;
  }).join('')).join('');
 }
 update(dt){const m=this.game.metro,t=m?.trip,active=!!t;this.timer-=dt;if(this.timer>0&&this.lastActive===active)return;this.timer=.1;this.lastActive=active;document.body.dataset.transit=active?'yes':'no';$('metroRide').classList.toggle('hidden',!active);if(!t)return;
  const labels={boarding:'上車中 · 請留意月台間隙',closing:'車門即將關閉',riding:'列車行駛中',stopping:'中途停站 · 可於本站下車',arriving:'列車即將進站',arrived:'已到站 · 車門已開啟'},from=m.station(t.from),to=m.station(t.to),f=journeyFrame(m);
  $('metroSceneLabel').textContent=f.label;
  $('metroLineName').textContent=m.line.name+' / '+m.line.en;
  $('metroRideState').textContent=labels[m.phase];$('metroDestination').textContent=to.name;$('metroRouteText').textContent=from.name+' → '+to.name+(from.line==='green'?' · 各站停靠':' · 遊戲節選站車程');
  $('metroTime').textContent=m.phase==='arrived'?phrase('按 E／出站繼續旅程',document.body.dataset.controls):m.remaining+' 秒後到目的站';$('metroProgress').style.width=Math.round(m.progress*100)+'%';$('metroExit').hidden=!m.exitStation;$('metroExit').textContent=m.phase==='stopping'?'在 '+f.stop.name+' 下車':'出站 E ↗';$('metroSkip').hidden=m.phase==='arrived';
 }
}
