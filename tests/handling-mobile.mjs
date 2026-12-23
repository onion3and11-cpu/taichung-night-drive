import assert from 'node:assert/strict';
import {Game,HANDLING} from '../dist/simulation.mjs';
import {joystickAxes,smoothCameraDistance} from '../dist/controls.mjs';
for(const type of ['bike','car']){
 const g=new Game();g.entities=[];g.vehicles=[{id:'test',type,x:0,z:50,yaw:0,speed:0,hp:100,owned:true,occupied:true}];Object.assign(g.player,{x:0,z:50,yaw:0,vehicle:'test'});g.time=12;
 for(let i=0;i<2400;i++){g.player.x=0;g.player.z=50;g.player.yaw=0;g.step(1/60,{forward:1});}
 assert(g.player.speed<=HANDLING[type].max+.001);assert(g.player.speed>HANDLING[type].max-.1);
 console.log(type+': '+(g.player.speed*3.6).toFixed(1)+' km/h');
 let prev=0;const changes=[];for(let i=0;i<30;i++){g.player.x=0;g.player.z=50;g.step(1/60,{forward:1,turn:1});changes.push(Math.abs(g.player.turnRate)-prev);prev=Math.abs(g.player.turnRate);}assert(changes.every(d=>d>=-.0001));assert(Math.max(...changes)<.1,'turn rate snaps');
 const rate=Math.abs(g.player.turnRate);g.step(1/60,{forward:1,turn:0});assert(g.player.turnRate<0&&Math.abs(g.player.turnRate)<rate,'right steering should ease back');
}
assert.deepEqual(joystickAxes(0,0),{x:0,y:0,forward:0,turn:0});assert.equal(joystickAxes(1,1).forward,0);
const diagonal=joystickAxes(100,-100);assert(Math.abs(Math.hypot(diagonal.forward,diagonal.turn)-1)<1e-9);assert(diagonal.turn>0&&diagonal.forward>0,'rightward drag must move or steer right');
let boom=3;for(let i=0;i<60;i++){const next=smoothCameraDistance(boom,10,1/60);assert(next>=boom&&next-boom<.36);boom=next}assert.equal(smoothCameraDistance(10,3,1/60),3);
function lum(hex){const rgb=hex.match(/[0-9a-f]{2}/g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722}
for(const fg of ['fff8e6','d9e5e0','ffe0a3']){const contrast=(lum(fg)+.05)/(lum('102932')+.05);assert(contrast>=4.5);console.log('#'+fg+' on HUD: '+contrast.toFixed(2)+':1')}
console.log('PASS: vehicle speed ceilings, gradual steering, joystick deadzone/normalization, camera release damping, HUD text contrast.');
