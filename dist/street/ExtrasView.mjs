import * as T from '../three.module.js';
import {Builder} from '../world/Geometry.mjs';
import {RAMPS,TRAPS} from './Extras.mjs';
import {touch} from '../art/PeoplePool.mjs';

// Ramps, roadside cameras and cake boxes. Everything static is built once.
const tri=(p,a,b,c)=>p.push(...a,...b,...c),quad=(p,a,b,c,d)=>{tri(p,a,b,c);tri(p,a,c,d)},made=p=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();return g};
function rampShapes(r){const w=r.w/2,l=r.l/2,h=r.h,deck=[],frame=[],mark=[],y=z=>(z+l)/(2*l)*h;
 quad(deck,[-w,0,-l],[-w,h,l],[w,h,l],[w,0,-l]);quad(deck,[-w,h-.07,l],[w,h-.07,l],[w,h,l],[-w,h,l]);
 // Timber sides, open underneath, so it reads as something somebody built overnight.
 for(const s of [-1,1]){const x=s*(w-.06),b=(z0,z1,y0,y1)=>{for(const o of [-.05,.05]){const q=x+o;const a=[[q,y0,z0],[q,y0,z1],[q,y1,z1],[q,y1,z0]];o*1>0?quad(frame,a[0],a[3],a[2],a[1]):quad(frame,...a)}quad(frame,[x-.05,y0,z1],[x+.05,y0,z1],[x+.05,y1,z1],[x-.05,y1,z1]);quad(frame,[x+.05,y0,z0],[x-.05,y0,z0],[x-.05,y1,z0],[x+.05,y1,z0])};for(const z of [-l*.35,.1*l,.55*l,l-.08])b(z-.07,z+.07,0,y(z)-.02);tri(frame,[x,y(-l*.35)-.02,-l*.35],[x,y(l)-.24,l-.1],[x,y(l)-.02,l-.1]);tri(frame,[x,y(-l*.35)-.02,-l*.35],[x,y(l)-.02,l-.1],[x,y(l)-.24,l-.1])}
 for(let k=0;k<4;k++){const z=-l*.62+k*l*.40;for(const s of [-1,1]){const p=(x,dz)=>[x,y(z+dz)+.018,z+dz];s>0?quad(mark,p(0,.34),p(0,.72),p(w*.62,.10),p(w*.62,-.28)):quad(mark,p(-w*.62,-.28),p(-w*.62,.10),p(0,.72),p(0,.34))}}
 return{deck:made(deck),frame:made(frame),mark:made(mark)}}
export class ExtrasView{
 constructor(scene,assets,game,put){this.game=game;this.put=put;const g=assets.geometries;if(!g.rampDeck){const s=rampShapes(RAMPS[0]);g.rampDeck=s.deck;g.rampFrame=s.frame;g.rampMark=s.mark}
  const b=new Builder(assets),y=(p)=>game.groundAt?.(p.x,p.z)||-.02;for(const r of RAMPS){const h=y(r)+.005;b.part('rampDeck',r.x,h,r.z,1,1,1,'#a9a79b','metal',r.yaw);b.part('rampFrame',r.x,h,r.z,1,1,1,'#8a6a45','plaster',r.yaw);b.part('rampMark',r.x,h,r.z,1,1,1,'#ffb42e','glow',r.yaw);const s=Math.sin(r.yaw),c=Math.cos(r.yaw);for(const e of [-1,1])for(const z of [-r.l/2-1.1,r.l/2+.7]){const x=r.x+e*(r.w/2+.45)*c+z*s,q=r.z-e*(r.w/2+.45)*s+z*c;b.part('cone',x,h+.40,q,.36,.76,.36,'#d8662f');b.box(x,h+.03,q,.5,.06,.5,'#2b3230');b.cylinder(x,h+.46,q,.23,.12,.23,'#f2ead6')}}
  for(const t of TRAPS){const h=y(t),s=Math.sin(t.yaw),c=Math.cos(t.yaw);b.cylinder(t.x,h+2.1,t.z,.15,4.2,.15,'#6c7a78','metal');b.box(t.x-s*.05,h+4.35,t.z-c*.05,.62,.74,.70,'#d9dcd2','metal',t.yaw);b.box(t.x-s*.42,h+4.42,t.z-c*.42,.34,.34,.05,'#0d1215','glass',t.yaw);b.box(t.x-s*.42,h+4.10,t.z-c*.42,.44,.12,.04,'#c8402f','glow',t.yaw);b.label('慢行',t.x-s*.10,h+3.1,t.z-c*.10,1.5,t.yaw+Math.PI,.5)}
  this.group=b.finish();this.group.name='Side activities';scene.add(this.group);
  this.boxes=new T.InstancedMesh(new T.BoxGeometry(.44,.13,.44),new T.MeshStandardMaterial({color:'#c8402f',roughness:.55,emissive:'#7a2014',emissiveIntensity:.5}),30);this.cakes=new T.InstancedMesh(new T.CylinderGeometry(.17,.18,.06,20),new T.MeshStandardMaterial({color:'#f0b65a',roughness:.6,emissive:'#c87a1e',emissiveIntensity:.75}),30);for(const m of [this.boxes,this.cakes]){m.frustumCulled=false;m.count=0;scene.add(m)}this.o=new T.Object3D()}
 dispose(){this.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.userData.ownedGeometry)o.geometry.dispose()});this.group.removeFromParent();for(const m of [this.boxes,this.cakes]){m.geometry.dispose();m.material.dispose();m.dispose();m.removeFromParent()}}
 update(camera,p,view){const g=this.game,x=g.street?.extras,here=g.region?.id==='central';this.group.visible=here;this.boxes.count=this.cakes.count=0;if(!x||!here){this.boxes.visible=this.cakes.visible=false;return}const o=this.o;
  for(const c of x.cakes){if(x.got.has(c.id)||Math.abs(c.x-p.x)>110||Math.abs(c.z-p.z)>110)continue;const y=(g.groundAt?.(c.x,c.z)||0)+.62+Math.sin(g.clock*2+c.x)*.07;o.position.set(c.x,y,c.z);o.rotation.set(0,g.clock*1.3,0);o.updateMatrix();this.boxes.setMatrixAt(this.boxes.count++,o.matrix);o.position.y+=.10;o.updateMatrix();this.cakes.setMatrixAt(this.cakes.count++,o.matrix);view.put(view.halos,c.x,y+.1,c.z,1.9,1.9,1.9,0,'#6b4a1c',camera.quaternion)}
  this.boxes.visible=this.cakes.visible=this.boxes.count>0;if(this.boxes.count){touch(this.boxes.instanceMatrix,this.boxes.count);touch(this.cakes.instanceMatrix,this.cakes.count)}
  if(x.flash>0){const t=TRAPS.reduce((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)<Math.hypot(b.x-p.x,b.z-p.z)?a:b),k=x.flash/.35;view.put(view.halos,t.x-Math.sin(t.yaw)*.6,4.4,t.z-Math.cos(t.yaw)*.6,16*k,16*k,1,0,'#ffffff',camera.quaternion);view.put(view.pools,t.x-Math.sin(t.yaw)*8,.08,t.z-Math.cos(t.yaw)*8,34,1,34,0,'#ffffff')}}
}
