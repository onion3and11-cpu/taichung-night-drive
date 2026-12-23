import {ROAD_DATA,roadPoint} from '../data/roads.mjs';
import {distance,visibleLine,fits,segmentHitsBox,segmentCandidates,clamp} from '../core.mjs';

export function buildRoadGraph(roads=ROAD_DATA){
 const nodes=[],edges=[],lanes=[],lookup=new Map();
 const node=(p,r)=>{const key=p.x+','+p.z;let n=lookup.get(key);if(!n){n={id:nodes.length,...p,roads:[],out:[],radius:0};nodes.push(n);lookup.set(key,n)}if(!n.roads.includes(r.id))n.roads.push(r.id);n.radius=Math.max(n.radius,r.width/2+2);return n};
 for(const r of roads){
  const cuts=new Set([r.start,r.end]);
  for(const other of roads){if(other.axis===r.axis)continue;if(other.fixed>=r.start&&other.fixed<=r.end&&r.fixed>=other.start&&r.fixed<=other.end)cuts.add(other.fixed)}
  const ordered=[...cuts].sort((a,b)=>a-b).map(t=>node(roadPoint(r,t),r));
  for(let i=0;i<ordered.length-1;i++)edges.push({a:ordered[i].id,b:ordered[i+1].id,road:r});
 }
 // All crossing widths must be known before lane endpoints are trimmed.
 for(const edge of edges){
   const a=nodes[edge.a],b=nodes[edge.b],r=edge.road;
   for(const [from,to] of [[a,b],[b,a]]){
    const len=distance(from,to),dx=(to.x-from.x)/len,dz=(to.z-from.z)/len,offset=r.lanes>2?5:Math.min(3,r.width*.24);
    const crossingWidth=n=>Math.max(0,...roads.filter(other=>other.axis!==r.axis&&n.roads.includes(other.id)).map(other=>other.width/2));
    const entry=crossingWidth(from)?crossingWidth(from)+4.5:from.radius,stop=crossingWidth(to)?crossingWidth(to)+12.2:to.radius;
    const start={x:from.x+dx*entry-dz*offset,z:from.z+dz*entry+dx*offset};
    const end={x:to.x-dx*stop-dz*offset,z:to.z-dz*stop+dx*offset};
    const lane={id:lanes.length,from:from.id,to:to.id,road:r,start,end,dx,dz,length:distance(start,end),yaw:Math.atan2(dx,dz)};
    lanes.push(lane);from.out.push(lane.id);
   }
 }
 return{nodes,edges,lanes,roads};
}
export const ROAD_GRAPH=buildRoadGraph();
export function signalPhase(axis,time){const p=((time%24)+24)%24;return axis==='x'?p<10:p>=12&&p<22}
export function nearestRoadNode(p){return ROAD_GRAPH.nodes.reduce((a,b)=>distance(a,p)<distance(b,p)?a:b)}

export function roadRoute(a,b,boxes,graph=ROAD_GRAPH){
 // Connect to the nearest visible point along a road, not only its intersections.
 // A player behind a street frontage can reach the road even when both junctions are hidden.
 const region=boxes.regions?.find(r=>a.x>=r.minX&&a.x<=r.maxX&&a.z>=r.minZ&&a.z<=r.maxZ);
 if(region&&(b.x<region.minX||b.x>region.maxX||b.z<region.minZ||b.z>region.maxZ))return[];
 const edges=region?graph.edges.filter(e=>{const n=graph.nodes[e.a];return n.x>=region.minX&&n.x<=region.maxX&&n.z>=region.minZ&&n.z<=region.maxZ}):graph.edges;
 const clear=(p,q)=>{for(const o of segmentCandidates(p,q,boxes,.43))if(o.solid!==false&&segmentHitsBox(p,q,o,.43))return false;return true};
 if(clear(a,b))return[{x:b.x,z:b.z}];
 const nodes=graph.nodes.map(n=>({x:n.x,z:n.z})),links=nodes.map(()=>[]);
 const add=p=>{nodes.push({x:p.x,z:p.z});links.push([]);return nodes.length-1};
 const start=add(a),goal=add(b),join=(u,v)=>{const cost=distance(nodes[u],nodes[v]);links[u].push({to:v,cost});links[v].push({to:u,cost})};
 // Try the closest streets first. On a large map, sight lines to streets far beyond the first visible one are wasted work.
 const reach=new Map([start,goal].map(id=>{const p=nodes[id],found=new Map();let limit=Infinity;for(const c of edges.map(edge=>{const r=edge.road,q=roadPoint(r,clamp(p[r.axis],nodes[edge.a][r.axis],nodes[edge.b][r.axis]));return{edge,q,d:distance(p,q)}}).sort((u,v)=>u.d-v.d)){if(c.d>limit)break;if(clear(p,c.q)){found.set(c.edge,c.q);limit=Math.min(limit,c.d*3+110)}}return[id,found]}));
 for(const edge of edges){const r=edge.road,from=nodes[edge.a],to=nodes[edge.b],points=[edge.a,edge.b];
  for(const id of [start,goal]){const q=reach.get(id).get(edge);if(q){const link=add(q);points.push(link);join(id,link)}}
  points.sort((u,v)=>nodes[u][r.axis]-nodes[v][r.axis]);for(let i=1;i<points.length;i++)join(points[i-1],points[i]);
 }
 const cost=nodes.map(()=>Infinity),prev=nodes.map(()=>-1),open=new Set([start]);cost[start]=0;
 while(open.size){const id=[...open].reduce((u,v)=>cost[u]<cost[v]?u:v);open.delete(id);if(id===goal)break;for(const link of links[id]){const next=cost[id]+link.cost;if(next<cost[link.to]){cost[link.to]=next;prev[link.to]=id;open.add(link.to)}}}
 if(!Number.isFinite(cost[goal]))return[];const out=[];for(let i=goal;i!==start;i=prev[i])out.unshift(nodes[i]);return out;
}
export function sidewalkGraph(boxes,graph=ROAD_GRAPH){
 const nodes=[],segments=[];
 for(const edge of graph.edges){const a=graph.nodes[edge.a],b=graph.nodes[edge.b],r=edge.road,len=distance(a,b),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;
  const sides=[];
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
