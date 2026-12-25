// Nobody is safe just because they sit in something: shots, fists, walls and fire reach the driver, less often through a big cab than on a scooter.
import assert from 'node:assert/strict';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {MODELS} from '../dist/street/Models.mjs';
import {cover} from '../dist/street/Systems.mjs';
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds),config={...CONFIG,shops:layout.shops},DT=1/60;
const fresh=()=>{const g=new CityGame(boxes,null,seeded(11),config);g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);return g};
const seat=(g,m,x=-3188,z=-640)=>{const p=g.player,t=MODELS[m].type,v=g.vehicles.find(v=>v.id===(t==='bike'?'bike0':'car0'));for(const o of g.vehicles)if(o!==v)Object.assign(o,{active:false,occupied:false,x:-1000,z:-1000});Object.assign(v,{type:t,model:m,x,z,px:x,pz:z,yaw:0,h:0,deck:0,hp:100,active:true,occupied:true,speed:0,burnt:false});Object.assign(p,{vehicle:v.id,x,z,px:x,pz:z,yaw:0,speed:0,height:0,deck:0,hp:100,armor:0,inv:0,long:MODELS[m].long});return v};
const row=[];
for(const m of Object.keys(MODELS)){if(MODELS[m].air)continue;const g=fresh(),v=seat(g,m),p=g.player;let hits=0;const e={x:v.x+9,z:v.z,yaw:-Math.PI/2,deck:0};for(let i=0;i<20;i++){const hp=p.hp;p.inv=0;v.hp=100;g.dead=0;g.getCombat().enemyShot(e);if(p.hp<hp)hits++;p.hp=100}const k=cover(v);assert(Math.abs(hits-20*k)<=1,m+' '+hits+' of 20, cover '+k);row.push(m+' '+hits)}
console.log('PASS shots reach the driver of every vehicle, out of 20: '+row.join(', '));
{const g=fresh(),v=seat(g,'bus'),p=g.player;const at=z=>g.getCombat().trace({x:v.x+8,y:1.2+(g.groundAt?.(v.x,v.z)||0),z:v.z+z},{x:-1,y:0,z:0},20,{}).target?.id;assert.equal(at(3.8),v.id,'a bullet does not pass through the end of a bus');assert.notEqual(at(5),v.id)}
console.log('PASS long vehicles stop bullets along their whole length');
{const B=layout.boxes.find(b=>b.w>14&&b.d>14&&!b.light),hurt=(m,speed)=>{const g=fresh(),v=seat(g,m,B.x,B.z),p=g.player;g.street.wall(v,0,speed,DT);return 100-p.hp};assert.equal(hurt('sedan',6),0,'a parking bump is harmless');const a=hurt('sedan',14),b=hurt('sedan',26),c=hurt('firetruck',26);assert(a>4&&b>a+8&&c<b,'wall '+[a,b,c].map(n=>n.toFixed(1)));console.log('PASS driving into a wall hurts: 50 km/h '+a.toFixed(0)+', 94 km/h '+b.toFixed(0)+', the same in a fire engine '+c.toFixed(0))}
{const run=(m,speed)=>{const g=fresh(),v=seat(g,m),p=g.player,e=g.specialActors.pool.find(e=>e.role==='team'&&!e.gun&&!e.stats)||g.specialActors.pool.find(e=>e.role==='team');Object.assign(e,{active:true,gun:null,stats:undefined,hp:e.maxHp,down:0,stun:0,x:v.x+2.2,z:v.z,px:v.x+2.2,pz:v.z,aggro:99,state:'CHASE',cool:0,windup:0});let low=100;for(let i=0;i<60*8;i++){p.speed=speed;p.x=v.x=-3188;p.z=v.z=-640;Object.assign(e,{x:v.x+2.2,z:v.z,aggro:99});g.specialActors.step(e,DT);p.inv=Math.max(0,p.inv-DT);low=Math.min(low,p.hp)}return[low,v.hp]};const still=run('scooter',0),fast=run('scooter',12);assert(still[0]<100&&still[1]<100,'standing still '+still);assert.equal(fast[0],100,'riding past is out of reach');console.log('PASS stopping next to a brawler costs '+(100-still[0]).toFixed(0)+' health in eight seconds')}
process.exit(0);
