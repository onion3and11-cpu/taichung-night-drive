import assert from 'node:assert/strict';
import * as T from '../dist/three.module.js';
import {Game} from '../dist/simulation.mjs';
import {inputKey} from '../dist/core/InputManager.mjs';
import {joystickAxes} from '../dist/controls.mjs';
const boxes=Object.assign([],{bounds:{minX:-1000,maxX:1000,minZ:-1000,maxZ:1000}});
for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2])for(const type of ['foot','bike','car'])for(const sign of [-1,1]){
 const g=new Game(boxes);g.entities=[];g.spawn=g.policeSpawn=Infinity;g.vehicles=type==='foot'?[]:[{id:'test',type,x:0,z:0,yaw,speed:5,hp:100,owned:true,occupied:true}];Object.assign(g.player,{x:0,z:0,yaw,speed:type==='foot'?0:5,vehicle:type==='foot'?null:'test'});
 const c=new T.PerspectiveCamera(56,16/9,.1,100);c.position.set(-Math.sin(yaw)*10,4,-Math.cos(yaw)*10);c.lookAt(0,1,0);c.updateMatrixWorld();const origin=new T.Vector3(0,1,0).project(c);
 assert.equal(inputKey({code:sign>0?'KeyD':'KeyA',key:'Unidentified'}),sign>0?'d':'a');
 for(let i=0;i<30;i++)g.step(1/60,{forward:type==='foot'?0:1,turn:joystickAxes(sign*48,0).turn,cameraYaw:yaw});
 const projected=new T.Vector3(g.player.x,1,g.player.z).project(c);assert((projected.x-origin.x)*sign>0.005,`${type} yaw ${yaw}: A/D inverted on screen`);
}
console.log('PASS camera-projected A/D and touch directions in walking, bike and car modes at four headings.');
