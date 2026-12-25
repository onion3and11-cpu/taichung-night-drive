import * as T from '../three.module.js';
import {ITEMS} from '../simulation.mjs';
import {FEEL,STRIKES} from '../data/armory.mjs';
import {gearGeometry} from './Gear.mjs';
import {LOCAL} from '../data/goods.mjs';
import {clamp} from '../core.mjs';
// Poses for everything a person can hold. Positions are metres from the feet, +z ahead, -x to the right.
// `hold` returns where both hands go, how the item is turned, how far the chest twists, and where loose parts sit.
const FEED=Object.fromEntries(LOCAL.map(f=>[f.id,f.shape]));
const mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t),span=(q,a,b)=>clamp((q-a)/(b-a),0,1),bump=(q,a,b,c,d)=>ease(span(q,a,b))*(1-ease(span(q,c,d)));
const V=(x=0,y=0,z=0)=>({x,y,z}),set=(o,x,y,z)=>{o.x=x;o.y=y;o.z=z;return o},lerp=(o,a,t)=>{o.x=mix(o.x,a[0],t);o.y=mix(o.y,a[1],t);o.z=mix(o.z,a[2],t);return o};
const E=new T.Euler(0,0,0,'YXZ'),Q=new T.Quaternion(),P=new T.Vector3(),S=new T.Vector3(),v3=new T.Vector3();
const out={right:V(),left:V(),useRight:false,useLeft:false,twist:0,lunge:0,dip:0,tilt:0,matrix:new T.Matrix4(),slide:V(),mag:V(),magRoll:0,showMag:true,alt:false,visible:true,scale:1};
const place=(x,y,z,yaw,pitch,roll=0,scale=1)=>{E.set(pitch,yaw,roll);out.scale=scale;out.matrix.compose(P.set(x,y,z),Q.setFromEuler(E),S.setScalar(scale))};
const point=(o,p)=>{v3.set(p[0],p[1],p[2]).applyMatrix4(out.matrix);return set(o,v3.x,v3.y,v3.z)};
// Strikes: [seconds, hand x y z, yaw, pitch, twist]. Contact is always at .16 s, matching the damage check.
const K={
 sweep:[[0,-.2,1.2,.14,0,-2.0,0],[.085,-.36,1.32,-.06,-2.0,-.25,-.75],[.16,-.07,1.22,.42,0,.05,.1],[.25,.2,1.2,.24,1.75,-.05,.75],[.36,.2,1.18,.22,1.9,.05,.75]],
 back:[[0,.2,1.18,.22,1.9,0,.75],[.085,.24,1.22,.14,2.2,-.15,.85],[.16,-.05,1.2,.43,0,.02,0],[.25,-.36,1.24,.14,-1.75,-.05,-.6],[.36,-.35,1.2,.12,-1.8,.1,-.55]],
 over:[[0,-.2,1.24,.14,0,-1.8,0],[.09,-.1,1.8,-.03,0,-2.35,-.2],[.16,-.05,1.3,.45,0,.1,.12],[.24,-.05,.96,.42,0,1.0,.25],[.4,-.06,.95,.4,0,1.05,.2]],
 slash:[[0,-.22,1.1,.26,.3,-.2,0],[.07,-.34,1.42,.08,-1.3,-.5,-.45],[.16,-.05,1.3,.46,.1,0,.2],[.24,.17,1.12,.28,1.4,.3,.5]],
 slashBack:[[0,.17,1.12,.28,1.4,.3,.5],[.07,.2,1.3,.2,1.7,0,.55],[.16,-.04,1.32,.46,0,0,.05],[.24,-.32,1.24,.2,-1.3,.1,-.35]],
 thrust:[[0,-.24,1.2,.1,0,0,-.2],[.08,-.26,1.2,-.1,0,-.05,-.6],[.16,-.06,1.32,.54,.05,0,.45],[.24,-.06,1.32,.5,.05,0,.4]],
 jab:[[0,.1,1.44,.32,0,0,0],[.06,.14,1.4,.22,0,0,.2],[.16,.0,1.47,.56,0,0,-.45],[.24,.05,1.46,.42,0,0,-.2]],
 cross:[[0,-.1,1.42,.28,0,0,0],[.07,-.2,1.38,.08,0,0,-.35],[.16,-.02,1.47,.58,0,0,.5],[.25,-.05,1.45,.44,0,0,.3]],
 upper:[[0,-.12,1.4,.26,0,0,0],[.085,-.24,1.0,.06,0,0,-.55],[.16,-.03,1.5,.45,0,0,.45],[.26,-.02,1.72,.36,0,0,.6],[.38,-.05,1.66,.32,0,0,.4]]
};
const REST={pipe:[-.21,1.2,.15,0,-2.05],axe:[-.21,1.18,.15,0,-2.0],baton:[-.25,1.02,.14,.1,.35],wrench:[-.27,1.0,.12,.05,.5],bat:[-.21,1.2,.15,0,-2.05],hammer:[-.21,1.18,.15,0,-2.0],knife:[-.23,1.08,.27,.35,-.15],machete:[-.27,1.0,.12,.05,.42],crowbar:[-.27,1.0,.12,.05,.5]};
function swing(style,t,total){const k=K[style];let a=k[0],b=k[0];if(t>=k.at(-1)[0]){a=k.at(-1);const back=ease(span(t,a[0],Math.max(a[0]+.12,Math.min(total,a[0]+.32))));return{at:a.slice(1),back}}for(let i=1;i<k.length;i++)if(t<k[i][0]){a=k[i-1];b=k[i];break}const u=span(t,a[0],b[0]),q=b[0]===.16?u*u:ease(u);return{at:a.slice(1).map((n,i)=>mix(n,b[i+1],q)),back:0}}
const TWO=new Set(['bat','hammer','pipe','axe']);
export function hold(c,o){
 const id=c.weapon,item=ITEMS[id],kind=item?.kind||(id==='ball'?'throw':undefined),step=Math.sin(o.phase)*o.weight,breath=Math.sin(o.time*1.7)*.004,sh=o.shoulder;
 Object.assign(out,{useRight:false,useLeft:false,twist:0,lunge:0,dip:0,tilt:0,showMag:true,alt:false,visible:true,magRoll:0});set(out.slide,0,0,0);set(out.mag,0,0,0);
 if(kind==='gun')return gun(c,o,FEEL[id],step,breath,sh);
 if(kind==='melee')return melee(c,o,id,item,step);
 return carry(c,o,id,kind,step,breath);
}
function gun(c,o,f,step,breath,sh){
 const k=c.kick||0,two=f.hold==='long',s=f.scale,q=c.reload>0&&c.reloadTotal?1-clamp(c.reload/c.reloadTotal,0,1):-1,r=Math.max(clamp(c.ready??1,0,1),q<0?0:ease(span(q,0,.09))),act=f.pump?bump((c.since??9)-f.pump,0,.13,.17,.34):0,pitch=(c.cover?1.2:c.pitch||0)-k*k*f.push*2.1;
 let x,y,z,yaw=0,tilt=pitch,roll=0;
 if(two){x=mix(-.1,-.12,r);y=mix(sh-.29,sh+.0,r)+breath-Math.abs(step)*.018*(1-r);z=mix(.2,.28,r)-k*f.push*.75;yaw=mix(.62,0,r)+step*.05*(1-r);tilt=mix(.62,pitch,r);roll=mix(.1,0,r);out.twist=mix(-.3,-.85,r)}
 else{x=mix(-.25,-.045,r);y=mix(sh-.47,sh-.02,r)+breath;z=mix(.1+step*.16,.43,r)-k*f.push*.7;tilt=mix(1.28,pitch,r);out.twist=mix(0,-.12,r)}
 if(q>=0){const b=bump(q,0,.12,.86,1);tilt=mix(tilt,f.shell?-.12:.12,b*.8);roll+=(f.shell?-.55:.42)*b;y-=.06*b;z-=(two?.03:.13)*b;yaw+=(two?.16:.22)*b}
 // Turn about the shoulder so the sights stay in front of the eyes.
 const c1=Math.cos(tilt),s1=Math.sin(tilt),z0=z,dy=two?.0:.0;if(r>.5){y+=-s1*z0+dy;z=c1*z0}
 place(x,y,z,yaw,tilt,roll,s);out.useRight=true;point(out.right,[0,-.035,-.012]);
 out.slide.z=f.pump?-act*(two&&f.shell?.085:.075):-Math.max(0,k-.35)*.07;
 const fore=f.fore||[.014,-.052,.012];if(two||r>.35||q>=0){out.useLeft=true;const hand=f.shell?[fore[0],fore[1],fore[2]+out.slide.z]:fore;point(out.left,hand);if(!two)out.useLeft=r>.35||q>=0}
 if(f.pump&&!f.shell&&act>0)lerp(out.right,[x-.055,y+.03,z-.08],act*.9);
 if(q>=0){const belt=[.17,1.02,.09];
  if(f.shell){const u=q,up=ease(span(u,.25,.75));set(out.mag,0,-.16*(1-up),-.02);out.showMag=u>.22&&u<.9;point(out.left,[f.mag[0],f.mag[1]-.16*(1-up),f.mag[2]]);lerp(out.left,belt,1-ease(span(u,.05,.35)))}
  else if(c.weapon==='revolver'){const open=bump(q,.08,.2,.78,.88);out.mag.x=open*.052;out.mag.y=-open*.012;point(out.left,[.07,.02,.06]);lerp(out.left,belt,bump(q,.28,.4,.5,.62))}
  else{const down=ease(span(q,.1,.26)),up=ease(span(q,.5,.68)),d=q<.45?down:1-up;out.mag.y=-.19*d;out.mag.z=-.05*d;out.showMag=q<.28||q>.46;point(out.left,[f.mag[0]+.01,f.mag[1]-.19*d-.02,f.mag[2]-.05*d]);lerp(out.left,belt,bump(q,.24,.36,.44,.54));const rack=bump(q,.74,.8,.84,.9);out.slide.z=-.06*rack;if(q>.68){const h=f.fore||[.014,-.052,.012],to=bump(q,.68,.76,.86,.96);point(out.left,h);v3.set(two?-.03:.0,two?.07:.09,(two?.05:-.03)+out.slide.z).applyMatrix4(out.matrix);lerp(out.left,[v3.x,v3.y,v3.z],to)}}}
 return out}
function melee(c,o,id,item,step){const list=STRIKES[id],style=(list?.[c.combo||0]||['sweep'])[0],t=c.swingTime??-1,active=t>=0&&t<Math.max(.5,item?.cool||.5),guard=clamp(c.ready??0,0,1);
 // The whole body goes into a strike: load on the back foot, then step in as it lands. Contact stays at .16 s.
 if(active){const wind=bump(t,0,.06,.09,.15),land=bump(t,.09,.16,.25,.50),heavy=style==='over'||style==='sweep'||style==='upper'||style==='thrust'?1:.62;out.lunge=(.24*land-.05*wind)*heavy;out.dip=(.035*wind+.055*land)*heavy;out.tilt=(.20*land-.11*wind)*heavy}
 if(id==='fist'){if(!active&&guard<.02)return out;const bob=Math.sin(o.time*7)*.012*guard;out.useRight=out.useLeft=true;set(out.right,-.1,1.42+bob,.27);set(out.left,.1,1.45-bob,.33);if(!active&&guard<1){const w=1-guard;lerp(out.right,[-.24,o.shoulder-.5,.06],w);lerp(out.left,[.24,o.shoulder-.5,.06],w)}
  if(active){const m=swing(style,t,item.cool),a=m.at,h=style==='jab'?out.left:out.right,w=1-m.back;lerp(h,a,w);out.twist=a[5]*w}out.visible=false;return out}
 const rest=REST[id]||REST.crowbar;let x=rest[0],y=rest[1]-Math.abs(step)*.015,z=rest[2]+(TWO.has(id)?0:step*.1),yaw=rest[3],pitch=rest[4]+step*.05;
 if(guard>0&&!active&&id!=='knife'){x=mix(x,-.2,guard);y=mix(y,1.26,guard);z=mix(z,.2,guard);pitch=mix(pitch,TWO.has(id)?-1.75:-1.0,guard)}
 if(active){const m=swing(style,t,item.cool),a=m.at,w=1-m.back;x=mix(x,a[0],w);y=mix(y,a[1],w);z=mix(z,a[2],w);yaw=mix(yaw,a[3],w);pitch=mix(pitch,a[4],w);out.twist=a[5]*w}
 place(x,y,z,yaw,pitch,0,1.12);out.useRight=true;set(out.right,x,y,z);
 if(TWO.has(id)&&(active||guard>.4)){out.useLeft=true;point(out.left,[.0,0,id==='bat'||id==='pipe'?-.075:active?-.07:.14])}else if(guard>.3||active){out.useLeft=true;set(out.left,.13,1.36,.26)}
 return out}
function carry(c,o,id,kind,step,breath){const q=c.use>0?1-c.use/(c.useTotal||1):-1,u=q>=0?bump(q,0,.22,.72,1):0;out.useRight=true;
 if(kind==='throw'){const t=c.throwTime??-1;let p=[-.22,1.2+breath,.3],pitch=0;if(t>=0&&t<.55){const a=[-.3,1.62,-.14],b=[-.08,1.62,.5];if(t<.16){const w=ease(t/.16);p=p.map((n,i)=>mix(n,a[i],w));out.twist=-.5*w}else if(t<.27){const w=ease((t-.16)/.11);p=a.map((n,i)=>mix(n,b[i],w));out.twist=mix(-.5,.45,w)}else{const w=ease((t-.27)/.28);p=b.map((n,i)=>mix(n,[-.22,1.2,.3][i],w));out.twist=.45*(1-w)}out.visible=t<.24}else out.visible=(c.count??1)>0;set(out.right,...p);place(p[0],p[1]-(id==='smoke'?.0:.03),p[2]+.02,0,pitch,step*.08,1.15);return out}
 if(id==='torch'){const y=o.shoulder-.23+breath;set(out.right,-.2,y,.34);place(-.2,y,.36,0,clamp(c.pitch||0,-.5,.6)+.06,0,1.15);return out}
 if(id==='umbrella'){if(c.open){set(out.right,-.13,1.22+breath,.2);out.alt=true;place(-.13,1.22+breath,.2,0,-1.5+step*.02,0,1.05)}else{const y=o.shoulder-.5;set(out.right,-.26,y,.05+step*.12);place(-.26,y,.05+step*.12,0,1.22-step*.12,0,1)}return out}
 if(id==='phone'){const r=[-.06,1.37+breath,.31],ear=[-.135,1.665,.035];set(out.right,...r.map((n,i)=>mix(n,ear[i],u)));place(out.right.x,out.right.y+.0,out.right.z+.018*(1-u),-1.5*u,.42*(1-u),0,1.15);return out}
 if(id==='binoculars'){const l=clamp(c.ready??0,0,1);set(out.right,mix(-.2,-.075,l),mix(1.18+breath,1.64,l),mix(.28,.2,l));place(mix(-.17,0,l),mix(1.2+breath,1.655,l),mix(.3,.2,l),0,clamp(c.pitch||0,-.4,.5)*l,0,1.1);if(l>.05){out.useLeft=true;set(out.left,.075,1.64,.2)}return out}
 if(id==='firstaid'||id==='medkit'||id==='ammoBox'||id==='repairKit'){const y=o.shoulder-.5,x=-.27,z=.03+step*.14,h=[-.07,1.2,.36];set(out.right,mix(x,h[0],u),mix(y,h[1],u),mix(z,h[2],u));place(out.right.x,out.right.y-.04,out.right.z-.01,-1.57*u,0,Math.sin(q*40)*.05*u,id==='firstaid'?1.1:1);if(u>.05){out.useLeft=true;set(out.left,.13,1.12+Math.sin(q*30)*.04,.36)}return out}
 if(id==='vest'||id==='armor'){set(out.right,mix(-.2,-.05,u),mix(1.32,1.46,u),mix(.28,.24,u));place(out.right.x+.02*u,out.right.y+.02,out.right.z+.02,mix(.4,1.57,u),0,0,1);out.visible=q<.62;if(u>.05){out.useLeft=true;set(out.left,.1,1.42,.26)}return out}
 if(id==='bandage'){const a=q*24;set(out.right,mix(-.17,.12+Math.cos(a)*.05,u),mix(1.17,1.17+Math.sin(a)*.05,u),mix(.3,.33,u));place(out.right.x,out.right.y+.02,out.right.z+.02,0,0,0,1.2);if(u>.05){out.useLeft=true;set(out.left,.05,1.2,.42)}return out}
 // Food and drink go to the mouth.
 const m=[-.03,1.6,.2],cup=FEED[id]==='cup'||id==='tea',tip=id==='drink'?-.95:cup?-.12:FEED[id]==='bowl'?-.32:id==='coffee'?-.8:-.5;set(out.right,mix(-.17,m[0],u),mix(1.19+breath,m[1],u),mix(.31,m[2],u));place(out.right.x+.005,out.right.y+(cup?-.03*u:.02),out.right.z+.045,.0,tip*u,0,1.2);return out}
// Two-bone arm. The elbow drops and swings out, away from the ribs.
export function elbow(sh,h,side,o={x:0,y:0,z:0},A=.275,B=.262){const dx=h.x-sh.x,dy=h.y-sh.y,dz=h.z-sh.z,L=Math.hypot(dx,dy,dz)||.001,d=Math.min(A+B-.004,Math.max(.08,L));if(L>A+B-.004){const k=(A+B-.004)/L;h.x=sh.x+dx*k;h.y=sh.y+dy*k;h.z=sh.z+dz*k}const ux=dx/L,uy=dy/L,uz=dz/L,a=(A*A-B*B+d*d)/(2*d),r=Math.sqrt(Math.max(0,A*A-a*a));let px=side*.62,py=-1,pz=-.22;const dot=px*ux+py*uy+pz*uz;px-=ux*dot;py-=uy*dot;pz-=uz*dot;const n=Math.hypot(px,py,pz)||1;o.x=sh.x+ux*a+px/n*r;o.y=sh.y+uy*a+py/n*r;o.z=sh.z+uz*a+pz/n*r;return o}
// Geometry is built the first time an item is seen, then shared by everyone holding one.
export function gearShape(assets,id,part='main'){const key='gear:'+id+':'+part;if(!(key in assets.geometries)){const g=gearGeometry(id,part);if(!g)return null;assets.geometries[key]=g}return assets.geometries[key]?key:null}
