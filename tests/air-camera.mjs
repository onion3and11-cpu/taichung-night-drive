// Camera and live pilot. Only initial positions are set. No scripted damage or forced trajectory.
import assert from 'node:assert/strict';
import {fresh} from './street-missions.mjs';
import {pad} from './fixtures/pad.mjs';
import {seat} from './air-fire.mjs';
import {CameraController} from '../dist/player/CameraController.mjs';
import {PerspectiveCamera,Vector3} from '../dist/three.module.js';
import {centre} from '../dist/data/hulls.mjs';
import {angleDelta} from '../dist/core.mjs';
for(const [model,switchGun,d,h] of [['tank',true,15,36],['lynx',false,8,36],['kite',false,240,85],['kite',true,200,75]]){
 const g=fresh(null,5),p=g.player,jet=model==='kite',v=seat(g,model,jet?{x:-3180,z:1500,h:100}:{},jet?{speed:70,throttle:.5}:{});
 const cam=new PerspectiveCamera(58,16/9,.1,1000),ctrl=new CameraController(cam,g.boxes),K=g.street.cannon,C=g.getCombat(),t=g.street.chopper.v;
 ctrl.reset(p);
 const c=await pad(g,{camera:ctrl,actions:{cannon:()=>K.switch()}});
 const direction=new Vector3();
 const step=()=>{
  for(const e of g.entities)e.active=false;
  for(const o of g.vehicles)if(o!==v)o.active=false;
  ctrl.nose=K.active?K.nose.view:0;
  ctrl.tilt=jet?v.pitch||0:0;
  ctrl.update({...p,height:p.height+g.groundAt(p.x,p.z)},v,1/60,g.clock,false,false);
  cam.getWorldDirection(direction);C.setRay(cam.position,direction);g.viewYaw=ctrl.yaw;
  g.step(1/60,c.sample());return g.drain();
 };
 for(let i=0;i<20;i++)step();
 if(switchGun){c.key('KeyK');c.key('KeyK',false)}
 g.street.setHeat(3);
 Object.assign(t,{active:true,hp:100,x:p.x,z:p.z+d,h:p.height+h,away:0,falling:false,burnt:false,vx:0,vz:0,vy:0});
 let tracked=0,fire=false,launched=false,damage=0;
 const lim=x=>Math.max(-60,Math.min(60,x));
 for(let i=0;i<240&&t.hp>0&&t.active;i++){
  const eye=cam.position,to=new Vector3(t.x,t.h+centre(t)+g.groundAt(t.x,t.z),t.z).sub(eye).normalize();
  const turn=angleDelta(Math.atan2(direction.x,direction.z),Math.atan2(to.x,to.z)),up=Math.asin(to.y)-Math.asin(direction.y);
  ctrl.look(lim(-turn/.0035*.55),lim(-up/.0025*.55),g.clock);
  if(K.track||K.target===t){tracked++;if(!fire&&!launched){fire=true;c.key('KeyJ')}}
  const hp=t.hp,ev=step();if(t.hp<hp)damage++;
  if(ev.some(e=>e.type==='missile'&&e.locked)){c.key('KeyJ',false);launched=true}
 }
 c.key('KeyJ',false);
 console.log(model,K.nose.id,'followed',tracked,'frames, shots',K.shots,'hits',damage,'hp',t.hp,'launched',launched);
 assert(tracked>0&&t.hp<=0&&damage>0);
}
console.log('PASS game camera, simulated mouse and live helicopter');
process.exit(0);
