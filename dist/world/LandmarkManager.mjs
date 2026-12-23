import * as T from '../three.module.js';
import {Builder,tree,lamp} from './Geometry.mjs';

function custom(group,geometry,material,x,y,z){const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;m.userData.ownedGeometry=true;group.add(m);return m}
function station(b,l,assets){
 const x=l.modelX,z=l.modelZ;
 b.box(x,4.1,z,65,8.2,25,'#a36249');b.box(x,1,z,66,.8,26,'#d5c4a6');b.box(x,7.7,z,66,.65,26,'#e0ceb0');
 for(const dx of [-25,-15,15,25]){b.box(x+dx,4.1,z-12.6,5.2,6.5,.22,'#c9b795');b.box(x+dx,3.9,z-12.8,3.6,5.3,.12,'#304b50','glass');const arch=custom(b.group,new T.TorusGeometry(1.9,.28,6,18,Math.PI),assets.material('#e7d7b5'),x+dx,6.1,z-13);}
 b.box(x,6.4,z-1,13,12.8,27,'#b37356');b.box(x,11.7,z-1,14,.7,28,'#e6d4b3');b.box(x,3.5,z-14.65,5.8,6.5,.15,'#385157','glass');
 for(const dx of [-5,5])b.box(x+dx,5.7,z-14.6,.9,11.4,.5,'#dfc8a5');
 const roof=custom(b.group,new T.ConeGeometry(10,5,4),assets.material('#627875'),x,15.2,z-1);roof.rotation.y=Math.PI/4;roof.scale.z=1.35;
 for(const dx of [-22,22]){const r=custom(b.group,new T.ConeGeometry(14,4,4),assets.material('#60726e'),x+dx,10,z);r.rotation.y=Math.PI/4;r.scale.x=1.05;r.scale.z=.8;}
 b.box(x,14,z-1,5,5,5,'#b8835f');const clock=custom(b.group,new T.CylinderGeometry(1.35,1.35,.22,32),assets.material('#f6e7c2','glow'),x,14.7,z-3.7);clock.rotation.x=Math.PI/2;b.box(x,14.95,z-3.85,.08,.8,.08,'#273f43');b.box(x+.33,14.72,z-3.86,.7,.08,.08,'#273f43');b.cylinder(x,18.3,z-1,.14,3,.14,'#ccd0b3');
 b.label('臺 中 驛',x,9.4,z-14.9,10,Math.PI,2);b.label('TAICHUNG STATION',x,2.6,z-16.6,14,Math.PI,1.4);
 b.box(x,.05,z-28,74,.1,25,'#b6aa95');for(const dx of [-26,-13,0,13,26]){b.box(x+dx,.115,z-28,.14,.018,23,'#d3c4ab')}
 // Suggest the elevated modern rail station behind the historic red-brick facade.
 for(const dx of [-26,-13,0,13,26])b.box(x+dx,6,z+26,1.3,12,1.3,'#a9b4af');b.box(x,12.5,z+26,75,1.1,9,'#a3b5b5');for(let i=0;i<8;i++)b.box(x-33+i*9,14,z+26,7.8,2.1,8,'#c7d1c9');
 for(const dx of [-36,36])lamp(b,x+dx,z-24,0,'#ffd29a');
}
function opera(b,l,assets){
 const x=l.modelX,z=l.modelZ,w=l.w;
 b.box(x,.04,z-39,99,.08,27,'#b4b9ad');b.box(x,10,z+2,77,20,46,'#617f85','glass');b.box(x,21.5,z,82,1.3,57,'#e1ddc9');
 const shape=new T.Shape();shape.moveTo(-41,0);shape.lineTo(41,0);shape.bezierCurveTo(43,8,40,15,41,22);shape.bezierCurveTo(20,24,-20,21,-41,22);shape.bezierCurveTo(-43,15,-39,7,-41,0);
 for(const [cx,cy,rx,ry] of [[-29,7,6.5,6.7],[-11,8,7.8,7.8],[10,6.6,7,6.2],[29,7.5,6.4,7.2],[-25,18,5,3],[-2,18,7,3.7],[23,18,6,3.4]]){
  const hole=new T.Path();hole.moveTo(cx-rx,cy);hole.bezierCurveTo(cx-rx*1.1,cy+ry,cx+rx*.6,cy+ry*1.1,cx+rx,cy);hole.bezierCurveTo(cx+rx*.65,cy-ry,cx-rx*.6,cy-ry*1.1,cx-rx,cy);shape.holes.push(hole);
 }
 custom(b.group,new T.ExtrudeGeometry(shape,{depth:2,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.6,bevelThickness:.5,curveSegments:18}),assets.material('#e3dfcf'),x,0,z-29);
 for(const dx of [-29,-11,10,29]){b.box(x+dx,6,z-26,8.5,11,.12,'#ebd8ad','glow');for(const k of [-2,0,2])b.box(x+dx+k,6,z-27,.08,12,.1,'#6c8181')}
 for(const side of [-1,1]){const points=[];for(let i=0;i<=20;i++){const yy=i*1.1;points.push(new T.Vector2(3.2+Math.sin(i/20*Math.PI*2+.7)*1.1,yy))}custom(b.group,new T.LatheGeometry(points,18),assets.material('#d7d7c8'),x+side*39,0,z-4)}
 b.label('國家歌劇院',x,2.8,z-34,22,Math.PI,1.8);b.box(x,22.3,z,56,.4,33,'#728978');for(const dx of [-29,29])tree(b,x+dx,z,1.25,'#6b8064');
 for(const dx of [-37,-20,20,37]){b.cylinder(x+dx,.25,z-45,.7,.5,.7,'#e2cf9f','glow');lamp(b,x+dx,z-49,0,'#ffdeaf');}
}
function park(b,l,assets,maple=false){const x=l.modelX,z=l.modelZ;
 b.box(x,-.02,z,l.w+9,.08,l.d+8,maple?'#6d8266':'#718669');
 const water=custom(b.group,new T.PlaneGeometry(l.w*.64,l.d*.54),new T.MeshStandardMaterial({color:maple?'#437c7a':'#3c747c',roughness:.2,metalness:.6}),x,.07,z);water.rotation.x=-Math.PI/2;water.userData.ownedMaterial=true;
 b.box(x,.1,z+l.d*.4,l.w+4,.15,5,'#c3b89b');b.box(x-l.w*.42,.1,z,4,.15,l.d,'#c3b89b');
 for(let i=0;i<16;i++){const a=i*Math.PI/8;tree(b,x+Math.cos(a)*l.w*.48,z+Math.sin(a)*l.d*.44,.9+(i%3)*.18,maple&&i%3===0?'#a28b68':'#5e7d69');}
 if(!maple){b.box(x,.65,z,21,.5,9,'#ceb99b');for(const dx of [-5.5,5.5]){for(const a of [-1,1])for(const c of [-1,1])b.cylinder(x+dx+a*3,3,z+c*3,.22,5,.22,'#e4c8a2');const roof=custom(b.group,new T.ConeGeometry(6.5,4,4),assets.material('#a95240'),x+dx,7.1,z);roof.rotation.y=Math.PI/4;roof.scale.z=.8;b.cylinder(x+dx,9.3,z,.12,1.2,.12,'#e5d2b3');}b.box(x,.55,z+l.d*.2,3,.35,l.d*.4,'#ceb99b');b.label('湖心亭',x,2,z+5,5,0,1)}
 else{for(let i=0;i<3;i++)b.box(x-l.w*.42+i*2,.2-i*.08,z,l.w*.05,.3,l.d*.5,'#b8b59f');for(let i=0;i<6;i++)b.box(x-25+i*10,.1,z+l.d*.4,5,.035,.08,'#f2cf98','glow')}
 for(const side of [-1,1]){lamp(b,x+side*l.w*.43,z+l.d*.4,0,'#ebd1a4');b.box(x+side*12,.6,z+l.d*.4+3,4,.25,.8,'#a58560');}
}
export function buildLandmark(l,assets){
 const b=new Builder(assets);
 if(l.kind==='station')station(b,l,assets);else if(l.kind==='opera')opera(b,l,assets);else if(['park','maple'].includes(l.kind))park(b,l,assets,l.kind==='maple');
 else if(l.kind==='greenway'){const x=l.modelX,z=l.modelZ;b.box(x,.01,z,l.w,.05,l.d,'#708667');b.box(x,.05,z,7,.08,l.d+6,'#cec0a2');for(const side of [-1,1])for(let t=-27;t<32;t+=12){tree(b,x+side*14,z+t,1.35);lamp(b,x+side*8,z+t,side*.5,'#ded4a7');b.box(x+side*23,.65,z+t,4,.3,.85,'#9b7c58')}b.label('草悟道',x,3,z-l.d/2-1,15,Math.PI,2);}
 else if(['yizhong','nightmarket'].includes(l.kind)){const x=l.modelX,z=l.modelZ;for(let i=0;i<6;i++){const xx=x-l.w/2+6+i*(l.w-12)/5;b.box(xx,1.2,z,5,2.4,4,'#938773');b.box(xx,2.7,z,5.8,.3,5,i%2?'#a96042':'#c9a065');b.box(xx,1.4,z-2.1,4.3,.1,1.1,'#ddca9d');b.label(i%2?'夜市炸物':'紅茶牛乳',xx,2.2,z-2.6,4.9,Math.PI,1);b.sphere(xx,3.8,z-2, .65,.8,.65,'#e6b06d','glow')}b.label(l.name,x,5.6,z-4,22,Math.PI,2.4);for(const side of [-1,1])b.cylinder(x+side*13,3,z-4,.2,6,.2,'#79816b')}
 else{b.box(l.modelX,30,l.modelZ,l.w,60,l.d,'#66838b','glass');for(let y=3;y<60;y+=3)b.box(l.modelX,y,l.modelZ,l.w+.2,.15,l.d+.2,'#afb8ab');b.box(l.modelX,62,l.modelZ,l.w*.7,4,l.d*.7,'#758d91');b.label('THE WEST',l.modelX,5,l.modelZ-l.d/2-.2,12,0,1.6);}
 return b.finish();
}
