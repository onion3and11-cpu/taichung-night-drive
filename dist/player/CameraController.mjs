import * as T from '../three.module.js';
import {angleDelta,clamp,segmentCandidates} from '../core.mjs';
import {smoothCameraDistance} from '../controls.mjs';
import {MODELS} from '../street/Models.mjs';

// How far one can look down and up, in radians: up to 85 degrees, short of the zenith so that nothing turns over.
export const LOOK_DOWN=.85,LOOK_UP=-1.483;
export class CameraController{
 constructor(camera,boxes){this.camera=camera;this.yaw=0;this.pitch=.10;this.distance=4.1;this.boom=4.1;this.back=0;this.rise=.3;this.sway=0;this.roll=0;this.lastLook=0;this.target=new T.Vector3();this.desired=new T.Vector3();this.dir=new T.Vector3();this.hit=new T.Vector3();this.ray=new T.Ray();this.positioned=false;this.recoilPitch=0;this.recoilVelocity=0;this.recoilSide=0;this.shotCount=0;this.shoulder=0;this.zoom=0;this.close=false;this.aimFov=47;this.aimLook=1;this.scoped=false;this.scope=0;this.nose=0;this.over=0;
  this.boxes=boxes;this.obstacleSources=boxes.filter(b=>b.camera!==false&&(b.camera===true||b.h>1.6&&Math.max(b.w,b.d)>2));this.obstacles=this.obstacleSources.map(b=>new T.Box3(new T.Vector3(b.x-b.w/2-.23,(b.y||0)-.23,b.z-b.d/2-.23),new T.Vector3(b.x+b.w/2+.23,(b.y||0)+b.h+.23,b.z+b.d/2+.23)));// Houses are still being added while the player travels, so their camera volumes are made when first met.
  const known=new WeakMap(this.obstacleSources.map((b,i)=>[b,this.obstacles[i]]));this.obstacleLookup={get(b){if(b.off)return undefined;let v=known.get(b);if(v===undefined){v=b.camera!==false&&(b.camera===true||b.h>1.6&&Math.max(b.w,b.d)>2)?new T.Box3(new T.Vector3(b.x-b.w/2-.23,(b.y||0)-.23,b.z-b.d/2-.23),new T.Vector3(b.x+b.w/2+.23,(b.y||0)+b.h+.23,b.z+b.d/2+.23)):null;known.set(b,v)}return v||undefined}};
 }
 climb(up,side){this.pitch=clamp(this.pitch-up,LOOK_UP,LOOK_DOWN);this.yaw=angleDelta(0,this.yaw+side)}
 look(dx,dy,clock){if(!Number.isFinite(dx)||!Number.isFinite(dy))return;{const k=1+(this.aimLook-1)*this.zoom;dx*=k;dy*=k}this.yaw=angleDelta(0,this.yaw-clamp(dx,-120,120)*.0035);this.pitch=clamp(this.pitch+clamp(dy,-120,120)*.0025,LOOK_UP,LOOK_DOWN);this.lastLook=clock}
 kick(strength=.014){this.recoilVelocity=clamp(this.recoilVelocity-strength*26,-1.8,0);this.recoilSide=(++this.shotCount%2?1:-1)*Math.min(.004,strength*.15)}
 clearRecoil(){this.recoilPitch=0;this.recoilVelocity=0;this.recoilSide=0}
 reset(p){this.yaw=Number.isFinite(p.yaw)?p.yaw:0;this.boom=this.distance;this.pitch=.10;this.back=0;this.sway=0;this.roll=0;this.target.set(p.x,1.45,p.z);this.positioned=false;this.shoulder=0;this.zoom=0;this.close=false;this.clearRecoil()}
 vehicleChanged(clock){this.lastLook=clock}
 update(p,vehicle,dt,clock,aim=false,armed=false){
  dt=clamp(Number.isFinite(dt)?dt:0,0,.1);if(![p.x,p.z,p.yaw].every(Number.isFinite))return;
  const spring=this.recoilVelocity+18*this.recoilPitch,decay=Math.exp(-18*dt);this.recoilPitch=clamp((this.recoilPitch+spring*dt)*decay,-.055,.015);this.recoilVelocity=(this.recoilVelocity-18*spring*dt)*decay;this.recoilSide*=Math.exp(-dt*22);
  if(vehicle&&Math.abs(p.speed)>2&&clock-this.lastLook>1.3){this.yaw=angleDelta(0,this.yaw+angleDelta(this.yaw,p.yaw+(p.speed<-2?Math.PI:0))*(1-Math.exp(-dt*(p.speed<-2?1.6:3.4))));this.pitch+=((vehicle.type==='car'?.09:.08)-clamp(this.tilt||0,-.6,.6)*.6-this.pitch)*(1-Math.exp(-dt*(this.tilt?1.8:1.4)))}
  // Player poses are already interpolated. A second horizontal lag can cut building corners.
  // Low and close, the way a street chase is filmed. Speed pulls the lens back and opens it up.
  const fast=vehicle?clamp((Math.abs(p.speed)-5)/28,0,1):0,run=vehicle?0:clamp((Math.abs(p.speed||0)-4.6)/4,0,1),smooth=1-Math.exp(-dt*5);const big=vehicle?(MODELS[vehicle.model]?.big||0):p.chute?.85:0;this.back+=((big?2.4+big*5.2+fast*1.6:vehicle?.type==='car'?2.35+fast*1.25:vehicle?.9+fast*1.15:run*.55)-this.back)*(this.positioned?smooth:1);this.rise+=((big?.9+big*1.1:vehicle?.type==='car'?.98:vehicle?.72:.26)-this.rise)*(this.positioned?smooth:1);
  // With the gun in the nose on, the craft sits lower in the picture, clear of what it points at.
  this.over+=((vehicle?this.nose:0)-this.over)*(this.positioned?1-Math.exp(-dt*4):1);if(this.over<.002)this.over=0;
  this.target.set(p.x,(vehicle?1.36:1.52)+(p.height||0),p.z);
  const combatView=!vehicle&&(aim||armed),blend=1-Math.exp(-dt*12);
  if(!this.positioned){this.shoulder=combatView?1:0;this.zoom=aim?1:0}
  this.shoulder+=((combatView?1:0)-this.shoulder)*blend;this.zoom+=((aim?1:0)-this.zoom)*blend;this.scope+=((aim&&this.scoped&&!vehicle?1:0)-this.scope)*blend;if(this.scope<.002)this.scope=0;this.target.y+=.2*this.scope;
  const beside=vehicle?0:.34*(1-this.shoulder),range=(this.distance+this.back)*(this.camera.aspect<.8?1.34:1)*(1-this.shoulder)+(3.7-1.35*this.zoom)*this.shoulder*(1-this.scope*.985),// Looking steeply up, the camera keeps a metre and more behind the feet instead of sliding in underneath them.
   cp=1+(Math.max(Math.cos(this.pitch),.32)-1)*this.shoulder,floor=.46+((p.deck>.02||p.roof)&&!(vehicle&&p.height>(p.deck||0)+.5)?p.height||0:0);
  // A target inside an inflated wall used to pin the boom at zero. Project only the
  // anchor to its nearest free face, then test the complete camera volume again.
  for(let pass=0;pass<4;pass++){let changed=false;for(const b of segmentCandidates(this.target,this.target,this.boxes,1)){const box=this.obstacleLookup.get(b);if(!box?.containsPoint(this.target))continue;let best=null;for(const axis of ['x','y','z'])for(const edge of ['min','max']){const value=box[edge][axis]+(edge==='min'?-.015:.015),delta=Math.abs(value-this.target[axis]);if(!best||delta<best.delta)best={axis,value,delta}}this.target[best.axis]=best.value;changed=true}if(!changed)break;}
  this.target.y=Math.max(floor,this.target.y);
  const off=(.56*this.shoulder+beside)*(1-this.scope);this.desired.set(this.target.x-Math.sin(this.yaw)*cp*range-Math.cos(this.yaw)*off,Math.max(floor,this.target.y+Math.sin(this.pitch)*range+(this.rise+this.over*2.5)*(1-this.shoulder)),this.target.z-Math.cos(this.yaw)*cp*range+Math.sin(this.yaw)*off);
  this.dir.subVectors(this.desired,this.target);const length=this.dir.length();this.dir.normalize();this.ray.set(this.target,this.dir);let limit=length;
  for(const b of segmentCandidates(this.target,this.desired,this.boxes,.4)){const box=this.obstacleLookup.get(b);if(!box)continue;if(box.containsPoint(this.target)){limit=0;break}if(this.ray.intersectBox(box,this.hit))limit=Math.min(limit,Math.max(0,this.target.distanceTo(this.hit)-.03));}
  this.obstructed=limit<length-.02;this.safeLimit=limit;
  // Start easing inside a safety reserve; the hard clamp always prevents penetration.
  const comfortable=this.obstructed?Math.max(0,limit-.16):limit;
  this.boom=this.positioned?Math.min(limit,comfortable<this.boom?this.boom+(comfortable-this.boom)*(1-Math.exp(-dt*14)):smoothCameraDistance(this.boom,comfortable,dt)):comfortable;this.positioned=true;this.camera.position.copy(this.target).addScaledVector(this.dir,this.boom);this.close=!vehicle&&this.camera.position.distanceTo(this.target)<.95;
  if(this.shoulder>.01){const yaw=this.yaw+this.recoilSide,pitch=this.pitch+this.recoilPitch;const look=this.hit.set(this.camera.position.x+Math.sin(yaw)*Math.cos(pitch)*10,this.camera.position.y-Math.sin(pitch)*10,this.camera.position.z+Math.cos(yaw)*Math.cos(pitch)*10);look.lerp(this.target,combatView?0:1-this.shoulder);this.camera.lookAt(look)}
  else if(this.boom<.2)this.camera.lookAt(this.target.x+Math.sin(this.yaw)*10,this.target.y-Math.sin(this.pitch)*10,this.target.z+Math.cos(this.yaw)*10);else{const lift=(vehicle?.42:.20)*Math.min(1,this.boom/2.5),side=beside*.9;this.camera.lookAt(this.target.x-Math.cos(this.yaw)*side+Math.sin(this.yaw)*lift*2,this.target.y+lift+this.over*4.4+Math.max(Math.max(0,-this.pitch-.12)*1.9,this.pitch<-.7?Math.tan(Math.min(1.5,-this.pitch)):0)*Math.max(1.5,this.boom),this.target.z+Math.sin(this.yaw)*side+Math.cos(this.yaw)*lift*2)}
  this.camera.fov+=((aim?this.aimFov:vehicle?60+fast*17:58+run*6)-this.camera.fov)*(1-Math.exp(-dt*(aim?10:7)));this.camera.updateProjectionMatrix();
 }
}
