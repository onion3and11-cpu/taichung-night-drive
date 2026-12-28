import {distance,clamp,angleDelta} from '../core.mjs';
import {note,lost,guess} from './Sight.mjs';
// The police helicopter: arrives at three stars, keeps a searchlight on the street, and reports whatever the light touches.
export class Chopper{
 constructor(game){this.game=game;this.v={id:'air1',type:'car',craft:true,police:true,model:'heli',color:'#e6e9e6',x:-1000,z:-1000,h:0,yaw:0,speed:0,hp:100,rotor:1,active:false,occupied:true,crew:1,burnt:false};this.light={x:0,z:0};this.wait=6;this.fire=0;this.burst=0;this.lit=false}
 get active(){return this.v.active}
 // Under an arcade, a canopy or a pier roof nobody can see you from above.
 covered(){const g=this.game,p=g.player;if(p.height>3)return false;for(const b of g.boxes.query?g.boxes.query(p.x,p.z,.2):[])if(b.layer==='ceiling'&&Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.z-b.z)<=b.d/2)return true;return false}
 step(dt){const g=this.game,p=g.player,v=this.v,a=g.specialActors.alert,level=a.level,st=g.street;this.lit=false;
  if(!v.active){if(level>=3&&!g.dead){this.wait-=dt;if(this.wait<=0&&g.region?.id==='central'){const t=g.random()*6.28;Object.assign(v,{active:true,x:p.x+Math.sin(t)*230,z:p.z+Math.cos(t)*230,h:62,yaw:t+Math.PI,hp:100,burnt:false,vx:0,vz:0,falling:false,away:0});v.px=v.x;v.pz=v.z;Object.assign(this.light,{x:v.x,z:v.z});g.emit('toast','警用直升機來了。躲進騎樓，它就看不到你。')}}else this.wait=Math.max(this.wait,level?3:6);return}
  if(v.falling){v.vy-=9*dt;v.h+=v.vy*dt;v.yaw+=4.4*dt;v.x+=v.vx*dt;v.z+=v.vz*dt;const c=g.getCombat();if((v.puff=(v.puff||0)-dt)<=0){v.puff=.06;c.effect('fire',{x:v.x,y:v.h+1.6,z:v.z},{x:0,y:2,z:0},.5)}if(v.h<=st.craft.floor({x:v.x,z:v.z},Math.max(1.1,v.h+1),1)){v.h=Math.max(0,v.h);st.explode(v);v.active=false;v.falling=false;v.burnt=false;this.wait=55;v.x=v.z=-1000}return}
  if(v.hp<=0){v.falling=true;v.vy=0;g.emit('feat','',{title:'擊落直升機',detail:'快離開這裡',small:true});return}
  const gone=!level||g.dead;if(gone){v.away+=dt;if(distance(v,p)>260||v.away>25){v.active=false;v.x=v.z=-1000;this.wait=20;return}}
  const known=gone?{x:v.x+Math.sin(v.yaw)*80,z:v.z+Math.cos(v.yaw)*80}:lost(g)&&a.lastKnown?{x:a.lastKnown.x+Math.sin(g.clock*.5)*34,z:a.lastKnown.z+Math.cos(g.clock*.37)*34}:guess(g)||p,tx=known.x+Math.sin(g.clock*.23)*20,tz=known.z+Math.cos(g.clock*.23)*20,dx=tx-v.x,dz=tz-v.z,d=Math.hypot(dx,dz)||1,want=Math.min(20+level*2.2,d*.7),k=1-Math.exp(-dt*1.1);v.vx+=(dx/d*want-v.vx)*k;v.vz+=(dz/d*want-v.vz)*k;v.x+=v.vx*dt;v.z+=v.vz*dt;v.speed=Math.hypot(v.vx,v.vz);v.lean=clamp(v.speed/60,0,.3);
  const top=Math.max(p.height>10?p.height+6:0,st.craft.floor({x:v.x,z:v.z},999,8)+16,gone?70:36);v.h+=clamp(top-v.h,-7*dt,11*dt);v.yaw+=angleDelta(v.yaw,v.speed>9?Math.atan2(v.vx,v.vz):Math.atan2(known.x-v.x,known.z-v.z))*Math.min(1,dt*1.7);
  const L=this.light,lx=known.x-L.x,lz=known.z-L.z,ld=Math.hypot(lx,lz)||1,move=Math.min(ld,(12+level*2.2)*dt+ld*.12*dt);L.x+=lx/ld*move;L.z+=lz/ld*move;
  const hidden=this.covered()||st.gadgets.hidden(v,p);if(!gone&&!hidden&&Math.hypot(L.x-p.x,L.z-p.z)<(p.height>10?26:8.5)&&distance(v,p)<150){this.lit=true;note(g)}
  // At five stars somebody leans out with a rifle.
  this.fire-=dt;if(level>=5&&this.lit&&distance(v,p)<85&&this.fire<=0){if(this.burst<=0)this.burst=5;this.burst--;this.fire=this.burst?.13:1.9;const c=g.getCombat(),miss=(g.random()-.5)*(p.vehicle?5:3.4)+Math.abs(p.speed)*.08,at={x:p.x+miss,y:p.height+1,z:p.z+(g.random()-.5)*3};c.effect('trace',{x:v.x,y:v.h+1.2,z:v.z},at,.2);g.emit('enemy-shot','',{weapon:'carbine',distance:distance(v,p)});if(Math.abs(miss)<1.1){if(p.vehicle){st.mounted.bullet(8,{x:v.x,y:v.h+1.2+(g.groundAt?.(v.x,v.z)||0),z:v.z},{x:p.x-v.x,y:(p.height||0)+1.2-v.h-1.2,z:p.z-v.z})}else{p.inv=0;g.hurt(7)}}}}
 // A third of what the same round does elsewhere, once per round or blast. After it has begun to fall nothing counts any more.
 hit(damage){if(this.v.falling||!this.v.active)return;this.v.hp=Math.max(0,this.v.hp-damage*.33);this.game.crime(12,this.game.player)}
 reset(){const v=this.v;v.active=false;v.falling=false;v.x=v.z=-1000;this.wait=8;this.lit=false}
}
