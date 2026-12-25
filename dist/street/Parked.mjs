import {distance,fits,bodiesOverlap} from '../core.mjs';
import {roadMarkings} from '../world/StreetDesign.mjs';
import {paintFor} from './Models.mjs';

// Cars left at the kerb. They are ordinary vehicles, so any of them can be taken; the set follows the player.
const MODELS=['sedan','sedan','coupe','van','sedan','taxi','sedan','coupe'];
const hash=(x,z)=>{const s=Math.sin(x*12.9898+z*78.233)*43758.5453;return s-Math.floor(s)};
export class Parked{
 constructor(game){this.game=game;this.timer=0;this.first=true;const roads=game.config.home?.roads||game.config.roads||[];
  this.slots=roadMarkings(roads).parking.filter(p=>hash(p.x,p.z)<.72&&fits(p.x,p.z,p.yaw,'car',game.boxes)&&(!game.config.regionAt||game.config.regionAt(p.x,p.z)));
  this.areas=[];
  this.pool=Array.from({length:14},(_,i)=>{const id='park'+i,old=game.vehicles.find(v=>v.id===id);if(old)return Object.assign(old,{parked:true});const v={id,type:'car',x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:false,traffic:false,active:false,occupied:false,impact:0,parked:true};game.vehicles.push(v);return v})}
 addSlots(list){this.slots.push(...list.filter(p=>hash(p.x,p.z)<.6&&fits(p.x,p.z,p.yaw,'car',this.game.boxes)))}
 stow(v){Object.assign(v,{active:false,x:-1000,z:-1000,h:0,deck:0,speed:0,hp:100,owned:false,occupied:false,burnt:false,burn:undefined,wrecked:false,knock:null,slip:0,slot:null,brokenReported:false,alarm:0})}
 step(dt){const g=this.game,p=g.player;for(const v of this.pool)if(v.alarm>0){v.alarm-=dt;v.beep=(v.beep||0)-dt;if(v.beep<=0){v.beep=.55;if(distance(v,p)<70)g.emit('car-alarm','',{distance:distance(v,p)})}}
  this.timer-=dt;if(this.timer>0)return;this.timer=.9;const limit=(g.config.parked||[4,7,10])[g.quality],view=v=>g.pedestrianManager.inView(v);
  for(const v of this.pool){if(!v.active||v.id===p.vehicle)continue;const d=distance(v,p);if(d>150&&!view(v))this.stow(v)}
  let count=this.pool.filter(v=>v.active&&!v.owned).length;if(count>=limit){this.first=false;return}
  const near=this.slots.map(s=>({s,d:distance(s,p)})).filter(o=>o.d>(this.first?9:26)&&o.d<145).sort((a,b)=>a.d-b.d);
  for(const {s}of near){if(count>=limit)break;const v=this.pool.find(v=>!v.active);if(!v)break;if(!this.first&&view(s))continue;if(this.pool.some(o=>o.active&&o.slot===s)||g.vehicles.some(o=>o!==v&&o.active!==false&&distance(o,s)<5.6)||g.entities.some(e=>e.active&&distance(e,s)<2.6)||!p.vehicle&&bodiesOverlap(s,'car',p,'foot',.6))continue;
   const h=hash(s.x+3,s.z-7),model=MODELS[Math.floor(h*MODELS.length)],flip=h*10%1<.12?Math.PI:0;this.stow(v);Object.assign(v,{active:true,x:s.x,z:s.z,px:s.x,pz:s.z,yaw:s.yaw+flip,pyaw:s.yaw+flip,slot:s,model,color:paintFor(model,()=>hash(s.z,s.x))});count++}
  this.first=false}
 // Breaking into a parked car sets off its alarm for a while.
 taken(v){if(v.parked&&!v.broken){v.alarm=6;v.beep=.2}}
}
