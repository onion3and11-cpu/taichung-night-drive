import * as T from '../three.module.js';
import {Builder,disposeGroup} from '../world/Geometry.mjs';
import {STATION_SPACING,TRANSIT_SEGMENTS,stationTrackPosition} from './JourneyTimeline.mjs';

const windowGlow='#e6ce9d',brick='#9e715a',concrete='#b0b5a5',glass='#4e7178';
function house(b,x,z,id,modern=false){const w=7+id%3*2,h=modern?13+id%4*4:5+id%5*2.3,front=x<0?1:-1;
 b.box(x,h/2-3,z,w,h,9,[concrete,'#b09a82','#9fae9e',brick][id%4],modern?'stone':id%2?'tile':'plaster');b.box(x,h-2.8,z,w+.5,.4,9.6,'#829589','metal');
 for(let y=1.5;y<h-3;y+=3)for(const dz of [-2.6,0,2.6]){b.box(x+front*(w/2+.03),y,z+dz,.06,1.45,1.8,(id+Math.round(y)+dz)%3===0?windowGlow:glass,(id+Math.round(y)+dz)%3===0?'glow':'glass');b.box(x+front*(w/2+.12),y,z+dz,.06,.06,1.8,'#c5c5b0')}
 if(!modern){b.box(x+front*(w/2+.3),.1,z,.7,.25,9.4,'#ac9980','metal');b.label(['老屋咖啡','巷口紅茶','金禾餅舖','站前機車行'][id%4],x+front*(w/2+.1),.8,z,6,front*Math.PI/2,.85);b.box(x,h-1.8,z,2.7,1.8,3.8,'#89988a','metal')}
}
function foliage(b,x,z,id){if(b.assets.art){b.part('trunk',x,-1,z,.4,4,.4,'#5f5143','cloth');b.part('leafA',x,1.7,z,4.6,4.2,4.6,id%2?'#6f8a4a':'#5f7d43','leaf',id);return}b.cylinder(x,-1,z,.35,4,.35,'#7a735d');b.sphere(x,1.4,z,3.4,3.8,3.8,id%2?'#7b906f':'#647e6b')}
function platform(assets,s){const b=new Builder(assets),z=stationTrackPosition(s),index=s.order,rail=s.line==='regional',color=[brick,'#7b978a','#879eaa','#b39e76'][index%4],canopy=rail?'#d5d7c7':'#a9b7ad';
 b.box(-4.7,0,z,5.6,.5,88,'#b7b8a6','stone');b.box(-2.07,.27,z,.3,.04,88,'#d9bd69');
 for(let q=-42;q<44;q+=3){b.box(-4.7,.255,z+q,5.1,.009,.03,'#8d9a8c');b.box(-2.5,.27,z+q,.18,.012,.8,'#d9bd69');}
 for(let q=-36;q<=36;q+=12){b.box(-6.8,1.85,z+q,.52,3.7,.52,color,rail?'metal':'tile');b.box(-4.6,3.68,z+q,5.6,.16,10,canopy,'metal');b.box(-4.5,3.55,z+q,2.7,.05,4,'#ffedc9','glow');b.box(-6,.7,z+q+3,.8,.25,3,'#758c7b');b.box(-6.4,1.05,z+q+3,.15,.7,3,'#758c7b');b.box(-6.52,2.4,z+q,.06,.7,5.5,color);b.label(s.name,-6.47,2.4,z+q,4.9,Math.PI/2,.62)}
 // Separate silhouettes, tile colors and roof rhythms make the station identifiable.
 for(const q of [-26,0,26]){b.box(-11,2.2,z+q,3.8,5,18,rail?'#b8b9a5':color,rail?'stone':'tile');b.box(-9.04,2.3,z+q,.08,2.5,12,glass,'glass');b.box(-10.8,5,z+q,4.6,.35,19,canopy);if(index===0){b.box(-10.8,5.8,z+q,3.7,1.2,10,brick,'brick');b.box(-10.8,6.5,z+q,4.6,.25,12,'#bcb69e')}if(index===2)b.box(-12,6,z+q,1.1,3,1.1,'#b6beb1','metal')}
 if(rail&&index===3){for(const q of [-28,-8,12,32]){b.box(-18,1.1,z+q,10,7,12,brick,'brick');b.box(-18,4.7,z+q,11,.3,13,'#6f897a')}}
 if(s.level==='ground')b.box(0,-.6,z,170,.4,92,'#87977d','stone');
 const group=b.finish();group.name='Transit platform '+s.name;return{group,center:z,half:56,station:s.id,type:'platform'};
}
function segment(assets,index,profile){const b=new Builder(assets),start=index*STATION_SPACING+46,end=(index+1)*STATION_SPACING-46,mid=(start+end)/2,length=end-start;
 if(profile.kind==='tunnel'){
  for(const side of [-1,1]){b.box(side*5,2,mid,.4,6,length,'#465853','stone');b.box(side*4.73,.8,mid,.08,.07,length,'#879b8d','metal');for(let z=start+3;z<end;z+=13){b.box(side*4.72,2.6,z,.08,.25,3,windowGlow,'glow');b.box(side*4.65,1.1,z+5,.08,1.3,1.2,'#698477','metal')};b.box(side*4.72,2,mid+21,.1,2.8,13,'#233e3d');b.box(side*4.6,2.6,mid+21,.1,.12,10,'#b8cbb9','glow')}
  b.box(0,5.1,mid,10.4,.4,length,'#4a5b56','stone');for(const z of [start,end]){for(const side of [-1,1])b.box(side*5,2,z,.9,6,1,'#8b9a8c','stone');b.box(0,5.1,z,10.9,.8,1,'#8b9a8c','stone')}
 }else{
  const river=profile.kind==='river';b.box(0,river?-5.1:-3.4,mid,170,.5,length,river?'#456d73':'#778b70',river?'glass':'stone');
  for(const side of [-1,1]){b.box(side*4,-.1,mid,.3,.85,length,'#9da99a','stone');b.box(side*4,.42,mid,.1,.12,length,'#b9c4b3','metal');
   for(let z=start+7,id=index*13;z<end;z+=12,id++){
    b.box(side*4,.2,z,.1,1,.1,'#b0bdac','metal');
    if(profile.kind==='fields'){const x=side*(18+id%3*12);b.box(x,-3.05,z,18,.2,9,id%2?'#a3a079':'#879675');if(id%3===0)house(b,side*43,z,id);else foliage(b,side*14,z,id);}
    else if(profile.kind==='river'){if(z<mid-28||z>mid+28)house(b,side*24,z,id,true);else{b.box(side*4.7,2.8,z,.35,6,.35,'#879e99','metal');b.box(0,5.6,z,9.8,.18,.25,'#879e99','metal')}b.box(side*55,-2.8,z,28,4,11,'#87957b','stone');}
    else{if(profile.kind==='park'){foliage(b,side*(16+id%3*7),z,id);b.box(side*38,-3,z,24,.3,10,'#809875');}else house(b,side*(18+id%3*5),z,id,['viaduct','commercial'].includes(profile.kind));if(['avenue','park'].includes(profile.kind))foliage(b,side*10,z,id);if(id%3===1){b.box(side*8,2.8,z,.15,6,.15,'#728a7f');b.box(side*8,5.7,z,1,.1,1.6,windowGlow,'glow')}}
   }
  }
  if(['viaduct','commercial'].includes(profile.kind)){b.box(0,6.9,mid+18,95,.7,10,'#a2afa1','stone');for(const side of [-1,1])b.box(side*15,2,mid+18,1.4,9,1.4,'#9eae9d','stone');b.box(0,7.35,mid+18,95,.12,2,'#80978d','metal')}
  if(profile.kind==='oldtown'){b.box(-12,1.2,mid,9,8,19,brick,'brick');b.box(-12,5.5,mid,11,.4,21,'#bfb79b');b.label('臺中驛',-7.42,3.5,mid,8,Math.PI/2,1.6)}
 }
 const group=b.finish();group.name='Transit segment '+profile.id;return{group,center:mid,half:length/2,type:profile.kind};
}
export class TransitScenery{
 constructor(assets,stations){this.group=new T.Group();this.banks=new Map();
  for(const line of ['green','regional']){const group=new T.Group(),lineStations=stations.filter(s=>s.line===line);if(!lineStations.length)continue;const parts=[];
   for(const s of lineStations)parts.push(platform(assets,s));TRANSIT_SEGMENTS[line].forEach((profile,i)=>parts.push(segment(assets,i,profile)));
   // Rails, ballast and sleepers are finite, continuous chunks; none jumps back.
   for(let start=-64;start<Math.max(...lineStations.map(stationTrackPosition))+64;start+=64){const b=new Builder(assets),z=start+32;b.box(0,-.4,z,7,.3,64,'#62766b','stone');for(const side of [-1,1])b.box(side*.75,-.19,z,.1,.12,64,'#a9b5a8','metal');for(let q=start;q<start+64;q+=2.4)b.box(0,-.29,q,2.6,.1,.28,'#7b8977');parts.push({group:b.finish(),center:z,half:32,type:'track'})}
   for(const p of parts)group.add(p.group);group.name='Finite '+line+' journey';this.group.add(group);this.banks.set(line,{group,parts});
  }
 }
 update(frame){for(const [id,bank]of this.banks){bank.group.visible=id===frame.line;if(!bank.group.visible)continue;bank.group.rotation.y=frame.direction<0?Math.PI:0;bank.group.position.z=-frame.direction*frame.position;for(const p of bank.parts)p.group.visible=Math.abs(p.center-frame.position)<p.half+155;}
 }
 dispose(){disposeGroup(this.group);this.banks.clear()}
}
