import {lift} from '../world/Lift.mjs';
import * as T from '../three.module.js';
const $=id=>document.getElementById(id),at=new T.Vector3();
// Where the gun in the nose points, on the glass, with its heat beside it.
export class NoseSight{
 constructor(game){this.game=game;this.el=$('noseSight');this.bar=this.el?.querySelector?.('em');this.text=this.el?.querySelector?.('small')}
 update(camera){const e=this.el,c=this.game.street?.cannon,on=!!c?.active&&!!c.sight&&!this.game.dead;if(!e||!this.bar)return;document.body.dataset.cannon=on?'on':'off';e.classList.toggle('hidden',!on);if(!on)return;
  const s=c.sight;at.set(s.x,s.y+lift(s.x,s.z),s.z).project(camera);const out=at.z>1;e.style.transform=`translate(${((Math.max(-.92,Math.min(.92,at.x))*.5+.5)*innerWidth).toFixed(1)}px,${((-Math.max(-.86,Math.min(.86,at.y))*.5+.5)*innerHeight).toFixed(1)}px)`;e.style.opacity=out?'0':'1';
  this.bar.style.height=Math.round(c.heat*100)+'%';e.classList.toggle('hot',c.heat>.7);e.classList.toggle('locked',c.locked);e.classList.toggle('on',s.on);const t=c.locked?'過熱':Math.round(s.far)+' m';if(this.text.textContent!==t)this.text.textContent=t}
}
