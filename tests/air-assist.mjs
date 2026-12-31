// Scripted gameplay checks, no direct hit or damage calls. Target is repositioned until the first launch.
import assert from 'node:assert/strict';
import {fresh,boxes} from './street-missions.mjs';
import {pad,frame} from './fixtures/pad.mjs';
import {seat} from './air-fire.mjs';
import {MobileUI} from '../dist/street/Mobile.mjs';

async function scenario(model,mode,weapon,d,h,{wall=false,offset=.075,miss=false,moving=false}={}){
 const g=fresh(null,5),mobile=mode==='mobile',p=g.player;
 g.touch=mobile;
 const wing=['jet','kite'].includes(model),v=seat(g,model,wing?{x:-3180,z:1500,h:100}:model==='heli'?{h:45}:{},wing?{speed:70,throttle:.5}:{});
 const K=g.street.cannon,actions={cannon:()=>K.switch()},c=await pad(g,{mode,actions});
 const ui=mobile?new MobileUI(g,actions):null;
 const t=g.street.chopper.v;
 const tick=(pitch=0)=>{
  for(const e of g.entities)e.active=false;
  for(const q of g.vehicles)if(q!==v)q.active=false;
  return frame(g,c,{pitch});
 };
 for(let i=0;i<12;i++)tick();
 if(!K.active||K.nose.id!==weapon){
  if(ui)document.getElementById('cannonSwitch').onpointerdown({pointerType:'touch',preventDefault(){}});
  else{c.key('KeyK');c.key('KeyK',false)}
 }
 for(let i=0;i<12;i++)tick();
 assert.equal(K.nose.id,weapon);
 const slab={x:p.x,z:p.z+d/2,w:30,d:1,y:0,h:230,layer:'building'};
 if(wall)boxes.insert([slab]);
 Object.assign(t,{active:true,hp:100,yaw:Math.PI,vx:0,vz:0,vy:0,away:0,falling:false,burnt:false});
 const fire=down=>mobile?c.hold('fire',down):c.key('KeyJ',down);
 let tracked=false,ready=false,launched=false,marks=0,last=100,frames=0;
 const start=K.shots;
 for(let i=0;i<220&&t.hp>0;i++){
  const side=moving?Math.sin(i/35)*3:0;
  if(!launched)Object.assign(t,{x:p.x+side,z:p.z+d,h:p.height+h,vx:0,vz:0});
  c.camera.yaw=Math.atan2(side,d);
  if(i===10)fire(true);
  const ev=tick(Math.atan2(h,d)+offset);
  if(ev.some(e=>e.type==='missile'&&e.locked)){launched=true;fire(false)}
  tracked||=!!K.track||K.target===t;
  ready||=!!K.track&&K.sight?.target===t||launched;
  if(t.hp<last){marks++;last=t.hp}
  frames=i+1;
 }
 fire(false);
 if(wall)slab.off=true;
 const info=[mode,model,weapon,d+'/'+h,wall?'wall':miss?'out of range or off axis':moving?'moving':'clear','track='+tracked,'hp='+t.hp,'shots='+(K.shots-start),'hits='+marks,'frames='+frames,K.note].join(' ');
 if(wall||miss){assert(!tracked&&t.hp===100,info)}
 else{assert(tracked&&ready&&K.shots>start&&t.hp<=0,info);if(weapon==='missile')assert(launched&&K.left===3,info)}
 console.log('PASS '+info);
}
for(const mode of ['desktop','mobile']){
 await scenario('tank',mode,'coax',15,36,{moving:true});
 await scenario('lynx',mode,'gatling',6,36);
 // Its barrel lifts to 45 degrees (V9.9); steeper than that is a case of its own in air-cases.mjs.
 await scenario('heli',mode,'nose',34,28);
 await scenario('jet',mode,'nose',165,55);
 await scenario('kite',mode,'nose',200,75);
 await scenario('kite',mode,'missile',200,75,{offset:0});
}
await scenario('tank','desktop','coax',50,36,{wall:true});
await scenario('tank','desktop','coax',360,40,{miss:true});
await scenario('kite','desktop','missile',200,75,{offset:-.6,miss:true});
await scenario('lynx','mobile','gatling',45,36,{wall:true});
process.exit(0);
