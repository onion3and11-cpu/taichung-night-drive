import * as T from '../three.module.js';
import {Builder,disposeGroup} from './Geometry.mjs';
import {Strips,level} from './WestRoads.mjs';
import {DOCKS,APRON,JETTY,WIDE,RAMP,dockPoint,dockGear} from '../data/docks.mjs';
import {lift} from '../data/west.mjs';
// Quays and jetties of the harbours outside Taichung. They are level, so they are drawn at their own height above the sea.
const CRATE=['#2f6f7a','#c98a35','#a8483a','#5f7a52'];
export class Harbours{
 constructor(assets,parent){this.assets=assets;this.parent=parent;this.groups=new Map();}
 update(p,view){for(const d of DOCKS){const r=Math.hypot(d.x-p.x,d.z-p.z),g=this.groups.get(d.id);if(r<view+130&&!g){const n=this.build(d);this.groups.set(d.id,n);this.parent.add(n)}else if(g&&r>view+420){disposeGroup(g);this.groups.delete(d.id)}}}
 build(d){const b=new Builder(this.assets),y=d.top,q=(o,a)=>dockPoint(d,o,a),slab=(o,a,out,along,cy,h,color,kind)=>{const c=q(o,a);b.box(c.x,cy,c.z,d.dx?out:along,h,d.dx?along:out,color,kind)},yaw=Math.atan2(d.dx,d.dz);
  // The quay: concrete slabs with joints, a darker face down into the water, and a painted edge.
  const n=Math.max(2,Math.round((d.land+APRON)/8)),m=Math.max(3,Math.round(d.half*2/8)),L=(d.land+APRON)/n,W=d.half*2/m;for(let i=0;i<n;i++)for(let j=0;j<m;j++)slab(-d.land+(i+.5)*L,-d.half+(j+.5)*W,L-.05,W-.05,y-.15,.3,(i*3+j*5)%4?'#a6a397':'#9d9a8d','plaster');
  slab((APRON-d.land)/2,0,d.land+APRON-.3,d.half*2-.3,y-2.35,4.1,'#6f7168','plaster');slab(APRON-.22,0,.3,d.half*2,y+.012,.02,'#d6b367','solid');slab(APRON-.09,0,.26,d.half*2,y+.06,.2,'#8b887c','plaster');
  for(let a=-d.half+2;a<=d.half-1.5;a+=4){if(Math.abs(a)<WIDE+1)continue;const t=q(APRON+.12,a);b.cylinder(t.x,y-.55,t.z,.5,.62,.5,'#1f2425','cloth');if(Math.round((a+d.half)/4)%2===0){const c=q(APRON-.75,a);b.cylinder(c.x,y+.22,c.z,.32,.44,.32,'#3f4a49','metal');b.cylinder(c.x,y+.46,c.z,.46,.1,.46,'#4d5957','metal')}}
  // The jetty: planks on piles, bollards both sides, a ladder at the end.
  for(let o=APRON;o<JETTY;o+=1){slab(o+.5,0,.94,WIDE*2,y-.08,.16,Math.round(o)%4?'#8a7257':'#7b664c','plaster');if(Math.round(o)%6===0)for(const s of[-1,1]){slab(o+.5,s*(WIDE-.2),.3,.3,y-2,4,'#54452f','plaster')}if(Math.round(o)%7===3)for(const s of[-1,1]){const c=q(o+.5,s*(WIDE-.32));b.cylinder(c.x,y+.2,c.z,.24,.4,.24,'#3f4a49','metal');b.cylinder(c.x,y+.42,c.z,.36,.09,.36,'#4d5957','metal')}}
  for(const s of[-1,1])slab((APRON+JETTY)/2,s*(WIDE-.1),JETTY-APRON,.2,y+.05,.14,'#6f5b42','plaster');for(const s of[-.28,.28])slab(JETTY+.06,s,.06,.06,y-.6,2.6,'#8b9590','metal');for(let i=0;i<6;i++)slab(JETTY+.06,0,.05,.56,y-1.7+i*.36,.05,'#8b9590','metal');
  for(const g of dockGear(d)){if(g.kind==='lamp'){b.cylinder(g.x,y+3.4,g.z,.13,6.8,.13,'#53615f','metal');b.cylinder(g.x,y+6.7,g.z,.5,.16,.5,'#39443f','metal');b.sphere(g.x,y+6.55,g.z,.42,.24,.42,'#ffd79a','glow');b.lamps.push({x:g.x,y:y+6.3-lift(g.x,g.z),z:g.z,color:'#ffd79a'})}
   else if(g.kind==='crates')for(let i=0;i<g.n;i++){b.box(g.x,y+.27+i*.52,g.z,g.w-.1,.46,g.d-.1,CRATE[(i+Math.round(g.x))%4<0?0:(i+Math.abs(Math.round(g.x)))%4],'cloth');b.box(g.x,y+.5+i*.52,g.z,g.w,.05,g.d,'#d8d3c4','cloth')}
   else{b.box(g.x,y+1.4,g.z,g.w-.2,2.8,g.d-.2,'#d8d0ba','plaster');b.box(g.x,y+2.92,g.z,g.w+.5,.22,g.d+.5,'#2f5f6a','metal');const f=q(-d.land+2.8+1.62,d.half-4.5);b.box(f.x,y+1.05,f.z,d.dx?.06:1.0,2.1,d.dx?1.0:.06,'#35505a','metal');for(const s of[-1.6,1.6]){const w=q(-d.land+2.8+1.62,d.half-4.5+s);b.box(w.x,y+1.6,w.z,d.dx?.06:.9,.8,d.dx?.9:.06,'#ffd79a','glow')}const t=q(-d.land+2.8+1.72,d.half-4.5);b.label(d.name,t.x,y+2.5,t.z,3.0,yaw,.6)}}
  if(d.land<10){for(const s of[-1.7,1.7]){const c=q(-d.land+1.2,d.half-4+s);b.cylinder(c.x,y+1.4,c.z,.12,2.8,.12,'#7c8a86','metal')}const t=q(-d.land+1.28,d.half-4);b.box(t.x-d.dx*.06,y+2.4,t.z-d.dz*.06,d.dx?.05:3.4,.8,d.dx?3.4:.05,'#24383c','metal');b.label(d.name,t.x,y+2.4,t.z,3.1,yaw,.66)}
  // Earth banks down to the shore, so that carts can drive up from the sides.
  const bank=new Strips(),P=(o,a,e)=>{const c=q(o,a);return[c.x,e?lift(c.x,c.z)-.18:y-.01,c.z]},quad=(A,B,C,D)=>{const u=(B[0]-A[0])*(D[2]-A[2])-(B[2]-A[2])*(D[0]-A[0]);u<0?bank.quad(A,B,C,D):bank.quad(A,D,C,B)};for(const s of[-1,1])for(let o=-d.land;o<2;o+=3)quad(P(o,s*d.half,0),P(o+3,s*d.half,0),P(o+3,s*(d.half+RAMP),1),P(o,s*(d.half+RAMP),1));for(let a=-d.half;a<d.half-.1;a+=4)quad(P(-d.land,a,0),P(-d.land,a+4,0),P(-d.land-RAMP,a+4,1),P(-d.land-RAMP,a,1));
  const g=b.finish();bank.finish(g,this.assets.material('#86806c','plaster'));level(g);g.traverse(o=>{if(o.isMesh)o.frustumCulled=false});g.name='Harbour '+d.id;return g}
}
