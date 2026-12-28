import * as T from '../three.module.js';
import {LIFT_GLSL,landMap} from '../world/Lift.mjs';
import {visibleLine} from '../core.mjs';
import {LOOK,WET_GLSL,added} from './Rain.mjs';
// Light lying on wet ground without any screen pass: one soft strip per lamp, laid where a mirror would show it and
// stretched towards the eye. All of them on the low setting, where the real reflections are off; above that only the tail
// lamps, which are too small for the screen pass to find reliably.
const MAX=30;
export class Streaks{
 constructor(scene,game){this.game=game;this.known=new Map();const g=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  this.mesh=new T.InstancedMesh(g,new T.ShaderMaterial(added(T,{transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3,toneMapped:false,uniforms:{amount:{value:0},time:LOOK.time,landMap},
   vertexShader:LIFT_GLSL+'varying vec2 v;varying vec3 c;varying vec2 w;void main(){v=vec2(position.x,position.z)*2.;vec4 p=instanceMatrix*vec4(position,1.);w=p.xz;p.y+=landLift(p.xz);c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*p;}',
   // From the point under the lamp the light runs towards the eye: a clear start, a hot core, then a tail that the uneven
   // film breaks into pieces. The pieces belong to the ground, so they stay put while the car turns above them.
   fragmentShader:WET_GLSL+`uniform float amount,time;varying vec2 v,w;varying vec3 c;
    void main(){float s=(.56-v.y)/1.56,p=wetGround(w),film=1.-p,x=v.x*2.6/(.62+.75*max(0.,s));x+=(wn(w*2.7+time*.6)-.5)*(.5+s)*(.35+film*.75);
     float head=smoothstep(-.20,.03,s),tail=pow(max(0.,1.-max(0.,s)),1.25);
     float big=smoothstep(.22,.62,wn(w*vec2(1.7)+3.)*.65+wn(w*4.6)*.35),fine=.55+.9*wn(w*17.+vec2(time*1.3,0.)),cut=mix(1.,big*fine,smoothstep(.02,.45,s)*(.55+.4*film));
     float core=exp(-x*x*(3.2+2.2*p)),skirt=exp(-x*x*.62)*.20*(1.-smoothstep(0.,.75,s)),edge=smoothstep(1.,.72,abs(v.x));
     gl_FragColor=vec4(c*(core*cut*(.72+.55*p)+skirt)*head*tail*edge*amount,1.);}`})),MAX);
  this.mesh.frustumCulled=false;this.mesh.renderOrder=3;this.mesh.count=0;this.mesh.visible=false;this.mesh.setColorAt(0,new T.Color(1,1,1));this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(this.mesh);this.o=new T.Object3D();this.c=new T.Color()}
 // Is there really ground of the same road at this spot, with nothing standing between it and the light?
 lies(id,x,z,y,L){const g=this.game,t=g.clock,k=this.known.get(id);if(k&&t-k.t<.22&&t>=k.t&&Math.hypot(k.x-x,k.z-z)<1.6)return k.ok;const D=g.boxes.decks,floor=D?.floor?.(x,z,y+.35)||0;const ok=Math.abs(floor-y)<.45&&!g.boxes.water?.(x,z)&&(y>1||visibleLine({x,z},L,g.boxes));if(this.known.size>260)this.known.clear();this.known.set(id,{t,x,z,ok});return ok}
 update(camera,lamps,{wet=0,night=1,on=true,rear=false}={}){const g=this.game,m=this.mesh;m.visible=on&&wet>.08;if(!m.visible){m.count=0;return}m.material.uniforms.amount.value=wet*(.25+.75*night)*(rear?.8:1);const C=camera.position,G=(x,z)=>g.groundAt?.(x,z)||0,lift=camera.userData.lift||0,list=[];
  // Judged once per step of the game, not per picture: a fast screen draws pictures between two steps, and the light would flicker.
  const q0=Math.abs(g.player.speed||0);if(this.at!==g.clock){this.slow=q0<.3||q0<(this.was??q0)-1.8*Math.min(.3,Math.max(0,g.clock-(this.at??g.clock)));this.was=q0;this.at=g.clock}const slow=this.slow;const fx=-camera.matrixWorld.elements[8],fz=-camera.matrixWorld.elements[10];const add=(id,x,h,z,y,color,power,wide,long=1)=>{const dx=x-C.x,dz=z-C.z,d=Math.hypot(dx,dz);if(d<2.5||d>95||dx*fx+dz*fz<d*.25)return;list.push({id,x,h,z,y,color,s:power/(1+d*.045),power,wide,long,d,dx,dz})};
  for(const v of g.vehicles){if(v.active===false||v.burnt||v.craft||!(v.occupied||v.traffic&&!v.wrecked))continue;const own=v.id===g.player.vehicle,p=own?g.player:v,s=Math.sin(p.yaw),c=Math.cos(p.yaw),car=v.type==='car',y=v.deck||0,brake=own?slow:Math.abs(v.speed||0)<.4,L=car?2.15:.85;
   for(const e of car?[-.62,.62]:[0])add(v.id+'r'+e,p.x-s*L+c*e,.78,p.z-c*L-s*e,y,'#ff2413',brake?1.95:.85,.30,brake?1.18:1);if(!own&&!rear)for(const e of car?[-.6,.6]:[0])if((C.x-p.x)*s+(C.z-p.z)*c>0)add(v.id+'f'+e,p.x+s*L+c*e,.72,p.z+c*L-s*e,y,'#ffe7bd',1.5,.36)}
  if(!rear)lamps?.slice(0,16).forEach((l,i)=>{if(l.y<9)add('l'+Math.round(l.x)+':'+Math.round(l.z),l.x,Math.max(2,l.y-G(l.x,l.z)),l.z,0,l.color||'#ffc27a',1.15,.75)});
  list.sort((a,b)=>b.s-a.s);let n=0;for(const q of list){if(n>=MAX)break;const eye=Math.max(.6,C.y-lift-G(C.x,C.z)-q.y),t=eye/(eye+q.h),x=C.x+q.dx*t,z=C.z+q.dz*t;if(!this.lies(q.id,x,z,q.y,q))continue;// The strip begins a little behind that point and lies mostly on the near side of it.
   const len=Math.min(9,1.1+q.d*.075+q.h*.35)*1.3*q.long,o=this.o,k=-.27*len/Math.max(.1,q.d),X=x+q.dx*k,Z=z+q.dz*k;o.position.set(X,(q.y||G(X,Z))+.035,Z);o.rotation.set(0,Math.atan2(q.dx,q.dz),0);o.scale.set(q.wide*2.9*(1+q.d*.012),1,len);o.updateMatrix();m.setMatrixAt(n,o.matrix);m.setColorAt(n++,this.c.set(q.color).multiplyScalar(Math.min(1.5,q.s)*.8))}
  m.count=n;m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
}
