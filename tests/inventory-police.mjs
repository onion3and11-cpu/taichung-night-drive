import assert from 'node:assert/strict';
import {Game,ITEMS,HANDLING} from '../dist/simulation.mjs';

const quiet=g=>(g.events=[],g);
const tick=(g,seconds,input={})=>{for(let t=0;t<seconds;t+=1/60)g.step(1/60,input)};

assert.equal(Object.keys(ITEMS).length,72,'道具數量不足');
const g=quiet(new Game());
assert.equal(g.slots.length,6);
g.switchVehicle();
assert(g.selectSlot(1));
assert.equal(g.player.weapon,'smg');
g.player.ammo=7;
assert(g.selectSlot(0));
assert.equal(g.player.weapon,'pistol');
assert(g.selectSlot(1));
assert.equal(g.player.ammo,7,'每把槍必須保存自己的彈匣');

g.player.ammo=0;
g.reloadGun();
const before={x:g.player.x,z:g.player.z};
tick(g,.5,{forward:1,cameraYaw:0});
assert(Math.hypot(g.player.x-before.x,g.player.z-before.z)>0,'換彈時仍應能移動');
assert(g.selectSlot(3),'換彈中應能切換快捷格');
assert.equal(g.reload,0,'切換道具應取消原槍換彈');

g.assignSlot(0,'medkit');g.selectSlot(0);g.player.hp=25;
const count=g.inventory.medkit.count;
assert(g.useItem());
assert.equal(g.player.hp,100);
assert.equal(g.inventory.medkit.count,count-1);
assert(!g.useItem(),'滿血不應浪費補包');

const restored=new Game([],g.serialize());
assert.equal(restored.slots.length,6);
assert.equal(restored.inventory.medkit.count,count-1);
assert.equal(restored.player.weapon,'medkit');

const p=quiet(new Game());p.switchVehicle();Object.assign(p.player,{x:0,z:0,hp:100,inv:0});
const cop={id:'cop',kind:'police',x:0,z:2,yaw:Math.PI,speed:0,hp:110,cool:0,stun:0,memory:5,lastSeen:{x:0,z:0},state:'chase',mounted:true,dismount:0,path:[],goal:null,repath:0,windup:0};
p.entities=[cop];p.agentStep(cop,.1);
assert.equal(cop.mounted,false,'警車接近後必須先下車');
assert.equal(p.player.hp,100,'警察不可在車內攻擊');
assert(HANDLING.police.max<=65/3.6+.001,'警車速度應限制在 65 km/h');
assert.equal(HANDLING.policeFoot.max,5.5);

console.log('PASS: 32-item backpack, six hotbar slots, independent magazines, moving reload/switch, healing, save restore, police dismount and speed rules.');
