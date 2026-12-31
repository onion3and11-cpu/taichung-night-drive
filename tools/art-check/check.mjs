// Runs inside the page made by serve.mjs. Puts one place on the screen the same way every time, and can time it.
import {SCENES,SEED} from './scenes.mjs';
const q=new URLSearchParams(location.search),id=q.get('view'),S=SCENES[id],now=performance.now.bind(performance);
const M=await import(document.querySelector('script[type=module][src^="main.mjs"]').src),{game:g,world,renderer:R,cameraControl:cam,post}=M;
// The title screen would go on drawing meanwhile.
M.loop.stop();
const wait=ms=>new Promise(r=>setTimeout(r,ms));while(document.getElementById('start').disabled)await wait(50);await document.fonts?.ready;await wait(+(q.get('settle')||1500));
document.getElementById('start').click();M.loop.stop();M.adaptive.enabled=false;if(q.get('hud')!=='1')document.body.insertAdjacentHTML('beforeend','<style>body>*:not(#world):not(#checkPanel):not(script){visibility:hidden!important}#world{visibility:visible!important}</style>');
// Every pass of a frame is counted, not only the last one.
const info=R.info,rr=R.render.bind(R);info.reset=()=>{};let mute=false;const main=M.debug.scene;R.render=(s,c)=>{if(mute&&(s===main||s===post.scene))return;rr(s,c)};
const gl=R.getContext(),px=new Uint8Array(4),finish=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);
const zero=()=>{info.render.calls=info.render.triangles=info.render.points=info.render.lines=0};
export const state={input:{},frame:0};
function step(){for(const e of[g.player,...g.vehicles,...g.entities]){e.px=e.x;e.pz=e.z;e.pyaw=e.yaw;e.ph=e.height||0}if(S.time!==undefined)g.time=S.time;g.step(1/60,{forward:0,turn:0,...state.input});g.time=S.time;for(const e of g.drain())if(e.type==='recover')cam.reset(g.player);state.frame++}
export function draw(quiet=false,dt=1/60,paused=false){mute=quiet;M.loop.paused=paused;M.loop.render(dt,1);mute=false;finish()}
function place(){const p=g.player,r=S.ride,at=S.place,run=S.run;window.__seed(SEED);for(const v of g.vehicles)v.occupied=false;const v=g.vehicles.find(v=>v.id===r.id);
 // Start as far back as it will roll and brake, so that it ends at the place.
 const drift=S.back??0,x=at.x-Math.sin(at.yaw)*drift,z=at.z-Math.cos(at.yaw)*drift;Object.assign(v,{type:r.type,model:r.model,color:r.color,x,z,px:x,pz:z,yaw:at.yaw,pyaw:at.yaw,h:0,deck:0,hp:100,active:true,occupied:true,owned:true,burnt:false,knock:null,speed:run.speed,steer:0,slip:0});
 Object.assign(p,{vehicle:v.id,x,z,px:x,pz:z,yaw:at.yaw,pyaw:at.yaw,height:0,ph:0,deck:0,speed:run.speed,vy:0,fly:null,roof:false,hp:100,inv:9e9});g.boarding=null;g.lastSafe=null;g.trail=[];g.time=S.time;g.setWeather(S.weather);M.atmosphere.settle(g);
 for(let i=0;i<60;i++)world.update({x:at.x,z:at.z},1,g.clock,true);cam.distance=S.camera.distance;cam.reset(p);Object.assign(cam,{yaw:S.camera.yaw,pitch:S.camera.pitch,lastLook:9e9});return v}
// The browser frees what a picture used only between tasks; without a pause a machine with little memory runs out of it.
const rest=()=>{globalThis.gc?.();return wait(4)};
export async function setup(){
 // One dry run finds how far it rolls; the second one ends exactly there.
 for(let pass=0;pass<2;pass++){place();const go=S.run;for(const k in state.input)delete state.input[k];
  // Let traffic, people and weather come to a natural state while the vehicle is held at the start.
  if(pass===1||!go.speed){const p=g.player,hold={x:p.x,z:p.z,yaw:p.yaw};for(let i=0;i<240;i++){Object.assign(p,{speed:0});step();Object.assign(p,{...hold,px:hold.x,pz:hold.z,speed:0});if(i%4===0)draw(true);if(i%24===23)await rest()}p.speed=go.speed}
  globalThis.gc?.();for(let i=0;i<go.roll;i++){if(go.speed)g.player.speed=go.speed;step();draw(true);if(i%12===11)await rest()}for(let i=0;i<go.brake;i++){state.input.forward=-1;step();draw(true);if(i%12===11)await rest()}
  // Still on the brake for the last few pictures, so that its light is on in them.
  if(go.brake)for(let i=0;i<4;i++){step();if(pass===1){await rest();zero();draw()}}
  if(!go.speed)break;if(pass===0)S.back=(g.player.x-S.place.x)*Math.sin(S.place.yaw)+(g.player.z-S.place.z)*Math.cos(S.place.yaw)}
 if(!S.run.brake){for(let i=0;i<3;i++)draw();await wait(300)}globalThis.gc?.();if(!S.run.brake){zero();draw()}state.one={calls:info.render.calls,triangles:info.render.triangles};return report()}
export function report(){const p=g.player,c=M.camera,sz=R.getDrawingBufferSize({set(x,y){this.x=x;this.y=y;return this},x:0,y:0,multiplyScalar(){return this},floor(){return this}}),d=gl.getExtension('WEBGL_debug_renderer_info');const f=v=>+v.toFixed(3);
 return{view:id,quality:g.quality,frameDraw:state.one,look:q.get('look')==='old'?'原本':'寫實',seed:SEED,frame:state.frame,time:f(g.time),weather:g.weather,rain:f(M.atmosphere.rain),wetness:f(M.atmosphere.wetness),player:{x:f(p.x),z:f(p.z),yaw:f(p.yaw),speed:f(p.speed),model:g.activeVehicle()?.model,color:g.activeVehicle()?.color,braking:state.input.forward<0},camera:{x:f(c.position.x),y:f(c.position.y),z:f(c.position.z),yaw:f(cam.yaw),pitch:f(cam.pitch),distance:cam.distance,fov:f(c.fov)},exposure:f(R.toneMappingExposure),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],pixelRatio:R.getPixelRatio(),traffic:g.vehicles.filter(v=>v.active!==false&&v.traffic).length,people:g.entities.filter(e=>e.active).length,renderer:d?gl.getParameter(d.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)}}
export async function measure(n,warm=30){state.input={};if(S.run.speed)g.player.speed=0;const t=[],calls=[],tris=[];for(let i=0;i<warm+n;i++){if(i%6===5)await rest();zero();const a=now();step();draw();const b=now();if(i>=warm){t.push(b-a);calls.push(info.render.calls);tris.push(info.render.triangles)}}return{t,c:calls,g:tris}}
const mid=(a,k)=>[...a].sort((x,y)=>x-y)[Math.min(a.length-1,Math.floor(a.length*k))];
const sum=(t,calls,tris)=>({frames:t.length,median:+mid(t,.5).toFixed(2),p95:+mid(t,.95).toFixed(2),calls:mid(calls,.5),triangles:mid(tris,.5)});
// On a real screen: at the pace of the screen, the way it is played.
async function live(n){const t=[],calls=[],tris=[];let last=0;state.input={};g.player.speed=0;await new Promise(done=>{const f=a=>{zero();step();mute=false;M.loop.paused=false;M.loop.render(1/60,1);if(last&&state.warm--<0){t.push(a-last);calls.push(info.render.calls);tris.push(info.render.triangles)}last=a;t.length<n?requestAnimationFrame(f):done()};state.warm=60;requestAnimationFrame(f)});return sum(t,calls,tris)}
window.CHECK={M,S,state,step,draw,setup,report,measure,ready:false};await setup();window.CHECK.ready=true;
if(!navigator.webdriver){const box=document.createElement('pre');box.id='checkPanel';box.style.cssText='position:fixed;left:8px;top:8px;z-index:99;margin:0;padding:10px 12px;background:#10181ae6;color:#ffe3a6;font:14px/1.5 monospace;white-space:pre-wrap;max-width:90vw;max-height:90vh;overflow:auto;user-select:text';if(q.has('measure')){document.body.append(box);box.textContent='量測中…';const r=await live(+q.get('measure'));box.textContent=JSON.stringify({...r,fps:+(1000/r.median).toFixed(1),...report(),agent:navigator.userAgent},null,1)}else{const f=()=>{step();M.loop.paused=false;M.loop.render(1/60,1);requestAnimationFrame(f)};state.input={};requestAnimationFrame(f)}}
