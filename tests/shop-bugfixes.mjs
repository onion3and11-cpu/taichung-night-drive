import assert from 'node:assert/strict';
import {CityGame} from '../dist/core/CityGame.mjs';
import {Game,ITEMS,AMMO_RESERVE_LIMIT} from '../dist/simulation.mjs';
import {AMMO_OFFERS} from '../dist/core/AmmoShop.mjs';
import {createStationLayout} from '../dist/world/StationLayout.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {DISTRICT_CONFIG} from '../dist/data/centralDistrict.mjs';
import {METRO_STATIONS} from '../dist/data/metro.mjs';
import {STREET_CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout} from '../dist/world/RegionalWorld.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {TrafficManager} from '../dist/vehicles/TrafficManager.mjs';
import {bodiesOverlap,distance,fits,footPathClear} from '../dist/core.mjs';
import {SaveManager} from '../dist/core/SaveManager.mjs';

const layout=createStationLayout(DISTRICT_CONFIG),boxes=spatialIndex(layout.boxes,32,DISTRICT_CONFIG.bounds);
const config={...DISTRICT_CONFIG,shops:layout.shops,population:false};
const fresh=()=>new CityGame(boxes,null,seeded(37),config);
function atShop(g,index=0){for(const v of g.vehicles)v.occupied=false;const s=layout.shops[index];Object.assign(g.player,{x:s.x,z:s.z,yaw:s.yaw,vehicle:null,speed:0,height:0,vy:0});g.ensureSafe();g.drain();return s}
const tick=(g,seconds)=>{for(let i=0;i<Math.ceil(seconds*60);i++)g.step(1/60)};
let passed=0;function test(name,fn){fn();console.log('PASS',name);passed++}

test('two shopfronts reuse existing buildings, have reachable doors, and open the store interaction',()=>{
 assert.equal(layout.shops.length,2);assert.equal(layout.buildings.length,267);
 const g=fresh();for(let i=0;i<2;i++){const s=atShop(g,i);assert(fits(s.x,s.z,s.yaw,'foot',boxes));assert.equal(g.ammoShop.nearby(),s);assert.equal(layout.buildings.find(b=>b.id===s.buildingId).sign,s.name);g.interact();assert(g.drain().some(e=>e.type==='shop-menu'));}
});
test('every firearm buys only its own reserve, without changing magazine or another gun',()=>{
 for(const id of Object.keys(AMMO_OFFERS)){const g=fresh();atShop(g);g.player.money=1000;g.inventory[id].count=1;g.selectWeapon(id);g.player.ammo=1;g.player.reserve=0;g.stashAmmo();const before=JSON.parse(g.serialize()).inventory,q=g.ammoShop.quote(id);assert(g.ammoShop.buy(id));assert.equal(g.player.money,1000-q.cost);assert.equal(g.player.ammo,1);assert.equal(g.player.reserve,q.rounds);assert.equal(g.inventory[id].reserve,q.rounds);for(const other of Object.keys(ITEMS).filter(k=>k!==id))assert.deepEqual(g.inventory[other],before[other]);}
});
test('buying an unequipped firearm survives slot switching and an active moving reload',()=>{
 const g=fresh();atShop(g);g.selectWeapon('pistol');g.player.ammo=2;g.player.reserve=3;g.player.money=1000;
 const q=g.ammoShop.quote('rifle');assert(g.ammoShop.buy('rifle'));assert.equal(g.player.ammo,2);assert.equal(g.player.reserve,3);g.selectWeapon('rifle');assert.equal(g.player.reserve,q.reserve+q.rounds);
 g.player.ammo=0;g.player.reserve=1;g.reloadGun();const reload=g.reload;const bought=g.ammoShop.quote('rifle');assert(g.ammoShop.buy('rifle'));assert.equal(g.reload,reload);const total=1+bought.rounds;
 for(let i=0;i<140;i++)g.step(1/60,{forward:1,cameraYaw:Math.PI/2});assert.equal(g.player.ammo+g.player.reserve,total);assert.equal(g.reload,0);assert.equal(g.player.ammo,30);
});
test('a nearly full reserve pays only for delivered rounds; duplicate fill cannot charge again',()=>{
 const g=fresh();atShop(g);g.selectWeapon('sniper');g.player.reserve=119;g.player.money=1000;const q=g.ammoShop.quote('sniper');assert.equal(q.rounds,1);assert.equal(q.cost,8);assert(g.ammoShop.buy('sniper'));assert.equal(g.player.reserve,AMMO_RESERVE_LIMIT);assert.equal(g.player.money,992);assert(!g.ammoShop.buy('sniper','fill'));assert.equal(g.player.money,992);
});
test('invalid, unaffordable and unavailable purchases are atomic',()=>{
 for(const setup of [g=>{g.player.money=0},g=>{g.player.x=20;g.player.z=144},g=>{g.player.vehicle='bike0'},g=>{g.player.height=1},g=>{g.player.vy=5.2},g=>{g.dead=1},g=>{g.inventory.pistol.count=0}]){const g=fresh();atShop(g);setup(g);const money=g.player.money,stock=g.inventory.pistol.reserve;assert(!g.ammoShop.buy('pistol'));assert.equal(g.player.money,money);assert.equal(g.inventory.pistol.reserve,stock)}
 const g=fresh();atShop(g);for(const [id,mode]of [['fist','pack'],['__proto__','fill'],['pistol','free'],['pistol',-1]]){const money=g.player.money;assert(!g.ammoShop.buy(id,mode));assert.equal(g.player.money,money)}
});
test('walls and an active metro trip cannot be used to buy remotely',()=>{
 const g=fresh(),s=atShop(g);g.player.z=s.z+2.5;assert(distance(g.player,s)<3);assert(!footPathClear(g.player,s,boxes));assert(!g.ammoShop.nearby());assert(!g.ammoShop.buy('pistol'));
 // The ride itself uses the shipped map: the invented line once under this district was removed in V3.10.
 const real=createRegionalLayout(),rc={...STREET_CONFIG,shops:real.shops,population:false},r=new CityGame(spatialIndex(real.boxes,32,STREET_CONFIG.bounds),null,seeded(37),rc),shop=real.shops[0];for(const v of r.vehicles)v.occupied=false;
 const go=at=>Object.assign(r.player,{x:at.x,z:at.z,yaw:at.yaw,vehicle:null,speed:0,height:0,vy:0});r.player.money=1000;go(shop);assert.equal(r.ammoShop.nearby(),shop);assert(r.ammoShop.buy('pistol'),'the same shop sells when no trip is active');
 const line=STREET_CONFIG.transitStations.filter(s=>s.line==='green');go(line[0].entry);assert(r.metro.begin(line[1].id));assert(r.metro.active);go(shop);const money=r.player.money,stock=r.inventory.pistol.reserve;assert.match(r.ammoShop.reason(),/先出站/);assert(!r.ammoShop.buy('pistol'));assert.equal(r.player.money,money);assert.equal(r.inventory.pistol.reserve,stock);
});
test('save and refresh retain all purchased ammo, slot, cash and exact magazine contents',()=>{
 const g=fresh();atShop(g);g.player.money=3000;g.selectWeapon('smg');g.player.ammo=7;g.player.reserve=6;g.ammoShop.buy('smg','fill');g.ammoShop.buy('shotgun');const data=new Map(),save=new SaveManager({setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)},'shop-test');assert(save.save(g));const restored=new CityGame(boxes,save.load(),seeded(37),config);assert.equal(restored.player.money,g.player.money);assert.equal(restored.player.weapon,'smg');assert.equal(restored.player.ammo,7);assert.equal(restored.player.reserve,120);assert.deepEqual(restored.inventory,g.inventory);assert.deepEqual(restored.slots,g.slots);
});
test('two hundred purchases preserve bounded state and never duplicate stock or currency',()=>{
 const g=fresh();atShop(g);g.player.money=10000;g.selectWeapon('pistol');g.player.reserve=0;const entities=g.entities,vehicles=g.vehicles;let spent=0;for(let i=0;i<200;i++){g.player.reserve=119;const q=g.ammoShop.quote('pistol');assert(g.ammoShop.buy('pistol'));spent+=q.cost;g.drain();assert.equal(g.player.reserve,120)}assert.equal(g.player.money,10000-spent);assert.equal(g.entities,entities);assert.equal(g.vehicles,vehicles);assert.equal(g.events.length,0);
});
test('dismounting avoids a person at the preferred door, and refuses an entirely occupied exit',()=>{
 const g=new Game();g.vehicles=g.vehicles.filter(v=>v.owned);const v=g.activeVehicle();g.entities=[{id:'door',kind:'ped',active:true,hp:100,x:v.x+1.1,z:v.z,yaw:0,bodyWidth:1.6}];assert(g.switchVehicle());assert(!bodiesOverlap(g.player,'foot',g.entities[0],'foot',.05));
 const h=new Game();h.vehicles=h.vehicles.filter(v=>v.owned);const p=h.player;h.entities=[];for(const along of [0,-.8,.8])for(const side of [1,-1])h.entities.push({id:'door'+h.entities.length,x:p.x+side*1.1,z:p.z+along,hp:100,active:true});for(const z of [-3,3])h.entities.push({id:'end'+z,x:p.x,z:p.z+z,hp:100,active:true});assert.equal(h.switchVehicle(),false);assert.equal(p.vehicle,'bike0');
});
test('disabled and destroyed traffic relinquish junction reservations and stop moving',()=>{
 const game={vehicles:[],entities:[],player:{x:0,z:0},boxes:[]},tm=new TrafficManager(game,()=>.5,{poolSize:1}),v=tm.pool[0];for(const state of [{active:true,hp:0},{active:false,hp:100}]){Object.assign(v,state,{speed:8});tm.reservations.set(12,v.id);tm.step(1/60);assert.equal(tm.reservations.size,0);assert.equal(v.speed,0)}
});
test('inactive vehicles do not create invisible collisions',()=>{
 const g=new Game(),v={...g.activeVehicle(),id:'hidden',type:'car',active:false};assert.equal(g.vehicleCollision(g.player,v),false);v.active=true;assert.equal(g.vehicleCollision(g.player,v),true);
});
test('inventory assignment during rescue cannot desynchronize the selected weapon',()=>{
 const g=new Game(),old=[...g.slots],weapon=g.player.weapon;g.dead=1;assert.equal(g.assignSlot(g.selectedSlot,'knife'),false);assert.deepEqual(g.slots,old);assert.equal(g.player.weapon,weapon);assert.equal(g.slots[g.selectedSlot],weapon);
});
test('loading beside a patrol spawn does not put an officer inside the player',()=>{
 const full={...DISTRICT_CONFIG,shops:layout.shops},g=new CityGame(boxes,null,seeded(37),full),officer=g.entities.find(e=>e.role==='police');for(const v of g.vehicles)v.occupied=false;Object.assign(g.player,{x:officer.x,z:officer.z,vehicle:null,height:0,vy:0});const restored=new CityGame(boxes,g.serialize(),seeded(37),full);for(const e of restored.entities.filter(e=>e.active&&e.hp>0))assert(!bodiesOverlap(restored.player,'foot',e,'foot',.02));
});
console.log(`${passed} shop and gameplay regression groups passed. These are simulation checks, not browser/device QA.`);
