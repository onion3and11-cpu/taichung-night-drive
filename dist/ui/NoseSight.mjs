import {lift} from '../world/Lift.mjs';
import * as T from '../three.module.js';
const $=id=>document.getElementById(id),at=new T.Vector3();
// Where the gun in the nose points, on the glass, with its heat beside it.
export class NoseSight{
 constructor(game){this.game=game;this.el=$('noseSight');this.bar=this.el?.querySelector?.('em');this.text=this.el?.querySelector?.('small');this.box=$('lockBox');this.name=this.box?.querySelector?.('small');this.dot=$('gunDot');this.info=$('sightNote')}
 // Put an element where a point of the world is. Says whether that is in front of the camera.
 place(e,x,y,z,camera,wx=.92,wy=.86){at.set(x,y+lift(x,z),z).project(camera);const out=at.z>1;e.style.transform=`translate(${((Math.max(-wx,Math.min(wx,at.x))*.5+.5)*innerWidth).toFixed(1)}px,${((-Math.max(-wy,Math.min(wy,at.y))*.5+.5)*innerHeight).toFixed(1)}px)`;e.style.opacity=out?'0':'1';return!out}
 update(camera){const e=this.el,c=this.game.street?.cannon,on=!!c?.active&&!!c.sight&&!this.game.dead;if(!e||!this.bar)return;document.body.dataset.cannon=on?'on':'off';e.classList.toggle('hidden',!on);
  // With a turret the middle of the picture is where one looks; the sight follows as the barrel comes round.
  this.dot?.classList.toggle('hidden',!on||!c.turning);const t=on&&c.nose.how==='missile'?c.target:null;this.box?.classList.toggle('hidden',!t);if(t){this.place(this.box,t.x,c.high(t),t.z,camera);this.box.classList.toggle('locked',c.locking>=1);this.box.style.setProperty?.('--gap',(46-22*c.locking).toFixed(1)+'px');const w=(c.locking>=1?'已鎖定 ':'鎖定中 ')+Math.round(Math.hypot(t.x-this.game.player.x,t.z-this.game.player.z))+' m';if(this.name&&this.name.textContent!==w)this.name.textContent=w}
  if(!on)return;
  const s=c.sight,w=c.nose;this.place(e,s.x,s.y,s.z,camera);
  this.bar.style.height=Math.round(c.column*100)+'%';e.dataset.how=w.how;e.classList.toggle('hot',w.how==='gun'&&c.heat>.7);e.classList.toggle('locked',c.locked&&w.how==='gun');e.classList.toggle('on',s.on);const m=c.locked&&w.how==='gun'?'過熱':w.how==='missile'&&c.target?'':w.how==='shell'&&c.column<.98?'裝填中':Math.round(s.far)+' m';const note=c.note||'';if(this.info&&this.info.textContent!==note)this.info.textContent=note;e.classList.toggle('limit',!!c.over);if(this.text.textContent!==m)this.text.textContent=m}
}
