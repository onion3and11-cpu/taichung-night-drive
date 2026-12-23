import {SLICE_ROADS} from '../data/stationSlice.mjs';
import {roadPoint} from '../data/roads.mjs';
export const ROAD_Y=.008,PAINT_THICKNESS=.003;
export const crossingsFor=(r,roads=SLICE_ROADS)=>roads.filter(o=>o.axis!==r.axis&&o.fixed>=r.start&&o.fixed<=r.end&&r.fixed>=o.start&&r.fixed<=o.end);
export function roadIntervals(r,padding=0,roads=SLICE_ROADS){
 let ranges=[[r.start+.2,r.end-.2]];
 for(const cross of crossingsFor(r,roads)){const lo=cross.fixed-cross.width/2-padding,hi=cross.fixed+cross.width/2+padding;ranges=ranges.flatMap(([a,b])=>hi<=a||lo>=b?[[a,b]]:[[a,Math.min(lo,b)],[Math.max(hi,a),b]].filter(([c,d])=>d-c>.1))}
 return ranges;
}
export function roadMarkings(roads=SLICE_ROADS){const marks=[],reflectors=[],parking=[],crosswalks=[];
 const add=(r,t,offset,length,width,kind,color='#e8dfc8',yaw=null)=>{const p=roadPoint(r,t);p[r.axis==='x'?'z':'x']+=offset;marks.push({...p,w:r.axis==='x'?length:width,d:r.axis==='z'?length:width,y:ROAD_Y+PAINT_THICKNESS/2,h:PAINT_THICKNESS,kind,color,yaw:yaw??0,road:r.id})};
 for(const r of roads){
  for(const [a,b]of roadIntervals(r,4.4,roads)){
   for(const side of [-1,1])add(r,(a+b)/2,side*.15,b-a,.1,'centre','#d6b367');
   for(let t=a+1;t<b-1;t+=8){const p=roadPoint(r,t);reflectors.push({...p,axis:r.axis})}
  }
  if(r.lanes===4)for(const [a,b]of roadIntervals(r,10.2,roads))for(const side of [-1,1])for(let t=a+1;t+2.6<b;t+=6)add(r,t+1.3,side*6,2.6,.12,'lane');
  const near=(t,radius=15)=>crossingsFor(r,roads).some(c=>Math.abs(t-c.fixed)<c.width/2+radius);
  for(let t=r.start+21;t<r.end-16;t+=32){if(near(t))continue;for(const side of [-1,1]){
   const offset=side*(r.lanes===4?3:r.width/4),p=roadPoint(r,t);p[r.axis==='x'?'z':'x']+=offset;const yaw=r.axis==='x'?side*Math.PI/2:side<0?0:Math.PI;
   marks.push({...p,w:.16,d:2.6,h:PAINT_THICKNESS,y:ROAD_Y+PAINT_THICKNESS/2,yaw,kind:'arrow',road:r.id,color:'#e8dfc8'});
   for(const wing of [-1,1])marks.push({x:p.x+Math.sin(yaw)*.9+Math.cos(yaw)*wing*.3,z:p.z+Math.cos(yaw)*.9-Math.sin(yaw)*wing*.3,w:.14,d:1,h:PAINT_THICKNESS,y:ROAD_Y+PAINT_THICKNESS/2,yaw:yaw-wing*.66,kind:'arrow',road:r.id,color:'#e8dfc8'});
   if(r.width>=18){const parkOffset=side*(r.width/2-1.1);for(const end of [-2.65,2.65])add(r,t+end,parkOffset,.1,2.1,'parking');add(r,t,side*(r.width/2-2.15),5.3,.1,'parking');const q=roadPoint(r,t);q[r.axis==='x'?'z':'x']+=parkOffset;parking.push({...q,yaw:r.axis==='x'?side*Math.PI/2:side<0?0:Math.PI,road:r.id});}
  }}
  for(const cross of crossingsFor(r,roads))for(const side of [-1,1]){const edge=cross.fixed+side*cross.width/2,t=edge+side*2.1;if(edge+side*10.5<r.start||edge+side*10.5>r.end)continue;
   crosswalks.push({road:r.id,axis:r.axis,t,edge,side});for(let lateral=-r.width/2+.7;lateral<r.width/2-.5;lateral+=1.25)add(r,t,lateral,2.4,.6,'crosswalk');
   const offset=side*(r.axis==='x'?-1:1)*r.width/4,width=r.width/2-1.1,stop=edge+side*9.4;
   add(r,stop,offset,.32,width,'stop');for(const end of [4.4,8.8])add(r,edge+side*end,offset,.1,width*.84,'scooter-box');for(const lateral of [-1,1])add(r,edge+side*6.6,offset+lateral*width*.42,4.4,.1,'scooter-box');
   // Two small rectangular wheel outlines and a frame make a paint-only scooter stencil.
   for(const wheel of [-.55,.55]){add(r,edge+side*6.6+wheel,offset,.3,.38,'scooter-symbol');}add(r,edge+side*6.6,offset,1.1,.1,'scooter-symbol');add(r,edge+side*6.25,offset+.25,.1,.5,'scooter-symbol');
  }
 }
 return{marks,reflectors,parking,crosswalks};
}

// A union grid gives every intersection one asphalt surface, without coplanar road overlap.
export function roadSurfaceCells(roads=SLICE_ROADS,sidewalk=false){const rectangle=(r,extra)=>r.axis==='x'?{x0:r.start,x1:r.end,z0:r.fixed-r.width/2-extra,z1:r.fixed+r.width/2+extra}:{x0:r.fixed-r.width/2-extra,x1:r.fixed+r.width/2+extra,z0:r.start,z1:r.end},inner=roads.map(r=>rectangle(r,0)),outer=roads.map(r=>rectangle(r,r.sidewalk)),rects=sidewalk?[...inner,...outer]:inner,xs=[...new Set(rects.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b),zs=[...new Set(rects.flatMap(r=>[r.z0,r.z1]))].sort((a,b)=>a-b),cells=[];
 for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const x=(xs[i-1]+xs[i])/2,z=(zs[j-1]+zs[j])/2,inside=list=>list.some(r=>x>r.x0&&x<r.x1&&z>r.z0&&z<r.z1);if(sidewalk?inside(outer)&&!inside(inner):inside(inner))cells.push({x0:xs[i-1],x1:xs[i],z0:zs[j-1],z1:zs[j]})}return cells;
}
export function groundHeight(x,z,roads=SLICE_ROADS,boxes=null){if(roads.some(r=>(r.axis==='x'?x:z)>=r.start&&(r.axis==='x'?x:z)<=r.end&&Math.abs((r.axis==='x'?z:x)-r.fixed)<=r.width/2))return ROAD_Y;
 if(roads.some(r=>(r.axis==='x'?x:z)>=r.start&&(r.axis==='x'?x:z)<=r.end&&Math.abs((r.axis==='x'?z:x)-r.fixed)<=r.width/2+r.sidewalk))return .14;
 if(boxes)for(const b of boxes.query?boxes.query(x,z,0):boxes)if(b.layer==='arcade-floor'&&Math.abs(x-b.x)<=b.w/2&&Math.abs(z-b.z)<=b.d/2)return .14;
 return x>=8&&x<=90&&z>=137.5&&z<=172.5?.05:-.15;
}
