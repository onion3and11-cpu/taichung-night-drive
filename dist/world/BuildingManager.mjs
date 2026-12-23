import {Builder,tree,lamp} from './Geometry.mjs';
import {ZONES} from '../data/zones.mjs';

function building(b,v,level){
 const modern=['modern','opera'].includes(v.theme),w=v.w,d=v.d,h=v.h;
 const tier=modern&&v.body%3!==0,base=tier?7:h;
 b.box(v.x,base/2+.3,v.z,w,base,d,v.color,modern?'glass':'solid');
 if(tier){const scale=v.body%3===1?.82:.92;b.box(v.x,7+(h-7)/2,v.z,w*scale,h-7,d*scale,v.color,'glass');}
 if(level===2){b.box(v.x,h+.7,v.z,w*.82,1.4,d*.8,'#849693');return}
 const front=(dx,y,out,ww,hh,dd,c,k='solid')=>{const nx=Math.sin(v.facing),nz=Math.cos(v.facing),span=Math.abs(nx)>.5?v.d:v.w,depth=Math.abs(nx)>.5?v.w:v.d;b.box(v.x+dx*nz+nx*(depth/2+out),y,v.z-dx*nx+nz*(depth/2+out),ww,hh,dd,c,k,v.facing)};
 const frontage=Math.abs(Math.sin(v.facing))>.5?d:w;
 b.box(v.x,h+.32,v.z,w+.4,.6,d+.4,modern?'#96a6a4':'#d7cbb5');
 if(modern){
  const factor=tier?(v.body%3===1?.82:.92):1,upperW=w*factor,upperD=d*factor;
  for(let y=3;y<h-1;y+=3.2){const fw=y<7?w:upperW,fd=y<7?d:upperD;b.box(v.x,y,v.z,fw+.12,.13,fd+.12,'#879ba3');for(let xx=-fw/2+2;xx<fw/2;xx+=3.2)b.box(v.x+xx,y+1.2,v.z-fd/2-.08,1.7,1.6,.05,(Math.round(xx+y)%3===0)?'#e3cfa2':'#799cab',Math.round(xx+y)%3===0?'glow':'glass')}
  for(let x=-upperW/2+1;x<upperW/2;x+=4)b.box(v.x+x,(h+7)/2,v.z-upperD/2-.16,.12,h-7,.12,'#b0bdb6');
  b.box(v.x,h+3,v.z,w*.65,5,d*.6,'#71878c','glass');if(level===0){front(0,3.2,2,frontage*.75,5,.2,'#6b969f','glass');front(0,6.8,2,frontage*.8,.3,3,'#c7c5b1');b.label(v.sign,v.x+Math.sin(v.facing)*(Math.abs(Math.sin(v.facing))>.5?w/2+2.2:d/2+2.2),4,v.z+Math.cos(v.facing)*(Math.abs(Math.sin(v.facing))>.5?w/2+2.2:d/2+2.2),Math.min(12,frontage*.65),v.facing)}return;
 }
 for(let y=5.5;y<h-1;y+=3.1)for(let x=-frontage/2+2;x<frontage/2-1;x+=3.2){front(x,y,.04,1.8,1.7,.13,'#47646b','glass');front(x,y-1,.13,2.1,.13,.4,'#cfc4b1');if(level===0){if(v.balcony%3===0){front(x,y-.65,.65,2.6,.18,1.3,'#b2aaa0');front(x,y-.25,1.2,2.6,.55,.08,'#6d7774')}else if(v.balcony%3===1)for(let k=-.6;k<=.6;k+=.6)front(x+k,y,.15,.05,1.7,.06,'#a9aaa0');if((Math.floor(y)+v.body)%2===0)front(x+.95,y+.65,.33,.8,.45,.55,'#c3bfb0')}}
 if(level===0){
  const depth=Math.abs(Math.sin(v.facing))>.5?w:d;
  const overhang=1.6+(v.arcade%3)*.4,columns=2+Math.floor(v.arcade/2);front(0,1.75,.08,frontage-1,3.2,.15,'#35504c','glass');front(0,3.7,overhang/2,frontage+1,.24,overhang+.8,v.body%2?'#9a7057':'#748679');
  for(let i=0;i<columns;i++){const x=-frontage/2+.5+i*(frontage-1)/(columns-1);front(x,1.8,overhang,.34,3.6,.34,'#b8ad99');if(v.arcade%2)front(x,3.35,overhang,.75,.5,.4,'#cfc1a9')}
  if(v.body%4===0)for(let y=4;y<h;y+=3.1)front(0,y,.2,frontage,.22,.4,'#d0c0a5');
  if(v.body%4===1)for(const side of [-1,1])front(side*(frontage/2-.3),h/2,.18,.5,h,.32,'#d4c4aa');
  if(v.body%4===2)front(0,h-1,.35,frontage*.8,1.6,.8,'#b5aa95');
  const out=depth/2+1.9;b.label(v.sign,v.x+Math.sin(v.facing)*out,3,v.z+Math.cos(v.facing)*out,frontage-.5,v.facing,1.1);
  if(v.body%3===0){const nx=Math.sin(v.facing),nz=Math.cos(v.facing);b.label(v.sign,v.x+nx*(depth/2+2.1),7.4,v.z+nz*(depth/2+2.1),3,v.facing,1)}
  if(v.roof<2)b.cylinder(v.x-w*.2,h+1.2,v.z,1.5,2.1,1.5,'#a5b0a6');
  if(v.roof===0||v.roof===2)b.box(v.x+w*.2,h+.6,v.z,2.8,1.3,2,'#8d9b94');
  if(v.roof===1){b.cylinder(v.x+w*.15,h+2,v.z,.06,4,.06,'#bac1b4');b.box(v.x+w*.15,h+3.2,v.z,2,.045,.05,'#bac1b4')}
  if(v.roof===3){b.box(v.x,h+.4,v.z,w*.75,.8,d*.75,'#c0b79f');b.box(v.x,h+.85,v.z,w*.7,.2,d*.7,'#708266')}
 }
}
export function buildChunk(chunk,assets,level){
 const b=new Builder(assets);for(const v of chunk.buildings)building(b,v,level);
 if(level<2)for(const p of chunk.props){const zone=ZONES.find(z=>z.id===p.zone);if(p.kind==='tree')tree(b,p.x,p.z,p.scale,zone?.theme==='park'?'#698566':'#6c8270',level);else if(p.kind==='lamp')lamp(b,p.x,p.z,p.yaw,zone?.lighting,level);else if(p.kind==='parkedScooter'){b.box(p.x,.03,p.z,1.05,.025,2.2,'#c9c8b1','solid',p.yaw);b.box(p.x,.57,p.z,.62,.65,1.6,'#837e71','solid',p.yaw);b.box(p.x,.97,p.z,.63,.15,.85,'#32474c','solid',p.yaw);for(const dir of [-1,1])b.sphere(p.x+Math.sin(p.yaw)*dir*.65,.3,p.z+Math.cos(p.yaw)*dir*.65,.35,.57,.35,'#2e4146');if(level===0)b.box(p.x+Math.sin(p.yaw)*.55,1.25,p.z+Math.cos(p.yaw)*.55,.9,.08,.08,'#a4afa6','solid',p.yaw)}else if(level===0){b.box(p.x,.6,p.z,.65,1.2,.48,'#70877b');b.cylinder(p.x+1.2,.38,p.z,.22,.7,.22,'#b0784c');}}
 return b.finish();
}
