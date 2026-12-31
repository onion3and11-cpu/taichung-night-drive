import {lift} from '../world/Lift.mjs';
import * as T from '../three.module.js';
const $=id=>document.getElementById(id),at=new T.Vector3();
// Where the gun in the nose points, on the glass, with its heat beside it.
export class NoseSight{
 constructor(game){this.game=game;this.el=$('noseSight');this.bar=this.el?.querySelector?.('em');this.text=this.el?.querySelector?.('small');this.box=$('lockBox');this.name=this.box?.querySelector?.('small');this.dot=$('gunDot');this.info=$('sightNote');this.ring=$('leadRing')}
 // Put an element where a point of the world is. Says whether that is in front of the camera.
 place(e,x,y,z,camera,wx=.92,wy=.86){at.set(x,y+lift(x,z),z).project(camera);const out=at.z>1;e.style.transform=`translate(${((Math.max(-wx,Math.min(wx,at.x))*.5+.5)*innerWidth).toFixed(1)}px,${((-Math.max(-wy,Math.min(wy,at.y))*.5+.5)*innerHeight).toFixed(1)}px)`;e.style.opacity=out?'0':'1';return!out}
 // The frame round an aircraft: wide and yellow while it is only followed, closing in while a seeker takes hold, red once it has. With the distance
 // through the air and what the machine can still take.
 frame(camera,t,state,k){const c=this.game.street.cannon,box=this.box;box?.classList.toggle('hidden',!t);if(!t||!box)return;const p=this.game.player,y=c.high(t);this.place(box,t.x,y,t.z,camera);box.classList.toggle('locked',state==='locked');box.classList.toggle('valid',state==='valid');box.style.setProperty?.('--gap',(state==='valid'?30:46-22*k).toFixed(1)+'px');
  const far=Math.round(Math.hypot(t.x-p.x,t.z-p.z,y-(this.game.groundAt?.(p.x,p.z)||0)-(p.height||0))),w=(state==='locked'?'已鎖定 ':state==='valid'?'有效 ':'鎖定中 ')+far+' m · 耐久 '+Math.ceil(Math.max(0,t.hp))+'%';if(this.name&&this.name.textContent!==w)this.name.textContent=w}
 update(camera){const e=this.el,S=this.game.street,c=S?.cannon,on=!!c?.active&&!!c.sight&&!this.game.dead;if(!e||!this.bar)return;document.body.dataset.cannon=on?'on':'off';e.classList.toggle('hidden',!on);
  // With a turret the middle of the picture is where one looks; the sight follows as the barrel comes round.
  this.dot?.classList.toggle('hidden',!on||!c.turning);const L=S?.shoulder,seeker=on&&c.nose.how==='missile'?c:!on&&L?.target?L:null,t=seeker?.target||on&&c.track?.e||null;this.frame(camera,t,seeker?.target?seeker.locking>=1?'locked':'locking':'valid',seeker?.locking||0);
  // Where to hold so that a round and the aircraft arrive together. Guns whose bullets are there at once need no such thing: their sight is the real point.
  {const l=on&&c.track&&c.lead;this.ring?.classList.toggle('hidden',!l);if(l)this.place(this.ring,l.plan.x,l.plan.y,l.plan.z,camera)}
  if(!on)return;
  const s=c.sight,w=c.nose;this.place(e,s.x,s.y,s.z,camera);
  this.bar.style.height=Math.round(c.column*100)+'%';e.dataset.how=c.sky?'shell':w.how;e.classList.toggle('hot',w.how==='gun'&&c.heat>.7);e.classList.toggle('locked',c.locked&&w.how==='gun');e.classList.toggle('on',s.on);const m=c.locked&&w.how==='gun'?'過熱':w.how==='missile'&&c.target?'':w.how==='shell'&&c.column<.98?'裝填中':Math.round(s.far)+' m';const note=c.note||'',icon=note&&ICON[c.icon]||'';if(this.info){if(this.info.textContent!==note)this.info.textContent=note;if(this.info.dataset.icon!==icon)this.info.dataset.icon=icon}e.classList.toggle('limit',!!c.over||c.icon==='up'||c.icon==='wall'||c.icon==='far');if(this.text.textContent!==m)this.text.textContent=m}
}
// The same as the line beside the sight, for whoever has no time to read it.
const ICON={air:'◇',turn:'↻',up:'▲',far:'↔',wall:'▦',load:'◔',heat:'!'};
