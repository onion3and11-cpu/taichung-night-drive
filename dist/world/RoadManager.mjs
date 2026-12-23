import * as T from '../three.module.js';
import {ROAD_DATA,roadPoint} from '../data/roads.mjs';
import {ROAD_GRAPH,signalPhase} from './RoadGraph.mjs';
import {Builder} from './Geometry.mjs';

export function buildRoads(assets){
 const b=new Builder(assets),group=new T.Group(),signals=[],signalPoints={x:{red:[],green:[]},z:{red:[],green:[]}};
 for(const r of ROAD_DATA){
  const x=r.axis==='x'?(r.start+r.end)/2:r.fixed,z=r.axis==='z'?(r.start+r.end)/2:r.fixed,length=r.end-r.start;
  const ground=new T.Mesh(assets.geometries.box,assets.roadMaterial);ground.position.set(x,-.065,z);ground.scale.set(r.axis==='x'?length:r.width,.14,r.axis==='z'?length:r.width);ground.receiveShadow=true;group.add(ground);
  const cuts=ROAD_GRAPH.nodes.filter(n=>n.roads.includes(r.id));
  const nearJunction=t=>cuts.some(n=>Math.abs(n[r.axis]-t)<n.radius+4);
  for(let t=r.start+3;t<r.end-3;t+=5){if(nearJunction(t))continue;const p=roadPoint(r,t);
   for(const side of [-1,1]){const c={...p};c[r.axis==='x'?'z':'x']+=side*(r.width/2+.5);b.box(c.x,.075,c.z,r.axis==='x'?4.9:.85,.15,r.axis==='z'?4.9:.85,'#bbb5a5');c[r.axis==='x'?'z':'x']+=side*r.sidewalk*.5;b.box(c.x,-.01,c.z,r.axis==='x'?5:r.sidewalk,.12,r.axis==='z'?5:r.sidewalk,'#a5a69b');}
   const offsets=r.lanes>=4?[-r.width/4,r.width/4]:[];for(const off of offsets){const q={...p};q[r.axis==='x'?'z':'x']+=off;b.box(q.x,.02,q.z,r.axis==='x'?2.8:.13,.018,r.axis==='z'?2.8:.13,'#d5d5bd')}
   for(const off of [-.16,.16]){const q={...p};q[r.axis==='x'?'z':'x']+=off;b.box(q.x,.023,q.z,r.axis==='x'?4.7:.09,.018,r.axis==='z'?4.7:.09,'#d8b879')}
   if(r.lanes>=4&&Math.floor(t/5)%4===0){b.box(p.x,.14,p.z,r.axis==='x'?3:1,.27,r.axis==='z'?3:1,'#9b9d8a');b.box(p.x,.28,p.z,r.axis==='x'?2.7:.75,.1,r.axis==='z'?2.7:.75,'#687d60')}
  }
  for(let t=r.start+32;t<r.end-30;t+=67){if(nearJunction(t))continue;const p=roadPoint(r,t);for(const side of [-1,1]){const q={...p};q[r.axis==='x'?'z':'x']+=side*r.width*.23;const yaw=r.axis==='x'?(side>0?-Math.PI/2:Math.PI/2):(side>0?0:Math.PI);b.box(q.x,.033,q.z,.16,.02,3.6,'#dfddc9','solid',yaw);b.box(q.x+Math.sin(yaw)*1.5-.36*Math.cos(yaw),.034,q.z+Math.cos(yaw)*1.5+.36*Math.sin(yaw),.14,.02,1.2,'#dfddc9','solid',yaw+.65);b.box(q.x+Math.sin(yaw)*1.5+.36*Math.cos(yaw),.034,q.z+Math.cos(yaw)*1.5-.36*Math.sin(yaw),.14,.02,1.2,'#dfddc9','solid',yaw-.65)}}
 }
 for(const n of ROAD_GRAPH.nodes){if(n.roads.length<2)continue;const h=ROAD_DATA.find(r=>r.axis==='x'&&n.roads.includes(r.id)),v=ROAD_DATA.find(r=>r.axis==='z'&&n.roads.includes(r.id));if(!h||!v)continue;
  for(const side of [-1,1]){
   for(let t=-h.width/2+1;t<h.width/2;t+=1.6)b.box(n.x+side*(v.width/2+1.7),.04,n.z+t,2.2,.025,.8,'#dfdecd');
   for(let t=-v.width/2+1;t<v.width/2;t+=1.6)b.box(n.x+t,.045,n.z+side*(h.width/2+1.7),.8,.025,2.2,'#dfdecd');
   b.box(n.x+side*(v.width/2+4),.038,n.z,h.width>20?.32:.22,.02,h.width,'#e0ddc8');
   const sx=n.x+side*(v.width/2+1),sz=n.z+side*(h.width/2+1);b.cylinder(sx,3.4,sz,.15,6.8,.15,'#4e6062');
   for(const axis of ['x','z']){const y=axis==='x'?6.9:6.2;b.box(sx,y,sz,axis==='x'?.45:2.4,.5,axis==='x'?2.4:.45,'#293c42');signalPoints[axis].red.push([sx+(axis==='x'?side*.3:-.5),y,sz+(axis==='z'?side*.3:-.5)]);signalPoints[axis].green.push([sx+(axis==='x'?side*.3:.5),y,sz+(axis==='z'?side*.3:.5)]);}
   b.label(h.name,sx,5.5,sz,5,0,1.1);
  }
 }
 for(const r of ROAD_DATA.filter(r=>r.id.startsWith('taiwan'))){const p=roadPoint(r,(r.start+r.end)/2);const z=p.z-r.width/2-r.sidewalk-1;b.box(p.x,1.7,z,9,.18,2,'#7c9793');b.box(p.x,3.6,z,10,.23,3,'#adb8af');for(const dx of [-4,4])b.box(p.x+dx,1.8,z,.18,3.6,.18,'#617e7e');b.box(p.x,1.8,z+1,9,3.1,.08,'#658987','glass');b.label('公車站',p.x,3.1,z+1.15,4,0,1);b.box(p.x, .6,z,6,.3,.65,'#a58e6c');}
 const temp=new T.Object3D();for(const axis of ['x','z']){const pair={axis};for(const color of ['red','green']){const points=signalPoints[axis][color],mesh=new T.InstancedMesh(assets.geometries.sphere,assets.material(color==='red'?'#e57f5e':'#8fd7b0','glow'),points.length);for(let i=0;i<points.length;i++){temp.position.set(...points[i]);temp.scale.setScalar(.35);temp.updateMatrix();mesh.setMatrixAt(i,temp.matrix)}mesh.computeBoundingSphere();group.add(mesh);pair[color]=mesh}signals.push(pair)}
 group.add(b.finish());return{group,update(time){for(const s of signals){const green=signalPhase(s.axis,time);s.red.visible=!green;s.green.visible=green}}};
}
