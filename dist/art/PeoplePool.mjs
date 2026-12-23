import * as T from '../three.module.js';
import {part,finishOf,peopleMaterial,limbMaterial,limbDepth} from './Body.mjs';
// One instanced mesh per body part. Colours travel with each instance, so clothes never add draw calls.
const rgb=new Map(),tmp=new T.Color(),WHITE=[1,1,1];
export const paint=hex=>{if(!hex)return WHITE;let c=rgb.get(hex);if(!c){tmp.set(hex);c=[tmp.r,tmp.g,tmp.b];rgb.set(hex,c)}return c};
// Send only the part of a buffer that is in use; most batches hold a handful of people.
export const touch=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true};
export class PeoplePool{
 constructor(scene,cap=130){this.scene=scene;this.cap=cap;this.batches=new Map();this.looks=new Map();this.limbs=limbMaterial();this.depth=limbDepth();this.m=new T.Matrix4()}
 look(name){const f=finishOf(name),k=f.join();let m=this.looks.get(k);if(!m)this.looks.set(k,m=peopleMaterial(...f));return m}
 begin(){for(const b of this.batches.values())b.used=0}
 batch(name){let b=this.batches.get(name);if(b)return b;const src=part(name),limb=name.startsWith('arm')||name.startsWith('leg'),g=new T.BufferGeometry(),n=this.cap*(limb||name.startsWith('hand')||name.startsWith('shoe')?2:1);for(const[k,a]of Object.entries(src.attributes))g.setAttribute(k,a);if(src.index)g.setIndex(src.index);
  const buf={};for(const k of ['c1','c2','c3']){buf[k]=new T.InstancedBufferAttribute(new Float32Array(n*3),3);buf[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,buf[k])}if(limb){buf.style=new T.InstancedBufferAttribute(new Float32Array(n*4),4);buf.style.setUsage(T.DynamicDrawUsage);g.setAttribute('style',buf.style)}
  const mesh=new T.InstancedMesh(g,limb?this.limbs:this.look(name),n);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.castShadow=!/^(extra|hand)/.test(name);mesh.receiveShadow=true;if(limb)mesh.customDepthMaterial=this.depth;this.scene.add(mesh);b={mesh,buf,used:0,n};this.batches.set(name,b);return b}
 colours(b,i,c1,c2,c3){b.buf.c1.array.set(paint(c1),i*3);b.buf.c2.array.set(paint(c2),i*3);b.buf.c3.array.set(paint(c3),i*3)}
 add(name,world,c1,c2,c3){const b=this.batch(name);if(b.used>=b.n)return;b.mesh.setMatrixAt(b.used,world);this.colours(b,b.used++,c1,c2,c3)}
 limb(name,a,j,c,s,cut,loose,thick,sock,c1,c2,c3){const b=this.batch(name);if(b.used>=b.n)return;const i=b.used++,m=b.mesh.instanceMatrix.array,o=i*16;m[o]=a.x;m[o+1]=a.y;m[o+2]=a.z;m[o+3]=0;m[o+4]=j.x;m[o+5]=j.y;m[o+6]=j.z;m[o+7]=0;m[o+8]=c.x;m[o+9]=c.y;m[o+10]=c.z;m[o+11]=0;m[o+12]=s.x;m[o+13]=s.y;m[o+14]=s.z;m[o+15]=1;const q=b.buf.style.array;q[i*4]=cut;q[i*4+1]=loose;q[i*4+2]=thick;q[i*4+3]=sock;this.colours(b,i,c1,c2,c3)}
 end(){for(const b of this.batches.values()){b.mesh.count=b.used;b.mesh.visible=b.used>0;if(b.used){touch(b.mesh.instanceMatrix,b.used);for(const a of Object.values(b.buf))touch(a,b.used)}}}
}
