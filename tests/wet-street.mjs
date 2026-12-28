// V9.7, pictures only: paving answers the rain and dries again, light on wet ground runs towards the eye, the made-up street that
// paint mirrors is always the same and is freed, small things on the houses thin out with distance and stand in nobody's way,
// and a raised road is closed from below.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/three.module.js';
import {fresh} from './street-missions.mjs';
import {LEVELS} from './fixtures/open.mjs';
import {Atmosphere} from '../dist/art/Atmosphere.mjs';
import {worldSurface} from '../dist/art/Surfaces.mjs';
import {Streaks} from '../dist/art/Streaks.mjs';
import {LOOK} from '../dist/art/Rain.mjs';
import {City,cityPixels,mirrors} from '../dist/art/City.mjs';
import {dressHouse,openSide,wireGeometry} from '../dist/world/StreetDress.mjs';
import {paintDeck} from '../dist/world/Decks.mjs';
const text=f=>fs.readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
// ---- 1. Paving, wet and dry ----
const compile=o=>{const m=worldSurface(new T.MeshStandardMaterial(),null,{scale:1/2.4,...o}),s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(s);return{m,s}};
{const p=compile({pave:6}),r=compile({road:true}),w=compile({}),f=compile({floor:true});
 assert.equal(p.s.uniforms.artPave,LOOK.pave,'paving does not listen to the rain');assert(p.s.fragmentShader.includes('aN.y>.6')&&/lookOn>\.5&&aN\.y>\.6\)\{/.test(p.s.fragmentShader),'walls of the same stone would get wet as well');
 assert(!/attribute vec2 lane/.test(p.s.vertexShader)&&/attribute vec2 lane/.test(r.s.vertexShader),'only roads have lanes');assert(!w.s.uniforms.artPave&&!r.s.uniforms.artPave);
 assert(p.s.fragmentShader.includes('gl_FragColor.a=.8')&&f.s.fragmentShader.includes('gl_FragColor.a=.5')&&!r.s.fragmentShader.includes('gl_FragColor.a='),'the reflection cannot tell the kinds of ground apart');
 assert.equal(new Set([p,r,w,f].map(q=>q.m.customProgramCacheKey())).size,4,'two of them would share one shader');console.log('PASS paving, road, floor and wall are four different surfaces')}
function sky(){const sc={fog:{color:new T.Color(),density:0},background:null},r={capabilities:null,toneMappingExposure:0},e={sun:new T.DirectionalLight(),hemi:new T.HemisphereLight(),rain:{},lights:[]},s={skyMaterial:new T.ShaderMaterial({uniforms:{top:{value:new T.Color()},mid:{value:new T.Color()},low:{value:new T.Color()},night:{value:1}}})};return new Atmosphere(sc,r,e,s,{materials:new Map(),roadMaterial:new T.MeshStandardMaterial(),signMaterial:new T.MeshStandardMaterial()})}
{const A=sky(),g={time:22,weather:'rain',clock:3},p={x:0,z:0,height:0};LOOK.on.value=1;A.update(g,p,0);assert.equal(LOOK.pave.value,1);assert.equal(LOOK.bead.value,1);assert(LOOK.soft.value>.9);
 g.weather='clear';let last=1,half=0;for(let t=0;t<200;t++){A.update(g,p,.5);assert(LOOK.pave.value<=last+1e-9,'gets wetter after the rain');assert(last-LOOK.pave.value<.05,'dries in a jump');last=LOOK.pave.value;if(last>.4&&last<.6)half++}assert.equal(last,0,'never dries');assert.equal(LOOK.bead.value,0);assert(half>10);
 g.weather='rain';A.settle(g);A.update(g,p,0);assert.equal(LOOK.pave.value,1);LOOK.on.value=0;A.update(g,p,0);assert.equal(LOOK.pave.value,0,'the old light has wet paving');assert.equal(LOOK.bead.value,0);assert.equal(LOOK.soft.value,0);LOOK.on.value=1;
 g.weather='clear';g.time=13;A.settle(g);A.update(g,p,0);assert.equal(LOOK.pave.value,0);assert(LOOK.soft.value<1e-6,'a clear day is changed');console.log('PASS paving gets wet, dries without a jump, and stays as it was in the old light and on a clear day')}
// ---- 2. Light on the ground ----
{const g=fresh(null,4),p=g.player,at=LEVELS.street,yaw=-Math.PI/2,cam=new T.PerspectiveCamera(60,16/9,.1,900),s=new Streaks(new T.Scene(),g);for(const v of g.vehicles)Object.assign(v,{active:false,x:-1000,z:-1000});const v=g.vehicles.find(v=>v.id==='car0');
 Object.assign(v,{active:true,type:'car',model:'sedan',x:at.x,z:at.z,yaw,deck:0,h:0,hp:100,burnt:false,occupied:true,speed:9});Object.assign(p,{x:at.x,z:at.z,yaw,vehicle:'car0',speed:9,deck:0,height:0});
 const look=()=>{cam.position.set(p.x+8,2.9,p.z);cam.lookAt(p.x,1,p.z);cam.updateMatrixWorld();s.update(cam,[],{wet:1,night:1});const M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Quaternion(),S=new T.Vector3();return Array.from({length:s.mesh.count},(_,i)=>{s.mesh.getMatrixAt(i,M);M.decompose(P,Q,S);const f=new T.Vector3(0,0,1).applyQuaternion(Q);return{x:P.x,z:P.z,far:{x:P.x+f.x*S.z/2,z:P.z+f.z*S.z/2},near:{x:P.x-f.x*S.z/2,z:P.z-f.z*S.z/2},long:S.z}})};
 const a=look();assert.equal(a.length,2);for(const q of a){const d=e=>Math.hypot(e.x-cam.position.x,e.z-cam.position.z);assert(d(q.near)<d(q.far),'runs away from the eye');const eye=2.9/(2.9+.78)*(8-2.15);assert(d(q.near)<eye-1&&d(q.far)>eye&&d(q.far)-eye<eye-d(q.near),'does not start under the lamp')}
 // Ten small steps through a turn: the strips move as smoothly as the car.
 let was=a;for(let i=0;i<10;i++){p.yaw+=.02;v.yaw=p.yaw;p.x-=.15;v.x=p.x;g.clock+=1/60;const b=look();assert.equal(b.length,2,'one goes out in a turn');for(const q of b){const j=Math.min(...was.map(o=>Math.hypot(q.x-o.x,q.z-o.z)));assert(j<.35,'jumps by '+j.toFixed(2))};was=b}
 // A screen faster than the game draws several pictures of one step; the brake light must not go out in between.
 {const red=()=>{const C=new T.Color();s.mesh.getColorAt(0,C);return C.r};p.speed=9;g.clock+=1/60;look();const calm=red();p.speed=8.8;g.clock+=1/60;look();const hot=red();assert(hot>calm*1.8,'braking does not show');look();look();assert.equal(red(),hot,'flickers on a fast screen');p.speed=8.8;g.clock+=1/60;look();assert(red()<hot*.6,'stays on')}
 const f=s.mesh.material.fragmentShader;assert(f.includes('wetGround(w)')&&s.mesh.material.blendDstAlpha===T.OneFactor);s.update(cam,[],{wet:0,night:1});assert.equal(s.mesh.count,0);console.log('PASS light on wet ground starts under the lamp, runs to the eye, follows a turn without a jump and goes out when dry')}
// ---- 3. What paint mirrors ----
{const a=cityPixels(),b=cityPixels();assert.deepEqual(a.data,b.data,'differs from start to start');let open=0,lit=0,wall=0;for(let i=3;i<a.data.length;i+=4)a.data[i]===0?open++:a.data[i]>128?lit++:wall++;const n=a.data.length/4;assert(open/n>.2&&open/n<.7,"sky "+open/n);assert(lit/n>.02&&lit/n<.25,'lit '+lit/n);
 assert(mirrors('#ffffffmodel:paint')&&mirrors('#1d2c33tint')&&!mirrors('#ada999stone')&&!mirrors('#aabrick'));let freed=0,made=0;const A=sky();A.pmrem={fromScene(){made++;return{texture:new T.Texture(),dispose(){freed++}}}};A.city=new City(new T.ShaderMaterial());A.road=new T.Color();const paint=new T.MeshPhysicalMaterial({envMapIntensity:1.15});A.assets.materials.set('#8f2f36model:paint',paint);const k={low:new T.Color(),mid:new T.Color(),hg:new T.Color()};
 for(let i=0;i<5;i++)A.mirror(1,1,1,k);assert.equal(made,5);assert.equal(freed,4,'old reflections pile up');assert.equal(paint.envMap,A.cityRT.texture);const late=new T.MeshPhysicalMaterial();A.assets.materials.set('#000000model:paint',late);A.shine(.6);assert.equal(late.envMap,A.cityRT.texture,'a car that comes later mirrors nothing');A.shine(.6);A.shine(.6);assert(Math.abs(paint.envMapIntensity-1.15*.6*1.15)<1e-9,'grows from frame to frame');
 A.mirror(1,0,0,k);assert.equal(freed,5);assert.equal(paint.envMap,null,'a clear day is changed');console.log('PASS the mirrored street is always the same, reaches late cars, and leaves nothing behind')}
// ---- 4. Small things on the houses ----
{const box=[],b={assets:{art:{},geometries:{wire:1}},box:(x,y,z,w,h,d,c,kind)=>box.push({x,y,z,w,h,d,kind}),part:(g,x,y,z)=>box.push({g,x,y,z,w:0,h:0,d:0})},v={id:7,x:0,z:0,w:12,d:14,h:15,facing:0,sign:'書局'},f={nx:0,nz:1,width:12,depth:14},a={height:3.6},count=[0,1,2].map(l=>{box.length=0;dressHouse(b,v,l,f,a,[v]);return box.length});
 assert(count[0]>30&&count[0]<160,'close by '+count[0]);assert(count[1]>0&&count[1]<count[0]/3,'further off '+count[1]);assert.equal(count[2],0);box.length=0;dressHouse(b,v,0,f,a,[v]);
 for(const q of box){if(q.g){assert(q.y>a.height);continue}const out=Math.abs(q.x)+q.w/2-6,low=q.y-q.h/2;assert(low>2.2||out<.17,'in the way at '+low.toFixed(1)+' m, '+out.toFixed(2)+' m out');assert(q.z+q.d/2<6,'reaches under the arcade')}
 const next={x:12.2,z:0,w:12,d:14};assert(!openSide(v,1,f,[v,next])&&openSide(v,-1,f,[v,next]));box.length=0;dressHouse(b,v,0,f,a,[v,next]);assert(box.every(q=>q.g||q.x<0),'hangs between two houses');const w=wireGeometry(T);assert(w.index.count/3<=48);console.log('PASS dress of a house: '+count.join(', ')+' pieces by distance, above head height or flat on the wall, none between two houses')}
// ---- 5. A raised road from below ----
{const S=Array.from({length:4},(_,i)=>({x:0,y:8,z:i*10,ux:0,uz:1,s:i*10+50})),made=[],group={add:m=>made.push(m)},r={width:18,length:400,raised:true,s:[0,400],y:[8,8],points:[{x:9e5,z:0},{x:9e5,z:400}]};paintDeck({roadMaterial:new T.MeshBasicMaterial(),material:c=>new T.MeshBasicMaterial({color:c})},{r,S,a:0,b:3},group,{box(){}});
 const rc=new T.Raycaster(),hit=(o,d)=>{rc.set(new T.Vector3(...o),new T.Vector3(...d));return rc.intersectObjects(made,false)[0]};for(const m of made)m.updateMatrixWorld();
 for(const x of[0,3,-5,7,-8.5,8.5]){const h=hit([x,1.5,15],[0,1,0]);assert(h&&h.point.y<8,'one sees through it at '+x)}for(const s of[-1,1]){assert(hit([0,8.5,15],[s,0,0])?.point.x*s<9.4,'no parapet from the road');assert(hit([s*14,8,15],[-s,0,0])?.point.x*s>9.3,'no parapet from the street')}console.log('PASS a raised road is closed from below and its parapets stand on both sides')}
// ---- 6. Offline ----
{const sw=text('sw.js');for(const f of['art/City.mjs','world/StreetDress.mjs'])assert(sw.includes(f),f+' is missing offline');for(const f of['art/City.mjs','world/StreetDress.mjs','art/Rain.mjs','art/Post.mjs','art/Streaks.mjs'])assert(!/https?:|\.(png|jpe?g|webp|glb)/i.test(text(f)),f+' fetches something');console.log('PASS new files are kept for offline use and fetch nothing')}
process.exit(0);
