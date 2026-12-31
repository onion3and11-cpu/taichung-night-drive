// Chase a live police helicopter with the actual third-person camera. No scripted target motion.
import assert from 'node:assert/strict';
import {fresh} from './street-missions.mjs';
import {MobileUI} from '../dist/street/Mobile.mjs';
import {seat} from './air-fire.mjs';
import {pad} from './fixtures/pad.mjs';
import {CameraController} from '../dist/player/CameraController.mjs';
import {PerspectiveCamera,Vector3} from '../dist/three.module.js';
import {angleDelta,clamp} from '../dist/core.mjs';
import {centre} from '../dist/data/hulls.mjs';
for(const [model,mode,aspect] of [['tank','desktop',16/9],['lynx','mobile',9/16],['whale','mobile',16/9]]){
 const g=fresh(null,73),v=seat(g,model),p=g.player,dt=1/60,K=g.street.cannon,C=g.getCombat();
 const cam=new PerspectiveCamera(58,aspect,.1,1000),ctrl=new CameraController(cam,g.boxes);
 ctrl.reset(p);g.touch=mode==='mobile';
 const c=await pad(g,{mode,camera:ctrl,actions:{cannon:()=>K.switch()}});
 if(g.touch)new MobileUI(g,{cannon:()=>K.switch()});
 const ch=g.street.chopper,t=ch.v;
 g.street.setHeat(3);
 let down=0,shots=0,first=null;
 for(let i=0;i<60*32&&!down;i++){
  if(i===15&&model!=='lynx'){
   if(g.touch)document.getElementById('cannonSwitch').onpointerdown({pointerType:'touch',preventDefault(){}});
   else {c.key('KeyK');c.key('KeyK',false)}
  }
  const a=g.specialActors.alert;
  a.lastSeen=g.clock;a.lastKnown={x:p.x,z:p.z};
  ctrl.nose=K.active?K.nose.view:0;
  ctrl.update({...p,height:p.height+g.groundAt(p.x,p.z)},v,dt,g.clock,false,false);
  const d=cam.getWorldDirection(new Vector3());
  C.setRay(cam.position,d);g.viewYaw=ctrl.yaw;
  if(ch.active&&!t.falling){
   const want=new Vector3(t.x,g.groundAt(t.x,t.z)+t.h+centre(t)+C.bend(t.x,t.z),t.z).sub(cam.position).normalize();
   const side=angleDelta(Math.atan2(d.x,d.z),Math.atan2(want.x,want.z));
   const up=Math.asin(want.y)-Math.asin(d.y);
   ctrl.look(clamp(-side*145,-48,48),clamp(-up*185,-48,48),g.clock);
   const fire=d.dot(want)>.992;
   if(mode==='desktop')c.key('KeyJ',fire);else c.hold('fire',fire);
   if(t.hp<100&&first===null)first=i;
  }
  g.step(dt,c.sample());
  const events=g.drain();shots+=events.filter(e=>e.type==='shot'&&e.nose).length;
  down+=events.filter(e=>e.type==='feat'&&e.title==='擊落直升機').length;
 }
 assert.equal(down,1,JSON.stringify({model,hp:t.hp,first,shots,note:K.note,weapon:K.nose?.id}));
 console.log('PASS',model,mode,aspect.toFixed(2),'3-star pursuit, helicopter down, rounds:',K.shots)
}
process.exit(0);
