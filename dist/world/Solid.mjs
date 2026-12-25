// What a builder has just drawn near body height becomes solid, unless something solid is already there.
// Runs once per place: the first time its detailed picture is built.
import {FOOT} from '../data/footprints.mjs';
import {turned} from '../data/colliders.mjs';
const LOW=.5,HIGH=1.45,seen=new Set();
// Drawn by hand elsewhere, moved by the wind, or hung out of reach.
const SKIP=/^(tw:|bl:(tree_|wheel|win_|ac:|awning|signbox|tank|banner|paper|street_lamp|signal_|utility|street_bin|hydrant|bollard|road_cone|guardrail|busstop|planter|shrub|scooter|racer|pillar|station_front|stall)|scooter|leaf|tree|petal|flag|smoke|grass|rampDeck)/;
const UNIT={box:[[0,0,1,1,-.5,.5]],rbox:[[0,0,1,1,-.5,.5]],cylinder:[[0,0,.86,.86,-.5,.5]],sphere:null,ball:null,cone:null};
// Round things are cut into three strips.
const ROUND=[[0,0,.62,.86],[0,0,.86,.62]];
export function solidify(b,boxes,{y0=0}={}){if(!boxes?.insert)return 0;const out=[];
 const put=(x,z,w,d,h,yaw,light)=>{const key=Math.round(x*5)+':'+Math.round(z*5)+':'+Math.round((w+d)*5);if(seen.has(key))return;seen.add(key);for(const[X,Z,W,D]of turned(x,z,w,d,yaw)){let hit=false;for(const o of boxes.query(X,Z,.1))if(o.solid!==false&&(o.y||0)<1.2&&(o.y||0)+o.h>.5&&Math.abs(X-o.x)+W/2<=o.w/2+.12&&Math.abs(Z-o.z)+D/2<=o.d/2+.12){hit=true;break}if(!hit)out.push({x:X,z:Z,w:Math.max(.12,W),d:Math.max(.12,D),h,camera:h>3&&Math.min(W,D)>1.2,...(h<1.7||Math.max(W,D)<.5?{sight:false}:{}),layer:'prop',...(light?{light}:{})})}};
 for(const q of b.batches.values()){if(q.kind==='glow'||q.kind==='interior'||q.kind==='contact'||q.kind==='leaf'||SKIP.test(q.geometry))continue;
  const model=q.geometry.startsWith('bl:'),name=model?q.geometry.slice(0,q.geometry.lastIndexOf(':')):q.geometry;
  if(model){const f=FOOT[name];if(!f||!q.geometry.endsWith(':'+f.p))continue;for(const[x,y,z,w,h,d,yaw]of q.items){if(y-y0>.6)continue;const c=Math.cos(yaw),n=Math.sin(yaw);for(const[a,e,W,D,H]of f.s)put(x+a*w*c+e*d*n,z-a*w*n+e*d*c,W*w,D*d,y+H*h,yaw,name==='bl:table_set'?3:0)}continue}
  const unit=UNIT[name];if(unit===undefined)continue;
  for(const[x,y,z,w,h,d,yaw]of q.items){const lo=y-h/2-y0,hi=y+h/2-y0;if(hi<LOW||lo>HIGH||w>160||d>160||Math.max(w,d)<.09||Math.min(w,d)<.03&&Math.max(w,d)<.5)continue;
   if(unit)for(const[,,W,D]of unit)put(x,z,W*w,D*d,y+h/2,yaw,0);
   else{const cut=Math.max(0,LOW-(y-y0)),k=Math.sqrt(Math.max(0,1-(cut/(h/2))**2));if(k<.25)continue;for(const[,,W,D]of ROUND)put(x,z,W*w*k,D*d*k,y+h/2,yaw,0)}}}
 if(out.length)boxes.insert(out);return out.length}
export const forget=()=>seen.clear();
