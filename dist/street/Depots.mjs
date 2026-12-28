import {distance,fits,bodiesOverlap} from '../core.mjs';
import {MODELS,paintFor} from './Models.mjs';
import {LOTS} from '../data/depots.mjs';
// What stands ready at airfields, harbours, stations, farms and beaches. Ordinary vehicles, put out when someone comes near.
export class Depots{
 constructor(game){this.game=game;this.timer=0;this.first=true;this.taken=new Map();this.pool=Array.from({length:20},(_,i)=>{const id='lot'+i,old=game.vehicles.find(v=>v.id===id);if(old)return Object.assign(old,{depot:true});const v={id,type:'car',depot:true,x:-1000,z:-1000,yaw:0,speed:0,hp:100,owned:false,traffic:false,active:false,occupied:false,impact:0};game.vehicles.push(v);return v})}
 stow(v){Object.assign(v,{active:false,x:-1000,z:-1000,h:0,deck:0,speed:0,hp:100,owned:false,occupied:false,burnt:false,burn:undefined,wrecked:false,knock:null,slot:null,mods:undefined,tune:null,base:false,flat:false,turret:0,gunLift:0,racks:undefined,guns:undefined,display:false})}
 step(dt){this.timer-=dt;if(this.timer>0)return;this.timer=.7;const g=this.game,p=g.player;if(this.at&&distance(this.at,p)>90)this.first=true;this.at={x:p.x,z:p.z};const view=v=>g.pedestrianManager.inView(v);
  // Something driven away leaves its place empty for a few minutes.
  for(const v of this.pool)if(v.active){if(v.slot&&(v.id===p.vehicle||v.owned||distance(v,v.slot)>6)){this.taken.set(v.slot,g.clock);v.slot=null}if(v.id!==p.vehicle&&!v.owned&&distance(v,p)>210&&!view(v))this.stow(v)}
  const want=[];for(const l of LOTS){const d=distance(l,p);if(d>240)continue;for(const s of l.slots)if(!(g.clock-(this.taken.get(s)??-999)<240)&&!this.pool.some(v=>v.active&&v.slot===s)){const q=distance(s,p);if(q<170)want.push({s,q,army:l.army,display:!!l.display})}}
  want.sort((a,b)=>a.q-b.q);for(const{s,q,army,display}of want){if(!this.first&&q<34&&view(s))continue;const v=this.pool.find(v=>!v.active);if(!v)break;const m=MODELS[s.model];if(g.vehicles.some(o=>o.active!==false&&distance(o,s)<12&&bodiesOverlap({...s,long:m.long},m.type,o,o.type,.35))||g.entities.some(e=>e.active&&distance(e,s)<(m.long||1.6)+1)||bodiesOverlap({...s,long:m.long},m.type,p,'foot',.5)||!fits(s.x,s.z,s.yaw,m.type,g.boxes,m.long||.43))continue;this.stow(v);Object.assign(v,{type:m.type,model:s.model,long:m.long,color:s.color||paintFor(s.model,()=>Math.abs(Math.sin(s.x*3.1+s.z*1.7))%1),x:s.x,z:s.z,px:s.x,pz:s.z,yaw:s.yaw,pyaw:s.yaw,slot:s,base:!!army&&!display,display,active:true,brokenReported:false,broken:false})}
  this.first=false}
}
