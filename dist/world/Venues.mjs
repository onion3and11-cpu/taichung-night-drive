import {Builder,parkLamp,tree} from './Geometry.mjs';
import {VENUES,OUTSIDE_ONLY,OUTSIDE_NOTE} from '../data/venues.mjs';
import {SIGHTS} from '../data/sights.mjs';
import {CITY_LANDMARKS,GREATER_CONFIG} from '../data/greater.mjs';
import {FLOORS} from './Floors.mjs';
// The two museums this game puts up itself, the doors of the three houses that stood here already, and the boards in front of
// those that can only be looked at from outside. What is drawn at body height is solid; both come from the same numbers.
const INK='#22282b',PALE='#e9e4d8';
for(const v of VENUES)if(v.made){FLOORS.pave(v.lot.x,v.lot.z,v.lot.w,v.lot.d);if(v.id==='tmus')FLOORS.pave(-1322.2,-490,5.2,30)}
// A block of a house: u from the middle of the front, d behind it, both to the block's middle; wide, high, deep.
const HOUSE={
 gmus:[[0,15,20,10,30],[21,14,22,6.6,28],[-21,14,22,8.2,28],[0,41,62,11.6,22]],
 tmus:[[0,12,20,8.6,24],[18,11,16,13.4,22],[-18.5,12,17,6.4,24],[14.5,34,22,10.4,20],[-13.5,35,23,15.4,22]]
};
const FORE={gmus:{lamps:[[-26,-7],[-13,-20],[13,-20],[26,-7]],benches:[[-10,-9],[10,-9],[-17,-15],[17,-15]],trees:[[-30,-16],[-30,-5],[30,-16],[30,-5],[-24,-22],[24,-22]],sign:[8.6,-21.6]},
 tmus:{lamps:[[-24,-6],[-10,-13],[24,-6]],benches:[[-7.6,-6],[8,-6]],trees:[[-33,-6],[-28,-14],[33,-6],[30,-14]],sign:[7.4,-12.4]}};
const ART={gmus:[['ring',-18,-8.4,3.2],['balls',18.4,-8.2,2.6],['arcs',-6.4,-15.4,2.4]],tmus:[['balls',-15,-8.4,2.4],['ring',16.4,-9.4,3]]};
export function venueBoxes(){const out=[];for(const v of VENUES){const flat=Math.abs(Math.sin(v.yaw))>.5,put=(u,d,w,l,h,y=0,o={})=>{const q=v.at(u,d);out.push({x:q.x,z:q.z,w:flat?l:w,d:flat?w:l,h,y,camera:h>2.4,sight:h>1.6?undefined:false,layer:'landmark',...o})};
  if(v.porch)put(0,-v.porch/2,5.4,v.porch,3.9);
  if(!v.made)continue;for(const[u,d,w,h,l]of HOUSE[v.id])put(u,d,w,l,h);const F=FORE[v.id];
  for(const[u,d]of F.lamps)put(u,d,.3,.3,3.6,0,{camera:false,layer:'prop'});for(const[u,d]of F.benches)put(u,d,2.2,.6,.5,0,{camera:false,sight:false,layer:'prop'});for(const[u,d]of F.trees)put(u,d,.5,.5,4.5,0,{camera:false,layer:'prop'});put(...F.sign,5.4,.5,1.9);for(const[,u,d,s]of ART[v.id])put(u,d,s*.8,s*.5,s,0,{camera:false});
  for(const e of[-1,1])put(e*4.6,-1.7,.36,.36,4.2,0,{camera:false});if(v.id==='gmus')for(const e of[-1,1])put(e*24,-.57,10.1,1.9,1.2,0,{camera:false,sight:false})}
 for(const q of BOARDS)out.push({x:q.x,z:q.z,w:.24,d:.24,h:2.5,y:0,camera:false,sight:false,layer:'prop'});return out}
// One board beside the place where a landmark is stamped, a little towards the house and to its side.
export const BOARDS=[...SIGHTS,...CITY_LANDMARKS].filter(s=>OUTSIDE_ONLY.has(s.id)).map(s=>{let dx=s.modelX-s.x,dz=s.modelZ-s.z;const l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const at=([a,b])=>({x:s.x+dx*a-dz*b,z:s.z+dz*a+dx*b}),spots=[[1.4,3.1],[1.4,-3.1],[5,5],[5,-5],[9,8],[9,-8],[14,10],[14,-10],[-4,12],[-4,-12],[20,0]].map(at);return{id:s.id,...(spots.find(q=>!GREATER_CONFIG.roadTest(q))||spots[0]),yaw:Math.atan2(-dx,-dz)}});
export function boards(b,ground){for(const q of BOARDS){const y=ground(q.x,q.z);b.cylinder(q.x,y+1.2,q.z,.09,2.4,.09,'#5d6a68','metal');b.box(q.x,y+2.3,q.z,2.0,.5,.07,'#24493d','metal',q.yaw);for(const e of[0,Math.PI])b.label(OUTSIDE_NOTE,q.x+Math.sin(q.yaw+e)*.045,y+2.3,q.z+Math.cos(q.yaw+e)*.045,1.9,q.yaw+e,.44)}}
// ---- pictures ------------------------------------------------------------------------------------------------
const brush=(b,v)=>{const s=Math.sin(v.yaw),c=Math.cos(v.yaw),on=(u,d)=>v.at(u,d);return{on,box:(u,y,d,w,h,l,col,k='stone',a=0)=>{const q=on(u,d);b.box(q.x,y,q.z,w,h,l,col,k,v.yaw+a)},cyl:(u,y,d,w,h,l,col,k='metal')=>{const q=on(u,d);b.cylinder(q.x,y,q.z,w,h,l,col,k)},ball:(u,y,d,w,h,l,col,k='metal')=>{const q=on(u,d);b.sphere(q.x,y,q.z,w,h,l,col,k)},
 // Read by someone who walks up to the front.
 sign:(t,u,y,d,w,h,a=0)=>{const q=on(u,d);b.label(t,q.x,y,q.z,w,v.yaw+Math.PI+a,h)},lamp:(u,y,d,color='#ffe3b0')=>{const q=on(u,d);b.lamps.push({x:q.x,y,z:q.z,color})}}};
// Two leaves of glass, lit from inside, a canopy and a mat; the same at all five.
function door(k,b,d,w=3.0){k.box(0,1.36,d+.02,w+.5,2.9,.16,INK,'metal');k.box(0,1.32,d-.08,w,2.56,.04,'#ffe9c4','glow');for(const e of[-1,1]){k.box(e*w*.25,1.32,d-.11,.05,2.56,.03,INK,'metal');k.box(e*.12,1.2,d-.16,.05,.9,.05,'#c9d0d0','metal')}k.box(0,1.32,d-.11,.05,2.56,.03,INK,'metal');k.box(0,.035,d-.95,w,.03,1.5,'#3f4a44','cloth');k.sign('入口',0,3.02,d-.13,1.5,.42);k.lamp(0,3.1,d-1.2)}
function porch(k,b,v){const p=v.porch,c=v.id==='lanyang'?'#6f7672':v.id==='chimei'?'#e6dcc6':'#ece5d6',h=3.9;for(const e of[-1,1])k.box(e*2.45,h/2,-p/2,.5,h,p,c,v.id==='lanyang'?'stone':'plaster');k.box(0,h-.2,-p/2,5.6,.4,p+.5,c,v.id==='lanyang'?'stone':'plaster');k.box(0,1.7,-p+.35,4.5,3.4,.1,'#5e7f84','glass');k.box(0,.03,-p/2,4.4,.05,p,'#b8b0a0','stone');door(k,b,-p+.2);k.sign(v.name,0,h+.42,-p-.14,5.2,.86);k.box(0,h+.42,-p-.05,5.5,.96,.14,'#24493d','metal');k.sign('免費入場 全天開放',0,3.5,-p-.28,3.0,.34)}
function piece(k,[t,u,d,s]){if(t==='ring'){const n=18;for(let i=0;i<n;i++){const a=i/n*Math.PI*2;k.ball(u+Math.sin(a)*s*.42,s*.5+Math.cos(a)*s*.42,d,.34,.5,.34,'#b8402f')}k.box(u,.12,d,s*.7,.24,s*.44,'#8f8a7e')}
 else if(t==='balls'){const C=['#d9a441','#2f6f78','#e9e4d8','#b8402f'];let y=.25;for(let i=0;i<4;i++){const r=s*(.36-.06*i);k.ball(u+Math.sin(i*2.1)*.12,y+r*.5,d+Math.cos(i*1.7)*.1,r,r,r,C[i]);y+=r*.92}k.box(u,.12,d,s*.72,.24,s*.46,'#8f8a7e')}
 else for(let i=0;i<4;i++){const h=s*(.45+.18*i);k.cyl(u-s*.3+i*s*.2,h/2,d,.16,h,.16,['#2f6f78','#3f8f98','#d9a441','#c9643a'][i]);k.ball(u-s*.3+i*s*.2,h,d,.36,.36,.36,['#2f6f78','#3f8f98','#d9a441','#c9643a'][i])}}
export function buildVenue(b,v,level=0){const k=brush(b,v),fine=level===0;if(!v.made){porch(k,b,v);return}
 const L=v.lot,nx=Math.ceil(L.w/13),nz=Math.ceil(L.d/13);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)b.box(L.x-L.w/2+L.w*(i+.5)/nx,-.045,L.z-L.d/2+L.d*(j+.5)/nz,L.w/nx,.13+((i+j)%2)*.002,L.d/nz,(i+j)%2?'#b9b2a3':'#aea696','stone');
 const F=FORE[v.id];
 if(v.id==='gmus'){const[mid,left,right,back]=HOUSE.gmus;
  // Two stone wings, a glass hall between them, and one thin roof that floats over the forecourt.
  for(const[u,d,w,h,l]of[left,right,back]){k.box(u,h/2,d,w,h,l,'#cfc8ba');k.box(u,h+.14,d,w+.5,.3,l+.5,'#8f897b');for(let y=1.4;y<h-.6;y+=1.4)k.box(u,y,d,w+.06,.05,l+.06,'#a9a294')}
  k.box(0,mid[3]/2,15.2,mid[2]-.4,mid[3],mid[4],'#4d6a6e','glass');for(const[y,h,c]of[[1.75,3.0,'#ffdf9f'],[5.1,3.1,'#c9a25e'],[8.4,2.9,'#7d6a45']])k.box(0,y,.12,19.2,h,.06,c,'glow');for(let i=0;i<=16;i++)k.box(-9.6+i*1.2,mid[3]/2,.05,.10,mid[3],.42,'#d8d3c6','metal');for(const y of[3.4,6.8])k.box(0,y,.12,19.6,.12,.2,'#8a9290','metal');
  k.box(0,10.5,8,27,.5,26,'#e9e4d8');for(let i=0;i<7;i++)k.box(-11.1+i*3.7,10.22,-1.6,.34,.06,5.6,'#ffe6bd','glow');for(const e of[-1,1])k.cyl(e*4.6,5.1,-1.7,.36,10.2,.36,'#c9c4b8');
  // A long low window in the left wing, three banners on the right one.
  k.box(21,2.1,-.04,17,1.7,.10,'#f6d9a0','glow');for(let i=0;i<9;i++)k.box(13+i*2,2.1,-.1,.10,1.8,.12,INK,'metal');for(const[i,t]of['夜路','手邊的東西','島上的天氣'].entries()){const u=-14.2-i*6.6;k.box(u,4.3,-.12,3.6,6.0,.10,['#24493d','#8c3b2c','#2f4f6b'][i],'cloth');k.sign(t,u,5.2,-.2,3.3,.9);k.sign('展覽中',u,2.2,-.2,1.9,.5)}
  k.sign(v.name,0,8.1,-.22,13,1.7);k.box(0,8.1,-.12,13.6,1.9,.14,'#2b3436','metal');for(const e of[-1,1])for(let s=0;s<4;s++)k.box(e*24,.16+s*.3,-1.2-(3-s)*.0+s*.42,10,.3,.44,'#bdb6a7')}
 else{// Five white boxes of different heights, each behind a skin of thin slats that glows from within.
  for(const[n,[u,d,w,h,l]]of HOUSE.tmus.entries()){k.box(u,h/2,d,w-.5,h-.3,l-.5,'#dfe6e2','plaster');k.box(u,h-.05,d,w,.16,l,'#f4f6f2','metal');k.box(u,.35,d,w,.5,l,'#f4f6f2','metal');const gap=fine?.62:1.5,lit=(uu,dd,ww,ll)=>k.box(uu,h*.52,dd,ww,h*.72,ll,n%2?'#dcc08c':'#e9d6ac','glow');
   if(fine)for(let i=0;i<3;i++){const f=(i+.5)/3;lit(u-w/2+w*f,d-l/2+.22,w/3-1.3,.06)}else lit(u,d-l/2+.22,w-2,.06);for(const e of[-1,1])lit(u+e*(w/2-.22),d,.06,l-3);
   for(let x=-w/2+.1;x<=w/2;x+=gap)for(const e of n===0?[1]:[-1,1])k.box(u+x,h/2,d+e*(l/2),.07,h-.2,.16,'#fbfcf8','metal');if(n===0)for(let x=-w/2+.1;x<=w/2;x+=gap)if(Math.abs(x)>2.2)k.box(u+x,h/2,d-l/2,.07,h-.2,.16,'#fbfcf8','metal');else k.box(u+x,(h+3.4)/2,d-l/2,.07,h-3.6,.16,'#fbfcf8','metal');for(let y=-l/2+.1;y<=l/2;y+=gap)for(const e of[-1,1])k.box(u+e*w/2,h/2,d+y,.16,h-.2,.07,'#fbfcf8','metal')}
  for(const[u,d,h]of[[14,8,13.4],[21,14,13.4],[-18,14,6.4],[-22,8,6.4],[14,34,10.4]])for(let i=0;i<4;i++){const q=k.on(u+Math.sin(i*2.2)*2.2,d+Math.cos(i*1.6)*2);b.part('leafB',q.x,h+.9,q.z,2.2,1.8+i%2*.6,2.2,i%2?'#6f8a4a':'#5f7f4a','leaf')}
  k.box(0,3.42,-1.5,10.4,.22,3.6,'#f4f6f2','metal');for(const e of[-1,1])k.cyl(e*4.6,1.7,-1.7,.30,3.4,.30,'#f4f6f2');k.sign(v.name,0,4.5,-.32,11,1.3);k.box(0,4.5,-.22,11.4,1.44,.1,'#33584c','metal');
  // Paving on from the end of the street, below the railway.
  for(let i=0;i<4;i++)b.box(-1322.2,-.045,-501+i*7.4,5.0,.13,7.4,i%2?'#b9b2a3':'#aea696','stone')}
 door(k,b,-.1);k.sign('免費入場 全天開放',0,3.42,-.3-(v.id==='tmus'?3.1:0),1.9,.42);
 for(const[u,d]of F.lamps){const q=k.on(u,d);parkLamp(b,q.x,q.z,'#fff0d0')}for(const[u,d]of F.benches){k.box(u,.44,d,2.1,.09,.5,'#8a5f3c','plaster');for(const e of[-1,1])k.box(u+e*.8,.2,d,.1,.4,.42,INK,'metal')}for(const[u,d]of F.trees){const q=k.on(u,d);tree(b,q.x,q.z,1.05,'#6b8064',fine?0:1)}
 {const[u,d]=F.sign;k.box(u,.95,d,5.2,1.9,.4,'#2b3436');k.sign(v.name,u,1.15,d-.22,4.8,.9);k.sign('免費入場 全天開放',u,.5,d-.22,1.9,.42)}for(const p of ART[v.id])piece(k,p)}
