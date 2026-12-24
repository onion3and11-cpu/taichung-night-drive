import * as T from '../three.module.js';
import {LINES,trackAt,trains,CARS,rideAt} from './Rail.mjs';
import {lift} from '../data/west.mjs';
import {routeAt} from '../data/routes.mjs';
import {laneAt} from '../data/sights.mjs';
import {GREATER_ROADS} from '../data/greater.mjs';
import {townAt} from '../data/regions.mjs';
import {Fleet,islandReady,partsOf,geometryOf,stand} from '../art/Taiwan.mjs';
import {Builder,disposeGroup} from '../world/Geometry.mjs';
import {ROAD_Y} from '../world/StreetDesign.mjs';
// Tracks, stations and trains that stand in the same world as the streets. Riding only moves the camera into one of the cars.
// Centre of the window beside the passenger's seat, for a car running forwards or backwards.
const PANES={metro:2.75,tra:2.75,hsr:3.04},PANES_BACK={metro:2.75,tra:3.1,hsr:3.08};
const NEAR=230,TRACK=2.1,crossed=(x,z)=>{const t=townAt(x,z,4),roads=t?t.roads:x>-1720&&x<98&&z>-496&&z<310?GREATER_ROADS:null,r=routeAt(x,z,1.5,true);if(r||laneAt(x,z,1.5))return true;if(!roads)return false;let n=0;for(const q of roads){const a=q.axis==='x'?x:z,o=q.axis==='x'?z:x;if(a>q.start-2&&a<q.end+2&&Math.abs(o-q.fixed)<q.width/2+2&&(Math.abs(o-q.fixed)>2.5||q.width<15))return true;if(a>q.start&&a<q.end&&Math.abs(o-q.fixed)<=2.5)n++}return n>1};
// Where a pillar may stand, and the solid block it makes.
export function railBoxes(){const out=[];for(const l of LINES)l.points.forEach((p,i)=>{if(p.y>3&&i%2===0&&!crossed(p.x,p.z))out.push({x:p.x,z:p.z,w:2,d:2,h:p.y-1.6,camera:true,layer:'column'})});
 for(const l of LINES)for(const s of l.stops)if(!s.under&&l.car!=='metro'){const L=l.car==='hsr'?60:46;for(let t=-L;t<=L;t+=12)for(const o of[-6.2,6.2]){const x=s.x+Math.sin(s.yaw)*t+Math.cos(s.yaw)*o,z=s.z+Math.cos(s.yaw)*t-Math.sin(s.yaw)*o;if(!crossed(x,z))out.push({x,z,w:1,d:1,h:6.5,camera:true,layer:'column'})}
  if(l.car==='hsr')for(let t=-27.5;t<=28;t+=5)for(const o of[-13,13]){const x=s.x+Math.sin(s.yaw)*t+Math.cos(s.yaw)*o,z=s.z+Math.cos(s.yaw)*t-Math.sin(s.yaw)*o,c=Math.abs(Math.cos(s.yaw)),n=Math.abs(Math.sin(s.yaw));out.push({x,z,w:6.8*c+5.2*n,d:5.2*c+6.8*n,h:6.4,camera:true,layer:'landmark'})}}return out}
export class RailView{
 constructor(assets,group,boxes){this.assets=assets;this.group=new T.Group();this.group.name='Rail';group.add(this.group);this.fleets=new Map();this.stations=new Map();this.timer=0;this.at={x:1e9,z:1e9};this.o=new T.Object3D();this.o.rotation.order='YXZ';this.c=new T.Color();this.q={};this.list=[];this.view='window';this.walk={x:0,z:0};
  this.pillars=[];for(const l of LINES)l.points.forEach((p,i)=>{p.pillar=p.y>3&&i%2===0&&!crossed(p.x,p.z)});boxes?.insert(railBoxes());
  // Past the near part, a plain beam and pillar are enough.
  const far=(g,c)=>{const m=new T.InstancedMesh(g,assets.material(c,'stone'),1500);m.count=0;m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);this.group.add(m);return m};this.beam=far(new T.BoxGeometry(9.2,1.5,1),'#b9b5a6');this.post=far(new T.BoxGeometry(2,1,2),'#aaa697');
  this.inside=new T.Group();this.group.add(this.inside);this.lamp=new T.PointLight('#fff2dc',0,16,1.4);this.lamp2=new T.PointLight('#fff2dc',0,16,1.4);this.group.add(this.lamp,this.lamp2)}
 fleet(name,max=60,opts){let f=this.fleets.get(name);if(!f)this.fleets.set(name,f=new Fleet(this.assets,this.group,name,max,opts));return f}
 put(f,x,y,z,yaw,paint,pitch=0,s=1){const o=this.o;o.position.set(x,y,z);o.rotation.set(pitch,yaw,0);o.scale.set(s,s,s);o.updateMatrix();f.add(o.matrix,paint)}
 tracks(p,view){const near=['track_span','track_pier','track_mast','tunnel'].map((n,i)=>this.fleet(n,[190,110,60,60][i],{noShadow:i===3}));for(const f of near)f.begin();let nb=0,np=0;const o=this.o,R=Math.min(1700,view*3.4),deep=this.riding&&this.riding.y<4;
  for(const l of LINES){const P=l.points,n=P.length;for(let i=0;i<n;i++){const a=P[i],dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz);if(d>R)continue;const b=P[Math.min(n-1,i+1)],pitch=-Math.atan2(b.y-a.y,Math.max(1,b.s-a.s));
    if(a.y<3.5){if(deep||a.y>-7){if(d<NEAR)this.put(near[3],a.x,a.y,a.z,a.yaw,null,pitch)}if(a.y<0)continue}
    if(d<NEAR){this.put(near[0],a.x,a.y,a.z,a.yaw,null,pitch);if(a.pillar)this.put(near[1],a.x,a.y,a.z,a.yaw);if(l.car!=='metro'&&i%4===0&&a.y>3)this.put(near[2],a.x,a.y,a.z,a.yaw)}
    else{if(i%2&&d>NEAR+20&&nb<1500){o.position.set(a.x,a.y-.62,a.z);o.rotation.set(pitch,a.yaw,0);o.scale.set(1,1,24.6);o.updateMatrix();this.beam.setMatrixAt(nb++,o.matrix)}if(a.pillar&&i%4===0&&np<1500){o.position.set(a.x,(a.y-1.4)/2,a.z);o.rotation.set(0,a.yaw,0);o.scale.set(1,a.y-1.4,1);o.updateMatrix();this.post.setMatrixAt(np++,o.matrix)}}}}
  for(const f of near)f.end();this.beam.count=nb;this.post.count=np;this.beam.instanceMatrix.needsUpdate=this.post.instanceMatrix.needsUpdate=true}
 stops(p,view){for(const l of LINES)for(const s of l.stops){const d=Math.hypot(s.x-p.x,s.z-p.z),g=this.stations.get(s.id),show=d<view+140&&(!s.under||this.riding&&this.riding.y<2);if(show&&!g){const b=new Builder(this.assets),name={hsr:'st_hsr',tra:'st_rail',metro:'st_metro'}[l.car];stand(b,name,s.x,s.y,s.z,s.yaw,1,l.color);const W={hsr:10.2,tra:8.4,metro:7.8}[l.car],L={hsr:44,tra:32,metro:20}[l.car];for(const e of[-1,1])for(const t of[-L,-L/3,L/3,L]){const X=s.x+Math.sin(s.yaw)*t+Math.cos(s.yaw)*e*W,Z=s.z+Math.cos(s.yaw)*t-Math.sin(s.yaw)*e*W,Y=s.yaw-e*Math.PI/2;b.label(s.name,X,s.y+2.9,Z,3.2,Y,.8)}
     for(const t of[-L,0,L])b.lamps.push({x:s.x+Math.sin(s.yaw)*t,y:s.y+4,z:s.z+Math.cos(s.yaw)*t,color:'#fff0d6'});const m=b.finish();this.group.add(m);this.stations.set(s.id,m)}else if(g&&!show&&(s.under||d>view+220)){disposeGroup(g);this.stations.delete(s.id)}}}
 cars(line,s,dir,open,mine){const C=CARS[line.car],n=line.cars,q=this.q,out=mine?[]:null;for(let i=0;i<n;i++){const off=((n-1)/2-i)*C.gap*dir;trackAt(line,s+off,q);const yaw=q.yaw+(dir<0?Math.PI:0),x=q.x+Math.cos(yaw)*-TRACK,z=q.z-Math.sin(yaw)*-TRACK,a=trackAt(line,s+off+6*dir,{}),b=trackAt(line,s+off-6*dir,{}),pitch=-Math.atan2(a.y-b.y,12),cab=i===0||i===n-1,face=i===n-1&&n>1?yaw+Math.PI:yaw,name=line.car+'_'+(cab?'cab':'mid');this.put(this.fleet(name,36),x,q.y,z,face,this.c.set(line.color),i===n-1&&n>1?-pitch:pitch);
   const D={metro:[[-5.5,0,5.5],.36],tra:[cab?[-8.9]:[-8.9,8.9],.5],hsr:[cab?[-12.3]:[-11.3,11.3],.48]}[line.car],f=this.fleet('door_'+line.car,130,{noShadow:true}),half={metro:1.46,tra:1.42,hsr:1.62}[line.car];
   if(Math.hypot(x-this.at.x,z-this.at.z)<140)for(const t of D[0])for(const side of[-1,1])for(const leaf of line.car==='metro'?[-1,1]:[0]){const right=(face===yaw?-side:side)>0,slide=right?open*(line.car==='metro'?.62:.88):0,along=t+(leaf?leaf*(.335+slide):slide),X=side*(half+(slide>.01?.05:0)),cx=Math.cos(face),sx=Math.sin(face);this.put(f,x+cx*X+sx*along,q.y+C.floor,z-sx*X+cx*along,face,this.c.set(line.color))}
   out?.push({x,z,y:q.y,yaw,face,pitch,cab,name})}return out}
 update(game,dt,camera,view){const p=game.player,m=game.metro;if(!islandReady()){this.riding=null;return}const mo=m?.motion;this.timer-=dt;const moved=Math.hypot(p.x-this.at.x,p.z-this.at.z);if(mo){trackAt(m.plan.line,mo.s,this.q);this.riding={y:this.q.y}}else this.riding=null;
  if(moved>14||this.timer<=0){this.at={x:p.x,z:p.z};this.timer=1.2;this.tracks(p,view);this.stops(p,view)}
  for(const[n,f]of this.fleets)if(/_(cab|mid)$|^door_/.test(n))f.begin();const list=this.list;list.length=0;const R=Math.min(900,view*1.9);
  for(const l of LINES)for(const t of trains(l,game.clock)){trackAt(l,t.s,this.q);if(Math.hypot(this.q.x-p.x,this.q.z-p.z)>R||this.q.y<-5&&!this.riding)continue;if(mo&&l===m.plan.line){let d=Math.abs(t.s-mo.s);if(l.loop)d=Math.min(d,l.length-d);if(d<(t.dir===m.plan.dir?420:0))continue}list.push({...t,x:this.q.x,z:this.q.z,y:this.q.y,yaw:this.q.yaw+(t.dir<0?Math.PI:0)});this.cars(l,t.s,t.dir,t.still?1:0,false)}
  this.nearest=list.reduce((a,t)=>Math.min(a,Math.hypot(t.x-p.x,t.z-p.z)-(t.v>2?0:60)),999);
  if(mo){const cars=this.cars(m.plan.line,mo.s,m.plan.dir,m.doors,true),k=Math.min(cars.length-1,Math.floor(cars.length/2));this.car=cars[k];this.furnish(this.car);camera&&this.ride(game,camera,dt)}else{this.inside.visible=false;this.lamp.intensity=this.lamp2.intensity=0}
  for(const[n,f]of this.fleets)if(/_(cab|mid)$|^door_/.test(n))f.end()}
 furnish(car){const name=car.name+'_in';if(this.inName!==name){this.inside.clear();for(const part of partsOf(name)){const mesh=new T.Mesh(geometryOf(name,part),part==='glass'?new T.MeshStandardMaterial({color:'#bcd3d6',transparent:true,opacity:.16,roughness:.05,depthWrite:false}):this.assets.material('#ffffff','model'));mesh.receiveShadow=true;mesh.frustumCulled=false;this.inside.add(mesh)}this.inName=name}this.inside.visible=true;this.inside.position.set(car.x,car.y,car.z);this.inside.rotation.set(car.face===car.yaw?car.pitch:-car.pitch,car.face,0,'YXZ')}
 // Seat by the window, standing in the aisle, or flying alongside.
 ride(game,camera,dt){const c=this.car,cc=this.look,h=lift(c.x,c.z),C=CARS[game.metro.plan.line.car],sx=Math.sin(c.yaw),cx=Math.cos(c.yaw),right=(r,f)=>[c.x+cx*-r+sx*f,c.z-sx*-r+cx*f],m=game.metro.motion,shake=m.v>1?Math.sin(game.clock*13)*.004+Math.sin(game.clock*7.3)*.006:0;
  const yaw=c.yaw+cc.yaw,pitch=cc.pitch;if(this.view==='outside'){const D=34,[x,z]=right(Math.cos(cc.yaw*.6+1.1)*D*.75,-Math.sin(cc.yaw*.6+1.1)*D*.55-10),y=Math.max(lift(x,z)+2.2,h+c.y+7+pitch*22);this.smooth||=new T.Vector3(x,y,z);const k=1-Math.exp(-dt*6);if(Math.hypot(this.smooth.x-x,this.smooth.z-z)>120)this.smooth.set(x,y,z);const v=m.v*dt;this.smooth.x+=(x-this.smooth.x)*k+sx*v*(1-k);this.smooth.z+=(z-this.smooth.z)*k+cx*v*(1-k);this.smooth.y+=(y-this.smooth.y)*k;camera.position.copy(this.smooth);camera.lookAt(c.x,h+c.y+2.2,c.z)}
  else{this.smooth=null;const seat=this.view==='window',near=(c.face===c.yaw?PANES:PANES_BACK)[game.metro.plan.line.car],[x,z]=seat?right(.94,near-.15):right(0,-3.4);camera.position.set(x,h+c.y+C.floor+(seat?1.30:1.62)+shake,z);const Y=yaw-(seat?Math.PI/2*.86:0);camera.lookAt(x+Math.sin(Y)*Math.cos(pitch),camera.position.y-Math.sin(pitch),z+Math.cos(Y)*Math.cos(pitch))}
  const fov=this.view==='outside'?50:64;if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix()}const night=game.time>=17.6||game.time<6.2||c.y<0;for(const[l,f]of[[this.lamp,4],[this.lamp2,-4]]){const[x,z]=right(0,f);l.position.set(x,h+c.y+C.floor+1.95,z);l.intensity=this.view==='outside'?0:night?7:3}}
 setView(v){this.view=v;this.look.yaw=0;this.look.pitch=v==='outside'?.05:.02}
 look={yaw:0,pitch:.02};
 dispose(){for(const g of this.stations.values())disposeGroup(g);this.group.removeFromParent()}
}
