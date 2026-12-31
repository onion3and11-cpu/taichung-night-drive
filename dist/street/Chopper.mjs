import {distance,clamp,angleDelta} from '../core.mjs';
import {note,lost,guess} from './Sight.mjs';
import {COUNTER} from '../data/arms.mjs';
// What one round from a hand weapon takes off it, and one from a gun on a vehicle or a blast, as a part of what it does elsewhere.
export const HAND=.56,HEAVY=.33;
// The police helicopter: arrives at three stars, keeps a searchlight on the street, and reports whatever the light touches.
export class Chopper{
 constructor(game){this.game=game;this.v={id:'air1',type:'car',craft:true,police:true,model:'heli',color:'#e6e9e6',x:-1000,z:-1000,h:0,yaw:0,speed:0,hp:100,rotor:1,active:false,occupied:true,crew:1,burnt:false};this.light={x:0,z:0};this.wait=6;this.fire=0;this.burst=0;this.lit=false;this.counter={...COUNTER};this.calm=0;this.swerve=0;this.blows=[]}
 get active(){return this.v.active}
 // Under an arcade, a canopy or a pier roof nobody can see you from above.
 covered(){const g=this.game,p=g.player;if(p.height>3)return false;for(const b of g.boxes.query?g.boxes.query(p.x,p.z,.2):[])if(b.layer==='ceiling'&&Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.z-b.z)<=b.d/2)return true;return false}
 step(dt){const g=this.game,p=g.player,v=this.v,a=g.specialActors.alert,level=a.level,st=g.street;this.lit=false;
  if(!v.active){if(level>=3&&!g.dead){this.wait-=dt;if(this.wait<=0&&g.region?.id==='central'){const t=g.random()*6.28;Object.assign(v,{active:true,x:p.x+Math.sin(t)*230,z:p.z+Math.cos(t)*230,h:62,yaw:t+Math.PI,hp:100,burnt:false,vx:0,vz:0,falling:false,away:0});this.calm=0;this.swerve=0;this.swerved=false;this.blows.length=0;v.px=v.x;v.pz=v.z;Object.assign(this.light,{x:v.x,z:v.z});g.emit('toast','警用直升機來了。躲進騎樓，它就看不到你。')}}else this.wait=Math.max(this.wait,level?3:6);return}
  if(v.falling){v.vy-=9*dt;v.h+=v.vy*dt;v.yaw+=4.4*dt;v.x+=v.vx*dt;v.z+=v.vz*dt;const c=g.getCombat();if((v.puff=(v.puff||0)-dt)<=0){v.puff=.06;c.effect('fire',{x:v.x,y:v.h+1.6,z:v.z},{x:0,y:2,z:0},.5)}if(v.h<=st.craft.floor({x:v.x,z:v.z},Math.max(1.1,v.h+1),1)){v.h=Math.max(0,v.h);st.explode(v);v.active=false;v.falling=false;v.burnt=false;this.wait=55;v.x=v.z=-1000}return}
  if(v.hp<=0){v.falling=true;v.vy=0;g.emit('feat','',{title:'擊落直升機',detail:'快離開這裡',small:true});return}
  const gone=!level||g.dead;if(gone){v.away+=dt;if(distance(v,p)>260||v.away>25){v.active=false;v.x=v.z=-1000;this.wait=20;return}}
  this.answer(dt,level);
  const known=gone?{x:v.x+Math.sin(v.yaw)*80,z:v.z+Math.cos(v.yaw)*80}:lost(g)&&a.lastKnown?{x:a.lastKnown.x+Math.sin(g.clock*.5)*34,z:a.lastKnown.z+Math.cos(g.clock*.37)*34}:guess(g)||p,tx=known.x+Math.sin(g.clock*.23)*20,tz=known.z+Math.cos(g.clock*.23)*20,away=this.swerve>0?this.side:null,dx=away?away.x*40:tx-v.x,dz=away?away.z*40:tz-v.z,d=Math.hypot(dx,dz)||1,want=away?24:Math.min(20+level*2.2,d*.7),k=1-Math.exp(-dt*(away?2.2:1.1));v.vx+=(dx/d*want-v.vx)*k;v.vz+=(dz/d*want-v.vz)*k;v.x+=v.vx*dt;v.z+=v.vz*dt;v.speed=Math.hypot(v.vx,v.vz);v.lean=clamp(v.speed/60,0,.3);
  const top=Math.max(p.height>10?p.height+6:0,st.craft.floor({x:v.x,z:v.z},999,8)+16,gone?70:36)+(this.swerve>0?16:0);v.h+=clamp(top-v.h,-7*dt,11*dt);v.yaw+=angleDelta(v.yaw,v.speed>9?Math.atan2(v.vx,v.vz):Math.atan2(known.x-v.x,known.z-v.z))*Math.min(1,dt*1.7);
  const L=this.light,lx=known.x-L.x,lz=known.z-L.z,ld=Math.hypot(lx,lz)||1,move=Math.min(ld,(12+level*2.2)*dt+ld*.12*dt);L.x+=lx/ld*move;L.z+=lz/ld*move;
  const hidden=this.covered()||st.gadgets.hidden(v,p);if(!gone&&!hidden&&Math.hypot(L.x-p.x,L.z-p.z)<(p.height>10?26:8.5)&&distance(v,p)<150){this.lit=true;note(g)}
  // At five stars somebody leans out with a rifle.
  this.fire-=dt;if(level>=5&&this.lit&&distance(v,p)<85&&this.fire<=0){if(this.burst<=0)this.burst=5;this.burst--;this.fire=this.burst?.13:1.9;const c=g.getCombat(),miss=(g.random()-.5)*(p.vehicle?5:3.4)+Math.abs(p.speed)*.08,at={x:p.x+miss,y:p.height+1,z:p.z+(g.random()-.5)*3};c.effect('trace',{x:v.x,y:v.h+1.2,z:v.z},at,.2);g.emit('enemy-shot','',{weapon:'carbine',distance:distance(v,p)});if(Math.abs(miss)<1.1){if(p.vehicle){st.mounted.bullet(8,{x:v.x,y:v.h+1.2+(g.groundAt?.(v.x,v.z)||0),z:v.z},{x:p.x-v.x,y:(p.height||0)+1.2-v.h-1.2,z:p.z-v.z})}else{p.inv=0;g.hurt(7)}}}}
 // Once per round or blast. After it has begun to fall nothing counts any more.
 hit(damage,part=HEAVY){this.take(damage*part)}
 take(points){const v=this.v,g=this.game;if(v.falling||!v.active)return;v.hp=Math.max(0,v.hp-points);this.blows.push({t:g.clock,n:points});if(this.blows.length>40)this.blows.shift();g.crime(12,g.player)}
 // ---- what the crew does about being shot at (data/arms.mjs, COUNTER) -----------------------------------------------------------------
 answer(dt,level){const g=this.game,v=this.v,C=this.counter,S=g.street;this.calm=Math.max(0,this.calm-dt);this.swerve=Math.max(0,this.swerve-dt);
  if(C.flares&&level>=4&&this.calm<=0){const K=S.cannon,H=S.shoulder,held=K.target===v&&K.locking>=1||H?.target===v&&H.locking>=1;this.locked=held?(this.locked||0)+dt:0;
   // With something already on its way the crew waits for it to come near: however quick the lock was, it is the missile they answer.
   const sent=[...S.arsenal.shots,...S.gadgets.shots].filter(s=>s.active&&s.target===v),coming=sent.filter(s=>Math.hypot(s.x-v.x,s.y-(g.groundAt?.(v.x,v.z)||0)-v.h,s.z-v.z)<C.near);
   if(coming.length||!sent.length&&this.locked>C.held)this.flare(coming)}
  if(C.evade&&level>=5&&!this.swerved&&v.hp>0){let n=0;for(const b of this.blows)if(g.clock-b.t<=C.within)n+=b.n;if(n>=C.hurt){this.swerved=true;this.swerve=C.swerve;const s=g.random()<.5?1:-1,L=Math.hypot(v.x-g.player.x,v.z-g.player.z)||1;this.side={x:(v.z-g.player.z)/L*s,z:-(v.x-g.player.x)/L*s};g.emit('toast','警用直升機側飛閃避，馬上會追回來。')}}}
 // Burning decoys fall away behind it. A missile on its way may go for one of them, or may not; a lock has to be taken again from the start.
 flare(coming){const g=this.game,v=this.v,C=this.counter,c=g.getCombat(),y=(g.groundAt?.(v.x,v.z)||0)+v.h;this.calm=C.pause;this.locked=0;this.released=(this.released||0)+1;
  for(let i=0;i<8;i++){const a=v.yaw+Math.PI+(i-3.5)*.28;c.effect('flame',{x:v.x+Math.sin(a)*2.5,y:y+.6,z:v.z+Math.cos(a)*2.5},{x:Math.sin(a)*13,y:3-i%3*2,z:Math.cos(a)*13},1.1);c.effect('glare',{x:v.x+Math.sin(a)*5,y:y-.6-i%3,z:v.z+Math.cos(a)*5},{x:Math.sin(a)*8,y:-5,z:Math.cos(a)*8},.9)}
  const s=Math.sin(v.yaw),k=Math.cos(v.yaw),bait={x:v.x-s*17+k*9,z:v.z-k*17-s*9,h:Math.max(1,v.h-12),yaw:v.yaw,speed:0,model:'heli',bait:true};for(const m of coming)if(g.random()<C.fooled)m.target=bait;
  if(g.street.cannon.target===v)g.street.cannon.drop('直升機放出熱焰彈，重新鎖定');g.street.shoulder?.target===v&&g.street.shoulder.drop('直升機放出熱焰彈，重新鎖定');g.emit('hiss','');g.emit('toast','警用直升機放出熱焰彈，15 秒內不會再放。')}
 reset(){this.swerve=0;this.calm=0;this.locked=0;this.blows.length=0;const v=this.v;v.active=false;v.falling=false;v.x=v.z=-1000;this.wait=8;this.lit=false}
}
