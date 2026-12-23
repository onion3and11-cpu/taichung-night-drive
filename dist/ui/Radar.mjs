import {roadPoint} from '../data/roads.mjs';
import {RAMPS,TRAPS} from '../street/Extras.mjs';
import {GARAGE} from '../street/story.mjs';
// Street map that turns with the view. The player sits low in the frame, so most of it shows what lies ahead.
const C={ground:'#1b2527',block:'#2a3636',edge:'#10181a',road:'#8a918a',main:'#cfc8b0',park:'#3f6b4a',water:'#4f8790',plaza:'#5b5f58',route:'#ffb347',me:'#fffaea',hot:'#ff6a4d',goal:'#ffc35e'};
export class Radar{
 constructor(canvas,game){this.canvas=canvas;this.game=game;this.time=0;this.zoom=1;this.others=[]}
 draw(dt,route,yaw){this.time-=dt;if(this.time>0)return;this.time=1/32;const g=this.game,c=this.canvas,ctx=c.getContext('2d'),w=c.width,h=c.height,p=g.player,fast=p.vehicle?Math.min(1,Math.abs(p.speed)/30):0,want=(p.vehicle?205+fast*130:135);this.zoom+=((this.span?want/this.span:1)-1)*.08;this.span=(this.span||want)+(want-(this.span||want))*.08;
  const k=w/this.span,s=Math.sin(yaw),o=Math.cos(yaw),cx=w/2,cy=h*.67,at=q=>{const dx=q.x-p.x,dz=q.z-p.z;return[cx+(dz*s-dx*o)*k,cy-(dx*s+dz*o)*k]},reach=this.span*1.05,close=q=>Math.abs(q.x-p.x)<reach+(q.w||0)/2&&Math.abs(q.z-p.z)<reach+(q.d||0)/2,poly=(x,z,W,D)=>{ctx.beginPath();[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([a,b],i)=>{const q=at({x:x+a*W/2,z:z+b*D/2});i?ctx.lineTo(...q):ctx.moveTo(...q)});ctx.closePath()};
  ctx.clearRect(0,0,w,h);ctx.fillStyle=C.block;ctx.fillRect(0,0,w,h);ctx.lineCap='butt';ctx.lineJoin='round';
  for(const l of g.localLandmarks?.()||[]){if(!l.city||!close({x:l.modelX,z:l.modelZ,w:l.w,d:l.d}))continue;const green=['cityPark','cityGreen','cityMaple'].includes(l.kind);ctx.fillStyle=green?C.park:C.plaza;poly(l.modelX,l.modelZ,l.w,l.d);ctx.fill();if(['cityPark','cityMaple'].includes(l.kind)){const m=at({x:l.modelX,z:l.modelZ-l.d*.04});ctx.fillStyle=C.water;ctx.save();ctx.translate(...m);ctx.rotate(yaw);ctx.beginPath();ctx.ellipse(0,0,l.w*.29*k,l.d*.25*k,0,0,7);ctx.fill();ctx.restore()}}
  const roads=(g.region?.roads||g.config.roads||[]).filter(r=>{const q=r.axis==='x'?{x:(r.start+r.end)/2,z:r.fixed,w:r.end-r.start,d:r.width}:{x:r.fixed,z:(r.start+r.end)/2,w:r.width,d:r.end-r.start};return close(q)});
  for(const pass of [0,1])for(const r of roads){const a=at(roadPoint(r,r.start)),b=at(roadPoint(r,r.end));ctx.strokeStyle=pass?r.type==='boulevard'?C.main:C.road:C.edge;ctx.lineWidth=r.width*k*(pass?.92:.92)+(pass?0:5);ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke()}
  if(route?.length){ctx.strokeStyle=C.route;ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(cx,cy);for(const n of route)ctx.lineTo(...at(n));ctx.stroke()}
  const st=g.street,central=g.region?.id==='central',alert=g.specialActors?.alert,edge=16;
  const blip=(q,color,mark,hold,size=13)=>{let[x,y]=at(q);const out=x<edge||x>w-edge||y<edge||y>h-edge;if(out&&!hold)return;if(out){const dx=x-cx,dy=y-cy,f=Math.min(...[dx>0?(w-edge-cx)/dx:dx<0?(edge-cx)/dx:9e9,dy>0?(h-edge-cy)/dy:dy<0?(edge-cy)/dy:9e9]);x=cx+dx*f;y=cy+dy*f}ctx.fillStyle=C.edge;ctx.beginPath();ctx.arc(x,y,size+3,0,7);ctx.fill();ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,size,0,7);ctx.fill();if(mark){ctx.fillStyle='#14201f';ctx.font='900 '+Math.round(size*1.3)+'px "Noto Sans TC","Microsoft JhengHei",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(mark,x,y+1)}},dot=(q,color,r=5)=>{const[x,y]=at(q);if(x<-9||x>w+9||y<-9||y>h+9)return;ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()};
  for(const q of g.ammoShop?.shops||[])if(close(q))blip(q,'#e5bf7f','$',false,10);
  for(const q of g.metro?.stations||[])if((q.region||'central')===(g.region?.id||'central')&&close(q.entry))blip(q.entry,q.line==='regional'?'#e8bf7e':'#78bdcb','站',false,10);
  if(st&&central){const x=st.extras;for(const r of RAMPS)if(close(r)&&!x.jumps.has(r.id))blip(r,'#b9a4ff','飛',false,9);for(const t of TRAPS)if(close(t))blip(t,'#9fb4bd','速',false,8);for(const q of x.cakes)if(!x.got.has(q.id)&&Math.hypot(q.x-p.x,q.z-p.z)<70)dot(q,'#ffd978',6);
   if(p.vehicle&&Math.hypot(GARAGE.x-p.x,GARAGE.z-p.z)<900&&(alert?.level||g.activeVehicle()?.hp<60)||close(GARAGE))blip(GARAGE,'#8fd3c6','修',!!alert?.level)}
  // Police and what they can see.
  const cone=(q,L,a)=>{const[x,y]=at(q),d=yaw-q.yaw;ctx.save();ctx.translate(x,y);ctx.rotate(d);ctx.fillStyle='rgba(126,180,255,.20)';ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,L*k,-Math.PI/2-a,-Math.PI/2+a);ctx.fill();ctx.restore()};
  if(alert?.level){if(alert.search>.12&&alert.lastKnown){const[x,y]=at(alert.lastKnown);ctx.fillStyle='rgba(120,170,235,.16)';ctx.beginPath();ctx.arc(x,y,62*k,0,7);ctx.fill()}for(const v of g.vehicles)if(v.active!==false&&v.crew>0&&close(v)){cone(v,46,.5);dot(v,Math.floor(g.clock*5)%2?'#7db4ff':'#ff6a60',7)}}
  for(const e of g.entities){if(!e.active||e.hp<=0||!e.special||Math.abs(e.x-p.x)>reach||Math.abs(e.z-p.z)>reach)continue;if(e.role==='police'){if(alert?.level)cone(e,30,.55);dot(e,'#7db4ff',5)}else if(e.role==='team'&&(e.aggro>0||e.mission))dot(e,C.hot,5)}
  for(const v of g.vehicles)if(v.active!==false&&v.driver&&close(v))dot(v,C.hot,7);
  for(const q of this.others)if(q.at)blip(q.at,q.color||'#8fd3c6',(q.name||'?')[0],false,10);
  if(st&&central){const m=st.missions,t=m.marker();if(!m.active)for(const q of m.offers())blip(q,q.color,q.mark,q.kind==='story');if(st.waypoint)blip(st.waypoint,'#f1e6cb','★',true);if(t)blip(t,t.hot?C.hot:C.goal,'',true,11)}
  // North, then the player.
  {const n=Math.hypot(w,h),x=s*0-(-1)*0,dx=-s,dy=o,f=Math.min(dx?((dx>0?w-15-cx:cx-15)/Math.abs(dx)):9e9,dy?((dy>0?h-15-cy:cy-15)/Math.abs(dy)):9e9);ctx.fillStyle='#10181ad0';ctx.beginPath();ctx.arc(cx+dx*f,cy+dy*f,12,0,7);ctx.fill();ctx.fillStyle=C.me;ctx.font='900 15px Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',cx+dx*f,cy+dy*f+1)}
  ctx.save();ctx.translate(cx,cy);ctx.rotate(yaw-p.yaw);ctx.fillStyle=C.edge;ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(13,14);ctx.lineTo(0,7);ctx.lineTo(-13,14);ctx.closePath();ctx.fill();ctx.fillStyle=C.me;ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(9,10);ctx.lineTo(0,5);ctx.lineTo(-9,10);ctx.closePath();ctx.fill();ctx.restore()}
}
