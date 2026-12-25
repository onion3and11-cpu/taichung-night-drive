// Streets, side activities, thrown bodies and boarding: the V6.0 systems, on the V7.0 map, that can be checked without a screen.
import assert from 'node:assert/strict';
import {STREET_CONFIG as CONFIG} from '../dist/data/street.mjs';
import {createRegionalLayout,regionalGround} from '../dist/world/RegionalWorld.mjs';
import {spatialIndex} from '../dist/world/WorldManager.mjs';
import {CityGame} from '../dist/core/CityGame.mjs';
import {seeded} from '../dist/world/layout.mjs';
import {distance,fits,samplesAt} from '../dist/core.mjs';
import {STORY,DROPS,CIRCUIT,GIVERS,GARAGE,SIDE} from '../dist/street/story.mjs';
import {RAMPS,TRAPS,CAKES} from '../dist/street/Extras.mjs';
import {launch,airborne} from '../dist/street/Impact.mjs';
const layout=createRegionalLayout(),boxes=spatialIndex(layout.boxes,32,CONFIG.bounds),config={...CONFIG,shops:layout.shops};
const fresh=(raw=null,seed=11)=>{const g=new CityGame(boxes,raw,seeded(seed),config);g.groundAt=(x,z)=>regionalGround(x,z,config.roads,boxes);return g},DT=1/60;
// --- the map: every place a job sends the player is still open --------------------------------------
{const open=(p,t='foot',yaw=0)=>fits(p.x,p.z,yaw,t,boxes);
 for(const [k,p]of Object.entries(GIVERS))assert(open(p),'giver '+k);assert(open(GARAGE,'car',Math.PI/2));for(const s of Object.values(SIDE))if(s.at)assert(open(s.at),s.title);
 for(const p of [...DROPS,...CIRCUIT])assert(open(p,'car')||open(p,'car',Math.PI/2),'drop '+p.x+','+p.z);
 for(const m of STORY)for(const s of m.steps){if(s.at)assert(open(s.at),m.id+' '+s.at.x+','+s.at.z);for(const p of (s.points||[]).filter(p=>!p.h))assert(open(p,'car')||open(p,'car',Math.PI/2),m.id+' point '+p.x+','+p.z);if(s.t==='car')assert(open(s,'car',s.yaw),m.id+' car')}
 const road=(p)=>CONFIG.roads.find(r=>r[r.axis==='x'?'start':'start']!==undefined&&p[r.axis]>=r.start&&p[r.axis]<=r.end&&Math.abs(p[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2);
 for(const r of RAMPS){const s=Math.sin(r.yaw),c=Math.cos(r.yaw);assert(CONFIG.roadTest(r),r.id+' is on a road');for(let t=-46;t<=52;t+=2)assert(open({x:r.x+s*t,z:r.z+c*t},'car',r.yaw),r.id+' blocked at '+t);for(const n of game0().trafficManager.graph.nodes)if(n.roads.length>1)assert(distance(n,r)>24,r.id+' too close to a junction '+Math.round(distance(n,r)))}
 for(const t of TRAPS)assert(road(t)||CONFIG.roads.some(r=>Math.abs(t[r.axis==='x'?'z':'x']-r.fixed)<=r.width/2+4&&t[r.axis]>r.start&&t[r.axis]<r.end),t.id);
 const rows=layout.props.filter(p=>p.parked);assert(rows.length>250,'rows of scooters '+rows.length);
 const backs=[...layout.chunks.values()].flatMap(c=>c.backs||[]);assert(backs.length>2500);const g=game0();for(const n of g.pedestrianManager.nodes)assert(open(n));
 assert.equal(g.street.extras.cakes.length,CAKES);assert(g.street.parked.slots.length>60)}
function game0(){return game0.g||(game0.g=fresh())}
// --- population ------------------------------------------------------------------------------------
{const g=fresh();g.setQuality(1);Object.assign(g.player,{x:-300,z:113.8});g.activeVehicle().occupied=false;g.player.vehicle=null;for(let i=0;i<60*25;i++){g.step(DT,{});g.drain()}
 const near=g.pedestrianManager.pool.filter(e=>e.active&&distance(e,g.player)<100).length,cars=g.vehicles.filter(v=>v.active!==false&&distance(v,g.player)<170).length;assert(near>=16,'people nearby '+near);assert(cars>=11,'vehicles nearby '+cars)}
// --- parked cars can be taken, and their alarm sounds ------------------------------------------------
{const g=fresh();const v=g.street.parked.pool.find(v=>v.active)||(()=>{for(let i=0;i<600;i++)g.step(DT,{});return g.street.parked.pool.find(v=>v.active)})();assert(v);g.activeVehicle().occupied=false;let ok=false;for(const s of [1,-1]){Object.assign(g.player,{vehicle:null,x:v.x+Math.cos(v.yaw)*s*2.2,z:v.z-Math.sin(v.yaw)*s*2.2,speed:0});if(fits(g.player.x,g.player.z,0,'foot',boxes)&&g.switchVehicle()){ok=true;break}}assert(ok);assert.equal(g.player.vehicle,v.id);let alarm=0;for(let i=0;i<120;i++){g.step(DT,{});alarm+=g.drain().filter(e=>e.type==='car-alarm').length}assert(alarm>1)
 const again=fresh(g.serialize());assert.equal(again.player.vehicle,v.id,'a taken car is kept in the save');assert.equal(again.vehicles.filter(o=>o.id===v.id).length,1)}
// --- a person struck by a car flies, lands, lies and gets up again ------------------------------------------
{const g=fresh(),e=g.pedestrianManager.pool.find(e=>e.active);Object.assign(e,{x:-300,z:100,hp:e.maxHp});const from={x:e.x,z:e.z};launch(e,1,0,9,null,2.3);let top=0,t=0;for(;t<12&&airborne(e);t+=DT){g.street.physics(DT);top=Math.max(top,e.fly?.h||0);assert(fits(e.x,e.z,0,'foot',boxes))}assert(top>.5&&top<3,'height '+top);assert(distance(e,from)>4&&distance(e,from)<16,'distance '+distance(e,from));assert(!airborne(e)&&t<6)}
// --- off a bike at speed; the controls come back --------------------------------------------------------
{const g=fresh(),p=g.player;const v=g.vehicles.find(v=>v.id==='bike0');Object.assign(p,{vehicle:'bike0',x:-300,z:100,yaw:-Math.PI/2,speed:18});v.model='racer';for(const o of g.vehicles)if(o!==v&&distance(o,p)<60)Object.assign(o,{active:false,x:-1000,z:-1000});const wall=g.vehicles.find(o=>o.id==='car0');Object.assign(wall,{active:true,x:-322,z:100,yaw:0,speed:0,occupied:false});let bailed=false;for(let i=0;i<150;i++){g.step(DT,{forward:1});if(g.drain().some(e=>e.type==='bail'))bailed=true}assert(bailed);assert.equal(p.vehicle,null);for(let i=0;i<200;i++)g.step(DT,{});assert(!airborne(p)||g.dead);const x=p.x;if(!g.dead){for(let i=0;i<60;i++)g.step(DT,{forward:1,cameraYaw:Math.PI/2});assert(Math.abs(p.x-x)>.8)}}
// --- ramps: a clean run lands upright and pays once ---------------------------------------------------------
for(const r of RAMPS){const g=fresh(),p=g.player,v=g.vehicles.find(v=>v.id==='car0');v.model='coupe';v.active=true;for(const o of g.vehicles)if(o!==v)Object.assign(o,{active:false,x:-1000,z:-1000});g.trafficManager.setPopulation=()=>{};g.street.parked.step=()=>{};for(const o of g.vehicles)if(o.id==='bike0')o.occupied=false;Object.assign(p,{vehicle:'car0',x:r.x-Math.sin(r.yaw)*34,z:r.z-Math.cos(r.yaw)*34,yaw:r.yaw,speed:26});g.syncVehicle();const cash=p.money;let top=0,feat=0;for(let i=0;i<220;i++){g.step(DT,{forward:p.speed<26?1:0});top=Math.max(top,p.height);feat+=g.drain().filter(e=>e.type==='feat').length}assert(top>1.8,r.id+' height '+top.toFixed(2));assert.equal(p.height,0);assert(feat>=1&&p.money>cash,r.id+' pays');assert(g.street.extras.jumps.has(r.id));assert.equal(new Set(JSON.parse(g.serialize()).street.extras.jumps).size,1)}
// --- a speed camera flashes once per pass ----------------------------------------------------------------------
{const g=fresh(),p=g.player,t=TRAPS[0],v=g.vehicles.find(v=>v.id==='car0');v.model='coupe';for(const o of g.vehicles)if(o!==v)Object.assign(o,{active:false,x:-1000,z:-1000});g.trafficManager.setPopulation=()=>{};g.street.parked.step=()=>{};const lane=t.z-6;Object.assign(p,{vehicle:'car0',x:t.x+40,z:lane,yaw:t.yaw,speed:26});g.syncVehicle();let n=0;for(let i=0;i<150;i++){g.step(DT,{forward:1});n+=g.drain().filter(e=>e.type==='trap').length}assert.equal(n,1);assert(g.street.extras.traps[t.id]>60)}
// --- sun cakes are kept in the save -------------------------------------------------------------------------------
{const g=fresh();g.activeVehicle().occupied=false;const c=g.street.extras.cakes[3];Object.assign(g.player,{vehicle:null,x:c.x,z:c.z});g.step(DT,{});assert(g.street.extras.got.has(c.id));const h=fresh(g.serialize());assert(h.street.extras.got.has(c.id))}
// --- boarding: controls rest while the door is open, then work ----------------------------------------------------------
{const g=fresh(),p=g.player;g.animate=true;const v=g.activeVehicle();assert(g.switchVehicle());assert.equal(g.boarding.kind,'out');assert(!g.switchVehicle(),'no second swap during the first');for(let i=0;i<110;i++)g.step(DT,{});assert(!g.boarding);assert(g.switchVehicle());assert.equal(g.boarding.kind,'in');const x=p.x,z=p.z;for(let i=0;i<20;i++)g.step(DT,{forward:1});assert(Math.hypot(p.x-x,p.z-z)<.01);for(let i=0;i<260;i++)g.step(DT,{forward:1});assert(Math.hypot(p.x-x,p.z-z)>1)}
console.log('PASS: open map, street life, parked cars, thrown bodies, bails, 10 ramps, speed camera, sun cakes and boarding');
