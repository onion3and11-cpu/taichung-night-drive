import * as T from '../three.module.js';
import {Builder} from '../world/Geometry.mjs';
import {RAMPS,TRAPS,signPost} from './Extras.mjs';
import {touch} from '../art/PeoplePool.mjs';
import {WORKSHOPS} from '../data/workshops.mjs';
import {boards} from '../world/Venues.mjs';
import {LOTS} from '../data/depots.mjs';

// Ramps, roadside cameras and cake boxes. Everything static is built once.
const tri=(p,a,b,c)=>p.push(...a,...b,...c),quad=(p,a,b,c,d)=>{tri(p,a,b,c);tri(p,a,c,d)},made=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();return g};
function rampShapes(r){const w=r.w/2,l=r.l/2,h=r.h,deck=[],frame=[],mark=[],y=z=>(z+l)/(2*l)*h;
 quad(deck,[-w,0,-l],[-w,h,l],[w,h,l],[w,0,-l]);quad(deck,[-w,h-.07,l],[w,h-.07,l],[w,h,l],[-w,h,l]);
 // Boarded up behind and at the sides, from the same numbers the car is stopped by, so that what looks shut is shut.
 const wall=[],sign=[],flat=[];quad(wall,[-w,0,l],[w,0,l],[w,h,l],[-w,h,l]);for(const s of[-1,1]){const x=s*(w-.02),a=[x,0,-l],b=[x,0,l],c=[x,h-.03,l];s>0?tri(wall,a,c,b):tri(wall,a,b,c)}
 // No way in from behind: a white board with red bands at both ends and a red cross in the middle, lit. Nothing on it points up the ramp, and its red is not the yellow of the front.
 const plate=[];{const z0=l+.018,z=l+.026,y0=.10,y1=h-.10,m=.74;quad(plate,[-w+.05,y0,z0],[w-.05,y0,z0],[w-.05,y1,z0],[-w+.05,y1,z0]);
  const n=8,H=y1-y0;for(const s of[-1,1]){const lo=s<0?-w+.05:m,hi=s<0?-m:w-.05,cl=v=>Math.max(lo,Math.min(hi,v));for(let k=-4;k<9;k++)for(let i=0;i<n;i++){const a=y0+H*i/n,b=y0+H*(i+1)/n,f=t=>s*(m+.05+k*.62-(t-y0)*.8),x0=f(a),x1=f(b),A=cl(Math.min(x0,x0+s*.31)),B=cl(Math.max(x0,x0+s*.31)),C=cl(Math.max(x1,x1+s*.31)),D=cl(Math.min(x1,x1+s*.31));if(B-A>.01||C-D>.01)quad(sign,[A,a,z],[B,a,z],[C,b,z],[D,b,z])}}
  const e=.17,X=.54,a=y0+.10,b=y1-.10;quad(sign,[-X-e,a,z],[-X+e,a,z],[X+e,b,z],[X-e,b,z]);quad(sign,[X-e,a,z+.004],[X+e,a,z+.004],[-X+e,b,z+.004],[-X-e,b,z+.004])}
 // Paint on the road before the back: two arrows that part to the sides.
 for(const s of[-1,1])for(const z of[l+15,l+30]){const q=(x,d)=>[s*x,.012,z+d],a=[q(.35,-.2),q(.35,.2),q(1.25,.2),q(1.25,-.2)],b=[q(1.2,-.62),q(1.2,.62),q(2.0,0)];s>0?(quad(flat,a[0],a[1],a[2],a[3]),tri(flat,b[0],b[1],b[2])):(quad(flat,a[3],a[2],a[1],a[0]),tri(flat,b[2],b[1],b[0]))}
 // Timber posts in front of the boards, so it reads as something somebody built overnight.
 for(const s of [-1,1]){const x=s*(w-.06),b=(z0,z1,y0,y1)=>{for(const o of [-.05,.05]){const q=x+o;const a=[[q,y0,z0],[q,y0,z1],[q,y1,z1],[q,y1,z0]];o*1>0?quad(frame,a[0],a[3],a[2],a[1]):quad(frame,...a)}quad(frame,[x-.05,y0,z1],[x+.05,y0,z1],[x+.05,y1,z1],[x-.05,y1,z1]);quad(frame,[x+.05,y0,z0],[x-.05,y0,z0],[x-.05,y1,z0],[x+.05,y1,z0])};for(const z of [-l*.35,.1*l,.55*l,l-.08])b(z-.07,z+.07,0,y(z)-.02);tri(frame,[x,y(-l*.35)-.02,-l*.35],[x,y(l)-.24,l-.1],[x,y(l)-.02,l-.1]);tri(frame,[x,y(-l*.35)-.02,-l*.35],[x,y(l)-.02,l-.1],[x,y(l)-.24,l-.1])}
 for(let k=0;k<4;k++){const z=-l*.62+k*l*.40;for(const s of [-1,1]){const p=(x,dz)=>[x,y(z+dz)+.018,z+dz];s>0?quad(mark,p(0,.34),p(0,.72),p(w*.62,.10),p(w*.62,-.28)):quad(mark,p(-w*.62,-.28),p(-w*.62,.10),p(0,.72),p(0,.34))}}
 return{deck:made(deck),frame:made(frame),mark:made(mark),wall:made(wall),sign:made(sign),plate:made(plate),flat:made(flat)}}
export class ExtrasView{
 constructor(scene,assets,game,put){this.game=game;this.put=put;const g=assets.geometries;if(!g.rampDeck){const s=rampShapes(RAMPS[0]);g.rampDeck=s.deck;g.rampFrame=s.frame;g.rampMark=s.mark;g.rampWall=s.wall;g.rampSign=s.sign;g.rampPlate=s.plate;g.rampFlat=s.flat}
  const b=new Builder(assets),y=(p)=>game.groundAt?.(p.x,p.z)||-.02;for(const r of RAMPS){const h=y(r)+.005;b.part('rampDeck',r.x,h,r.z,1,1,1,'#a9a79b','metal',r.yaw);b.part('rampFrame',r.x,h,r.z,1,1,1,'#8a6a45','plaster',r.yaw);b.part('rampMark',r.x,h,r.z,1,1,1,'#ffb42e','glow',r.yaw);b.part('rampWall',r.x,h,r.z,1,1,1,'#2a2422','plaster',r.yaw);b.part('rampPlate',r.x,h,r.z,1,1,1,'#b9b2a2','plaster',r.yaw);b.part('rampSign',r.x,h,r.z,1,1,1,'#a00a04','glow',r.yaw);if(r.id!=='r14')b.part('rampFlat',r.x,h+.012,r.z,1,1,1,'#ffb42e','glow',r.yaw);for(const e of[-1,1])b.sphere(r.x+Math.cos(r.yaw)*e*(r.w/2-.12)+Math.sin(r.yaw)*(r.l/2+.02),h+r.h+.10,r.z-Math.sin(r.yaw)*e*(r.w/2-.12)+Math.cos(r.yaw)*(r.l/2+.02),.2,.2,.2,'#ffb42e','glow');const s=Math.sin(r.yaw),c=Math.cos(r.yaw);for(const e of [-1,1])for(const z of [-r.l/2-1.1,r.l/2+.7]){const x=r.x+e*(r.w/2+.45)*c+z*s,q=r.z-e*(r.w/2+.45)*s+z*c;b.part('cone',x,h+.40,q,.36,.76,.36,'#d8662f');b.box(x,h+.03,q,.5,.06,.5,'#2b3230');b.cylinder(x,h+.46,q,.23,.12,.23,'#f2ead6')}}
  for(const t of TRAPS){const h=y(t),s=Math.sin(t.yaw),c=Math.cos(t.yaw);b.cylinder(t.x,h+2.1,t.z,.15,4.2,.15,'#6c7a78','metal');b.box(t.x-s*.05,h+4.35,t.z-c*.05,.62,.74,.70,'#d9dcd2','metal',t.yaw);b.box(t.x-s*.42,h+4.42,t.z-c*.42,.34,.34,.05,'#0d1215','glass',t.yaw);b.box(t.x-s*.42,h+4.10,t.z-c*.42,.44,.12,.04,'#c8402f','glow',t.yaw);b.label('慢行',t.x-s*.10,h+3.1,t.z-c*.10,1.5,t.yaw+Math.PI,.5)}
  // The three in the park are there to be looked at: a board says so.
  {const l=LOTS.find(l=>l.display);if(l){const h=y(l),z0=l.z+6.4;b.cylinder(l.x-1.2,h+.8,z0,.09,1.6,.09,'#5d6a68','metal');b.cylinder(l.x+1.2,h+.8,z0,.09,1.6,.09,'#5d6a68','metal');b.box(l.x,h+1.65,z0,2.9,.86,.12,'#24493d','metal',0);for(const e of[0,Math.PI])b.label('軍車展示',l.x+Math.sin(e)*.08,h+1.65,z0+Math.cos(e)*.08,2.6,e,.65)}}
  // A lit board at the kerb before every workshop; the first one has its own shop front.
  for(const w of WORKSHOPS){const h=y(w),s=Math.sin(w.yaw),c=Math.cos(w.yaw),{x,z}=signPost(w);b.cylinder(x,h+1.5,z,.12,3,.12,'#5d6a68','metal');b.box(x,h+3.05,z,1.9,.72,.14,'#173338','metal',w.yaw);for(const e of[0,Math.PI])b.label('改裝廠',x-Math.sin(w.yaw+e)*-.09,h+3.05,z-Math.cos(w.yaw+e)*-.09,1.7,w.yaw+e,.56);b.box(x,h+2.62,z,1.9,.07,.16,'#8fd3c6','glow',w.yaw)}
  boards(b,(x,z)=>game.groundAt?.(x,z)??0);
  this.group=b.finish();this.group.name='Side activities';scene.add(this.group);
  this.boxes=new T.InstancedMesh(new T.BoxGeometry(.44,.13,.44),new T.MeshStandardMaterial({color:'#c8402f',roughness:.55,emissive:'#7a2014',emissiveIntensity:.5}),30);this.cakes=new T.InstancedMesh(new T.CylinderGeometry(.17,.18,.06,20),new T.MeshStandardMaterial({color:'#f0b65a',roughness:.6,emissive:'#c87a1e',emissiveIntensity:.75}),30);for(const m of [this.boxes,this.cakes]){m.frustumCulled=false;m.count=0;scene.add(m)}this.o=new T.Object3D()}
 dispose(){this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.ownedGeometry)o.geometry.dispose()});this.group.removeFromParent();for(const m of [this.boxes,this.cakes]){m.geometry.dispose();m.material.dispose();m.dispose();m.removeFromParent()}}
 update(camera,p,view){const g=this.game,x=g.street?.extras,here=g.region?.id==='central';this.group.visible=here;this.boxes.count=this.cakes.count=0;if(!x||!here){this.boxes.visible=this.cakes.visible=false;return}const o=this.o;
  for(const c of x.cakes){if(x.got.has(c.id)||Math.abs(c.x-p.x)>110||Math.abs(c.z-p.z)>110)continue;const y=(g.groundAt?.(c.x,c.z)||0)+.62+Math.sin(g.clock*2+c.x)*.07;o.position.set(c.x,y,c.z);o.rotation.set(0,g.clock*1.3,0);o.updateMatrix();this.boxes.setMatrixAt(this.boxes.count++,o.matrix);o.position.y+=.10;o.updateMatrix();this.cakes.setMatrixAt(this.cakes.count++,o.matrix);view.put(view.halos,c.x,y+.1,c.z,1.9,1.9,1.9,0,'#6b4a1c',camera.quaternion)}
  this.boxes.visible=this.cakes.visible=this.boxes.count>0;if(this.boxes.count){touch(this.boxes.instanceMatrix,this.boxes.count);touch(this.cakes.instanceMatrix,this.cakes.count)}
  if(x.flash>0){const t=TRAPS.reduce((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?a:b),k=x.flash/.35;view.put(view.halos,t.x-Math.sin(t.yaw)*.6,4.4,t.z-Math.cos(t.yaw)*.6,16*k,16*k,1,0,'#ffffff',camera.quaternion);view.put(view.pools,t.x-Math.sin(t.yaw)*8,.08,t.z-Math.cos(t.yaw)*8,34,1,34,0,'#ffffff')}}
}
