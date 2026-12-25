import {Builder,tree,lamp} from './Geometry.mjs';
import {buildStation} from './StationLandmark.mjs';
import {buildCityLandmark} from './CityLandmarks.mjs';
import {buildSight} from './Island.mjs';
const REGIONAL_DISTRICTS=[];

export function buildRegionalLandmark(l,assets,boxes=null){if(l.kind==='sight')return buildSight(l,assets,boxes);if(l.id==='station')return buildStation(l,assets,boxes);if(l.city)return buildCityLandmark(l,assets,boxes);if(l.kind==='metroStation')return buildMetroStation(l,assets);const b=new Builder(assets),x=l.modelX,z=l.modelZ,r=REGIONAL_DISTRICTS.find(r=>r.id===l.variant);
 if(l.kind==='regionalStation'){
  const modern=l.variant==='wuri',fengyuan=l.variant==='fengyuan',wall=modern?'#c7cdc3':fengyuan?'#afa99b':'#c4c1ab';
  b.box(x,7,z,100,14,30,wall,'stone');
  // A tiled forecourt, portico, glazed entrances and a different roof silhouette per station.
  b.box(x,.0,92,166,.1,86,'#b9b5a5','stone');for(let dx=-80;dx<=80;dx+=5)b.box(x+dx,.054,92,.025,.008,85,'#8a9186');
  for(const dx of [-48,-24,24,48])b.box(x+dx,3,88,.55,6,.55,'#a2ada3','metal');
  b.box(x,6.08,88,110,.35,16,modern?'#e2e1cc':'#aab2a6','metal');
  for(const dx of [-40,-20,0,20,40]){b.box(x+dx,5.84,88,12,.06,.35,'#f6dfad','glow');lamp(b,x+dx,56,Math.PI)}
  for(let dx=-44;dx<46;dx+=8){b.box(x+dx,3.3,z-15.06,6,5.8,.12,'#42616b','glass');b.box(x+dx,3.3,z-15.14,.12,5.8,.05,'#d3d4bf');b.box(x+dx,6.4,z-15.14,6,.16,.1,l.accent);b.box(x+dx,10.2,z-15.08,6,2.8,.1,dx%16?'#77908d':'#c9c4a0',dx%16?'glass':'glow');}
  b.box(x,8,z-15.15,100,.55,.18,l.accent);b.label(l.name,x,8,z-15.28,19,Math.PI,1.45);
  if(modern){for(let dx=-48;dx<50;dx+=12){b.box(x+dx,14.7,z,11.5,.5,38,'#e0dfcd');b.box(x+dx,15.1,z,1,.24,36,'#738f90','glass')}b.box(x-46,16.8,z,2,5.4,2,'#8b9f98');b.label('轉乘廣場',x-46,18,z-1.05,9,Math.PI,1.5)}
  else if(fengyuan){b.box(x,14.5,z,106,.8,38,'#89958d','metal');for(let dx=-50;dx<52;dx+=5)b.box(x+dx,15.2,z,.3,.8,36,'#c3c5af');b.box(x,16,z,84,.35,6,l.accent,'metal');}
  else{b.box(x,14.4,z,104,.8,34,'#769083','metal');b.box(x,16,z-2,26,3,18,'#d5cbb4','stone');b.box(x,17.65,z-2,29,.4,21,'#769083','metal');b.cylinder(x,15.9,z-11.12,2,.18,2,'#ecd9a8','glow');b.label('彰化車站',x,15.7,z-11.3,12,Math.PI,1.35)}
  // Elevated track/rail detail behind the closed station facade.
  b.box(x,8.9,z+27,144,.8,10,'#a1a798','stone');for(const dz of [24,26,28,30])b.box(x,9.5,z+dz,144,.13,.1,'#b1b9ae','metal');for(let dx=-65;dx<70;dx+=20)b.box(x+dx,4.2,z+27,1.5,8.4,2,'#8f998d','stone');
  for(const dx of [-68,68]){tree(b,x+dx,64,1.15);tree(b,x+dx,78,1.15)}
  b.label('臺鐵 · 進站搭乘',x+4,2.3,93.8,9,Math.PI,1.1);
 }else{
  // Closed exhibit parcels: perimeter rail and visual base agree with the simple collider.
  b.box(x,.0,z+2,76,.1,74,'#b4b1a0','stone');for(const side of [-1,1]){b.box(x+side*38,.65,z+2,.15,1.3,74,'#627b71');b.box(x,.65,z+2+side*37,76,1.3,.15,'#627b71')}
  b.label(l.name,x,2,z-35.2,18,Math.PI,1.5);
  if(l.variant==='changhua'){
   const cz=z-4;b.cylinder(x,.13,cz,23,.18,23,'#65746b','metal');b.box(x,.27,cz,2,.16,24,'#9faaa0');
   for(let i=0;i<12;i++){const a=-1.25+i*2.5/11,dx=Math.sin(a),dz=Math.cos(a),tx=Math.cos(a),tz=-Math.sin(a);for(const side of [-1,1])b.box(x+dx*20+tx*side*.65,.22,cz+dz*20+tz*side*.65,.07,.1,20,'#a4b2a6','metal',a);
    b.box(x+dx*29,3.7,cz+dz*29,5.7,7,11,'#9b826d','brick',a);b.box(x+dx*29,7.4,cz+dz*29,6,.35,11.5,'#6d8277','metal',a);b.box(x+dx*23.42,3,cz+dz*23.42,4.6,5.5,.1,'#344944','solid',a);
   }
   // Compact original steam locomotive on the central turntable.
   b.box(x,1.2,cz,2.3,.5,8,'#41524d','metal');b.box(x,2,cz-1,1.8,1.4,4,'#3b4b47','metal');b.box(x,2.6,cz+2.2,2.3,2.2,2,'#52665c');b.box(x,3.85,cz+2.2,2.7,.2,2.5,'#344d48');b.cylinder(x,3.4,cz-2,.45,1.3,.45,'#344d48');for(const dx of [-1.15,1.15])for(const dz of [-2,0,2])b.sphere(x+dx,.9,cz+dz,.25,1.1,1.1,'#798779','metal');
  }else if(l.variant==='fengyuan'){
   // Temple-inspired portico and a lit food court, viewed from the street.
   b.box(x,3,z+10,28,6,16,'#a87358','brick');for(const dx of [-12,0,12])b.box(x+dx,3,z,1.1,6,1.1,'#a8674c');for(const [y,w,d]of [[6.3,34,21],[7.4,26,15]]){b.box(x,y,z+8,w,.55,d,'#87694e');for(const side of [-1,1])b.box(x+side*w/2,y+.5,z+8,2.5,.5,d,'#ad8a58')}
   b.label('廟東食街',x,4.9,z-.65,12,Math.PI,1.6);
   for(const dx of [-27,27])for(const dz of [-20,-9,2,13]){b.box(x+dx,1,z+dz,8,2,5,'#b19c7b','tile');b.box(x+dx,2.8,z+dz,9,.18,6,'#a58261');b.box(x+dx,2.56,z+dz,7,.07,2,'#ead7a9','glow');b.label(dz<0?'金香米糕':'廟口食堂',x+dx,2.1,z+dz-2.7,6,Math.PI,.75);}
   for(const dx of [-10,0,10])b.sphere(x+dx,5.7,z-1,1.1,1.3,1.1,'#dfbe88','glow');
  }else{
   b.box(x,4.3,z,60,.45,48,'#dbdecc','metal');for(const dx of [-27,27])for(const dz of [-21,0,21])b.box(x+dx,2.15,z+dz,.65,4.3,.65,'#94a69b');for(let dx=-24;dx<25;dx+=8)b.box(x+dx,4.62,z,2,.08,45,'#789998','glass');for(const dx of [-16,0,16]){b.box(x+dx,.65,z-18,8,.3,1.3,'#8d9a87');tree(b,x+dx,z+18,1.1)}b.label('轉乘廣場',x,3.2,z-24.3,17,Math.PI,1.4);
  }
 }
 const group=b.finish();group.name=l.name;return group;
}

// Shared station kit: ground-level access, lifted platform, steel canopy and glass.
function buildMetroStation(l,assets){const b=new Builder(assets),x=l.modelX,s=l.station,park=s.theme==='park',level=s.level==='ground'?.25:8.05;
 b.box(x,0,83,130,.1,64,'#b9b5a5','stone');for(let dx=-60;dx<=60;dx+=5)b.box(x+dx,.054,83,.025,.008,63,'#8a9186');
 b.box(x,3,112,70,6,14,'#b9c2b3','stone');
 for(const dx of [-30,-10,10,30])b.box(x+dx,s.level==='ground'?2:4,96,.6,s.level==='ground'?4:8,.6,'#a2ada3','metal');

 b.box(x,level,102,76,.5,22,'#b8c0af','stone');
 for(const dz of [96,108]){b.box(x,level+1.3,dz,75,1.7,.08,'#527780','vehicleGlass');b.box(x,level+2.2,dz,75,.12,.12,'#d0d4c1','metal');}
 for(const dx of [-34,-17,0,17,34]){b.box(x+dx,level+2,102,.3,4,16,'#c1c9b7','metal');b.box(x+dx,level+4.2,102,17,.25,24,'#d7dace','metal');b.box(x+dx,level+3.8,98,12,.06,.35,'#f6dfad','glow');}
 for(const dx of [-26,-13,0,13,26]){b.box(x+dx,2.8,104.94,8,4,.1,'#42616b','glass');b.box(x+dx,5.2,104.8,9,.45,.2,'#78995a');}
 b.label(s.name,x,6.7,104.6,23,Math.PI,1.45);b.label('捷運 · 綠線',x,4.2,104.65,13,Math.PI,.8);
 if(s.level==='elevated'){b.box(x,7.85,129,180,.7,8,'#a2ada0','stone');for(const dx of [-78,-52,52,78])b.box(x+dx,3.7,129,1.4,7.4,2,'#9ba997');for(const dz of [127,129,131])b.box(x,8.3,dz,180,.12,.1,'#b0b9ac','metal');}
 for(const dx of [-50,50]){tree(b,x+dx,103,park?1.6:1);b.box(x+dx,.7,78,7,.3,1.3,'#8d9a87');}
 if(s.theme==='park')for(const dx of [-49,49]){b.box(x+dx,.2,132,22,.4,25,'#7f9870');tree(b,x+dx,130,1.5);}
 if(s.theme==='depot')for(const dx of [-60,60]){b.box(x+dx,3,130,24,6,16,'#a3b6a4','metal');b.box(x+dx,6.2,130,26,.4,18,'#d3d7c9');}
 if(s.transfer){b.label('轉乘臺鐵 →',x+25,2.6,90,12,Math.PI,.9);b.box(x+22,2.4,102,15,4.8,6,'#a9b6ad','stone');b.label('臺鐵 · 進站搭乘',x+22,3.2,98.8,13,Math.PI,.8);}
 const group=b.finish();group.name=s.name+' station forecourt';return group;
}
