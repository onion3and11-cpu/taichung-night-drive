// Writes the starting points of the ten-minute playtest (stops.json): node tools/playtest/make.mjs
// Each is an ordinary save made by the game itself, put where the route begins. No shortcut goes into the game.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh,layout} from '../../tests/street-missions.mjs';
import {fits} from '../../dist/core.mjs';
import {FLEET,LOTS} from '../../dist/data/depots.mjs';
import {VENUES} from '../../dist/data/venues.mjs';
import {WORKSHOPS} from '../../dist/data/workshops.mjs';
import {MODELS} from '../../dist/street/Models.mjs';
const start=(seed=98)=>{const g=fresh(null,seed,{buildings:layout.buildings});g.player.money=20000;for(const v of g.vehicles)v.occupied=false;g.player.vehicle=null;g.lastSafe=null;return g};
const stand=(g,x,z,yaw)=>Object.assign(g.player,{x,z,px:x,pz:z,yaw,pyaw:yaw,speed:0,height:0,ph:0,deck:0,vehicle:null});
// One's own car from the garage, driver in the seat.
const drive=(g,model,x,z,yaw,hp)=>{const p=g.player,R=g.street.rides,cash=p.money;p.money=1e6;assert(R.buy(model));p.money=cash;const q=R.list[0],m=MODELS[model];R.out=0;Object.assign(R.v,{type:m.type,model,color:q.color,long:m.long,hp,x,z,px:x,pz:z,yaw,pyaw:yaw,h:0,deck:0,speed:0,active:true,occupied:true,owned:true,n:1});assert(fits(x,z,yaw,m.type,g.boxes,m.long||.43,0),model+' does not fit at '+x+','+z);stand(g,x,z,yaw);p.vehicle='mine0';g.syncVehicle()};
const out=[],keep=(id,name,note,time,g)=>{g.time=time;g.setWeather?.('clear');const raw=g.serialize(),a=fresh(raw,3,{buildings:layout.buildings}),p=a.player;assert.equal(p.vehicle,g.player.vehicle,id+': the seat');assert(Math.hypot(p.x-g.player.x,p.z-g.player.z)<1&&Math.abs(p.height-g.player.height)<.5,id+': the place');out.push({id,name,note,raw})};
{const g=start();drive(g,'sedan',23,140,0,34);keep('garage','一、受損車到改裝廠','坐在車況 34% 的老街房車裡，停在臺中車站旁。身上有 NT$20,000。',21,g)}
{const g=start();drive(g,'comet',-300,98.1,-Math.PI/2,100);keep('boulevard','二、臺灣大道、高架與跳台','坐在流星超跑裡，車頭朝西，前面四十公尺就是上高架的匝道。',16,g)}
{const g=start(),v=VENUES.find(v=>v.id==='gmus');stand(g,v.x+14,v.z+4,-Math.PI/2);assert(fits(g.player.x,g.player.z,0,'foot',g.boxes),'museum');keep('museum','三之一、國立臺灣美術館','站在草悟道南邊的美術館門口。',15,g)}
{const g=start(),v=VENUES.find(v=>v.id==='tmus');stand(g,v.x-14,v.z+4,Math.PI/2);assert(fits(g.player.x,g.player.z,0,'foot',g.boxes),'second museum');keep('museum2','三之二、臺中市立美術館','站在惠來路北端的美術館門口。',21,g)}
{const g=start(),lots=LOTS.flatMap(l=>l.slots),near=q=>Math.hypot(q.x+3150,q.z+843),f=lots.filter(q=>q.model==='lynx').sort((a,b)=>near(a)-near(b))[0];let at=null;for(let k=0;k<24&&!at;k++){const a=k/24*6.283,q={x:f.x+Math.sin(a)*3.4,z:f.z+Math.cos(a)*3.4};if(fits(q.x,q.z,0,'foot',g.boxes)&&!lots.some(v=>v!==f&&Math.hypot(v.x-q.x,v.z-q.z)<3.4))at=q}assert(at);stand(g,at.x,at.z,Math.atan2(f.x-at.x,f.z-at.z));keep('chopper','四之一、清泉崗的裝甲車與警用直升機','站在石虎裝甲車旁邊。按 F 開走會有四星，三星以上就有直升機。',14,g)}
{const g=start(),f=FLEET.find(f=>f.id==='air68')||FLEET.find(f=>f.model==='kite'),v=g.vehicles.find(v=>v.id===f.id);stand(g,f.x,f.z,f.yaw);v.occupied=true;g.player.vehicle=v.id;g.syncVehicle();keep('takeoff','四之二、黑鳶起飛','坐在停好的黑鳶戰鬥機裡。按住 W 直直加速。',10,g)}
{const g=start(),f=FLEET.find(f=>f.model==='kite'),v=g.vehicles.find(v=>v.id===f.id),p=g.player;Object.assign(v,{x:-3000,z:-400,px:-3000,pz:-400,yaw:0,pyaw:0,h:160,ph:160,speed:70,throttle:.6,occupied:true,moved:true,hp:63});Object.assign(p,{x:-3000,z:-400,px:-3000,pz:-400,yaw:0,pyaw:0,height:160,ph:160,deck:0,speed:70,vy:0,vehicle:v.id});keep('airborne','四之三、空中讀回','已經在 160 公尺高的黑鳶裡，車況 63%。',17,g)}
fs.writeFileSync(new URL('./stops.json',import.meta.url),JSON.stringify(out,null,1));console.log(out.map(s=>s.id+' '+s.raw.length).join('\n'));console.log(WORKSHOPS.length+' workshops');process.exit(0);
