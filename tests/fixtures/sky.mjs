// A player in an armed vehicle under the police helicopter: the game's own camera moved as a hand moves it, the page's own keys and buttons, the
// helicopter's own pilot. Nothing here touches a hit, a lock or a round.
import {fresh,boxes} from '../street-missions.mjs';
import {seat} from '../air-fire.mjs';
import {pad} from './pad.mjs';
import {CameraController} from '../../dist/player/CameraController.mjs';
import {PerspectiveCamera,Vector3} from '../../dist/three.module.js';
import {MODELS} from '../../dist/street/Models.mjs';
import {ARMS} from '../../dist/data/arms.mjs';
import {MobileUI,assistAim} from '../../dist/street/Mobile.mjs';
import {centre} from '../../dist/data/hulls.mjs';
import {angleDelta,fits,distance} from '../../dist/core.mjs';
export const DT=1/60,PLACES=[['草悟道',-600,113.8],['臺中車站',23,144]];
const V=(x,y,z)=>new Vector3(x,y,z);
// The nearest piece of road to that place on which this vehicle can stand.
export const stand=(x,z,m)=>{for(let r=0;r<140;r+=3)for(let i=0;i<(r?24:1);i++){const q={x:x+Math.sin(i*Math.PI/12)*r,z:z+Math.cos(i*Math.PI/12)*r};for(const yaw of[0,Math.PI/2])if(fits(q.x,q.z,yaw,'car',boxes,MODELS[m].long+.4)&&![...boxes.query(q.x,q.z,1)].some(b=>b.layer==='ceiling'||(b.y||0)>2))return{...q,yaw}}throw Error('nowhere to stand near '+x+' '+z)};
export async function rig(model,{at=null,mode='desktop',seed=73,h=0,speed=0,quiet=true,heat=3,aspect=mode==='mobile'?19/9:16/9}={}){
 const g=fresh(null,seed),m=MODELS[model],wing=m.air==='wing',q=at||{},v=seat(g,model,{...q,...(m.air?{h:h||(wing?100:40)}:{})},wing?{speed:speed||70,throttle:.55}:{}),p=g.player,K=g.street.cannon,C=g.getCombat();g.touch=mode==='mobile';
 const cam=new PerspectiveCamera(58,aspect,.1,1000),ctrl=new CameraController(cam,g.boxes);ctrl.reset(p);const actions={cannon:()=>K.switch()},c=await pad(g,{mode,camera:ctrl,actions});if(g.touch)new MobileUI(g,actions);
 const log=[],R={g,v,p,K,C,cam,ctrl,c,log,mode,wing,ch:g.street.chopper,t:g.street.chopper.v};
 R.dir=()=>cam.getWorldDirection(V());
 R.step=()=>{if(quiet){for(const e of g.entities)e.active=false;for(const o of g.vehicles)if(o!==v&&!o.keep)o.active=false;p.hp=100;v.hp=100}
  if(heat){const a=g.specialActors.alert;if(quiet){if(R.apart){a.lastSeen=-99;a.lastReport=g.clock;a.lastKnown=R.apart}else{a.lastSeen=g.clock;a.lastKnown={x:p.x,z:p.z}}}if(a.level<heat&&quiet)g.street.setHeat(heat);if(quiet&&a.level>heat)a.level=heat}
  if(g.activeVehicle()&&(g.clock<g.street.mounted.until||(K.steady?K.steady(-ctrl.pitch-Math.max(0,ctrl.tilt||0)*.6):K.turning&&K.since<3)))ctrl.lastLook=g.clock;ctrl.nose=K.active?K.nose.view:0;ctrl.tilt=m.air&&(p.height||0)>2?wing?v.pitch||0:-(v.lean||0)*.35:0;ctrl.update({...p,height:(p.height||0)+(g.groundAt(p.x,p.z)||0)},g.activeVehicle(),DT,g.clock,C.aiming,false);C.setRay(cam.position,R.dir());g.viewYaw=ctrl.yaw;g.step(DT,c.sample());const ev=g.drain();log.push(...ev);return ev};
 // Where the aircraft is, and a hand that turns the view towards it: it moves at most so far a frame, and not at once.
 R.mid=(e=R.t)=>V(e.x,(g.groundAt(e.x,e.z)||0)+(e.h||0)+centre(e)+C.bend(e.x,e.z),e.z);
 R.look=(to=R.mid(),most=55)=>{const d=R.dir(),w=to.clone().sub(cam.position).normalize(),yaw=angleDelta(Math.atan2(d.x,d.z),Math.atan2(w.x,w.z)),up=Math.asin(w.y)-Math.asin(d.y),k=x=>Math.max(-most,Math.min(most,x));ctrl.look(k(-yaw/.0035*.55),k(-up/.0025*.55),g.clock);return d.angleTo(w)};
 R.fire=on=>mode==='mobile'?c.hold('fire',on):c.mouse(0,on);
 R.change=()=>{if(mode==='mobile')document.getElementById('cannonSwitch').onpointerdown({pointerType:'touch',preventDefault(){}});else{c.key('KeyK');c.key('KeyK',false)}};
 R.choose=id=>{for(let i=0;i<4&&!(K.active&&K.nose.id===id);i++){R.change();R.step()}if(!(K.active&&K.nose.id===id))throw Error('no '+id+' on '+model)};
 // Keep the aircraft one sits in facing the other one, with the keys that turn it.
 R.face=()=>{const a=angleDelta(p.yaw,Math.atan2(R.t.x-p.x,R.t.z-p.z));if(mode==='mobile'){R.c.stick(Math.abs(a)>.06?-Math.sign(a)*Math.min(1,Math.abs(a)*2):0,0)}else{c.key('KeyA',a>.06);c.key('KeyD',a<-.06)}return Math.abs(a)};
 R.live=()=>R.ch.active&&!R.t.falling&&R.t.hp>0;
 return R}
export const falls=ev=>ev.filter(e=>e.type==='feat'&&e.title==='擊落直升機').length;
export const count=(ev,f)=>ev.filter(f).length;
export {boxes,distance,ARMS,MODELS,V,angleDelta,seat,fresh,pad,centre};
