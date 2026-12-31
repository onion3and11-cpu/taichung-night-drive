import * as T from '../three.module.js';
import {warParts,warLook,linkAt,LINKS,LOOP_LENGTH,TRACK} from '../art/WarKit.mjs';
import {ARMS,MOUNT,POD,RAILS} from '../data/arms.mjs';
import {clamp} from '../core.mjs';
// Puts an armed vehicle together: the hull, and on it whatever turns, lifts, spins or has already been fired.
export const WAR=new Set(['tank','lynx','flyfish','kite','whale']);
export {MOUNT};
const at={z:0,y:0,a:0},A=new T.Matrix4(),B=new T.Matrix4(),C=new T.Matrix4(),D=new T.Matrix4(),E=new T.Euler(),tmp=new T.Matrix4();
const move=(out,parent,x,y,z,rx=0,ry=0,rz=0)=>out.copy(parent).multiply(tmp.makeRotationFromEuler(E.set(rx,ry,rz,'YXZ')).setPosition(x,y,z));
export function drawWar(pool,matrix,v,{spin=0,steer=0,near=true,low=false,braking=false,clock=0,lid=0,crew=null}={}){
 const m=v.model,burnt=v.burnt,rack=k=>v.racks?.[k]?.left,color=v.color,put=(piece,M,x=0,y=0,z=0,rx=0,ry=0,rz=0,k=1,skip='')=>{for(const key of warParts(pool.assets,piece)){if(skip&&key.endsWith(skip))continue;let[c,kind]=warLook(key,color,burnt);if(braking&&!burnt&&key.endsWith(':rear')){c='#ff6a55';kind='combatGlow'}pool.add(key,c,M,x,y,z,k,k,k,rx,ry,rz,kind)}};
 const turn=v.turret||0,lift=v.gunLift||0,kick=v.recoil||0,Q=MOUNT[m];
 const ring=()=>move(A,matrix,...Q.ring,0,turn,0),hinge=()=>move(B,ring(),...Q.pin,-lift,0,0);
 if(m==='tank'){put('tank',matrix);const roll=[v.trackL??spin*.33,v.trackR??spin*.33];for(const s of[1,-1]){const S=s>0?roll[0]:roll[1],every=near&&!low?1:2;for(let i=0;i<LINKS;i+=every){linkAt((i+.5)/LINKS*LOOP_LENGTH-S,at);if(at.y>.98&&!burnt&&Math.abs(at.z)<2.4&&!near)continue;put('link',matrix,s*TRACK.x,at.y,at.z,-at.a+(0),0,0)}}
  put('turret',ring(),0,0,0,0,0,0,1,':hatch');put('roofGun',A,...ARMS.tank[1].pin,-(v.coaxLift||0));put('hatch',A,.46,.955,-.735,-1.75*lid,0,0);if(crew){crew(move(C,A,-Q.ring[0],-Q.ring[1],-Q.ring[2]))}put('gun',hinge(),0,0,-kick*.42)}
 else if(m==='lynx'){put('lynx',matrix);for(const z of[1.62,-1.62])for(const s of[-1,1])put('wheel',matrix,s*1.02,.54,z,s>0?spin*.667:-spin*.667,(s>0?0:Math.PI)+(z>0?steer:0),0);put('lynxTurret',ring());put('lynxGun',hinge(),0,0,-kick*.05);put('lynxPod',B);{const left=rack('sam')??2;if(!burnt&&near)ARMS.lynx[1].tubes.forEach(([x,y,z],i)=>{if(i>=2-left)put('rocket',B,x,y,z-.16)})}put('lynxBarrels',B,0,0,-kick*.05,0,0,v.barrels||0)}
 else if(m==='flyfish'){put('flyfish',matrix);for(const z of[2.35,-1.35,-2.62])for(const s of[-1,1])put('wheel',matrix,s*1.0,.54,z,s>0?spin*.667:-spin*.667,(s>0?0:Math.PI)+(z>0?steer:0),0);put('flyfishBase',ring());put('flyfishPod',hinge());const left=rack('salvo')??POD.cols*POD.rows;if(!burnt&&near)for(let i=0;i<Math.min(left,POD.cols*POD.rows);i++){const c=i%POD.cols,r=Math.floor(i/POD.cols);put('rocket',B,(c-(POD.cols-1)/2)*POD.px,.60+(r-(POD.rows-1)/2)*POD.py,2.02)}}
 else if(m==='kite'){put('kite',matrix);put('canopy',matrix,0,2.50,2.72,-.62*lid,0,0);if(!((v.gear??1)<.02)){const g=v.gear??1;move(C,matrix,0,(1-g)*1.25,0);put('kiteGear',C)}const left=rack('missile')??4;if(!burnt)RAILS.forEach(([x,y,z],i)=>{if(i<left)put('missile',matrix,x,y-.02,z)});
  if(!burnt&&(v.occupied&&v.throttle||0)>.05){const p=v.throttle,f=.86+Math.sin(clock*47)*.07+Math.sin(clock*83)*.05;for(const s of[-1,1]){pool.add('ball','#ffb45a',matrix,s*.58,1.84,-5.9-p*.75*f,.62,.62,(.8+p*2.4)*f,0,0,0,'combatGlow');pool.add('ball','#fff0d0',matrix,s*.58,1.84,-5.75-p*.3,.36,.36,(.5+p*1.2)*f,0,0,0,'combatGlow')}}}
 else if(m==='whale'){put('whale',matrix);put('whaleTurret',ring());put('whaleGun',hinge(),0,0,-kick*.16)}
 return true}
export function drawMonitor(pool,matrix,v){const Q=MOUNT.firetruck,M=move(A,matrix,...Q.ring,0,v.turret||0,0),L=move(C,M,...Q.pin,-(v.gunLift||0),0,0);for(const key of warParts(pool.assets,'monitor')){const[c,kind]=warLook(key,'#c23a35',v.burnt);pool.add(key,c,key.endsWith(':body')?L:M,0,0,0,1,1,1,0,0,0,kind)}}
// Things in the air: rockets, missiles and shells.
export function drawShot(pool,s,ground){const M=D.makeRotationFromEuler(E.set(-Math.atan2(s.vy,Math.hypot(s.vx,s.vz)),Math.atan2(s.vx,s.vz),0,'YXZ')).setPosition(s.x,s.y,s.z);if(s.kind==='shell'){pool.add('ball','#ffe2a8',M,0,0,0,.16,.16,.9,0,0,0,'combatGlow');return}const piece=s.kind==='missile'?'missile':'rocket';for(const key of warParts(pool.assets,piece)){const[c,kind]=warLook(key,'#ffffff',false);pool.add(key,c,M,0,0,0,1,1,s.kind==='missile'?1:1.6,0,0,s.life*7,kind)}pool.add('ball','#ffcf80',M,0,0,s.kind==='missile'?-1.2:-.75,.26,.26,.9,0,0,0,'combatGlow')}
export const wobble=v=>clamp((v.rock||0)*(v.model==='tank'?.045:.02),0,.08);
