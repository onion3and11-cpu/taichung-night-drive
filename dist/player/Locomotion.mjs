import {clamp,angleDelta} from '../core.mjs';

// Animation advances by travelled distance, so pausing and walking into a wall do not moonwalk.
export function advanceMotion(state,pose,clock,moving=true,stride=null){
 if(!state)return{x:pose.x,z:pose.z,yaw:pose.yaw,travelYaw:pose.yaw,speed:0,phase:0,weight:0,clock};
 const dt=clamp(clock-state.clock,0,.1),travel=Math.hypot(pose.x-state.x,pose.z-state.z);
 if(travel>3){Object.assign(state,{phase:0,weight:0,speed:0,travelled:0,yaw:pose.yaw,travelYaw:pose.yaw})}
 else{state.travelled=(state.travelled||0)+travel;if(dt>0){const speed=moving?Math.min(9,state.travelled/dt):0;state.travelled=0;state.speed+=(speed-state.speed)*(1-Math.exp(-dt*12));state.weight+=((speed>.12?1:0)-state.weight)*(1-Math.exp(-dt*14));state.yaw+=angleDelta(state.yaw,pose.yaw)*(1-Math.exp(-dt*14))}if(moving&&travel>.0001){state.travelYaw=Math.atan2(pose.x-state.x,pose.z-state.z);state.phase=(state.phase+travel*Math.PI*2/(stride?stride(state.speed):1.45+Math.min(8.4,state.speed)*.24))%(Math.PI*2)}}
 Object.assign(state,{x:pose.x,z:pose.z,clock});return state;
}

export function legPose(phase,speed,weight=1,riding=false,direction=0){
 const run=clamp((speed-3)/5.4,0,1),hipY=riding?.87:.86-run*.04,reach=(.23+run*.15)*weight;
 const step=Math.sin(phase)*reach,ankle={x:riding?0:Math.sin(direction)*step,y:riding?.33:.10+Math.max(0,Math.cos(phase))*(.105+run*.08)*weight,z:riding?.42:Math.cos(direction)*step};
 const dy=ankle.y-hipY,dz=ankle.z,dx=ankle.x,d=Math.hypot(dx,dy,dz),h=Math.sqrt(Math.max(0,.42*.42-d*d/4)),ux=dx/d,uy=dy/d,uz=dz/d,n=Math.hypot(-ux*uz,-uy*uz,1-uz*uz);
 return{hip:{x:0,y:hipY,z:0},knee:{x:dx/2-ux*uz/n*h,y:hipY+dy/2-uy*uz/n*h,z:dz/2+(1-uz*uz)/n*h},ankle};
}

// Weight and momentum on top of the steps: springs that lean into a start, rock back from a stop, bank through a turn,
// give at the knees on landing and shuffle the feet when someone turns on the spot. Runs once per drawn frame.
const spring=(s,k,target,stiff,damp,dt)=>{const v=k+'V';s[v]=(s[v]||0)+((target-(s[k]||0))*stiff-(s[v]||0)*damp)*dt;s[k]=(s[k]||0)+s[v]*dt};
export function momentum(s,clock,height=0){
 const total=clamp(clock-(s.feltAt??clock),0,.12);s.feltAt=clock;if(total<=0)return s;
 const speed=s.speed*s.weight,turn=angleDelta(s.feltYaw??s.yaw,s.yaw);s.feltYaw=s.yaw;const acc=clamp((speed-(s.feltSpeed??speed))/total,-26,26);s.feltSpeed=speed;const rate=clamp(turn/total,-9,9);
 const air=height>.06;if(s.air&&!air)s.landV=(s.landV||0)+clamp((s.fall||0)*.55,.6,4.2);s.fall=air?Math.max(0,((s.height||0)-height)/total):0;s.air=air;s.height=height;s.lift=(s.lift||0)+((air?1:0)-(s.lift||0))*(1-Math.exp(-total*(air?16:22)));
 for(let left=total;left>0;left-=.012){const dt=Math.min(.012,left);spring(s,'push',acc,95,13,dt);spring(s,'bank',rate*Math.min(1,speed/4.5),70,12,dt);spring(s,'land',0,210,19,dt)}
 // Small steps while turning on the spot.
 const still=1-s.weight,want=Math.abs(rate)>.7&&still>.5?Math.min(1,Math.abs(rate)/2.6):0;s.pivot=(s.pivot||0)+(want-(s.pivot||0))*(1-Math.exp(-total*(want?14:7)));s.pivotPhase=((s.pivotPhase||0)+Math.abs(turn)*3.1*(s.pivot>.02?1:0)+(s.pivot>.02&&!want?total*5:0))%(Math.PI*2);
 return s;
}
