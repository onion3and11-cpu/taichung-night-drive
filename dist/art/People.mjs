import * as T from '../three.module.js';
import {clamp} from '../core.mjs';
import {hold,elbow} from './Held.mjs';
import {foot,trunk,arm,joint} from './Gait.mjs';
import {citizen,heroLook,remoteLook,PEOPLE} from '../data/characters.mjs';
// Turns a person's data into a posed body. Lengths are for a 1.80 m figure and scaled to the real height.
const V=()=>({x:0,y:0,z:0}),set=(o,x,y,z)=>{o.x=x;o.y=y;o.z=z;return o},mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t),bump=(q,a,b,c,d)=>ease(clamp((q-a)/(b-a),0,1))*(1-ease(clamp((q-c)/(d-c),0,1)));
const tr={},sw={swing:0,bend:0,cross:0},NONE={},TILT=new T.Matrix4(),ft={z:0,y:0,pitch:0},hipP=V(),knee=V(),ank=V(),sh=V(),el=V(),ha=V(),wA=new T.Vector3(),wB=new T.Vector3(),wC=new T.Vector3(),wS=new T.Vector3(),dir=new T.Vector3(),side=new T.Vector3(),front=new T.Vector3();
const O=new T.Object3D(),L=new T.Matrix4(),W=new T.Matrix4(),chest=new T.Matrix4(),head=new T.Matrix4(),base=new T.Matrix4(),scale=new T.Matrix4(),X=new T.Vector3(),Y=new T.Vector3(),Z=new T.Vector3();
O.rotation.order='YXZ';
const cache=new Map();
// Anyone without a record of their own is a citizen generated from their name.
export function lookOf(key,appearance){if(appearance?.remote)return remoteLook(appearance.remote);if(appearance?.hero)return heroLook();if(appearance?.contact)return PEOPLE[appearance.contact].look;if(appearance?.person)return appearance.person.look;const id=appearance?.job?key+appearance.job:key;let l=cache.get(id);if(!l){if(cache.size>500)cache.clear();l=citizen(key,appearance?.job||null).look;cache.set(id,l)}return l}
const place=(m,x,y,z,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>{O.position.set(x,y,z);O.rotation.set(rx,ry,rz);O.scale.set(sx,sy,sz);O.updateMatrix();return W.multiplyMatrices(m,O.matrix)};
const toWorld=(m,p,o)=>o.set(p.x,p.y,p.z).applyMatrix4(m);
const seedOf=k=>{let h=7;for(const c of String(k))h=(h*31+c.charCodeAt(0))>>>0;return h};
// Idle hands: what people do with themselves while standing.
const OUTER={hoodie:1,track:1,jacket:1,blazer:1,polo:1,tee:1,print:1,stripe:1,floral:1};
// Hats are pushed back a little, so the eyes stay in the light: height, depth, tilt, and room for hair.
const SIT={cap:[.010,-.006,-.20,0,0,1.02],police:[.012,-.006,-.17,0,0,1.02],bucket:[.012,-.004,-.10,0,0,1.12],straw:[.012,-.004,-.10,0,0,1.12],beanie:[.006,-.004,-.06,0,0,1.02]};
const STRAPPED={pack:1,sling:1,courier:1};
const HANDS={hail:(o,s,h,t)=>s===-1?set(o,-.30+Math.sin(t*6.2)*.09,h+1.03,.13):set(o,s*.21,h+.02,.06),pocket:(o,s,h)=>set(o,s*.205,h+.015,.085),hip:(o,s,h)=>set(o,s*.205,h+.10,.045),cross:(o,s,h)=>set(o,-s*.085,h+.255+(s===-1?.055:0),s===-1?.262:.215),talk:(o,s,h,t)=>s===-1?set(o,-.18+Math.sin(t*2.3)*.05,h+.24+Math.sin(t*3.1)*.05,.25+Math.sin(t*1.7)*.04):null,front:(o,s,h)=>set(o,s*.028,h-.035,.155),back:(o,s,h)=>set(o,s*.03,h+.02,-.165)};
// Now and then someone standing around checks the time, scratches their head or looks behind them.
const act={k:0,kind:0};
function fidget(time,seed){const t=time/12.5+seed%97*.37,p=t-Math.floor(t);act.kind=(Math.floor(t)+seed)%4;act.k=act.kind===3?0:bump(p,0,.035,.17,.215);return act}
// Whole-body poses that are neither standing nor walking. `t` is time, `k` how hard someone is working at it.
const BODY={
 swim:{hip:.935,lean:0,head:-.30,legs:(o,s,t,k)=>set(o,s*mix(.17,.085,k),mix(.16+Math.sin(t*3+s)*.05,.10,k),Math.sin(t*mix(3.2,11,k)+(s>0?Math.PI:0))*mix(.20,.13,k)+mix(.10,-.02,k)),arms:(o,s,t,k,y)=>{const a=t*3.9+(s>0?Math.PI:0);set(o,mix(s*(.44+Math.sin(t*2.6)*.10),s*(.20+.05*Math.sin(a)),k),mix(y-.20,y+Math.cos(a)*.47,k),mix(.30+Math.cos(t*2.6)*.08,Math.sin(a)*.40+.02,k))}},
 fall:{hip:.935,lean:-.10,head:-.34,legs:(o,s,t)=>set(o,s*(.24+Math.sin(t*5+s)*.02),.36,-.36+Math.sin(t*6.1+s*2)*.03),arms:(o,s,t,k,y)=>set(o,s*(.50+Math.sin(t*7+s)*.02),y+.13+Math.sin(t*5.3+s)*.03,-.06)},
 chute:{hip:.935,lean:.02,head:.10,legs:(o,s,t)=>set(o,s*.10,.14+(s>0?.05:0),.12+Math.sin(t*1.5+s*.6)*.07),arms:(o,s,t,k,y)=>set(o,s*.27,y+.44,.06)},
 vault:{hip:.86,lean:.52,head:-.25,legs:(o,s,t,k)=>set(o,-.20-(s>0?.12:0)-k*.18,.46+(s>0?.10:0),mix(-.34,.40,k)),arms:(o,s,t,k,y)=>s>0?set(o,.30,.30,mix(.42,-.24,k)):set(o,-.40,y-.02,.18)},
 dine:{hip:.50,lean:.14,head:.16,legs:(o,s)=>set(o,s*.12,.095,.44),arms:(o,s,t)=>{const q=Math.max(0,Math.sin(t*3.1))**1.5;s<0?set(o,-.13+q*.10,mix(.88,1.20,q),mix(.44,.17,q)):set(o,.14,.84,.40)}},
 sit:{hip:.50,lean:.05,head:0,legs:(o,s)=>set(o,s*.12,.095,.44),arms:(o,s,t,k,y)=>set(o,s*.13,.62,.26)}};
const IDLE=['relax','relax','pocket','cross','hip','relax','front'];
const GUNARM={x:0,y:0,z:0};
export function drawPerson(view,matrix,key,speed,phase,riding,combat,weight,travel,appearance={}){
 appearance=appearance||{};const P=view.people,l=lookOf(key,appearance),time=view.clock||0,seed=seedOf(key),f=l.sex==='f',pose=appearance.pose||null,k=l.tall;
 let body='';const near=view.near?view.near(matrix):0,lo=near>(view.game?.quality===0?13:21),far=near>48,tag=lo?':lo':'';if(near>(view.game?.quality===0?7:15))body=':lo';
 scale.makeScale(k,k,k);base.multiplyMatrices(matrix,scale);const M=base;
 const D=appearance.dyn||NONE,lift=D.lift||0,land=clamp(D.land||0,-.05,.26),push=clamp((D.push||0)/13,-1,1),fall=appearance.fall??1,down=pose==='down',cower=pose==='cower',drive=pose==='drive',flinch=appearance.flinch||0,hit=appearance.hit??Math.PI,hc=Math.cos(hit)*flinch,hsn=Math.sin(hit)*flinch;
 const moving=weight>.02&&!riding&&!pose;trunk(phase,speed,moving?weight:0,tr);const w0=(moving?weight:0)*(1-lift),run=tr.run*w0,jog=tr.jog*w0,still=1-(moving?weight:0);
 const whole=BODY[pose]||null,effort=appearance.effort??0;
 const old=l.face==='o'||f&&l.hair==='perm'&&l.face==='g'?1:0,breath=Math.sin(time*1.6+seed)*.5+.5;
 const mount=riding&&appearance.mount||null,rig=appearance.rig||null;
 // Standing weight rests on one leg, then slowly moves to the other.
 const calm=whole||rig?0:still*(1-lift)*(combat?.ready>.3||riding||down||cower||drive||flinch>.05||pose==='film'?0:1),side0=Math.sin(time*.40+seed%19)*2.4,rest=calm*(side0>1?1:side0<-1?-1:side0*(1.5-.5*side0*side0));
 const free=near<26&&calm>.9&&!appearance.role&&!combat?.use&&(!combat||combat.weapon==='fist')&&!pose?fidget(time,seed):null,fk=free?free.k:0;
 const held=combat&&!riding&&!cower&&!down&&!whole?hold(combat,{phase,weight,time,shoulder:.935+tr.bob+.50*Math.cos(tr.lean)}):null,lunge=held?.lunge||0,hz=lunge*.62;
 const vigour=(.86+seed%11*.028)*(old?.62:1),ready=held&&combat.ready>.5?combat.ready:0;
 let hip=rig?rig.hip/k:mount?mount.saddle/k:riding?.87:drive?appearance.seat:cower?.50+Math.sin(time*19+seed)*.004:.935+tr.bob-still*.005*breath-land-(held?.dip||0)-Math.abs(hc)*.045-Math.abs(push)*.018*w0-ready*.028-old*.012-Math.abs(rest)*.006,
  lean=rig?rig.lean:mount?mount.lean:riding?.17:drive?appearance.recline??-.12:cower?.62+Math.sin(time*2.1+seed)*.03:tr.lean*(old?.6:1)+old*.10+hc*(hc<0?.19:.27)+push*(push>0?.20:.17)*(1-lift*.6)+lift*.10+land*1.5+(held?.tilt||0)-(combat?.kick||0)*.035*(held?1:0),
  shift=riding||drive||cower||whole||rig?0:tr.shift+rest*.034+hsn*.05;
 if(whole){hip=whole.hip+(pose==='swim'?0:0);lean=whole.lean}
 if(down){const buckle=bump(fall,0,.34,.52,.95);hip=.935-buckle*.30;lean=mix(.05,0,fall)+buckle*.35;shift*=0}
 const bank=clamp(D.bank||0,-5,5);if((bank||mount?.roll||hz)&&!down){TILT.makeRotationZ(-bank*.040+(mount?.roll||0));TILT.elements[14]=hz;M.multiply(TILT)}
 // Strafing turns the pelvis and feet part of the way toward the direction of travel.
 const way=travel||0,back=Math.abs(way)>1.75,legYaw=w0*clamp(back?way-Math.sign(way)*Math.PI:way,-1.2,1.2)*.52,pelvis=legYaw-(tr.hip||0)*(held&&!moving?0:1)*(back?-1:1);
 const sx=.160*(f?.90:1)*l.wide,twist=(held?.twist||0)+(held?.useLeft?tr.twist*.25:tr.twist)*(held?.useLeft?1:vigour)+hsn*.45+flinch*.10*(seed%2?1:-1)+(fk&&free.kind===2?fk*.34*(seed%2?1:-1):0),roll=(tr.roll||0)*.5-rest*.040-hsn*.16+(drive?-(appearance.steer||0)*.05:0);
 // Chest and what is worn on it
 const belly=l.belly,sex=l.sex,b=chest.copy(place(M,shift,hip,0,lean,twist,roll,l.wide,1,l.wide));
 if(!(l.top[0]==='dress'&&!l.hips)&&l.hips&&!drive)P.add(`hips:${l.hips[0].includes('skirt')&&OUTER[l.top[0]]?l.hips[0]+'2':l.hips[0]}:${sex}:${belly}${body}`,place(M,shift,hip,0,lean*.25,pelvis+(held?.twist||0)*.42,-(tr.roll||0)*.9-rest*.060,l.wide,1,l.wide),l.hips[1],l.hips[2]);
 P.add(`top:${l.top[0]}:${sex}:${belly}${body}`,b,l.top[1],l.top[2],l.top[0]==='blazer'?l.top[3]:l.skin);
 if(!far)for(const w of l.wear)if(!((drive||appearance.open)&&['pack','courier'].includes(w[0])))P.add(`wear:${w[0]}:${sex}:${belly}${body}`,rig&&rig.pack<.995&&['pack','courier'].includes(w[0])?place(b,0,.30*(1-rig.pack),-.04*(1-rig.pack),0,0,0,Math.max(.001,rig.pack)):OUTER[l.top[0]]===1&&STRAPPED[w[0]]?place(b,0,.012,0,0,0,0,1.09,1.012,1.13):b,w[1],w[2]);
 if(appearance.armor>0&&!l.wear.some(w=>w[0]==='vest'||w[0]==='heavy'))P.add(`wear:${appearance.armor>45?'heavy':'vest'}:${sex}:${belly}${body}`,b,appearance.armor>45?'#39444c':'#66704b',appearance.armor>45?'#d9b25a':'#e4dcc6');
 // Head looks where the person is going, or around when idle
 const glance=whole?0:calm*(1-fk)*(Math.sin(time*.31+seed)*.34+Math.sin(time*.83+seed*2)*.12)+(fk?fk*[.42,-.12,.95*(seed%2?1:-1)][free.kind]:0)+bank*.055+(appearance.panic?.95*(seed%2?1:-1)*bump((time*.42+seed%13*.31)%1,0,.10,.24,.36):0),hy=down?0:-twist*.92+glance+(appearance.gaze||0),hx=whole?whole.head:clamp(down?mix(-.25,(seed%3-1)*.2,fall):-lean*.86-tr.nod+(fk?fk*[.42,.16,0][free.kind]:0)+(pose==='talk'?Math.sin(time*2.2+seed)*.05:0)+(held&&combat.ready>.5?clamp(combat.pitch||0,-.5,.5)*.5:0)+(pose==='film'?.05:combat?.weapon==='phone'&&!(combat.use>0)?.36:0)+(cower?.35:0)-hc*.05,-.36,down?.4:Math.abs(lean)<.05?.40:lean<0?.20:.40),hs=1.09*(f?.985:1);
 head.copy(place(b,0,.738,.004,hx,hy,down?.2*fall:rest*.055+hsn*.2+(drive?(appearance.steer||0)*.06:0)-(mount?.roll||0)*.7,hs/l.wide,hs,hs/l.wide));
 P.add(`face:${l.face}${tag}`,head,l.skin,l.hairColor);
 const helm=rig?.helm||0,helmet=riding&&!appearance.open||drive&&appearance.helmet||helm>.62,hat=appearance.bare?null:l.hat;if(!far){if(helm>0&&helm<=.62)P.add(`hat:helmet:${l.face}`,place(head,0,-.40*(1-ease(helm/.62)),.24*(1-ease(helm/.62)),.35*(1-ease(helm/.62)),0,0),appearance.hero?'#efe6d2':'#e9e4d8','#c9643a');if(helmet&&(riding||helm))P.add(`hat:helmet:${l.face}`,head,appearance.hero?'#efe6d2':['#e9e4d8','#33414a','#a8553e','#d7a644','#5c7d70'][seed%5],'#c9643a');else{P.add(`hair:${hat&&!['bald','buzz','bob','long','wave','pony','bangs'].includes(l.hair)?'buzz':l.hair}:${l.face}${tag}`,head,l.hairColor,l.hairColor,l.top[2]||'#8a3b38');if(hat)P.add(`hat:${hat[0]}:${l.face}${lo&&hat[0]!=='mask'?':lo':''}`,SIT[hat[0]]?place(head,0,...SIT[hat[0]]):head,hat[1],hat[2])}if(!lo||near<26)for(const e of l.extra)if(['towel','whistle'].includes(e[0]))P.add(`wear:${e[0]}:${sex}:${belly}${body}`,b,e[1],e[2]||e[1]);else if(!(helmet&&e[0]==='phones'))P.add('extra:'+e[0],head,e[1],e[2])}
 else P.add(`hair:${l.hair}:${l.face}:lo`,head,l.hairColor,l.hairColor,l.hairColor);
 // Legs
 const skirt=l.leg===0;if(!drive)for(const s of [-1,1]){const hx0=shift+s*(skirt?.066:.088)*l.wide,lw=f?.93:1;set(hipP,hx0*Math.cos(pelvis),hip-.045+s*rest*.012,(skirt?-.014:0)-hx0*Math.sin(pelvis));let toe=0;
  if(rig){const q=rig.feet[s===1?1:0];set(ank,q.x/k,q.y/k,q.z/k);ft.pitch=mix(0,rig.toe||0,rig.sit)-clamp((q.y-.14)*.5,0,.35)*(1-rig.sit)}else if(mount){const g=s===1?mount.ground||0:0;set(ank,mix(s*mount.peg[0],s*.36,g)/k,mix(mount.peg[1],.105,g)/k,mix(mount.peg[2],.16,g)/k);ft.pitch=mix(mount.toe||0,0,g)}else if(whole){whole.legs(ank,s,time,effort);ft.pitch=pose==='sit'||pose==='dine'?0:pose==='swim'?-1.15:-.7}else if(riding){set(ank,s*.20,.33,.42);ft.pitch=0}else if(cower){set(ank,s*.13,.095,s*.10);ft.pitch=0}else if(down){const q=(seed>>s+2)%3,g=ease(clamp(fall*1.15,0,1));set(ank,s*mix(.10,.12+q*.06,g),mix(.095,.10+(q===1&&s===1?.10:0),g),mix(s*.03,.05-q*.05,g));ft.pitch=-.9*g}
  else{foot(phase+(s===1?Math.PI:0),speed,ft);const w=w0,z=ft.z*w,c=Math.cos(way),q=Math.sin(way),wide=held&&combat.ready>.4?.045:0,lead=s===1?1:-.35;
   set(ank,s*(.092-run*.036-jog*.012+wide*.6)*l.wide+q*z+shift*.15-(rest?s*Math.max(0,-s*rest)*-.030:0),.095+ft.y*w,c*z+still*(s*(.015+wide*1.6)*(held?1:-1)+Math.max(0,-s*rest)*.050)-hz+lunge*(s===1?1:-.25)+hc*.17*(s*hc<0?1:0)+lift*(s===1?.17:-.15));
   ft.pitch*=w*(back?-.45:Math.abs(c));if(D.pivot>.02&&w<.6){const u=(D.pivotPhase||0)+(s===1?Math.PI:0),up=Math.max(0,Math.sin(u))*D.pivot*(1-w);ank.y+=up*.075;ft.pitch-=up*.35}
   ank.y+=lift*(s===1?.27:.15)-Math.min(0,land)*0;ft.pitch-=lift*(s===1?.25:.75);toe=legYaw*.9}
  const pole=rig?mix(.10,.32,rig.sit):whole?(pose==='vault'?-.4:pose==='sit'||pose==='dine'?.3:.06):riding?(mount?.ground&&s===1?.75:.35):cower?.5:.07+still*.12+land*1.2+legYaw*s*.9;joint(hipP,ank,.412,.408,s*pole,0,1,knee);toWorld(M,hipP,wA);toWorld(M,knee,wB);toWorld(M,ank,wC);
  dir.subVectors(wC,wA).normalize();side.set(1,0,0).transformDirection(M);if(Math.abs(side.dot(dir))>.85)side.set(0,0,1).transformDirection(M);
  P.limb('leg'+tag,wA,wB,wC,side,l.leg,l.loose,k*lw*mix(1,1.13,belly/2),l.sock,l.hips?.[1]||l.top[1],l.skin,l.shoe[3]||'#ece7da');
  if(!far)P.add('shoe:'+l.shoe[0]+body,place(M,ank.x,ank.y,ank.z,-ft.pitch*-1*-1,down?s*mix(.15,.5,fall):s*(.07+still*.12+Math.max(0,-s*rest)*.16)+toe,0,f?.92:1),l.shoe[1],l.shoe[2],l.shoe[0]==='slipper'||l.shoe[0]==='heel'?l.skin:l.shoe[3]||l.shoe[2])}
 // Arms
 const ct=Math.cos(twist),st=Math.sin(twist),cy=Math.cos(lean),idle=pose&&HANDS[pose]?pose:still>.6&&!held&&!appearance.role&&flinch<.05&&lift<.1&&land<.03?IDLE[seed%IDLE.length]:'relax',carryTote=l.wear.some(w=>w[0]==='tote');
 for(const s of [-1,1]){const u=phase+(s===1?Math.PI:0),x=s*sx;set(sh,shift+x*ct-roll*.52,hip+.520*cy+x*roll,Math.sin(lean)*.512-x*st-.006);
  let set2=false;const use=held&&(s===-1?held.useRight:held.useLeft);
  if(mount){set(ha,s*mount.grip[0]/k,mount.grip[1]/k,mount.grip[2]/k);set2=true}else if(riding){set(ha,s*.31,hip+.165,.475);set2=true}else if(drive){const q=clamp(appearance.steer||0,-1.25,1.25);set(ha,s*.135*Math.cos(q),hip+.37+s*.135*Math.sin(q)*.92,.40-s*.05*Math.sin(q));set2=true}
  else if(whole){whole.arms(ha,s,time,effort,sh.y);set2=true}else if(cower){set(ha,s*.105,hip+.68,.40);set2=true}else if(down){const q=(seed>>s+4)%3,g=ease(clamp((fall-.12)/.80,0,1)),fly=bump(fall,.05,.35,.5,.9);set(ha,s*mix(.25,q===0?.42:q===1?.30:.22,g)+s*fly*.14,mix(hip+.06,.935+(q===0?.62:q===1?.05:.88),g),.04+fly*.26);set2=true}
  else if(use){set(ha,...(s===-1?[held.right.x,held.right.y,held.right.z]:[held.left.x,held.left.y,held.left.z]));set2=true}
  else if(!held&&idle!=='relax'&&HANDS[idle]&&!(carryTote&&s===1)){const h=HANDS[idle](ha,s,hip,time);if(h){ha.x+=shift;ha.z+=belly*.03*(idle==='cross'?1.6:.5);set2=true}}
  if(!set2){arm(u,tr,w0,sw);const v=carryTote&&s===1?.35:vigour,a=sw.swing*v-push*.30*(1-lift)-land*1.6,bend=sw.bend*(carryTote&&s===1?.5:1)+land*2+flinch*.5,out=.035+belly*.028+still*.012+flinch*.12+Math.abs(bank)*.012;
   const ex=sh.x+s*out*.7,ey=sh.y-.272*Math.cos(a),ez=sh.z+.272*Math.sin(a);set(ha,ex+s*(out*.3-sw.cross-run*.03),ey-.262*Math.cos(a+bend),ez+.262*Math.sin(a+bend));
   if(lift>.01){ha.x=mix(ha.x,sh.x+s*.27,lift*.8);ha.y=mix(ha.y,sh.y-.16,lift*.8);ha.z=mix(ha.z,sh.z+.16,lift*.8)}
   if(appearance.panic&&w0>.3){ha.y+=.10*w0;ha.x+=s*.05*w0}
   if(fk&&idle==='relax'){if(free.kind===0&&s===1&&!carryTote){ha.x=mix(ha.x,.03,fk);ha.y=mix(ha.y,hip+.33,fk);ha.z=mix(ha.z,.27,fk)}else if(free.kind===1&&s===-1){ha.x=mix(ha.x,-.115,fk);ha.y=mix(ha.y,hip+.80+Math.sin(time*13)*.012*fk,fk);ha.z=mix(ha.z,.045,fk)}}}
  if(appearance.arm){const q=appearance.arm,mine=s===q.side,w=q.swing>=0?Math.sin(Math.min(1,q.swing*1.25)*Math.PI):0;if(mine&&q.swing>=0){const a=mix(-1.1,1.0,ease(Math.min(1,q.swing*1.3)));set(ha,sh.x+s*(.22+.26*w),sh.y+.10-.42*Math.max(0,a),sh.z+.05+Math.cos(a)*.40);set2=true}else if(mine&&q.swing<0||q.long&&!mount&&!riding&&q.swing<0){const far=mine?q.long?.30:.49:.44,pull=q.kick*.05;set(ha,mine?sh.x+q.x*(far-pull):mix(sh.x,-sh.x,.72)+q.x*far,sh.y-(q.long?.10:.02)+(q.raise||0)+Math.max(q.raise?-.12:-1,q.y)*(far-pull),sh.z+q.z*(far-pull));set2=true}if(mine){GUNARM.x=ha.x;GUNARM.y=ha.y;GUNARM.z=ha.z}}
  if(rig){const q=rig.hands[s===1?1:0];if(q.k>0){ha.x=mix(ha.x,q.x/k,q.k);ha.y=mix(ha.y,q.y/k,q.k);ha.z=mix(ha.z,q.z/k,q.k)}if(q.k>.5)set2=true}
  if(use)Object.assign(el,elbow(sh,ha,s,el,.275,.262));else joint(sh,ha,.275,.262,s*(idle==='hip'?1.1:idle==='cross'?.62:cower?.8:.40),idle==='cross'?-.75:-.55,idle==='hip'?-.35:idle==='cross'?.55:-.9,el);
  toWorld(M,sh,wA);toWorld(M,el,wB);toWorld(M,ha,wC);dir.subVectors(wC,wB).normalize();side.set(1,0,0).transformDirection(M);const d1=Math.abs(side.dot(dir));if(d1>.8)side.set(0,0,-s).transformDirection(M);
  P.limb('arm'+tag,wA,wB,wC,side,l.cut,l.top[0]==='tank'?.2:Math.min(1.12,l.loose),k*(f?.86:1)*mix(1,1.10,belly/2),2,l.top[0]==='jacket'||l.top[0]==='blazer'?l.top[1]:l.top[1],l.skin,l.skin);
  if(!far){const fist=set2?0:clamp((jog-.25)/.4,0,1);// The hand continues the forearm; the thumb faces forward.
   Y.copy(dir).negate();Z.set(0,use||riding||drive?1:fist,use||riding||drive?.25:1-fist*.75).transformDirection(M);X.crossVectors(Y,Z).normalize();Z.crossVectors(X,Y).normalize();if(s===1){X.negate()}const q=k*(f?.9:1.03);L.makeBasis(X.clone().multiplyScalar(q),Y.clone().multiplyScalar(q),Z.clone().multiplyScalar(q));L.setPosition(wC.x+dir.x*.012,wC.y+dir.y*.012,wC.z+dir.z*.012);P.add(use||riding||drive||rig&&set2||pose==='chute'||idle==='hip'||idle==='cross'||fist>.5?'hand:grip'+body:'hand:open'+body,L,appearance.gloves||l.skin)}}
 if(appearance.arm)view.outside?.(M,GUNARM,appearance.arm);if(held)view.gear(M,combat,held);if(appearance.carry)view.carried(b,appearance.carry,l.wear.some(w=>w[0]==='pack'))}
