// A closed body takes the damage first; whoever sits in the open air takes only what really hits them.
import assert from 'node:assert/strict';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {MODELS} from '../dist/street/Models.mjs';
import {isOpen} from '../dist/street/Mounted.mjs';
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds),config={...CONFIG,shops:layout.shops},DT=1/60;
const fresh=()=>{const g=new CityGame(boxes,null,seeded(11),config);g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);return g};
const seat=(g,m,x=-3188,z=-640)=>{const p=g.player,t=MODELS[m].type,v=g.vehicles.find(v=>v.id===(t==='bike'?'bike0':'car0'));for(const o of g.vehicles)if(o!==v)Object.assign(o,{active:false,occupied:false,x:-1000,z:-1000});Object.assign(v,{type:t,model:m,x,z,px:x,pz:z,yaw:0,h:0,deck:0,hp:100,active:true,occupied:true,speed:0,burnt:false});Object.assign(p,{vehicle:v.id,x,z,px:x,pz:z,yaw:0,speed:0,height:0,deck:0,hp:100,armor:0,inv:0,long:MODELS[m].long});return v};
const row=[];
for(const m of Object.keys(MODELS)){if(MODELS[m].air||MODELS[m].water)continue;const g=fresh(),v=seat(g,m),p=g.player;let body=0,metal=0;const e={x:v.x+9,z:v.z,yaw:-Math.PI/2,deck:0};for(let i=0;i<20;i++){p.inv=0;p.hp=100;v.hp=100;g.dead=0;g.getCombat().enemyShot(e);if(p.hp<100)body++;if(v.hp<100)metal++}
 if(isOpen(v)){assert(body>=4&&metal>=3,'open '+m+' body '+body+' machine '+metal);assert(body+metal<=20,m)}else assert(body===0&&metal===20,'closed '+m+' body '+body+' machine '+metal);row.push(m+' '+body+'/'+metal);
 if(!isOpen(v)){v.hp=0;p.hp=100;p.inv=0;v.burn=undefined;g.getCombat().enemyShot(e);assert(p.hp<100,'a finished '+m+' protects nobody')}}
console.log('PASS of 20 shots, driver/vehicle: '+row.join(', '));
{const g=fresh(),v=seat(g,'bus'),p=g.player;const at=z=>g.getCombat().trace({x:v.x+8,y:1.2+(g.groundAt?.(v.x,v.z)||0),z:v.z+z},{x:-1,y:0,z:0},20,{}).target?.id;assert.equal(at(3.8),v.id,'a bullet does not pass through the end of a bus');assert.notEqual(at(5),v.id)}
console.log('PASS long vehicles stop bullets along their whole length');
{const B=layout.boxes.find(b=>b.w>14&&b.d>14&&!b.light),hurt=(m,speed,hp=100)=>{const g=fresh(),v=seat(g,m,B.x,B.z),p=g.player;v.hp=hp;g.street.wall(v,0,speed,DT);return[100-p.hp,hp-v.hp]};const a=hurt('sedan',6),b=hurt('sedan',26),c=hurt('firetruck',26),d=hurt('jeep',26),e=hurt('scooter',20);assert.equal(a[0],0,'a parking bump is harmless');assert(b[0]===0&&b[1]>10,'closed car '+b);assert(c[1]<b[1],'a fire engine is tougher '+c);assert(d[0]>4,'an open jeep lets the driver feel it '+d);assert(e[0]>4,'thrown from a scooter '+e);console.log('PASS into a wall at 94 km/h: sedan loses '+b[1].toFixed(0)+' and the driver 0; open jeep '+d[1].toFixed(0)+' and the driver '+d[0].toFixed(0)+'; scooter rider '+e[0].toFixed(0))}
{const run=(m,speed)=>{const g=fresh(),v=seat(g,m),p=g.player,e=g.specialActors.pool.find(e=>e.role==='team'&&!e.gun&&!e.stats)||g.specialActors.pool.find(e=>e.role==='team');Object.assign(e,{active:true,gun:null,stats:undefined,hp:e.maxHp,down:0,stun:0,x:v.x+2.2,z:v.z,px:v.x+2.2,pz:v.z,aggro:99,state:'CHASE',cool:0,windup:0});let low=100;for(let i=0;i<60*8;i++){p.speed=speed;p.x=v.x=-3188;p.z=v.z=-640;Object.assign(e,{x:v.x+2.2,z:v.z,aggro:99});g.specialActors.step(e,DT);p.inv=Math.max(0,p.inv-DT);low=Math.min(low,p.hp)}return[low,v.hp]};const still=run('scooter',0),fast=run('scooter',12);assert(still[0]<100&&still[1]<100,'standing still '+still);assert.equal(fast[0],100,'riding past is out of reach');{const car=run('sedan',0);assert(car[0]===100&&car[1]<100,'a brawler beats the car, not the driver '+car)}console.log('PASS stopping next to a brawler costs '+(100-still[0]).toFixed(0)+' health in eight seconds')}
process.exit(0);
