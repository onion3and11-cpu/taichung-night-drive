// Curves for the open roads and the rails, worked out once from the lists in geo.mjs.
import {ROUTE_SPECS,RAIL_SPECS} from './geo.mjs';
import {spline} from './west.mjs';
import {HEIGHTS} from './heights.mjs';
const lead=(q,l)=>q.dx===undefined?[]:[{x:q.x+q.dx*l,z:q.z+q.dz*l}];
// A road may begin or end on another road: that point is taken from the finished curve, so both share it exactly.
const made=new Map(),joined=(q,next)=>{if(!q.on)return q;const r=made.get(q.on),P=r.points;let k=1,d=1e9;for(let i=1;i<P.length-1;i++){const e=Math.hypot(P[i].x-q.near[0],P[i].z-q.near[1]);if(e<d){d=e;k=i}}const a=P[k-1],b=P[k+1],l=Math.hypot(b.x-a.x,b.z-a.z),n=next||{x:P[k].x,z:P[k].z},m=Math.hypot(n.x-P[k].x,n.z-P[k].z)||1,dot=((b.x-a.x)*(n.x-P[k].x)+(b.z-a.z)*(n.z-P[k].z))/l/m,g=Math.sign(dot)||1;return{x:P[k].x,z:P[k].z,on:q.on,k,...(Math.abs(dot)>.6?{dx:(b.x-a.x)/l*g,dz:(b.z-a.z)/l*g}:{})}};
const first=q=>q.on?{x:q.near[0],z:q.near[1]}:q;
export const ROUTES=ROUTE_SPECS.map(r=>{const from=joined(r.from,r.via[0]||first(r.to)),to=joined(r.to,r.via.at(-1)||first(r.from)),near=Math.min(90,Math.hypot(to.x-from.x,to.z-from.z)*.28),own=(q,v)=>v&&(q.on||q.h!==undefined||r.slip)?Math.min(near,Math.hypot(v.x-q.x,v.z-q.z)*.45):near,c=[{x:from.x,z:from.z},...lead(from,own(from,r.via[0])),...r.via,...lead(to,own(to,r.via.at(-1))),{x:to.x,z:to.z}],s=spline(c,r.width<12&&!r.fly?14:r.fly?16:20);
 const q={id:r.id,name:r.name,width:r.width,speed:r.speed,lanes:r.width>=22?4:2,type:r.width>=18?'boulevard':'street',path:true,rail:r.width>=16,freeway:!!r.freeway,isle:true,control:c,...s,...(r.tunnel?{tunnel:r.tunnel.map(f=>f*s.length),tunnelName:r.tunnelName}:{}),fly:r.fly||0,over:!!r.over,slip:!!r.slip,flat:r.flat||0,median:!!r.median,ends:[from,to]};made.set(r.id,q);return q});
// A line is a list of evenly spaced points with a direction and a level at each. Stops become places along it.
const LEVEL=8.4,DEEP=-9.6;export const BAY=12;
export const LINES=RAIL_SPECS.map(L=>{const half={hsr:96,tra:80,metro:58}[L.car],c=[],marks=[];
 const list=L.stops.map((s,i)=>s.id?{...s,x:s.x+(s.shift?.[0]||0),z:s.z+(s.shift?.[1]||0)}:s),n=list.length;
 list.forEach((s,i)=>{if(!s.id){c.push(s);return}const a=list[(i-1+n)%n],b=list[(i+1)%n],open=!L.loop,p=open&&i===0?s:a,q=open&&i===n-1?s:b,k=s.dir,w=Math.sign((q[k]-p[k])||1)||1,at=t=>k==='x'?{x:s.x+t*w,z:s.z}:{x:s.x,z:s.z+t*w};const first=c.length;if(!(open&&i===0))c.push(at(-half));else c.push(at(-half));c.push(at(0),at(half));marks.push({s,i:first+1})});
 if(L.loop)c.push({...c[0]});const S=spline(c,BAY),P=S.points,m=P.length;
 // Straight through a station: put the points back on its line.
 const stops=marks.map(({s})=>{let best=0,d=1e9;for(let i=0;i<m;i++){const e=Math.hypot(P[i].x-s.x,P[i].z-s.z);if(e<d){d=e;best=i}}return{...s,at:best}});
 for(const s of stops)for(let i=Math.max(0,s.at-Math.floor(half/BAY)+1);i<=Math.min(m-1,s.at+Math.floor(half/BAY)-1);i++){if(s.dir==='x')P[i].z=s.z;else P[i].x=s.x}
 for(let i=0;i<m;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(m-1,i+1)];P[i].yaw=Math.atan2(b.x-a.x,b.z-a.z)}
 // Under the ground between two underground stops, with ramps either side.
 const y=new Float64Array(m).fill(LEVEL),deep=new Uint8Array(m);stops.forEach((s,i)=>{if(!s.under)return;const nx=stops[i+1],pv=stops[i-1],to=nx?.under?nx.at:s.at+Math.ceil(half/BAY),from=pv?.under?pv.at:s.at-Math.ceil(half/BAY)-(s.early||0);for(let k=Math.max(0,from);k<=Math.min(m-1,to);k++)deep[k]=1});
 for(let i=0;i<m;i++)y[i]=deep[i]?DEEP:LEVEL;for(let pass=0;pass<2;pass++)for(let q=0;q<m;q++){const i=pass?m-1-q:q,j=pass?i+1:i-1;if(j<0||j>=m||deep[i])continue;y[i]=Math.min(y[i],y[j]+.95)}
 const cum=[0];for(let i=1;i<m;i++)cum.push(cum[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].z-P[i-1].z));P.forEach((p,i)=>{p.y=y[i];p.s=cum[i]});
 return{...L,points:P,length:cum[m-1],stops:stops.map((s,order)=>({id:L.id+'-'+s.id,key:s.id,name:s.name,line:L.id,order,s:cum[s.at],x:P[s.at].x,z:P[s.at].z,yaw:P[s.at].yaw,dir:s.dir,under:!!s.under,town:s.town||'taichung',y:y[s.at]}))}});
export const lineById=Object.fromEntries(LINES.map(l=>[l.id,l]));
// Place on a line at a distance along it.
export function trackAt(line,s,out={}){const P=line.points,n=P.length;if(line.loop)s=((s%line.length)+line.length)%line.length;else s=Math.max(0,Math.min(line.length,s));let a=0,b=n-1;const g=Math.max(0,Math.min(n-2,Math.floor(s/line.length*(n-1))));if(P[g].s<=s&&P[g+1].s>=s){a=g;b=g+1}else while(b-a>1){const m=a+b>>1;P[m].s<=s?a=m:b=m}const p=P[a],q=P[b],f=(s-p.s)/Math.max(1e-6,q.s-p.s);let d=q.yaw-p.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));out.x=p.x+(q.x-p.x)*f;out.z=p.z+(q.z-p.z)*f;out.y=p.y+(q.y-p.y)*f;out.yaw=p.yaw+d*f;out.i=a;return out}
// Where two lines cross in the air the faster one goes over the other.
const RANK={hsr:3,tra:2,metro:1};{const S=LINES.map(l=>{const m=new Map();l.points.forEach((p,i)=>{const k=Math.floor(p.x/60)+':'+Math.floor(p.z/60);(m.get(k)||m.set(k,[]).get(k)).push(i)});return m}),order=LINES.map((l,i)=>i).sort((a,b)=>RANK[LINES[a].car]-RANK[LINES[b].car]);
 for(const oi of order){const L=LINES[oi],P=L.points,need=P.map(p=>p.y);for(const lo of order){if(lo===oi||order.indexOf(lo)>order.indexOf(oi))continue;const Q=LINES[lo].points;P.forEach((p,i)=>{if(p.y<-2)return;const cx=Math.floor(p.x/60),cz=Math.floor(p.z/60);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const j of S[lo].get((cx+a)+':'+(cz+b))||[]){const q=Q[j];if(q.y>-2&&Math.hypot(q.x-p.x,q.z-p.z)<11&&L.stops.every(s=>Math.abs(s.s-p.s)>70))need[i]=Math.max(need[i],q.y+7.6)}})}
  const m=P.length;for(let pass=0;pass<2;pass++)for(let q=1;q<m;q++){const i=pass?m-1-q:q,j=pass?i+1:i-1;if(P[i].y>-2&&P[j].y>-2)need[i]=Math.max(need[i],need[j]-.7)}P.forEach((p,i)=>{p.y=need[i]});for(let k=0;k<4;k++){const y=P.map(p=>p.y);for(let i=1;i<m-1;i++)if(P[i].y>-2)P[i].y=(y[i-1]+2*y[i]+y[i+1])/4}for(const s of L.stops){const y=trackAt(L,s.s).y;s.y=y}}}
// ---- raised roads: the height of every point above the ground, worked out by tools/roads/heights.mjs.
{const STEP=HEIGHTS;for(const r of ROUTES){const n=r.points.length,h=STEP[r.id];r.y=new Float32Array(n);r.s=[0];for(let i=1;i<n;i++)r.s.push(r.s[i-1]+Math.hypot(r.points[i].x-r.points[i-1].x,r.points[i].z-r.points[i-1].z));if(h&&h.length===n)for(let i=0;i<n;i++)r.y[i]=h[i]/100;r.raised=r.y.some(v=>v>.05)}}
// Which open road is under this point?
export function index(list,cell=48,reach=90){const cells=new Map();for(const r of list)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],s={r,i,a,b,l:Math.hypot(b.x-a.x,b.z-a.z)||1};const m=reach;for(let x=Math.floor((Math.min(a.x,b.x)-m)/cell);x<=Math.floor((Math.max(a.x,b.x)+m)/cell);x++)for(let z=Math.floor((Math.min(a.z,b.z)-m)/cell);z<=Math.floor((Math.max(a.z,b.z)+m)/cell);z++){const k=(x+4096)*8192+z+4096;const c=cells.get(k);c?c.push(s):cells.set(k,[s])}}
 return(x,z,extra=0,full=false)=>{let best=null;for(const s of cells.get((Math.floor(x/cell)+4096)*8192+Math.floor(z/cell)+4096)||[]){const ux=(s.b.x-s.a.x)/s.l,uz=(s.b.z-s.a.z)/s.l,t=Math.max(0,Math.min(s.l,(x-s.a.x)*ux+(z-s.a.z)*uz)),d=Math.hypot(x-s.a.x-ux*t,z-s.a.z-uz*t);if(d<=s.r.width/2+extra&&(!best||d<best.d))best={r:s.r,i:s.i,d,t}}return best&&(full?best:best.r)}}
export const routeAt=index(ROUTES);
export const railAt=index(LINES.map(l=>({...l,width:0,line:l})),48,60);
