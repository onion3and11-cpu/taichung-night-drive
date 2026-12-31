// V9.8.1. Ordinary input, real traces, damage, police fall and missile flight.
import assert from 'node:assert/strict';
import {fresh,boxes} from './street-missions.mjs';
import {seat} from './air-fire.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {MobileUI} from '../dist/street/Mobile.mjs';
import {ARMS} from '../dist/data/arms.mjs';
import {centre} from '../dist/data/hulls.mjs';
import {drawWar} from '../dist/player/WarView.mjs';
import {Matrix4} from '../dist/three.module.js';
const dt=1/60;
async function rig(model,mode,weapon){
 const g=fresh(null,5),p=g.player,air=['kite','jet','heli'].includes(model),wing=air&&model!=='heli';
 const v=seat(g,model,air?{x:-3180,z:1500,h:100}:{},wing?{speed:70,throttle:.6}:{});
 const K=g.street.cannon,t=g.street.chopper.v;
 g.touch=mode==='mobile';
 const actions={cannon:()=>K.switch()},c=await pad(g,{mode,actions});
 if(g.touch)new MobileUI(g,actions);
 const press=on=>g.touch?c.hold('fire',on):c.mouse(0,on);
 const tick=(pitch=0)=>{
  for(const e of g.entities)e.active=false;
  for(const o of g.vehicles)if(o!==v)o.active=false;
  return frame(g,c,{pitch,dt});
 };
 for(let i=0;i<5;i++)tick();
 for(let i=0;i<4&&(!K.active||K.nose.id!==weapon);i++){
  if(g.touch)document.getElementById('cannonSwitch').onpointerdown({pointerType:'touch',preventDefault(){}});
  else {c.key('KeyK');c.key('KeyK',false)}
  tick()
 }
 assert(K.active&&K.nose.id===weapon);
 Object.assign(t,{active:true,hp:100,yaw:0,falling:false,burnt:false,away:0});
 const place=(dx,dz,h)=>Object.assign(t,{x:p.x+dx,z:p.z+dz,h,vx:0,vz:0,vy:0,speed:0});
 return {g,v,p,c,K,t,place,press,tick}
}
for(const mode of ['desktop','mobile']){
 for(const [model,id] of [['tank','coax'],['lynx','gatling'],['whale','flak'],['kite','nose'],['jet','nose'],['heli','nose']]){
  const {g,v,p,c,K,t,place,press,tick}=await rig(model,mode,id);
  const turret=!!K.nose.slew, ammo=p.ammo;
  let falls=0,feedback=false,first=0;
  for(let i=0;i<215&&!t.falling;i++){
   // High elevation with a deliberate tracking error, or a plane 6 degrees off the nose.
   const x=turret?1:18,z=turret?5:170,h=turret?48:p.height;
   if(t.hp>0)place(x,z,h);
   c.camera.yaw=turret?Math.atan2(x,z):0;
   if(i===65)press(true);
   const events=tick(turret?Math.atan2(h+centre(t)-2.2,Math.hypot(x,z))-.075:0);
   feedback||=K.note.startsWith('對空');
   if(!first&&t.hp<100)first=100-t.hp;
   falls+=events.filter(e=>e.type==='feat'&&e.title==='擊落直升機').length;
  }
  press(false);
  assert.equal(falls,1,[mode,model,K.note,K.shots,t.hp,p.height].join('/'));
  assert(feedback&&Math.abs(first-K.nose.airDamage*.33)<.001);
  assert.equal(p.ammo,ammo);
  if(model==='tank'){
   assert(v.gunLift<=ARMS.tank[0].up&&v.coaxLift>1.3);
   const pool={assets:{geometries:{}},add(){}};
   drawWar(pool,new Matrix4(),v);
   assert(Object.keys(pool.assets.geometries).some(k=>k.startsWith('war:roofGun:')));
  }
  console.log('PASS',mode,model,id,'one helicopter down in',K.shots,'rounds');
 }
 const {K,t,p,press,tick,place}=await rig('kite',mode,'missile');
 let sent=0,locked=0;
 for(let i=0;i<210&&!t.falling;i++){
  if(i<30)place(62,230,p.height);
  if(i===6)press(true);
  const events=tick();
  if(!locked&&K.locking>=1)locked=i+1;
  sent+=events.filter(e=>e.type==='missile'&&e.locked).length;
  if(sent)press(false);
 }
 assert(locked>=24&&locked<=35,'frames until lock: '+locked);
 assert(sent===1&&t.falling&&K.left===3,'missile '+[sent,t.hp,t.active,K.left]);
 console.log('PASS',mode,'off-axis airborne lock after',locked,'frames, one launch, one fall')
}
{
 const {g,p,K,t,v,place,tick,press}=await rig('tank','desktop','coax');
 const roof={x:p.x,z:p.z+3,w:26,d:26,y:12,h:1,solid:false,sight:false,layer:'ceiling'};
 boxes.insert([roof]);
 try{
  press(true);
  for(let i=0;i<150;i++){place(0,6,42);tick(1.43)}
  assert.equal(t.hp,100);assert(K.shots>6);
  assert.equal(K.track,null);assert.equal(K.note,'被擋住了');
 }finally{roof.off=true}
 for(let i=0;i<100;i++){place(0,40,560);tick(1.48)}
 assert.equal(t.hp,100);press(false);
 const saved=K.pack(v);
 assert(saved.h.coax[0]>0);
 K.unpack(v,saved);assert.equal(K.heat,saved.h.coax[0]);
 console.log('PASS roof, out of range, saved heat');
}
{
 const {g,p,K,t,place,tick,press}=await rig('lynx','desktop','gatling');
 let seen=0;press(true);
 for(let i=0;i<150&&!t.falling;i++){
  if(t.hp>0)place(-12+i*dt*14,115,48);
  const ev=tick(.39);seen+=ev.filter(e=>e.type==='feat'&&e.title==='擊落直升機').length;
 }
 assert.equal(seen,1);press(false);
 console.log('PASS moving target across the sight');
}
// A second local airframe, not the special police helicopter. Keep it in front for the test.
for(const [model,weapon] of [['tank','coax'],['kite','nose']]){
 const {g,p,v,c,K,t,press}=await rig(model,'desktop',weapon);
 t.active=false;
 const other=g.vehicles.find(o=>o.model==='jet'&&o.craft);
 Object.assign(other,{active:true,occupied:true,hostile:true,hp:100,yaw:0,moved:true,burnt:false});
 for(let i=0;i<150&&other.hp>0;i++){
  for(const e of g.entities)e.active=false;
  for(const o of g.vehicles)if(o!==v&&o!==other)o.active=false;
  const up=model==='tank'?85:0;
  Object.assign(other,{active:true,x:p.x+16,z:p.z+210,h:p.height+up,vx:0,vz:0,vy:0});
  if(i===40)press(true);
  frame(g,c,{pitch:Math.atan2(up,210),dt})
 }
 press(false);
 assert(other.hp<=0,model+' vs jet: '+other.hp+' in '+K.shots);
 console.log('PASS',model,'against a simulated local jet')
}
for(const [model,weapon] of [['tank','coax'],['lynx','gatling'],['whale','flak']]){
 const {t,K,tick,place,press}=await rig(model,'desktop',weapon);
 for(let i=0;i<150&&!t.falling;i++){
  if(t.hp>0)place(0,0,48);
  if(i===60)press(true);
  tick(85*Math.PI/180)
 }
 press(false);
 assert(t.falling,model+' zenith: '+t.hp+' '+K.note);
 console.log('PASS',model,'directly overhead');
}
process.exit(0);
