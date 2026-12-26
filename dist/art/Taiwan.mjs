import * as T from '../three.module.js';
import {bytes,open} from './Unpack.mjs';
// The island's own Blender models. They come in a file of their own that is fetched after the game has started,
// so the first picture never waits for a train or a temple in another county.
let set=null,raw=null,wait=null;const asked=[];
export const islandReady=()=>!!set;
export function loadIsland(){return wait||=import('./taiwanData.mjs').then(m=>{set=m;for(const f of asked)f()}).catch(e=>{console.warn('Island models could not be loaded',e);wait=null;throw e})}
export const whenIsland=f=>{if(set)f();else asked.push(f)};
const parts=new Map();export const partsOf=name=>{if(!set)return[];if(!parts.size)for(const k of Object.keys(set.HEAD)){const[n,p]=k.split(':');(parts.get(n)||parts.set(n,[]).get(n)).push(p)}return parts.get(name)||[]};
const cache=new Map();
export function geometryOf(name,part){const k=name+':'+part;if(cache.has(k))return cache.get(k);raw||=bytes(set.DATA);const h=set.HEAD[k];if(!h)return null;const m=open(raw,h),g=new T.BufferGeometry(),f=new Uint8Array(h.n*2);for(let i=0;i<h.n;i++){f[i*2]=m.extra[0][i];f[i*2+1]=m.extra[1][i]}
 g.setAttribute('position',new T.BufferAttribute(m.pos,3));g.setAttribute('normal',new T.BufferAttribute(m.nor,3));g.setAttribute('color',new T.BufferAttribute(m.col,3));g.setAttribute('finish',new T.BufferAttribute(f,2,true));g.setIndex(new T.BufferAttribute(m.index,1));g.computeBoundingSphere();g.computeBoundingBox();cache.set(k,g);return g}
const KIND={body:'model',roof:'model',wall:'model',paint:'model:paint',glass:'glass',lamp:'glow',rear:'glow'},TINT={glass:'#7fa3ab',lamp:'#ffe9bd',rear:'#ff4a35'};
export const kindOf=part=>KIND[part]||'model',tintOf=(part,paint)=>part==='paint'?paint||'#ffffff':TINT[part]||'#ffffff';
// Stands a model in a static builder batch.
export function stand(b,name,x,y,z,yaw=0,s=1,paint='#ffffff',change=null){for(const part of partsOf(name)){const k='tw:'+(change?change.key:name)+':'+part;b.assets.geometries[k]||=change?change.cut(geometryOf(name,part)):geometryOf(name,part);b.part(k,x,y,z,s,s,s,tintOf(part,paint),kindOf(part),yaw)}}
// Many copies of one model, one draw per part. set(i,matrix,colour) then flush(count).
export class Fleet{constructor(assets,group,name,max,opts={}){this.name=name;this.max=max;this.opts=opts;this.assets=assets;this.group=group;this.parts=null;this.n=0}
 make(){if(!set)return false;this.parts=partsOf(this.name).map(part=>{const kind=kindOf(part),m=new T.InstancedMesh(geometryOf(this.name,part),this.assets.material(kind==='glow'?tintOf(part):part==='glass'?TINT.glass:'#ffffff',kind),this.max);m.frustumCulled=false;m.castShadow=kind!=='glow'&&part!=='glass'&&!this.opts.noShadow;m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);if(part==='paint')m.setColorAt(0,new T.Color('#ffffff'));this.group.add(m);return{m,part}});return true}
 begin(){this.n=0}
 add(matrix,paint){if(!this.parts&&!this.make()||this.n>=this.max)return;for(const{m,part}of this.parts){m.setMatrixAt(this.n,matrix);if(part==='paint'&&paint)m.setColorAt(this.n,paint)}this.n++}
 end(){if(this.parts)for(const{m}of this.parts){m.count=this.n;m.visible=this.n>0;if(this.n){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}}}
