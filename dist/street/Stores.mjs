import {distance,clamp,fits,angleDelta,footPathClear,bodiesOverlap} from '../core.mjs';
import {ITEMS} from '../simulation.mjs';
import {kindOf,KINDS,GOODS,dishOf,BOOKS,BOOK_COST,BOOK_XP,HOURS,HAIR,SPECS} from '../data/stores.mjs';
import {SUPPLY,ARMS,NOTES,FEEL} from '../data/armory.mjs';
import {localOf} from '../data/goods.mjs';
import {shopBays} from '../data/bays.mjs';
import {OUTFITS,heroChoice,heroStyle,setHero,setStyle} from '../data/characters.mjs';
import {CATALOGUE} from './Rides.mjs';
import {MODELS} from './Models.mjs';
import {SUPPLY_LIMIT} from '../core/AmmoShop.mjs';
import {VENUES} from '../data/venues.mjs';
import {BRANCHES} from '../data/bank.mjs';
import {venueRoom} from './VenueRoom.mjs';
// Every shopfront opens. The room sits inside the building it belongs to; while someone is in it, the solid block of
// that building gives way to walls, shelves and a counter. Room measures: u to the left when walking in, d from the door.
export const HIGH=3.25,SKIN=3.75,UP=3.44; // how far behind the kerb-side front the room begins
const rng=n=>{let s=(n*2654435761>>>0)||7;return()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9>>>0),((s^s>>>13)>>>0)/4294967296)};
const span=v=>{const nx=Math.sin(v.facing),nz=Math.cos(v.facing),side=Math.abs(nx)>.5;return{nx,nz,w:side?v.d:v.w,depth:side?v.w:v.d}};
// The glass door if there is one. Some fronts put goods out on the pavement; the visitor stands clear of those.
const OUT={shop_glass:1.30,shop_shutter:1.55,shop_garage:.82,shop_grocer:.72,shop_boutique:.52,shop_food:.32};
export function doorOf(v){const f=span(v),bays=shopBays(v),i=Math.max(0,['shop_glass','shop_garage','shop_boutique','shop_grocer','shop_food'].map(n=>bays.indexOf(n)).find(i=>i>=0)??1),k=(i-1)*3.2*((f.w-1)/9.6),out=f.depth/2-OUT[bays[i]];return{bay:i,u:-k,x:v.x+k*f.nz+f.nx*out,z:v.z-k*f.nx+f.nz*out,yaw:v.facing+Math.PI}}
const price=i=>SUPPLY[i]||ITEMS[i]?.price||0;
// ---- the room --------------------------------------------------------------------------------------------
export function roomOf(v,county){
 const f=span(v),W=Math.min(f.w-1.1,9.4),D=Math.min(f.depth-SKIN-.45,8.4),yaw=v.facing+Math.PI,s=Math.sin(yaw),c=Math.cos(yaw),ox=v.x+f.nx*(f.depth/2-SKIN),oz=v.z+f.nz*(f.depth/2-SKIN),kind=v.shop?'supply':kindOf(v.sign),R=rng(v.id+17),door=doorOf(v);
 const at=(u,d)=>({x:ox+u*c+d*s,z:oz-u*s+d*c}),room={id:v.id,v,kind,name:v.sign,W,D,yaw,at,door:{u:clamp(door.u,-W/2+1.3,W/2-1.3)},outside:door,parts:[],spots:[],seats:[],people:[],rides:[],boxes:[],lamps:[],tint:KINDS[kind].tint,line:KINDS[kind].line[v.id%2]};
 const flat=Math.abs(s)>.5,block=(u,d,w,l,h,y=0,extra={})=>{const q=at(u,d);room.boxes.push({x:q.x,z:q.z,w:flat?l:w,d:flat?w:l,h,y,camera:h>1.7,sight:h>1.4,layer:'interior',...extra})};
 const part=(t,u,d,o={})=>{const p={t,u,d,a:0,...o};room.parts.push(p);if(o.box)block(u,d,...o.box);return p};
 const spot=(offer,u,d,y,o={})=>{const q=at(u,d);room.spots.push({...offer,u,d,y,x:q.x,z:q.z,left:offer.stock??1,face:0,...o})};
 const thing=(id,cost=price(id))=>({k:ARMS.includes(id)?'arm':'item',id,cost,stock:ARMS.includes(id)?1:4});
 // Shell.
 for(const e of [-1,1])block(e*(W/2+.10),D/2,.2,D+.4,HIGH,0,{camera:true,sight:true});block(0,D+.10,W+.4,.2,HIGH,0,{camera:true,sight:true});block(0,-.10,W+.4,.2,HIGH,0,{camera:true,sight:true});
 block(0,D/2-.6,W+.5,D+1.6,.16,-.02,{solid:false,camera:false,sight:false,layer:'arcade-floor'});
 const goods=[...GOODS[kind]],local=['conv','eat','craft','flower','cafe'].includes(kind)&&localOf(county),stock=goods.map(id=>thing(id));if(local)stock.splice(1,0,{k:'item',id:local.id,cost:local.cost,stock:4});
 const E=room.door.u>0?-1:1,clerk=(u,d,a)=>{const q=at(u,d);room.clerk={u,d,x:q.x,z:q.z,yaw:yaw+a,job:KINDS[kind].job}};
 const counter=(u,d,w,a=0)=>{part('counter',u,d,{a,w,box:a?[.7,w,1.05]:[w,.7,1.05]})};
 const guest=(u,d,a,o={})=>{if(!o.sit&&d<3.7&&Math.abs(u-room.door.u)<1.3)return;const q=at(u,d);room.people.push({id:'in'+v.id+'_'+room.people.length,x:q.x,z:q.z,yaw:yaw+a,...o});if(!o.sit)block(u,d,.5,.5,1.7,0,{camera:false,sight:false})};
 const plan=KINDS[kind].plan;
 // A real first floor: a flight along the side wall, a passage with a vending machine, and two rooms with a bed each.
 const upstairs=beds=>{const w=1.16,su=E*(W/2-w/2-.06),d0=2.1,d1=6.75,e=su-E*(w/2+.05),pu=e-E*1.55,mid=D*.5,high=(u,d,a,l,h,x={})=>block(u,d,a,l,h,UP,{over:true,camera:false,sight:false,...x}),A=at(su,d0),B=at(su,d1),line=(d,o)=>{const p=at(0,d),q=at(0,d+1),r=at(o,d);return(r.x-p.x)*(q.z-p.z)-(r.z-p.z)*(q.x-p.x)>0?'l':'r'};
  room.upper={su,w,d0,d1,e,pu,mid,E};room.strips=[{a:A,b:B,ya:0,yb:UP,w:w/2,rail:'lr',ground:.14},{a:at(0,d1),b:at(0,D),ya:UP,yb:UP,w:W/2},{a:at((e-E*W/2)/2,0),b:at((e-E*W/2)/2,d1),ya:UP,yb:UP,w:Math.abs(e+E*W/2)/2,rail:line(1,E)},
   // The ledge in front of the stairwell: only someone who climbs over the banister gets there, and it carries them.
   {a:at((e+E*W/2)/2,0),b:at((e+E*W/2)/2,d0+.75),ya:UP,yb:UP,w:Math.abs(E*W/2-e)/2}];
  for(const s of[-1,1])high(s*(W/2+.10),D/2,.2,D+.4,2.7,{camera:true});high(0,D+.10,W+.4,.2,2.7,{camera:true});high(0,-.10,W+.4,.2,2.7,{camera:true});
  // The slab, seen from below and from above, but open over the flight.
  const slab=(u,d,a,l)=>block(u,d,a,l,.18,HIGH,{solid:false,camera:true,sight:false,shot:true,layer:'ceiling'});slab((e-E*W/2)/2,D/2,Math.abs(e+E*W/2),D);slab((e+E*W/2)/2,(d1+D)/2,Math.abs(E*W/2-e),D-d1);slab((e+E*W/2)/2,(d0+.75)/2,Math.abs(E*W/2-e),d0+.75);block(0,D/2,W,D,.2,UP+2.62,{solid:false,camera:true,sight:false,layer:'ceiling'});
  // Partition with two doorways, a cross wall between the rooms.
  const doors=[mid-1.25,mid+1.25],gap=1.16,cut=[0,doors[0]-gap/2,doors[0]+gap/2,doors[1]-gap/2,doors[1]+gap/2,D];room.upper.doors=doors;room.upper.cut=cut;room.upper.gap=gap;for(const i of[0,2,4])if(cut[i+1]-cut[i]>.15)high(pu,(cut[i]+cut[i+1])/2,.12,cut[i+1]-cut[i],2.6);high((pu-E*W/2)/2,mid,Math.abs(pu+E*W/2),.12,2.6);
  part('flight',su,d0,{w,l:d1-d0});part('floor2',0,D/2,{});beds.forEach(([name,to,cost],i)=>{const d=i?D-1.15:1.15,u=-E*(W/2-1.12);part('bed',u,d,{a:E*Math.PI/2,lift:UP});high(u,d,2.1,1.5,.62);part('night',-E*(W/2-.3),i?D-2.25:2.25,{lift:UP});high(-E*(W/2-.3),i?D-2.25:2.25,.5,.5,.6);spot({k:'rest',name,to,cost},u+E*.75,i?d-.55:d+.55,UP-.14+.75,{ghost:true,reach:1.7,level:UP})});
  const vu=pu-E*.33,vd=mid,Y=UP-.14;part('vending',vu,vd,{a:E*Math.PI/2,lift:UP});high(vu,vd,.72,1.1,1.95);['drink','tea','coffee'].map(id=>thing(id)).forEach((o,i)=>spot(o,vu+E*.44,vd+(i-1)*.36,Y+1.25,{a:E*Math.PI/2,level:UP,reach:1.5}));part('plant',pu+E*.36,.36,{lift:UP});high(pu+E*.36,.36,.4,.4,1.2);
  for(const[u,d]of[[(pu-E*W/2)/2,mid*.5],[(pu-E*W/2)/2,mid*1.5],[pu+E*.8,D-1.0],[pu+E*.8,1.4]])room.lamps.push({...at(u,d),y:UP+2.35});part('board',E*(W/2-.04),1.45,{a:-E*Math.PI/2})};
 if(plan==='aisle'){
  // Counter beside the door, cold cabinets along the back, shelves in the middle.
  const cu=E*(W/2-1.0);counter(cu-E*.25,1.65,2.3,1);clerk(cu+E*.52,1.65,E*-Math.PI/2);part('till',cu-E*.25,1.05,{a:E*Math.PI/2});part(kind==='conv'?'urn':'jar',cu-E*.25,2.45,{});
  const cool=['conv','flower','pharm'].includes(kind);part(cool?'cooler':'rack',0,D-.36,{w:W-.3,fill:kind,box:[W-.3,.66,2.1]});
  const rows=[-1,1].map(q=>q*(W>8.4?1.55:1.35)),len=Math.min(3.0,D-4.6),mid=(3.1+D-1.35)/2;for(const u of rows)part('gondola',u,mid,{w:.86,l:len,fill:kind,box:[.86,len,1.32]});
  for(const e of [-1,1])part('rack',e*(W/2-.20),e===E?4.9:3.3,{a:-e*Math.PI/2,w:e===E?Math.max(1.6,D-6.6):Math.max(2.4,D-4.4),fill:kind,box:[.42,e===E?Math.max(1.6,D-6.6):Math.max(2.4,D-4.4),2.0]});
  let n=0;const list=kind==='book'?[...BOOKS.map(b=>({k:'book',...b})),...stock]:stock;
  for(const o of list){const u=rows[n%2],face=(Math.floor(n/2)%2?1:-1),step=Math.floor(n/4),d=mid+(step-.5)*Math.min(1.1,len*.42);spot(o,u+face*.36,d,1.10,{a:face*Math.PI/2,face});n++;if(n>=8)break}
  for(const o of list.slice(8))spot(o,-1.6+(n++-8)*.8,D-.62,1.15,{a:Math.PI});
  if(kind==='photo'||kind==='craft')for(const[i,q]of SPECS.entries())if(kind==='photo')spot({k:'specs',...q},-E*(W/2-.42),2.5+i*.75,1.25,{a:E*Math.PI/2});
  guest(rows[0]-.95,mid+.4,Math.PI/2,{browse:true});if(R()<.6)guest(rows[1]+.95,mid-.6,-Math.PI/2,{browse:true});
 }else if(plan==='wall'){
  counter(0,D-1.75,Math.min(4.4,W-3));clerk(0,D-1.02,Math.PI);part('till',-1.2,D-1.75,{a:Math.PI});part('pegboard',0,D-.10,{w:W-.4,fill:kind,h:2.5});room.desk=at(0,D-2.6);
  for(const e of [-1,1])part('pegboard',e*(W/2-.10),D/2-.1,{a:-e*Math.PI/2,w:D-2.6,fill:kind,h:2.3,side:e});for(const e of [-1,1])part('bench',e*(W/2-.42),D/2-.1,{a:-e*Math.PI/2,w:D-2.6,box:[.66,D-2.6,.86]});part('crates',E*(W/2-1.4),.75,{box:[1.0,.9,1.0]});
  const list=[...stock],per=Math.ceil(list.length/2),go=D-3.4;list.forEach((o,i)=>{const e=i<per?1:-1,j=i<per?i:i-per,n=i<per?per:list.length-per,big=o.k==='arm';spot(o,e*(W/2-(big?.24:.44)),1.55+go*(n>1?j/(n-1):.5)+.1,big?1.55:1.0,{a:-e*Math.PI/2,wall:big})});
  part('island',0,2.7,{w:1.5,l:.8,fill:kind,box:[1.5,.8,.9]});if(kind==='supply')spot({k:'bag',cost:0},0,2.7,1.12,{a:Math.PI});
  if(R()<.7)guest(-E*1.5,3.9,E*Math.PI/2,{browse:true});
 }else if(plan==='show'){
  counter(E*(W/2-1.5),D-1.35,2.4);clerk(E*(W/2-1.5),D-.62,Math.PI);part('till',E*(W/2-1.5)+.6,D-1.35,{a:Math.PI});
  if(kind==='moto'){
   const pick=/單車/.test(v.sign)?['bicycle','bicycle','escooter']:v.id%2?['scooter','racer','superbike']:['scooter','escooter','atv'];pick.forEach((model,i)=>{const c=CATALOGUE.find(c=>c.model===model),u=-E*(W/2-1.5)+E*i*Math.min(2.5,(W-2.6)/2.4),d=i===2?2.5:3.0+(i%2)*.4,q=at(u,d);room.rides.push({model,color:i===1&&model==='bicycle'?'#3f8f86':c.color,x:q.x,z:q.z,yaw:yaw+Math.PI+.42*E});part('podium',u,d,{w:1.3,l:2.4});block(u,d,1.0,1.7,1.2,0,{camera:false,sight:false});spot({k:'ride',id:model,cost:c.cost,color:c.color},u,d,.95,{reach:1.75,a:Math.PI,ghost:true})});
   part('pegboard',0,D-.10,{w:W-.5,fill:'hardware',h:2.3});part('tyres',-E*(W/2-.6),D-.8,{box:[1.0,1.0,1.5]});part('lift',-E*(W/2-2.2),D-1.5,{});stock.slice(0,2).forEach((o,i)=>spot(o,E*(W/2-1.0)-E*i*1.0,D-1.35,1.14,{a:Math.PI}));spot({k:'fix',cost:80},-E*(W/2-2.2),D-1.5,1.0,{ghost:true,reach:1.7});
  }else{
   for(const e of [-1,1])part('rail',e*(W/2-.55),D/2+.4,{a:e*Math.PI/2,l:D-4.2,box:[.7,D-4.2,1.5]});part('mirror',E*(W/2-.10),1.1,{a:-E*Math.PI/2});part('booth',-E*(W/2-.95),D-.8,{box:[1.7,1.5,2.3]});part('island',0,D/2+.6,{w:1.5,l:1.0,fill:'clothes',box:[1.5,1.0,.86]});
   const sale=OUTFITS.map((o,i)=>i).filter(i=>i>0),show=[...sale.slice(5),...sale.slice(0,5)].filter((_,i)=>i<4||(i+v.id)%2).slice(0,6);
   show.forEach((i,n)=>{const e=n%2?1:-1,d=2.35+Math.floor(n/2)*1.6,u=e*(W/2-1.75),q=at(u,d);room.people.push({id:'doll'+v.id+n,x:q.x,z:q.z,yaw:yaw+Math.PI-e*.6,doll:i,lift:.12});part('podium',u,d,{w:.8,l:.8,box:[.6,.6,1.7,0,{camera:false,sight:false}]});spot({k:'outfit',i,cost:OUTFITS[i].cost||0},u,d,1.2,{reach:1.55,ghost:true})});
   SPECS.forEach((q,i)=>spot({k:'specs',...q},-.5+i*.5,D/2+.6,.98,{a:Math.PI}));
  }
 }else if(plan==='tables'){
  // Kitchen counter along the back, tables in front; pay, then sit down anywhere.
  const kw=W-2.4;counter(E*.6,D-1.75,kw);part('stove',E*.6,D-.42,{w:kw,box:[kw,.66,1.0],cafe:kind==='cafe'});clerk(E*.6,D-1.06,Math.PI);block(E*.6,D-.55,kw+.3,1.2,1.1,2.02,{solid:false,sight:false,camera:true});part('menu',0,D-.06,{w:W-1.4,cafe:kind==='cafe'});part('fridge',-E*(W/2-.5),D-.55,{a:Math.PI,box:[.85,.75,1.95]});
  const dish={k:'meal',...dishOf(v.sign,kind)},cols=W>8.2?[-1,1]:[-1,1];let n=0;for(const e of cols)for(const d of D>7.4?[2.2,4.05]:[2.4]){const u=e*(W/2-1.75);part('table',u,d,{round:kind==='cafe',box:[.95,.75,.76]});for(const q of [-1,1]){const seat={u:u+q*.78,d,a:-q*Math.PI/2,i:n++},p=at(seat.u,d);part('stool',seat.u,d,{});if((v.id+n*5)%3===0&&room.people.length<3)room.people.push({id:'in'+v.id+'_'+n,x:p.x,z:p.z,yaw:yaw+seat.a,sit:true,bowl:at(u+q*.24,d)});else{const s={...dish,seat:{...p,yaw:yaw+seat.a,table:at(u+q*.22,d)}};spot(s,seat.u,d,.86,{ghost:true,reach:1.25})}}}
  stock.slice(0,4).forEach((o,i)=>spot(o,E*.6-kw/2+.55+i*.72,D-1.75,1.14,{a:Math.PI}));part('pots',E*.6+kw/2-.6,D-1.75,{cafe:kind==='cafe'});
 }else if(plan==='bank'){
  // A counter across the back with two windows, the vault behind it, a machine for the numbers by the door and one for cash on the side wall.
  const id=v.bank,name=BRANCHES.find(b=>b.id===id)?.name||'分行',cd=D-2.35,cw=Math.min(5.4,W-3.0),side=E*(W/2-.34);counter(0,cd,cw);clerk(-.9,D-1.55,Math.PI);for(const u of[-1.25,1.25]){part('till',u,cd,{a:Math.PI});spot({k:'bank',branch:id,at:name},u,cd,1.12,{a:Math.PI})}
  part('vault',E*.35,D-.10,{a:Math.PI});part('banksign',0,cd,{w:cw});for(const e of[-1,1])part('grille',e*(cw/2+(W/2-cw/2)/2),cd,{w:W/2-cw/2,box:[W/2-cw/2,.12,1.9]});
  part('ticket',-E*1.9,1.75,{a:-E*.35,box:[.42,.42,1.25]});part('cashpoint',side,3.0,{a:-E*Math.PI/2,box:[.62,.86,2.0]});spot({k:'bank',branch:id,at:name+' ATM',atm:true},side-E*.3,3.0,1.25,{a:-E*Math.PI/2});
  part('sofa',-E*(W/2-.65),3.9,{a:E*Math.PI/2,box:[.9,2.0,.8]});part('plant',-E*(W/2-.5),2.35,{box:[.5,.5,1.2]});guest(-E*(W/2-.75),3.7,E*Math.PI/2,{sit:true});
 }else if(plan==='desk'){
  counter(0,D-1.9,Math.min(3.6,W-3.2));clerk(0,D-1.2,Math.PI);part('till',1.0,D-1.9,{a:Math.PI});part('sofa',-E*(W/2-.65),3.1,{a:E*Math.PI/2,box:[.9,2.0,.8]});part('plant',E*(W/2-.5),.6,{box:[.5,.5,1.2]});part('rug',0,2.9,{w:3.2,l:2.6});
  if(kind==='hotel'){part('keys',0,D-.08,{w:Math.min(3.4,W-4.2)});const top=/飯店|大樓/.test(v.sign),beds=[['睡到早上',7,top?680:260],['睡到傍晚',18,top?680:260]];
   if(/光庭/.test(v.sign))upstairs(beds);
   else{part('stairs',E*(W/2-.9),D-1.6,{box:[1.6,3.0,2.2]});part('gate',E*(W/2-.9),D-2.86,{w:1.6,box:[1.6,.12,1.9]});beds.forEach(([name,to,cost],i)=>spot({k:'rest',name,to,cost},-.7+i*1.4,D-1.9,1.12,{a:Math.PI,sign:'房'}))}}
  else{part('clocks',0,D-.08,{w:W-.6});part('clocks',E*(W/2-.08),3.4,{a:-E*Math.PI/2,w:3.6});HOURS.forEach((h,i)=>spot({k:'wait',...h,cost:20},-1.2+i*.8,D-1.9,1.12,{a:Math.PI,sign:'時'}))}
 }else if(plan==='hair'){
  counter(E*(W/2-1.3),D-1.35,2.0);clerk(-E*(W/2-1.9),3.0,E*Math.PI/2);part('pole',E*(W/2-.35),.3,{});for(const d of [2.2,4.0]){part('mirror',-E*(W/2-.10),d,{a:E*Math.PI/2,big:true});part('barber',-E*(W/2-1.15),d,{a:-E*Math.PI/2,box:[.7,.7,.9]})}part('sofa',E*(W/2-.65),2.4,{a:-E*Math.PI/2,box:[.9,2.0,.8]});part('rack',E*(W/2-.20),D/2+1.2,{a:-E*Math.PI/2,w:2.0,fill:'pharm',box:[.42,2.0,2.0]});part('plant',-E*(W/2-.5),5.9,{box:[.5,.5,1.2]});part('basin',E*(W/2-3.2),D-.5,{box:[1.0,.8,1.0]});
  const sex=heroChoice().sex,list=HAIR[sex]||HAIR.m;list.forEach(([id,name],i)=>spot({k:'hair',id,name,cost:i?160:120},(i-(list.length-1)/2)*Math.min(1.15,(W-1.4)/list.length),D-.20,1.62,{a:Math.PI,poster:true,reach:2.3}));
 }else{
  for(const e of [-1,1]){part('washers',e*(W/2-.42),D/2+.2,{a:-e*Math.PI/2,w:D-2.6,box:[.76,D-2.6,1.9]})}part('island',0,D/2,{w:1.0,l:2.2,fill:'laundry',box:[1.0,2.2,.86]});part('vending',E*1.2,D-.45,{a:Math.PI,box:[1.1,.8,1.9]});counter(-E*1.5,D-1.2,1.9);clerk(-E*1.5,D-.55,Math.PI);
  stock.forEach((o,i)=>spot(o,E*1.2+(i-1)*.36,D-.92,1.25,{a:Math.PI}));spot({k:'wash',cost:60},-E*1.5,D-1.2,1.12,{a:Math.PI,sign:'洗'});guest(-1.1,D/2-.7,Math.PI/2,{browse:true});
 }
 if(!v.shop&&room.clerk&&plan!=='tables'){const q=room.clerk;block(q.u,q.d,.5,.5,1.7,0,{camera:false,sight:false})}
 for(const [u,d]of [[-W/4,D*.28],[W/4,D*.28],[-W/4,D*.74],[W/4,D*.74]])room.lamps.push({...at(u,d),y:HIGH-.35});
 return room}
// Standing at the desk of a hall: what is on, and where.
const r_=S=>{const r=S.room,k=r?.venue&&r.clerk;return k&&(S.game.player.height||0)<1&&distance(k,S.game.player)<2.6?r.venue.zones.map(z=>z.name).join('、')+'。免費參觀，全天開放。':''};
// ---- the visit -------------------------------------------------------------------------------------------
export class Stores{
 constructor(game,saved,buildings){this.game=game;this.buildings=buildings;this.grid=new Map();this.seen=0;this.rooms=new Map();this.room=null;this.focus=null;this.seat=null;this.visits=0;const s=saved&&typeof saved==='object'?saved:{};
  this.outfits=new Set((Array.isArray(s.outfits)?s.outfits:[]).filter(i=>Number.isInteger(i)&&OUTFITS[i]?.cost));this.read=Object.fromEntries(BOOKS.map(b=>[b.skill,clamp(Math.floor(Number(s.read?.[b.skill])||0),0,3)]));const has=(sex,id)=>HAIR[sex].some(h=>h[0]===id);this.hair={};for(const q of ['m','f'])if(has(q,s.hair?.[q]))this.hair[q]=s.hair[q];this.specs=SPECS.some(q=>q.id===s.specs)?s.specs:null;this.owned=new Set((Array.isArray(s.owned)?s.owned:[]).filter(id=>SPECS.some(q=>q.id===id)));this.wear();
  // The public halls are filed with the shops. Whoever saved the game in one is put back there.
  this.venues=game.config?.street?VENUES.map(V=>({v:{id:'hall-'+V.id,sign:V.name,venue:V,x:V.x,z:V.z,facing:V.facing,entry:V.entry},x:V.entry.x,z:V.entry.z,yaw:V.entry.yaw})):[];for(const d of this.venues){const k=Math.floor(d.x/24)+':'+Math.floor(d.z/24);(this.grid.get(k)||this.grid.set(k,[]).get(k)).push(d)}this.read_=null;this.looked=new Set();const i=s.inside;this.back=i&&[i.u,i.d,i.h,i.yaw].every(Number.isFinite)&&this.venues.find(d=>d.v.venue.id===i.id)?{...i}:null}
 serialize(){const r=this.room,p=this.game.player,l=r?.venue&&this.local(p);return{...(l?{inside:{id:r.venue.id,u:+l.u.toFixed(2),d:+l.d.toFixed(2),h:+(p.height||0).toFixed(2),yaw:+p.yaw.toFixed(3)}}:{}),outfits:[...this.outfits],read:this.read,hair:this.hair,specs:this.specs,owned:[...this.owned]}}
 wear(){const q=SPECS.find(q=>q.id===this.specs);setStyle({hair:{...this.hair},specs:q?[q.id,q.c1,q.c2]:null})}
 mayWear(i){return!OUTFITS[i]?.cost||this.outfits.has(i)}
 // Buildings arrive town by town, so they are filed as they come.
 file(){const L=this.buildings;for(;this.seen<L.length;this.seen++){const v=L[this.seen];if(!v?.sign||v.haven||!Number.isFinite(v.facing))continue;const f=span(v);if(f.w<8.6||f.depth<11.5)continue;const d=doorOf(v),k=Math.floor(d.x/24)+':'+Math.floor(d.z/24);(this.grid.get(k)||this.grid.set(k,[]).get(k)).push({v,...d})}}
 around(p,r){this.file();const out=[];for(let i=Math.floor((p.x-r)/24);i<=Math.floor((p.x+r)/24);i++)for(let j=Math.floor((p.z-r)/24);j<=Math.floor((p.z+r)/24);j++)for(const d of this.grid.get(i+':'+j)||[])if(distance(d,p)<r)out.push(d);return out}
 near(){const g=this.game,p=g.player;if(this.room||p.vehicle||g.dead||g.metro?.active||g.boarding||p.fly||p.swim||p.chute||(p.height||0)>.9)return null;const d=this.around(p,1.9).filter(d=>distance(d,p)<1.75).sort((a,b)=>distance(a,p)-distance(b,p))[0];return d&&footPathClear(p,d,g.boxes)?d:null}
 // The door of one house, for the map: known as soon as the house is there.
 bankDoor(id){const D=this.bankDoors||(this.bankDoors=new Map());if(!D.has(id)){const v=this.buildings.find(v=>v.id===id&&v.bank);if(!v)return null;D.set(id,doorOf(v))}return D.get(id)}
 nearest(kinds){this.file();const p=this.game.player;let best=null,far=1e9;for(const l of this.grid.values())for(const d of l){const e=Math.hypot(d.x-p.x,d.z-p.z);if(e<far&&kinds.includes(this.kind(d.v))){far=e;best=d}}return best&&far<4000?{x:best.x,z:best.z,name:best.v.sign}:null}
 // Called once the rest of a saved game is in place.
 resume(){const i=this.back,g=this.game,p=g.player;this.back=null;if(!i||p.vehicle||g.dead||g.metro?.active)return false;const d=this.venues.find(d=>d.v.venue.id===i.id);if(!d||distance(p,d)>6)return false;this.enter(d);const r=this.room,q=r.at(i.u,i.d),y=i.h>1&&r.strips?g.boxes.decks?.floor(q.x,q.z,i.h+.3)||0:0;if(Math.abs(i.u)<r.W/2&&i.d>1&&i.d<r.D&&Math.abs(y-(i.h>1?i.h:0))<.5&&fits(q.x,q.z,0,'foot',g.boxes,.43,y))Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:i.yaw,pyaw:i.yaw,height:y,ph:y,deck:y});this.armed=true;this.said=true;return true}
 kind(v){return v.venue?'hall':v.shop?'supply':kindOf(v.sign)}
 blocked(){const g=this.game;return g.specialActors?.alert.level?this.near()?.v.venue?'警衛看到警察在找你，暫時不讓你進去。':'店家看到警察在找你，把門鎖上了。':g.street.missions.active&&g.street.missions.crew?.some(e=>e.active&&e.hp>0&&distance(e,g.player)<40)?'外面還在打架，店員不肯開門。':''}
 prompt(){const r=this.room;if(!r){const d=this.near();return d?'進入 '+d.v.sign:null}if(this.seat)return'站起來';const o=this.focus;if(o){const q=this.info(o);return q.can?q.verb+'　'+q.name+(q.cost?' · NT$'+q.cost.toLocaleString():''):q.why}if(r_(this))return'問服務台';return this.atDesk()?(this.room.kind==='supply'?'跟店員買子彈和補給':'跟店員看全部商品'):null}
 atDesk(){const r=this.room;return!!r?.desk&&!this.scared&&(this.game.player.height||0)<1&&distance(r.desk,this.game.player)<1.25}
 interact(){const g=this.game;if(!this.room){const d=this.near();if(!d)return false;const no=this.blocked();if(no){g.emit('toast',no);return true}this.enter(d);return true}if(this.seat){this.stand();return true}if(this.focus){this.buy(this.focus);return true}if(r_(this)){g.emit('toast',r_(this));return true}if(this.atDesk()){g.emit('shop-menu','');return true}return true}
 set(room,on){for(const b of this.solid(room.v)){b.solid=on?false:b.was0;b.sight=on?false:b.was1;b.off=on}if(room.upper)for(const b of this.above(room.v))b.off=on;for(const b of room.boxes){b.off=!on;if(b.layer==='ceiling'){continue}if(b.layer!=='arcade-floor'){b.solid=on;b.sight=on&&b.seen}}}
 // What lies over it, in the way of a room upstairs.
 above(v){return v.over||(v.over=[...this.game.boxes.query(v.x,v.z,2)].filter(b=>b.layer==='ceiling'&&Math.abs(b.x-v.x)<.5&&Math.abs(b.z-v.z)<.5&&b.w>5&&b.d>5))}
 // The one box that fills the ground floor.
 solid(v){if(v.venue)return this.shell(v);const f=span(v);if(!v.core){v.core=[...this.game.boxes.query(v.x,v.z,2)].filter(b=>b.layer==='building'&&Math.abs(b.x-v.x)<3&&Math.abs(b.z-v.z)<3&&b.w>5&&b.d>5);for(const b of v.core){b.was0=b.solid;b.was1=b.sight}}return v.core}
 // Whatever stands where a hall is while someone walks about in it: the house around it, all of it.
 shell(v){if(!v.core){const V=v.venue,a=V.at(-V.W/2-.4,-.4),b=V.at(V.W/2+.4,V.D+.4),x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z);v.core=[...this.game.boxes.query((x0+x1)/2,(z0+z1)/2,Math.max(x1-x0,z1-z0)/2+1)].filter(b=>b.layer!=='interior'&&b.layer!=='arcade-floor'&&!b.off&&b.x+b.w/2>x0&&b.x-b.w/2<x1&&b.z+b.d/2>z0&&b.z-b.d/2<z1);for(const b of v.core){b.was0=b.solid;b.was1=b.sight}}return v.core}
 enter(d){const g=this.game,p=g.player;let r=this.rooms.get(d.v.id);if(!r){const county=g.bag?.local?.()?.county;if(d.v.venue)this.shell(d.v);r=d.v.venue?venueRoom(d.v):roomOf(d.v,county);for(const b of r.boxes)b.seen=b.sight!==false;g.boxes.insert(r.boxes);const C=g.getCombat();for(const b of r.boxes)if(b.layer!=='arcade-floor')C.wallLookup?.set(b,{min:{x:b.x-b.w/2,y:b.y||0,z:b.z-b.d/2},max:{x:b.x+b.w/2,y:(b.y||0)+b.h,z:b.z+b.d/2}});this.rooms.set(d.v.id,r)}
  for(const s of r.spots)s.left=s.stock??1;this.room=r;this.set(r,true);if(r.strips)g.boxes.decks?.put?.('room',r.strips);this.scared=false;this.focus=null;this.said=false;this.visits++;const q=r.at(r.door.u,[2.4,2.1,1.8,1.5].find(d=>[1,.75,.5].every(k=>{const c=r.at(r.door.u,1+(d-1)*k);return fits(c.x,c.z,0,'foot',g.boxes,.5)}))||1.0);Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:r.yaw,pyaw:r.yaw,speed:0,mx:0,mz:0,height:0,ph:0,vy:0,vault:null});g.lastSafe=null;this.armed=false;g.emit('shop-in','',{kind:r.kind});g.emit('indoors','',{on:true});if((g.street.business.robbed.get('b'+r.id)||-1e9)>g.clock-300)this.scared=true;if(r.kind==='supply'&&g.ammoShop)g.ammoShop.navigation=null;if(g.street.waypoint&&distance(g.street.waypoint,d)<8)g.street.waypoint=null;return true}
 leave(quiet=false){const g=this.game,p=g.player,r=this.room;if(!r)return;this.seat=null;this.focus=null;this.set(r,false);g.boxes.decks?.drop?.('room');this.room=null;if(!quiet){const o=this.free(r.outside),yaw=angleDelta(0,r.outside.yaw+Math.PI);Object.assign(p,{x:o.x,z:o.z,px:o.x,pz:o.z,yaw,pyaw:yaw,speed:0,mx:0,mz:0,height:0,ph:0,vy:0});g.lastSafe=null;g.emit('indoors','',{on:false});g.emit('save','')}}
 // Just outside, or if a car has been left there, the nearest free place on the same side of the wall.
 free(o){const g=this.game,ok=q=>fits(q.x,q.z,0,'foot',g.boxes)&&!g.vehicles.some(v=>v.active!==false&&Math.abs(v.h||0)<2&&distance(v,q)<9&&bodiesOverlap(q,'foot',v,v.type,.1))&&!g.entities.some(e=>e.active&&e.hp>0&&distance(e,q)<.7);if(ok(o))return o;for(let r=.8;r<13;r+=.8)for(let i=0;i<=8;i++)for(const k of i?[1,-1]:[1]){const a=k*i*Math.PI/17,q={...o,x:o.x-Math.sin(o.yaw+a)*r,z:o.z-Math.cos(o.yaw+a)*r};if(ok(q))return q}return o}
 // Where the save file should say the player is.
 where(){const o=this.room?.outside;return o?{x:o.x,z:o.z,yaw:o.yaw+Math.PI}:null}
 local(q){const r=this.room,o=r.at(0,0),dx=q.x-o.x,dz=q.z-o.z,s=Math.sin(r.yaw),c=Math.cos(r.yaw);return{u:dx*c-dz*s,d:dx*s+dz*c}}
 step(dt){const g=this.game,p=g.player,r=this.room;if(!r)return;if(g.dead||p.vehicle||g.metro?.active){if(!g.dead)this.leave(true);else this.seat=null;return}const l=this.local(p),low=(p.height||0)<1;if(Math.abs(l.u)>r.W/2+1.2||l.d>r.D+1.2||l.d<-1.2){this.leave(true);return}
  // The way out is the way in.
  if(!this.armed&&l.d>1.25)this.armed=true;const out=low&&Math.abs(l.u-r.door.u)<.85&&l.d<.66;if(out&&(this.armed||p.speed>.5&&Math.cos(angleDelta(r.yaw,p.yaw))<-.4)){this.leave();return}
  if(!this.said&&l.d>1.6){this.said=true;if(!this.scared)g.emit('toast','「'+r.line+'」')}
  if(this.seat){this.dine(dt);return}
  const look=g.viewYaw??p.yaw;let best=null;for(const s of r.spots){const dist=distance(s,p),reach=s.reach||1.45;if(dist>reach||Math.abs((p.height||0)-(s.level||0))>1.2)continue;const a=Math.abs(angleDelta(look,Math.atan2(s.x-p.x,s.z-p.z)));if(a>1.15&&dist>.7)continue;const k=dist+a*.85;if(!best||k<best.k)best={s,k}}this.focus=this.scared?null:best?.s||null;if(this.read_&&this.read_!==this.focus)this.read_=null}
 // ---- goods -------------------------------------------------------------------------------------------
 info(o){const g=this.game,p=g.player,i=ITEMS[o.id],n=g.inventory[o.id]?.count||0,poor=p.money<o.cost,no=t=>({can:false,why:t});let r;
  if(o.k==='view'){const open=this.read_===o;r={name:o.name,note:open?o.text:o.by+'　'+o.year+'　'+o.made,verb:open?'看完了':'看說明牌',can:true,long:open}}
  else if(o.k==='item')r={name:i.name,note:NOTES[o.id]||'',icon:o.id,verb:'買',...(o.left<=0?no('賣完了'):n>=SUPPLY_LIMIT?no('帶不下了，最多 '+SUPPLY_LIMIT+' 件'):g.bag&&!g.bag.space(o.id)?no('背包放不下'):{can:true}),have:n?'已有 '+n:''};
  else if(o.k==='arm')r={name:i.name,note:FEEL[o.id]?.note||NOTES[o.id]||'',icon:o.id,verb:'買',...(n||o.left<=0?no('已經有了'):g.bag&&!g.bag.space(o.id)?no('背包放不下'):{can:true})};
  else if(o.k==='meal')r={name:o.name,note:'坐下來吃　生命 +'+o.hp+(o.boost?'，之後 '+o.boost+' 秒跑得更快':''),verb:'坐下來吃',can:true};
  else if(o.k==='bank')r={name:'夜行銀號 '+o.at,note:o.atm?'存錢、領錢、看明細':'存錢、領錢、開通分存與房租轉帳',verb:'辦理',can:true,free:true};
  else if(o.k==='rest')r={name:o.name,note:'生命和體力全滿',verb:'住一晚',can:true};
  else if(o.k==='wait')r={name:o.name,note:'時間會直接過去',verb:'坐著等',can:true};
  else if(o.k==='wash')r={name:'洗衣加烘乾',note:'乾淨衣服，體力全滿',verb:'洗衣服',can:true};
  else if(o.k==='hair'){const on=(this.hair[heroChoice().sex]||HAIR[heroChoice().sex][0][0])===o.id;r={name:o.name,note:'剪完馬上看得到',verb:'剪這個',...(on?no('現在就是這個髮型'):{can:true})}}
  else if(o.k==='specs'){const own=this.owned.has(o.id),on=this.specs===o.id;r={name:o.name,note:own?'已經買過，可以隨時戴上或拿下':'戴著到處走',verb:on?'拿下來':own?'戴上':'買來戴',can:true};if(own)r.free=true}
  else if(o.k==='outfit'){const own=this.mayWear(o.i),on=heroChoice().outfit===o.i;r={name:OUTFITS[o.i].name,note:own?'衣櫃裡有，免費換上':'買了就放進衣櫃',verb:own?'換上':'買來穿',free:own,...(on?no('正穿在身上'):{can:true})}}
  else if(o.k==='ride'){const c=CATALOGUE.find(c=>c.model===o.id),own=g.street.rides.list.some(q=>q.model===o.id);r={name:MODELS[o.id].name,note:c.note+(own?'　車庫裡已經有一台':''),verb:'買下',can:true}}
  else if(o.k==='fix'){const v=this.broken();r={name:'修理停在外面的車',note:v?MODELS[v.model].name+'　車況 '+Math.ceil(v.hp)+'%':'附近要有你開來的車',verb:'修車',...(v?{can:true}:no('附近沒有需要修的車'))}}
  else if(o.k==='book'){const at=this.read[o.skill],w=g.street.growth,name={run:'體能',power:'力量',aim:'槍法',drive:'駕駛'}[o.skill];o={...o,cost:BOOK_COST[Math.min(2,at)]};r={name:o.title+(at?' '+['','二','三'][Math.min(2,at)]+'冊':''),note:name+'經驗 +'+BOOK_XP,verb:'買來讀',cost:o.cost,...(at>=3?no('這系列都讀完了'):w.progress(o.skill)>=1&&w.level(o.skill)>=10?no('已經練到最高級'):{can:true})}}
  else if(o.k==='bag'){const b=g.bag?.next?.();r=b?{name:b.name,note:'可以裝 '+b.room+' 格',verb:'換這個',cost:b.cost,can:true}:{name:'背包',note:'已經是最大的了',...no('不用換了')}}
  r.cost=r.free?0:r.cost??o.cost;if(r.can&&p.money<r.cost)Object.assign(r,no('還差 NT$'+Math.ceil(r.cost-p.money).toLocaleString()));return r}
 broken(){const g=this.game,o=this.room.outside;return g.vehicles.filter(v=>v.active!==false&&v.owned&&!v.burnt&&!v.craft&&v.hp<99&&distance(v,o)<42).sort((a,b)=>distance(a,o)-distance(b,o))[0]||null}
 buy(o){const g=this.game,p=g.player,q=this.info(o);if(o.k==='view'){this.look(o);return true}if(o.k==='bank'){g.street.bank.open();return true}if(!q.can){g.emit('toast',q.why);return false}
  const pay=t=>{p.money-=q.cost;g.emit(q.cost?'bought':'toast',t,{cost:q.cost});g.emit('save','')};
  if(o.k==='item'||o.k==='arm'){o.left--;g.bag?g.bag.add(o.id):g.inventory[o.id].count++;pay(q.name+(q.cost?' · -NT$'+q.cost.toLocaleString():''))}
  else if(o.k==='meal'){this.seat={...o.seat,o,t:0,given:0,x0:p.x,z0:p.z};p.speed=0;p.mx=p.mz=0;pay(q.name+' · -NT$'+q.cost)}
  else if(o.k==='rest'||o.k==='wait'){pay(o.k==='rest'?'睡了一覺。':'時間過去了。');if(o.k==='rest'){p.hp=100;p.stamina=100}g.time=o.to;g.emit('rest','',{})}
  else if(o.k==='wash'){p.stamina=100;p.boost=Math.max(p.boost||0,20);pay('衣服又香又熱 · -NT$'+q.cost)}
  else if(o.k==='hair'){this.hair[heroChoice().sex]=o.id;this.wear();pay('剪好了，'+o.name+' · -NT$'+q.cost)}
  else if(o.k==='specs'){if(this.specs===o.id){this.specs=null;pay('拿下'+o.name)}else{this.owned.add(o.id);this.specs=o.id;pay('戴上'+o.name+(q.cost?' · -NT$'+q.cost:''))}this.wear()}
  else if(o.k==='outfit'){if(OUTFITS[o.i].cost)this.outfits.add(o.i);pay('換上'+q.name+(q.cost?' · -NT$'+q.cost.toLocaleString():''));g.emit('outfit','',{i:o.i})}
  else if(o.k==='ride')return g.street.rides.buy(o.id);
  else if(o.k==='fix'){const v=this.broken();v.hp=100;v.brokenReported=false;v.burn=undefined;pay(MODELS[v.model].name+'修好了 · -NT$80')}
  else if(o.k==='book'){this.read[o.skill]++;pay('讀完了'+q.name+' · -NT$'+q.cost);g.street.growth.add(o.skill,BOOK_XP)}
  else if(o.k==='bag'){p.money-=q.cost;g.bag.level++;g.emit('bought','換成'+q.name+' · -NT$'+q.cost.toLocaleString(),{cost:q.cost});g.emit('save','')}
  return true}
 // The caption beside a work, open and shut. Someone who has read them all is told so once.
 look(o){const g=this.game,r=this.room;if(this.read_===o){this.read_=null;return}this.read_=o;const n=r.spots.length,had=r.spots.every(s=>this.looked.has(s.id));this.looked.add(o.id);g.emit('page','');if(!had&&r.spots.every(s=>this.looked.has(s.id)))g.emit('feat','',{title:'看完全館',detail:r.name+'　'+n+' 件作品',small:true})}
 // A meal takes a few seconds and does its good while you eat.
 dine(dt){const g=this.game,p=g.player,s=this.seat;s.t+=dt;const k=clamp((s.t-.9)/3.6,0,1),due=s.o.hp*k;if(due>s.given){p.hp=Math.min(100,p.hp+due-s.given);s.given=due}if(k>=1&&!s.done){s.done=true;if(s.o.boost)p.boost=Math.max(p.boost||0,s.o.boost);g.emit('toast','吃飽了。')}if(s.t>5.6)this.stand()}
 stand(){const s=this.seat;if(!s)return;const p=this.game.player;p.hp=Math.min(100,p.hp+Math.max(0,s.o.hp-s.given));if(s.o.boost)p.boost=Math.max(p.boost||0,s.o.boost);this.seat=null}
 // Pointing a gun at the counter still works, but the shop will not serve you afterwards.
 held(){const r=this.room,g=this.game,p=g.player;if(!r?.clerk||r.kind==='bank'||this.scared||r.venue)return null;const a=Math.abs(angleDelta(g.viewYaw??p.yaw,Math.atan2(r.clerk.x-p.x,r.clerk.z-p.z)));return distance(r.clerk,p)<6.5&&a<.35?{id:'b'+r.id,name:r.name}:null}
}
