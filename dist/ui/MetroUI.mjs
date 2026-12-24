import {phrase} from '../street/Mobile.mjs';
import {distance} from '../core.mjs';
import {lineById,trackAt} from '../transit/Rail.mjs';
import {TOWNS} from '../data/geo.mjs';
const $=id=>document.getElementById(id),span=s=>s<100?Math.ceil(s)+' 秒':Math.round(s/60)+' 分鐘';
export class MetroUI{
 constructor(game,actions){this.game=game;this.actions=actions;this.timer=0;this.line=null;
  $('metroButton').onclick=()=>actions.metro();$('metroStations').addEventListener('click',e=>{const l=e.target.closest('[data-line]');if(l){this.line=l.dataset.line;this.render();return}const b=e.target.closest('[data-metro]');if(b&&!b.disabled)actions.metroSelect(b.dataset.metro)});
  $('metroViewWindow').onclick=()=>actions.transitView('window');$('metroViewCarriage').onclick=()=>actions.transitView('carriage');if($('metroViewOutside'))$('metroViewOutside').onclick=()=>actions.transitView('outside');
  $('metroSkip').onclick=()=>actions.metroSkip();$('metroExit').onclick=()=>actions.interact()}
 render(){const m=this.game.metro;if(!m)return;const origin=m.nearby(),p=this.game.player,nearest=m.nearest(),found=m.search(),shown=this.line&&m.lines.some(l=>l.id===this.line)?this.line:(origin||nearest).line,line=m.lines.find(l=>l.id===shown);
  $('metroOrigin').textContent=origin?'你在 '+origin.name+'站入口 · '+m.lineFor(origin).name:'最近的入口：'+nearest.name+'站（'+m.lineFor(nearest).name+'）· '+Math.round(distance(p,nearest.entry))+' 公尺';
  $('metroInstructions').textContent=p.vehicle?phrase('先按 F／上下車下車，再進站。',document.body.dataset.controls):origin?'選目的地就會上車。要換線的話，會先帶你到轉乘站。':'先選目的地，會導航到最近的入口。';
  const pending=m.destination&&m.routeTo(m.destination,found);
  $('metroStations').innerHTML=(pending?`<div class="transit-itinerary"><small>接續旅程</small><p>${m.routeText(pending)}</p><button data-metro="${m.destination}">繼續前往 ${pending.destination.name} ↗</button></div>`:'')+`<div class="line-tabs">${m.lines.map(l=>`<button data-line="${l.id}" aria-pressed="${l.id===shown}" style="--c:${l.color}">${l.name}</button>`).join('')}</div><div class="transit-line-title"><strong>${line.name}</strong><small>${line.stops.length} 站 · 免費搭乘</small></div>`+m.stations.filter(s=>s.line===shown).map(s=>{const here=origin?.id===s.id,plan=m.routeTo(s.id,found),first=plan?.steps[0],board=origin&&first?.type==='ride',town=TOWNS.find(t=>t.id===s.town);
   const caption=here?'你在這裡':!plan?'到不了':board?(first.to===s.id?'直達 · ':'轉乘 · ')+span(plan.cost):'導航';
   return`<button data-metro="${s.id}" class="stop" style="--c:${line.color}" ${here||!plan||board&&p.vehicle?'disabled':''}><span class="metro-code">${s.code}</span><span><b>${s.name}</b><small>${town?town.county:'臺中市'}${s.under?' · 地下':''}</small>${plan&&!here&&plan.steps.length>1?`<small class="transit-path">${m.routeText(plan)}</small>`:''}</span><em>${caption}</em></button>`}).join('')}
 update(dt){const m=this.game.metro,t=m?.trip,active=!!t;this.timer-=dt;if(this.timer>0&&this.lastActive===active)return;this.timer=.1;this.lastActive=active;document.body.dataset.transit=active?'yes':'no';$('metroRide').classList.toggle('hidden',!active);if(!t)return;
  const from=m.station(t.from),to=m.station(t.to),ph=m.phase,mo=m.motion,line=m.plan.line,next=line.stops[m.plan.legs[mo.leg].to],state={boarding:'上車中',closing:'車門即將關閉',riding:'下一站 '+next.name,stopping:'停靠 '+(m.stop?.name||''),arriving:'進站中',arrived:'已到站 · 車門開啟'}[ph];
  $('metroRide').style.setProperty('--c',line.color);$('metroSceneLabel').textContent=mo.v>1?Math.round(mo.v*3.6*(line.car==='hsr'?.72:1))+' 公里／時':'';$('metroLineName').textContent=line.name+' / '+line.en;$('metroRideState').textContent=state;$('metroDestination').textContent=to.name;$('metroRouteText').textContent=from.name+' → '+to.name+(m.plan.legs.length>1?' · 途中停 '+(m.plan.legs.length-1)+' 站':' · 直達');
  $('metroTime').textContent=ph==='arrived'?phrase('按 E／出站',document.body.dataset.controls):span(m.remaining)+'後到站';$('metroProgress').style.width=Math.round(m.progress*100)+'%';$('metroExit').hidden=!m.exitStation;$('metroExit').textContent=ph==='stopping'?'在 '+(m.stop?.name||'')+' 下車':'出站 E ↗';$('metroSkip').hidden=ph==='arrived'}
}
