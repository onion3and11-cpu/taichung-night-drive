import {ROAD_DATA,roadPoint,onRoad} from '../data/roads.mjs';
import {LANDMARKS,RESERVES} from '../data/landmarks.mjs';
import {zoneAt,WORLD_BOUNDS} from '../data/zones.mjs';
import {SHOP_SIGNS} from '../data/shops.mjs';

export const CHUNK_SIZE=128;
export function seeded(seed){return()=>{seed=(Math.imul(seed,1664525)+1013904223)|0;return(seed>>>0)/4294967296}}
export const intersects=(a,b,gap=0)=>Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.z-b.z)<(a.d+b.d)/2+gap;
export function createLayout(){
 const rng=seeded(3107),buildings=[],boxes=[],chunks=new Map(),props=[];
 const add=(type,o)=>{const key=Math.floor(o.x/CHUNK_SIZE)+':'+Math.floor(o.z/CHUNK_SIZE);if(!chunks.has(key)){const [x,z]=key.split(':').map(Number);chunks.set(key,{id:key,x:x*CHUNK_SIZE+64,z:z*CHUNK_SIZE+64,buildings:[],props:[]})}chunks.get(key)[type].push(o)};
 for(const r of ROAD_DATA)for(const side of [-1,1]){
  for(let t=r.start+20;t<r.end-14;){
   const center=roadPoint(r,t),zone=zoneAt(center.x+(r.axis==='z'?side*25:0),center.z+(r.axis==='x'?side*25:0));
   const modern=['modern','opera'].includes(zone.theme),green=zone.theme==='green',width=modern?20+rng()*9:green?17:9+rng()*6,depth=modern?23:green?18:14+rng()*4;
   const setback=r.width/2+r.sidewalk+depth/2+(modern?8:1.5),p={...center};p[r.axis==='x'?'z':'x']+=side*setback;
   const b={id:buildings.length,x:p.x,z:p.z,w:r.axis==='x'?width:depth,d:r.axis==='x'?depth:width,h:modern?32+rng()*55:green?9+rng()*8:9+rng()*17,body:Math.floor(rng()*12),arcade:Math.floor(rng()*6),balcony:Math.floor(rng()*6),roof:Math.floor(rng()*4),zone:zone.id,theme:zone.theme,color:zone.palette[Math.floor(rng()*zone.palette.length)],facing:r.axis==='x'?(side>0?Math.PI:0):(side>0?-Math.PI/2:Math.PI/2)};
   t+=width+2+rng()*3;
   if(p.x>WORLD_BOUNDS.maxX-18||p.x<WORLD_BOUNDS.minX+18||p.z<WORLD_BOUNDS.minZ+18||p.z>WORLD_BOUNDS.maxZ-18)continue;
   if(RESERVES.some(v=>intersects(b,v,4))||LANDMARKS.some(l=>intersects(b,{x:l.x,z:l.z,w:24,d:24}))||buildings.some(v=>intersects(b,v,2)))continue;
   if(ROAD_DATA.some(v=>intersects(b,v.axis==='x'?{x:(v.start+v.end)/2,z:v.fixed,w:v.end-v.start,d:v.width+v.sidewalk*2}:{x:v.fixed,z:(v.start+v.end)/2,w:v.width+v.sidewalk*2,d:v.end-v.start},1)))continue;
   const signs=SHOP_SIGNS[zone.signageStyle]||SHOP_SIGNS.commercial;b.sign=signs[(buildings.length+b.body)%signs.length];buildings.push(b);boxes.push({x:b.x,z:b.z,w:b.w,d:b.d,h:b.h});add('buildings',b);
  }
 }
 for(const r of ROAD_DATA){for(let t=r.start+25;t<r.end-16;t+=23){
  for(const side of [-1,1]){const p=roadPoint(r,t);p[r.axis==='x'?'z':'x']+=side*(r.width/2+.9);if(onRoad(p,.1))continue;
   const zone=zoneAt(p.x,p.z),prop={...p,kind:'lamp',zone:zone.id,yaw:r.axis==='x'?side*Math.PI/2:side<0?0:Math.PI};props.push(prop);add('props',prop);
   if(zone.vegetation!=='sparse'){const tree={...p,kind:'tree',scale:zone.theme==='green'?1.3:1,zone:zone.id,x:p.x+(r.axis==='x'?8:0),z:p.z+(r.axis==='z'?8:0)};if(!onRoad(tree,.1)&&!boxes.some(b=>intersects({...tree,w:2,d:2},b))){props.push(tree);add('props',tree)}}
   if(t%3<1.5){const q={...p,kind:'utility',yaw:prop.yaw,zone:zone.id};q[r.axis]+=4;if(!onRoad(q,.2)){props.push(q);add('props',q)}}
   if(['old','station','market','commercial'].includes(zone.theme)&&Math.round(t)%3===0){const q={...p,kind:'parkedScooter',yaw:r.axis==='x'?Math.PI/2:0,zone:zone.id};q[r.axis]+=8;const footprint={x:q.x,z:q.z,w:r.axis==='x'?1.9:.7,d:r.axis==='x'?.7:1.9};if(!onRoad(q,.2)&&!RESERVES.some(b=>intersects(footprint,b))&&!boxes.some(b=>intersects(footprint,b,1))){props.push(q);add('props',q);boxes.push({...footprint,h:1.4})}}
  }
 }}
 // Narrow arcade supports are physical, while their overhead awnings remain walkable.
 for(const v of buildings){if(['modern','opera'].includes(v.theme))continue;const nx=Math.sin(v.facing),nz=Math.cos(v.facing),frontage=Math.abs(nx)>.5?v.d:v.w,depth=Math.abs(nx)>.5?v.w:v.d,overhang=1.6+(v.arcade%3)*.4,columns=2+Math.floor(v.arcade/2);for(let i=0;i<columns;i++){const dx=-frontage/2+.5+i*(frontage-1)/(columns-1);boxes.push({x:v.x+dx*nz+nx*(depth/2+overhang),z:v.z-dx*nx+nz*(depth/2+overhang),w:.34,d:.34,h:3.6})}}
 for(const l of LANDMARKS){if(!['park','maple','greenway'].includes(l.kind))boxes.push({x:l.modelX,z:l.modelZ,w:l.w,d:l.d,h:l.kind==='opera'?22:18});else if(l.kind!=='greenway'){boxes.push({x:l.modelX,z:l.modelZ,w:l.w*.65,d:l.d*.55,h:.3,sight:false})}}
 for(const p of props)if(['tree','lamp','utility'].includes(p.kind))boxes.push({x:p.x,z:p.z,w:p.kind==='tree'?.5:p.kind==='utility'?.65:.18,d:p.kind==='tree'?.5:p.kind==='utility'?.48:.18,h:p.kind==='tree'?5:p.kind==='utility'?1.2:8});
 return{buildings,props,chunks,boxes};
}
