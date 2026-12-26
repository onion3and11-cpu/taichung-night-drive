// The two kinds of house people wake up in front of: a clinic with a lit lantern tower, and a police post with a heron over the door.
import {FLOORS} from './Floors.mjs';
import {turned} from '../data/colliders.mjs';
import {FREE,HAVENS} from '../data/havens.mjs';
import {buildingModules} from './TaiwaneseBuildingKit.mjs';
const span=v=>{if(v.haven?.free)return{w:v.w,d:v.d};const side=Math.abs(Math.sin(v.facing))>.5;return{w:side?v.d:v.w,d:side?v.w:v.d}};
// What stops people: the same closed ground floor, open arcade and corner pillars as every house of the row.
export function freeBoxes(v){const {w,d}=span(v),s=Math.sin(v.facing),c=Math.cos(v.facing),out=[],put=(u,f,W,D,o)=>{const x=v.x+u*c+f*s,z=v.z-u*s+f*c;for(const[X,Z,A,B]of turned(x,z,W,D,v.facing))out.push({x:X,z:Z,w:A,d:B,...o})};
 put(0,-1.2,w,d-2.4,{h:3.6,camera:true,layer:'building'});put(0,0,w,d,{y:3.46,h:v.h-3.46,solid:false,camera:true,sight:false,layer:'ceiling'});for(const e of[-1,1])put(e*(w/2-.35),d/2-.25,.42,.42,{h:3.6,camera:true,layer:'column'});return out}
for(const v of FREE){const s=Math.sin(v.facing),c=Math.cos(v.facing);FLOORS.pave(v.x+s*(v.d/2+.85),v.z+c*(v.d/2+.85),v.w+1,6.6,v.facing,.07)}
export const FREE_BOXES=FREE.flatMap(freeBoxes);
export const nearHaven=(x,z,r=9)=>FREE.some(v=>Math.abs(v.x-x)<v.w/2+r&&Math.abs(v.z-z)<v.d/2+r);
export function buildHaven(b,v,level){const H=v.haven,{w,d}=span(v),h=v.h,s=Math.sin(v.facing),c=Math.cos(v.facing),A=v.haven.free?3.6:buildingModules(v).arcade.height,care=H.kind==='care',art=b.assets.art;
 // u to the right of the door as seen from the street, f out from the front.
 const at=(u,f)=>[v.x+u*c+(d/2+f)*s,v.z-u*s+(d/2+f)*c],box=(u,y,f,W,T,D,color,kind='plaster',turn=0)=>{const[x,z]=at(u,f);b.box(x,y,z,W,T,D,color,kind,v.facing+turn)},round=(u,y,f,W,T,color,kind='metal')=>{const[x,z]=at(u,f);b.cylinder(x,y,z,W,T,W,color,kind)},ball=(u,y,f,r,color,kind='glow')=>{const[x,z]=at(u,f);b.sphere(x,y,z,r,r,r,color,kind)},text=(t,u,y,f,W,T)=>{const[x,z]=at(u,f);b.label(t,x,y,z,W,v.facing,T)};
 const wall=care?'#e6dfcf':'#a9b0ae',trim=care?'#2c7a74':'#33485a',base=care?'#c9bfa9':'#5f6b73';
 box(0,A+(h-A)/2,-d/2,w,h-A,d,wall,care?'tile':'plaster');box(0,A/2,-d/2-1.2,w,A,d-2.4,base,'stone');
 if(level===2){box(0,h+.2,-d/2,w+.2,.4,d+.2,trim);return}
 // Pillars, the floor of the arcade, the edge of the roof.
 for(const e of[-1,1]){box(e*(w/2-.35),A/2,-.25,.5,A,.5,care?'#d9d1bf':'#4f5b64','stone');box(e*(w/2-.35),.22,-.25,.62,.44,.62,trim,'stone')}
 box(0,.06,-1.1,w,.12,2.5,care?'#cfc8b8':'#8b908d','stone');box(0,h+.12,-d/2,w+.3,.34,d+.3,care?'#f0eadc':'#7d8a90','stone');for(const e of[-1,1])box(e*(w/2-.1),h+.62,-d/2,.2,.7,d,wall,'plaster');box(0,h+.62,-.1,w,.7,.2,wall,'plaster');box(0,h+.62,-d+.1,w,.7,.2,wall,'plaster');
 // Out in the country: a paved forecourt instead of a street.
 if(H.free)for(let i=0;i<4;i++)for(let j=0;j<2;j++)box((i-1.5)*(w+1)/4,.02,1.1+j*2,(w+1)/4-.05,.1,1.95,(i+j)%2?'#aaa492':'#b3ad9b','stone');
 // The lit hall behind glass, with sliding doors in the middle.
 box(0,1.55,-2.4,w-1.1,2.75,.05,care?'#a89f88':'#9c875c','glow');box(0,.62,-2.36,w*.42,.95,.04,care?'#7fb0a6':'#6d7f8c','plaster');box(0,1.12,-2.35,w*.44,.07,.05,care?'#f0eadc':'#c9b48a','plaster');for(const e of[-1,1]){box(e*w*.36,.55,-2.36,w*.16,.1,.04,trim,'plaster');box(e*w*.36,.85,-2.36,w*.16,.42,.04,care?'#9cc4b8':'#8c9aa3','plaster');box(e*w*.36,2.05,-2.36,w*.13,.5,.03,care?'#cfe0d6':'#c9a86a','plaster')}for(const u of[-w/2+.55,-w*.27,-1.35,0,1.35,w*.27,w/2-.55])box(u,1.5,-2.3,.08,2.9,.08,trim,'metal');box(0,2.42,-2.28,w-1.1,.09,.08,trim,'metal');box(0,.18,-2.28,w-1.1,.24,.08,trim,'metal');for(const u of[-.16,.16])box(u,1.25,-2.22,.04,.7,.05,'#e9e4d4','metal');
 box(0,2.78,-2.2,2.9,.4,.06,care?'#c8553d':'#e7b65a','glow');box(0,A-.2,-1.2,w-1.1,.06,.16,'#fff0cf','glow');
 // Sign band over the arcade.
 const W=Math.min(w-.7,H.name.length*.98+.6);box(0,A+.42,.14,w,1.08,.28,trim,'metal');text(H.name,0,A+.42,.30,W,.84);
 const rows=Math.max(1,Math.round((h-A)/3.05)),y0=A+1.62;
 if(care){
  // The lantern: a slim glass tower at one corner that burns all night, a little higher than the roof.
  const u=w/2-1.15,top=h+2.5;box(u,(A+1+top)/2,-.55,2.0,top-A-1,1.9,'#ffc977','glow');for(const e of[-1,1])for(const f of[.42,-1.52])box(u+e*1.0,(A+1+top)/2,f,.16,top-A-1,.16,trim,'metal');for(let y=A+1;y<=top+.01;y+=(top-A-1)/(rows+2))box(u,y,-.55,2.18,.12,2.08,trim,'metal');box(u,top+.14,-.55,2.5,.18,2.4,'#f0eadc','stone');
  box(u,top-1.3,.46,1.05,.34,.08,'#fffaf0','glow');box(u,top-1.3,.47,.34,1.05,.08,'#fffaf0','glow');
  for(let k=0;k<rows;k++){const y=y0+k*3.05;if(y>h-.7)break;box(-1.15,y,.03,w-3.2,1.45,.1,'#39545a','glass');for(let i=0;i<4;i++){const x=-w/2+1.05+i*(w-3.2)/4+(w-3.2)/8-.6;if((v.id+k*3+i)%3===0)box(x+.15,y,.09,(w-3.2)/4-.2,1.35,.03,'#ffdf9f','glow');box(x-(w-3.2)/8+.15,y,.1,.07,1.5,.08,'#d9d1bf','metal')}box(-1.15,y-.86,.2,w-3.1,.16,.42,'#f0eadc','stone');box(-1.15,y+.84,.12,w-3.1,.1,.26,trim,'metal')}
  // Canopy for the ambulance, a bench and a handrail out of the way of the door.
  box(0,A-.32,.75,4.4,.14,1.7,'#f0eadc','metal');box(0,A-.42,.75,4.0,.05,1.3,'#fff3d6','glow');if(level===0){box(-w/2+1.7,.46,-1.95,1.7,.08,.44,'#8a6b4a','plaster');for(const e of[-.7,.7])box(-w/2+1.7+e,.24,-1.95,.07,.4,.36,'#4b5552','metal');box(w/2-1.6,.95,-1.98,1.5,1.2,.1,'#f4efe2','plaster');box(w/2-1.6,1.12,-1.91,1.2,.62,.04,'#2c7a74','glow')}
 }else{
  for(let k=0;k<rows;k++){const y=y0+k*3.05;if(y>h-.7)break;for(let i=0;i<3;i++){const u=(i-1)*w*.3;box(u,y,.02,w*.2,1.5,.1,'#2e3f47','glass');if((v.id+k+i)%2===0)box(u,y,.08,w*.19,1.4,.03,'#ffd89a','glow');box(u,y+.82,.14,w*.23,.14,.3,trim,'metal');box(u,y-.82,.16,w*.23,.14,.36,'#c9ccc4','stone');if(level===0)for(let g=-2;g<=2;g++)box(u+g*w*.045,y,.2,.035,1.5,.035,'#7f8b90','metal')}}
  // Round lamps on the pillars, and a heron keeping watch on one leg.
  for(const e of[-1,1]){box(e*(w/2-.35),2.55,.12,.1,.1,.34,trim,'metal');ball(e*(w/2-.35),2.55,.42,.46,'#ffb84f')}
  const y=h+1.05;box(0,h+.95,-.1,3.2,2.2,.24,trim,'stone');box(0,h+.95,.04,2.9,1.9,.04,'#f0c873','glow');const bird=(u,q,W,T,turn=0)=>box(u,y+q,.08,W,T,.05,'#22303b','plaster');bird(-.05,-.12,.86,.44);bird(-.42,-.28,.5,.2);bird(.3,.14,.24,.36);bird(.36,.42,.38,.24);bird(.72,.42,.42,.07);bird(.02,-.56,.06,.55);bird(.1,-.82,.24,.05);bird(.14,.56,.34,.05);
  if(level===0){box(-w/2+1.6,1.55,-2.18,1.3,1.0,.06,'#e9e2cf','plaster');box(-w/2+1.6,1.55,-2.14,1.1,.8,.03,'#6f8b8d','plaster');box(w/2-1.7,.46,-1.95,1.6,.08,.42,'#6b5a47','plaster');for(const e of[-.65,.65])box(w/2-1.7+e,.24,-1.95,.07,.4,.34,'#39443f','metal');round(-w*.25,h+2.2,-d*.55,.07,3.6,'#aeb7b6');box(-w*.25,h+3.2,-d*.55,1.5,.05,.05,'#aeb7b6','metal')}
 }
 // Side windows and something on the roof.
 for(const e of[-1,1])for(let k=0;k<rows;k++)for(const q of[.28,.62]){const y=y0+k*3.05;if(y>h-.7)break;box(e*(w/2+.02),y,-d*q,.07,1.2,1.3,(v.id+k+e+(q>.5?1:0))%3===0?'#e3bd7c':'#344950',(v.id+k+e+(q>.5?1:0))%3===0?'glow':'glass')}
 if(level===0){box(w*.18,h+.95,-d*.62,2.4,1.2,1.8,'#9aa5a0','metal');round(-w*.2,h+1.1,-d*.72,1.5,1.7,'#b9c1ba')}
 const[lx,lz]=at(0,.6);b.lamps.push({x:lx,y:A-.5,z:lz,color:care?'#fff0d6':'#ffc777',power:.2})}
export {FREE,HAVENS};
