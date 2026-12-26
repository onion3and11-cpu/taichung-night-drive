import * as T from '../three.module.js';
// Draws loose street furniture and hides the piece it came from.
const flat=new T.Matrix4().makeScale(0,0,0);
export class DebrisView{
 constructor(scene,game,effects){this.scene=scene;this.game=game;this.effects=effects;this.group=new T.Group();this.group.name='Effects debris';scene.add(this.group);this.live=new Map();this.m=new T.Matrix4();this.o=new T.Matrix4();this.q=new T.Matrix4();this.t=0}
 make(d){const parts=[],p=d.prop,base=new T.Matrix4().makeRotationY(p.yaw||0).setPosition(p.x,this.game.groundAt?.(p.x,p.z)||0,p.z).invert();for(const[mesh,i,color]of p.inst||[]){mesh.getMatrixAt(i,this.m);if(this.m.elements[0]===0&&this.m.elements[5]===0)continue;const local=base.clone().multiply(this.m),one=new T.InstancedMesh(mesh.geometry,mesh.material,1);one.setMatrixAt(0,new T.Matrix4());if(mesh.instanceColor)one.setColorAt(0,new T.Color(color));one.castShadow=mesh.castShadow;one.receiveShadow=true;one.frustumCulled=false;one.matrixAutoUpdate=false;this.group.add(one);parts.push({one,local});mesh.setMatrixAt(i,flat);mesh.instanceMatrix.needsUpdate=true}
  return parts}
 // A scooter that has been taken leaves an empty place in the row.
 hide(p){for(const[mesh,i]of p.inst||[]){mesh.setMatrixAt(i,flat);mesh.instanceMatrix.needsUpdate=true}}
 update(dt){const s=this.game.street?.debris;if(!s)return;const K=this.game.street.kerb;if(K?.hidden.length)for(const p of K.hidden.splice(0))this.hide(p);const seen=new Set();for(const d of s.list){seen.add(d.id);let v=this.live.get(d.id);if(!v)this.live.set(d.id,v=this.make(d));const y=(this.game.groundAt?.(d.x,d.z)||0)+d.y;
   // Turn about the horizontal axis across the way it was hit.
   this.o.makeRotationY(d.axis);this.q.makeRotationX(d.tilt);this.o.multiply(this.q);this.q.makeRotationY(d.yaw-d.axis);this.o.multiply(this.q);this.o.setPosition(d.x,y,d.z);for(const{one,local}of v)one.matrix.multiplyMatrices(this.o,local)}
  for(const[id,v]of this.live)if(!seen.has(id)){for(const{one}of v){one.dispose();one.removeFromParent()}this.live.delete(id)}
  // Anything that was rebuilt or put back.
  this.t-=dt;if(this.t<=0&&s.jets.length&&this.effects?.p){this.t=.028;const p=this.effects.p,R=()=>Math.random()-.5;for(const j of s.jets){if(Math.hypot(j.x-this.game.player.x,j.z-this.game.player.z)>90)continue;const k=Math.min(1,j.left/5);for(let n=0;n<2;n++)p.emit(3,j.x+R()*.12,.35,j.z+R()*.12,{vx:R()*1.5,vz:R()*1.5,vy:(8.5+Math.random()*1.6)*k,life:1.5,size:.16,grow:.75,alpha:.5,color:[.80,.88,.92],drag:.25,g:9.6,floor:.05})}}}
 dispose(){for(const v of this.live.values())for(const{one}of v)one.dispose();this.group.removeFromParent()}
}
