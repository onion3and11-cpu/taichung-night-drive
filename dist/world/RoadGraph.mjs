import {ROAD_DATA,roadPoint} from '../data/roads.mjs';
import {distance,visibleLine,fits,segmentHitsBox,segmentCandidates,clamp} from '../core.mjs';

export function buildRoadGraph(roads=ROAD_DATA,paths=[]){
 const nodes=[],edges=[],lanes=[],lookup=new Map();
 const node=(p,r)=>{const key=p.x+','+p.z;let n=lookup.get(key);if(!n){n={id:nodes.length,...p,roads:[],out:[],radius:0};nodes.push(n);lookup.set(key,n)}if(!n.roads.includes(r.id))n.roads.push(r.id);n.radius=Math.max(n.radius,r.width/2+2);return n};
 for(const r of roads){
  const cuts=new Set([r.start,r.end]);
  for(const other of roads){if(other.axis===r.axis)continue;if(other.fixed>=r.start&&other.fixed<=r.end&&r.fixed>=other.start&&r.fixed<=other.end)cuts.add(other.fixed)}for(const p of paths)for(const q of [p.points[0],p.points.at(-1)])if(q[r.axis==='x'?'z':'x']===r.fixed&&q[r.axis]>=r.start&&q[r.axis]<=r.end)cuts.add(q[r.axis]);
  const ordered=[...cuts].sort((a,b)=>a-b).map(t=>node(roadPoint(r,t),r));
  for(let i=0;i<ordered.length-1;i++)edges.push({a:ordered[i].id,b:ordered[i+1].id,road:r});
 }
 for(const r of paths)for(let i=1;i<r.points.length;i++)edges.push({a:node(r.points[i-1],r).id,b:node(r.points[i],r).id,road:r});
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
    const lane={id:lanes.length,from:from.id,to:to.id,road:r,start,end,dx,dz,length:distance(start,end),yaw:Math.atan2(dx,dz)};
    lanes.push(lane);from.out.push(lane.id);
   }
 }
 // On a bend the next piece simply carries on; only real junctions need a turn.
 for(const l of lanes)if(l.road.path&&nodes[l.to].roads.length===1){const n=nodes[l.to].out.map(i=>lanes[i]).find(o=>o.to!==l.from);if(n)l.next=n.id;l.dx=(l.end.x-l.start.x)/l.length;l.dz=(l.end.z-l.start.z)/l.length;l.yaw=Math.atan2(l.dx,l.dz)}
 return{nodes,edges,lanes,roads,paths};
}
// Offset point at a joint of a curve, on the right-hand side of travel (way 1 follows the points, -1 runs back).
function mitre(n,edge,r,way,offset){const i=r.points.findIndex(p=>p.x===n.x&&p.z===n.z),a=r.points[Math.max(0,i-1)],b=r.points[Math.min(r.points.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,dx=(b.x-a.x)/l*way,dz=(b.z-a.z)/l*way;return{x:n.x-dz*offset,z:n.z+dx*offset}}
export const ROAD_GRAPH=buildRoadGraph();
export function signalPhase(axis,time){const p=((time%24)+24)%24;return axis==='x'?p<10:p>=12&&p<22}
export function nearestRoadNode(p){return ROAD_GRAPH.nodes.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)}

const onEdge=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);return{x:a.x+dx*t,z:a.z+dz*t}};
export function roadRoute(a,b,boxes,graph=ROAD_GRAPH){
 // Connect to the nearest visible point along a road, not only its intersections.
 // A player behind a street frontage can reach the road even when both junctions are hidden.
 const region=(boxes.extents||boxes.regions)?.find(r=>a.x>=r.minX&&a.x<=r.maxX&&a.z>=r.minZ&&a.z<=r.maxZ);
 if(region&&(b.x<region.minX||b.x>region.maxX||b.z<region.minZ||b.z>region.maxZ))return[];
 const edges=region?graph.edges.filter(e=>{const n=graph.nodes[e.a];return n.x>=region.minX&&n.x<=region.maxX&&n.z>=region.minZ&&n.z<=region.maxZ}):graph.edges;
 const clear=(p,q)=>{for(const o of segmentCandidates(p,q,boxes,.43))if(o.solid!==false&&segmentHitsBox(p,q,o,.43))return false;return true};
 // Across open country a straight line is only worth it over a short distance or along the asphalt itself.
 const wild=a.x<-1900||b.x<-1900,long=distance(a,b),paved=(p,q)=>{const n=Math.max(2,Math.ceil(distance(p,q)/16));let on=0;for(let i=1;i<n;i++){const s={x:p.x+(q.x-p.x)*i/n,z:p.z+(q.z-p.z)*i/n};if(edges.some(e=>{const u=graph.nodes[e.a],v=graph.nodes[e.b],w=e.road.width/2+1.5;if(s.x<Math.min(u.x,v.x)-w||s.x>Math.max(u.x,v.x)+w||s.z<Math.min(u.z,v.z)-w||s.z>Math.max(u.z,v.z)+w)return false;return distance(s,onEdge(s,u,v))<w}))on++}return on/(n-1)};
 const rough=(p,q)=>{const d=distance(p,q);return!wild||d<22?d:d*(1+1.9*(1-paved(p,q)))},direct=clear(a,b);if(direct&&(!wild||long<40||paved(a,b)>.75))return[{x:b.x,z:b.z}];
 const nodes=graph.nodes.map(n=>({x:n.x,z:n.z})),links=nodes.map(()=>[]);
 const add=p=>{nodes.push({x:p.x,z:p.z});links.push([]);return nodes.length-1};
 const start=add(a),goal=add(b),join=(u,v,far=false)=>{const cost=far?rough(nodes[u],nodes[v]):distance(nodes[u],nodes[v]);links[u].push({to:v,cost});links[v].push({to:u,cost})};
 // Try the closest streets first. On a large map, sight lines to streets far beyond the first visible one are wasted work.
 const reach=new Map([start,goal].map(id=>{const p=nodes[id],found=new Map();let limit=Infinity;for(const c of edges.map(edge=>{const q=onEdge(p,nodes[edge.a],nodes[edge.b]);return{edge,q,d:distance(p,q)}}).sort((u,v)=>u.d-v.d)){if(c.d>limit)break;if(clear(p,c.q)){found.set(c.edge,c.q);limit=Math.min(limit,c.d*3+110)}}return[id,found]}));
 if(direct)join(start,goal,true);for(const edge of edges){const from=nodes[edge.a],points=[edge.a,edge.b];
  for(const id of [start,goal]){const q=reach.get(id).get(edge);if(q){const link=add(q);points.push(link);join(id,link,true)}}
  points.sort((u,v)=>distance(nodes[u],from)-distance(nodes[v],from));for(let i=1;i<points.length;i++)join(points[i-1],points[i]);
 }
 const cost=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),open=new Set([start]);cost[start]=0;
 while(open.size){let id=-1;for(const v of open)if(id<0||cost[v]<cost[id])id=v;open.delete(id);if(id===goal)break;for(const link of links[id]){const next=cost[id]+link.cost;if(next<cost[link.to]){cost[link.to]=next;prev[link.to]=id;open.add(link.to)}}}
 if(!Number.isFinite(cost[goal]))return[];const out=[];for(let i=goal;i!==start;i=prev[i])out.unshift(nodes[i]);return out;
}
export function sidewalkGraph(boxes,graph=ROAD_GRAPH){
 const nodes=[],segments=[];
 for(const edge of graph.edges){const a=graph.nodes[edge.a],b=graph.nodes[edge.b],r=edge.road,len=distance(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  if(r.path)continue;const sides=[];
  const crossDistance=n=>{const other=(graph.roads||ROAD_DATA).find(o=>o.axis!==r.axis&&n.roads.includes(o.id));return other?other.width/2+2.1:n.radius};
  const first=crossDistance(a),last=len-crossDistance(b),positions=[first];for(let t=first+8;t<last-.1;t+=8)positions.push(t);if(last>first)positions.push(last);
  for(const side of [-1,1]){const list=[];const offset=r.width/2+r.sidewalk*.55;
   for(const t of positions){const p={x:a.x+dx*t+dz*offset*side,z:a.z+dz*t-dx*offset*side};if(!fits(p.x,p.z,0,'foot',boxes))continue;const id=nodes.length;nodes.push({id,...p,links:[],road:r.id});list.push(id)}
   for(let i=1;i<list.length;i++)if(visibleLine(nodes[list[i-1]],nodes[list[i]],boxes)){nodes[list[i]].links.push({to:list[i-1]});nodes[list[i-1]].links.push({to:list[i]})}
   sides.push(list);
  }
  for(const end of [0,-1]){if((end===0?a:b).roads.length<2)continue;const l=sides[0].at(end),ridx=sides[1].at(end);if(l!==undefined&&ridx!==undefined&&visibleLine(nodes[l],nodes[ridx],boxes)){nodes[l].links.push({to:ridx,cross:true,axis:r.axis==='x'?'z':'x'});nodes[ridx].links.push({to:l,cross:true,axis:r.axis==='x'?'z':'x'})}}
 }
 return nodes.filter(n=>n.links.length);
}
