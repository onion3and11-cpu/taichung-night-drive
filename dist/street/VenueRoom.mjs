// The room behind one of the public doors, in the same measures as the inside of a shop (street/Stores.mjs): u to the left when
// walking in, d from the door. The plan is a few lines of numbers in data/venues.mjs; this turns it into walls, floors, stairs,
// things to look at and people who look at them. Upstairs everything carries its height, so nobody is stopped by what is on the other floor.
export function venueRoom(v){
 const V=v.venue,{W,D,H,yaw,at}=V,s=Math.sin(yaw),flat=Math.abs(s)>.5,room={id:v.id,v,venue:V,kind:'hall',name:V.name,W,D,H,yaw,at,door:{u:V.door},outside:v.entry,parts:[],spots:[],seats:[],people:[],rides:[],boxes:[],lamps:[],tint:V.tint,line:V.line};
 const block=(u,d,w,l,h,y=0,extra={})=>{const q=at(u,d);room.boxes.push({x:q.x,z:q.z,w:flat?l:w,d:flat?w:l,h,y,camera:h>1.7,sight:h>1.4,layer:'interior',...extra})},over=y=>y?{over:true}:{};
 // Shell: four walls to the roof, the floor, the roof itself.
 for(const e of[-1,1])block(e*(W/2+.15),D/2,.3,D+.6,H,0,{camera:true,sight:true});block(0,D+.15,W+.6,.3,H,0,{camera:true,sight:true});block(0,-.15,W+.6,.3,H,0,{camera:true,sight:true});
 block(0,D/2-.6,W+.5,D+1.6,.16,-.02,{solid:false,camera:false,sight:false,layer:'arcade-floor'});block(0,D/2,W,D,.3,H,{solid:false,camera:true,sight:false,layer:'ceiling'});
 for(const w of V.walls){const l=Math.hypot(w.u1-w.u0,w.d1-w.d0),side=Math.abs(w.u1-w.u0)<.01,y=w.y||0;block((w.u0+w.u1)/2,(w.d0+w.d1)/2,side?.24:l,side?l:.24,w.h||H,y,{camera:true,sight:true,...over(y)})}
 // Over a doorway only the camera and a bullet notice the wall.
 for(const[u0,u1,d]of V.heads||[])block((u0+u1)/2,d,Math.abs(u1-u0),.24,(V.up?4.3:H)-2.9,2.9,{solid:false,camera:true,sight:false,shot:true,layer:'ceiling'});
 // Round walls stand as a row of short pieces, close enough together that nobody slips through.
 for(const c of V.curves||[]){const n=Math.ceil(c.r*(c.a1-c.a0)/.55);for(let i=0;i<=n;i++){const a=c.a0+(c.a1-c.a0)*i/n,u=c.c[0]+Math.cos(a)*c.r,d=c.c[1]-Math.sin(a)*c.r;block(u,d,.62,.62,H,0,{camera:true,sight:true})}}
 for(const[u,d,r]of V.columns||[]){block(u,d,r*1.1,r*1.1,H,0,{camera:true,sight:true});for(const[a,b]of[[2.7,1.5],[1.5,2.7],[2.2,2.2]])block(u,d,r*a,r*b,1.1,0,{camera:false,sight:false})}
 if(V.up){const{y,from,stair:t}=V.up,e=t.u-t.w-.1,half=W/2;
  // The flight, then the upper floor in two pieces: with a railing over the hall, and without one where the stairs arrive.
  room.strips=[{a:at(t.u,t.d0),b:at(t.u,t.d1),ya:0,yb:y,w:t.w,rail:'lr',ground:.14},{a:at((e-half)/2,from),b:at((e-half)/2,D),ya:y,yb:y,w:(e+half)/2,rail:'a'},{a:at((e+half)/2,from),b:at((e+half)/2,D),ya:y,yb:y,w:(half-e)/2}];
  block(0,(from+D)/2,W,D-from,.3,y-.32,{solid:false,camera:true,sight:false,shot:true,layer:'ceiling'})}
 if(V.desk){const q=V.desk,p=at(q.u,q.d+1.0);block(q.u,q.d,q.w,.8,1.1);room.clerk={u:q.u,d:q.d+1.0,x:p.x,z:p.z,yaw:yaw+Math.PI,job:V.job};block(q.u,q.d+1.0,.5,.5,1.7,0,{camera:false,sight:false})}
 for(const[u,d,a=0,up]of V.benches||[]){const y=up?V.up.y:0;block(u,d,a?.6:2.2,a?2.2:.6,.5,y,{...over(y)});room.parts.push({t:'bench',u,d,a,up})}
 for(const[u,d]of V.plants||[]){block(u,d,.7,.7,1.6,0,{camera:false});room.parts.push({t:'pot',u,d})}
 V.works.forEach((o,i)=>{const base=o.up?V.up.y:0,hang=o.t==='picture';if(o.box)block(o.u,o.d,o.box[0],o.box[1],o.box[2],base,{camera:o.box[2]>2.2&&o.flat===true,sight:o.box[2]>1.9&&o.flat===true,...over(base)});
  // Where one stands to look: a step in front of a picture, around a thing that stands free.
  const a=o.a||0,q=at(o.u,o.d);room.spots.push({k:'view',id:V.id+i,ghost:true,name:o.title,title:o.title,by:o.by,year:o.year,made:o.kind,text:o.text,u:o.u,d:o.d,a,x:q.x,z:q.z,y:base+1.5,level:base,face:0,left:1,reach:(o.reach||0)+(hang?2.7:o.box?Math.max(o.box[0],o.box[1])/2+1.7:2.6)});
  room.parts.push({...o,t:o.t,base,i})});
 for(const[u,d,a,up]of V.guests||[]){const y=up?V.up.y:0,q=at(u,d);room.people.push({id:'look'+V.no+'_'+room.people.length,x:q.x,z:q.z,yaw:yaw+a,lift:y,browse:true});block(u,d,.5,.5,1.7,y,{camera:false,sight:false,...over(y)})}
 V.zones.forEach((z,i)=>{const nu=Math.max(1,Math.round((z.u1-z.u0)/9)),nd=Math.max(1,Math.round((z.d1-z.d0)/8));for(let a=0;a<nu;a++)for(let b=0;b<nd;b++)room.lamps.push({...at(z.u0+(z.u1-z.u0)*(a+.5)/nu,z.d0+(z.d1-z.d0)*(b+.5)/nd),u:z.u0+(z.u1-z.u0)*(a+.5)/nu,d:z.d0+(z.d1-z.d0)*(b+.5)/nd,y:z.up?H-1.6:V.up&&z.d0>=V.up.from?V.up.y-1.0:Math.min(H-1.2,5.4),zone:i})});
 return room}
// Which part of the house a point lies in, by its height as well.
export function zoneOf(r,l,h=0){const Z=r.venue.zones,i=Z.findIndex(z=>l.u>=z.u0-.01&&l.u<=z.u1+.01&&l.d>=z.d0-.01&&l.d<=z.d1+.01&&!!z.up===(h>2.2&&!!r.venue.up&&l.d>=r.venue.up.from));return i<0?0:i}
