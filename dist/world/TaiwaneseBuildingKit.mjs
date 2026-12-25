import {Builder} from './Geometry.mjs';
import {solidify} from './Solid.mjs';
import {streetProp} from './StreetProps.mjs';
import {groundHeight} from './StreetDesign.mjs';
import {buildBack} from './Backstreets.mjs';
import {buildWild} from './WestPlaces.mjs';

// Sampled by eye from old-town Taichung: glazed cream, jade, rose and tea-brown tile, station brick.
export const FACADES={tile:['#e6dcc4','#a9bfae','#d9b3a0','#b98f6c','#cfd3c8','#8fa7a3','#e0c79a'],brick:['#c99983','#bd8a74','#d0a68a','#b88f7d'],plaster:['#e2d6bd','#cdbfa3','#d9c3a8','#b9c2b4','#e6ddcd'],stone:['#cfc6b2','#bdb7a6','#d6cbb5']};
export const BUILDING_TYPES=[
 {id:'tile_balcony',surface:'tile',color:'#b7b4a4',floors:4,balcony:true,grille:false},
 {id:'brick_shophouse',surface:'brick',color:'#b08169',floors:3,balcony:false,grille:true},
 {id:'washed_apartment',surface:'plaster',color:'#b8b49f',floors:5,balcony:true,grille:true},
 {id:'mosaic_arcade',surface:'tile',color:'#929e95',floors:3,balcony:false,grille:true},
 {id:'corner_inn',surface:'stone',color:'#c7bfa7',floors:4,balcony:true,grille:false},
 {id:'narrow_shop',surface:'plaster',color:'#bda78e',floors:2,balcony:false,grille:true},
 {id:'commercial_hotel',surface:'tile',color:'#adaca0',floors:6,balcony:false,grille:false,commercial:true},
 {id:'commercial_office',surface:'stone',color:'#a4ada4',floors:5,balcony:false,grille:false,commercial:true},
 {id:'commercial_department',surface:'brick',color:'#ad7f68',floors:4,balcony:false,grille:true,commercial:true},
 {id:'commercial_workshop',surface:'plaster',color:'#b9b5a3',floors:3,balcony:true,grille:true,commercial:true}
];
export const ARCADES=[{height:3.45,column:.38,tile:'#b7b4a5',awning:0},{height:3.8,column:.48,tile:'#a8b1a6',awning:1},{height:3.6,column:.42,tile:'#c1b39c',awning:2},{height:4.05,column:.52,tile:'#9baba6',awning:3},{height:3.65,column:.4,tile:'#bab6a5',awning:1}];
export const buildingModules=v=>({arcade:ARCADES[v.id%5],window:v.id%4,balcony:v.id%3,roof:v.id%4,ac:v.id%3,pipe:v.id%3,shop:v.id%5});
export function frontage(v){const nx=Math.sin(v.facing),nz=Math.cos(v.facing);return{nx,nz,width:Math.abs(nx)>.5?v.d:v.w,depth:Math.abs(nx)>.5?v.w:v.d}}
export function buildingColliders(v){const f=frontage(v),vertical=Math.abs(f.nx)>.5,out=[],a=buildingModules(v).arcade;
 out.push({x:v.x+f.nx*(f.depth/2-1),z:v.z+f.nz*(f.depth/2-1),w:vertical?3.2:f.width,d:vertical?f.width:3.2,y:-.02,h:.16,solid:false,camera:false,sight:false,layer:'arcade-floor'});
 out.push({x:v.x-f.nx*1.2,z:v.z-f.nz*1.2,w:v.w-(vertical?2.4:0),d:v.d-(vertical?0:2.4),h:a.height,camera:true,layer:'building'});
 out.push({x:v.x,z:v.z,w:v.w,d:v.d,y:a.height-.14,h:v.h-a.height+.14,solid:false,camera:true,sight:false,layer:'ceiling'});
 for(const dx of [-f.width/2+.35,f.width/2-.35])out.push({x:v.x+dx*f.nz+f.nx*(f.depth/2-.25),z:v.z-dx*f.nx+f.nz*(f.depth/2-.25),w:a.column,d:a.column,h:a.height,camera:true,layer:'column'});
 return out;
}
// What a shop sells follows its sign, so a noodle place has a noodle counter.
const TRADE=[['shop_food',/麵|豆花|米糕|小吃|食堂|早餐|小館|米食|雞排|滷味|便當|餐|腸|蛋餅|串燒|炸物|地瓜|小食|餅/],['shop_garage',/五金|機車|電器|水電|鎖/],['shop_grocer',/果|花|商店|超商|便利|百貨|麻薏|補給/],['shop_boutique',/服|選物|眼鏡|鐘錶|洗衣|布|皮鞋|設計|照相|空拍|西服/]];
export const tradeOf=sign=>TRADE.find(t=>t[1].test(sign||''))?.[0]||'shop_glass';
// Three bays: the trade itself, then a mix of glass fronts, shutters and neighbours.
export function shopBays(v){const own=tradeOf(v.sign),q=v.id%7,side=['shop_shutter','shop_glass','shop_boutique','shop_grocer','shop_shutter','shop_glass','shop_garage'],one=own==='shop_glass'?'shop_boutique':'shop_glass',a=v.shop?'shop_shutter':side[q]===own?'shop_shutter':side[q],b=side[(q*3+2)%7],c=b===own||b===a?one:b;return v.id%2?[a,own,c]:[own,v.shop?'shop_glass':c,a]}
// What faces the neighbours: a rear wall full of windows, sheet-metal cladding, painted advertisements, pipes and cooling units.
function walls(b,v,level,f,w,d,h,a,color){const along=Math.abs(f.nz)>.5,back=(x,y,out,ww,hh,dd,c,k='solid')=>b.box(v.x-x*f.nz-f.nx*(d/2+out),y,v.z+x*f.nx-f.nz*(d/2+out),ww,hh,dd,c,k,v.facing);
 back(0,(h+a.height)/2-1.2,-.02,w-.05,h-a.height+2.4,.14,color,'block');
 for(const s of [-1,1]){const pick=(v.id*7+(s>0?3:0))%9,sx=v.x+s*(w/2)*f.nz,sz=v.z-s*(w/2)*f.nx,at=(q,o)=>({x:sx+f.nx*d*q+s*o*f.nz,z:sz+f.nz*d*q-s*o*f.nx}),slab=(q,o,y,len,hh,t,c,k)=>{const p=at(q,o);b.box(p.x,y,p.z,along?t:len,hh,along?len:t,c,k)};
  if(pick<3){const c=['#7f9a8d','#9a8f80','#6f8796'][pick];slab(-.08,.05,(h+a.height)/2+.3,d*.78,h-a.height-.9,.10,c,'metal')}
  else if(pick<5&&h>10&&level<2){const y=Math.min(h-2.3,a.height+4.6),p=at(.02,.17),yaw=Math.atan2(s*f.nz,-s*f.nx);slab(.02,.06,y,Math.min(d-1,9.4),2.9,.14,'#2c3533','metal');b.label(v.sign,p.x,y,p.z,Math.min(d-1.3,9),yaw,2.4)}
  else if(level===0)for(let y=a.height+1.1;y<h-1;y+=3.05)if((v.id+Math.round(y)+s)%3){slab(-.02+((v.id+Math.round(y))%3-1)*.16,.24,y,.82,.56,.44,'#c4c1af','metal')}
  if(level===0){slab(-.36,.10,h/2,.12,h-.4,.12,'#8e9b90','metal');slab(-.31,.10,h/2,.07,h-.4,.09,'#a7afa0','metal')}}
 // A lit board on the roof of some taller houses, read from down the street.
 if(v.id%9===4&&h>12&&level<2){const y=h+3.3,o=d/2-1.1,x=v.x+f.nx*o,z=v.z+f.nz*o,ww=Math.min(w-.8,9.6);b.box(x,y,z,ww+.3,2.9,.22,'#24302e','metal',v.facing);b.label(v.sign,x+f.nx*.14,y,z+f.nz*.14,ww,v.facing,2.55);for(const k of [-.4,0,.4])b.box(x+k*ww*f.nz-f.nx*.5,h+1.2,z-k*ww*f.nx-f.nz*.5,.1,2.2,.1,'#5d6965','metal',v.facing)}}
export function buildStreetHouse(b,v,level){const type=BUILDING_TYPES[v.variant],modules=buildingModules(v),a=modules.arcade,f=frontage(v),w=f.width,d=f.depth,h=v.h,art=!!b.assets.art,color=art?FACADES[type.surface][(v.id*7+v.variant)%FACADES[type.surface].length]:v.color||type.color;
 // Close by, windows, cages, balconies and air conditioners are the Blender models.
 const fine=art&&level===0&&b.assets.fineModels,model=(name,x,y,out,tint='#ffffff',yaw=0,sx=1,sy=1,sz=1)=>b.part('bl:'+name+':body',v.x+x*f.nz+f.nx*(d/2+out),y,v.z-x*f.nx+f.nz*(d/2+out),sx,sy,sz,tint,'model',v.facing+yaw);
 const part=(x,y,out,ww,hh,dd,color,kind='solid')=>b.box(v.x+x*f.nz+f.nx*(d/2+out),y,v.z-x*f.nx+f.nz*(d/2+out),ww,hh,dd,color,kind,v.facing);
 part(0,.06,-1,w,.16,3.2,a.tile,'tile');
 if(level===2){b.box(v.x,h/2,v.z,v.w,h,v.d,color,type.surface);part(0,a.height-.6,.025,w-.8,.8,.05,'#948c74');return}
 b.box(v.x-f.nx*1.2,a.height/2,v.z-f.nz*1.2,v.w-(Math.abs(f.nx)>.5?2.4:0),a.height,v.d-(Math.abs(f.nx)<.5?2.4:0),'#a39e89','plaster');
 b.box(v.x,(h+a.height)/2,v.z,v.w,h-a.height,v.d,color,type.surface);
 part(0,a.height,-1.05,w+.1,.28,2.8,'#cec7b5','stone');
 for(const x of [-w/2+.35,w/2-.35]){part(x,a.height/2,-.25,a.column,a.height,a.column,a.tile,'tile');if(fine&&(x>0||v.id%3))model('pillar_kit',x,.14,-.25,'#ffffff',0,a.column/.44,1,a.column/.44);else part(x,.45,-.25,a.column+.04,.9,a.column+.04,'#8f968b','stone')}
 for(let y=a.height+1.6;y<h-.8;y+=3.05){const count=Math.max(2,Math.floor(w/(modules.window===1?3.2:2.5)));for(let i=0;i<count;i++){const x=-w/2+1.5+i*(w-3)/(count-1),lit=(i*3+Math.round(y)+v.id)%7<3;
  part(x,y,.025,1.65,1.65,.09,'#596b6b','solid');part(x,y,.08,1.38,1.43,.045,lit?['#e3bd7c','#d9c59d','#c9d6cf'][(i+v.id)%3]:'#344950',lit?'glow':'glass');
  if(fine){const gap=(w-3)/(count-1),pick=(i*5+v.id*3+Math.round(y))%6,kind=type.balcony&&gap>=2.4&&pick!==4?(pick%2?'win_terrace':'win_balcony'):type.grille&&pick>1?'win_cage':modules.window===2&&gap>=3.45?'win_louver':'win_slide';model(kind,x,y,0,['#ffffff','#f3ecdd','#e6ebe6','#f7efe6'][(v.id+(kind==='win_cage'?i:0))%4]);if((i+v.id)%2===0&&kind!=='win_balcony'&&kind!=='win_terrace')model('ac',x+(kind==='win_slide'?.35:.2),y-1.36,0,modules.ac===1?'#efe8d8':'#ffffff');continue}
  part(x,y,.12,.075,1.5,.06,'#d2cbbb');part(x,y,.12,1.45,.07,.06,'#d2cbbb');
  if(modules.window===1)part(x,y,.14,1.5,.1,.07,'#d2cbbb');if(modules.window===2)for(const side of [-1,1])part(x+side*.85,y,.16,.34,1.7,.09,'#929d91','metal');
  if(level===0&&type.grille){for(let k=-.55;k<.7;k+=modules.window===3?.22:.32)part(x+k,y,.26,.035,1.65,.08,'#8f9c98');part(x,y-.4,.26,1.6,.035,.08,'#8f9c98')}
  if(level===0&&type.balcony){part(x,y-1,.7,2.05,.16,1.4,'#aca996','stone');part(x,y-.52,1.33,2.05,.075,.05,'#687e7d');for(let k=-.9;k<1;k+=.3)part(x+k,y-.72,1.33,.045,.55,.05,'#687e7d');}
  if(level===0&&(i+v.id)%2===0){part(x+.6,y-1.15,.45,modules.ac===1?1.2:.88,modules.ac===2?.75:.55,.55,'#c4c1af','metal');part(x+.6,y-1.15,.75,.39,.4,.025,'#526466');for(let k=-.14;k<.2;k+=.07)part(x+.6+k,y-1.15,.77,.026,.34,.025,'#9eaca2');}
 }}
 if(art)walls(b,v,level,f,w,d,h,a,color);
 // Recessed shop windows, roll shutters, fascia signs, strip lights and separate doors.
 const lit=art&&(fine||modules.shop!==1&&modules.shop!==4);part(0,1.55,-2.38,w-1,2.8,.09,lit?'#ffffff':'#263e43',lit?'interior':'glass');if(fine){const bays=shopBays(v),s=(w-1)/9.6;bays.forEach((name,i)=>{const x=(i-1)*3.2*s,deep=name==='shop_grocer'?.74:name==='shop_food'?.88:1;model(name,x,.14,-2.31,'#ffffff',0,s,1,deep);if(name==='shop_food'){b.steam.push({x:v.x+(x+.25*s)*f.nz+f.nx*(d/2-1.85),y:1.56,z:v.z-(x+.25*s)*f.nx+f.nz*(d/2-1.85)});if(v.id%3!==1)model('table_set',x+(i===1?1.5:i?-.9:1.1),.14,-.62,'#ffffff',Math.PI/2)}})}else{part(w*.31,1.4,-2.28,.09,2.8,.08,'#8a9690');part(w*.24,1.45,-2.21,.04,.46,.04,'#dfd8c5')}
 if(fine);else if(modules.shop===1||modules.shop===4)for(let y=.35;y<2.8;y+=.16)part(-w*.17,y,-2.2,w*.52,.07,.03,'#7c8881','metal');
 else if(art){for(const x of [-w*.36,-w*.12,w*.12])part(x,1.55,-2.31,.06,2.8,.05,'#39443f','metal');part(-w*.1,.42,-2.3,w*.7,.62,.06,'#39443f','metal');if(level===0)for(let k=0;k<3;k++)if((v.id+k)%2){part(-w*.32+k*1.25,.42,-1.75,.62,.5,.5,['#a8553e','#d9a441','#47615a'][k],'metal');part(-w*.32+k*1.25,.72,-1.75,.5,.14,.38,['#e2b75c','#8aa04f','#c9693f'][k])}}else{for(const y of [.7,1.3,1.9]){part(-w*.14,y,-2.16,w*.5,.06,.1,'#d6cbb2');if(level===0)for(let x=-w*.34;x<w*.07;x+=.47)part(x,y+.13,-2.1,.2,.22,.07,['#bf9673','#9faa8b','#c0b7a0'][Math.round((x+w)*10)%3])}}
 if(!fine)part(0,2.65,-2.27,w*.64,.22,.035,modules.shop===3?'#d9e2ce':'#ead6ae','glow');part(0,a.height-.48,-1.9,w-.4,.06,.15,v.variant===3?'#dde8d4':'#ecd6ab','glow');
 if(art&&level<2)for(let y=a.height;y<h-.4;y+=3.05){part(0,y+.02,.06,w+.06,.14,.12,'#d8cfbc','stone');for(const side of [-1,1]){const sx=v.x+side*(w/2+.015)*f.nz,sz=v.z-side*(w/2+.015)*f.nx;for(const q of [-.22,.12]){const lit=(Math.round(y)+v.id+side+(q>0?1:0))%4===0;b.box(sx+f.nx*d*q,y+1.6,sz+f.nz*d*q,Math.abs(f.nz)>.5?.07:1.25,1.25,Math.abs(f.nz)>.5?1.25:.07,lit?'#e3bd7c':'#344950',lit?'glow':'glass')}}}
 if(v.shop){part(0,.155,-1,1.5,.018,1,'#e2bd83','glow');b.label('子彈・補給',v.x+f.nx*(d/2-2.13),2.1,v.z+f.nz*(d/2-2.13),2.4,v.facing,.44)}
 const labelOut=d/2+(art?.445:-.35),labelY=a.height-(art?.46:.52);b.label(v.sign,v.x+f.nx*labelOut,labelY,v.z+f.nz*labelOut,w-(art?1.02:.9),v.facing,.86);if(fine)model('signbox',0,labelY,.44,'#ffffff',0,(w-.9)/8);else if(art)part(0,labelY,.32,w-.86,.98,.2,'#4b5552','metal');
 if(level===0){if(a.awning&&fine){const s=(w-.8)/9,c=['#9aa39a','#8fb39a','#d98f6f','#7fa9b5'][(a.awning+v.id)%4];for(const i of [-1,0,1])model('awning',i*3*s,a.height-.95,.03,c,0,s,.86,1)}else if(a.awning){const awningColor=['#888f7d','#7a8174','#a18769','#9caca0'][a.awning];part(0,a.height-.95,.45,w-.8,.11,1.25,awningColor,'metal');part(0,a.height-1.08,1.04,w-.8,.22,.07,awningColor);if(a.awning===2)for(let x=-w/2+.7;x<w/2-.5;x+=.8)part(x,a.height-.89,.45,.06,.02,1.2,'#c4b5a1')}
  const pipeX=w/2-.12;part(pipeX,h/2,.16,.1,h-.3,.12,['#8e9b90','#a7afa0','#898a7c'][modules.pipe],'metal');part(pipeX-.28,.45,.16,.6,.1,.12,'#859184','metal');for(let y=2;y<h;y+=2.8)part(pipeX,y,.23,.18,.06,.14,'#bac0ab');
  if(!fine){part(-w/2+.75,1.5,-2.1,.38,.62,.13,'#929e90','metal');part(w*.36,1.45,-2.16,.65,2.7,.05,'#7f9695','glass');part(w*.36,1.4,-2.11,.62,.035,.03,'#d5d5bd')}
  if(modules.balcony===2)part(0,a.height+2.3,.7,w-.8,.55,.13,'#a9aa98','stone');
 }
 if(level===0&&v.variant%2===0){part(w*.41,5.05,.65,.13,2.2,1.5,'#96785c');b.label(v.sign,v.x+w*.41*f.nz+f.nx*(d/2+.73),5.15,v.z-w*.41*f.nx+f.nz*(d/2+.73),2,v.facing+Math.PI/2,.65)}
 b.box(v.x,h+.18,v.z,v.w+.2,.35,v.d+.2,'#d2c9b6','stone');
 if(level===0){for(const side of [-1,1]){b.box(v.x+side*(v.w/2-.15),h+.75,v.z,.24,1.2,v.d,'#b5b49f','tile');b.box(v.x,h+.75,v.z+side*(v.d/2-.15),v.w,1.2,.24,'#b5b49f','tile')}
  if(modules.roof===0&&fine)b.part('bl:tank:body',v.x,h+.35,v.z,1,1,1,'#ffffff','model',v.facing+(v.id%4)*Math.PI/2);
  else if(modules.roof===0){b.cylinder(v.x,h+1.35,v.z,1.6,2,1.6,'#a8b4ae','metal');for(const y of [h+.7,h+1.3,h+1.9])b.cylinder(v.x,y,v.z,1.64,.05,1.64,'#c2c9be')}
  else if(modules.roof===1||modules.roof===3){const tin=art?['#5f8f7b','#93604c','#4f7390','#8f938b','#a9843f'][v.id%5]:'#7b8880',roof=art?['#4f7a69','#7c4f3e','#41617b','#777c76','#8f6f33'][v.id%5]:'#78918a';b.box(v.x,h+1.3,v.z,v.w*.72,2.4,v.d*.62,tin,'metal');b.box(v.x,h+2.55,v.z,v.w*.80,.12,v.d*.70,roof,'metal')}
  else{b.cylinder(v.x,h+2,v.z,.07,4,.07,'#b4bbae');b.box(v.x,h+3,v.z,3,.04,.04,'#b4bbae')}
 }
}
export function buildStreetChunk(chunk,assets,level,heightAt=groundHeight,solid=null){const b=new Builder(assets);for(const v of chunk.buildings)buildStreetHouse(b,v,level);for(const v of chunk.backs||[])buildBack(b,v,level);for(const v of chunk.wild||[])buildWild(b,v,level);for(const p of chunk.props)if(level<2){if(p.gone)continue;p.inst=null;b.prop=p.box?.light?p:null;b.baseY=heightAt(p.x,p.z);streetProp(b,p,level)}b.prop=null;b.baseY=0;if(level===0&&solid&&!chunk.solid&&b.assets.fineModels){chunk.solid=true;solidify(b,solid)}return b.finish();}
