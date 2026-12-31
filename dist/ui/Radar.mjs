import {MODELS} from '../street/Models.mjs';
import {roadPoint} from '../data/roads.mjs';
import {RAMPS,TRAPS} from '../street/Extras.mjs';
import {WORKSHOPS,nearestWorkshop} from '../data/workshops.mjs';
import {HAVENS,doorstep} from '../data/havens.mjs';
import {SIGHT} from '../street/Sight.mjs';
import {atlas,ATLAS} from './Atlas.mjs';
import {LS} from '../data/land.mjs';
import {LINES} from '../data/routes.mjs';
import {LANES} from '../data/sights.mjs';
import {GARRISON} from '../data/depots.mjs';
import {VENUES} from '../data/venues.mjs';
// Street map that turns with the view. The player sits low in the frame, so most of it shows what lies ahead.
const C={ground:'#1b2527',block:'#2a3636',edge:'#10181a',road:'#8a918a',main:'#cfc8b0',park:'#3f6b4a',water:'#4f8790',plaza:'#5b5f58',sea:'#2f5a6b',hill:'#33483a',route:'#ffb347',me:'#fffaea',hot:'#ff6a4d',goal:'#ffc35e'};
export class Radar{
 constructor(canvas,game){this.canvas=canvas;this.game=game;this.time=0;this.zoom=1;this.others=[]}
 draw(dt,route,yaw){this.time-=dt;if(this.time>0)return;this.time=1/32;const g=this.game,c=this.canvas,ctx=c.getContext('2d'),w=c.width,h=c.height,p=g.player,fast=p.vehicle?Math.min(1,Math.abs(p.speed)/30):0,want=(p.vehicle?205+fast*130:135)+Math.min(420,(p.height||0)*3.2);this.zoom+=((this.span?want/this.span:1)-1)*.08;this.span=(this.span||want)+(want-(this.span||want))*.08;
  const k=w/this.span,s=Math.sin(yaw),o=Math.cos(yaw),cx=w/2,cy=h*.67,at=q=>{const dx=q.x-p.x,dz=q.z-p.z;return[cx+(dz*s-dx*o)*k,cy-(dx*s+dz*o)*k]},reach=this.span*1.05,close=q=>Math.abs(q.x-p.x)<reach+(q.w||0)/2&&Math.abs(q.z-p.z)<reach+(q.d||0)/2,poly=(x,z,W,D)=>{ctx.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i)=>{const q=at({x:x+a*W/2,z:z+b*D/2});i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath()};
  ctx.clearRect(0,0,w,h);ctx.fillStyle=C.block;ctx.fillRect(0,0,w,h);ctx.lineCap='butt';ctx.lineJoin='round';
  const base=g.config.home&&atlas(true);if(base){ctx.save();ctx.transform(-o*k,-s*k,s*k,-o*k,cx,cy);const R=reach*1.5,sx=Math.max(0,(p.x-R-ATLAS.x)/LS),sz=Math.max(0,(p.z-R-ATLAS.z)/LS),ex=Math.min(base.width,(p.x+R-ATLAS.x)/LS),ez=Math.min(base.height,(p.z+R-ATLAS.z)/LS);if(ex>sx&&ez>sz)ctx.drawImage(base,sx,sz,ex-sx,ez-sz,ATLAS.x+sx*LS-p.x,ATLAS.z+sz*LS-p.z,(ex-sx)*LS,(ez-sz)*LS);ctx.restore();if(p.x>-1900&&p.x<300&&p.z>-700&&p.z<500){ctx.fillStyle=C.block;poly(-811,-93,1818,806);ctx.fill()}
   for(const q of g.region?.pads||[])if(close(q)){ctx.fillStyle=q.kind==='pier'?'#8a7257':q.kind==='asphalt'?C.road:C.plaza;poly(q.x,q.z,q.w,q.d);ctx.fill()}}
  for(const l of g.localLandmarks?.()||[]){if(!l.city||l.west&&l.kind!=='cityChapel'||!close({x:l.modelX,z:l.modelZ,w:l.w,d:l.d}))continue;const green=['cityPark','cityGreen','cityMaple'].includes(l.kind);ctx.fillStyle=green?C.park:C.plaza;poly(l.modelX,l.modelZ,l.w,l.d);ctx.fill();if(['cityPark','cityMaple'].includes(l.kind)){const m=at({x:l.modelX,z:l.modelZ-l.d*.04});ctx.fillStyle=C.water;ctx.save();ctx.translate(...m);ctx.rotate(yaw);ctx.beginPath();ctx.ellipse(0,0,l.w*.29*k,l.d*.25*k,0,0,7);ctx.fill();ctx.restore()}}
  const roads=(g.region?.roads||g.config.roads||[]).filter(r=>{const q=r.axis==='x'?{x:(r.start+r.end)/2,z:r.fixed,w:r.end-r.start,d:r.width}:{x:r.fixed,z:(r.start+r.end)/2,w:r.width,d:r.end-r.start};return close(q)});
  for(const pass of [0,1])for(const r of roads){const a=at(roadPoint(r,r.start)),b=at(roadPoint(r,r.end));ctx.strokeStyle=pass?r.type==='boulevard'?C.main:C.road:C.edge;ctx.lineWidth=r.width*k*(pass?.92:.92)+(pass?0:5);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
  const open=(list,style)=>{for(const r of list){let on=false;ctx.beginPath();for(const q of r.points){const near=Math.abs(q.x-p.x)<reach*1.4&&Math.abs(q.z-p.z)<reach*1.4;if(near||on){const v=at(q);on?ctx.lineTo(...v):ctx.moveTo(...v)}on=near}style(r);ctx.stroke()}};
  if(this.pathsAt===undefined||Math.hypot(p.x-this.pathsAt.x,p.z-this.pathsAt.z)>60){this.pathsAt={x:p.x,z:p.z};const hit=r=>r.points.some(q=>Math.abs(q.x-p.x)<reach*1.4+90&&Math.abs(q.z-p.z)<reach*1.4+90);this.paths=[...(g.region?.paths||[]),...(g.config.home?LANES:[])].filter(hit);this.rails=g.config.home?LINES.filter(hit):[]}
  open(this.rails,r=>{ctx.strokeStyle=r.color;ctx.lineWidth=4});for(const pass of [0,1])open(this.paths,r=>{ctx.strokeStyle=pass?r.type==='boulevard'?C.main:C.road:C.edge;ctx.lineWidth=r.width*k*.92+(pass?0:5)});
  if(route?.length){ctx.strokeStyle=C.route;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cx,cy);for(const n of route)ctx.lineTo(...at(n));ctx.stroke()}
  const st=g.street,central=g.region?.id==='central',alert=g.specialActors?.alert,edge=16;
  const blip=(q,color,mark,hold,size=13)=>{let[x,y]=at(q);const out=x<edge||x>w-edge||y<edge||y>h-edge;if(out&&!hold)return;if(out){const dx=x-cx,dy=y-cy,f=Math.min(...[dx>0?(w-edge-cx)/dx:dx<0?(edge-cx)/dx:9e9,dy>0?(h-edge-cy)/dy:dy<0?(edge-cy)/dy:9e9]);x=cx+dx*f;y=cy+dy*f}ctx.fillStyle=C.edge;ctx.beginPath();ctx.arc(x,y,size+3,0,7);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,size,0,7);ctx.fill();if(mark){ctx.fillStyle='#14201f';ctx.font='900 '+Math.round(size*(mark.length>1?.82:1.3))+'px "Noto Sans TC","Microsoft JhengHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(mark,x,y+1)}},dot=(q,color,r=5)=>{const[x,y]=at(q);if(x<-9||x>w+9||y<-9||y>h+9)return;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()};
  for(const q of g.ammoShop?.shops||[])if(close(q))blip(q,'#e5bf7f','$',false,10);
  for(const q of g.metro?.stations||[])if(close(q.entry))blip(q.entry,q.color||'#78bdcb','站',false,10);
  for(const l of g.localLandmarks?.()||[])if(l.kind==='sight'&&close(l))blip(l,p.visited.includes(l.name)?'#93c6ac':'#f0e6cd','景',false,10);
  for(const q of GARRISON){const d=Math.hypot(q.x-p.x,q.z-p.z);if(d<620||close(q))blip(q,q.display?'#d8d2bf':'#b9c98b',q.display?'展':'軍',d<(q.display?200:620),11)}
  for(const v of VENUES)if(close(v.entry))blip(v.entry,'#e7b3a0','館',false,11);if(g.street?.bank)for(const q of g.street.bank.places())if(close(q))blip(q,q.kind==='atm'?'#cfe3b4':'#8fd3a6',q.kind==='atm'?'ATM':'銀',false,q.kind==='atm'?10:11);
  if(st?.lastbus?.rider.active&&['wait','board'].includes(st.lastbus.stage))blip(st.lastbus.rider,'#ffd98a','招',Math.hypot(st.lastbus.rider.x-p.x,st.lastbus.rider.z-p.z)<150,10);
  if(st?.wake&&central){for(const v of HAVENS)if(close(v))blip(doorstep(v),v.kind==='care'?'#f2a08c':'#9cc3ee',v.kind==='care'?'醫':'警',false,10);const b=g.vehicles.find(v=>v.id==='bike0');if(b&&b.active!==false&&p.vehicle!==b.id&&!b.burnt)blip(b,'#ffe08a','機',Math.hypot(b.x-p.x,b.z-p.z)<600,10)}
  if(st&&central){for(const q of st.business?.places||[])if(close(q))blip(q,q.id in st.business.owned?'#8fd3a6':'#b9d6e8','房',false,9);for(const v of st.craft?.list||[])if(v.active&&!v.occupied&&!v.burnt&&close(v))blip(v,'#f1e6cb',MODELS[v.model]?.water?'船':'飛',false,10);const air=st.chopper;if(air?.active){const L=at(air.light);ctx.fillStyle='rgba(214,230,255,.34)';ctx.beginPath();ctx.arc(L[0],L[1],8*k,0,7);ctx.fill();dot(air.v,Math.floor(g.clock*5)%2?'#7db4ff':'#ff6a60',9)}const x=st.extras;for(const r of RAMPS)if(close(r)){const[X,Y]=at(r);if(X>8&&X<w-8&&Y>8&&Y<h-8){ctx.save();ctx.translate(X,Y);ctx.rotate(yaw-r.yaw);ctx.fillStyle=C.edge;ctx.fillRect(-7,-13,14,26);ctx.fillStyle='#ff6a3c';ctx.fillRect(-6,-12,12,3);ctx.fillStyle=x.jumps.has(r.id)?'#8d84b4':'#b9a4ff';ctx.beginPath();ctx.moveTo(0,-8);ctx.lineTo(6,1);ctx.lineTo(2.4,1);ctx.lineTo(2.4,11);ctx.lineTo(-2.4,11);ctx.lineTo(-2.4,1);ctx.lineTo(-6,1);ctx.closePath();ctx.fill();ctx.restore()}}for(const t of TRAPS)if(close(t))blip(t,'#9fb4bd','速',false,8);for(const q of x.cakes)if(!x.got.has(q.id)&&Math.hypot(q.x-p.x,q.z-p.z)<70)dot(q,'#ffd978',6);
   // The nearest workshop: held at the edge of the map while driving within a few streets of it, and from further off when it is needed.
   {const w=nearestWorkshop(p),d=Math.hypot(w.x-p.x,w.z-p.z),need=alert?.level||g.activeVehicle()?.hp<60;if(p.vehicle&&!g.activeVehicle()?.craft&&d<(need?1500:320)||close(w))blip(w,'#8fd3c6','改',!!p.vehicle,need?12:10)}}
  // Police and what they can see.
  const cone=(q,L,a)=>{const[x,y]=at(q),d=yaw-q.yaw;ctx.save();ctx.translate(x,y);ctx.rotate(d);ctx.fillStyle='rgba(126,180,255,.20)';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,L*k,-Math.PI/2-a,-Math.PI/2+a);ctx.fill();ctx.restore()};
  if(alert?.level){if(alert.lost&&alert.lastKnown){const[x,y]=at(alert.lastKnown);ctx.fillStyle='rgba(120,170,235,.16)';ctx.beginPath();ctx.arc(x,y,SIGHT.ring*k,0,7);ctx.fill()}for(const v of g.vehicles)if(v.active!==false&&v.crew>0&&close(v)){cone(v,SIGHT.car.range,SIGHT.car.half);dot(v,Math.floor(g.clock*5)%2?'#7db4ff':'#ff6a60',7)}}
  for(const e of g.entities){if(!e.active||e.hp<=0||!e.special||Math.abs(e.x-p.x)>reach||Math.abs(e.z-p.z)>reach)continue;if(e.role==='police'){if(alert?.level)cone(e,SIGHT.foot.range,SIGHT.foot.half);dot(e,'#7db4ff',5)}else if(e.role==='team'&&(e.aggro>0||e.mission))dot(e,C.hot,5)}
  for(const v of g.vehicles)if(v.active!==false&&v.driver&&close(v))dot(v,C.hot,7);
  for(const q of this.others)if(q.at)blip(q.at,q.color||'#8fd3c6',(q.name||'?')[0],!!q.hold,q.hold?12:10);
  if(st&&central){const m=st.missions,t=m.marker();if(!m.active)for(const q of m.offers())blip(q,q.color,q.mark,q.kind==='story');if(st.waypoint)blip(st.waypoint,'#f1e6cb','★',true);if(t)blip(t,t.hot?C.hot:C.goal,'',true,11)}
  // North, then the player.
  {const n=Math.hypot(w,h),x=s*0-(-1)*0,dx=-s,dy=o,f=Math.min(dx?((dx>0?w-15-cx:cx-15)/Math.abs(dx)):9e9,dy?((dy>0?h-15-cy:cy-15)/Math.abs(dy)):9e9);ctx.fillStyle='#10181ad0';ctx.beginPath();ctx.arc(cx+dx*f,cy+dy*f,12,0,7);ctx.fill();ctx.fillStyle=C.me;ctx.font='900 15px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',cx+dx*f,cy+dy*f+1)}
  ctx.save();ctx.translate(cx,cy);ctx.rotate(yaw-p.yaw);ctx.fillStyle=C.edge;ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(13,14);ctx.lineTo(0,7);ctx.lineTo(-13,14);ctx.closePath();ctx.fill();ctx.fillStyle=C.me;ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(9,10);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.closePath();ctx.fill();ctx.restore()}
}
