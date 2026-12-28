// One answer to "what is underfoot here, at this height?" for legs, bullets, the camera and the picture: raised roads
// (data/decks.mjs) together with stairs, landings and upper floors. A strip runs from a (height ya) to b (height yb).
import {DECKS} from '../data/decks.mjs';
const CELL=16,cells=new Map(),groups=new Map(),key=(i,j)=>(i+8192)*16384+j+8192,NONE=[];
const EDGE=.4;
export const RISE=.46,SLAB=.28,HEAD=1.82,RAIL=1.0;
const at=(x,z)=>cells.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||NONE;
function each(s,f){const m=s.w+1.2,x0=Math.min(s.a.x,s.b.x)-m,x1=Math.max(s.a.x,s.b.x)+m,z0=Math.min(s.a.z,s.b.z)-m,z1=Math.max(s.a.z,s.b.z)+m;for(let i=Math.floor(x0/CELL);i<=Math.floor(x1/CELL);i++)for(let j=Math.floor(z0/CELL);j<=Math.floor(z1/CELL);j++)f(key(i,j))}
// Where a point lies on a strip: t along it, d beside it (left +), y its height there.
const q={t:0,d:0,y:0,raw:0};
function on(s,x,z){const dx=x-s.a.x,dz=z-s.a.z;q.raw=dx*s.ux+dz*s.uz;q.d=dx*s.uz-dz*s.ux;q.t=Math.max(0,Math.min(s.l,q.raw));q.y=s.ya+(s.yb-s.ya)*q.t/s.l;return q}
const over=(s,x,z,e=.02)=>{on(s,x,z);return q.raw>=-e&&q.raw<=s.l+e&&Math.abs(q.d)<=s.w+e};
let wheels=false;const paved=new Map();
export const FLOORS={
 // id: what it belongs to. rail: sides that stop a person ('l','r','a','b'). ground: how high the pavement is drawn at the foot.
 put(id,strips){this.drop(id);const list=strips.map(s=>{const l=Math.hypot(s.b.x-s.a.x,s.b.z-s.a.z)||.01;return{...s,id,l,ux:(s.b.x-s.a.x)/l,uz:(s.b.z-s.a.z)/l,rail:s.rail||'',flight:Math.abs(s.yb-s.ya)>.05}});groups.set(id,list);for(const s of list)each(s,k=>{const c=cells.get(k);c?c.push(s):cells.set(k,[s])});return list},
 drop(id){const old=groups.get(id);if(!old)return;groups.delete(id);for(const s of old)each(s,k=>{const c=cells.get(k)?.filter(o=>o!==s);c?.length?cells.set(k,c):cells.delete(k)})},
 has:id=>groups.has(id),strips:id=>groups.get(id)||NONE,ids:()=>[...groups.keys()],
 wheels(v){wheels=v},
 // Paving laid on open ground: how high it is drawn there, or null.
 pave(x,z,w,d,yaw=0,y=.02){const p={x,z,w:w/2,d:d/2,c:Math.cos(yaw),n:Math.sin(yaw),y},m=Math.hypot(w,d)/2;for(let i=Math.floor((x-m)/CELL);i<=Math.floor((x+m)/CELL);i++)for(let j=Math.floor((z-m)/CELL);j<=Math.floor((z+m)/CELL);j++){const k=key(i,j);paved.has(k)?paved.get(k).push(p):paved.set(k,[p])}},
 paveAt(x,z){for(const p of paved.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))||NONE){const dx=x-p.x,dz=z-p.z;if(Math.abs(dx*p.c-dz*p.n)<=p.w&&Math.abs(dx*p.n+dz*p.c)<=p.d)return p.y}return null},
 near:(x,z)=>DECKS.near(x,z)||at(x,z).length>0,
 under:(x,z,pad)=>DECKS.under(x,z,pad),
 above(x,z,h=0){let best=DECKS.above(x,z,h);for(const s of at(x,z))if(over(s,x,z)&&q.y>h+1.3&&(best===null||q.y<best))best=q.y;return best},
 floor(x,z,h=0,step=.75,car=false){let best=DECKS.floor(x,z,h,step);const r=Math.min(step,RISE);for(const s of at(x,z))if(!(car&&s.ramp)&&over(s,x,z)&&q.y<=h+r&&q.y>best)best=q.y;return best},
 // The strip someone stands on, if any.
 strip(x,z,h){let best=null,y=-1;for(const s of at(x,z))if(over(s,x,z)&&Math.abs(q.y-h)<RISE&&q.y>y){best=s;y=q.y}return best},
 // How much higher the picture is than the flat plane at the foot of a flight; nothing at its top.
 lead(x,z,h){const s=this.strip(x,z,h);if(!s?.ground)return 0;on(s,x,z);return s.ground*Math.max(0,1-q.y/1.2)},
 // Someone who walks at a flight a little off its middle: which way leads in between the banisters.
 guide(x,z,h,dx,dz){for(const s of at(x+dx*.6,z+dz*.6)){if(!s.flight||!s.rail)continue;const go=dx*s.ux+dz*s.uz;if(Math.abs(go)<.6)continue;on(s,x,z);const d=q.d,raw=q.raw,end=go>0?raw:s.l-raw,y=go>0?s.ya:s.yb;if(end<-.9||end>.9||Math.abs(y-h)>RISE+.2||Math.abs(d)<s.w-.46||Math.abs(d)>s.w+.4)continue;const k=-Math.sign(d);return{x:s.uz*k,z:-s.ux*k}}return null},
 slope(x,z,h,yaw){const s=this.strip(x,z,h);return s?.flight?(s.yb-s.ya)/s.l*(Math.sin(yaw)*s.ux+Math.cos(yaw)*s.uz):0},
 // Can a body of radius r not be here? h: the surface it is held on (0 on the ground); level: its feet when higher.
 blocks(x,z,r,h=0,level=0){const list=at(x,z);if(!list.length)return DECKS.blocks(x,z,r,h,level,wheels?.05:EDGE);const feet=Math.max(h,level);let held=false;
  for(const s of list){on(s,x,z);const inside=q.raw>=-.02&&q.raw<=s.l+.02,beside=Math.abs(q.d),y=q.y;
   if(wheels){if(!s.mobile&&!s.ramp&&q.raw>-r&&q.raw<s.l+r&&beside<s.w+r&&y<feet+3&&y>feet-1)return true;continue}
   if(inside&&beside<=s.w&&Math.abs(y-feet)<=RISE+.04){held=true;
    // At the edge of what one stands on: a railing, except where another strip goes on.
    if(y>.12||s.wall){if(q.d>s.w-r&&s.rail.includes('l')||q.d<r-s.w&&s.rail.includes('r')||q.raw<r&&s.rail.includes('a')||q.raw>s.l-r&&s.rail.includes('b'))return true}continue}
   if(q.raw<-r*.4||q.raw>s.l+r*.4||beside>s.w+r)continue;
   // Its body and its railing are in the way of whoever is not on it: too low to walk under, too high to step on.
   const side=beside>s.w-.02,top=y+(s.rail&&side&&(s.rail.includes(q.d>0?'l':'r'))?RAIL:0),low=s.flight&&s.solid?-1:y-SLAB;
   if(low<feet+HEAD&&top>feet+RISE+.04&&(!side||top>y||y>feet+RISE+.04))return true}
  if(held)return false;if(wheels)return DECKS.blocks(x,z,r,h,level);
  return h>.8&&!DECKS.near(x,z)?true:DECKS.blocks(x,z,r,h,level,EDGE)},
 hits(x,z,r,h0,h1){if(DECKS.hits(x,z,r,h0,h1))return true;for(const s of at(x,z)){on(s,x,z);if(q.raw>-r&&q.raw<s.l+r&&Math.abs(q.d)<s.w+r&&q.y>h0+.4&&q.y-SLAB<h1)return true}return false},
 // Bullets: distance to the first strip a ray meets, or null. The slab is a hand thick; railings let shots through.
 ray(o,d,range){let best=null;const seen=new Set(),step=CELL*.5,flat=Math.hypot(d.x,d.z);for(let k=0,n=flat*range/step+1;k<=n;k++){const t=Math.min(range,flat>1e-6?k*step/flat:0);for(const s of at(o.x+d.x*t,o.z+d.z*t)){if(seen.has(s))continue;seen.add(s);const g=(s.yb-s.ya)/s.l,along=d.x*s.ux+d.z*s.uz,h0=o.y-(s.ya+g*((o.x-s.a.x)*s.ux+(o.z-s.a.z)*s.uz)),v=d.y-g*along;if(Math.abs(v)<1e-6)continue;for(const off of[0,-SLAB]){const t2=(off-h0)/v;if(t2<=.02||t2>range||best!==null&&t2>=best)continue;if(over(s,o.x+d.x*t2,o.z+d.z*t2,0))best=t2}}}return best},
 // Someone on one level after someone on another: the way leads over the stairs that join the two.
 way(from,to,hTo=to.deck||0){const h=from.deck||0;if(Math.abs(hTo-h)<.7)return null;const up=hTo>h,goal=up?this.strip(to.x,to.z,hTo):this.strip(from.x,from.z,h);if(!goal)return null;const list=groups.get(goal.id).filter(s=>s.flight);if(!list.length)return null;
  const here=this.strip(from.x,from.z,h);if(here?.flight&&here.id===goal.id){const e=up?here.b:here.a;return{x:e.x+here.ux*(up?.5:-.9),z:e.z+here.uz*(up?.5:-.9)}}
  const f=list.reduce((a,b)=>up?(a.ya<=b.ya?a:b):(a.yb>=b.yb?a:b)),foot={x:f.a.x-f.ux*.9,z:f.a.z-f.uz*.9},head={x:f.b.x+f.ux*.5,z:f.b.z+f.uz*.5},door=up?foot:head;on(f,from.x,from.z);const there=Math.abs(q.d)<f.w-.4&&(up?q.raw>-1.6&&q.raw<1:q.raw>f.l-1&&q.raw<f.l+1.4);if(!there&&Math.hypot(from.x-door.x,from.z-door.z)<90)return door;const e=up?f.b:f.a;return{x:e.x,z:e.z}}
};
