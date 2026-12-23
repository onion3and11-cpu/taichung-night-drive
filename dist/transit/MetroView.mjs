import {TransitScenery} from './TransitScenery.mjs';
import {journeyFrame} from './JourneyTimeline.mjs';
import * as T from '../three.module.js';
import {Builder,disposeGroup} from '../world/Geometry.mjs';
import {METRO_STATIONS} from '../data/metro.mjs';
import {clamp,angleDelta} from '../core.mjs';

export function buildMetroEntrances(assets,groundAt,stations=METRO_STATIONS){const b=new Builder(assets);
 for(const s of stations){const y=groundAt(s.x,s.z);b.baseY=y;
  b.box(s.x,.025,s.z,2.6,.05,2.6,'#b9b5a5','stone');
  b.box(s.x-1.12,1.3,s.z,.16,2.6,2.5,'#516c70','metal');
  for(const side of [-1,1]){b.box(s.x,1.32,s.z+side*1.22,2.4,2.64,.14,'#527780','vehicleGlass');for(const dx of [-1.12,1.12])b.box(s.x+dx,1.35,s.z+side*1.22,.12,2.7,.12,'#526967','metal');}
  b.box(s.x,2.75,s.z,2.65,.2,2.7,'#d5d7cc','metal');b.box(s.x,2.61,s.z,1.9,.035,1.8,'#efe0b9','glow');
  b.box(s.x+1.34,2.3,s.z,.08,.48,2.6,'#245a67');b.label(s.line==='regional'?'臺鐵 · 進站搭乘':'捷運 · 綠線',s.x+1.39,2.3,s.z,2.45,Math.PI/2,.42);
  b.box(s.x+.9,.8,s.z-1,.35,1.6,.32,'#718780');b.box(s.x+1.1,1.3,s.z-1,.03,.3,.25,'#c5d9d0','glow');
  b.label(s.name,s.x+1.39,1.75,s.z,2.05,Math.PI/2,.40);
  for(const z of [-.6,-.2,.2,.6])b.box(s.x+1.75,.018,s.z+z,.4,.035,.08,'#e2c075');
  if(s.line==='green'&&s.transfer){const other=stations.find(t=>t.id===s.transfer),a=s.entry.x,c=other.entry.x;for(let x=Math.min(a,c);x<=Math.max(a,c);x+=1.5)b.box(x,.012,68,.75,.012,.18,'#d8ce9c');for(const x of [a,c])b.box(x,.012,70,.18,.012,4,'#d8ce9c');b.label(c>a?'轉乘臺鐵 →':'← 轉乘臺鐵',(a+c)/2,1.15,78,10,Math.PI,.8);}
 }
 return b.finish();
}

// One reusable carriage/platform scene. Trips never construct a new renderer,
// material, light, event handler or animation loop.
export class MetroView{
 constructor(assets,stations=METRO_STATIONS){this.art=!!assets.art;this.scene=new T.Scene();this.scene.background=new T.Color('#172329');this.scene.fog=new T.Fog('#172329',35,120);this.camera=new T.PerspectiveCamera(58,1,.08,150);this.trip=null;this.lastElapsed=0;this.viewMode='window';this.viewBlend=1;this.fade=0;this.resetYaw=0;this.resetPitch=0;this.wasActive=false;this.frame=null;
  this.hemi=new T.HemisphereLight('#fff0d1','#35494c',2.25);this.scene.add(this.hemi);const light=new T.DirectionalLight('#fff5dd',1.1);light.position.set(-4,8,2);this.scene.add(light);
  const train=new Builder(assets),shell='#d0d7cf',trim='#537985',dark='#344a52';
  train.box(0,.08,0,3.1,.25,21,shell,'metal');train.box(0,.235,0,2.95,.055,20.7,'#7b8580');train.box(0,2.95,0,3.15,.18,21,shell,'metal');
  for(const side of [-1,1]){
   for(const [a,b] of [[-10.5,-6.16],[-4.84,-.66],[.66,4.84],[6.16,10.5]]){train.box(side*1.5,.55,(a+b)/2,.12,.5,b-a,shell,'metal');train.box(side*1.57,.83,(a+b)/2,.04,.17,b-a,trim)}train.box(side*1.5,2.63,0,.12,.6,21,shell,'metal');
   // Windows and door openings are separate panels; no solid shell hides the interior.
   for(const z of [-8,-3,3,8]){train.box(side*1.5,1.62,z,.07,1.4,2.5,'#9fb7b7','vehicleGlass');for(const end of [-1,1])train.box(side*1.5,1.65,z+end*1.3,.13,1.75,.15,shell,'metal');}
   for(const z of [-9,-8,-3,-2,2,3,8,9]){train.box(side*1.08,.7,z,.58,.18,.75,trim);train.box(side*1.35,1.06,z,.14,.72,.75,trim);}
   train.box(side*1.05,2.78,0,.32,.045,19,'#fff1cc','glow');
   for(const z of [-8,-3,3,8]){train.cylinder(side*.7,1.55,z,.045,2.55,.045,'#c2cbc2','metal');train.box(side*.68,2.4,z,.44,.04,.04,'#c2cbc2','metal');}
  }
  for(const z of [-10.4,10.4]){train.box(-.95,1.5,z,1.1,2.5,.16,shell);train.box(.95,1.5,z,1.1,2.5,.16,shell);train.box(0,2.5,z,.8,.5,.16,shell);train.box(0,1.48,z,.8,1.65,.025,'#9fb7b7','vehicleGlass');train.label('城市交通 · 請握穩扶手',0,2.43,z-Math.sign(z)*.12,1.8,z>0?Math.PI:0,.32);}
  this.train=train.finish();this.scene.add(this.train);this.doors=[];
  for(const side of [-1,1])for(const z of [-5.5,0,5.5])for(const half of [-1,1]){const b=new Builder(assets);b.box(0,1.55,0,.11,2.5,.64,shell,'metal');b.box(side*.061,1.77,0,.018,1.25,.43,'#527985','vehicleGlass');b.box(side*.067,1.08,-half*.24,.025,.18,.045,'#263e46');const group=b.finish();group.position.set(side*1.51,0,z+half*.33);this.scene.add(group);this.doors.push({group,z:z+half*.33,side,half});}
  this.journey=new TransitScenery(assets,stations);this.scenery=this.journey.group;this.scene.add(this.scenery);
 }
 setView(mode,control){if(!['window','carriage'].includes(mode))return;this.viewMode=mode;this.resetYaw=angleDelta(0,this.resetYaw+angleDelta(this.baseYaw,control.yaw));this.resetPitch+=control.pitch-this.basePitch;this.baseYaw=control.yaw;this.basePitch=control.pitch;}
 advanceFade(active,dt){if(this.wasActive&&!active)this.fade=1;this.wasActive=active;this.fade=Math.max(0,this.fade-Math.max(0,Math.min(.1,dt))*2.8);return this.fade}
 update(metro,control,aspect,dt=1/60){const t=metro.trip;if(!t)return;const fresh=this.trip!==t,e=t.elapsed;
  if(fresh){this.trip=t;this.baseYaw=control.yaw;this.basePitch=control.pitch;this.viewMode='window';this.viewBlend=1;this.resetYaw=0;this.resetPitch=0;this.fade=1}else if(Math.abs(e-this.lastElapsed)>.8)this.fade=1;
  const step=fresh?0:clamp(dt,0,.1);this.lastElapsed=e;this.resetYaw*=Math.exp(-step*9);this.resetPitch*=Math.exp(-step*9);
  this.frame=journeyFrame(metro);const f=this.frame,side=f.platformSide;this.journey.update(f);
  if(this.camera.aspect!==aspect){this.camera.aspect=aspect;this.camera.updateProjectionMatrix()}
  const phase=metro.phase,door=phase==='boarding'?1:phase==='closing'?1-(e-3.5):phase==='arriving'?clamp((e-4.5-t.duration-1.2)/1.3,0,1):phase==='arrived'?1:f.stop?clamp(Math.min(f.stopElapsed,3-f.stopElapsed)*2,0,1):0;
  for(const d of this.doors)d.group.position.z=d.z+d.half*.67*(d.side===side?door:0);
  const night=metro.game.time>=18.8||metro.game.time<6;
  this.scene.background.set(this.art?(night?'#1d3244':'#b9d3da'):night?'#304950':'#acc1bc');this.scene.fog.color.copy(this.scene.background);this.scene.fog.near=80;this.scene.fog.far=150;this.hemi.intensity=night?1.9:2.5;
  this.viewBlend+=((this.viewMode==='window'?1:0)-this.viewBlend)*(1-Math.exp(-step*9));
  const enter=clamp(e/2.9,0,1),boarding=enter*enter*(3-2*enter),settle=clamp((e-2.9)/1.6,0,1),window=settle*settle*(3-2*settle)*this.viewBlend;
  this.camera.position.set(side*(4.1-3.65*boarding-.2*window),1.94-.14*window,-2.6*window);
  // The closed-door ride settles beside a real window; manual look always remains additive.
  const yaw=-side*Math.PI/2*(1-boarding)+side*Math.PI/2*window+angleDelta(this.baseYaw,control.yaw)+this.resetYaw,pitch=clamp(control.pitch-this.basePitch+this.resetPitch,-.6,.6);
  this.camera.lookAt(this.camera.position.x+Math.sin(yaw)*8,this.camera.position.y-Math.sin(pitch)*8,this.camera.position.z+Math.cos(yaw)*8);
 }
 dispose(){for(const d of this.doors)disposeGroup(d.group);disposeGroup(this.train);this.journey.dispose()}
}
