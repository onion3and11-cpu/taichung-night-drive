import {clamp,angleDelta,fits,distance,bodiesOverlap,roomy} from '../core.mjs';
// Getting in and out, one limb at a time. Everything is measured from the vehicle (x to its left, z ahead), so a planted
// foot stays planted and a hand stays on the handle while the door swings. Getting out is the same move run backwards.
// w: half width, hz: hinge, len: door, y: bottom and top of the panel, top: window, floor, ez: where the climb begins.
const car=(o={})=>({w:.893,hz:.68,len:1.03,y:[.33,.95],top:1.36,floor:.20,flap:true,...o}),cab=(w,sz,floor,o={})=>({w,hz:sz+.75,len:.95,y:[floor-.12,floor+.85],top:floor+1.45,floor,flap:true,high:true,...o});
export const DOORS={
 sedan:car(),taxi:car(),cruiser:car(),coupe:car({hz:.62,top:1.2}),comet:car({w:.97,hz:.72,y:[.30,.80],top:1.08}),vintage:car({w:.74,hz:.60,len:.95,y:[.45,1.08],top:1.5,floor:.32}),
 van:car({w:.94,hz:1.36,len:.98,y:[.42,1.12],top:1.75,floor:.36}),ambulance:car({w:.985,hz:1.78,len:.95,y:[.48,1.24],top:1.85,floor:.48}),minitruck:car({w:.865,hz:1.92,len:.95,y:[.45,1.08],top:1.62,floor:.42}),
 garbage:cab(1.11,2.35,.78),firetruck:cab(1.17,2.62,1.12),dumper:cab(1.15,2.30,1.24),bus:cab(1.26,4.35,.45,{flap:false,only:-1,floor:.45}),
 jeep:{w:.83,floor:.62,high:true,bare:true,ez:-.05},
 heli:{w:.98,floor:.62,high:true,bare:true,ez:.34,reach:.44},plane:{w:.66,floor:.68,high:true,bare:true,ez:.36,reach:.46},
 forklift:{w:.56,floor:.62,high:true,bare:true,ez:.02,reach:.34},tug:{w:.68,floor:.54,high:true,bare:true,ez:.0,reach:.34},hauler:cab(1.2,3.22,1.12),stairs:cab(.96,2.0,.78),jet:{w:.90,floor:1.02,high:true,bare:true,ez:3.6,reach:.40},
 tank:{w:1.72,floor:1.60,high:true,bare:true,ez:-.10,reach:.42},lynx:cab(1.16,.02,.92),flyfish:cab(1.18,2.18,1.12),kite:{w:.86,floor:1.78,high:true,bare:true,ez:4.15,reach:.5},
 tractor:{w:.62,floor:.76,high:true,bare:true,ez:.10,reach:.34}
};
const SEDAN=[.37,-.20,.44];
let seats=null;export const useSeats=f=>{seats=f};
const seatOf=v=>seats?.(v)||(v.type==='bike'?{seat:-.24,mount:{saddle:.94,lean:.26,grip:[.315,1.09,.610],peg:[.17,.40,.50]}}:{seat:SEDAN});
// Where someone sits, as a point in the vehicle's space: across, hip height, ahead.
export function seatAt(v){if(v.model==='liner')return{x:.75,y:3.55,z:8.6};if(v.model==='jetski')return{x:0,y:.70,z:-.46};if(v.model==='balloon')return{x:0,y:1.32,z:0};const s=seatOf(v);return v.type==='bike'?{x:0,y:s.mount?.saddle??.94,z:s.seat??-.24}:{x:s.seat[0],y:s.seat[2],z:s.seat[1]}}
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t),mix=(a,b,t)=>a+(b-a)*t;
// Keys are [time, x, y, z, lift]; lift raises the middle of the step that ends there.
function at(keys,t){let a=keys[0],b=a;for(const k of keys){if(k[0]>=t){b=k;break}a=b=k}if(a===b||b[0]===a[0])return[b[1],b[2],b[3]];const q=clamp((t-a[0])/(b[0]-a[0]),0,1),u=ease(q);return[mix(a[1],b[1],u),mix(a[2],b[2],u)+(b[4]||0)*Math.sin(q*Math.PI),mix(a[3],b[3],u)]}
const at1=(keys,t)=>at(keys.map(k=>[k[0],k[1],0,0]),t)[0];
// A hand goes from one hold to the next: [time it arrives, point or function of time, strength].
function hold(list,t){let a=null,b=null;for(const h of list){if(h[0]<=t)a=h;else{b=h;break}}const pt=h=>typeof h[1]==='function'?h[1](t):h[1];if(!a)return{p:pt(b),k:0};if(!b)return{p:pt(a),k:a[2]??1};const go=Math.min(.24,b[0]-a[0]),u=ease((t-(b[0]-go))/go);if(u<=0)return{p:pt(a),k:a[2]??1};const p=pt(a),q=pt(b),ka=a[2]??1,kb=b[2]??1;if(ka===0)return{p:q,k:kb*u};if(kb===0)return{p,k:1-u};return{p:p.map((n,i)=>mix(n,q[i],u)),k:mix(ka,kb,u)}}
const REST=[0,0,0];
const PAUSE=.62;
// The whole move for one vehicle: how long, where the feet start, and where everything is at a given moment.
export function plan(v){
 const s=seatOf(v),m=s.mount;
 if(v.type==='bike'){
  const z=s.seat,H=m.saddle,helmet=v.model!=='bicycle'||true,T=1.22,stand=[.56,.0,z+.02],yaw0=-.42,g=m.grip,p=m.peg,W=[[g[0],g[1],z+g[2]],[-g[0],g[1],z+g[2]]];
  return{T,stand,yaw0,sides:[1,-1],free:.80,out:.74,door:()=>0,rig(t){
   const P=at([[0,.56,.935,z+.02],[.20,.40,.92,z],[.46,.17,Math.max(1.02,H+.05),z],[.70,0,H+.015,z],[.82,0,H,z]],t),fx=.36,near=at([[0,.60,.10,z+.10],[.70,.52,.10,z+.12],[.82,fx,.105,z+.16]],t),far=at([[0,.44,.10,z-.06],[.16,.44,.10,z-.10],[.44,.02,H+.10,z-.62,.05],[.66,-.34,.52,z-.10,.05],[.82,-p[0],p[1],z+p[2]]],t);
   const lean=at1([[0,.02],[.22,.30],[.46,.34],[.82,m.lean]],t),yaw=at1([[0,yaw0],[.24,-.18],[.60,0]],t),helm=t<=.80?0:clamp((t-.80)/.34,.001,1),lift=ease(clamp((t-.78)/.12,0,1))*(1-ease(clamp((t-1.10)/.12,0,1)));
   const up=(q,sx)=>{const e=ease(clamp((t-.82)/.24,0,1)),c=[P[0]+sx*.15,P[1]+mix(.36,.80,e),P[2]+mix(.34,.10,e)];return q.map((n,i)=>mix(n,c[i],lift))};
   return{P,yaw,lean:lean*(1-lift*.5),near,far,nearHand:{p:up(W[0],1),k:ease(t/.20)},farHand:{p:up(W[1],-1),k:ease((t-.06)/.22)},helm:helmet?helm:0,sit:ease((t-.45)/.3),pack:1,toe:(m.toe||0)}}};
 }
 const D=DOORS[v.model]||DOORS.sedan,[sx,sz,H]=s.seat,F=D.floor,w=D.w,lean1=m?m.lean:s.recline??-.12;
 const wheel=q=>m?[sx+q*m.grip[0],m.grip[1],sz+m.grip[2]]:[sx+q*.135,H+.37,sz+.40],foot=q=>m?[sx+q*m.peg[0],m.peg[1],sz+m.peg[2]]:[sx+q*.12,F+.10,sz+.62];
 const hx=w+.012,hz=D.hz,len=D.len,swing=1.12,edge=(a,r,y)=>[hx+Math.sin(a)*r+.03,y,hz-Math.cos(a)*r];
 if(!D.high){
  const T=1.52,door=t=>swing*(ease((t-.20)/.34)-ease((t-1.12)/.34)),zh=hz-len*.84,hy=D.y[1]-.13,S=[w+.50,0,zh-.32],yaw0=Math.atan2(w+.03-S[0],zh-S[2]),L=[Math.cos(yaw0),-Math.sin(yaw0)],duck=clamp((1.62-D.top)*1.5,.18,.72);
  return{T,stand:S,yaw0,sides:[1,-1],free:1.16,out:.52,flap:D,door,rig(t){
   const P=at([[0,S[0],.935,S[2]],[.20,S[0]-.03,.92,S[2]+.02],[.50,S[0]+.05,.925,S[2]-.05],[.76,w+.10,mix(.76,.86,clamp(D.top-1.3,0,1)),sz-.05],[1.00,sx+.02,H+.03,sz],[1.10,sx,H,sz]],t);
   return{P,yaw:at1([[0,yaw0],[.50,yaw0],[.78,-.60],[1.02,.32],[1.34,0]],t),lean:at1([[0,.02],[.18,.16],[.48,.05],[.76,duck],[1.0,duck*.55],[1.34,lean1]],t),
    near:at([[0,S[0]+.10*L[0],.10,S[2]+.10*L[1]],[.42,S[0]+.10*L[0],.10,S[2]+.10*L[1]],[.60,w+.30,.10,sz+.04,.09],[1.04,w+.30,.10,sz+.04],[1.32,...foot(1),.30]],t),
    far:at([[0,S[0]-.10*L[0],.10,S[2]-.10*L[1]],[.50,S[0]-.10*L[0],.10,S[2]-.10*L[1]],[.76,sx-.02,F+.12,sz+.44,.20],[1.05,...foot(-1)]],t),
    nearHand:hold([[0,REST,0],[.17,t=>edge(door(t),len*.84,hy)],[.56,t=>edge(door(t),len*.84,hy)],[.78,t=>edge(door(t),len*.62,D.y[1]+.03)],[.98,t=>edge(door(t),len*.55,D.y[1]+.02)],[1.18,t=>{const q=edge(door(t),len*.50,D.y[1]-.16);return[q[0]-.10,q[1],q[2]]}],[1.42,t=>{const q=edge(door(t),len*.50,D.y[1]-.16);return[q[0]-.10,q[1],q[2]]}],[T,wheel(1)]],t),
    farHand:hold([[0,REST,0],[.52,REST,0],[.80,[sx-.10,H+.40,sz+.40]],[T,wheel(-1)]],t),sit:ease((t-.78)/.25),pack:1-ease((t-.50)/.20),helm:0}}};
 }
 // Lorries and open cross-country vehicles: a hand on the frame, one foot on the step, up and in.
 const j=D.bare?.42:0,T=2.06-j,ez=D.ez??sz,out=D.reach||.46,door=t=>D.flap?swing*(ease((t-.20)/.34)-ease((t-1.62)/.36)):0,zh=D.flap?hz-len*.84:ez+.30,hy=D.flap?D.y[0]+.42:F+.5,S=[w+out,0,D.flap?zh-.32:ez-.02],yaw0=Math.atan2(w-S[0],D.bare?.10:zh-S[2]),L=[Math.cos(yaw0),-Math.sin(yaw0)],step=Math.max(.24,F*.46),rail=[w-.02,F+.95,ez+.52],K=q=>q-(q>.5?j:0);
 return{T,stand:S,yaw0,sides:D.only?[D.only]:[1,-1],free:T-.36,out:.56-j*.5,flap:D.flap?D:null,hole:D.only?D:null,door,rig(t){
  return{P:at([[0,S[0],.935,S[2]],[.50-j*.5,S[0],.925,S[2]-.02],[K(.88),w+.20,step+.74,ez+.02],[K(1.22),w-.16,F+.80,ez],[K(1.56),sx,H+.03,sz],[K(1.64),sx,H,sz]],t),
   yaw:at1([[0,yaw0],[.50-j*.5,yaw0],[K(.90),-1.15],[K(1.22),-.62],[K(1.56),.08],[K(1.74),0]],t),lean:at1([[0,.02],[.20,.12],[K(.88),.30],[K(1.22),.34],[K(1.56),.16],[K(1.78),lean1]],t),
   near:at([[0,S[0]+.10*L[0],.10,S[2]+.10*L[1]],[.46-j*.5,S[0]+.10*L[0],.10,S[2]+.10*L[1]],[K(.76),w+.10,step+.08,ez+.08,.10],[K(1.26),w+.10,step+.08,ez+.08],[K(1.66),...foot(1),.26]],t),
   far:at([[0,S[0]-.10*L[0],.10,S[2]-.10*L[1]],[K(.78),S[0]-.10*L[0],.10,S[2]-.10*L[1]],[K(1.14),w-.32,F+.12,ez+.16,D.bare?.42:.22],[K(1.50),...foot(-1),.06]],t),
   nearHand:hold(D.flap?[[0,REST,0],[.17,t=>edge(door(t),len*.84,hy)],[.56,t=>edge(door(t),len*.84,hy)],[.80,t=>edge(door(t),len*.66,F+.72)],[1.34,t=>edge(door(t),len*.55,F+.62)],[1.64,t=>edge(door(t),len*.5,F+.50)],[1.96,t=>edge(door(t),len*.5,F+.50)],[T,wheel(1)]]:[[0,REST,0],[.24,rail],[K(1.30),rail],[K(1.62),wheel(1)]],t),
   farHand:hold([[0,REST,0],[.42-j*.5,REST,0],[K(.80),[w-.10,F+.86,ez-.10]],[K(1.20),[sx-.05,H+.42,sz+.42]],[K(1.62),wheel(-1)]],t),sit:ease((t-K(1.2))/.3),pack:1-ease((t-(.5-j*.5))/.24),helm:0}}};
}
export const toWorld=(v,x,z)=>{const s=Math.sin(v.yaw),c=Math.cos(v.yaw);return{x:v.x+x*c+z*s,z:v.z-x*s+z*c}},toLocal=(v,q)=>{const dx=q.x-v.x,dz=q.z-v.z,s=Math.sin(v.yaw),c=Math.cos(v.yaw);return[dx*c-dz*s,dx*s+dz*c]};
// Which side, and the few steps there: round the bumper when it is in the way.
const long=v=>v.type==='bike'?.95:(v.long||2)+.15;
function route(v,from,stand,side){const P=[from],S=[stand[0]*side,stand[2]],out=Math.abs(S[0]),half=v.type==='bike'?.34:Math.max(.8,out-.5),end=long(v)+.42;let[x,z]=from;
 if(x*side<half+.1&&Math.abs(z)<end+.4&&!(x*side>0&&v.type==='bike')){const e=z>=(v.type==='bike'?-.2:0)?end:-end;if(x*side<-half-.02||Math.abs(z)<end-.5)P.push([Math.sign(x||-side)*Math.max(Math.abs(x),out),e*1]);P.push([side*out,e])}else if(x*side<half+.1)P.push([side*out,Math.sign(z)*Math.max(Math.abs(z)-.2,end)]);
 P.push(S);const Q=P.filter((p,i)=>!i||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>.05);return Q}
const run=P=>P.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-P[i][0],p[1]-P[i][1]),0);
const PACE=3.7;
export function begin(game,v,from,kind,jack=false){const M=plan(v),open=side=>{const q=standAt(v,side);return fits(q.x,q.z,0,'foot',game.boxes,.34,v.deck||0)&&!game.vehicles.some(o=>o!==v&&o.active!==false&&bodiesOverlap({...q,height:v.h||0},'foot',o,o.type))};
 const here=toLocal(v,from),pick=[...M.sides].sort((a,b)=>Math.hypot(here[0]-M.stand[0]*a,here[1]-M.stand[2])-Math.hypot(here[0]-M.stand[0]*b,here[1]-M.stand[2])),side=(kind==='out'?pick.find(s=>open(s)&&roomy(standAt(v,s),game.vehicles,game.boxes,v.h||0,v.deck||0)):undefined)??pick.find(open)??pick[0];
 if(kind==='in'){const path=route(v,here,M.stand,side),L=run(path),walk=L<.12?0:Math.min(1.7,L/PACE+.10);return{kind,vehicle:v.id,side,path,len:L,walk,t:0,hold:jack?PAUSE:0,dur:walk+M.T+(jack?PAUSE:0),free:walk+M.free+(jack?PAUSE:0),eject:jack?walk+.62:null,x:from.x,z:from.z,yaw:from.yaw}}
 const rate=1.22,to=standAt(v,side),drift=reachOut(M,v)-M.stand[0]>.03;return{...(drift?{to}:{}),kind,vehicle:v.id,side,t:0,rate,walk:0,hold:0,dur:M.T/rate,free:drift?M.T/rate*.94:(M.T-M.out)/rate,x:v.x,z:v.z,yaw:v.yaw,open:open(side)}}
const reachOut=(M,v)=>Math.max(M.stand[0],v.type==='bike'?.92:v.craft?1.65:1.40);
// Where the person ends up: clear of the bodywork, a half step out if the door was narrow.
export const standAt=(v,side)=>{const M=plan(v),q=toWorld(v,reachOut(M,v)*side,M.stand[2]);return{...q,yaw:angleDelta(0,v.yaw+M.yaw0*side)}};
// Everything needed to draw this moment, still measured from the vehicle.
export function frame(b,v,t=b.t){const M=plan(v),S=b.side;
 if(b.kind==='in'&&t<b.walk){const q=clamp(t/b.walk,0,1),d=b.len*(q<.85?q*1.06:mix(.901,1,ease((q-.85)/.15)*.5+(q-.85)/.15*.5));let left=d,i=1;while(i<b.path.length-1){const n=Math.hypot(b.path[i][0]-b.path[i-1][0],b.path[i][1]-b.path[i-1][1]);if(left<=n)break;left-=n;i++}const a=b.path[i-1],z=b.path[i],n=Math.hypot(z[0]-a[0],z[1]-a[1])||1,u=clamp(left/n,0,1);let yaw=Math.atan2(z[0]-a[0],z[1]-a[1]);const next=b.path[i+1];if(next&&n-left<.45){const y2=Math.atan2(next[0]-z[0],next[1]-z[1]);yaw+=angleDelta(yaw,y2)*ease(1-(n-left)/.45)*.5}else if(i>1&&left<.45){const p=b.path[i-2],y0=Math.atan2(a[0]-p[0],a[1]-p[1]);yaw+=angleDelta(yaw,y0)*ease(1-left/.45)*.5}
  const start=angleDelta(v.yaw,b.yaw),rest=b.walk-t;yaw+=angleDelta(yaw,start)*(1-ease(t/.16));yaw+=angleDelta(yaw,M.yaw0*S)*ease(1-rest/.22);return{walk:true,x:mix(a[0],z[0],u),z:mix(a[1],z[1],u),yaw,speed:Math.min(PACE,b.len/b.walk*1.06),phase:d*2.55,weight:ease(t/.10)*ease(rest/.16),door:0,plan:M}}
 let k=b.kind==='in'?t-b.walk:M.T-t*b.rate;const stop=.56;let pull=0;if(b.hold&&k>stop){const h=k-stop;pull=h<b.hold?Math.sin(clamp(h/b.hold,0,1)*Math.PI):0;k=h<b.hold?stop:k-b.hold}k=clamp(k,0,M.T);
 const r=M.rig(k),f=q=>[q[0]*S,q[1],q[2]];
 if(pull>0){const[sx,sz,H]=seatOf(v).seat.length?seatOf(v).seat:[0,seatOf(v).seat,.9];const p=[sx+.18,H+.42,sz+.05],mixIn=ease(clamp(pull*1.8,0,1));r.farHand={p,k:mixIn};r.lean=mix(r.lean,.42,mixIn);r.P=[r.P[0]-.10*mixIn,r.P[1]-.05*mixIn,r.P[2]+.10*mixIn]}
 // Coming in by the passenger door ends with a slide across to the wheel.
 if(S<0&&!M.plain){const q=seatOf(v),sx=Array.isArray(q.seat)?q.seat[0]:0,u=ease((k-(M.T-.62))/.40),shift=2*sx*u;for(const p of [r.P,r.near,r.far])p[0]-=shift;for(const h of [r.nearHand,r.farHand])if(k>M.T-.40)h.p=[h.p[0]-2*sx*ease((k-(M.T-.40))/.30),h.p[1],h.p[2]]}
 if(b.to){const q=toLocal(v,b.to),u=ease((t-b.dur*.62)/(b.dur*.36)),dx=(q[0]-M.stand[0]*S)*u*S,dz=(q[1]-M.stand[2])*u;for(const p of [r.P,r.near,r.far]){p[0]+=dx;p[2]+=dz}}
 return{x:r.P[0]*S,z:r.P[2],yaw:r.yaw*S,hip:r.P[1],lean:r.lean,near:f(r.near),far:f(r.far),nearHand:{p:f(r.nearHand.p),k:r.nearHand.k},farHand:{p:f(r.farHand.p),k:r.farHand.k},helm:r.helm,sit:r.sit,pack:r.pack,toe:r.toe||0,door:M.door(k),k,plan:M,S}}
// The camera follows the person to the car, and only then the car.
export function eyeAt(b,v){const f=frame(b,v),u=b.kind==='in'?ease((b.t-b.walk*.6)/Math.max(.3,b.dur-b.walk*.6)):1-ease(b.t/(b.dur*.75)),q=toWorld(v,f.x*(1-u),f.z*(1-u));return{...q,k:u}}
