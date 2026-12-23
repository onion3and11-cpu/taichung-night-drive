import * as T from '../three.module.js';
const $=id=>document.getElementById(id);
export class DebugView{
 constructor(scene,game,world,cameraControl,renderer,loop){Object.assign(this,{scene,game,world,cameraControl,renderer,loop});this.enabled=false;this.timer=0;this.layers=new Map();this.disposers=[];
  for(const control of document.querySelectorAll('[data-layer]')){const change=()=>this.setLayer(control.dataset.layer,control.checked);control.addEventListener('change',change);this.disposers.push(()=>control.removeEventListener('change',change))}
  $('debugClose').onclick=()=>this.toggle(false);
 }
 toggle(value=!this.enabled){this.enabled=!!value;$('debugPanel').classList.toggle('hidden',!this.enabled);for(const layer of this.layers.values())layer.object.visible=this.enabled&&layer.enabled;this.timer=0}
 build(kind){const vertices=[],line=(a,b)=>vertices.push(a.x,a.y??.22,a.z,b.x,b.y??.22,b.z),rectangle=(x,z,w,d,y=.22)=>{const a={x:x-w/2,z:z-d/2,y},b={x:x+w/2,z:z-d/2,y},c={x:x+w/2,z:z+d/2,y},e={x:x-w/2,z:z+d/2,y};line(a,b);line(b,c);line(c,e);line(e,a)};
  if(kind==='collision')for(const b of this.world.boxes){const bottom=b.y||0,top=bottom+(b.h||1);rectangle(b.x,b.z,b.w,b.d,bottom+.03);rectangle(b.x,b.z,b.w,b.d,top);for(const sx of [-1,1])for(const sz of [-1,1])line({x:b.x+sx*b.w/2,z:b.z+sz*b.d/2,y:bottom},{x:b.x+sx*b.w/2,z:b.z+sz*b.d/2,y:top})}
  if(kind==='road'){for(const e of this.world.roads.graph.edges)line(this.world.roads.graph.nodes[e.a],this.world.roads.graph.nodes[e.b]);for(const n of this.world.roads.graph.nodes)rectangle(n.x,n.z,1.1,1.1)}
  if(kind==='traffic')for(const l of this.world.roads.graph.lanes){line(l.start,l.end);rectangle(l.start.x,l.start.z,.8,.8);rectangle(l.end.x,l.end.z,.5,.5)}
  if(kind==='npc'){const nodes=this.game.pedestrianManager?.nodes||[],byId=new Map(nodes.map(n=>[n.id,n]));for(const n of nodes){rectangle(n.x,n.z,.45,.45);for(const link of n.links){const to=byId.get(link.to);if(to)line(n,to)}}}
  if(kind==='chunks')for(const chunk of this.world.layout.chunks.values())rectangle(chunk.x,chunk.z,64,64,.4);
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));const material=new T.LineBasicMaterial({color:{collision:'#f4b68b',road:'#ebd77e',traffic:'#a8d4ed',npc:'#a0dbab',chunks:'#c4b6e0'}[kind]||'#ffffff',depthTest:false,transparent:true,opacity:.76});const object=new T.LineSegments(geometry,material);object.renderOrder=100;object.name='Debug '+kind;this.scene.add(object);return{object,enabled:false};
 }
 setLayer(kind,enabled){if(!['collision','road','traffic','npc','chunks'].includes(kind))return;let layer=this.layers.get(kind);if(!layer&&enabled){layer=this.build(kind);this.layers.set(kind,layer)}if(layer){layer.enabled=!!enabled;layer.object.visible=this.enabled&&layer.enabled}}
 update(dt){if(!this.enabled)return;this.timer-=dt;if(this.timer>0)return;this.timer=.2;const p=this.game.player,c=this.cameraControl,info=this.renderer.info,zone=this.game.zoneAt(p.x,p.z),zones=new Set([...this.world.loaded.keys()].map(id=>{const v=this.world.layout.chunks.get(id);return this.game.zoneAt(v.x,v.z).id}));
  const values={fps:Math.round(this.loop.fps),calls:info?.render?.calls??'—',triangles:info?.render?.triangles?.toLocaleString()??'—',npc:this.game.entities.filter(e=>e.active!==false).length,vehicles:this.game.vehicles.filter(v=>v.active!==false).length,zones:zones.size+' / '+this.world.loaded.size+' chunks',position:[p.x,p.height,p.z].map(n=>n.toFixed(1)).join(' / '),zone:zone.name,camera:(c.obstructed?'避障':'跟隨')+' · '+c.boom.toFixed(2)+' m',memory:(info?.memory?.geometries??'—')+' geometry / '+(info?.memory?.textures??'—')+' textures'};
  for(const [key,value]of Object.entries(values))$('debug-'+key).textContent=String(value);
 }
 dispose(){for(const fn of this.disposers)fn();this.disposers=[];for(const {object}of this.layers.values()){object.geometry.dispose();object.material.dispose();object.removeFromParent()}this.layers.clear();$('debugClose').onclick=null}
}
