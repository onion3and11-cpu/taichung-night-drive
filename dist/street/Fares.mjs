import {distance,fits} from '../core.mjs';
import {roadRoute} from '../world/RoadGraph.mjs';
import {isleOf,countyOf} from '../data/havens.mjs';
import {DROPS} from './story.mjs';
// Who wants a cab around here? People stand by ground-level roads that a car can really reach: on the same island,
// in the same county and on the same connected net of streets as the cab. If there is nobody, there is nobody.
export const NEAR=500;
const nets=new WeakMap(),ground=e=>!e.road.freeway,low=n=>!((n.h||0)>.6);
// Which streets hang together. Asked for once per map.
function net(graph){let m=nets.get(graph);if(m)return m;const up=graph.nodes.map((_,i)=>i),root=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i};for(const e of graph.edges)up[root(e.a)]=root(e.b);const size=new Map();for(const e of graph.edges){const r=root(e.a);size.set(r,(size.get(r)||0)+distance(graph.nodes[e.a],graph.nodes[e.b]))}m={root,size};nets.set(graph,m);return m}
const foot=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));return{x:a.x+dx*t,z:a.z+dz*t,h:(a.h||0)+((b.h||0)-(a.h||0))*t}};
// The street a point belongs to, or null out in the fields.
export function streetOf(graph,p,range=60){let best=null;const N=graph.nodes;for(const e of graph.edgesNear?.(p,range+80)||graph.edges){const q=foot(p,N[e.a],N[e.b]),d=distance(p,q);if(d<range&&Math.abs(q.h-(p.deck||0))<2.5&&(!best||d<best.d))best={e,d,q}}return best}
export const legLength=(from,path)=>{let at=from,l=0;for(const q of path){l+=distance(at,q);at=q}return l};
// Stopping places along the streets around a point.
export function kerbs(game,p,min,max){const g=game.trafficManager.graph,N=g.nodes,out=[];for(const e of g.edgesNear?.(p,max)||g.edges){if(!ground(e)||!low(N[e.a])||!low(N[e.b]))continue;const a=N[e.a],b=N[e.b],l=distance(a,b),r=e.road;if(l<24)continue;const ux=(b.x-a.x)/l,uz=(b.z-a.z)/l,off=r.lanes>2?5:Math.min(3,r.width*.24);
  for(let s=14;s<l-10;s+=Math.max(26,Math.min(70,l/6)))for(const k of[1,-1]){const q={x:a.x+ux*s-uz*off*k,z:a.z+uz*s+ux*off*k,yaw:Math.atan2(ux*k,uz*k),e},d=distance(q,p);if(d>=min&&d<=max)out.push(q)}}return out}
export function reachable(game,from,to){const graph=game.trafficManager.graph,a=streetOf(graph,from),b=streetOf(graph,to);if(!a||!b)return null;const n=net(graph);if(n.root(a.e.a)!==n.root(b.e.a))return null;const path=roadRoute(from,to,game.boxes,graph);if(!path.length)return null;const isle=isleOf(from.x,from.z);if(path.some(q=>isleOf(q.x,q.z)!==isle))return null;return{path,length:legLength(from,path)}}
// One fare: where the passenger waits, where the trip goes and how long both legs are. Null when nobody around needs a ride.
export function findFare(game){const p=game.player,isle=isleOf(p.x,p.z),county=countyOf(p.x,p.z),here=q=>isleOf(q.x,q.z)===isle&&countyOf(q.x,q.z)===county,dry=q=>!game.boxes.water?.(q.x,q.z)&&fits(q.x,q.z,q.yaw||0,'car',game.boxes)&&!game.boxes.decks?.under?.(q.x,q.z,1),shuffle=l=>{for(let i=l.length-1;i>0;i--){const j=Math.floor(game.random()*(i+1));[l[i],l[j]]=[l[j],l[i]]}return l};
 const known=DROPS.filter(here),stands=(at,min,max)=>[...shuffle(known.filter(d=>distance(d,at)>min&&distance(d,at)<max)),...shuffle(kerbs(game,at,min,max).filter(q=>here(q)&&dry(q)))];
 let tries=0;for(const[min,max]of[[45,260],[45,NEAR],[NEAR,900]])for(const a of stands(p,min,max).slice(0,7)){if(++tries>16)return null;const one=reachable(game,p,a);if(!one||one.length>max*2.4+80)continue;
  for(const[lo,hi]of[[170,760],[90,760]])for(const b of stands(a,lo,hi).slice(0,6)){const two=reachable(game,a,b);if(!two||two.length>1900)continue;return{a:{x:a.x,z:a.z},b:{x:b.x,z:b.z},first:one.length,second:two.length}}}
 return null}
