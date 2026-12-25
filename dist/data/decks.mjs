// Raised roads as surfaces: what can be driven on at a given height, what is in the way below, and where the railings are.
import {ROUTES} from './routes.mjs';
const CELL=32,cells=new Map(),key=(i,j)=>(i+4096)*8192+j+4096;
export const RAISED=ROUTES.filter(r=>r.raised);
for(const r of RAISED){const P=r.points,w=r.width/2;for(let i=1;i<P.length;i++){const ya=r.y[i-1],yb=r.y[i];if(Math.max(ya,yb)<.02)continue;const a=P[i-1],b=P[i],l=Math.hypot(b.x-a.x,b.z-a.z)||1,s={r,i,a,ya,yb,l,ux:(b.x-a.x)/l,uz:(b.z-a.z)/l,w},m=w+2.2;for(let x=Math.floor((Math.min(a.x,b.x)-m)/CELL);x<=Math.floor((Math.max(a.x,b.x)+m)/CELL);x++)for(let z=Math.floor((Math.min(a.z,b.z)-m)/CELL);z<=Math.floor((Math.max(a.z,b.z)+m)/CELL);z++){const k=key(x,z),c=cells.get(k);c?c.push(s):cells.set(k,[s])}}}
const NONE=[],at=(x,z)=>cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||NONE;
const hit={d:0,y:0};
function on(s,x,z){const dx=x-s.a.x,dz=z-s.a.z,raw=dx*s.ux+dz*s.uz,t=Math.max(0,Math.min(s.l,raw));
 // Only what lies beside the piece counts, not a round cap at its ends.
 if(raw<-1.8||raw>s.l+1.8){hit.d=1e9;hit.y=-1e9;return hit}hit.d=Math.hypot(dx-s.ux*t,dz-s.uz*t);hit.y=s.ya+(s.yb-s.ya)*t/s.l;return hit}
export const DECKS={
 near:(x,z)=>at(x,z).length>0,
 // The highest surface one can stand on from height h: a small step up is allowed, everything higher is overhead.
 floor(x,z,h=0,step=.75){let best=0;for(const s of at(x,z)){const q=on(s,x,z);if(q.d<=s.w+.4&&q.y<=h+step&&q.y>best)best=q.y}return best},
 // Is this spot under or beside a raised road?
 under(x,z,pad=0){for(const s of at(x,z)){const q=on(s,x,z);if(q.d<=s.w+pad)return true}return false},
 // Lowest surface overhead, or null.
 above(x,z,h=0){let best=null;for(const s of at(x,z)){const q=on(s,x,z);if(q.d<=s.w+.4&&q.y>h+1.3&&(best===null||q.y<best))best=q.y}return best},
 // h: the raised road something is on (0 on the ground). level: feet of someone in the air.
 blocks(x,z,r,h=0,level=0){const list=at(x,z);if(!list.length)return h>.8;let held=h<=.8;const L=Math.max(h,level);for(const s of list){const q=on(s,x,z);if(q.d>1e8)continue;if(h>.8&&Math.abs(q.y-h)<1.3){if(q.d<=s.w+.4-r)held=true;continue}if(q.y>L+.7&&q.y-.95<L+2.6&&q.d<s.w+.05+r*.95)return true}return!held},
 // Does anything between two heights touch the structure here?
 hits(x,z,r,h0,h1){for(const s of at(x,z)){const q=on(s,x,z);if(q.d<s.w+.6+r&&q.y>h0+.4&&q.y-1<h1)return true}return false}
};
export const heightOn=(r,i,t)=>r.y[i-1]+(r.y[i]-r.y[i-1])*t;
