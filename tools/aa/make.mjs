// Ordinary saves only. No training flags or special handling in the game loop.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fresh,layout} from '../../tests/street-missions.mjs';
import {seat} from '../../tests/air-fire.mjs';
import {MODELS} from '../../dist/street/Models.mjs';
const saves={};
for(const m of ['tank','lynx','flyfish','heli','kite','jet','whale']){
 const g=fresh(null,71,{buildings:layout.buildings}),p=g.player;
 if(m==='tank'||m==='lynx'||m==='flyfish'){
  const R=g.street.rides;
  for(const o of g.vehicles)o.occupied=false;
  p.vehicle=null;p.money=200000;
  assert(R.buy(m));R.out=0;
  Object.assign(p,{vehicle:'mine0',x:-3180,z:-700,px:-3180,pz:-700,yaw:0,pyaw:0,height:0,deck:0,speed:0});
  Object.assign(R.v,{type:'car',model:m,color:R.list[0].color,long:MODELS[m].long,hp:100,x:p.x,z:p.z,px:p.x,pz:p.z,yaw:0,pyaw:0,h:0,deck:0,speed:0,active:true,occupied:true,owned:true,n:1});
  g.syncVehicle();
 }else if(m==='whale')seat(g,m);
 else if(m==='heli')seat(g,m,{h:48});
 else seat(g,m,{x:-3000,z:-400,h:125},{speed:70,throttle:.55});
 p.money=250;p.inv=0;g.lastSafe=null;g.time=14;g.setWeather?.('clear');g.street.setHeat(3);
 const raw=g.serialize(),a=fresh(raw,73,{buildings:layout.buildings});
 assert.equal(a.activeVehicle()?.model,m);
 assert.equal(a.specialActors.alert.level,3);
 assert(a.player.inv<100);
 for(let i=0;i<385;i++)a.step(1/60,{});
 assert(a.street.chopper.active,m+' helicopter missing');
 assert.equal(a.activeVehicle()?.model,m);
 // Four and five stars are the same save with more of the city's attention on it (range.html).
 for(const stars of [4,5]){const s=JSON.parse(raw);s.wanted=stars;s.response.heat=stars*30-2;const b=fresh(JSON.stringify(s),73,{buildings:layout.buildings});assert.equal(b.specialActors.alert.level,stars,m+' '+stars)}
 console.log('PASS',m,'loaded and helicopter arrived');
 saves[m]=JSON.parse(raw)
}
const template=fs.readFileSync(new URL('range.html',import.meta.url),'utf8');
fs.writeFileSync(new URL('index.html',import.meta.url),template.replace('/*SAVES*/{}',()=>JSON.stringify(saves).replace(/</g,'\\u003c')));
process.exit(0)
