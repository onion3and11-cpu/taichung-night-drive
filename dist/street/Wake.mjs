import {fits,distance,bodiesOverlap,angleDelta} from '../core.mjs';
import {HAVENS,havensFor,doorstep,isleOf,countyOf} from '../data/havens.mjs';
import {routeAt} from '../data/routes.mjs';
import {laneAt} from '../data/sights.mjs';
import {underRail} from '../data/regions.mjs';
import {pathAt} from '../data/west.mjs';
// Where someone comes round. Knocked down: the nearest clinic, or home when that is close. Picked up: the nearest police post.
// Stuck: the last places where all was well, and only then a clinic or a post. Nobody crosses the water on the way.
export const HOME_NEAR=500;
export class Wake{
 constructor(game){this.game=game;this.asked=null}
 lane(x,z){const g=this.game;return!!g.config.roadTest?.({x,z})||!!routeAt(x,z,.2)||!!laneAt(x,z,.2)||!!pathAt(x,z,.2)}
 under(x,z){return!!this.game.boxes.decks?.under?.(x,z,1)||underRail(x,z,.5)}
 // Dry, open, off the road, nothing overhead, and three steps straight ahead are free.
 good(q,crowd=true){const g=this.game,b=g.boxes;if(b.water?.(q.x,q.z)||this.lane(q.x,q.z)||this.under(q.x,q.z)||!fits(q.x,q.z,0,'foot',b,.5))return false;for(const d of[.5,1,1.5,2,2.5,3])if(!fits(q.x+Math.sin(q.yaw)*d,q.z+Math.cos(q.yaw)*d,0,'foot',b,.42))return false;if(crowd&&g.entities.some(e=>e.active!==false&&e.hp>0&&[.4,1.4,2.4].some(d=>Math.hypot(e.x-q.x-Math.sin(q.yaw)*d,e.z-q.z-Math.cos(q.yaw)*d)<.95)))return false;return!g.vehicles.some(v=>v.active!==false&&(bodiesOverlap(q,'foot',v,v.type,.2)||bodiesOverlap({x:q.x+Math.sin(q.yaw)*1.5,z:q.z+Math.cos(q.yaw)*1.5,yaw:0},'foot',v,v.type,.1)&&!v.traffic))}
 // Can one walk away from here? A flood over a small grid, round walls and parked vehicles, that has to get clear of the place.
 leads(q,far=13){const g=this.game,b=g.boxes,S=.7,seen=new Set(['0:0']),open=[[0,0]],cars=g.vehicles.filter(v=>v.active!==false&&!v.traffic&&Math.hypot(v.x-q.x,v.z-q.z)<far+4);for(let k=0;k<open.length&&k<1500;k++){const[i,j]=open[k];if(Math.hypot(i,j)*S>=far)return true;for(const[a,c]of[[1,0],[-1,0],[0,1],[0,-1]]){const key=(i+a)+':'+(j+c);if(seen.has(key))continue;seen.add(key);const s={x:q.x+(i+a)*S,z:q.z+(j+c)*S,yaw:0};if(b.water?.(s.x,s.z)||!fits(s.x,s.z,0,'foot',b,.42)||cars.some(v=>bodiesOverlap(s,'foot',v,v.type,.02)))continue;open.push([i+a,j+c])}}return false}
 // Better still: some way straight ahead is open for a good stretch.
 straight(q,far=9){const g=this.game,b=g.boxes,cars=g.vehicles.filter(v=>v.active!==false&&!v.traffic&&Math.hypot(v.x-q.x,v.z-q.z)<far+3);for(let i=0;i<16;i++){const a=(q.yaw||0)+i*Math.PI/8,s=Math.sin(a),c=Math.cos(a);let d=.5;for(;d<=far;d+=.5){const k={x:q.x+s*d,z:q.z+c*d,yaw:0};if(b.water?.(k.x,k.z)||!fits(k.x,k.z,0,'foot',b,.43)||cars.some(v=>bodiesOverlap(k,'foot',v,v.type,.04)))break}if(d>far)return a}return null}
 // Dry open ground anywhere near a point, when the door itself is taken.
 around(at,isle,min,max,step=2){const g=this.game;let second=null;for(let r=min;r<=max;r+=step){const n=Math.max(10,Math.round(r*2.2));for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s={x:at.x+Math.sin(a)*r,z:at.z+Math.cos(a)*r,yaw:a};if(isleOf(s.x,s.z)!==isle||g.boxes.water?.(s.x,s.z)||this.lane(s.x,s.z)||this.under(s.x,s.z)||!fits(s.x,s.z,0,'foot',g.boxes,.5)||g.vehicles.some(v=>v.active!==false&&bodiesOverlap(s,'foot',v,v.type,.3)))continue;g.prepareArea?.(s);if(fits(s.x,s.z,0,'foot',g.boxes,.5)&&this.leads(s)){const way=this.straight(s);if(way!==null)return{...s,yaw:way};second??=s}}if(second&&r>min+16)break}return second}
 // Everything solid around the door is put up before anyone is stood there.
 settle(h){let second=null;const q=h.at||doorstep(h);this.game.prepareArea?.(q);for(const crowd of[true,false])for(const r of[0,.6,1.2,1.8,2.6,3.6])for(let i=0;i<(r?12:1);i++){const s={x:q.x+Math.sin(i*Math.PI/6)*r,z:q.z+Math.cos(i*Math.PI/6)*r,yaw:q.yaw};if(this.good(s,crowd)&&this.leads(s)){if(this.straight(s)!==null)return{...s,haven:h};second??={...s,haven:h}}}const s=this.around(q,isleOf(h.x,h.z),4.6,34);return s?{...s,haven:h}:second}
 homes(p){const b=this.game.street.business;if(!b)return[];const isle=isleOf(p.x,p.z),county=countyOf(p.x,p.z);return b.places.filter(q=>q.id in b.owned&&distance(q,p)<HOME_NEAR&&isleOf(q.x,q.z)===isle&&countyOf(q.x,q.z)===county).sort((a,b)=>distance(a,p)-distance(b,p)).map(q=>({id:'home-'+q.id,kind:'home',name:q.name,x:q.x,z:q.z,at:{x:q.x,z:q.z,yaw:this.outward(q)}}))}
 // A door of one's own has no direction noted: look towards the nearest road.
 outward(q){let best=q.yaw||0,far=99;for(let i=0;i<8;i++){const a=i*Math.PI/4;for(let d=1;d<22;d++)if(this.lane(q.x+Math.sin(a)*d,q.z+Math.cos(a)*d)){if(d<far){far=d;best=a}break}}return best}
 find(kind){const p=this.game.player,at={x:Number.isFinite(p.x)?p.x:this.game.start.x,z:Number.isFinite(p.z)?p.z:this.game.start.z};for(const h of[...(kind==='care'?this.homes(at):[]),...havensFor(kind,at).slice(0,6)]){const q=this.settle(h);if(q)return q}const isle=isleOf(at.x,at.z);
  // Every door is taken: anywhere dry on this island, starting from where it happened and from its doors.
  for(const from of[at,...havensFor(null,at)])  {const s=this.around(from,isle,0,120,4);if(s)return{...s,haven:null}}const s=this.game.nearestSafe();if(isleOf(s.x,s.z)===isle)return{x:s.x,z:s.z,yaw:s.yaw||0,haven:null};
  const home=this.game.lastSafe;return home&&isleOf(home.x,home.z)===isle?{x:home.x,z:home.z,yaw:home.yaw||0,haven:null}:{x:at.x,z:at.z,yaw:0,haven:null}}
 // Back along the way one came. Asked twice from the same corner, it gives up on that and calls for help.
 back(){const g=this.game,p=g.player,v=g.activeVehicle(),again=this.asked&&g.clock-this.asked.t<25&&distance(this.asked,p)<14;this.asked=null;if(again||g.street.stores?.room||p.swim)return null;const b=g.boxes;for(const least of[2.5,.9])for(const q of[...(g.trail||[])].reverse()){const d=distance(q,p);if((q.vehicle||null)!==(p.vehicle||null)||d<least||d>70||v?.craft&&q.height>1)continue;const type=v?.type||'foot';if(!fits(q.x,q.z,q.yaw,type,b,.43,q.deck||0)||!v&&b.water?.(q.x,q.z)||g.vehicles.some(o=>o!==v&&o.active!==false&&bodiesOverlap({...q,long:p.long},type,o,o.type,.05)))continue;this.asked={x:q.x,z:q.z,t:g.clock};return{...q,back:true}}return null}
 // The rider's own scooter waits at the kerb when it was left far behind; otherwise it stays where it is.
 scooter(q){const g=this.game,v=g.vehicles.find(v=>v.id==='bike0');if(!v||g.player.vehicle===v.id)return null;if(v.active!==false&&!v.burnt&&v.hp>0&&distance(v,q)<400&&isleOf(v.x,v.z)===isleOf(q.x,q.z)&&!g.boxes.water?.(v.x,v.z)){this.bike=v;return'stay'}
  for(const d of[1.4,.7,2.2,3])for(const u of[3.2,-3.2,4.6,-4.6,6,-6,7.5,-7.5,9,-9]){const s=Math.sin(q.yaw),c=Math.cos(q.yaw),yaw=angleDelta(0,q.yaw+Math.PI/2),k={x:q.x+u*c+(d-1)*s,z:q.z-u*s+(d-1)*c,yaw};if(this.lane(k.x,k.z)||g.boxes.water?.(k.x,k.z)||!fits(k.x,k.z,yaw,'bike',g.boxes)||g.vehicles.some(o=>o!==v&&o.active!==false&&bodiesOverlap(k,'bike',o,o.type,.25)))continue;Object.assign(v,{...k,px:k.x,pz:k.z,h:0,deck:0,speed:0,hp:100,burnt:false,burn:undefined,knock:null,wrecked:false,brokenReported:false,occupied:false,active:true});this.bike=v;return'brought'}
  return null}
}
export {HAVENS};
