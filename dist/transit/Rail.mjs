// Trains keep to one clock: the same moment always finds every train of a line in the same place.
import {LINES,lineById,trackAt} from '../data/routes.mjs';
export const CARS={metro:{gap:20.7,floor:1.02,acc:1.4},tra:{gap:20.7,floor:1.12,acc:2.2},hsr:{gap:26.1,floor:1.22,acc:5.5}},DWELL=7;
// Time to cover d metres from rest to rest, and where the train is after t seconds.
export function legTime(d,v,a){const r=v*v/a;return d>r?d/v+v/a:2*Math.sqrt(d/a)}
export function legAt(d,v,a,t){const T=legTime(d,v,a),r=v*v/a;if(t<=0)return{s:0,v:0};if(t>=T)return{s:d,v:0};if(d>r){const ta=v/a;if(t<ta)return{s:a*t*t/2,v:a*t};if(t>T-ta){const q=T-t;return{s:d-a*q*q/2,v:a*q}}return{s:r/2+v*(t-ta),v}}const h=T/2;return t<h?{s:a*t*t/2,v:a*t}:{s:d-a*(T-t)*(T-t)/2,v:a*(T-t)}}
// The list of stops a train passes between two stations, the short way round on the loop.
export function journey(line,from,to){const N=line.stops.length,a=line.stops.findIndex(s=>s.id===from),b=line.stops.findIndex(s=>s.id===to);if(a<0||b<0||a===b)return null;let dir=Math.sign(b-a);if(line.loop){const fwd=((line.stops[b].s-line.stops[a].s)%line.length+line.length)%line.length;dir=fwd<=line.length/2?1:-1}
 const legs=[];let i=a,t=0,s=line.stops[a].s;const A=CARS[line.car].acc;while(i!==b){const j=line.loop?(i+dir+N)%N:i+dir,d=line.loop?(((line.stops[j].s-line.stops[i].s)*dir)%line.length+line.length)%line.length:Math.abs(line.stops[j].s-line.stops[i].s),T=legTime(d,line.speed,A);legs.push({from:i,to:j,s,d,t,T});t+=T;s+=d*dir;i=j;if(i!==b)t+=DWELL}return{line,dir,legs,duration:t,end:s,start:line.stops[a].s,stops:legs.map(l=>l.to)}}
export function rideAt(plan,t){const {legs,dir,line}=plan;t=Math.max(0,Math.min(plan.duration,t));for(let k=0;k<legs.length;k++){const l=legs[k];if(t<l.t+l.T||k===legs.length-1&&t<=l.t+l.T){const m=legAt(l.d,line.speed,CARS[line.car].acc,t-l.t);return{s:l.s+m.s*dir,v:m.v,leg:k,stop:null}}if(k<legs.length-1&&t<legs[k+1].t)return{s:l.s+l.d*dir,v:0,leg:k,stop:l.to,since:t-l.t-l.T}}const l=legs.at(-1);return{s:l.s+l.d*dir,v:0,leg:legs.length-1,stop:l.to,since:t-plan.duration}}
// ---- the ordinary service
const service=new Map();
function plan(line){if(service.has(line.id))return service.get(line.id);const A=CARS[line.car].acc,N=line.stops.length,legs=[];let t=0;const run=(i,j,dir)=>{const d=line.loop?(((line.stops[j].s-line.stops[i].s)*dir)%line.length+line.length)%line.length:Math.abs(line.stops[j].s-line.stops[i].s),T=legTime(d,line.speed,A);legs.push({s:line.stops[i].s,d,dir,t,T});t+=T+DWELL};
 if(line.loop){for(let i=0;i<N;i++)run(i,(i+1)%N,1)}else{for(let i=0;i<N-1;i++)run(i,i+1,1);t+=10;for(let i=N-1;i>0;i--)run(i,i-1,-1);t+=10}
 const every=line.car==='metro'?95:line.car==='hsr'?110:130,n=Math.max(2,Math.round(t/every)),p={line,legs,period:t,n};service.set(line.id,p);return p}
export function trains(line,clock,out=[]){const p=plan(line),both=line.loop?2:1;for(let b=0;b<both;b++)for(let k=0;k<p.n;k++){const t=(((clock+k*p.period/p.n+b*41)%p.period)+p.period)%p.period;let lo=0,hi=p.legs.length-1;while(lo<hi){const m=lo+hi+1>>1;p.legs[m].t<=t?lo=m:hi=m-1}const l=p.legs[lo],m=legAt(l.d,line.speed,CARS[line.car].acc,t-l.t);let s=l.s+m.s*l.dir,dir=l.dir;if(b){s=line.length-s;dir=-dir}out.push({line,s:line.loop?((s%line.length)+line.length)%line.length:s,dir,v:m.v,still:t>l.t+l.T,id:line.id+b+k})}return out}
export {LINES,lineById,trackAt};
