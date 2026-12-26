import {distance} from '../core.mjs';
import {DOOR} from './Kerb.mjs';
import {FLOORS} from '../world/Floors.mjs';
// Boarding stairs on wheels. Once the truck has stood still for a moment its lowest steps slide out and it becomes a flight of
// stairs like any other; as soon as it moves again it is only a truck. Heights are those of the model.
export const TOP=3.155,FOOT=-5.0,EDGE=3.46;
const spot=(v,x,z)=>{const c=Math.cos(v.yaw),s=Math.sin(v.yaw);return{x:v.x+c*x+s*z,z:v.z-s*x+c*z}};
export class Airstair{
 constructor(game){this.game=game;this.up=new Map();this.told=false}
 get list(){return this.game.vehicles.filter(v=>v.model==='stairs')}
 step(dt){const g=this.game,p=g.player;for(const v of this.list){const id='stair:'+v.id,near=v.active!==false&&distance(v,p)<160,still=near&&!v.burnt&&!(v.hp<=0)&&!v.knock&&!(v.h>.05)&&Math.abs(v.speed||0)<.12&&!(p.vehicle===v.id&&Math.abs(p.speed)>=.12),q=this.up.get(v.id),moved=q&&(Math.hypot(q.x-v.x,q.z-v.z)>.04||Math.abs(q.yaw-v.yaw)>.01);
   v.fold=Math.max(0,Math.min(1,(v.fold||0)+(still&&!moved?dt/1.1:-dt/.5)));
   if(q&&(!still||moved)){FLOORS.drop(id);this.up.delete(v.id);v.fold=Math.min(v.fold,.9)}
   else if(!q&&still&&v.fold>=1){const foot=spot(v,0,FOOT),mid=spot(v,0,-3.12),head=spot(v,0,2.25),edge=spot(v,0,EDGE);FLOORS.put(id,[{a:foot,b:mid,ya:0,yb:.93,w:.64,mobile:true,rail:'lr',ground:g.groundAt?.(foot.x,foot.z)||0},{a:mid,b:head,ya:.93,yb:TOP,w:.64,mobile:true,rail:'lr'},{a:head,b:edge,ya:TOP,yb:TOP,w:.72,mobile:true,rail:'lrb'}]);this.up.set(v.id,{x:v.x,z:v.z,yaw:v.yaw})}}
  for(const id of this.up.keys())if(!g.vehicles.some(v=>v.id===id&&v.model==='stairs')){FLOORS.drop('stair:'+id);this.up.delete(id)}
  // At the top with no door in front of one: say why nothing happens.
  const v=this.standing(p);if(v&&p.deck>TOP-.1){if(!this.told&&!g.street.craft.near()){this.told=true;const l=g.vehicles.some(o=>o.model==='liner'&&o.active&&distance(o,p)<30);g.emit('toast',l?'梯車沒對準機門。下去把車再開近一點。':'把梯車開到客機的前門旁邊，走上來就能登機。')}}else this.told=false}
 // The truck whose steps someone is on.
 standing(p){if(!(p.deck>0)&&!(p.height>0))return this.at(p);return this.at(p)}
 at(p){const s=FLOORS.strip(p.x,p.z,p.deck||0);return s?.id?.startsWith('stair:')?this.game.vehicles.find(v=>'stair:'+v.id===s.id)||null:null}
 // Stairs standing at this airliner's door: where one steps out.
 docked(l){if(l.model!=='liner'||(l.h||0)>.3)return null;for(const v of this.list){if(!this.up.has(v.id))continue;const q=spot(v,0,EDGE-.62),dx=q.x-l.x,dz=q.z-l.z,c=Math.cos(l.yaw),s=Math.sin(l.yaw),x=c*dx-s*dz,z=s*dx+c*dz;if(x>DOOR.x&&x<DOOR.x+1.7&&Math.abs(z-DOOR.z)<1.25)return{...q,y:TOP,yaw:v.yaw+Math.PI}}return null}
}
