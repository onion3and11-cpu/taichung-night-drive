import assert from 'node:assert/strict';
import {Game,PLAYER_MOVEMENT} from '../dist/simulation.mjs';
import {joystickAxes} from '../dist/controls.mjs';
const cases=[];
function test(name,fn){fn();cases.push(name)}
function foot(){const g=new Game();g.switchVehicle();g.entities=[];g.vehicles=[];Object.assign(g.player,{x:0,z:0,vehicle:null,inv:0});return g}
test('depleted custom slots survive a reload without changing the selected item',()=>{const g=foot();g.assignSlot(2,'bandage');g.selectSlot(2);g.inventory.bandage.count=0;const r=new Game([],g.serialize());assert.equal(r.slots[2],'bandage');assert.equal(r.player.weapon,'bandage');assert.equal(r.inventory.bandage.count,0)});
test('legacy bat selection is migrated rather than replaced by pistol',()=>{const g=new Game([],JSON.stringify({version:2,player:{weapon:'bat',x:0,z:0,yaw:0,hp:100}}));assert.equal(g.player.weapon,'bat')});
test('inherited item names and null vehicle records cannot crash saved games',()=>{for(const id of ['constructor','__proto__','toString']){const g=new Game([],JSON.stringify({version:2,vehicles:[null],inventory:{},slots:[id,id,id,id,id,id],player:{weapon:id}}));assert.equal(g.slots.length,6);assert(!g.selectWeapon(id));g.step(1/60)}});
test('reselecting the same gun preserves a running reload',()=>{const g=foot();g.player.ammo=0;g.reloadGun();const t=g.reload;assert(g.selectSlot(0));assert.equal(g.reload,t)});
test('assigning an active slot while reloading cancels safely without moving ammunition',()=>{const g=foot();g.player.ammo=0;g.reloadGun();assert(g.assignSlot(0,'knife'));assert.equal(g.reload,0);assert.equal(g.inventory.pistol.ammo,0);g.step(1/60);assert(Number.isFinite(g.player.ammo))});
test('broken vehicles remain broken after restoring and can be entered for repair',()=>{const g=new Game();g.activeVehicle().hp=0;const r=new Game([],g.serialize());assert.equal(r.activeVehicle().hp,0);assert(r.switchVehicle());assert(r.switchVehicle());assert(r.service('repair'));assert.equal(r.activeVehicle().hp,100)});
test('death cancels pending attacks and reloads',()=>{const g=foot();g.player.ammo=0;g.reloadGun();g.hurt(100);assert.equal(g.reload,0);assert.equal(g.attack,null)});
test('invalid service names do not deduct cash',()=>{const g=new Game(),money=g.player.money;assert(!g.service('other'));assert.equal(g.player.money,money)});
test('right joystick movement follows screen-right when the camera faces +Z',()=>{const g=foot();g.step(.05,{...joystickAxes(48,0),cameraYaw:0});assert(g.player.x<0)});
test('empty stamina does not alternate sprint speed every frame',()=>{const g=foot();g.player.stamina=0;for(let i=0;i<30;i++){g.step(1/60,{forward:1,sprint:true,cameraYaw:0});assert(g.player.speed<=PLAYER_MOVEMENT.walk+1e-6);assert(g.player.exhausted)}});
test('police park before pursuing on foot and cannot attack while stunned',()=>{const g=foot();const e={id:'p',kind:'police',x:0,z:12,yaw:Math.PI,speed:5,hp:110,cool:0,stun:0,memory:2,lastSeen:{x:0,z:0},path:[],repath:0,windup:0,mounted:true};g.entities=[e];g.agentStep(e,.05);assert(!e.mounted);assert.deepEqual(e.parked,{x:0,z:12,yaw:Math.PI});assert.equal(g.player.hp,100);Object.assign(e,{x:0,z:1,windup:.01,stun:1,dismount:0});g.agentStep(e,.05);assert.equal(g.player.hp,100);assert.equal(e.windup,0)});
test('police brake for pedestrians without dealing collision damage',()=>{const g=foot();g.player.x=100;g.player.z=100;const e={id:'p',kind:'police',x:0,z:0,yaw:0,speed:15,hp:110,path:[{x:0,z:90}],goal:{x:0,z:90},repath:1,mounted:true};const ped={x:0,z:9,hp:100};g.entities=[e,ped];g.navigate(e,e.goal,.05,18);assert.equal(e.speed,0);assert.equal(e.z,0);assert.equal(ped.hp,100)});
console.log('PASS '+cases.length+' bug regression cases\n'+cases.join('\n'));
