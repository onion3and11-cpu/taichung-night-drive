import {ROAD_DATA,roadPoint} from '../data/roads.mjs';
import {distance,visibleLine,fits,segmentHitsBox,segmentCandidates,clamp} from '../core.mjs';

export function buildRoadGraph(roads=ROAD_DATA,paths=[],drives=[]){
 const nodes=[],edges=[],lanes=[],lookup=new Map();
 const node=(p,r)=>{const key=p.x+','+p.z;let n=lookup.get(key);if(!n){n={id:nodes.length,...p,roads:[],out:[],radius:0};nodes.push(n);lookup.set(key,n)}if(!n.roads.includes(r.id))n.roads.push(r.id);n.radius=Math.max(n.radius,r.width/2+2);return n};
 for(const r of roads){
  const cuts=new Set([r.start,r.end]);
  for(const other of roads){if(other.axis===r.axis)continue;if(other.fixed>=r.start&&other.fixed<=r.end&&r.fixed>=other.start&&r.fixed<=other.end)cuts.add(other.fixed)}for(const p of paths)for(const q of [p.points[0],p.points.at(-1)])if(q[r.axis==='x'?'z':'x']===r.fixed&&q[r.axis]>=r.start&&q[r.axis]<=r.end)cuts.add(q[r.axis]);
  const ordered=[...cuts].sort((a,b)=>a-b).map(t=>node(roadPoint(r,t),r));
  for(let i=0;i<ordered.length-1;i++)edges.push({a:ordered[i].id,b:ordered[i+1].id,road:r});
 }
 const point=(r,i)=>{const n=node(r.points[i],r);if(r.y)n.h=Math.max(n.h||0,r.y[i]);return n.id};for(const r of paths)for(let i=1;i<r.points.length;i++)edges.push({a:point(r,i-1),b:point(r,i),road:r});
 const all=[...roads,...paths],signal=n=>n.roads.some(id=>roads.find(r=>r.id===id)?.axis==='x')&&n.roads.some(id=>roads.find(r=>r.id===id)?.axis==='z');for(const n of nodes)n.signal=signal(n);
 // All crossing widths must be known before lane endpoints are trimmed.
 for(const edge of edges){
   const a=nodes[edge.a],b=nodes[edge.b],r=edge.road;
   for(const [from,to] of [[a,b],[b,a]]){
    const len=distance(from,to),dx=(to.x-from.x)/len,dz=(to.z-from.z)/len,offset=r.lanes>2?5:Math.min(3,r.width*.24);
    const bend=n=>r.path&&n.roads.length===1,crossingWidth=n=>Math.max(0,...all.filter(other=>(other.axis!==r.axis||r.path&&other.path&&other!==r)&&n.roads.includes(other.id)).map(other=>other.width/2));
    const entry=crossingWidth(from)?crossingWidth(from)+4.5:from.radius,stop=crossingWidth(to)?crossingWidth(to)+12.2:to.radius;
    const start={x:from.x+dx*entry-dz*offset,z:from.z+dz*entry+dx*offset};
    const end={x:to.x-dx*stop-dz*offset,z:to.z-dz*stop+dx*offset};
    if(r.path)Object.assign(start,bend(from)?mitre(from,edge,r,from===a?1:-1,offset):{}),Object.assign(end,bend(to)?mitre(to,edge,r,from===a?1:-1,offset):{});
    const lane={id:lanes.length,from:from.id,to:to.id,road:r,start,end,dx,dz,length:distance(start,end),yaw:Math.atan2(dx,dz),h0:from.h||0,h1:to.h||0};
    lanes.push(lane);from.out.push(lane.id);
   }
 }
 // On a bend the next piece simply carries on; only real junctions need a turn.
 for(const l of lanes)if(l.road.path&&nodes[l.to].roads.length===1){const n=nodes[l.to].out.map(i=>lanes[i]).find(o=>o.to!==l.from);if(n)l.next=n.id;l.dx=(l.end.x-l.start.x)/l.length;l.dz=(l.end.z-l.start.z)/l.length;l.yaw=Math.atan2(l.dx,l.dz)}
 // Access roads lead somewhere on the map but carry no through traffic, so they add edges and no lanes.
 for(const r of drives){const spot=p=>lookup.get(p.x+','+p.z)||node(p,r),end=r.points.at(-1),known=lookup.get(end.x+','+end.z);if(!known){let best=null;for(const e of edges){if(e.road.path)continue;const a=nodes[e.a],b=nodes[e.b],X=e.road.axis==='x';if((X?end.z-a.z:end.x-a.x)===0&&(X?(end.x-a.x)*(end.x-b.x):(end.z-a.z)*(end.z-b.z))<=0){best=e;break}}const n=spot(end);if(best)edges.push({a:best.a,b:n.id,road:best.road},{a:n.id,b:best.b,road:best.road})}
  for(let i=1;i<r.points.length;i++)edges.push({a:spot(r.points[i-1]).id,b:spot(r.points[i]).id,road:r})}
 // Everything can be asked for by neighbourhood, so a large island costs no more than a small town.
 const cell=128,grid=()=>new Map(),put=(m,x,z,v)=>{const k=Math.floor(x/cell)+':'+Math.floor(z/cell);(m.get(k)||m.set(k,[]).get(k)).push(v)},N=grid(),L=grid(),E=grid();for(const n of nodes)put(N,n.x,n.z,n);for(const l of lanes)put(L,(l.start.x+l.end.x)/2,(l.start.z+l.end.z)/2,l);
 for(const e of edges){const a=nodes[e.a],b=nodes[e.b],seen=new Set();for(let t=0,n=Math.max(1,Math.ceil(distance(a,b)/60));t<=n;t++){const x=a.x+(b.x-a.x)*t/n,z=a.z+(b.z-a.z)*t/n,k=Math.floor(x/cell)+':'+Math.floor(z/cell);if(!seen.has(k)){seen.add(k);put(E,x,z,e)}}}
 const near=m=>(p,r)=>{const out=[],seen=m===E?new Set():null;for(let i=Math.floor((p.x-r)/cell);i<=Math.floor((p.x+r)/cell);i++)for(let j=Math.floor((p.z-r)/cell);j<=Math.floor((p.z+r)/cell);j++)for(const v of m.get(i+':'+j)||[])if(!seen)out.push(v);else if(!seen.has(v)){seen.add(v);out.push(v)}return out};
 return{nodes,edges,lanes,roads,paths,nodesNear:near(N),lanesNear:near(L),edgesNear:near(E)};
}
// Offset point at a joint of a curve, on the right-hand side of travel (way 1 follows the points, -1 runs back).
function mitre(n,edge,r,way,offset){const i=r.points.findIndex(p=>p.x===n.x&&p.z===n.z),a=r.points[Math.max(0,i-1)],b=r.points[Math.min(r.points.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,dx=(b.x-a.x)/l*way,dz=(b.z-a.z)/l*way;return{x:n.x-dz*offset,z:n.z+dx*offset}}
export const ROAD_GRAPH=buildRoadGraph();
export function signalPhase(axis,time){const p=((time%24)+24)%24;return axis==='x'?p<10:p>=12&&p<22}
export function nearestRoadNode(p){return ROAD_GRAPH.nodes.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)}

const onEdge=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return{x:a.x+dx*t,z:a.z+dz*t,h:(a.h||0)+((b.h||0)-(a.h||0))*t}};
// Smallest cost first, without searching the whole list each time.
class Heap{constructor(){this.k=[];this.v=[]}push(k,v){const K=this.k,V=this.v;let i=K.length;K.push(k);V.push(v);while(i){const p=i-1>>1;if(K[p]<=k)break;K[i]=K[p];V[i]=V[p];i=p}K[i]=k;V[i]=v}pop(){const K=this.k,V=this.v,r=V[0],k=K.pop(),v=V.pop(),n=K.length;if(n){let i=0;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&K[c+1]<K[c])c++;if(K[c]>=k)break;K[i]=K[c];V[i]=V[c];i=c}K[i]=k;V[i]=v}return r}get size(){return this.k.length}}
const linksOf=graph=>graph.links||=(()=>{const out=graph.nodes.map(()=>[]);for(const e of graph.edges){const c=distance(graph.nodes[e.a],graph.nodes[e.b])/(e.road.freeway?1.35:1);out[e.a].push([e.b,c]);out[e.b].push([e.a,c])}return out})();
export function roadRoute(a,b,boxes,graph=ROAD_GRAPH){
 // Connect to the nearest visible point along a road, not only its intersections.
 // A player behind a street frontage can reach the road even when both junctions are hidden.
 const clear=(p,q)=>{for(const o of segmentCandidates(p,q,boxes,.43))if(o.solid!==false&&segmentHitsBox(p,q,o,.43))return false;return true},N=graph.nodes,long=distance(a,b);
 const around=(p,r)=>graph.edgesNear?graph.edgesNear(p,r):graph.edges;
 // Across open country a straight line is only worth it over a short distance or along the asphalt itself.
 const low=!(a.deck>1)&&!(b.deck>1),same=(p,h)=>Math.abs(h-(p.deck||0))<3.2;const open=p=>graph.edgesNear&&!around(p,60).some(e=>!e.road.path),wild=open(a)||open(b),paved=(p,q)=>{const n=Math.max(2,Math.ceil(distance(p,q)/16));let on=0;for(let i=1;i<n;i++){const s={x:p.x+(q.x-p.x)*i/n,z:p.z+(q.z-p.z)*i/n};if(around(s,20).some(e=>distance(s,onEdge(s,N[e.a],N[e.b]))<e.road.width/2+1.5))on++}return on/(n-1)};
 const rough=(p,q)=>{const d=distance(p,q);return!wild||d<22||d>600?d*(d>600?2.9:1):d*(1+1.9*(1-paved(p,q)))},direct=low&&long<900&&clear(a,b);if(direct&&(!wild||long<40||paved(a,b)>.75))return[{x:b.x,z:b.z}];
 // Try the closest streets first; sight lines to streets far beyond the first visible one are wasted work.
 const reach=p=>{const found=[];for(const r of [140,420,1400,6000]){let limit=Infinity;found.length=0;for(const c of around(p,r).map(edge=>{const q=onEdge(p,N[edge.a],N[edge.b]);return{edge,q,d:distance(p,q)}}).filter(c=>same(p,c.q.h)).sort((u,v)=>u.d-v.d)){if(c.d>limit||c.d>r)break;if(r>=1400||p.deck>1||clear(p,c.q)){found.push(c);limit=Math.min(limit,c.d*3+110);if(r>=1400)break}}if(found.length||!graph.edgesNear)break}return found};
 const A=reach(a),B=reach(b);if(!A.length||!B.length)return direct?[{x:b.x,z:b.z}]:[];
 const links=linksOf(graph),goal=-2,cost=new Map(),prev=new Map(),heap=new Heap(),done=new Set(),points=new Map(),h=p=>distance(p,b)/1.36,relax=(from,to,c,p)=>{if(c<(cost.get(to)??Infinity)){cost.set(to,c);prev.set(to,from);heap.push(c+h(p),to)}},into=new Map();
 // Entry points get ids of their own: 'a0' on the way out of the start, 'b0' on the way into the goal.
 A.forEach((c,i)=>{const id='a'+i,k=rough(a,c.q);points.set(id,c.q);prev.set(id,-1);cost.set(id,k);heap.push(k+h(c.q),id)});B.forEach((c,i)=>{const id='b'+i;points.set(id,c.q);for(const n of [c.edge.a,c.edge.b])(into.get(n)||into.set(n,[]).get(n)).push([id,distance(N[n],c.q)])});
 if(direct)relax(-1,goal,rough(a,b),b);const pt=id=>typeof id==='number'?N[id]:points.get(id);
 while(heap.size){const id=heap.pop();if(done.has(id))continue;done.add(id);if(id===goal)break;const c=cost.get(id);
  if(typeof id==='number'){for(const[to,k]of links[id])if(!done.has(to))relax(id,to,c+k,N[to]);for(const[to,k]of into.get(id)||[])relax(id,to,c+k,points.get(to))}
  else if(id[0]==='a'){const e=A[+id.slice(1)],q=e.q;for(const n of [e.edge.a,e.edge.b])relax(id,n,c+distance(q,N[n]),N[n]);B.forEach((o,i)=>{if(o.edge===e.edge)relax(id,'b'+i,c+distance(q,o.q),o.q)})}
  else relax(id,goal,c+rough(points.get(id),b),b)}
 if(!done.has(goal))return[];const out=[{x:b.x,z:b.z}];for(let i=prev.get(goal);i!==-1&&i!==undefined;i=prev.get(i)){const p=pt(i);out.unshift({x:p.x,z:p.z})}return out;
}
export function sidewalkGraph(boxes,graph=ROAD_GRAPH,firstId=0){
 const nodes=[],segments=[];
 for(const edge of graph.edges){const a=graph.nodes[edge.a],b=graph.nodes[edge.b],r=edge.road,len=distance(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  if(r.path)continue;const sides=[];
  const crossDistance=n=>{const other=(graph.roads||ROAD_DATA).find(o=>o.axis!==r.axis&&n.roads.includes(o.id));return other?other.width/2+2.1:n.radius};
  const first=crossDistance(a),last=len-crossDistance(b),positions=[first];for(let t=first+8;t<last-.1;t+=8)positions.push(t);if(last>first)positions.push(last);
  for(const side of [-1,1]){const list=[];const offset=r.width/2+r.sidewalk*.55;
   for(const t of positions){const p={x:a.x+dx*t+dz*offset*side,z:a.z+dz*t-dx*offset*side};if(!fits(p.x,p.z,0,'foot',boxes))continue;const id=nodes.length;nodes.push({id:id+firstId,...p,links:[],road:r.id});list.push(id)}
   for(let i=1;i<list.length;i++)if(visibleLine(nodes[list[i-1]],nodes[list[i]],boxes)){nodes[list[i]].links.push({to:list[i-1]+firstId});nodes[list[i-1]].links.push({to:list[i]+firstId})}
   sides.push(list);
  }
  for(const end of [0,-1]){if((end===0?a:b).roads.length<2)continue;const l=sides[0].at(end),ridx=sides[1].at(end);if(l!==undefined&&ridx!==undefined&&visibleLine(nodes[l],nodes[ridx],boxes)){nodes[l].links.push({to:ridx+firstId,cross:true,axis:r.axis==='x'?'z':'x'});nodes[ridx].links.push({to:l+firstId,cross:true,axis:r.axis==='x'?'z':'x'})}}
 }
 return nodes.filter(n=>n.links.length);
}
