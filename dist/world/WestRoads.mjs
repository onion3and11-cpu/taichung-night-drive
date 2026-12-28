import * as T from '../three.module.js';
import {WEST_PATHS,WEST_ROADS,WEST_BOUNDS,PADS,lift,pathAt,onPad,PIER,SHORE,SEA,beach} from '../data/west.mjs';
import {Builder} from './Geometry.mjs';
import {groundHeight} from './StreetDesign.mjs';
import {TURBINES} from './WestLayout.mjs';

// Structures over water stay level, so they do not follow the land beneath them.
const still=new Map();
export function level(group){group.traverse(o=>{if(!o.isMesh)return;let m=still.get(o.material);if(!m){m=o.material.clone();m.onBeforeCompile=o.material.onBeforeCompile;const key=o.material.customProgramCacheKey();m.customProgramCacheKey=()=>key+'-flat';m.defines={...m.defines,NO_LIFT:''};still.set(o.material,m)}o.material=m;o.castShadow=false});return group}
const TILE=320;
// Triangles sorted into square tiles, so that only what is near is drawn.
export class Strips{constructor(){this.tiles=new Map()}at(x,z){const k=Math.floor(x/TILE)+':'+Math.floor(z/TILE);let t=this.tiles.get(k);if(!t)this.tiles.set(k,t={p:[],n:[],l:[]});return t}
 quad(a,b,c,d,lane=null){const t=this.at((a[0]+c[0])/2,(a[2]+c[2])/2);t.p.push(...a,...b,...c,...a,...c,...d);
  // Where across the road each corner lies, for the worn tracks: near side for a and d, far side for b and c.
  const[u,v,w]=lane||[0,0,0];t.l.push(u,w,v,w,v,w,u,w,v,w,u,w)}
 finish(group,material,shadow=true){for(const [k,t]of this.tiles){const g=new T.BufferGeometry(),n=t.p.length/3;g.setAttribute('position',new T.Float32BufferAttribute(t.p,3));const no=new Float32Array(n*3);for(let i=0;i<n;i++)no[i*3+1]=1;g.setAttribute('normal',new T.BufferAttribute(no,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));if(t.l.some(v=>v))g.setAttribute('lane',new T.Float32BufferAttribute(t.l,2));g.computeBoundingSphere();const m=new T.Mesh(g,material);m.receiveShadow=shadow;m.userData.ownedGeometry=true;m.userData.tile=k.split(':').map(v=>(Number(v)+.5)*TILE);group.add(m)}}}
// Points every few metres along a curve, with the sideways direction at each.
export function stations(r,step=6){const out=[];let run=0;const P=r.points,dir=i=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;return[(b.x-a.x)/l,(b.z-a.z)/l]};
 for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.round(l/step)),A=dir(i),B=dir(i+1);for(let k=0;k<n;k++){const f=k/n,ux=A[0]+(B[0]-A[0])*f,uz=A[1]+(B[1]-A[1])*f,q=Math.hypot(ux,uz);out.push({x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,ux:ux/q,uz:uz/q,s:run+l*f})}run+=l}
 const e=dir(P.length-1);out.push({...P.at(-1),ux:e[0],uz:e[1],s:run});return out}
const at=(q,o)=>[q.x-q.uz*o,q.z+q.ux*o];
import {WAVE} from './Terrain.mjs';export {WAVE};
export function buildWestRoads(assets){const group=new T.Group();group.name='West';const road=new Strips(),stone=new Strips(),yellow=new Strips(),white=new Strips(),b=new Builder(assets),far=[];
 const y=(x,z,base)=>groundHeight(x,z,WEST_ROADS)>.1?base+.142:base;
 for(const r of WEST_PATHS){const S=stations(r),w=r.width/2,line=(out,o,t,from=0,to=1e9)=>{for(let i=1;i<S.length;i++){const p=S[i-1],q=S[i];if(q.s<=from||p.s>=to)continue;const a=at(p,o-t/2),e=at(q,o-t/2),c=at(q,o+t/2),d=at(p,o+t/2),h=.0125;out.quad([a[0],y(...a,h),a[1]],[d[0],y(...d,h),d[1]],[c[0],y(...c,h),c[1]],[e[0],y(...e,h),e[1]])}},L=r.length;
  for(let i=1;i<S.length;i++)for(const [o0,o1,out,h]of[[-w,0,road,.005],[0,w,road,.005],[-w-1.5,-w,stone,-.03],[w,w+1.5,stone,-.03]]){const p=S[i-1],q=S[i],a=at(p,o0),e=at(q,o0),c=at(q,o1),d=at(p,o1),k=(v,H)=>[v[0],y(...v,H),v[1]],slope=out===stone;out.quad(k(a,slope&&o0<0?-.17:h),k(d,slope&&o0>0?-.17:h),k(c,slope&&o0>0?-.17:h),k(e,slope&&o0<0?-.17:h),out===road?[o0,o1,w]:null)}
  for(const s of [-1,1]){line(yellow,s*.16,.1,14,L-14);line(white,s*(w-.45),.13,10,L-10)}
  if(r.lanes>2)for(let i=0;i<S.length-1;i+=2)for(const s of [-1,1]){const p=S[i],q=S[i+1];if(p.s<16||q.s>L-16)continue;const m={x:(p.x+q.x)/2,z:(p.z+q.z)/2,ux:p.ux,uz:p.uz},a=at(p,s*w*.5-.06),d=at(p,s*w*.5+.06),e=at(m,s*w*.5-.06),c=at(m,s*w*.5+.06);white.quad([a[0],.0125,a[1]],[d[0],.0125,d[1]],[c[0],.0125,c[1]],[e[0],.0125,e[1]])}
  // Rails, reflector posts and chevrons on the tight bends.
  for(let i=1;i<S.length-1;i++){const q=S[i],prev=S[i-1],yaw=Math.atan2(q.ux,q.uz),next=S[i+1],turn=next.ux*prev.uz-next.uz*prev.ux,hard=Math.abs(turn)>.11;
   for(const s of [-1,1]){const o=s*(w+.7),[x,z]=at(q,o);if(q.s<24||q.s>L-24||pathAt(x,z,.2)&&pathAt(x,z,.2).road!==r||groundHeight(x,z,WEST_ROADS)>-.1)continue;const len=Math.hypot(next.x-q.x,next.z-q.z)+.3,[X,Z]=at({x:(q.x+next.x)/2,z:(q.z+next.z)/2,ux:q.ux,uz:q.uz},o),outer=turn*s<0;
    if(r.rail||hard&&outer){b.box(X,.62,Z,.07,.30,len,'#b9c0bb','metal',yaw);b.box(x,.36,z,.12,.9,.14,'#8b9590','metal',yaw)}else if(i%4===0){b.box(x,.36,z,.11,.86,.11,'#e8e4d8','solid',yaw);b.box(x,.68,z,.13,.12,.13,'#ff8a5c','glow',yaw)}
    if(hard&&outer&&i%2===0){const[cx,cz]=at(q,s*(w+1.3));b.cylinder(cx,.8,cz,.07,1.6,.07,'#6c7a78','metal');b.box(cx,1.55,cz,.62,.62,.05,'#e9c22f','solid',yaw);b.box(cx,1.55,cz,.16,.46,.07,'#22282b','solid',yaw)}}}
  for(const q of S)if(Math.round(q.s/6)%6===0)far.push({x:q.x-q.uz*(w+1),z:q.z+q.ux*(w+1)});
  // Overhead signs where a curve leaves the town.
  if(r.rail)for(const q of[S[5],S.at(-6)]){const yaw=Math.atan2(q.ux,q.uz),end=q===S[5];for(const s of [-1,1]){const[x,z]=at(q,s*(w+1.6));b.cylinder(x,3.3,z,.28,6.9,.28,'#7c8a86','metal')}b.box(q.x,6.7,q.z,r.width+3.4,.24,.3,'#7c8a86','metal',yaw);b.label(end?'往臺中港':'往臺中市區',...[q.x,5.8,q.z],8,yaw+Math.PI,1.7);b.label(r.name,q.x,5.8,q.z+.02,8,yaw,1.7)}}
 for(const p of PADS)if(p.kind!=='pier'){const n=Math.ceil(p.w/12),m=Math.ceil(p.d/12),out=p.kind==='asphalt'?road:stone;for(let i=0;i<n;i++)for(let j=0;j<m;j++){const x0=p.x-p.w/2+p.w*i/n,x1=x0+p.w/n,z0=p.z-p.d/2+p.d*j/m,z1=z0+p.d/m,h=p.kind==='asphalt'?.002:-.004;out.quad([x0,h,z0],[x0,h,z1],[x1,h,z1],[x1,h,z0])}}
 // Runway paint and edge lights.
 {const p=PADS[0];for(let z=p.z-p.d/2+44;z<p.z+p.d/2-40;z+=30)white.quad([p.x-.5,.01,z],[p.x-.5,.01,z+16],[p.x+.5,.01,z+16],[p.x+.5,.01,z]);for(const e of [-1,1])for(let k=-4;k<=4;k++)if(k){const x=p.x+k*4.2,z=p.z+e*(p.d/2-18);white.quad([x-1,.01,z-11],[x-1,.01,z+11],[x+1,.01,z+11],[x+1,.01,z-11])}for(let z=p.z-p.d/2;z<=p.z+p.d/2;z+=30)for(const s of [-1,1]){b.box(p.x+s*(p.w/2+.8),.16,z,.3,.3,.3,'#ffe9b8','glow');far.push({x:p.x+s*(p.w/2+.8),z,c:1})}for(const e of [-1,1])for(let k=-5;k<=5;k++)b.box(p.x+k*4,.16,p.z+e*(p.d/2+1.4),.3,.3,.3,e<0?'#4fe0a0':'#ff5a3c','glow');
  const h=PADS[1];for(let a=0;a<32;a++){const t=a/32*6.283,x=-3052+Math.cos(t)*8,z=-716+Math.sin(t)*8,X=-3052+Math.cos(t+.2)*8,Z=-716+Math.sin(t+.2)*8,k=1.06;yellow.quad([x,.01,z],[-3052+(x+3052)*k,.01,-716+(z+716)*k],[-3052+(X+3052)*k,.01,-716+(Z+716)*k],[X,.01,Z])}for(const[x,z,w,d]of[[-3054,-716,.8,6],[-3050,-716,.8,6],[-3052,-716,3.4,.8]])white.quad([x-w/2,.012,z-d/2],[x-w/2,.012,z+d/2],[x+w/2,.012,z+d/2],[x+w/2,.012,z-d/2])}
 // Piers: planks over the water, level all the way, so they do not follow the land.
 const pier=new Builder(assets);for(const p of PADS)if(p.kind==='pier')for(let x=p.x-p.w/2;x<p.x+p.w/2;x+=2){const h=PIER-1.6;pier.box(x+1,h-.09,p.z,1.94,.18,p.d,Math.round(x)%4?'#8a7257':'#7d674e','plaster');for(const s of [-1,1]){if(Math.round(x)%6===0)pier.box(x+1,h-1.2,p.z+s*(p.d/2-.2),.24,3.4,.24,'#5f4d3b','plaster');if(p.id==='boardwalk'){pier.box(x+1,h+.95,p.z+s*(p.d/2-.12),2,.08,.09,'#d8cfb8');if(Math.round(x)%4===0){pier.box(x+1,h+.5,p.z+s*(p.d/2-.12),.09,.95,.09,'#d8cfb8');if(Math.round(x)%12===0)pier.box(x+1,h+1.05,p.z+s*(p.d/2-.12),.18,.14,.18,'#ffd79a','glow')}}else if(Math.round(x)%12===0){pier.cylinder(x+1,h+.32,p.z+s*(p.d/2-.35),.3,.62,.3,'#4c5653','metal');pier.box(x+1,h+.66,p.z+s*(p.d/2-.35),.36,.08,.36,'#ffd79a','glow')}}}
 const flat=level(pier.finish());group.add(flat);
 road.finish(group,assets.roadMaterial);stone.finish(group,assets.material('#a7a499','stone'));yellow.finish(group,assets.material('#d6b367'));white.finish(group,assets.material('#e8dfc8'));
 const solid=b.finish();group.add(solid);const blades=turbines(assets,group);
 const tiles=[];group.traverse(o=>{if(o.userData.tile)tiles.push(o)});
 return{group,far,update(time,p,view,here){group.visible=p.x<-900&&p.x>-6900&&p.z>-3000&&p.z<2800;if(!group.visible)return;const R=view+260+(p.high||0)*4;for(const t of tiles)t.visible=Math.hypot(t.userData.tile[0]-p.x,t.userData.tile[1]-p.z)<R;blades(time)}}}
// Wind turbines at the shore. One set of blades each, turning slowly.
function turbines(assets,group){const white=assets.material('#e6e8e3','metal'),tower=new T.InstancedMesh(new T.CylinderGeometry(1.1,2.1,1,16),white,TURBINES.length),hub=new T.InstancedMesh(new T.CapsuleGeometry(1.5,5.4,6,12).rotateZ(Math.PI/2),white,TURBINES.length),shape=new T.Shape();shape.moveTo(-.5,0);shape.quadraticCurveTo(-1.6,6,-.9,11);shape.lineTo(-.1,31);shape.lineTo(.25,31);shape.lineTo(.8,4);shape.lineTo(.5,0);const blade=new T.ExtrudeGeometry(shape,{depth:.26,bevelEnabled:false}).translate(0,0,-.13).rotateY(Math.PI/2),rotor=new T.InstancedMesh(blade,white,TURBINES.length*3),o=new T.Object3D();
 TURBINES.forEach((t,i)=>{o.position.set(t.x,t.h/2,t.z);o.rotation.set(0,0,0);o.scale.set(1,t.h,1);o.updateMatrix();tower.setMatrixAt(i,o.matrix);o.position.set(t.x-1,t.h+.6,t.z);o.scale.set(1,1,1);o.updateMatrix();hub.setMatrixAt(i,o.matrix)});for(const m of [tower,hub,rotor]){m.castShadow=true;m.frustumCulled=false;m.userData.ownedGeometry=true;group.add(m)}
 return time=>{TURBINES.forEach((t,i)=>{for(let k=0;k<3;k++){o.position.set(t.x-4.6,t.h+.6,t.z);o.rotation.set(time*.85+t.phase+k*2.0944,0,0);o.scale.set(1,1,1);o.updateMatrix();rotor.setMatrixAt(i*3+k,o.matrix)}});rotor.instanceMatrix.needsUpdate=true}}
