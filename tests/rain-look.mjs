// Rain at night: tail lamps on wet ground follow the car, its brakes and the wet, stay on the car's own road and never come through a wall;
// the worn tracks know their lane; and one switch brings back the light of V9.4 number for number.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/three.module.js';
import {fresh,boxes} from './street-missions.mjs';
import {LEVELS} from './fixtures/open.mjs';
import {Streaks} from '../dist/art/Streaks.mjs';
import {Atmosphere} from '../dist/art/Atmosphere.mjs';
import {LOOK} from '../dist/art/Rain.mjs';
import {visibleLine} from '../dist/core.mjs';
const text=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
// ---- 1. Reflections on the low setting ----
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,16/9,.1,900),M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3(),C=new T.Color();
const spots=s=>Array.from({length:s.mesh.count},(_,i)=>{s.mesh.getMatrixAt(i,M);M.decompose(P,Q,S);s.mesh.getColorAt(i,C);return{x:P.x,y:P.y,z:P.z,long:S.z,red:C.r,blue:C.b}});
function setup({x,z,yaw=-Math.PI/2,deck=0,h=0}){const g=fresh(null,4),p=g.player;for(const v of g.vehicles)Object.assign(v,{active:false,x:-1000,z:-1000});const v=g.vehicles.find(v=>v.id==='car0');Object.assign(v,{active:true,type:'car',model:'sedan',x,z,yaw,deck,h,hp:100,burnt:false,occupied:true,speed:9});Object.assign(p,{x,z,yaw,vehicle:'car0',speed:9,deck,height:h});camera.position.set(x-Math.sin(yaw)*8,2.9+deck,z-Math.cos(yaw)*8);camera.lookAt(x,1+deck,z);camera.updateMatrixWorld();return{g,p,v,s:new Streaks(scene,g)}}
{const at=LEVELS.street,{g,p,s}=setup(at);s.update(camera,[],{wet:1,night:1});let a=spots(s);assert.equal(a.length,2,'two tail lamps, '+a.length+' streaks');
 for(const q of a){const behind=(q.x-p.x)*Math.sin(p.yaw)+(q.z-p.z)*Math.cos(p.yaw);assert(behind<-2.1&&behind>-8,'lies '+behind.toFixed(1)+' m along the car');assert(q.y>0&&q.y<.1,'floats at '+q.y);assert(q.red>q.blue*3,'is not red')}
 const gap=Math.hypot(a[0].x-a[1].x,a[0].z-a[1].z);assert(gap>.7&&gap<1.6);const rolling=a[0].red;p.speed=6;g.clock+=.3;s.update(camera,[],{wet:1,night:1});assert(spots(s)[0].red>rolling*1.4,'braking does not show');
 p.x-=5;g.vehicles.find(v=>v.id==='car0').x-=5;camera.position.x-=5;camera.updateMatrixWorld();g.clock+=.3;s.update(camera,[],{wet:1,night:1});assert(Math.abs(spots(s)[0].x-(a[0].x-5))<.2,'does not follow the car');
 s.update(camera,[],{wet:.4,night:1});assert(Math.abs(s.mesh.material.uniforms.amount.value-.4)<1e-6);for(const o of[{wet:0,night:1},{wet:1,night:1,on:false}]){s.update(camera,[],o);assert(!s.mesh.visible&&s.mesh.count===0)}
 const lamps=Array.from({length:60},(_,i)=>({x:at.x-20-i,z:at.z+(i%2?8:-8),y:7.7,color:'#ffdd9a'}));for(const v of g.vehicles)if(v.traffic)Object.assign(v,{active:true,type:'car',model:'sedan',x:at.x-25-g.vehicles.indexOf(v)*2,z:at.z,yaw:-Math.PI/2,deck:0,speed:5});g.clock+=1;s.update(camera,lamps,{wet:1,night:1});assert(s.mesh.count<=30&&s.mesh.count>4,'draws '+s.mesh.count);
 s.update(camera,lamps,{wet:1,night:1,rear:true});assert(spots(s).every(q=>q.red>q.blue*3),'above the low setting only tail lamps are added');console.log('PASS tail lamps on wet ground: behind the car, on the ground, brighter under braking, gone when dry, at most 30')}
{const D=LEVELS.deck,{p,s,g}=setup({x:D.top.x,z:D.top.z,yaw:D.top.yaw??0,deck:D.y,h:D.y});s.update(camera,[],{wet:1,night:1});for(const q of spots(s))assert(Math.abs(q.y-D.y)<.2,'on a raised road the light lies at '+q.y.toFixed(1)+' instead of '+D.y);
 // Under the road it lies on the ground, on the road on the road, and never in the air between.
 const q={x:D.top.x,z:D.top.z};assert.equal(s.lies('t1',q.x,q.z,D.y/2,q),false,'light hangs between the levels');assert.equal(s.lies('t2',q.x,q.z,D.y,q),true);console.log('PASS raised roads: light stays on the level of the lamp')}
{const{a,b}=LEVELS.wall,{s}=setup(LEVELS.street);assert(!visibleLine(a,b,boxes),'fixture has no wall');assert.equal(s.lies('w',b.x,b.z,0,a),false,'light comes through a wall');const w=boxes.water;let sea=null;for(let x=-4700;x>-5400&&!sea;x-=20)if(w?.(x,-100))sea={x,z:-100};assert(sea);assert.equal(s.lies('s',sea.x,sea.z,0,sea),false,'light lies on the sea like on asphalt');console.log('PASS walls and water stop it')}
// ---- 2. The switch ----
const materials=new Map([['x:glass',new T.MeshStandardMaterial({envMapIntensity:1.3})],['y:model:paint',new T.MeshStandardMaterial({envMapIntensity:.9})],['z:glow',new T.MeshStandardMaterial({emissive:'#ffffff'})]]);
function air(look,{time,weather}){LOOK.on.value=look;const sc={fog:{color:new T.Color(),density:0},background:null},r={capabilities:null,toneMappingExposure:0},e={sun:new T.DirectionalLight(),hemi:new T.HemisphereLight(),rain:{},lights:[]},sky={skyMaterial:new T.ShaderMaterial({uniforms:{top:{value:new T.Color()},mid:{value:new T.Color()},low:{value:new T.Color()},night:{value:1}}})};
 const A=new Atmosphere(sc,r,e,sky,{materials,roadMaterial:new T.MeshStandardMaterial(),signMaterial:new T.MeshStandardMaterial()}),g={time,weather,clock:3};A.update(g,{x:0,z:0,height:0},0);const u=sky.skyMaterial.uniforms;return{fog:sc.fog.color.getHex(),haze:sc.fog.density,exposure:r.toneMappingExposure,low:u.low.value.getHex(),mid:u.mid.value.getHex(),hemi:e.hemi.color.getHex(),power:e.hemi.intensity,glass:materials.get('x:glass').envMapIntensity,paint:materials.get('y:model:paint').envMapIntensity}}
{const wet={time:21.6,weather:'rain'},a=air(1,wet),b=air(0,wet);assert(a.haze>b.haze*1.3,'no more haze in the distance');assert(a.glass>b.glass*1.3&&a.paint>b.paint*1.3,'glass and paint do not answer the rain');assert(Math.abs(b.haze-.0034)<1e-9&&b.glass===1.3&&b.paint===.9);const f=new T.Color(a.fog),l=.2126*f.r+.7152*f.g+.0722*f.b,o=new T.Color(b.fog);assert(l>o.g,'distance is as black as before');assert(l<.12,'distance is washed out');assert(f.b>f.r&&f.b<f.r*2.4,'distance is not a cool grey');
 for(const c of[{time:13,weather:'clear'},{time:21.6,weather:'clear'},{time:17.5,weather:'clear'}])assert.deepEqual(air(1,c),air(0,c),'clear weather changed at '+c.time);LOOK.on.value=1;console.log('PASS the switch gives back the light of V9.4, and clear weather is the same either way')}
{const main=text('main.mjs'),html=text('index.html');assert(html.includes('id="rainSetting"')&&main.includes("$('rainSetting').onclick")&&main.includes('rain:!!LOOK.on.value')&&main.includes('settings.rain===false?0:1'));console.log('PASS the setting has its button and is remembered')}
// ---- 3. Worn tracks ----
{const{Strips}=await import('../dist/world/WestRoads.mjs');if(Strips){const s=new Strips(),g=new T.Group();s.quad([0,0,0],[0,0,10],[5,0,10],[5,0,0],[0,-5,5]);s.finish(g,new T.MeshBasicMaterial());const L=g.children[0].geometry.getAttribute('lane');assert(L&&L.count===g.children[0].geometry.getAttribute('position').count)}for(const f of['world/WestRoads.mjs','world/StationRoads.mjs','world/Decks.mjs'])assert(text(f).includes("setAttribute('lane'"),f);console.log('PASS road pieces know where across the lane they lie')}
process.exit(0);
