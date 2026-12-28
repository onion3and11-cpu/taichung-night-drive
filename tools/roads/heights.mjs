// Raised roads: how high every point of every road is. Run after any change to the roads or rails, then run the land tools.
// node tools/roads/heights.mjs
import fs from 'fs';const D=new URL('../../dist/data/',import.meta.url);
const {ROUTES,LINES}=await import(D.href+'routes.mjs');
// ---- raised roads: the height of every point above the ground. Ends come down to the street or meet the road they join
// (level across its full width when they leave it from the side, so that nothing has to climb through its edge),
// rails and other raised roads are passed over (or, where there is no room to climb, underneath at ground level).
const STEEP=.068,CLEAR=5.7;
const cross=(a,b,c,d)=>{const r={x:b.x-a.x,z:b.z-a.z},s={x:d.x-c.x,z:d.z-c.z},k=r.x*s.z-r.z*s.x;if(Math.abs(k)<1e-6)return null;const t=((c.x-a.x)*s.z-(c.z-a.z)*s.x)/k,u=((c.x-a.x)*r.z-(c.z-a.z)*r.x)/k;return t>=0&&t<=1&&u>=0&&u<=1?t:null};
const box=P=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of P){a=Math.min(a,p.x);b=Math.max(b,p.x);c=Math.min(c,p.z);d=Math.max(d,p.z)}return[a-20,b+20,c-20,d+20]};
const CROSSINGS=[];
{const arc=P=>{const s=[0];for(let i=1;i<P.length;i++)s.push(s[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));return s},B=new Map();for(const r of ROUTES){r.y=new Float32Array(r.points.length);r.s=arc(r.points);B.set(r,box(r.points))}
 const meets=(P,Q,b,c)=>{const out=[];if(b[1]<c[0]||c[1]<b[0]||b[3]<c[2]||c[3]<b[2])return out;for(let i=1;i<P.length;i++){const a=P[i-1],e=P[i];if(Math.max(a.x,e.x)<c[0]||Math.min(a.x,e.x)>c[1]||Math.max(a.z,e.z)<c[2]||Math.min(a.z,e.z)>c[3])continue;for(let j=1;j<Q.length;j++){const f=Q[j-1],g=Q[j];if(Math.max(f.x,g.x)<Math.min(a.x,e.x)||Math.min(f.x,g.x)>Math.max(a.x,e.x)||Math.max(f.z,g.z)<Math.min(a.z,e.z)||Math.min(f.z,g.z)>Math.max(a.z,e.z))continue;const t=cross(a,e,f,g);if(t!==null)out.push({i,t,j})}}return out},
 at=(r,i,t)=>r.y[i-1]+(r.y[i]-r.y[i-1])*t;
 const lines=LINES.map(l=>({l,b:box(l.points)}));
 for(const r of ROUTES){if(!r.fly)continue;const P=r.points,n=P.length,S=r.s,L=S[n-1],pin=[],low=[],high=[];
  for(const[e,k]of[[r.ends[0],0],[r.ends[1],n-1]]){const o=e.on&&ROUTES.find(q=>q.id===e.on);pin.push({s:S[k],h:e.h??(o?o.y[e.k]:0),flat:o&&o.y[e.k]>4&&e.dx===undefined?o.width/2+2.5:0})}
  if(r.flat)low.push([-9,r.flat]);if(r.tunnel)low.push([r.tunnel[0]-30,r.tunnel[1]+30]);
  // What is crossed, and how high it is there.
  const need=(s,h,w)=>high.push([s-w,s+w,h]);
  for(const{l,b}of lines)for(const m of meets(P,l.points,B.get(r),b)){const y=l.points[m.j].y;if(y<-2)continue;const s=S[m.i-1]+(S[m.i]-S[m.i-1])*m.t;if(r.over)need(s,y+6.3,14);else low.push([s-16,s+16])}
  for(const o of ROUTES){if(o===r)break;for(const m of meets(P,o.points,B.get(r),B.get(o))){const s=S[m.i-1]+(S[m.i]-S[m.i-1])*m.t,shared=r.ends.some(e=>Math.hypot(e.x-o.points[m.j].x,e.z-o.points[m.j].z)<(o.ends.some(f=>f.x===e.x&&f.z===e.z)||e.on===o.id?120:34));if(shared)continue;const y=at(o,m.j,.5);if(y>4.8){if(r.over)need(s,y+6.5,o.width/2+4);else low.push([s-o.width/2-8,s+o.width/2+8])}}}
  const limit=()=>{const y=r.y;for(let i=0;i<n;i++){let h=r.fly;for(const p of pin)h=Math.min(h,p.h+Math.abs(S[i]-p.s)*STEEP);for(const[a,b]of low)h=Math.min(h,Math.max(0,S[i]<a?a-S[i]:S[i]>b?S[i]-b:0)*STEEP);for(const[a,b,H]of high){const d=S[i]<a?a-S[i]:S[i]>b?S[i]-b:0,top=Math.min(...pin.map(p=>p.h+Math.abs(S[i]-p.s)*STEEP));h=Math.max(h,Math.min(H-d*STEEP,top))}for(const p of pin)h=Math.max(h,p.h-Math.max(0,Math.abs(S[i]-p.s)-p.flat)*STEEP);y[i]=Math.max(0,h)}
   for(let k=0;k<3;k++){const o=Array.from(y);for(let i=1;i<n-1;i++)if(o[i]>.2)y[i]=(o[i-1]+2*o[i]+o[i+1])/4}};
  limit();
  // A crossing that ends up half way is no good to anyone: come down to the ground there instead.
  for(let pass=0;pass<4;pass++){let bad=false;for(const h of high)for(let i=0;i<n;i++)if(S[i]>h[0]&&S[i]<h[1]&&r.y[i]<h[2]-.9&&!h[3]){h[3]=true;bad=true;low.push([h[0]-6,h[1]+6])}for(const o of ROUTES){if(o===r)continue;if(o.fly&&!(ROUTES.indexOf(o)<ROUTES.indexOf(r)))continue;for(const m of meets(P,o.points,B.get(r),B.get(o))){const y=at(r,m.i,m.t),z=at(o,m.j,.5),s=S[m.i-1]+(S[m.i]-S[m.i-1])*m.t;if(r.ends.some(e=>Math.hypot(e.x-o.points[m.j].x,e.z-o.points[m.j].z)<34)||o.ends.some(e=>Math.hypot(e.x-P[m.i].x,e.z-P[m.i].z)<34))continue;if(z<.2&&y>.05&&y<CLEAR-.7&&!low.some(l=>s>l[0]&&s<l[1])){low.push([s-o.width/2-6,s+o.width/2+6]);bad=true}}}if(!bad)break;high.splice(0,high.length,...high.filter(h=>!h[3]));limit()}
  // A bump that never gets high enough to be useful stays flat.
  for(let i=0;i<n;){if(r.y[i]<=.02){i++;continue}let j=i,m=0;while(j<n&&r.y[j]>.02)m=Math.max(m,r.y[j++]);if(m<4.4&&i>0&&j<n)for(let k=i;k<j;k++)r.y[k]=0;i=j}
  r.raised=r.y.some(v=>v>.05)}
 for(const r of ROUTES)for(const o of ROUTES){if(o===r)break;for(const m of meets(r.points,o.points,B.get(r),B.get(o)))CROSSINGS.push({a:r.id,b:o.id,x:Math.round(r.points[m.i].x),z:Math.round(r.points[m.i].z),ya:at(r,m.i,m.t),yb:at(o,m.j,.5)})}}

const out={};for(const r of ROUTES)if(r.raised)out[r.id]=Array.from(r.y,v=>Math.round(v*100));
fs.writeFileSync(new URL('heights.mjs',D),'// Height of raised roads above the ground in centimetres, point by point. Written by tools/roads/heights.mjs.\nexport const HEIGHTS='+JSON.stringify(out)+';\n');
for(const r of ROUTES)if(r.fly){let up=0,m=0;for(let i=1;i<r.y.length;i++){m=Math.max(m,r.y[i]);if(r.y[i]>4.8)up+=r.s[i]-r.s[i-1]}console.log(r.id.padEnd(5),r.name,'len',r.length.toFixed(0),'n',r.y.length,'up',up.toFixed(0),'max',m.toFixed(1),'ends',r.y[0].toFixed(1),r.y.at(-1).toFixed(1))}
for(const c of CROSSINGS){const d=Math.abs(c.ya-c.yb),end=[c.a,c.b].some(id=>{const r=ROUTES.find(q=>q.id===id);return[r.points[0],r.points.at(-1)].some(p=>Math.hypot(p.x-c.x,p.z-c.z)<40)});if(d<5.2&&!end)console.log('CROSS',c.a,c.b,c.x,c.z,c.ya.toFixed(1),c.yb.toFixed(1))}
