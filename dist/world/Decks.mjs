// Raised roads as pictures: asphalt on a concrete box, a parapet on each side, piers below.
import * as T from '../three.module.js';
import {RAISED,DECKS} from '../data/decks.mjs';
import {ROUTES,routeAt,railAt,LINES} from '../data/routes.mjs';
import {laneAt} from '../data/sights.mjs';
import {townAt} from '../data/regions.mjs';
import {GREATER_ROADS} from '../data/greater.mjs';
export const yAt=(r,s)=>{const S=r.s,n=S.length;if(!r.raised)return 0;let a=0,b=n-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}const f=Math.max(0,Math.min(1,(s-S[a])/Math.max(1e-6,S[b]-S[a])));return r.y[a]+(r.y[b]-r.y[a])*f};
const pointAt=(r,s)=>{const S=r.s,n=S.length;let a=0,b=n-1;while(b-a>1){const m=a+b>>1;S[m]<=s?a=m:b=m}const p=r.points[a],q=r.points[b],f=(s-S[a])/Math.max(1e-6,S[b]-S[a]),l=Math.hypot(q.x-p.x,q.z-p.z)||1;return{x:p.x+(q.x-p.x)*f,z:p.z+(q.z-p.z)*f,ux:(q.x-p.x)/l,uz:(q.z-p.z)/l,y:r.y[a]+(r.y[b]-r.y[a])*f}};
// Is there a road, a street or a track under this pier?
// A pier may not come down through the deck of a lower raised road either: `top` is where it ends.
function busy(r,x,z,pad,top=0){for(const o of ROUTES){if(o===r)continue;for(let i=1;i<o.points.length;i++){const a=o.points[i-1],b=o.points[i],m=o.width/2+pad;if(x<Math.min(a.x,b.x)-m||x>Math.max(a.x,b.x)+m||z<Math.min(a.z,b.z)-m||z>Math.max(a.z,b.z)+m||Math.min(o.y[i-1],o.y[i])>Math.max(4.4,top-.3))continue;const l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,t=Math.max(0,Math.min(l,(x-a.x)*ux+(z-a.z)*uz));if(Math.hypot(x-a.x-ux*t,z-a.z-uz*t)<m)return true}}
 if(laneAt(x,z,pad))return true;const t=townAt(x,z,6),roads=t?t.roads:x>-5350&&x<98&&z>-1150&&z<900?GREATER_ROADS:null;if(roads)for(const q of roads){const a=q.axis==='x'?x:z,o=(q.axis==='x'?z:x)-q.fixed;if(a<q.start-2||a>q.end+2||Math.abs(o)>q.width/2+pad+.6)continue;if(r.median&&Math.abs(o)<1.2&&q.width>=24)continue;return true}
 for(const l of LINES){for(let i=1;i<l.points.length;i++){const a=l.points[i];if(Math.abs(a.x-x)>14||Math.abs(a.z-z)>14||a.y<-7)continue;if(Math.hypot(a.x-x,a.z-z)<8.5)return true}}return false}
let piers=null;export function pierList(){if(piers)return piers;piers=[];for(const r of RAISED){const wide=r.width>=20,two=wide?r.width*.27:0,gap=r.median?26:32;for(let s=14;s<r.length-8;s+=gap){let q=null;for(const o of [0,-7,7,-12,12]){const p=pointAt(r,Math.max(2,Math.min(r.length-2,s+o)));if(p.y<4.3)continue;const spots=(two?[-two,two]:[0]).map(e=>({x:p.x-p.uz*e,z:p.z+p.ux*e}));if(spots.some(e=>busy(r,e.x,e.z,1.6,p.y-1.05)))continue;q={r,s:s+o,...p,spots};break}if(q)piers.push(q)}}return piers}
export function pierBoxes(){return pierList().flatMap(q=>q.spots.map(e=>({x:e.x,z:e.z,w:q.r.median?1.3:1.9,d:q.r.median?1.3:1.9,h:q.y-1.05,camera:false,layer:'column'})))}
// A strip that keeps its own normals.
class Shell{constructor(){this.p=[];this.n=[];this.l=[]}quad(a,b,c,d,lane=null){if(lane){const[u,v,w]=lane;this.l.push(u,w,v,w,v,w,u,w,v,w,u,w)}const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-a[0],d[1]-a[1],d[2]-a[2]];let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;this.p.push(...a,...b,...c,...a,...c,...d);for(let i=0;i<6;i++)this.n.push(x,y,z)}
 finish(group,material,cast=true){const n=this.p.length/3;if(!n)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(n*2),2));if(this.l.length===n*2)g.setAttribute('lane',new T.Float32BufferAttribute(this.l,2));g.computeBoundingSphere();const m=new T.Mesh(g,material);m.castShadow=cast;m.receiveShadow=true;m.userData.ownedGeometry=true;m.name='deck';group.add(m)}}
const other=(r,x,z,y)=>{for(const o of RAISED){if(o===r)continue;for(let i=1;i<o.points.length;i++){const a=o.points[i-1],b=o.points[i],m=o.width/2+.2;if(x<Math.min(a.x,b.x)-m||x>Math.max(a.x,b.x)+m||z<Math.min(a.z,b.z)-m||z>Math.max(a.z,b.z)+m)continue;const l=Math.hypot(b.x-a.x,b.z-a.z)||1,ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,t=(x-a.x)*ux+(z-a.z)*uz;if(t<-.5||t>l+.5||Math.hypot(x-a.x-ux*t,z-a.z-uz*t)>m)continue;if(Math.abs(o.y[i-1]+(o.y[i]-o.y[i-1])*t/l-y)<1)return true}}return false};
export function paintDeck(assets,q,group,k){const {r,S,a,b}=q,w=r.width/2,top=new Shell(),body=new Shell(),under=new Shell(),yellow=new Shell(),white=new Shell(),L=r.length,up=p=>p.y>.02;
 const at=(p,o,h)=>[p.x-p.uz*o,p.y+h,p.z+p.ux*o],open=(p,s)=>p.y<.3||other(r,...(e=>[e[0],e[2]])(at(p,s*(w+.3),0)),p.y);
 const wall=p=>p.y<3.9;
 let was=null;for(let i=a;i<=b;i++){const p=S[i];if(!p.edge)p.edge=[open(p,-1),open(p,1)]}
 for(let i=a+1;i<=b;i++){const p=S[i-1],e=S[i];if(!up(p)&&!up(e))continue;
  for(const[o0,o1]of[[-w-.2,0],[0,w+.2]])top.quad(at(p,o0,.012),at(p,o1,.012),at(e,o1,.012),at(e,o0,.012),[o0,o1,w]);
  for(const s of[-1,1]){const q0=s>0?1:0,h=[p,e].map((c,j)=>c.edge[q0]?.02:.92*Math.max(0,Math.min(1,(c.y-.2)/.5))),prof=(c,j)=>[[w+.18,.0],[w+.18,h[j]],[w+.5,h[j]],[w+.6,-.6],[w*.6,wall(c)?-c.y-.3:-1.05]].map(([o,y],n)=>n===3&&wall(c)?at(c,s*(w+.55),-c.y-.3):at(c,s*o,y));const A=prof(p,0),B=prof(e,1);// Every face looks outward: the parapet to the road and to the street, the soffit to the ground.
   for(let n=0;n<4;n++){const out=n===3&&!wall(p)&&!wall(e)?under:body;s>0?out.quad(A[n+1],B[n+1],B[n],A[n]):out.quad(A[n],B[n],B[n+1],A[n+1])}
   if(wall(p)!==wall(e)){const c=wall(p)?p:e,Q=[at(c,0,-.2),at(c,s*(w+.5),-.2),at(c,s*(w+.5),-c.y-.3),at(c,0,-c.y-.3)];if(s>0!==(c===p))Q.reverse();body.quad(...Q)}}
  // The underside faces down: wound the other way round than the road, or one looks straight through the deck from below.
  if(!wall(p)||!wall(e))under.quad(at(p,w*.6,-1.05),at(p,-w*.6,-1.05),at(e,-w*.6,-1.05),at(e,w*.6,-1.05));
  const line=(out,o,t)=>out.quad(at(p,o-t,.03),at(p,o+t,.03),at(e,o+t,.03),at(e,o-t,.03)),inside=p.s>14&&e.s<L-14;
  if(inside){for(const s of[-1,1]){line(yellow,s*(r.freeway?.55:.16),.055);if(!p.edge[s>0?1:0])line(white,s*(w-.4),.06)}if(r.lanes>2&&i%2)for(const s of[-1,1]){const m={x:(p.x+e.x)/2,y:(p.y+e.y)/2,z:(p.z+e.z)/2,ux:p.ux,uz:p.uz};white.quad(at(p,s*w*.5-.06,.03),at(p,s*w*.5+.06,.03),at(m,s*w*.5+.06,.03),at(m,s*w*.5-.06,.03))}}}
 for(const c of pierList()){if(c.r!==r||c.s<S[a].s||c.s>=S[b].s)continue;const yaw=Math.atan2(c.ux,c.uz),t=r.median?1.25:1.8,H=c.y-1.0;k.baseY=0;for(const e of c.spots){k.box(e.x,H/2-.3,e.z,t,H+.5,t*.86,'#aaa59a','plaster',yaw);k.box(e.x,H-.5,e.z,t*1.7,1.0,t*1.05,'#aaa59a','plaster',yaw);
   // Yellow and black bands at the height of a headlamp, and a drain pipe down the side.
   if(H>3.4){for(let n=0;n<5;n++)k.box(e.x,.52+n*.24,e.z,t+.03,.24,t*.86+.03,n%2?'#2a2a28':'#d3a93a','solid',yaw);const s=Math.sin(yaw),q=Math.cos(yaw);k.box(e.x+q*(t/2+.07)+s*t*.2,H/2+.7,e.z-s*(t/2+.07)+q*t*.2,.11,H-1.5,.11,'#7d8580','metal',yaw)}}k.box(c.x,H-.05,c.z,r.width*.72,.75,t,'#b0ab9f','plaster',yaw)}
 top.finish(group,assets.roadMaterial,true);body.finish(group,assets.material('#b4afa3','plaster'));under.finish(group,assets.material('#7b858d','plaster'));yellow.finish(group,assets.material('#d6b367'),false);white.finish(group,assets.material('#e8dfc8'),false)}
