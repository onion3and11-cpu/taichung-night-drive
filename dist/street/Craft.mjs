import {distance,clamp,fits,sweepMove,angleDelta,roomy} from '../core.mjs';
import {waterAt,lift} from '../data/west.mjs';
import {MODELS,paintFor} from './Models.mjs';
import {BERTHS,FLEET} from '../data/depots.mjs';
import {gap,REACH,DOOR} from './Kerb.mjs';
import {ARMY} from '../data/arms.mjs';
import {FLY,cruiseOf} from './Flight.mjs';
// At the top of the boarding stairs, in front of the open door.
export function atDoor(p,v){const dx=p.x-v.x,dz=p.z-v.z,c=Math.cos(v.yaw),s=Math.sin(v.yaw),x=c*dx-s*dz,z=s*dx+c*dz;return Math.abs((p.height||0)-(v.h||0)-DOOR.y)<.5&&Math.abs(z-DOOR.z)<1.25&&Math.abs(x)>DOOR.x&&Math.abs(x)<DOOR.x+1.7}

// Things that leave the street: a helicopter, a light plane, speedboats, a parachute, swimming, and standing on a roof.
// `height` is always measured from the ground below, so the flat simulation stays as it is.
const W=-Math.PI/2;
export const CRAFT=[
 {id:'heli0',model:'heli',color:'#c8402f',x:-3052,z:-716,yaw:W},{id:'heli1',model:'heli',color:'#24493d',x:-4612,z:-166,yaw:Math.PI},
 {id:'plane0',model:'plane',color:'#e8b23a',x:-3188,z:-450,yaw:Math.PI},
 {id:'boat0',model:'boat',color:'#efe9da',x:-4722,z:-198.2,yaw:W},{id:'boat1',model:'boat',color:'#c8402f',x:-4768,z:-222.2,yaw:W},{id:'boat2',model:'boat',color:'#2f6b57',x:-4880,z:-1035.6,yaw:W}
];
// First water in a direction, a boat's length from the shore.
const berth=(x,z,dx,dz,max=900)=>{for(let t=0;t<max;t+=4)if(waterAt(x+dx*t,z+dz*t)&&waterAt(x+dx*(t+14),z+dz*(t+14)))return{x:x+dx*(t+9),z:z+dz*(t+9),yaw:Math.atan2(dx,dz)};return null};
const tie=(id,color,...q)=>{const b=berth(...q);return b?[{id,model:'boat',color,...b}]:[]};
CRAFT.push({id:'heli2',model:'heli',color:'#f1ede2',x:6960,z:-7700,yaw:0},{id:'heli3',model:'heli',color:'#3f6f9d',x:7260,z:2020,yaw:0},{id:'heli4',model:'heli',color:'#d9a441',x:3560,z:10620,yaw:0},{id:'heli5',model:'heli',color:'#c8402f',x:-3276,z:12246,yaw:W},{id:'heli6',model:'heli',color:'#2f7f6b',x:1090,z:5462,yaw:0},{id:'heli7',model:'heli',color:'#f1ede2',x:-9060,z:4876,yaw:Math.PI},
 {id:'plane1',model:'plane',color:'#3f6f9d',x:4030,z:-7300,yaw:-W},{id:'plane2',model:'plane',color:'#c8402f',x:-9230,z:5250,yaw:-W},
 ...tie('boat3','#e8b23a',8466,-7700,0,-1),...tie('boat4','#efe9da',1500,3020,0,-1),...tie('boat5','#2f6b57',960,16390,0,1),...tie('boat6','#c8402f',-3480,12000,-1,0),...tie('boat7','#efe9da',-4210,9250,-1,0),...tie('boat8','#3f6f9d',-9060,5140,0,1),...tie('boat9','#d9a441',6350,11390,0,1),...tie('boat10','#efe9da',7560,2280,1,0),...tie('boat11','#2f6b57',5920,-8000,-1,0),...tie('boat12','#c8402f',3760,10900,1,0));
// The airliner in front of the terminal, with a stairs truck at its door (data/depots.mjs, lot 'gate').
CRAFT.push({id:'liner0',model:'liner',color:'#2f7a74',x:-3074,z:-640,yaw:W});
CRAFT.push({id:'balloon0',model:'balloon',color:'#d9773f',x:3592,z:9441,yaw:0},...[['ski0','#e8b23a',1512,3010,0,-1],['ski1','#c23a35',930,16400,0,1],['ski2','#2f6b57',-9040,5150,0,1],['ski3','#3f6f9d',-3490,11980,-1,0],['ski4','#c23a35',8480,-7690,0,-1]].flatMap(([id,color,...q])=>{const b=berth(...q);return b?[{id,model:'jetski',color,...b}]:[]}));
// Boats are kept alongside, one step from dry land, and every airfield and harbour has a fleet.
for(const c of CRAFT)if(BERTHS[c.id])Object.assign(c,BERTHS[c.id]);
for(const f of FLEET)CRAFT.push({...f,color:paintFor(f.model,()=>Math.abs(Math.sin(f.x*2.7+f.z*1.3))%1)});
// CEILING: room above any ground. PEAK: the highest summit on the map.
export const CEILING=190,PEAK=350;
export class Craft{
 constructor(game){this.game=game;this.list=CRAFT.map(c=>{const old=game.vehicles.findIndex(v=>v.id===c.id);if(old>=0)game.vehicles.splice(old,1);const v={id:c.id,type:'car',craft:true,home:c,x:c.x,z:c.z,yaw:c.yaw,px:c.x,pz:c.z,pyaw:c.yaw,model:c.model,base:ARMY.has(c.model),color:c.color,speed:0,hp:100,owned:false,gift:true,traffic:false,active:true,occupied:false,impact:0,h:0};game.vehicles.push(v);return v});this.warned=0}
 // Flown with help unless the original handling has been chosen in the settings.
 get assist(){return this.game.flight!=='classic'}
 kind(v){const m=MODELS[v?.model];return m?.air||m?.water||null}
 get mine(){const v=this.game.activeVehicle();return v?.craft?v:null}
 // While the player is up high, anything lower than their feet is not in the way. People and cars on the street keep the usual rules.
 free(on){const b=this.game.boxes,p=this.game.player;b.swim=on;b.level=on&&p.height>1.3?p.height:0}
 // Room above the ground: more over the sea than over a summit, but always enough to clear a town.
 top(p){return Math.max(CEILING*.5,430-Math.max(0,lift(p.x,p.z)))}
 // The most that can be right for something in the air here. Coming off a mountain at full height leaves the ground far below, so it is counted from the sea.
 limit(p){return Math.max(430,PEAK+CEILING*.5)-Math.max(0,lift(p.x,p.z))+24}
 // Flying keeps its height above the sea, so the ground can come up to meet it.
 level(h0,crash){const p=this.game.player,d=lift(p.x,p.z)-h0;if(!d||p.height<2.5)return;p.height-=d;if(p.height<1){p.height=1;crash?.()}}
 boxes(x,z,r){const b=this.game.boxes;return b.query?b.query(x,z,r):b}
 // Highest thing to stand on under a point, not above `height`.
 floor(q,height=q.height||0,r=.3){let top=this.game.boxes.decks?.floor(q.x,q.z,height)||0;if(height<1)return top;for(const b of this.boxes(q.x,q.z,r)){if(b.off||b.layer==='arcade-floor'||b.layer==='rail'||b.layer==='column'||b.layer==='boundary'||b.layer==='prop'||b.w<1&&b.d<1)continue;if(Math.abs(q.x-b.x)>b.w/2+r||Math.abs(q.z-b.z)>b.d/2+r)continue;const t=(b.y||0)+b.h;if(t>top&&t<=height+.45)top=t}return top}
 // Does a body between two heights touch anything solid here?
 hits(x,z,r,h0,h1){if(this.game.boxes.decks?.hits(x,z,r,h0,h1))return{deck:true};for(const b of this.boxes(x,z,r)){if(b.layer==='arcade-floor'||b.off)continue;if(b.solid===false&&b.layer!=='ceiling')continue;if(Math.abs(x-b.x)>b.w/2+r||Math.abs(z-b.z)>b.d/2+r)continue;const y=b.y||0;if(y+b.h>h0+.3&&y<h1)return b}return null}
 inside(x,z){const e=this.game.boxes.bounds;if(e&&(x<e.minX+60||x>e.maxX-60||z<e.minZ+60||z>e.maxZ-60))return false;const a=this.game.boxes.regions;return!a||a.some(b=>x>=b.minX+3&&x<=b.maxX-3&&z>=b.minZ+3&&z<=b.maxZ-3)}
 near(){const p=this.game.player;if(p.vehicle||this.game.dead)return null;return this.list.filter(v=>v.active&&!v.occupied&&!v.burnt&&!v.loose&&(Math.abs((v.h||0)-(p.height||0))<2?gap(p,v)<REACH.craft:v.model==='liner'&&atDoor(p,v))).sort((a,b)=>gap(p,a)-gap(p,b))[0]||null}
 enter(v){const g=this.game,p=g.player;if(!v)return false;v.moved=true;Object.assign(v,{occupied:true,rotor:v.rotor||0,vx:0,vz:0,vy:0,throttle:0,pitch:0,steer:0,slip:0,knock:null});Object.assign(p,{vehicle:v.id,x:v.x,z:v.z,yaw:v.yaw,px:v.x,pz:v.z,pyaw:v.yaw,speed:0,height:v.h||0,ph:v.h||0,vy:0,fly:null,floor:0,tilt:0,chute:null,swim:false,roof:false,deck:0});g.getCombat().clear();g.attack=null;g.reload=0;g.emit('board','',{model:v.model});g.street.enlist(v);return true}
 // Step out on something solid, slide into the water, or jump and use the parachute.
 leave(v){const g=this.game,p=g.player,kind=this.kind(v),c=Math.cos(p.yaw),s=Math.sin(p.yaw);if(kind==='boat'){if(Math.abs(p.speed)>5){g.emit('toast','先把船停下來。');return false}
   const big=MODELS[v.model]?.hull,spots=(big?[2.9,3.6,4.4,5.2]:[2.1,3,4]).flatMap(r=>[1,-1].flatMap(k=>(big?[0,2.4,-2.4,4.6,-4.6]:[0,1.4,-1.4]).map(a=>({x:p.x+c*k*r+s*a,z:p.z-s*k*r+c*a})))),free=q=>!g.vehicles.some(o=>o!==v&&o.active!==false&&distance(o,q)<2.4),dry=spots.find(q=>!waterAt(q.x,q.z)&&fits(q.x,q.z,0,'foot',g.boxes)&&free(q)),q=dry||spots.find(q=>fits(q.x,q.z,0,'foot',g.boxes)&&free(q));if(!q)return false;this.release(v);Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,speed:0,height:0,vy:0});return true}
  const floor=this.floor(p,p.height,1.2),up=p.height-floor;if(up<.5&&v.model==='liner'&&Math.abs(p.speed)<1){const q=g.street.airstair?.docked(v);if(q){this.release(v);Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,yaw:q.yaw,pyaw:q.yaw,speed:0,height:q.y,ph:q.y,deck:q.y,roof:true,vy:0});return true}}
  if(up<.5){if(Math.abs(p.speed)>4){g.emit('toast','還在滑行，先停下來。');return false}const ways=[];for(const r of v.model==='liner'?[3.1,4]:[2.5,3.4])for(const k of [1,-1]){const F=v.model==='jet'?3.4:v.model==='kite'?4.6:v.model==='liner'?DOOR.z:0,q={x:p.x+c*k*r+s*F,z:p.z-s*k*r+c*F};if(this.hits(q.x,q.z,.45,p.height,p.height+1.8)||g.vehicles.some(o=>o!==v&&o.active!==false&&distance(o,q)<2))continue;ways.push(q)}const q=ways.length>1&&ways.find(q=>roomy(q,g.vehicles,g.boxes,p.height,p.deck||0))||ways[0];if(q){this.release(v);const at=this.floor(q,p.height+.3,.2);Object.assign(p,{x:q.x,z:q.z,px:q.x,pz:q.z,speed:0,height:at,vy:0,roof:at>1,deck:g.boxes.decks?.floor(q.x,q.z,at)||0});return true}g.emit('toast','旁邊沒有地方下去。');return false}
  if(up<7){g.emit('toast','太低了，先降落或再飛高一點。');return false}
  const vx=v.vx||Math.sin(p.yaw)*p.speed,vz=v.vz||Math.cos(p.yaw)*p.speed;this.release(v);v.loose=true;v.vx=vx;v.vz=vz;v.vy=Math.max(0,v.vy||0);v.spin=(g.random()-.5)*3;Object.assign(p,{x:p.x+c*2.6,z:p.z-s*2.6,speed:0,vy:-1,deck:0,chute:'free',airX:vx*.5,airZ:vz*.5,roof:false});g.emit('jump-out','');g.emit('toast','空白鍵／跳　打開降落傘');return true}
 release(v){const p=this.game.player;Object.assign(v,{x:p.x,z:p.z,yaw:p.yaw,h:p.height,speed:0,occupied:false});p.vehicle=null;this.game.getCombat().clear()}
 // ---- driving ------------------------------------------------------------------
 takes(v){return!!v?.craft}
 drive(v,dt,input){const g=this.game,p=g.player,kind=this.kind(v),clean=x=>clamp(Number.isFinite(x)?x:0,-1,1),stick=input.stick&&kind!=='boat'?input.stick:null,help=kind==='wing'&&this.assist&&stick&&stick.g!==undefined,dead=x=>Math.abs(x)<.18?0:(x-Math.sign(x)*.18)/.82,turn=clean(stick?stick.t:input.turn),
  // With help, a thumb steers and tilts with the stick and has the engine on two buttons of its own.
  fwd=clean(help?stick.g:stick?stick.f:input.forward),up=clean(help?dead(clean(stick.f))+(stick.u?1:0):(input.up?1:0)-(input.down?1:0));const h0=lift(p.x,p.z),speed=kind==='boat'?this.boat(v,dt,fwd,turn,input):kind==='wing'?this.plane(v,dt,fwd,turn,up):this.heli(v,dt,fwd,turn,up);if(kind!=='boat'&&p.vehicle===v.id)this.level(h0,()=>{if(kind==='wing'&&Math.abs(speed)>14&&!waterAt(p.x,p.z)&&lift(p.x+Math.sin(p.yaw)*8,p.z+Math.cos(p.yaw)*8)-lift(p.x,p.z)>2.4){if(this.assist&&v.hp>16&&!(g.clock-(v.brushed??-9)<1.5)){v.brushed=g.clock;v.hp-=14;v.pitch=.5;v.vy=6;p.height=2.6;p.speed=Math.max(FLY.safe,p.speed*.8);g.street.impactFx(p.x,p.z,12);g.street.shake=.8;g.emit('crash','',{power:12})}else if(this.assist&&g.clock-(v.brushed??-9)<1.5){p.height=2.6;v.pitch=.5}else{v.hp=0;g.street.explode(v)}}else if(Math.abs(p.speed)>12){this.bump(v,8);p.speed*=.6;p.height=2}});v.h=p.height;v.vy=v.vy||0;p.vy=0;g.syncVehicle();return speed}
 // Horizontal move with walls, other craft and the edge of the map.
 slide(v,dx,dz,r,tall){const g=this.game,p=g.player,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.8));for(let i=0;i<n;i++){const x=p.x+dx/n,z=p.z+dz/n;if(!this.inside(x,z)){if(g.clock-this.warned>6){this.warned=g.clock;g.emit('toast','再過去就離開臺中了。')}return'edge'}if(this.hits(x,z,r,p.height,p.height+tall))return'wall';if(g.vehicles.some(o=>o!==v&&o.active!==false&&Math.abs((o.h||0)-p.height)<2.4&&Math.hypot(o.x-x,o.z-z)<r+1.4&&Math.hypot(o.x-x,o.z-z)<distance(o,p)))return'wall';p.x=x;p.z=z}return null}
 bump(v,speed){const g=this.game,p=g.player;if(speed<3)return;v.hp=Math.max(0,v.hp-speed*speed*.16);g.street.impactFx(p.x,p.z,speed);g.street.shake=Math.min(1,speed/14);g.emit('crash','',{power:speed})}
 heli(v,dt,fwd,turn,up){const g=this.game,p=g.player,m=MODELS[v.model]?.calm?MODELS[v.model]:MODELS.heli,calm=!!m.calm,floor=this.floor(p,p.height,1.1),dead=v.hp<=0;v.rotor=clamp((v.rotor||0)+(dead?-dt*.12:dt/1.7),0,1);const air=p.height>floor+.06,ready=v.rotor>.92;
  let want=dead?-15:!ready?Math.min(0,-2):up*(calm?up>0?4.2:3.4:up>0?11:10)+(calm&&!up&&air?-.25:0);const A=this.assist&&!dead;
  // Going down with help slows by itself over the last few metres.
  if(A&&want<0)want=Math.max(want,-(1.8+Math.max(0,p.height-floor)*(8.2/FLY.heliSoft)));v.vy=(v.vy||0)+clamp(want-(v.vy||0),-15*dt,11*dt);if(p.height>this.top(p)-12&&v.vy>0)v.vy*=clamp((this.top(p)-p.height)/12,0,1);
  let next=p.height+v.vy*dt;if(next<=floor){if(v.vy<-6.5)this.bump(v,-v.vy*1.25);if(v.vy<-1.2)g.emit('land','',{power:-v.vy});next=floor;v.vy=0}if(next>p.height&&this.hits(p.x,p.z,1.3,p.height+3,next+3.4)){next=p.height;v.vy=0}p.height=Math.max(0,next);
  v.steer=(v.steer||0)+(turn-(v.steer||0))*(1-Math.exp(-dt*5));p.turnRate=air?-v.steer*(calm?.45:1.35):0;if(dead&&air)p.turnRate=4.6;p.yaw=angleDelta(0,p.yaw+p.turnRate*dt);
  const sp=air&&ready&&!dead?fwd*(fwd>0?m.max:m.max*.35):0,tx=Math.sin(p.yaw)*sp,tz=Math.cos(p.yaw)*sp,ax=tx-(v.vx||0),az=tz-(v.vz||0),L=Math.hypot(ax,az)||1,rate=(A&&!calm&&air&&fwd<0&&v.vx*Math.sin(p.yaw)+v.vz*Math.cos(p.yaw)>1?FLY.heliBrake:fwd?m.accel:air?calm?1.2:A?8.5:6.5:22)*dt,k=Math.min(1,rate/L);v.vx=(v.vx||0)+ax*k;v.vz=(v.vz||0)+az*k;const s=Math.hypot(v.vx,v.vz);
  const hit=s>.02&&this.slide(v,v.vx*dt,v.vz*dt,1.75,3);if(hit){if(hit==='wall')this.bump(v,s);const back=hit==='wall'?-.45:0;v.vx*=back;v.vz*=back}
  p.speed=v.vx*Math.sin(p.yaw)+v.vz*Math.cos(p.yaw);if(waterAt(p.x,p.z)&&p.height<.2&&!dead){v.hp=Math.max(0,v.hp-dt*34)}
  if(dead&&p.height<=floor+.05||dead&&v.rotor<=0)g.street.explode(v);v.lean=(v.lean||0)+(clamp(p.speed/m.max,-.4,1)*.30+(sp-p.speed)/m.max*.10-(v.lean||0))*(1-Math.exp(-dt*3));return Math.min(s,3)}
 plane(v,dt,fwd,turn,up){const g=this.game,p=g.player,m=MODELS[v.model]?.air==='wing'?MODELS[v.model]:MODELS.plane,floor=this.floor(p,p.height,1),air=p.height>floor+.08,dead=v.hp<=0,A=this.assist&&!dead,cruise=cruiseOf(m),high=p.height-floor;v.rotor=clamp((v.rotor||0)+dt/1.2,0,1);
  if(A){// Let go and the engine settles where the speed is, between what is safe and a comfortable cruise; the brakes take effect at once.
   const hold=air?clamp(p.speed,FLY.safe,cruise)/m.max:0;v.throttle=fwd?clamp((v.throttle||0)+fwd*dt*(fwd>0?FLY.gain:FLY.cut),0,1):(v.throttle||0)+clamp(hold-(v.throttle||0),-FLY.ease*dt,FLY.ease*.5*dt);
   if(air){if(up>0)up=Math.min(up,clamp((p.speed-22)/7,-.1,1));const landing=fwd<0&&high<40;
    // Ground that rises ahead is flown over, and nobody is left hanging a metre above the runway.
    if(up>=0&&!landing){const d=p.speed*FLY.ahead,rise=Math.max(0,lift(p.x+Math.sin(p.yaw)*d,p.z+Math.cos(p.yaw)*d)-lift(p.x,p.z),(lift(p.x+Math.sin(p.yaw)*d*.5,p.z+Math.cos(p.yaw)*d*.5)-lift(p.x,p.z))*1.6),need=FLY.clear-(high-rise);if(need>0)up=Math.max(up,clamp(need/12,0,clamp((p.speed-22)/7,0,1)))}}}
  else v.throttle=clamp((v.throttle||0)+fwd*dt*.55,0,1);if(dead)v.throttle=0;
  const brake=!air&&fwd<0&&v.throttle<=0?14:0,target=!A||fwd>0?v.throttle*m.max:!air?0:fwd<0?high<FLY.near?FLY.approach:FLY.slow:clamp(p.speed,FLY.safe,cruise),slower=!A||fwd>0?2.6+brake:!air?fwd<0?FLY.stop:FLY.roll:fwd<0?FLY.brakes+p.speed*FLY.drag:FLY.coast+p.speed*FLY.wind;p.speed+=clamp(target-p.speed,-slower*dt,m.accel*dt);const nimble=m.agile||1;v.pitch=(v.pitch||0)+((air||p.speed>21?up*(.46+(nimble-1)*.5):Math.min(0,up)*.0)-(v.pitch||0))*(1-Math.exp(-dt*2.1*nimble));if(air)p.speed-=Math.sin(v.pitch)*(A?v.pitch>0?5:3:8.5)*dt;p.speed=clamp(p.speed,0,m.max*1.12);
  v.steer=(v.steer||0)+(turn-(v.steer||0))*(1-Math.exp(-dt*(A&&!turn?4.2:2.6)*nimble));p.turnRate=-v.steer*(air?.62*nimble:clamp(p.speed/7,0,1)*.8);p.yaw=angleDelta(0,p.yaw+p.turnRate*dt);const stall=p.speed<20;v.stall=air&&stall;let vy=air?p.speed*Math.sin(v.pitch)-(stall?(20-p.speed)*.9:0)-(dead?9:0):p.speed>23&&v.pitch>.08?2.2:0;if(p.height>this.top(p)-20)vy*=vy>0?clamp((this.top(p)-p.height)/20,0,1):1;if(A&&air){if(high<FLY.soft)vy=Math.max(vy,-(FLY.sink+high*FLY.flare));if(high<5&&waterAt(p.x,p.z)){vy=Math.max(vy,(4-high)*.9);v.vy=Math.max(v.vy||0,-1)}}v.vy=(v.vy||0)+(vy-(v.vy||0))*(1-Math.exp(-dt*3));
  let next=p.height+v.vy*dt;const under=this.floor(p,Math.max(p.height,next),1);if(next<=under){if(air){if(v.vy<(A?-10:-6.5)||!A&&Math.abs(v.steer)>.75&&p.speed>16||waterAt(p.x,p.z))v.hp=0;else if(A&&(v.vy<-6||Math.abs(v.steer)>.75&&p.speed>16)){this.bump(v,v.vy<-6?-v.vy*1.2:9);v.steer*=.3}else if(v.vy<-1)g.emit('land','',{power:-v.vy})}next=under;v.vy=0;if(v.pitch<0)v.pitch=0;if(dead||v.hp<=0){p.height=under;g.street.explode(v);return p.speed}}p.height=Math.max(0,next);
  const dx=Math.sin(p.yaw)*p.speed*Math.cos(v.pitch)*dt,dz=Math.cos(p.yaw)*p.speed*Math.cos(v.pitch)*dt,hit=p.speed>.02&&this.slide(v,dx,dz,v.model==='liner'?2.3:1.9,v.model==='liner'?5:2.2);if(hit==='wall'){if(p.speed>13){v.hp=0;g.street.explode(v);return p.speed}this.bump(v,p.speed);p.speed*=-.2}else if(hit){p.yaw=angleDelta(0,p.yaw+2.4*dt);v.pitch=Math.max(v.pitch,0)}
  if(waterAt(p.x,p.z)&&p.height<.2)v.hp=Math.max(0,v.hp-dt*50);v.lean=v.steer;return p.speed}
 boat(v,dt,fwd,turn,input){const g=this.game,p=g.player,m=MODELS[v.model]?.water?MODELS[v.model]:MODELS.boat,dead=v.hp<=0;v.rotor=1;const max=fwd>=0?m.max:m.reverse;if(!dead)p.speed+=clamp(fwd*max-p.speed,-(fwd?9:2.4)*dt,m.accel*dt*(fwd?1:.35));else p.speed*=Math.exp(-dt*2);if(input.brake)p.speed*=Math.exp(-dt*1.6);
  v.steer=(v.steer||0)+(turn-(v.steer||0))*(1-Math.exp(-dt*4));p.turnRate=-v.steer*m.steer*clamp(Math.abs(p.speed)/6,0,1)*(p.speed<0?-1:1)*(1-.35*clamp(Math.abs(p.speed)/m.max,0,1));const yaw=p.yaw+p.turnRate*dt;v.slip=clamp(((v.slip||0)-p.turnRate*dt)*Math.exp(-2.4*dt),-.7,.7);
  const ok=(x,z,a)=>(m.hull?[-m.hull,-m.hull*.5,0,m.hull*.5,m.hull]:[-2.6,0,2.8]).every(k=>waterAt(x+Math.sin(a)*k,z+Math.cos(a)*k)&&!this.hits(x+Math.sin(a)*k,z+Math.cos(a)*k,m.hull?1.7:1.05,0,2));if(ok(p.x,p.z,yaw))p.yaw=angleDelta(0,yaw);const a=p.yaw+v.slip,s=p.speed,x=p.x+Math.sin(a)*s*dt,z=p.z+Math.cos(a)*s*dt;
  if(!this.inside(x,z)){p.speed*=.9;if(g.clock-this.warned>6){this.warned=g.clock;g.emit('toast','外海浪太大，回頭吧。')}}else if(ok(x,z,p.yaw)&&!g.vehicles.some(o=>o!==v&&o.active!==false&&Math.hypot(o.x-x,o.z-z)<3.6&&Math.hypot(o.x-x,o.z-z)<distance(o,p))){p.x=x;p.z=z}else{if(Math.abs(s)>6)this.bump(v,Math.abs(s)*.55);p.speed*=-.3}
  p.height=0;v.vy=0;if(dead){v.sunk=(v.sunk||0)+dt;if(v.sunk>2.4){this.release(v);v.burnt=true;v.burntAt=g.clock;g.hurt(20)}}v.lean=v.steer;return Math.abs(s)}
 // ---- on foot, but not on the ground --------------------------------------------
 fall(dt,input){const g=this.game,p=g.player,h0=lift(p.x,p.z),floor=this.floor(p,p.height+.05,.22);if(!p.chute&&!p.roof&&p.height<1.5&&floor<=0)return false;if(p.roof&&p.height<=floor+.05&&!(p.vy>0)){p.height=floor;p.vy=0;if(floor<=.01)p.roof=false;p.deck=this.game.boxes.decks?.floor(p.x,p.z,floor)||0;return true}
  if(p.chute==='free'){if((input.brake&&p.vy<-3)||p.height-floor<24&&p.vy<-4){p.chute='open';g.emit('chute','')}}
  const open=p.chute==='open';p.vy=open?p.vy+(-(input.aim||input.sprint?7.5:4.1)-p.vy)*(1-Math.exp(-dt*3.2)):Math.max(-46,p.vy-14*dt);if(p.chute){const yaw=p.yaw,sp=open?7.4:4,k=1-Math.exp(-dt*(open?1.6:.5));p.airX=(p.airX||0)+(Math.sin(yaw)*sp-(p.airX||0))*k;p.airZ=(p.airZ||0)+(Math.cos(yaw)*sp-(p.airZ||0))*k;for(const[x,z]of[[p.airX*dt,0],[0,p.airZ*dt]])if(!this.hits(p.x+x,p.z+z,.45,p.height,p.height+1.8)&&this.inside(p.x+x,p.z+z)){p.x+=x;p.z+=z}else if(x)p.airX*=-.2;else p.airZ*=-.2}
  if(p.chute)this.level(h0);const to=p.height+p.vy*dt,land=this.floor(p,p.height+.05,.22);if(to<=land){const v=-p.vy,wet=land<=0&&waterAt(p.x,p.z),was=p.chute;p.height=land;p.vy=0;p.roof=land>.01;p.deck=this.game.boxes.decks?.floor(p.x,p.z,land)||0;p.chute=null;p.airX=p.airZ=0;g.emit(wet?'splash':'land','',{power:v});if(was)g.emit('touchdown','',{x:p.x,z:p.z,h:land});if(v>12&&!wet){p.inv=0;g.hurt((v-10)*(v>25?9:4.5))}}else p.height=to;return true}
 // ---- every step ------------------------------------------------------------------
 step(dt){const g=this.game,p=g.player,v=g.activeVehicle(),wet=waterAt(p.x,p.z)&&(p.height||0)<.35;const swim=!v&&wet&&!g.dead;if(swim&&!p.swim){g.emit('splash','',{power:4});g.getCombat().clear()}p.swim=swim;
  // An ordinary car or scooter that leaves the quay goes down in a couple of seconds.
  if(v&&!v.craft){if(wet){if(!v.sunk)g.emit('splash','',{power:9});v.sunk=(v.sunk||0)+dt;p.speed*=Math.exp(-dt*2.2);if(v.sunk>1.5){v.occupied=false;v.speed=0;v.x=p.x;v.z=p.z;p.vehicle=null;p.speed=0;p.height=0;p.swim=true;Object.assign(v,{hp:0,burnt:true,ash:99,burntAt:g.clock});g.emit('toast','車子沉下去了。游回岸邊吧。')}}else v.sunk=0}
  for(const o of g.vehicles)if(o.sunk>0&&o.burnt&&o.sunk<6)o.sunk+=dt*.8;
  for(const c of this.list){if(c===v)continue;if(!c.moved&&!c.burnt){const d=Math.abs(c.x-p.x)+Math.abs(c.z-p.z);c.active=d<1500;if(!c.active)continue}c.rotor=Math.max(0,(c.rotor||0)-dt*.35);if(c.loose){c.vy=Math.max(-40,(c.vy||0)-9*dt);c.yaw+=c.spin*dt;c.h=(c.h||0)+c.vy*dt;c.x+=(c.vx||0)*dt;c.z+=(c.vz||0)*dt;const f=this.floor({x:c.x,z:c.z},Math.max(0,c.h-c.vy*dt),1);if(c.h<=f||this.hits(c.x,c.z,1.2,c.h,c.h+2)){c.h=Math.max(0,f);c.loose=false;if(waterAt(c.x,c.z)&&f<=0){c.sunk=.5;Object.assign(c,{hp:0,burnt:true,ash:99,burntAt:g.clock});g.emit('splash','',{power:16})}else g.street.explode(c)}}
   if(c.burnt&&g.clock-(c.burntAt||0)>35&&distance(c,p)>140&&distance(c.home,p)>70||!c.burnt&&!c.occupied&&!c.loose&&distance(c,p)>700&&distance(c,c.home)>20)this.reset(c)}}
 reset(c){Object.assign(c,{moved:false,x:c.home.x,z:c.home.z,px:c.home.x,pz:c.home.z,yaw:c.home.yaw,pyaw:c.home.yaw,h:0,hp:100,burnt:false,burn:undefined,loose:false,sunk:0,speed:0,vx:0,vz:0,vy:0,occupied:false,active:true,ash:0,brokenReported:false,wrecked:false,knock:null,rotor:0,base:ARMY.has(c.model),turret:0,gunLift:0,gear:1,racks:undefined,guns:undefined})}
 rescue(){const p=this.game.player;p.chute=null;p.roof=p.swim=false;p.airX=p.airZ=0;this.free(false);for(const c of this.list)if(c.loose||c.hp<30)this.reset(c)}
}
