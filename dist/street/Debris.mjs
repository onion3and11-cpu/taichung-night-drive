import {blocked,samplesAt,distance,clamp} from '../core.mjs';
import {MODELS} from './Models.mjs';
// Street furniture that a car can send flying. The scenery gives up its copy, a loose one takes its place for a while,
// and once the player is far away the city has put it back.
const HEAVY={lamp:.86,utility:.8,busstop:.9,guardrail:.82,hydrant:.93,scooter:.9,bin:.96,cone:.995,bollard:.96},HURT={lamp:9,utility:12,busstop:5,guardrail:6,hydrant:4,scooter:3,bin:1,bollard:1,cone:0},TALL=new Set(['lamp','busstop','guardrail']),RADIUS={lamp:.12,busstop:.12,guardrail:.4,utility:.35,bin:.3,hydrant:.16,scooter:.24,cone:.16,bollard:.08};
export class Debris{
 constructor(game){this.game=game;this.list=[];this.gone=[];this.jets=[];this.timer=0}
 // Called after the player's vehicle has moved.
 sweep(v,speed){const g=this.game,p=g.player,B=g.boxes;if(!B.query||speed<.5)return;const reach=(v.long||2)+1.4;let n=0;for(const b of B.query(p.x,p.z,reach)){if(!b.light||b.solid===false||(p.deck||0)>1.2)continue;if(Math.abs(b.x-p.x)>reach+b.w||Math.abs(b.z-p.z)>reach+b.d)continue;if(!samplesAt(p.x,p.z,p.yaw,v.type,v.long||.43).some(s=>Math.abs(s.x-b.x)<b.w/2+s.r+.05&&Math.abs(s.z-b.z)<b.d/2+s.r+.05))continue;
   if(!b.prop){p.speed*=.985;if(g.clock-(this.rustle??-9)>.35){this.rustle=g.clock;g.emit('rustle','');g.getCombat().effect('dust',{x:b.x,y:.3,z:b.z},{x:0,y:1,z:0},.5)}continue}
   if(speed>=b.light&&n++<6)this.knock(b,Math.sin(p.yaw)*Math.sign(p.speed||1)*speed,Math.cos(p.yaw)*Math.sign(p.speed||1)*speed,v)}}
 // An explosion clears the pavement round it.
 blast(at,r){const B=this.game.boxes;if(!B.query)return;let n=0;for(const b of [...B.query(at.x,at.z,r)]){if(!b.light||b.light>50||!b.prop||b.solid===false)continue;const d=Math.hypot(b.x-at.x,b.z-at.z);if(d>r||n++>9)continue;const k=(13-d*1.4)/(d||1);this.knock(b,(b.x-at.x)*k,(b.z-at.z)*k)}}
 knock(b,vx,vz,v=null){const g=this.game,p=b.prop,kind=p.kind,s=Math.hypot(vx,vz)||1,R=g.random;b.solid=false;b.sight=false;p.gone=g.clock;this.gone.push(b);
  const side=v?((b.x-g.player.x)*vz-(b.z-g.player.z)*vx)/s:0,k=TALL.has(kind)?.12:.72+R()*.3,x=vx*k+vz/s*side*2.2,z=vz*k-vx/s*side*2.2,q={id:'d'+this.gone.length+':'+g.clock,prop:p,kind,x:p.x,y:0,z:p.z,yaw:p.yaw||0,vx:x,vz:z,vy:TALL.has(kind)?0:clamp(s*.22,1,4.2),axis:Math.atan2(vx,vz),tilt:.02,spin:TALL.has(kind)?.6+s*.05:(2+s*.32)*(R()<.5?1:.8),r:RADIUS[kind]||.2,rest:0,born:g.clock,tall:TALL.has(kind)};
  this.list.push(q);if(this.list.length>16)this.list.shift();
  if(v&&MODELS[v.model]?.tracked)g.street.shake=Math.max(g.street.shake,.05);else if(v){g.player.speed*=HEAVY[kind]??.95;v.hp=Math.max(1,v.hp-(HURT[kind]||0)*clamp(s/14,.2,1.4));g.street.shake=Math.max(g.street.shake,clamp((1-(HEAVY[kind]??.95))*s*.18,.03,.45));if(v.type==='bike'&&(kind==='lamp'||kind==='utility'||kind==='guardrail')&&s>10){g.street.wall?.(v,Math.atan2(vx,vz),s,1/60)}}
  const y=.6;if(['lamp','utility','guardrail','busstop','scooter'].includes(kind))g.street.impactFx(p.x,p.z,s);else g.getCombat().effect('dust',{x:p.x,y:.2,z:p.z},{x:vx*.1,y:1,z:vz*.1},.6);
  g.emit('smash','',{prop:kind,power:s,distance:distance(p,g.player)});if(kind==='hydrant')this.jets.push({x:p.x,z:p.z,left:26});if(kind==='scooter'&&g.witness?.(p)&&s>5)g.crime?.(3,g.player);return q}
 step(dt){const g=this.game,p=g.player;for(const q of this.list){if(q.rest>.5)continue;
   if(q.tall){q.spin+=Math.sin(q.tilt+.12)*7*dt;q.tilt+=q.spin*dt;q.x+=q.vx*dt;q.z+=q.vz*dt;q.vx*=Math.exp(-dt*3);q.vz*=Math.exp(-dt*3);if(q.tilt>1.53){q.tilt=1.53;q.spin*=-.22;if(Math.abs(q.spin)<.3){q.spin=0;q.rest+=dt*4}}q.y=q.r*Math.sin(q.tilt);continue}
   q.vy-=13*dt;q.y+=q.vy*dt;const nx=q.x+q.vx*dt,nz=q.z+q.vz*dt;if(blocked(nx,nz,g.boxes,.12)){q.vx*=-.35;q.vz*=-.35;q.spin*=.6}else{q.x=nx;q.z=nz}q.tilt+=q.spin*dt;const lie=Math.abs(Math.sin(q.tilt))*q.r;
   if(q.y<lie){q.y=lie;if(q.vy<-1.4){q.vy*=-.36;q.spin*=.7;g.emit('clatter','',{prop:q.kind,distance:distance(q,p),power:-q.vy})}else q.vy=0;const f=Math.exp(-dt*(q.kind==='scooter'?2.6:3.4));q.vx*=f;q.vz*=f;
    if(Math.hypot(q.vx,q.vz)<1.2){const n=Math.round((q.tilt-Math.PI/2)/Math.PI)*Math.PI+Math.PI/2;q.spin=0;q.tilt+=(n-q.tilt)*(1-Math.exp(-dt*9));if(Math.hypot(q.vx,q.vz)<.2&&Math.abs(n-q.tilt)<.02){q.rest+=dt}}}}
  if(this.list.length)this.list=this.list.filter(q=>g.clock-q.born<60&&distance(q,p)<150);
  for(const j of this.jets)j.left-=dt;if(this.jets.length)this.jets=this.jets.filter(j=>j.left>0);
  this.timer-=dt;if(this.timer<=0){this.timer=2;this.gone=this.gone.filter(b=>{if(g.clock-b.prop.gone<40||distance(b,p)<170)return true;this.restore(b);return false})}}
 restore(b){b.solid=true;delete b.sight;if(b.h<1.7&&b.h<=1.2)b.sight=false;b.prop.gone=0;b.prop.back=true}
 reset(){for(const b of this.gone)this.restore(b);this.gone=[];this.list=[];this.jets=[]}
}
