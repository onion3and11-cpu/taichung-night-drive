import * as T from '../three.module.js';
import {Builder,lamp,tree} from './Geometry.mjs';
import {solidify} from './Solid.mjs';
function mesh(b,geometry,material,x,y,z){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.userData.ownedGeometry=true;m.castShadow=true;m.receiveShadow=true;b.group.add(m);return m}
export function hipRoof(w,d,h,top=.38){const points=[[-w/2,0,-d/2],[w/2,0,-d/2],[w/2,0,d/2],[-w/2,0,d/2],[-w*top/2,h,-d*top/2],[w*top/2,h,-d*top/2],[w*top/2,h,d*top/2],[-w*top/2,h,d*top/2]],faces=[[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7]],vertices=[],uvs=[];for(const [a,b,c,d]of faces){for(const i of [a,c,b,a,d,c])vertices.push(...points[i]);uvs.push(0,0,1,1,1,0,0,0,0,1,1,1);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeVertexNormals();return g}
export function buildStation(l,assets,boxes=null){const b=new Builder(assets),x=l.modelX,z=l.modelZ,front=z-14.12;
 b.box(x,.015,z-34,82,.05,35,'#b5aea0','stone');for(let dx=-36;dx<=36;dx+=3)b.box(x+dx,.047,z-34,.025,.008,34,'#d7ccaf');
 if(assets.art){b.box(51,-.205,125,76,.12,25,'#c6bca6','stone');for(const[px,pz]of[[26,131],[44,131],[62,131],[80,131]]){tree(b,px,pz,.78);if(px<80)b.part('leafB',px+9,.35,131,2.6,1.1,1.4,'#6f8a4a','leaf')}}
 if(assets.tier>0){for(const[part,kind,tint]of[['body','model','#ffffff'],['wall','brick','#cb9478'],['glass','glass','#2c4348'],['lamp','glow','#ffe2ae']])b.part('bl:station_front:'+part,x,0,front,1,1,1,tint,kind,Math.PI);b.label('臺中驛',x,7.02,front-4.24,3.4,Math.PI,.62)}else{
 b.box(x,4.15,z,65,8.3,28,assets.art?'#cb9478':'#ae7056','brick');for(const y of [.42,1.15,6.5,7.5,8.2])b.box(x,y,z,65.6,y===1.15?.3:.2,28.4,'#e2d7bd','stone');
 // Narrow facing panels keep brick scale legible instead of stretching one map across 65 metres.
 for(let dx=-30;dx<=30;dx+=3)b.box(x+dx,4.15,front+.02,2.99,8.2,.09,assets.art?'#cb9478':'#b47559','brick');
 for(const dx of [-30,-21,-12,12,21,30]){b.box(x+dx,3.35,front,3.3,4.5,.15,'#273e42','glass');b.box(x+dx,3.4,front-.14,2.8,4.25,.1,'#5e716a','glass');
  const arch=mesh(b,new T.TorusGeometry(1.65,.23,6,20,Math.PI),assets.material('#e4d4b6','stone'),x+dx,5.55,front-.2);for(const s of [-1,1])b.box(x+dx+s*1.62,3.4,front-.2,.38,4.4,.5,'#e3d2b3','stone');b.box(x+dx,1.12,front-.35,3.8,.28,.8,'#cbbba1','stone');
  const fan=new T.Shape();fan.moveTo(-1.4,0);fan.absarc(0,0,1.4,Math.PI,0,true);fan.lineTo(-1.4,0);const glazing=mesh(b,new T.ShapeGeometry(fan,16),assets.material('#53665d','glass'),x+dx,5.55,front-.24);glazing.rotation.y=Math.PI;
  for(const angle of [-.8,0,.8]){const px=x+dx+Math.sin(angle)*.64;b.box(px,5.9+Math.cos(angle)*.3,front-.29,.07,.84,.06,'#cabc9d')}
  for(const yy of [2.8,4.5,5.5])b.box(x+dx,yy,front-.26,3,.075,.075,'#ccb99a');b.box(x+dx,3.7,front-.26,.12,4.7,.09,'#dac7a8');b.box(x+dx,2.3,front-.3,2.85,.18,.06,'#e3c48c','glow');
 }
 // Raised central entrance and curved gable distinguish the landmark from street modules.
 b.box(x,5.5,z-1.5,13.4,11,31,assets.art?'#cb9478':'#a4765e','brick');b.box(x,1,front-1.2,13.8,.35,2.7,'#d6c3a3','stone');b.box(x,4.5,171.86,7.2,7,.12,'#283f43','glass');
 for(const dx of [-5.2,5.2]){b.cylinder(x+dx,3.1,171.6,1.03,6.2,1.03,'#d6c5a9','stone');b.cylinder(x+dx,.5,171.6,1.25,.55,1.25,'#c5b698');b.box(x+dx,6.05,171.6,1.4,.5,1.5,'#e0ceb0','stone');}
 b.box(x,6.9,front-1.5,13.8,.7,3,'#dcc9a8','stone');b.label('臺中驛',x,8.1,171.72,8.4,Math.PI,1.5);
 for(const dx of [-2.8,0,2.8]){b.box(x+dx,3.2,171.73,.11,5.8,.07,'#b6b396');b.box(x+dx,1.8,171.68,.045,.5,.055,'#e0d7b9')}
 for(const dx of [-5.25,5.25])for(let y=.9;y<5.8;y+=.36)b.box(x+dx,y,171.04,1.06,.045,.055,'#b6af95');
 const shape=new T.Shape();shape.moveTo(-7.2,0);shape.lineTo(7.2,0);shape.lineTo(7.2,1.2);shape.bezierCurveTo(5,1,5.2,4.8,2.3,5.4);shape.bezierCurveTo(1.5,6.1,-1.5,6.1,-2.3,5.4);shape.bezierCurveTo(-5.2,4.8,-5,1,-7.2,1.2);shape.closePath();mesh(b,new T.ExtrudeGeometry(shape,{depth:.55,bevelEnabled:true,bevelThickness:.13,bevelSize:.16,bevelSegments:2,steps:1,curveSegments:16}),assets.material('#ddc9a6','stone'),x,9.1,front-.6);
 const infill=mesh(b,new T.ShapeGeometry(shape,20),assets.material(assets.art?'#cb9478':'#ad7256','brick'),x,9.5,front-.76);infill.scale.set(.89,.84,1);infill.rotation.y=Math.PI;
 const clock=mesh(b,new T.CircleGeometry(1.5,40),assets.material('#f3dfb7','glow'),x,12.8,front-.81);clock.rotation.y=Math.PI;const rim=mesh(b,new T.TorusGeometry(1.58,.13,6,40),assets.material('#a79775'),x,12.8,front-.85);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;b.box(x+Math.sin(a)*1.18,12.8+Math.cos(a)*1.18,front-.85,.08,.15,.03,'#3f504b')}
 b.box(x,13.19,front-.89,.08,.85,.03,'#3b4b45');b.box(x+.43,12.8,front-.9,.94,.07,.03,'#3b4b45');
 for(const dx of [-22,22]){mesh(b,hipRoof(23,28,5,.55),assets.material('#70827c','metal'),x+dx,8.45,z);b.box(x+dx,13.5,z,12.7,.35,15.5,'#697c75','metal');}
 mesh(b,hipRoof(15,27,7,.26),assets.material('#677f79','metal'),x,10.8,z);b.box(x,18.15,z,4,1.1,7,'#829087','metal');mesh(b,hipRoof(4.7,7.6,2,.08),assets.material('#637c72','metal'),x,18.7,z);b.cylinder(x,21.4,z,.09,2.4,.09,'#b7bb9e');
 for(const dx of [-33.2,33.2]){b.box(x+dx,4,front+.6,1.05,8,.8,'#ded0b4','stone');for(let yy=1;yy<7;yy+=1.1)b.box(x+dx,yy,front+.45,1.25,.25,1,'#e3d5b7','stone')}
 b.label('TAICHUNG 1917',x,2.4,171.74,5.7,Math.PI,.45);}
 for(const dx of [-36,36]){lamp(b,x+dx,z-32,0,'#ffdda7');tree(b,x+dx,z-43,.86,'#677b62')}
 // Platform canopy and visible rear guard rail, with no enterable interior.
 for(const dx of [-33,-22,-11,0,11,22,33]){b.box(x+dx,5.8,z+34,.6,11.6,.6,'#a9b2a5');b.box(x+dx,12,z+34,10.5,.8,9,'#b5c2b6')}
 b.box(x,.8,217,78,.12,.3,'#8c9e91');for(let dx=-38;dx<39;dx+=2)b.box(x+dx,.52,217,.08,1.04,.08,'#84978c');
 // Visible railway beds, paired rails, sleepers and platform edge behind the closed guard rail.
 for(const trackZ of [233,240]){b.box(x,-.015,trackZ,82,.22,4.6,'#8d8d7e','stone');for(const side of [-1,1])b.box(x,.16,trackZ+side*.72,82,.16,.09,'#9faaa2','metal');for(let dx=-39;dx<40;dx+=1.5)b.box(x+dx,.075,trackZ,.2,.12,2.4,'#615e50')}
 b.box(x,.16,219.6,80,.32,3.5,'#b8b3a0','stone');b.box(x,.325,221.16,80,.008,.22,'#dfc286');b.label('往第一月台',x-28,3.1,218.6,3.6,Math.PI,.7);
 for(const dx of [-23,23]){b.box(x+dx,.48,160,3.4,.12,.8,'#96856b');for(const s of [-1,1])b.box(x+dx+s*1.3,.25,160,.18,.5,.65,'#697a6a');b.box(x+dx,1.02,160.35,3.4,.65,.1,'#a19476')}
 if(boxes)solidify(b,boxes);const result=b.finish();result.userData.landmark='station';return result;
}
