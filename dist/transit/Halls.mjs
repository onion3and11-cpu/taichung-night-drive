// The way up to the elevated metro: a flight of stairs beside the street entrance, a landing, and the glass concourse under
// the tracks, where the lift to the platform waits. One set of measures makes the floor, the walls and the picture.
import * as T from '../three.module.js';
import {DECKS} from '../data/decks.mjs';
import {routeAt} from '../data/routes.mjs';
import {laneAt} from '../data/sights.mjs';
import {TRANSIT_STATIONS,townAt} from '../data/regions.mjs';
import {GREATER_ROADS} from '../data/greater.mjs';
import {lineById} from './Rail.mjs';
import {turned} from '../data/colliders.mjs';
import {FLOORS} from '../world/Floors.mjs';
export const TOP=3.89,OUT=9.9,HALF=1.15,FOOT=-5.9,LAND=3.65,IN=[3.55,8.55],LONG=[1.05,22.95],STEPS=20;
const frame=s=>{const c=Math.cos(s.yaw),n=Math.sin(s.yaw),gx=s.gate.x-s.x,gz=s.gate.z-s.z,side=Math.sign(gx*c-gz*n)||1;
 // o: away from the track towards the entrance; a: along it, uphill.
 return{side,yaw:s.yaw,at:(o,a)=>({x:s.x+side*o*c+side*a*n,z:s.z-side*o*n+side*a*c})}};
export const HALLS=TRANSIT_STATIONS.filter(s=>!s.under&&!s.onStreet&&lineById[s.line]?.car==='metro').map(s=>{const f=frame(s),desk=f.at(6,20.4);s.hall={x:desk.x,z:desk.z,deck:TOP};return{id:s.id,s,...f}}).filter(h=>{const clear=[[OUT,FOOT],[OUT,LAND],[14,FOOT-1.6]].every(([o,a])=>{const q=h.at(o,a);return!laneAt(q.x,q.z)&&!(routeAt(q.x,q.z)&&!DECKS.floor(q.x,q.z,99,99))});if(!clear)delete h.s.hall;return clear});
const byId=new Map(HALLS.map(h=>[h.id,h]));export const hallOf=id=>byId.get(id);
// What stands about in the hall: [o, a, across, along, height].
export const GATES=[[4.05,9.6],[5.45,9.6],[7.45,9.6],[8.3,9.6]].map(([o,a])=>[o,a,.26,1.25,1.0]),PILLARS=[5.5,16.5].map(a=>[6.4,a,1.1,1.1,3.0]);
export const THINGS=[[3.98,3.4,.72,1.5,1.9],[3.98,6.6,.66,2.0,1.1],[8.18,13.2,.5,2.6,.5],[4.0,14.4,.6,1.1,1.9],[8.18,17.6,.5,1.6,.5]];
export function hallBoxes(){const out=[];for(const h of HALLS){const put=(o,a,w,l,y,H,e={})=>{const q=h.at(o,a);for(const[X,Z,W,D]of turned(q.x,q.z,w,l,h.yaw))out.push({x:X,z:Z,w:W,d:D,y,h:H,over:true,camera:false,sight:false,layer:'hall',...e})};
  const mid=(LONG[0]+LONG[1])/2,L=LONG[1]-LONG[0],W=IN[1]-IN[0],cx=(IN[0]+IN[1])/2;
  put(IN[0],mid,.12,L,TOP,2.6);put(IN[1],(LAND+LONG[1])/2,.12,LONG[1]-LAND,TOP,2.6);for(const a of LONG)put(cx,a,W,.12,TOP,2.6);
  for(const[o,a,w,l,H]of[...GATES,...THINGS])put(o,a,w,l,TOP,H);for(const[o,a,w,l,H]of PILLARS)put(o,a,w,l,TOP,H,{camera:true});
  // What carries the stairs and the landing, for whoever walks beside them.
  for(const a of[-3.2,-.4])for(const e of[-1,1])put(OUT+e*.9,a,.24,.24,0,(a-FOOT)/(LONG[0]-FOOT)*TOP-.3);for(const e of[0,1])put(OUT+HALF-.2,LAND-.3-e*(LAND-LONG[0]-.7),.4,.4,0,TOP-.3);
  // The picture's own floor, roof and pillars, for the camera and for whoever walks below.
  put(cx,mid,W+.3,L,TOP-.3,.28,{solid:false,camera:true});put(cx,mid,W+.3,L,6.5,.3,{solid:false,camera:true});
  for(const k of[-1,1])for(const a of[-27.5,-16.5,-5.5,5.5,16.5,27.5])if(k>0||true){const q=h.at(k*6.4,a);for(const[X,Z,w,d]of turned(q.x,q.z,1.1,1.1,h.yaw))out.push({x:X,z:Z,w,d,y:0,h:3.55,camera:false,sight:false,layer:'hall'})}}
 return out}
for(const h of HALLS){const foot=h.at(OUT,FOOT),head=h.at(OUT,LONG[0]),land=h.at(OUT,LAND),c0=h.at((IN[0]+IN[1])/2,LONG[0]),c1=h.at((IN[0]+IN[1])/2,LONG[1]),d=(p,q,o)=>{const ux=q.x-p.x,uz=q.z-p.z;return(o.x-p.x)*uz-(o.z-p.z)*ux>0?'l':'r'},outer=d(foot,head,h.at(OUT+3,FOOT));
 FLOORS.put(h.id,[{a:foot,b:head,ya:0,yb:TOP,w:HALF,rail:'lr',ground:.02},{a:head,b:land,ya:TOP,yb:TOP,w:HALF,rail:outer+'b'},{a:c0,b:c1,ya:TOP,yb:TOP,w:(IN[1]-IN[0])/2+.21}]);
 const p=h.at(OUT,FOOT-1.6),q=h.at(14,FOOT-1.6);FLOORS.pave(p.x,p.z,3.2,3.4,h.yaw,.02);FLOORS.pave(q.x,q.z,5.4,2.4,h.yaw,.02);const r=h.at(17.4,FOOT+1.6);FLOORS.pave(r.x,r.z,2.4,9,h.yaw,.02)}
// ---- the picture -----------------------------------------------------------------------------------------
// The stock model has stairs that end in its own canopy, and a closed box for a concourse. Both make room for the real thing.
export function trim(geometry){if(!geometry?.index||geometry.userData.trimmed)return;geometry.userData.trimmed=true;const p=geometry.attributes.position,I=geometry.index.array,keep=[];const gone=(x,y,z)=>{const o=Math.abs(x),a=z*Math.sign(x);return o>5.7&&o<8.8&&a>-14&&a<.97&&y>-8.6&&y<-3.35||o>5.6&&o<8.8&&a>-14&&a<2.6&&y>-4.37&&y<-4.22||o>3.4&&o<8.56&&a>.9&&a<23.1&&y>-4.56&&y<-1.84};
 for(let i=0;i<I.length;i+=3){let all=true;for(let k=0;k<3&&all;k++){const j=I[i+k];all=gone(p.getX(j),p.getY(j),p.getZ(j))}if(!all)keep.push(I[i],I[i+1],I[i+2])}
 geometry.index.array.set(keep);geometry.index.array.fill(keep.at(-1)||0,keep.length);geometry.index.needsUpdate=true;return geometry}
// Beams that follow the slope; everything else in a Builder stands upright.
export function slopes(b,assets){return(b.slopes||[]).map(s=>{const g=new T.BoxGeometry(s.w,s.h,1),m=new T.Mesh(g,assets.material(s.c,s.kind)),d=[0,1,2].map(i=>s.q[i]-s.p[i]),L=Math.hypot(...d);m.position.set(...[0,1,2].map(i=>(s.p[i]+s.q[i])/2));m.scale.set(1,1,L);m.rotation.order='YXZ';m.rotation.y=Math.atan2(d[0],d[2]);m.rotation.x=-Math.asin(d[1]/L);m.castShadow=s.kind!=='vehicleGlass';m.receiveShadow=true;m.userData.ownedGeometry=true;return m})}
const INK='#2b3336',STEEL='#aeb6b5',STONE='#c4c1b4',PALE='#efece0';
export function drawHall(b,h,color){const s=h.s,yawA=h.yaw+(h.side<0?Math.PI:0),box=(o,a,w,l,y,H,c,kind='plaster')=>{const q=h.at(o,a);b.box(q.x,y,q.z,w,H,l,c,kind,h.yaw)},cyl=(o,a,y,w,H,c,kind='metal')=>{const q=h.at(o,a);b.cylinder(q.x,y,q.z,w,H,w,c,kind)},text=(t,o,a,y,w,yaw,H)=>{const q=h.at(o,a);b.label(t,q.x,y,q.z,w,yaw,H)};
 const run=(LONG[0]-FOOT)/STEPS,rise=TOP/STEPS,out=h.yaw+(h.side<0?-Math.PI/2:Math.PI/2),sink=y=>.02*Math.max(0,1-y/1.2);
 // Paving from the street entrance to the first step.
 for(const[o,a,w,l]of[[OUT,FOOT-1.6,3.2,3.4],[14,FOOT-1.6,5.4,2.4],[17.4,FOOT+1.6,2.4,9]])box(o,a,w,l,-.05,.14,'#b7b2a2','stone');for(let k=0;k<7;k++)box(17.4-k*1.05,FOOT-1.6,.42,.42,.024,.008,'#d8b13a');for(let k=0;k<4;k++)box(17.4,FOOT-.4+k*1.4,.42,.42,.024,.008,'#d8b13a');box(OUT,FOOT-.35,2.1,.42,.024,.008,'#d8b13a');
 for(let i=0;i<STEPS;i++){const a=FOOT+(i+.5)*run,y=(i+.5)*rise+sink(i*rise);box(OUT,a,HALF*2,run+.03,y-.11,.22,i%2?'#bdb9ab':STONE,'stone');box(OUT,a-run/2+.05,HALF*2-.04,.07,y+.004,.012,'#d8b13a')}
 // Stringers, glass and handrails, piece by piece up the slope.
 const beam=(o,w,H,lift,c,kind,e0=0,e1=0)=>{const p=h.at(o,FOOT-e0),q=h.at(o,LONG[0]+e1),k=TOP/(LONG[0]-FOOT);(b.slopes||(b.slopes=[])).push({p:[p.x,-e0*k+lift,p.z],q:[q.x,TOP+e1*k+lift,q.z],w,h:H,c,kind})};
 for(const e of[-1,1]){const o=OUT+e*(HALF+.05);beam(o,.1,.42,-.06,STEEL,'metal',.12,.05);beam(o,.03,.70,.55,'#cfe3e3','vehicleGlass');beam(o,.07,.07,.98,INK,'metal',.1,.05);for(let i=0;i<=STEPS;i+=4)box(o,FOOT+i*run,.06,.06,i*rise+.46,1.0,STEEL,'metal')}
 for(const a of[-3.2,-.4])for(const e of[-1,1]){const y=(a-FOOT)/run*rise-.3;box(OUT+e*.9,a,.24,.24,y/2,y,'#aeaea3','plaster')}
 // Landing.
 {const a=(LONG[0]+LAND)/2,l=LAND-LONG[0];box(OUT-.12,a,HALF*2+.35,l,TOP-.13,.26,STONE,'stone');box(OUT+HALF+.05,a,.03,l,TOP+.5,.82,'#cfe3e3','vehicleGlass');box(OUT+HALF+.05,a,.07,l+.1,TOP+.98,.07,INK,'metal');box(OUT,LAND+.02,HALF*2+.1,.03,TOP+.5,.82,'#cfe3e3','vehicleGlass');box(OUT,LAND+.02,HALF*2+.2,.07,TOP+.98,.07,INK,'metal');for(const e of[0,1])box(OUT+HALF-.2,LAND-.3-e*(l-.7),.4,.4,(TOP-.26)/2,TOP-.26,'#aeaea3','plaster')
  // A light roof over stairs and landing, carried on thin posts.
  for(const o of[OUT-HALF-.05,OUT+HALF+.05])for(const k of[0,1])box(o,k?LAND-.1:LONG[0]-2.6,.1,.1,k?TOP+1.5:TOP-.1,k?3.0:4.6,STEEL,'metal');box(OUT,LONG[0]+.1,HALF*2+.8,l+5.6,TOP+3.06,.1,'#e6e6de','metal');box(OUT,LONG[0]+.1,.2,l+4.6,TOP+2.98,.04,'#fff0d2','glow')}
 // Concourse: floor finish, panes and frames on every side but the opening.
 const[i0,i1]=IN,[l0,l1]=LONG,mid=(l0+l1)/2;for(let k=0;k<11;k++)for(let j=0;j<3;j++)box(i0+.84+j*1.66,l0+1+k*2,1.62,1.94,TOP-.012,.03,(k+j)%2?'#cdc9bb':'#d9d5c8','stone');
 const pane=(o,a,w,l)=>{box(o,a,w,l,TOP+1.32,2.4,'#cfe3e3','vehicleGlass');box(o,a,Math.max(w,.09),Math.max(l,.09),TOP+.12,.22,STEEL,'metal');box(o,a,Math.max(w,.09),Math.max(l,.09),TOP+2.52,.16,STEEL,'metal')};
 for(let a=l0;a<l1-.1;a+=2.7375){pane(i0,a+1.37,.03,2.68);if(a>1.2)pane(i1,a+1.37,.03,2.68);box(i0,a,.1,.1,TOP+1.3,2.6,INK,'metal');box(i1,a,.1,.1,TOP+1.3,2.6,INK,'metal')}for(const a of[l0,l1])for(let j=0;j<2;j++)pane((i0+i1)/2-1.25+j*2.5,a,2.44,.03);
 for(const o of[4.9,7.2])for(let a=3;a<22;a+=4)box(o,a,.22,2.6,TOP+2.56,.05,'#fff0d2','glow');
 // Ticket gates, machines, a map, benches, the lift.
 for(const[o,a]of GATES){box(o,a,.24,1.2,TOP+.5,.98,'#dfe3e0','metal');box(o,a,.26,1.22,TOP+1.0,.05,color,'solid');box(o,a-.45,.18,.16,TOP+1.05,.05,'#7fd0c4','glow')}for(const o of[7.87]){box(o,9.6,.9,.05,TOP+.86,.05,'#c8553d','solid')}
 {const[m,t,b1,p,b2]=THINGS;box(m[0],m[1],m[2],m[3],TOP+.95,1.9,'#2f6f7f','metal');for(const e of[-.36,.36]){box(m[0]+.37,m[1]+e,.02,.56,TOP+1.25,.7,'#dff1f0','glow');box(m[0]+.38,m[1]+e,.03,.3,TOP+.62,.2,INK)}
  box(t[0],t[1],t[2],t[3],TOP+.5,1.0,'#8a6a4b','plaster');box(t[0],t[1],t[2]+.1,t[3]+.1,TOP+1.04,.07,PALE,'stone');
  for(const q of[b1,b2]){box(q[0],q[1],q[2],q[3],TOP+.44,.07,'#8a6a4b','plaster');for(const e of[-1,1])box(q[0],q[1]+e*(q[3]/2-.25),.4,.08,TOP+.21,.42,INK,'metal')}
  box(p[0],p[1],p[2],p[3],TOP+.95,1.9,'#c23a35','metal');box(p[0]+.31,p[1]-.12,.02,.72,TOP+1.15,1.2,'#eaf6f8','glow');for(let y=0;y<4;y++)for(let k=0;k<4;k++)box(p[0]+.33,p[1]-.42+k*.19,.03,.09,TOP+.72+y*.29,.2,['#d8524a','#f0b542','#4f9a6a','#3f7fb0'][(y+k)%4])}
 for(const[a]of PILLARS.map(q=>[q[1]])){box(6.4,a,1.16,1.16,TOP+.5,1.0,color,'tile');for(const e of[-1,1])box(6.4+e*.6,a,.03,.8,TOP+1.75,.9,PALE,'glow')}
 box(6,l1-.55,3.2,.9,TOP+1.25,2.5,STEEL,'metal');for(const e of[-1,1]){box(6+e*.72,l1-1.02,1.2,.04,TOP+1.08,2.1,'#dfe9e6','glow');box(6+e*.72,l1-1.045,.05,.03,TOP+1.08,2.1,INK)}box(6,l1-1.04,3.0,.05,TOP+2.32,.36,INK);
 const back=yawA+Math.PI;text('往月台',6,l1-1.08,TOP+2.32,1.7,back,.34);text(s.name,i0+.10,13.6,TOP+1.75,3.0,out,.6);text('往站廳',OUT,FOOT-.1,TOP-.95,1.9,back,.44);box(OUT,FOOT-.04,2.5,.08,TOP-.95,.56,'#1f5145','metal');for(const e of[-1,1])box(OUT+e*(HALF+.05),FOOT-.04,.1,.1,(TOP-.7)/2,TOP-.7,STEEL,'metal');box(i1+.03,12,.05,3.5,TOP+1.9,.78,'#1f5145','metal');text(s.name,i1+.08,12,TOP+1.9,3.4,out,.7);
 // Where to go from the front of the entrance.
 text('往站廳',17.4,FOOT+.75,2.2,1.5,back,.36);cyl(17.4+.95,FOOT+.8,1.15,.08,2.3,STEEL);box(17.4,FOOT+.8,1.95,.06,2.2,.44,'#1f5145','metal');
 for(const a of[4,12,20]){const q=h.at(6,a);b.lamps.push({x:q.x,y:TOP+2.4,z:q.z,color:'#fff0d6',power:.2})}{const q=h.at(OUT,-1);b.lamps.push({x:q.x,y:TOP+2.6,z:q.z,color:'#fff0d6',power:.2})}}
// Stairs of the other elevated stations lead nowhere yet: an iron gate across the first step, and the flight itself stops people.
const SHUT={tra:{o:7.9,a0:-14,run:13,y:6.3,w:2.2},hsr:{o:9,a0:-40,run:14,y:6.2,w:2.6}};
const FLIGHTS=TRANSIT_STATIONS.filter(s=>!s.under&&SHUT[lineById[s.line]?.car]).flatMap(s=>[-1,1].map(e=>({s,q:SHUT[lineById[s.line].car],e,at:(o,a)=>{const c=Math.cos(s.yaw),n=Math.sin(s.yaw);return{x:s.x+e*o*c+e*a*n,z:s.z-e*o*n+e*a*c}}})));
// A few of these flights came down in the middle of a main road. Those are left out altogether, picture and all.
const onRoad=g=>{for(let a=g.q.a0-.3;a<g.q.a0+g.q.run*.75;a+=.8){const p=g.at(g.q.o,a);if(routeAt(p.x,p.z,g.q.w/2))return true}return false};
export const BARE=FLIGHTS.filter(onRoad),CLOSED=FLIGHTS.filter(g=>!BARE.includes(g));
// The same model without the flight on one side or the other.
// Elevated metro stations over a street have no hall of their own. Their legs stand on the pavement; one that would stand in a lane is
// left out of the picture, the others stop people and cars.
const LEGS=[-27.5,-16.5,-5.5,5.5,16.5,27.5],inLane=(x,z)=>{const t=townAt(x,z);return!!(routeAt(x,z,.7)||laneAt(x,z,.7)||(t?.roads||GREATER_ROADS).some(r=>{const o=r.axis==='x'?z:x,q=r.axis==='x'?x:z;return Math.abs(o-r.fixed)<r.width/2+.7&&q>r.start&&q<r.end}))};
export const OPEN_LEGS=TRANSIT_STATIONS.filter(s=>!s.under&&lineById[s.line]?.car==='metro'&&!byId.has(s.id)).map(s=>({s,legs:[-1,1].flatMap(k=>LEGS.map(a=>{const x=s.x+Math.cos(s.yaw)*k*6.4+Math.sin(s.yaw)*a,z=s.z-Math.sin(s.yaw)*k*6.4+Math.cos(s.yaw)*a;return{k,a,x,z,gone:inLane(x,z)}}))}));
export function legless(s){const q=OPEN_LEGS.find(o=>o.s.id===s.id),gone=q?.legs.filter(l=>l.gone)||[],all=gone.length===q?.legs.length;if(!gone.length)return null;return{key:'st_metro_'+(all?'none':gone.map(l=>(l.k>0?'r':'l')+l.a).join('')),cut(geometry){const g=geometry.clone(),p=g.attributes.position,I=g.index.array,keep=[];for(let i=0;i<I.length;i+=3){let x=0,z=0,low=1e9;for(let k=0;k<3;k++){x+=p.getX(I[i+k])/3;z+=p.getZ(I[i+k])/3;low=Math.min(low,p.getY(I[i+k]))}
  // Where no leg can stand the stairs would end in a lane, too; the station rests on the piers of the line.
  if(!(low<-5.2&&(all&&Math.abs(x)>3.2||gone.some(l=>Math.abs(x-l.k*6.4)<1.1&&Math.abs(z-l.a)<1.1))))keep.push(I[i],I[i+1],I[i+2])}g.setIndex(keep);return g}}}
export const legBoxes=()=>OPEN_LEGS.flatMap(o=>o.legs.filter(l=>!l.gone).map(l=>({x:l.x,z:l.z,w:1.2,d:1.2,y:0,h:6.4,camera:true,layer:'column'})));
export function without(name,s){const sides=BARE.filter(g=>g.s.id===s.id);if(!sides.length)return null;const q=sides[0].q;return{key:name+sides.map(g=>g.e).join(''),cut(geometry){const g=geometry.clone(),p=g.attributes.position,I=g.index.array,keep=[];for(let i=0;i<I.length;i+=3){let x=0,y=0,z=0;for(let k=0;k<3;k++){x+=p.getX(I[i+k])/3;y+=p.getY(I[i+k])/3;z+=p.getZ(I[i+k])/3}const e=Math.sign(x),o=Math.abs(x),a=z*e;if(!(sides.some(g=>g.e===e)&&Math.abs(o-q.o)<q.w/2+.35&&a>q.a0-.8&&a<q.a0+q.run+.2&&y<-.05))keep.push(I[i],I[i+1],I[i+2])}g.setIndex(keep);return g}}}
export function closedBoxes(){const out=[];for(const g of CLOSED){const n=8;for(let i=0;i<n;i++){const a=g.q.a0+(i+.5)*g.q.run/n,p=g.at(g.q.o,a),top=(i+1)*g.q.y/n,low=Math.max(0,top-1.5);if(low>2.6)continue;for(const[x,z,w,d]of turned(p.x,p.z,g.q.w,g.q.run/n+.02,g.s.yaw))out.push({x,z,w,d,y:0,h:top+.9,camera:false,sight:false,layer:'hall'})}const p=g.at(g.q.o,g.q.a0-.12);for(const[x,z,w,d]of turned(p.x,p.z,g.q.w+.2,.16,g.s.yaw))out.push({x,z,w,d,y:0,h:2.3,camera:false,sight:false,layer:'hall'})}return out}
export function drawClosed(b,s){for(const g of CLOSED){if(g.s!==s)continue;const box=(o,a,w,l,y,H,c,kind='metal')=>{const q=g.at(o,a);b.box(q.x,y,q.z,w,H,l,c,kind,s.yaw)},{o,a0,w}=g.q,a=a0-.12;for(const e of[-1,1])box(o+e*(w/2+.06),a,.12,.12,1.15,2.3,'#39443f');for(const y of[.12,1.15,2.2])box(o,a,w,.06,y,.07,'#39443f');for(let k=1;k<12;k++)box(o-w/2+k*w/12,a,.035,.035,1.15,2.1,'#5f6b66');box(o,a-.05,1.25,.03,1.45,.42,'#d8b13a','solid');const q=g.at(o,a-.075);b.label('樓梯未開放',q.x,1.45,q.z,1.18,s.yaw+(g.e<0?0:Math.PI),.34)}}
