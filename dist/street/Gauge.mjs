import {modelOf,tuned} from './Models.mjs';
import {cruiseOf} from './Flight.mjs';
// What the panel beside the speed says about the vehicle. The number and the bar come from the same value, so they cannot disagree.
// `hp` runs from 0 to 100 for every vehicle; how much a hit takes off depends on how tough the model is (Models.mjs).
export const condition=v=>{const n=!v||!(v.hp>0)?0:Math.min(100,Math.max(1,Math.round(v.hp)));return{n,level:n<30?'bad':n<=60?'worn':'good',text:n<=0?'車況 0%　損毀':n<30?'⚠ 車況 '+n+'%　快壞了':'車況 '+n+'%'}};
// What it can do, as it stands, with whatever has been fitted: told once on getting in, so it is not taken for the speed.
export const estimate=v=>{const m=modelOf(v),top=Math.round(tuned(v).max*3.6),better=top>Math.round(m.max*3.6)+.5;return m.name+'　極速約 '+top+' km/h'+(better?'（改裝後）':m.air==='wing'?'　巡航 '+Math.round(cruiseOf(m)*3.6):'')};
const $=id=>document.getElementById(id);
export class Gauge{
 constructor(game){this.game=game;this.id=null;this.hp=0;this.lost=0;this.until=0;this.shown='';this.fresh=0}
 update(now){const v=this.game.activeVehicle(),bar=$('vehicleFill'),pop=$('vehicleLoss');if(!v){this.id=null;pop?.classList.add('hidden');return}
  {const key=v.id+v.model+tuned(v).max,box=$('speedometer');if(this.seat!==key){this.seat=key;this.fresh=now+4500;this.told=estimate(v)}const on=now<this.fresh;if((box.dataset.fresh==='yes')!==on)box.dataset.fresh=on?'yes':'no';const t=on?this.told:modelOf(v).name;if($('vehicleLabel').textContent!==t)$('vehicleLabel').textContent=t}
  const c=condition(v);
  // A new seat, a repair or a loaded game only sets the mark; what goes down after that is shown for a moment.
  if(this.id!==v.id||this.model!==v.model||v.hp>this.hp+.01){this.id=v.id;this.model=v.model;this.hp=v.hp;this.lost=0;this.until=0}
  const drop=this.hp-v.hp;if(drop>.01){this.hp=v.hp;if(now>this.until)this.lost=0;this.lost+=drop;if(this.lost>=.5)this.until=now+1700}
  const key=c.text+c.level;if(this.shown!==key){this.shown=key;$('vehicleHealth').textContent=c.text;if(bar){bar.style.width=c.n+'%';bar.classList.toggle('low',c.level==='bad');bar.classList.toggle('worn',c.level==='worn')}$('speedometer').dataset.condition=c.level;$('speedometer').setAttribute?.('aria-label',modelOf(v).name+'　'+c.text)}
  if(pop){const on=now<this.until&&this.lost>=.5;pop.classList.toggle('hidden',!on);if(on){const t='−'+Math.max(1,Math.round(this.lost))+'%';if(pop.textContent!==t)pop.textContent=t}}}
}
