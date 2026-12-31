export const ROADS=[0,90,180,270,360];
export const PLACES=[
{name:'臺中火車站',x:40,z:286,kind:'station',food:null,desc:'紅磚山牆，城市旅程的起點。'},
{name:'第二市場',x:130,z:196,kind:'market',food:'大麵羹',desc:'走進六角樓旁的老城滋味。'},
{name:'柳川水岸',x:208,z:286,kind:'river',food:'麻薏湯',desc:'沿著水岸，放慢腳步。'},
{name:'草悟道',x:130,z:106,kind:'park',food:'太陽餅',desc:'綠廊與藝文生活，城市的呼吸。'},
{name:'國家歌劇院',x:40,z:16,kind:'opera',food:null,desc:'曲牆與洞窟，七期的建築風景。'},
{name:'逢甲夜市',x:310,z:16,kind:'nightmarket',food:'珍珠奶茶',desc:'燈火亮起，夜市才正要開始。'}];
export const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
// `h` is the height of what moves: 0 on the ground, more on a raised road. A vehicle goes through light street furniture when it is fast enough (boxes.force).
export function blocked(x,z,boxes,r=.7,h=0){const bounds=boxes.bounds||{minX:-34,minZ:-34,maxX:394,maxZ:394};if(!Number.isFinite(x)||!Number.isFinite(z)||x<bounds.minX+r||z<bounds.minZ+r||x>bounds.maxX-r||z>bounds.maxZ-r)return true;if(boxes.regions&&!boxes.regions.some(b=>x>=b.minX+r&&x<=b.maxX-r&&z>=b.minZ+r&&z<=b.maxZ-r))return true;if(boxes.water&&!boxes.swim&&!(h>.8)&&boxes.water(x,z))return true;const level=Math.max(boxes.level||0,h),force=boxes.force||0;if(boxes.decks&&boxes.decks.blocks(x,z,r,h,level))return true;const nearby=boxes.query?boxes.query(x,z,r):boxes;for(const b of nearby)if(b.solid!==false&&!(level&&(b.y||0)+b.h<=level+.35)&&!(b.light&&force>=b.light)&&!(b.hang&&b.y>level+2.6)&&!(b.over&&b.y>level+1.85)&&x>b.x-b.w/2-r&&x<b.x+b.w/2+r&&z>b.z-b.d/2-r&&z<b.z+b.d/2+r)return true;return false}
export function move(o,dx,dz,boxes,r=.7){const ox=o.x,oz=o.z,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2));for(let i=0;i<n;i++){if(!blocked(o.x+dx/n,o.z,boxes,r))o.x+=dx/n;if(!blocked(o.x,o.z+dz/n,boxes,r))o.z+=dz/n;}return Math.hypot(o.x-ox,o.z-oz)}
export function clearLine(a,b,boxes){return visibleLine(a,b,boxes)}
export function nearestNode(p){let best=0,d=Infinity;ROADS.forEach((x,i)=>ROADS.forEach((z,j)=>{const v=Math.hypot(x-p.x,z-p.z);if(v<d){d=v;best=i*5+j}}));return best}
export const nodePos=n=>({x:ROADS[Math.floor(n/5)],z:ROADS[n%5]});
export function pathTo(a,b){let i=nearestNode(a),end=nearestNode(b),path=[nodePos(i)];while(i!==end){const ix=Math.floor(i/5),iz=i%5,ex=Math.floor(end/5),ez=end%5;i=ix!==ex?i+Math.sign(ex-ix)*5:i+Math.sign(ez-iz);path.push(nodePos(i))}return path}
export function award(p,place){if(!p.visited.includes(place.name)){p.visited.push(place.name);p.money+=100;p.hp=Math.min(100,p.hp+10);return 'stamp'}if(place.food&&p.hp>=100)return 'full';if(place.food&&p.money>=40){p.money-=40;p.hp=Math.min(100,p.hp+35);return 'food'}return place.food?'poor':'info'}
export function readSave(raw){try{const s=JSON.parse(raw);return{money:clamp(Number.isFinite(s.money)?s.money:250,0,999999),visited:Array.isArray(s.visited)?[...new Set(s.visited.filter(n=>PLACES.some(p=>p.name===n)))]:[]}}catch{return{money:250,visited:[]}}}

// Swept movement and sight use the same geometry; thin walls cannot be skipped.
export function segmentHitsBox(a,b,box,r=0){
 let lo=0,hi=1;
 for(const [axis,size] of [['x','w'],['z','d']]){
  const min=box[axis]-box[size]/2-r,max=box[axis]+box[size]/2+r,d=b[axis]-a[axis];
  if(Math.abs(d)<1e-9){if(a[axis]<min||a[axis]>max)return false;continue}
  let t1=(min-a[axis])/d,t2=(max-a[axis])/d;if(t1>t2)[t1,t2]=[t2,t1];lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi)return false;
 }return true;
}
export function segmentCandidates(a,b,boxes,padding=0){return boxes.line?boxes.line(a,b,padding):boxes.query?boxes.query((a.x+b.x)/2,(a.z+b.z)/2,Math.max(Math.abs(b.x-a.x),Math.abs(b.z-a.z))/2+padding):boxes}
export function visibleLine(a,b,obstacles){for(const o of segmentCandidates(a,b,obstacles,.04))if(o.sight!==false&&segmentHitsBox(a,b,o,.04))return false;return true}
// The same for two points with a height: a shot from the air passes over the roofs it clears.
// `shot`: for bullets and seekers. The upper floors of a house do not hide anyone in the street from anyone else in it, but nothing flies through them.
export const stopsShots=o=>o.sight!==false||!!o.shot||o.layer==='ceiling';
export function clearSight(a,b,obstacles,shot=false){for(const o of segmentCandidates(a,b,obstacles,.04)){if(o.off||(shot?!stopsShots(o):o.sight===false))continue;let lo=0,hi=1;const y=o.y||0;for(const[p,q,min,max]of[[a.x,b.x,o.x-o.w/2,o.x+o.w/2],[a.y,b.y,y,y+(o.h??20)],[a.z,b.z,o.z-o.d/2,o.z+o.d/2]]){const d=q-p;if(Math.abs(d)<1e-9){if(p<min||p>max){lo=2;break}continue}let s=(min-p)/d,t=(max-p)/d;if(s>t)[s,t]=[t,s];lo=Math.max(lo,s);hi=Math.min(hi,t);if(lo>hi)break}if(lo<=hi)return false}return true}
export const actorRadius=e=>Math.max(.43,.43*(e?.bodyWidth||1),.34*(e?.bodyDepth||1));
// One vehicle is wider than its lane. It is known by its half length, which no other shares (street/Models.mjs, tank).
export const TANK=3.42,BROAD=1.58,SPAN=2.0;
// `radius` of a vehicle is its half length when it is longer than a car (bus, refuse truck).
export function samplesAt(x,z,yaw,type='foot',radius=.43){
 if(type==='car'&&radius>1.6){const r=radius===TANK?BROAD:1.12,half=r>1.2?SPAN:radius,n=Math.ceil(radius/1.5);return Array.from({length:n*2+1},(_,i)=>{const t=(i-n)*half/n;return{x:x+Math.sin(yaw)*t,z:z+Math.cos(yaw)*t,r}})}
 const half=type==='car'?1.35:type==='bike'?.55:0,r=type==='car'?.98:type==='bike'?.46:radius;
 return (half?[-half,0,half]:[0]).map(t=>({x:x+Math.sin(yaw)*t,z:z+Math.cos(yaw)*t,r}));
}
const HALF={car:1.35,bike:.55},ROUND={car:.98,bike:.46};
export function bodiesOverlap(a,aType,b,bType,padding=0){if(Math.abs((a.h??a.height??0)-(b.h??b.height??0))>2.6)return false;const ha=a.long===TANK?SPAN:a.long||HALF[aType]||0,hb=b.long===TANK?SPAN:b.long||HALF[bType]||0,r=(a.long===TANK?BROAD:ROUND[aType]||actorRadius(a))+(b.long===TANK?BROAD:ROUND[bType]||actorRadius(b))+padding,dx=a.x-b.x,dz=a.z-b.z,far=r+ha+hb;if(!(dx*dx+dz*dz<=far*far))return false;
 const as=Math.sin(a.yaw||0)*ha,ac=Math.cos(a.yaw||0)*ha,bs=Math.sin(b.yaw||0)*hb,bc=Math.cos(b.yaw||0)*hb,r2=r*r,na=a.long?1/3:1,nb=b.long?1/3:1;for(let i=ha?-1:0;i<=(ha?1.01:0);i+=na)for(let j=hb?-1:0;j<=(hb?1.01:0);j+=nb){const x=dx+as*i-bs*j,z=dz+ac*i-bc*j;if(x*x+z*z<r2)return true}return false}
// How much air there is between two bodies; less than nothing when they overlap.
export function clearance(a,aType,b,bType){const ha=a.long===TANK?SPAN:a.long||HALF[aType]||0,hb=b.long===TANK?SPAN:b.long||HALF[bType]||0,r=(a.long===TANK?BROAD:ROUND[aType]||actorRadius(a))+(b.long===TANK?BROAD:ROUND[bType]||actorRadius(b)),dx=a.x-b.x,dz=a.z-b.z,as=Math.sin(a.yaw||0)*ha,ac=Math.cos(a.yaw||0)*ha,bs=Math.sin(b.yaw||0)*hb,bc=Math.cos(b.yaw||0)*hb,na=a.long?1/3:1,nb=b.long?1/3:1;let best=Infinity;for(let i=ha?-1:0;i<=(ha?1.01:0);i+=na)for(let j=hb?-1:0;j<=(hb?1.01:0);j+=nb)best=Math.min(best,Math.hypot(dx+as*i-bs*j,dz+ac*i-bc*j));return best-r}
export function footPathClear(a,b,boxes,r=actorRadius(a),h=0){if(!fits(b.x,b.z,0,'foot',boxes,r,h))return false;for(const o of segmentCandidates(a,b,boxes,r))if(o.solid!==false&&!(h&&(o.y||0)+o.h<=h+.35)&&!(o.over&&o.y>h+1.85)&&segmentHitsBox(a,b,o,r))return false;return true}
export function safeVehicleExit(player,vehicle,vehicles,boxes,actors=[]){
 const candidates=[],broad=vehicle.long===TANK,sideDistance=broad?2.35:vehicle.type==='car'?1.7:1.1;
 for(const along of [0,-.8,.8])for(const side of [1,-1])candidates.push({x:player.x+Math.cos(player.yaw)*side*sideDistance+Math.sin(player.yaw)*along,z:player.z-Math.sin(player.yaw)*side*sideDistance+Math.cos(player.yaw)*along});
 for(const along of broad?[-5.4,5.4]:[-3,3])candidates.push({x:player.x+Math.sin(player.yaw)*along,z:player.z+Math.cos(player.yaw)*along});
 const free=candidates.filter(q=>footPathClear(player,q,boxes,undefined,player.deck||0)&&!vehicles.some(v=>v.active!==false&&bodiesOverlap({...q,height:player.height||0},'foot',v,v.type,.06))&&!actors.some(e=>e.active!==false&&e.hp>0&&bodiesOverlap(q,'foot',e,'foot',.08)));
 // Not into a notch between this one and the next, when there is a side from which one can walk away.
 return free.length>1&&free.find(q=>roomy(q,vehicles,boxes,player.height||0,player.deck||0))||free[0];
}
// The directions, out of sixteen, in which somebody standing there on foot has half a step of free ground.
export function openings(q,vehicles,boxes,height=0,deck=0){const near=vehicles.filter(v=>v.active!==false&&Math.abs(v.x-q.x)<9&&Math.abs(v.z-q.z)<9),out=[],at={x:0,z:0,yaw:0,height};
 for(let i=0;i<16;i++){const a=i*Math.PI/8,s=Math.sin(a),c=Math.cos(a);if([.06,.15,.25,.4].every(d=>{at.x=q.x+s*d;at.z=q.z+c*d;return!near.some(v=>bodiesOverlap(at,'foot',v,v.type))&&fits(at.x,at.z,0,'foot',boxes,undefined,deck)}))out.push(a)}return out}
export const roomy=(q,vehicles,boxes,height,deck)=>openings(q,vehicles,boxes,height,deck).length>4;
export function fits(x,z,yaw,type,obstacles,radius=.43,h=0){if(type==='foot')return !blocked(x,z,obstacles,radius,h);if(obstacles.ramps&&!(h>.8)&&obstacles.ramps(x,z,yaw,type,radius))return false;const D=obstacles.decks;D?.wheels?.(true);const ok=samplesAt(x,z,yaw,type,radius).every(p=>!blocked(p.x,p.z,obstacles,p.r,h));D?.wheels?.(false);return ok}
// The raised road a body is held on. High enough in a jump, the railing no longer counts.
export const deckOf=o=>o?.deck>0&&Math.abs((o.height??o.deck)-o.deck)<(o.vehicle||o.type?.8:.45)?o.deck:0;
// Someone on a vehicle's own steps is not run into by it.
export const onSteps=(q,v,boxes,h=q.deck||0)=>v.model==='stairs'&&boxes.decks?.strip?.(q.x,q.z,h)?.id==='stair:'+v.id;
export const apart=(a,b)=>Math.abs((a.height??a.h??0)-(b.height??b.h??0))>2.4;
export function sweepMove(o,dx,dz,obstacles,type='foot',radius=o?.long||actorRadius(o)){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.2)),ox=o.x,oz=o.z,h=deckOf(o);let collision=false;
 for(let i=0;i<count;i++){
  if(fits(o.x+dx/count,o.z+dz/count,o.yaw||0,type,obstacles,radius,h)){o.x+=dx/count;o.z+=dz/count}
  else{collision=true;if(type==='foot'){
   if(fits(o.x+dx/count,o.z,o.yaw||0,type,obstacles,radius,h))o.x+=dx/count;
   if(fits(o.x,o.z+dz/count,o.yaw||0,type,obstacles,radius,h))o.z+=dz/count;
  }else break;}
 }return{distance:Math.hypot(o.x-ox,o.z-oz),collision};
}
// Leaning on a wall, the tail would swing into it and the wheel would do nothing. Give way sideways a little, so that one can steer off.
export function shoulder(o,yaw,type,obstacles,h=0,dt=1/60){const s=Math.sin(yaw),c=Math.cos(yaw),max=2.4*dt;for(const k of[.25,.5,1])for(const e of[1,-1]){const x=o.x+c*e*k*max,z=o.z-s*e*k*max;if(fits(x,z,yaw,type,obstacles,o.long||.43,h||0)){o.x=x;o.z=z;o.yaw=yaw;return true}}return false}
export function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a))}
export function sees(observer,target,obstacles,range=55,fov=Math.PI*.8){
 const d=distance(observer,target);if(d>range||!visibleLine(observer,target,obstacles))return false;
 return d<4||Math.abs(angleDelta(observer.yaw||0,Math.atan2(target.x-observer.x,target.z-observer.z)))<fov/2;
}
export function route(a,b,obstacles,type='foot'){
 const pass=(p,q)=>{const n=Math.max(1,Math.ceil(distance(p,q)/1.5)),yaw=Math.atan2(q.x-p.x,q.z-p.z);for(let i=0;i<=n;i++)if(!fits(p.x+(q.x-p.x)*i/n,p.z+(q.z-p.z)*i/n,yaw,type,obstacles))return false;return true};
 if(pass(a,b))return[{x:b.x,z:b.z}];
 const nodes=[{x:a.x,z:a.z},...Array.from({length:25},(_,i)=>nodePos(i)),{x:b.x,z:b.z}],cost=nodes.map(()=>Infinity),prev=[],open=new Set(nodes.map((_,i)=>i));cost[0]=0;
 while(open.size){let u=-1;for(const i of open)if(u===-1||cost[i]<cost[u])u=i;if(!Number.isFinite(cost[u]))break;open.delete(u);if(u===26)break;
  for(const v of open){const p=nodes[u],q=nodes[v];if(u!==0&&v!==26&&p.x!==q.x&&p.z!==q.z)continue;const next=cost[u]+distance(p,q);if(next<cost[v]&&pass(p,q)){cost[v]=next;prev[v]=u}}
 }
 if(!Number.isFinite(cost[26]))return[];const out=[];for(let i=26;i!==0;i=prev[i])out.unshift(nodes[i]);return out;
}
export function daylight(t){return t>=6&&t<20}
